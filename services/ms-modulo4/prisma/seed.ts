import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Unidades realistas: scooters (>=20% y <20% batería), bicis y carpooling en distintas zonas
  const unidades = [
    {
      codigo: 'SCT-201',
      tipo: 'SCOOTER',
      proveedor: 'UrbanScoot',
      zona: 'Zona Estación Central',
      estado: 'DISPONIBLE',
      bateriaPct: 86,
      lat: -16.4955,
      lng: -68.1336,
    },
    {
      codigo: 'SCT-202',
      tipo: 'SCOOTER',
      proveedor: 'UrbanScoot',
      zona: 'Zona Prado',
      estado: 'DISPONIBLE',
      bateriaPct: 64,
      lat: -16.5021,
      lng: -68.1319,
    },
    {
      codigo: 'SCT-203',
      tipo: 'SCOOTER',
      proveedor: 'VoltRide',
      zona: 'Zona Sopocachi',
      estado: 'DISPONIBLE',
      bateriaPct: 14, // Batería < 20% para probar rechazo de reserva
      lat: -16.5105,
      lng: -68.1284,
    },
    {
      codigo: 'BIC-045',
      tipo: 'BICI',
      proveedor: 'EcoBici Metropolitana',
      zona: 'Zona Estación Central',
      estado: 'DISPONIBLE',
      bateriaPct: 100,
      lat: -16.4961,
      lng: -68.1342,
    },
    {
      codigo: 'BIC-046',
      tipo: 'BICI',
      proveedor: 'EcoBici Metropolitana',
      zona: 'Zona Miraflores',
      estado: 'DISPONIBLE',
      bateriaPct: 100,
      lat: -16.5042,
      lng: -68.1211,
    },
    {
      codigo: 'CRP-012',
      tipo: 'CARPOOLING',
      proveedor: 'UrbanPool',
      zona: 'Zona Obrajes',
      estado: 'DISPONIBLE',
      bateriaPct: 92,
      lat: -16.5254,
      lng: -68.1102,
    },
    {
      codigo: 'SCT-204',
      tipo: 'SCOOTER',
      proveedor: 'VoltRide',
      zona: 'Zona Miraflores',
      estado: 'DANADA',
      bateriaPct: 55,
      lat: -16.5051,
      lng: -68.1204,
    },
  ];

  for (const u of unidades) {
    await prisma.unidad.upsert({
      where: { codigo: u.codigo },
      update: {},
      create: u,
    });
  }

  // Reporte de daño inicial para la unidad DANADA y una reserva finalizada anonimizada
  const danada = await prisma.unidad.findUnique({ where: { codigo: 'SCT-204' } });
  if (danada && (await prisma.reporteDanio.count()) === 0) {
    await prisma.reporteDanio.create({
      data: {
        unidadId: danada.id,
        reportadoPor: 'operador.centro@urbanflow.bo',
        descripcion: 'Freno trasero desajustado y llanta baja',
        severidad: 'ALTA',
        estado: 'ABIERTO',
      },
    });
  }

  const bici = await prisma.unidad.findUnique({ where: { codigo: 'BIC-045' } });
  if (bici && (await prisma.reserva.count()) === 0) {
    const hace30 = new Date(Date.now() - 30 * 60 * 1000);
    const hace20 = new Date(Date.now() - 20 * 60 * 1000);
    const hace5 = new Date(Date.now() - 5 * 60 * 1000);
    await prisma.reserva.create({
      data: {
        unidadId: bici.id,
        usuario: 'ANON-A7F3C901B2',
        metodoDesbloqueo: 'QR',
        estado: 'FINALIZADA',
        creadaEn: hace30,
        expiraEn: hace20,
        desbloqueadaEn: hace20,
        finalizadaEn: hace5,
        distanciaM: 2450,
        ubicacionUsuarioPurgada: true,
      },
    });
  }

  console.log('Seed ms-movilidad (ms-modulo4) completado.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
