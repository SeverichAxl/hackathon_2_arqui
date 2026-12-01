import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const nombres = ['SCT-201 Scooter Centro', 'SCT-202 Scooter Norte', 'BIC-045 EcoBici Sur', 'SCT-203 Scooter UMSA', 'BIC-046 EcoBici Prado'];
const categorias = ['SCOOTER', 'SCOOTER', 'BICI', 'SCOOTER', 'BICI'];

async function main() {
  await prisma.registro.deleteMany();
  await prisma.registro.createMany({
    data: nombres.map((nombre, i) => ({
      codigo: `MOV-${String(i + 1).padStart(3, '0')}`,
      nombre,
      descripcion: `Unidad de movilidad compartida ${i + 1}`,
      categoria: categorias[i % categorias.length],
      monto: 2.5,
      metadata: { bateriaPct: i === 3 ? 15 : 85, estado: 'DISPONIBLE', zona: 'Zona Estación Central' },
      activo: true,
    })),
  });
  console.log('Seed ms-modulo4 (ms-movilidad) OK');
}

main().finally(() => prisma.$disconnect());
