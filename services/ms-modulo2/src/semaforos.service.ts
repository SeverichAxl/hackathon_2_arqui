import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ComandoSemaforo } from '@prisma/client';
import { EventosService } from './eventos/eventos.service';
import { LegadoClient } from './integracion/legado.client';
import { PrismaService } from './prisma/prisma.service';
import { SolicitarPrioridadDto } from './solicitar-prioridad.dto';

export const LIMITE_NTCIP_BYTES = 256;

const PRIORIDAD_POR_MOTIVO: Record<string, number> = {
  EMERGENCIA: 1,
  BUS_RETRASADO: 2,
  OVERRIDE_OPERADOR: 3,
};

const MENSAJE_POR_MOTIVO: Record<string, string> = {
  EMERGENCIA: 'FORZAR_FASE',
  BUS_RETRASADO: 'EXTENDER_VERDE',
  OVERRIDE_OPERADOR: 'FORZAR_FASE',
};

@Injectable()
export class SemaforosService {
  private readonly logger = new Logger(SemaforosService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: EventosService,
    private readonly legado: LegadoClient,
  ) {}

  async listar() {
    await this.liberarPrioridadesVencidas();
    return this.prisma.semaforo.findMany({ where: { activo: true }, orderBy: { codigo: 'asc' } });
  }

  listarComandos(semaforoId?: number) {
    return this.prisma.comandoSemaforo.findMany({
      where: semaforoId ? { semaforoId } : {},
      include: {
        semaforo: { select: { codigo: true, interseccion: true } },
        vehiculo: { select: { codigo: true, tipo: true } },
      },
      orderBy: { ts: 'desc' },
      take: 100,
    });
  }

  async buscarParaPrioridad(semaforoCodigo: string | undefined, corredor: string) {
    if (semaforoCodigo) {
      return this.prisma.semaforo.findFirst({ where: { codigo: semaforoCodigo, activo: true } });
    }
    return this.prisma.semaforo.findFirst({
      where: { corredor, activo: true, estado: { not: 'FALLA' } },
      orderBy: { id: 'asc' },
    });
  }

  construirTramaNtcip(p: {
    codigo: string;
    tipoMensaje: string;
    faseObjetivo: string;
    duracionSeg: number;
    prioridad: number;
    motivo: string;
    vehiculoId?: number | null;
    payloadExtra?: string;
  }) {
    const partes = [
      'NTCIP1211', 'SET', `id=${p.codigo}`, `msg=${p.tipoMensaje}`,
      `fase=${p.faseObjetivo}`, `dur=${p.duracionSeg}`, `prio=${p.prioridad}`,
      `mot=${p.motivo}`, `veh=${p.vehiculoId ?? 0}`, `ts=${Math.floor(Date.now() / 1000)}`,
    ];
    if (p.payloadExtra) partes.push(p.payloadExtra);
    return partes.join('|');
  }

  validarTamano(trama: string) {
    const bytes = Buffer.byteLength(trama, 'utf8');
    if (bytes > LIMITE_NTCIP_BYTES) {
      throw new BadRequestException(`Mensaje NTCIP excede el límite de 256 bytes de la red 4G privada (${bytes} bytes)`);
    }
    return bytes;
  }

  async solicitarPrioridad(dto: SolicitarPrioridadDto): Promise<ComandoSemaforo> {
    await this.liberarPrioridadesVencidas();

    const semaforo = await this.prisma.semaforo.findUnique({ where: { id: dto.semaforoId } });
    if (!semaforo || !semaforo.activo) throw new NotFoundException(`Semáforo ${dto.semaforoId} no existe`);
    if (semaforo.estado === 'FALLA') {
      throw new ConflictException(`Semáforo ${semaforo.codigo} está en FALLA; no acepta comandos NTCIP`);
    }

    if (dto.vehiculoId) {
      const vehiculo = await this.prisma.vehiculo.findUnique({ where: { id: dto.vehiculoId } });
      if (!vehiculo) throw new NotFoundException(`Vehículo ${dto.vehiculoId} no existe`);
    }

    const prioridad = PRIORIDAD_POR_MOTIVO[dto.motivo];
    const tipoMensaje = dto.tipoMensaje ?? MENSAJE_POR_MOTIVO[dto.motivo];
    const payloadNtcip = this.construirTramaNtcip({
      codigo: semaforo.codigo,
      tipoMensaje,
      faseObjetivo: dto.faseObjetivo,
      duracionSeg: dto.duracionSeg,
      prioridad,
      motivo: dto.motivo,
      vehiculoId: dto.vehiculoId,
      payloadExtra: dto.payloadExtra,
    });
    const bytes = this.validarTamano(payloadNtcip);

    const vigente = await this.prioridadVigente(semaforo.id);
    if (vigente && vigente.prioridad < prioridad) {
      return this.prisma.comandoSemaforo.create({
        data: {
          semaforoId: semaforo.id,
          vehiculoId: dto.vehiculoId ?? null,
          motivo: dto.motivo,
          prioridad,
          tipoMensaje,
          faseObjetivo: dto.faseObjetivo,
          duracionSeg: dto.duracionSeg,
          payloadNtcip,
          bytes,
          estado: 'RECHAZADO',
          ackPayload: `RECHAZADO|prioridad_vigente=${vigente.prioridad}|comando=${vigente.id}`,
        },
      });
    }

    await this.legado.emitirMensajeLegado({ trama: payloadNtcip });
    const ahora = new Date();
    const ackPayload = `NTCIP1211|ACK|id=${semaforo.codigo}|fase=${dto.faseObjetivo}|st=OK|ts=${Math.floor(ahora.getTime() / 1000)}`;
    this.validarTamano(ackPayload);

    const comando = await this.prisma.$transaction(async (tx) => {
      if (vigente) {
        await tx.comandoSemaforo.update({ where: { id: vigente.id }, data: { estado: 'REEMPLAZADO' } });
      }
      await tx.semaforo.update({
        where: { id: semaforo.id },
        data: {
          estado: tipoMensaje === 'RESTAURAR_PLAN' ? 'OPERATIVO' : 'PRIORIDAD_ACTIVA',
          faseActual: dto.faseObjetivo,
          ultimoAck: ahora,
        },
      });
      return tx.comandoSemaforo.create({
        data: {
          semaforoId: semaforo.id,
          vehiculoId: dto.vehiculoId ?? null,
          motivo: dto.motivo,
          prioridad,
          tipoMensaje,
          faseObjetivo: dto.faseObjetivo,
          duracionSeg: dto.duracionSeg,
          payloadNtcip,
          bytes,
          ackPayload,
          estado: 'ACK',
          ts: ahora,
        },
      });
    });

    await this.eventos.publicar('semaforo.comando', {
      eventoOrigenId: `SEM-CMD-${comando.id}`,
      comandoId: comando.id,
      semaforoCodigo: semaforo.codigo,
      corredor: semaforo.corredor,
      vehiculoId: comando.vehiculoId,
      motivo: comando.motivo,
      prioridad: comando.prioridad,
      tipoMensaje: comando.tipoMensaje,
      faseObjetivo: comando.faseObjetivo,
      duracionSeg: comando.duracionSeg,
      bytes: comando.bytes,
      reemplazoA: vigente?.id ?? null,
      ts: comando.ts.toISOString(),
    });

    return comando;
  }

  private async prioridadVigente(semaforoId: number) {
    const ultimo = await this.prisma.comandoSemaforo.findFirst({
      where: { semaforoId, estado: 'ACK', tipoMensaje: { not: 'RESTAURAR_PLAN' } },
      orderBy: { ts: 'desc' },
    });
    if (!ultimo) return null;
    const vence = ultimo.ts.getTime() + ultimo.duracionSeg * 1000;
    return vence > Date.now() ? ultimo : null;
  }

  private async liberarPrioridadesVencidas() {
    const conPrioridad = await this.prisma.semaforo.findMany({ where: { estado: 'PRIORIDAD_ACTIVA' } });
    for (const s of conPrioridad) {
      if (!(await this.prioridadVigente(s.id))) {
        await this.prisma.semaforo.update({ where: { id: s.id }, data: { estado: 'OPERATIVO' } });
      }
    }
  }

  async statsPrioridades() {
    const [porMotivo, porEstado, semaforosConPrioridad, bytesProm] = await Promise.all([
      this.prisma.comandoSemaforo.groupBy({ by: ['motivo'], _count: { _all: true } }),
      this.prisma.comandoSemaforo.groupBy({ by: ['estado'], _count: { _all: true } }),
      this.prisma.semaforo.count({ where: { estado: 'PRIORIDAD_ACTIVA' } }),
      this.prisma.comandoSemaforo.aggregate({ _avg: { bytes: true }, _max: { bytes: true } }),
    ]);
    const motivo = (m: string) => porMotivo.find((x) => x.motivo === m)?._count._all ?? 0;
    const estado = (e: string) => porEstado.find((x) => x.estado === e)?._count._all ?? 0;
    return {
      total: porMotivo.reduce((a, x) => a + x._count._all, 0),
      emergencia: motivo('EMERGENCIA'),
      busRetrasado: motivo('BUS_RETRASADO'),
      overrideOperador: motivo('OVERRIDE_OPERADOR'),
      conAck: estado('ACK'),
      reemplazados: estado('REEMPLAZADO'),
      rechazados: estado('RECHAZADO'),
      semaforosConPrioridadActiva: semaforosConPrioridad,
      bytesPromedio: Math.round(bytesProm._avg.bytes ?? 0),
      bytesMaximo: bytesProm._max.bytes ?? 0,
      limiteBytes: LIMITE_NTCIP_BYTES,
    };
  }
}
