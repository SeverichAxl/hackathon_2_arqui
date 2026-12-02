import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MIN = 60_000;

async function activarHypertable() {
  try {
    await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS timescaledb');
    await prisma.$queryRawUnsafe(
      `SELECT create_hypertable('"PosicionGPS"', 'ts', if_not_exists => TRUE, migrate_data => TRUE, create_default_indexes => FALSE)`,
    );
  } catch {
    console.warn('TimescaleDB no disponible; PosicionGPS queda como tabla normal con índice (vehiculoId, ts DESC)');
  }
}

async function main() {
  await prisma.comandoSemaforo.deleteMany();
  await prisma.llegada.deleteMany();
  await prisma.posicionGPS.deleteMany();
  await prisma.semaforo.deleteMany();
  await prisma.vehiculo.deleteMany();

  await activarHypertable();

  const vehiculosData = [
    { codigo: 'BUS-101', tipo: 'BUS', lineaCodigo: 'L1-NORTE', corredor: 'Corredor Norte-Sur', conductor: 'cond.carlos', capacidad: 80, ocupacionPct: 72 },
    { codigo: 'BUS-102', tipo: 'BUS', lineaCodigo: 'L1-NORTE', corredor: 'Corredor Norte-Sur', conductor: 'cond.maria', capacidad: 80, ocupacionPct: 91 },
    { codigo: 'BUS-201', tipo: 'BUS', lineaCodigo: 'L2-CENTRO', corredor: 'Corredor Centro', conductor: 'cond.jorge', capacidad: 60, ocupacionPct: 55 },
    { codigo: 'BUS-202', tipo: 'BUS', lineaCodigo: 'L2-CENTRO', corredor: 'Corredor Centro', conductor: 'cond.lucia', capacidad: 60, ocupacionPct: 38 },
    { codigo: 'BUS-301', tipo: 'BUS', lineaCodigo: 'L3-ESTE', corredor: 'Corredor Este-Oeste', conductor: 'cond.pedro', capacidad: 80, ocupacionPct: 64 },
    { codigo: 'METRO-04', tipo: 'METRO', lineaCodigo: 'M1-ROJA', corredor: 'Corredor Norte-Sur', conductor: 'cond.sofia', capacidad: 400, ocupacionPct: 83 },
    { codigo: 'METRO-07', tipo: 'METRO', lineaCodigo: 'M2-AZUL', corredor: 'Corredor Este-Oeste', conductor: 'cond.diego', capacidad: 400, ocupacionPct: 47 },
    { codigo: 'AMB-911', tipo: 'AMBULANCIA', lineaCodigo: null, corredor: 'Corredor Centro', conductor: 'param.valeria', capacidad: 4, ocupacionPct: 50, emergencia: true },
    { codigo: 'BOM-115', tipo: 'BOMBEROS', lineaCodigo: null, corredor: 'Corredor Norte-Sur', conductor: 'bomb.andres', capacidad: 6, ocupacionPct: 100, emergencia: true },
  ];

  const vehiculos: Awaited<ReturnType<typeof prisma.vehiculo.create>>[] = [];
  for (const v of vehiculosData) vehiculos.push(await prisma.vehiculo.create({ data: v }));

  await prisma.semaforo.createMany({
    data: [
      { codigo: 'NTCIP-INT-01', interseccion: 'Av. Arce y Av. 6 de Agosto', corredor: 'Corredor Norte-Sur', faseActual: 'VERDE_NS' },
      { codigo: 'NTCIP-INT-02', interseccion: 'Av. Camacho y C. Loayza', corredor: 'Corredor Centro', faseActual: 'VERDE_EO' },
      { codigo: 'NTCIP-INT-03', interseccion: 'Av. Busch y Av. Villazón', corredor: 'Corredor Este-Oeste', faseActual: 'ROJO' },
      { codigo: 'NTCIP-INT-04', interseccion: 'Plaza del Estudiante', corredor: 'Corredor Norte-Sur', faseActual: 'VERDE_NS' },
      { codigo: 'NTCIP-INT-05', interseccion: 'Av. Montes y C. Figueroa', corredor: 'Corredor Centro', estado: 'FALLA', faseActual: 'ROJO' },
    ],
  });

  const ahora = Date.now();
  const paradas = ['PAR-01', 'PAR-02', 'PAR-03', 'PAR-04', 'PAR-05', 'PAR-06'];
  const retrasosBase = [1, 7, 2, 0, 4, 3, 1, 0, 0];

  for (const [i, v] of vehiculos.entries()) {
    for (let p = 0; p < 6; p++) {
      const ts = new Date(ahora - (30 - p * 5) * MIN);
      const retraso = Math.max(0, retrasosBase[i] + (p % 2 === 0 ? 0 : 0.5));
      await prisma.posicionGPS.create({
        data: {
          vehiculoId: v.id,
          lat: -16.5 + i * 0.004 + p * 0.0012,
          lng: -68.13 - i * 0.003 - p * 0.0009,
          velocidadKmh: v.tipo === 'METRO' ? 42 + p : v.emergencia ? 55 + p : 18 + ((i + p) % 7),
          ocupacionPct: v.ocupacionPct,
          retrasoMin: retraso,
          paradaCercana: v.emergencia ? null : paradas[p],
          ts,
        },
      });
      if (!v.emergencia) {
        await prisma.llegada.create({
          data: {
            vehiculoId: v.id,
            paradaCodigo: paradas[p],
            horaProgramada: new Date(ts.getTime() - retraso * MIN),
            horaReal: ts,
            retrasoMin: retraso,
          },
        });
      }
    }
  }

  console.log(`Seed ms-modulo2 (ms-transporte) OK: ${vehiculos.length} vehículos, 5 semáforos NTCIP, telemetría GPS y llegadas`);
}

main().finally(() => prisma.$disconnect());
