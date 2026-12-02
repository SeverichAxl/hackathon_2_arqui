import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CriterioRuta, ModoTransporte, Prisma, TipoNodo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EventosService } from '../eventos/eventos.service';
import { ActualizarNodoDto, CrearAristaDto, CrearNodoDto, PlanificarDto } from './rutas.dto';
import { buscarCamino, calcularOpciones, describirOpcion, FACTORES_CO2 } from './planificador';
import { geohashAnonimo } from './privacidad';

@Injectable()
export class RutasService {
  constructor(private readonly prisma: PrismaService, eventos: EventosService) {
    // Se registran antes de onModuleInit del bus para que Kafka suscriba los tópicos.
    eventos.suscribir('bus.reenrutado', payload => this.recibirDesvio(payload));
    eventos.suscribir('tarifa.cambiada', payload => this.recibirTarifa(payload));
  }

  nodos(q?: string, tipo?: TipoNodo, activo?: boolean) {
    return this.prisma.nodo.findMany({ where: {
      ...(q ? { OR: [{ codigo: { contains: q, mode: 'insensitive' } }, { nombre: { contains: q, mode: 'insensitive' } }] } : {}),
      ...(tipo ? { tipo } : {}), ...(activo !== undefined ? { activo } : {}),
    }, orderBy: { id: 'asc' } });
  }

  async nodo(id: number) {
    const nodo = await this.prisma.nodo.findUnique({ where: { id } });
    if (!nodo) throw new NotFoundException(`La parada o estación ${id} no existe`);
    return nodo;
  }

  async crearNodo(dto: CrearNodoDto) {
    try { return await this.prisma.nodo.create({ data: dto }); }
    catch (error) { this.errorPersistencia(error); }
  }

  async actualizarNodo(id: number, dto: ActualizarNodoDto) {
    if (Object.values(dto).some(valor => valor === null)) throw new BadRequestException('Los campos de una parada no pueden ser nulos');
    await this.nodo(id);
    try { return await this.prisma.nodo.update({ where: { id }, data: dto }); }
    catch (error) { this.errorPersistencia(error); }
  }

  aristas(modo?: ModoTransporte, activo?: boolean) {
    return this.prisma.arista.findMany({
      where: { ...(modo ? { modo } : {}), ...(activo !== undefined ? { activo } : {}) },
      include: { origen: true, destino: true }, orderBy: { id: 'asc' },
    });
  }

  async crearArista(dto: CrearAristaDto) {
    if (dto.origenId === dto.destinoId) throw new BadRequestException('El origen y el destino deben ser diferentes');
    try {
      return await this.prisma.$transaction(async tx => {
        const nodos = await tx.nodo.findMany({ where: { id: { in: [dto.origenId, dto.destinoId] }, activo: true } });
        if (nodos.length !== 2) throw new BadRequestException('Las paradas de origen y destino deben existir y estar activas');
        return tx.arista.create({ data: { ...dto, factorCo2GKm: dto.factorCo2GKm ?? FACTORES_CO2[dto.modo] }, include: { origen: true, destino: true } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) { this.errorPersistencia(error); }
  }

  async bajaArista(id: number) {
    const arista = await this.prisma.arista.findUnique({ where: { id } });
    if (!arista) throw new NotFoundException(`El tramo ${id} no existe`);
    return this.prisma.arista.update({ where: { id }, data: { activo: false } });
  }

  private async extremos(origenId: number, destinoId: number) {
    if (origenId === destinoId) throw new BadRequestException('El origen y el destino deben ser diferentes');
    const nodos = await this.prisma.nodo.findMany({ where: { id: { in: [origenId, destinoId] }, activo: true } });
    if (nodos.length !== 2) throw new BadRequestException('Las paradas de origen y destino deben existir y estar activas');
  }

  private grafo() {
    return this.prisma.arista.findMany({
      where: { activo: true, origen: { activo: true }, destino: { activo: true } },
      include: { origen: true, destino: true }, orderBy: { id: 'asc' },
    });
  }

  async planificar(dto: PlanificarDto) {
    await this.extremos(dto.origenId, dto.destinoId);
    const opciones = calcularOpciones(await this.grafo(), dto.origenId, dto.destinoId, dto.criterio);
    if (!opciones.length) throw new NotFoundException('No existe una conexión activa entre el origen y el destino');
    const elegida = opciones[0];
    const plan = await this.prisma.planRuta.create({ data: {
      origenId: dto.origenId, destinoId: dto.destinoId, criterio: dto.criterio,
      ciudadanoRef: dto.ciudadanoRef,
      modosUsados: elegida.modos, tiempoTotalMin: elegida.tiempoTotalMin,
      costoTotalBs: elegida.costoTotalBs, co2EmitidoG: elegida.co2EmitidoG, co2EvitadoG: elegida.co2EvitadoG,
      opcionesJson: opciones,
    } });
    return { planId: plan.id, criterio: dto.criterio, opciones };
  }

  async alternativa(origenId: number, destinoId: number, evitarCorredor?: string, modo?: ModoTransporte) {
    await this.extremos(origenId, destinoId);
    const tramos = await this.grafo();
    const camino = buscarCamino(modo ? tramos.filter(t => t.modo === modo) : tramos, origenId, destinoId, CriterioRuta.TIEMPO, evitarCorredor);
    if (!camino?.length) throw new NotFoundException('No existe una ruta alternativa activa que evite el corredor indicado');
    return describirOpcion(camino, CriterioRuta.TIEMPO);
  }

  private async plan(id: number) {
    const plan = await this.prisma.planRuta.findUnique({ where: { id } });
    if (!plan) throw new NotFoundException(`El viaje ${id} no existe`);
    return plan;
  }

  async iniciar(id: number, ciudadanoRef: string) {
    const plan = await this.plan(id);
    if (plan.estado === 'ACTIVO' && plan.ciudadanoRef === ciudadanoRef) return plan;
    if (plan.estado !== 'PLANIFICADO') throw new ConflictException('Solo se puede iniciar un viaje planificado');
    if (plan.ciudadanoRef && plan.ciudadanoRef !== ciudadanoRef) throw new ConflictException('El viaje pertenece a otro ciudadano');
    // Evita iniciar una opción que quedó desviada desde la planificación.
    const opciones = plan.opcionesJson as unknown as ReturnType<typeof calcularOpciones>;
    const ids = opciones[0]?.tramos.map(t => t.aristaId) ?? [];
    const activos = await this.prisma.arista.count({ where: { id: { in: ids }, activo: true, origen: { activo: true }, destino: { activo: true } } });
    if (!ids.length || activos !== ids.length) throw new ConflictException('La ruta cambió; vuelva a planificar antes de iniciar el viaje');
    const cambio = await this.prisma.planRuta.updateMany({ where: { id, estado: 'PLANIFICADO' }, data: { estado: 'ACTIVO', ciudadanoRef } });
    if (!cambio.count) throw new ConflictException('El estado del viaje cambió; vuelva a consultar');
    return this.plan(id);
  }

  async finalizar(id: number) {
    const plan = await this.plan(id);
    if (plan.estado === 'FINALIZADO') return plan;
    if (plan.estado !== 'ACTIVO') throw new ConflictException('Solo se puede finalizar un viaje activo');
    const [origen, destino] = await Promise.all([this.nodo(plan.origenId!), this.nodo(plan.destinoId!)]);
    // Sin identificador personal, FKs de ubicación ni trayecto exacto en JSON.
    const cambio = await this.prisma.planRuta.updateMany({ where: { id, estado: 'ACTIVO' }, data: {
      estado: 'FINALIZADO', ciudadanoRef: null, origenId: null, destinoId: null, opcionesJson: [],
      origenGeohashAnonimo: geohashAnonimo(origen.lat, origen.lng),
      destinoGeohashAnonimo: geohashAnonimo(destino.lat, destino.lng), ubicacionPurgadaEn: new Date(),
    } });
    if (!cambio.count) return this.plan(id);
    return this.plan(id);
  }

  historial() {
    // El historial general no expone el identificador personal de viajes activos.
    return this.prisma.planRuta.findMany({ orderBy: { id: 'desc' } }).then(planes =>
      planes.map(({ ciudadanoRef, ...plan }) => plan));
  }

  async stats() {
    const [totalNodos, tramosActivos, rutasPlanificadas, viajesFinalizados] = await Promise.all([
      this.prisma.nodo.count(),
      this.prisma.arista.count({ where: { activo: true, origen: { activo: true }, destino: { activo: true } } }),
      this.prisma.planRuta.count(),
      this.prisma.planRuta.findMany({ where: { estado: 'FINALIZADO' }, select: { modosUsados: true, co2EvitadoG: true } }),
    ]);
    return {
      totalNodos, tramosActivos, rutasPlanificadas,
      co2EvitadoTotalG: Math.round(viajesFinalizados.reduce((s, p) => s + p.co2EvitadoG, 0) * 100) / 100,
      porModo: Object.values(ModoTransporte).map(modo => ({ modo, cantidad: viajesFinalizados.filter(p => p.modosUsados.includes(modo)).length })),
    };
  }

  private async recibirDesvio(payload: Record<string, unknown>) {
    // Etapas de auditoría/ACK no deben desactivar nuevamente toda la red.
    if (payload.etapa && !['EMITIDO', 'EMITIDA'].includes(String(payload.etapa))) return;
    const datos = payload.payloadDespues && typeof payload.payloadDespues === 'object' ? payload.payloadDespues as Record<string, unknown> : payload;
    const corredor = datos.corredorCodigo ?? datos.corredorOrigen ?? datos.corredor;
    const ids = datos.aristasAfectadas;
    const idsValidos = Array.isArray(ids) && ids.length > 0 && ids.every(id => Number.isInteger(id) && id > 0);
    if (!idsValidos && (typeof corredor !== 'string' || !corredor.trim())) {
      throw new BadRequestException('El evento bus.reenrutado requiere corredorCodigo o aristasAfectadas');
    }
    await this.prisma.arista.updateMany({
      where: idsValidos ? { id: { in: ids as number[] } } : { OR: [{ origen: { corredor: String(corredor) } }, { destino: { corredor: String(corredor) } }] },
      data: { activo: false },
    });
  }

  private async recibirTarifa(payload: Record<string, unknown>) {
    const datos = payload.payloadDespues && typeof payload.payloadDespues === 'object' ? payload.payloadDespues as Record<string, unknown> : payload;
    const modo = datos.modo as ModoTransporte;
    const montoBs = datos.montoBaseBs;
    const version = datos.version;
    if (!Object.values(ModoTransporte).includes(modo) || typeof montoBs !== 'number' || !Number.isFinite(montoBs) || montoBs < 0 || !Number.isInteger(version) || Number(version) < 1) {
      throw new BadRequestException('El evento tarifa.cambiada requiere modo, montoBaseBs no negativo y version positiva');
    }
    // Versionado: una entrega duplicada o antigua no revierte el costo vigente.
    try {
      await this.prisma.$transaction(async tx => {
        const actual = await tx.tarifaReferencia.findUnique({ where: { modo } });
        if (actual && actual.version >= Number(version)) return;
        await tx.tarifaReferencia.upsert({ where: { modo }, create: { modo, montoBs, version: Number(version) }, update: { montoBs, version: Number(version) } });
        await tx.arista.updateMany({ where: { modo }, data: { costoBaseBs: montoBs } });
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) { this.errorPersistencia(error); }
  }

  private errorPersistencia(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') throw new ConflictException('El código ya está registrado');
      if (error.code === 'P2034') throw new ConflictException('Los datos cambiaron durante la operación; vuelva a intentarlo');
    }
    throw error;
  }
}
