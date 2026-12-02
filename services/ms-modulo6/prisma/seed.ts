import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';
import { jsonCanonico } from '../src/eventos-auditoria/json-canonico';

const prisma = new PrismaClient();

function calcularHashEslabon(input: {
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

async function main() {
  await prisma.checkpointAuditoria.deleteMany();
  await prisma.eventoAuditoria.deleteMany();

  // Semilla inicial de cadena REENRUTAMIENTO
  const ts1 = new Date('2026-12-01T18:35:10.000Z');
  const antesR1 = { paradas: ['PAR-01', 'PAR-02', 'PAR-03'], corredor: 'COR-NS' };
  const despuesR1 = { paradas: ['PAR-01', 'PAR-ALT-01', 'PAR-03'], motivo: 'CONGESTION_PREDICHA', slaMs: 4120 };
  const hashR1 = calcularHashEslabon({
    cadena: 'REENRUTAMIENTO',
    secuencia: 1,
    eventoOrigenId: '11111111-1111-4111-8111-000000000001',
    tipo: 'REENRUTAMIENTO',
    etapa: 'EMITIDO',
    entidadId: 'ORD-101',
    payloadAntes: antesR1,
    payloadDespues: despuesR1,
    tsIso: ts1.toISOString(),
    hashPrevio: 'GENESIS',
  });

  await prisma.eventoAuditoria.create({
    data: {
      cadena: 'REENRUTAMIENTO',
      secuencia: 1,
      eventoOrigenId: '11111111-1111-4111-8111-000000000001',
      correlacionId: 'CORR-ORD-101',
      tipo: 'REENRUTAMIENTO',
      etapa: 'EMITIDO',
      servicioOrigen: 'ms-congestion',
      entidad: 'OrdenReenrutamiento',
      entidadId: 'ORD-101',
      actorTipo: 'SISTEMA',
      actorId: 'motor-prediccion-s3',
      payloadAntes: antesR1,
      payloadDespues: despuesR1,
      hashPrevio: 'GENESIS',
      hashActual: hashR1,
      ts: ts1,
    },
  });

  const ts2 = new Date('2026-12-01T18:35:14.200Z');
  const despuesR2 = { ...despuesR1, estado: 'RECONOCIDA', conductor: 'cond.carlos', slaTotalMs: 4200 };
  const hashR2 = calcularHashEslabon({
    cadena: 'REENRUTAMIENTO',
    secuencia: 2,
    eventoOrigenId: '11111111-1111-4111-8111-000000000002',
    tipo: 'REENRUTAMIENTO',
    etapa: 'RECONOCIDO',
    entidadId: 'ORD-101',
    payloadAntes: despuesR1,
    payloadDespues: despuesR2,
    tsIso: ts2.toISOString(),
    hashPrevio: hashR1,
  });

  await prisma.eventoAuditoria.create({
    data: {
      cadena: 'REENRUTAMIENTO',
      secuencia: 2,
      eventoOrigenId: '11111111-1111-4111-8111-000000000002',
      correlacionId: 'CORR-ORD-101',
      tipo: 'REENRUTAMIENTO',
      etapa: 'RECONOCIDO',
      servicioOrigen: 'ms-congestion',
      entidad: 'OrdenReenrutamiento',
      entidadId: 'ORD-101',
      actorTipo: 'USUARIO',
      actorId: 'cond.carlos',
      payloadAntes: despuesR1,
      payloadDespues: despuesR2,
      hashPrevio: hashR1,
      hashActual: hashR2,
      ts: ts2,
    },
  });

  // Semilla inicial de cadena TARIFA
  const ts3 = new Date('2026-12-01T18:40:00.000Z');
  const antesT1 = { modo: 'METRO', montoBaseBs: 2.5, version: 1 };
  const despuesT1 = { modo: 'METRO', montoBaseBs: 3.0, version: 2, motivo: 'Resolución Municipal 2026-T4' };
  const hashT1 = calcularHashEslabon({
    cadena: 'TARIFA',
    secuencia: 1,
    eventoOrigenId: '22222222-2222-4222-8222-000000000001',
    tipo: 'CAMBIO_TARIFA',
    etapa: 'TARIFA_CREADA',
    entidadId: 'METRO-v2',
    payloadAntes: antesT1,
    payloadDespues: despuesT1,
    tsIso: ts3.toISOString(),
    hashPrevio: 'GENESIS',
  });

  await prisma.eventoAuditoria.create({
    data: {
      cadena: 'TARIFA',
      secuencia: 1,
      eventoOrigenId: '22222222-2222-4222-8222-000000000001',
      tipo: 'CAMBIO_TARIFA',
      etapa: 'TARIFA_CREADA',
      servicioOrigen: 'ms-pagos',
      entidad: 'Tarifa',
      entidadId: 'METRO-v2',
      actorTipo: 'USUARIO',
      actorId: 'admin.tarifas',
      payloadAntes: antesT1,
      payloadDespues: despuesT1,
      hashPrevio: 'GENESIS',
      hashActual: hashT1,
      ts: ts3,
    },
  });

  console.log('Seed ms-modulo6 (ms-auditoria) con cadenas SHA-256 OK');
}

main().finally(() => prisma.$disconnect());
