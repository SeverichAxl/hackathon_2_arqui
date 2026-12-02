import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  // 1. Tarifas vigentes iniciales (en Bs)
  const tarifasIniciales = [
    { modo: 'BUS', montoBaseBs: 2.5, motivo: 'Tarifa base transporte masivo en bus' },
    { modo: 'METRO', montoBaseBs: 3.5, motivo: 'Tarifa base línea metropolitana de metro' },
    { modo: 'SCOOTER', montoBaseBs: 6.0, motivo: 'Tarifa base tramo micromovilidad scooter' },
    { modo: 'BICI', montoBaseBs: 4.0, motivo: 'Tarifa base bicicleta compartida' },
    { modo: 'CARPOOL', montoBaseBs: 8.0, motivo: 'Tarifa base viaje compartido carpooling' },
  ];

  for (const t of tarifasIniciales) {
    const existe = await prisma.tarifa.findFirst({
      where: { modo: t.modo, activo: true },
    });
    if (!existe) {
      await prisma.tarifa.create({
        data: {
          modo: t.modo,
          montoBaseBs: t.montoBaseBs,
          version: 1,
          motivo: t.motivo,
          creadoPor: 'seed.inicial',
          eventoAuditoriaId: crypto.randomUUID(),
          activo: true,
        },
      });
    }
  }

  // 2. Medios de pago iniciales (NFC, APP, QR)
  const mediosIniciales = [
    {
      codigo: 'NFC-8841',
      titular: 'Ana María Quispe',
      tipo: 'NFC',
      saldoBs: 45.0,
      entidadFinanciera: 'Banco Unión',
    },
    {
      codigo: 'APP-3024',
      titular: 'Carlos Mendoza',
      tipo: 'APP',
      saldoBs: 80.5,
      entidadFinanciera: 'BNB',
    },
    {
      codigo: 'QR-9910',
      titular: 'Lucía Fernández',
      tipo: 'QR',
      saldoBs: 18.0,
      entidadFinanciera: 'Banco Bisa',
    },
    {
      codigo: 'NFC-1002',
      titular: 'Jorge Rojas',
      tipo: 'NFC',
      saldoBs: 1.5,
      entidadFinanciera: 'Banco Mercantil Santa Cruz',
    },
  ];

  for (const m of mediosIniciales) {
    await prisma.medioPago.upsert({
      where: { codigo: m.codigo },
      update: {},
      create: m,
    });
  }

  // 3. Recarga y viaje de ejemplo si aún no hay historial
  const viajesCount = await prisma.viaje.count();
  if (viajesCount === 0) {
    const ana = await prisma.medioPago.findUnique({ where: { codigo: 'NFC-8841' } });
    const carlos = await prisma.medioPago.findUnique({ where: { codigo: 'APP-3024' } });

    if (ana) {
      await prisma.recarga.create({
        data: {
          medioPagoId: ana.id,
          montoBs: 50.0,
          entidadFinanciera: 'Banco Unión',
        },
      });
      await prisma.viaje.create({
        data: {
          medioPagoId: ana.id,
          modos: ['BUS', 'METRO', 'SCOOTER'],
          montoBrutoBs: 12.0,
          descuentoBs: 6.25,
          montoCobradoBs: 5.75,
          detalleTramos: [
            { orden: 1, modo: 'BUS', tarifaVersion: 1, brutoBs: 2.5, descuentoPct: 0, descuentoBs: 0, netoBs: 2.5 },
            { orden: 2, modo: 'METRO', tarifaVersion: 1, brutoBs: 3.5, descuentoPct: 50, descuentoBs: 1.75, netoBs: 1.75 },
            { orden: 3, modo: 'SCOOTER', tarifaVersion: 1, brutoBs: 6.0, descuentoPct: 75, descuentoBs: 4.5, netoBs: 1.5 },
          ],
          referenciaBancaria: 'LIQ-SEED-0001',
          estado: 'CONFIRMADA',
        },
      });
    }

    if (carlos) {
      await prisma.viaje.create({
        data: {
          medioPagoId: carlos.id,
          modos: ['METRO', 'BICI'],
          montoBrutoBs: 7.5,
          descuentoBs: 2.0,
          montoCobradoBs: 5.5,
          detalleTramos: [
            { orden: 1, modo: 'METRO', tarifaVersion: 1, brutoBs: 3.5, descuentoPct: 0, descuentoBs: 0, netoBs: 3.5 },
            { orden: 2, modo: 'BICI', tarifaVersion: 1, brutoBs: 4.0, descuentoPct: 50, descuentoBs: 2.0, netoBs: 2.0 },
          ],
          referenciaBancaria: 'LIQ-SEED-0002',
          estado: 'CONFIRMADA',
        },
      });
    }
  }

  console.log('Seed ms-pagos (ms-modulo3) completado.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
