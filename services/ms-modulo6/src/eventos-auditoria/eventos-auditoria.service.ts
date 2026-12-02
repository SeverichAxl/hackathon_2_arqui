import { BadRequestException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { jsonCanonico } from './json-canonico';
import { CreateEventoAuditoriaDto, SellarCheckpointDto } from './dto/create-evento-auditoria.dto';

@Injectable()
export class EventosAuditoriaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventosAuditoriaService.name);
  private consumer: any = null;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    if (process.env.DISABLE_KAFKA === 'true') return;
    const brokers = (process.env.KAFKA_BROKERS ?? 'localhost:9092').split(',').map((b) => b.trim()).filter(Boolean);
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { Kafka, logLevel } = require('kafkajs');
      const kafka = new Kafka({
        clientId: 'ms-auditoria',
        brokers,
        connectionTimeout: 1500,
        retry: { initialRetryTime: 200, retries: 2 },
        logLevel: logLevel.NOTHING,
      });
      this.consumer = kafka.consumer({ groupId: 'ms-auditoria-regulatoria-group' });
      await this.consumer.connect();
      await this.consumer.subscribe({ topic: 'bus.reenrutado', fromBeginning: false });
      await this.consumer.subscribe({ topic: 'tarifa.cambiada', fromBeginning: false });

      await this.consumer.run({
        eachMessage: async ({ topic, message }: any) => {
          const raw = message?.value?.toString();
          if (!raw) return;
          const payload = JSON.parse(raw);
          await this.ingestar({ topico: topic, payload });
        },
      });
      this.logger.log(`Consumidor Kafka activo en ms-auditoria (${brokers.join(', ')})`);
    } catch {
      this.logger.warn('Kafka no disponible en ms-auditoria; activo receptor inmutable POST /eventos (Plan B)');
    }
  }

  async onModuleDestroy() {
    try {
      if (this.consumer) await this.consumer.disconnect();
    } catch {}
  }

  calcularHashEslabon(input: {
    cadena: string;
    secuencia: number;
    eventoOrigenId: string;
    tipo: string;
    etapa: string;
    entidadId: string;
    payloadAntes: unknown;
    payloadDespues: unknown;
    tsIso: string;
    hashPrevio: string;
  }): string {
    const canonic = [
      input.cadena,
      String(input.secuencia),
      input.eventoOrigenId,
      input.tipo,
      input.etapa,
      input.entidadId,
      jsonCanonico(input.payloadAntes ?? null),
      jsonCanonico(input.payloadDespues ?? {}),
      input.tsIso,
      input.hashPrevio,
    ].join('|');
    return crypto.createHash('sha256').update(canonic).digest('hex');
  }

  findAll(cadena?: string, tipo?: string, desde?: string, hasta?: string) {
    return this.prisma.eventoAuditoria.findMany({
      where: {
        ...(cadena ? { cadena: cadena.toUpperCase() } : {}),
        ...(tipo ? { tipo: tipo.toUpperCase() } : {}),
        ...(desde || hasta
          ? {
              ts: {
                ...(desde ? { gte: new Date(desde) } : {}),
                ...(hasta ? { lte: new Date(hasta) } : {}),
              },
            }
          : {}),
      },
      orderBy: [{ ts: 'desc' }, { id: 'desc' }],
    });
  }

  async findOne(id: number) {
    const ev = await this.prisma.eventoAuditoria.findUnique({ where: { id } });
    if (!ev) throw new NotFoundException(`Evento de auditoría ${id} no existe`);
    return ev;
  }

  /**
   * Inserción 100% Append-Only con idempotencia por eventoOrigenId y encadenamiento SHA-256.
   * Acepta tanto DTO directo como sobre { topico, payload } de Kafka / Plan B HTTP.
   */
  async ingestar(dto: CreateEventoAuditoriaDto) {
    const origen = (dto.payload ?? dto) as Record<string, any>;
    const topico = dto.topico ?? '';

    const esTarifa =
      topico === 'tarifa.cambiada' ||
      origen.cadena === 'TARIFA' ||
      origen.tipo === 'CAMBIO_TARIFA';

    const cadena = (origen.cadena ?? (esTarifa ? 'TARIFA' : 'REENRUTAMIENTO')).toUpperCase();
    const tipo = (origen.tipo ?? (esTarifa ? 'CAMBIO_TARIFA' : 'REENRUTAMIENTO')).toUpperCase();
    const etapa = (origen.etapa ?? (esTarifa ? 'TARIFA_CREADA' : 'EMITIDO')).toUpperCase();
    const servicioOrigen = String(origen.servicioOrigen ?? (esTarifa ? 'ms-pagos' : 'ms-congestion'));
    const entidad = String(origen.entidad ?? (esTarifa ? 'Tarifa' : 'OrdenReenrutamiento'));
    const entidadId = String(origen.entidadId ?? origen.vehiculoCodigo ?? origen.modo ?? 'SIN-ID');
    const eventoOrigenId = String(origen.eventoOrigenId ?? origen.eventoAuditoriaId ?? crypto.randomUUID());

    // Idempotencia ante reintentos Kafka/HTTP
    const yaExiste = await this.prisma.eventoAuditoria.findUnique({ where: { eventoOrigenId } });
    if (yaExiste) return yaExiste;

    // Reintento ante inserciones concurrentes (Plan B HTTP): si dos eventos toman la misma
    // secuencia, el UNIQUE(cadena, secuencia) rechaza uno y se recalcula el eslabón.
    for (let intento = 1; ; intento++) {
      try {
        return await this.insertarEslabon(cadena, tipo, etapa, servicioOrigen, entidad, entidadId, eventoOrigenId, origen);
      } catch (e) {
        if ((e as { code?: string })?.code !== 'P2002' || intento >= 5) throw e;
        const existente = await this.prisma.eventoAuditoria.findUnique({ where: { eventoOrigenId } });
        if (existente) return existente;
      }
    }
  }

  private insertarEslabon(
    cadena: string,
    tipo: string,
    etapa: string,
    servicioOrigen: string,
    entidad: string,
    entidadId: string,
    eventoOrigenId: string,
    origen: Record<string, any>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Candado por cadena: serializa los eslabones de una misma cadena aunque lleguen en paralelo
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${cadena}))::text`;
      const ultimo = await tx.eventoAuditoria.findFirst({
        where: { cadena },
        orderBy: { secuencia: 'desc' },
      });

      const secuencia = (ultimo?.secuencia ?? 0) + 1;
      const hashPrevio = ultimo?.hashActual ?? 'GENESIS';
      const ts = new Date();
      const payloadAntes = origen.payloadAntes ?? origen.rutaAnterior ?? null;
      const payloadDespues = origen.payloadDespues ?? origen.rutaAlternativa ?? origen;

      const hashActual = this.calcularHashEslabon({
        cadena,
        secuencia,
        eventoOrigenId,
        tipo,
        etapa,
        entidadId,
        payloadAntes,
        payloadDespues,
        tsIso: ts.toISOString(),
        hashPrevio,
      });

      return tx.eventoAuditoria.create({
        data: {
          cadena,
          secuencia,
          eventoOrigenId,
          correlacionId: origen.correlacionId ? String(origen.correlacionId) : null,
          tipo,
          etapa,
          servicioOrigen,
          entidad,
          entidadId,
          actorTipo: String(origen.actorTipo ?? 'SISTEMA'),
          actorId: origen.actorId ? String(origen.actorId) : null,
          payloadAntes: payloadAntes as any,
          payloadDespues: payloadDespues as any,
          hashPrevio,
          hashActual,
          ts,
        },
      });
    });
  }

  async verificarIntegridad(cadenaFiltro?: string) {
    const cadenas = cadenaFiltro ? [cadenaFiltro.toUpperCase()] : ['REENRUTAMIENTO', 'TARIFA'];
    let totalVerificados = 0;
    let primerFallo: Record<string, unknown> | null = null;
    const detalleCadenas: { cadena: string; eventos: number; integro: boolean; ultimoHash: string }[] = [];

    for (const cadena of cadenas) {
      const eventos = await this.prisma.eventoAuditoria.findMany({
        where: { cadena },
        orderBy: { secuencia: 'asc' },
      });

      let hashEsperadoPrevio = 'GENESIS';
      let cadenaIntegra = true;

      for (let idx = 0; idx < eventos.length; idx++) {
        const ev = eventos[idx];
        totalVerificados++;
        const secuenciaEsperada = idx + 1;
        const hashRecalculado = this.calcularHashEslabon({
          cadena: ev.cadena,
          secuencia: ev.secuencia,
          eventoOrigenId: ev.eventoOrigenId,
          tipo: ev.tipo,
          etapa: ev.etapa,
          entidadId: ev.entidadId,
          payloadAntes: ev.payloadAntes,
          payloadDespues: ev.payloadDespues,
          tsIso: ev.ts.toISOString(),
          hashPrevio: ev.hashPrevio,
        });

        if (
          ev.secuencia !== secuenciaEsperada ||
          ev.hashPrevio !== hashEsperadoPrevio ||
          ev.hashActual !== hashRecalculado
        ) {
          cadenaIntegra = false;
          if (!primerFallo) {
            primerFallo = {
              id: ev.id,
              cadena: ev.cadena,
              secuencia: ev.secuencia,
              motivo: 'Ruptura de cadena criptográfica o alteración de payload',
            };
          }
          break;
        }
        hashEsperadoPrevio = ev.hashActual;
      }

      detalleCadenas.push({
        cadena,
        eventos: eventos.length,
        integro: cadenaIntegra,
        ultimoHash: eventos.length > 0 ? eventos[eventos.length - 1].hashActual : 'GENESIS',
      });
    }

    return {
      integro: primerFallo === null,
      algoritmo: 'SHA-256 Encadenado (Append-Only)',
      totalVerificados,
      cadenas: detalleCadenas,
      ...(primerFallo ? { primerFallo } : {}),
    };
  }

  async sellarCheckpoint(dto: SellarCheckpointDto) {
    const cadena = dto.cadena.toUpperCase();
    const eventos = await this.prisma.eventoAuditoria.findMany({
      where: { cadena },
      orderBy: { secuencia: 'asc' },
    });
    if (eventos.length === 0) {
      throw new BadRequestException(`No existen eventos en la cadena ${cadena} para sellar`);
    }

    const concatenado = eventos.map((e) => e.hashActual).join(':');
    const hashRaiz = crypto.createHash('sha256').update(concatenado).digest('hex');

    return this.prisma.checkpointAuditoria.upsert({
      where: { cadena_trimestre: { cadena, trimestre: dto.trimestre } },
      update: {
        secuenciaHasta: eventos[eventos.length - 1].secuencia,
        hashRaiz,
        firmadoPor: dto.firmadoPor,
        cerradoEn: new Date(),
      },
      create: {
        cadena,
        trimestre: dto.trimestre,
        secuenciaDesde: eventos[0].secuencia,
        secuenciaHasta: eventos[eventos.length - 1].secuencia,
        hashRaiz,
        firmadoPor: dto.firmadoPor,
      },
    });
  }

  async reporteTrimestral(anio = 2026, trimestre = 4) {
    const inicioMes = (trimestre - 1) * 3;
    const desde = new Date(Date.UTC(anio, inicioMes, 1, 0, 0, 0));
    const hasta = new Date(Date.UTC(anio, inicioMes + 3, 0, 23, 59, 59));
    const etiquetaTrimestre = `${anio}-T${trimestre}`;

    const [eventos, verificacion, checkpoints] = await Promise.all([
      this.prisma.eventoAuditoria.findMany({
        where: { ts: { gte: desde, lte: hasta } },
        orderBy: [{ cadena: 'asc' }, { secuencia: 'asc' }],
      }),
      this.verificarIntegridad(),
      this.prisma.checkpointAuditoria.findMany({ where: { trimestre: etiquetaTrimestre } }),
    ]);

    return {
      enteRegulador: 'Ente Regulador Nacional de Transporte',
      trimestre: etiquetaTrimestre,
      rango: { desde: desde.toISOString(), hasta: hasta.toISOString() },
      verificacionIntegridad: verificacion,
      totalEventosPeriodo: eventos.length,
      reenrutamientosAuditados: eventos.filter((e) => e.cadena === 'REENRUTAMIENTO').length,
      cambiosTarifaAuditados: eventos.filter((e) => e.cadena === 'TARIFA').length,
      checkpoints,
      eventos,
    };
  }

  async stats() {
    const [total, porCadena, verificacion, checkpointsCerrados] = await Promise.all([
      this.prisma.eventoAuditoria.count(),
      this.prisma.eventoAuditoria.groupBy({ by: ['cadena'], _count: { _all: true } }),
      this.verificarIntegridad(),
      this.prisma.checkpointAuditoria.count(),
    ]);

    return {
      total,
      activos: total,
      integro: verificacion.integro,
      checkpointsCerrados,
      porCadena: porCadena.map((c) => ({ cadena: c.cadena, cantidad: c._count._all })),
    };
  }
}
