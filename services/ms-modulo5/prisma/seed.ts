import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  for (const corredor of [
    { codigo: 'COR-NS', nombre: 'Corredor Norte-Sur', capacidadVehHora: 1200, flujoActualVehHora: 840, velocidadMediaKmh: 22 },
    { codigo: 'COR-CENTRO', nombre: 'Corredor Centro', capacidadVehHora: 1000, flujoActualVehHora: 900, velocidadMediaKmh: 15 },
    { codigo: 'COR-SUR', nombre: 'Corredor Sur', capacidadVehHora: 1100, flujoActualVehHora: 440, velocidadMediaKmh: 35 },
  ]) await prisma.corredor.upsert({ where: { codigo: corredor.codigo }, create: corredor, update: {} });
  console.log('Corredores de ejemplo preparados');
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
