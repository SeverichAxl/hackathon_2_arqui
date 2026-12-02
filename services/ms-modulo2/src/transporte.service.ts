import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ComandoSemaforo } from '@prisma/client';
import { randomUUID } from 'crypto';
import { EventosService } from './eventos/eventos.service';
import { PrismaService } from './prisma/prisma.service';
import { SemaforosService } from './semaforos.service';
import { ActualizarRutaDto, CreateVehiculoDto, TIPOS_EMERGENCIA, RegistrarPosicionDto } from './transporte.dto';

export const UMBRAL_RETRASO_MIN = 5;

@Injectable()
export class TransporteService {
  private readonly logger = new Logger(TransporteService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: EventosService,
    private readonly semaforos: SemaforosService,
  ) {
    this.eventos.suscribir('bus.reenrutado', (payload) => this.aplicarReenrutamiento(payload));
  }

  listarVehiculos(tipo?: string, corredor?: string, activo?: boolean) {
    return this.prisma.vehiculo.findMany({
      where: {
        ...(tipo ? { tipo: tipo.toUpperCase() } : {}),
        ...(corredor ? { corredor: { contains: corredor, mode: 'insensitive' } } : {}),
        ...(activo !== undefined ? { activo } : {}),
      },
      orderBy: { codigo: 'asc' },
    });
  }

  async crearVehiculo(dto: CreateVehiculoDto) {
    const existe = await this.prisma.vehiculo.findUnique({ where: { codigo: dto.codigo } });
    if (existe) throw new ConflictException(`El vehículo ${dto.codigo} ya existe`);
    const esEmergencia = TIPOS_EMERGENCIA.includes(dto.tipo);
    return this.prisma.vehiculo.create({
      data: {
        ...dto,
        lineaCodigo: esEmergencia ? null : dto.lineaCodigo,
        emergencia: esEmergencia || dto.emergencia === true,
      },
    });
  }

  async obtenerVehiculo(id: number) {
    const vehiculo = await this.prisma.vehiculo.findUnique({ where: { id } });
    if (!vehiculo) throw new NotFoundException(`Vehículo ${id} no existe`);
    return vehiculo;
  }

  async bajaVehiculo(id: number) {
    await this.obtenerVehiculo(id);
    return this.prisma.vehiculo.update({ where: { id }, data: { activo: false } });
  }

  async asignarRuta(id: number, dto: ActualizarRutaDto) {
    const vehiculo = await this.obtenerVehiculo(id);
    if (!vehiculo.activo) throw new ConflictException('El vehículo está dado de baja');
    if (dto.origenId === dto.destinoId) throw new BadRequestException('El origen y el destino deben ser diferentes');
    const base = process.env.MS_MODULO1_URL ?? 'http://localhost:3001';
    let respuestas: Response[];
    try {
      respuestas = await Promise.all([dto.origenId, dto.destinoId].map(nodo => fetch(`${base}/nodos/${nodo}`, { signal: AbortSignal.timeout(1500) })));
    } catch { throw new ServiceUnavailableException('No se pudo consultar el servicio de rutas'); }
    if (respuestas.some(r => r.status === 404)) throw new BadRequestException('Origen o destino no existe');
    if (respuestas.some(r => !r.ok)) throw new ServiceUnavailableException('El servicio de rutas no está disponible');
    const nodos = await Promise.all(respuestas.map(r => r.json() as Promise<{ activo: boolean }>));
    if (nodos.some(n => !n.activo)) throw new BadRequestException('Origen y destino deben estar activos');
    return this.prisma.vehiculo.update({ where: { id }, data: { rutaActual: JSON.stringify(dto) } });
  }

  async ultimaPosicion(id: number) {
    await this.obtenerVehiculo(id);
    const posicion = await this.prisma.posicionGPS.findFirst({
      where: { vehiculoId: id },
      orderBy: { ts: 'desc' },
    });
    if (!posicion) throw new NotFoundException(`El vehículo ${id} aún no reporta posiciones GPS`);
    return posicion;
  }

  llegadasPorParada(codigo: string) {
    return this.prisma.llegada.findMany({
      where: { paradaCodigo: codigo.toUpperCase() },
      include: { vehiculo: { select: { codigo: true, tipo: true, lineaCodigo: true } } },
      orderBy: { horaReal: 'desc' },
      take: 50,
    });
  }

  async registrarPosicion(dto: RegistrarPosicionDto) {
    const vehiculo = await this.obtenerVehiculo(dto.vehiculoId);
    if (!vehiculo.activo) throw new ConflictException(`El vehículo ${vehiculo.codigo} está dado de baja`);

    const ahora = new Date();
    const retrasoMin = Math.max(0, dto.retrasoMin ?? 0);
    const esEmergencia = vehiculo.emergencia || TIPOS_EMERGENCIA.includes(vehiculo.tipo);
    const retrasado = !esEmergencia && retrasoMin > UMBRAL_RETRASO_MIN;

    const [posicion, llegada] = await this.prisma.$transaction(async (tx) => {
      const pos = await tx.posicionGPS.create({
        data: {
          vehiculoId: vehiculo.id,
          lat: dto.lat,
          lng: dto.lng,
          velocidadKmh: dto.velocidadKmh,
          ocupacionPct: dto.ocupacionPct,
          retrasoMin,
          paradaCercana: dto.paradaCercana?.toUpperCase(),
          ts: ahora,
        },
      });
      const lleg = dto.paradaCercana
        ? await tx.llegada.create({
            data: {
              vehiculoId: vehiculo.id,
              paradaCodigo: dto.paradaCercana.toUpperCase(),
              horaProgramada: new Date(ahora.getTime() - retrasoMin * 60_000),
              horaReal: ahora,
              retrasoMin,
            },
          })
        : null;
      if (dto.ocupacionPct !== undefined) {
        await tx.vehiculo.update({ where: { id: vehiculo.id }, data: { ocupacionPct: dto.ocupacionPct } });
      }
      return [pos, lleg] as const;
    });

    let alertaEmitida = false;
    if (retrasado) {
      await this.eventos.publicar('bus.retraso', {
        eventoOrigenId: randomUUID(),
        vehiculoId: vehiculo.id,
        codigo: vehiculo.codigo,
        vehiculoCodigo: vehiculo.codigo,
        lineaCodigo: vehiculo.lineaCodigo,
        corredor: vehiculo.corredor,
        conductor: vehiculo.conductor,
        retrasoMin,
        lat: dto.lat,
        lng: dto.lng,
        paradaCercana: posicion.paradaCercana,
        ts: ahora.toISOString(),
      });
      alertaEmitida = true;
    }

    let comandoSemaforo: ComandoSemaforo | null = null;
    let semaforoError: string | undefined;
    if (retrasado || esEmergencia) {
      const semaforo = await this.semaforos.buscarParaPrioridad(dto.semaforoCodigo, vehiculo.corredor);
      if (semaforo) {
        try {
          comandoSemaforo = await this.semaforos.solicitarPrioridad({
            semaforoId: semaforo.id,
            vehiculoId: vehiculo.id,
            motivo: esEmergencia ? 'EMERGENCIA' : 'BUS_RETRASADO',
            faseObjetivo: semaforo.faseActual === 'VERDE_EO' ? 'VERDE_EO' : 'VERDE_NS',
            duracionSeg: esEmergencia ? 60 : 30,
          });
        } catch (e) {
          semaforoError = (e as Error).message;
          this.logger.warn(`Prioridad semafórica no aplicada: ${semaforoError}`);
        }
      } else {
        semaforoError = 'No hay semáforo operativo en el corredor';
      }
    }

    return { posicion, llegada, alertaEmitida, comandoSemaforo, ...(semaforoError ? { semaforoError } : {}) };
  }

  async aplicarReenrutamiento(payload: Record<string, unknown>) {
    const codigo = (payload.vehiculoCodigo ?? payload.codigo) as string | undefined;
    if (!codigo) return;
    const alternativa = (payload.rutaAlternativa ?? payload.payloadDespues ?? payload.rutaNueva) as unknown;
    if (!alternativa) return;

    let rutaActual: string;
    if (typeof alternativa === 'string') rutaActual = alternativa;
    else if (Array.isArray((alternativa as any).paradas)) rutaActual = (alternativa as any).paradas.join(' → ');
    else rutaActual = JSON.stringify(alternativa);

    const res = await this.prisma.vehiculo.updateMany({ where: { codigo }, data: { rutaActual } });
    this.logger.log(`bus.reenrutado aplicado a ${codigo} (${res.count} vehículo/s): ${rutaActual}`);
  }

  async stats() {
    const haceUnaHora = new Date(Date.now() - 60 * 60_000);
    const [totalVehiculos, vehiculosActivos, llegadas, posicionesTotales, posicionesRecientes, alertasRetraso, prioridades] =
      await Promise.all([
        this.prisma.vehiculo.count(),
        this.prisma.vehiculo.findMany({ where: { activo: true } }),
        this.prisma.llegada.findMany({ select: { retrasoMin: true } }),
        this.prisma.posicionGPS.count(),
        this.prisma.posicionGPS.findMany({
          orderBy: { ts: 'desc' },
          take: 500,
          select: { vehiculoId: true, velocidadKmh: true, retrasoMin: true, ts: true },
        }),
        this.prisma.posicionGPS.count({ where: { retrasoMin: { gt: UMBRAL_RETRASO_MIN } } }),
        this.semaforos.statsPrioridades(),
      ]);

    const promedio = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
    const redondear = (n: number) => Math.round(n * 10) / 10;

    const puntuales = llegadas.filter((l) => l.retrasoMin <= UMBRAL_RETRASO_MIN).length;
    const indicePuntualidadPct = llegadas.length ? redondear((puntuales / llegadas.length) * 100) : 100;

    const corredorDe = new Map(vehiculosActivos.map((v) => [v.id, v.corredor]));
    const corredores = [...new Set(vehiculosActivos.map((v) => v.corredor))].sort();
    const flujoPorCorredor = corredores.map((corredor) => {
      const vs = vehiculosActivos.filter((v) => v.corredor === corredor);
      const pos = posicionesRecientes.filter((p) => corredorDe.get(p.vehiculoId) === corredor);
      return {
        corredor,
        vehiculos: vs.length,
        pasajerosEstimados: Math.round(vs.reduce((a, v) => a + (v.capacidad * v.ocupacionPct) / 100, 0)),
        ocupacionPromedioPct: redondear(promedio(vs.map((v) => v.ocupacionPct))),
        velocidadPromedioKmh: redondear(promedio(pos.map((p) => p.velocidadKmh))),
        retrasoPromedioMin: redondear(promedio(pos.map((p) => p.retrasoMin))),
        posicionesUltimaHora: pos.filter((p) => p.ts >= haceUnaHora).length,
      };
    });

    return {
      total: totalVehiculos,
      totalVehiculos,
      vehiculosActivos: vehiculosActivos.length,
      vehiculosEmergencia: vehiculosActivos.filter((v) => v.emergencia).length,
      posicionesRegistradas: posicionesTotales,
      llegadasRegistradas: llegadas.length,
      alertasRetraso,
      indicePuntualidadPct,
      ocupacionPromedioPct: redondear(promedio(vehiculosActivos.filter((v) => !v.emergencia).map((v) => v.ocupacionPct))),
      velocidadPromedioKmh: redondear(promedio(posicionesRecientes.map((p) => p.velocidadKmh))),
      flujoPorCorredor,
      prioridadesSemaforo: prioridades,
    };
  }
}
