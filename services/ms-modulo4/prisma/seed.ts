import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const nombres = ['Ana Rojas', 'Carlos Mendoza', 'María Quispe', 'Jorge Vargas', 'Lucía Fernández',
  'Pedro Gutiérrez', 'Sofía Mamani', 'Diego Flores', 'Valeria Castro', 'Andrés Choque'];
const categorias = ['Administración', 'Finanzas', 'Operaciones', 'Tecnología'];

async function main() {
  await prisma.registro.deleteMany();
  await prisma.registro.createMany({
    data: nombres.map((nombre, i) => ({
      codigo: `REG-${String(i + 1).padStart(3, '0')}`,
      nombre,
      descripcion: `Registro de ejemplo ${i + 1}`,
      categoria: categorias[i % categorias.length],
      monto: 3000 + i * 750,
      fecha: new Date(2024, i % 12, 1 + i),
      activo: i !== 7,
    })),
  });

  // Seed de auditoría inmutable
  await prisma.auditoria.deleteMany();
  await prisma.auditoria.createMany({
    data: [
      {
        entidad: 'RegistroAuditable',
        registroId: 'REG-001',
        accion: 'CREACION_REGULATORIA',
        usuario: 'auditor.regulador',
        detalles: { evento: 'Alta de entidad auditada', ip: '192.168.1.10', conforme: true },
        hashIntegridad: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      },
      {
        entidad: 'RegistroAuditable',
        registroId: 'REG-002',
        accion: 'VALIDACION_CONFORMIDAD',
        usuario: 'sistema.seguridad',
        detalles: { evento: 'Validación de integridad periódica', resultado: 'APROBADO' },
        hashIntegridad: 'ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',
      },
      {
        entidad: 'TrazabilidadEvento',
        registroId: 'REG-005',
        accion: 'INSPECCION_ESTATAL',
        usuario: 'ente.regulador',
        detalles: { resolucion: 'AUD-2026-N1', observaciones: 'Cumplimiento normativo 100%' },
        hashIntegridad: '4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce',
      },
    ],
  });
  console.log('Seed OK');
}

main().finally(() => prisma.$disconnect());
