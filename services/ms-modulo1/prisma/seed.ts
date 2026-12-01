import { ModoTransporte, PrismaClient, TipoNodo } from '@prisma/client';
import { FACTORES_CO2 } from '../src/rutas/planificador';

const prisma = new PrismaClient();
const paradas: { codigo: string; nombre: string; tipo: TipoNodo; corredor: string; lat: number; lng: number }[] = [
  { codigo: 'PAR-01', nombre: 'Terminal Norte', tipo: 'PARADA', corredor: 'COR-NS', lat: -16.480, lng: -68.145 },
  { codigo: 'EST-NORTE', nombre: 'Estación Norte', tipo: 'ESTACION', corredor: 'COR-NS', lat: -16.485, lng: -68.144 },
  { codigo: 'PAR-03', nombre: 'Plaza del Mercado', tipo: 'PARADA', corredor: 'COR-CENTRO', lat: -16.490, lng: -68.140 },
  { codigo: 'EST-CENTRAL', nombre: 'Estación Central', tipo: 'ESTACION', corredor: 'COR-CENTRO', lat: -16.495, lng: -68.135 },
  { codigo: 'ZONA-SCOOTER', nombre: 'Zona de Scooters Central', tipo: 'ZONA_MICROMOVILIDAD', corredor: 'COR-ESTE', lat: -16.497, lng: -68.130 },
  { codigo: 'PAR-06', nombre: 'Zona Financiera', tipo: 'PARADA', corredor: 'COR-SUR', lat: -16.510, lng: -68.120 },
  { codigo: 'PAR-OESTE', nombre: 'Avenida Oeste', tipo: 'PARADA', corredor: 'COR-OESTE', lat: -16.490, lng: -68.160 },
  { codigo: 'PAR-PARQUE', nombre: 'Parque Urbano', tipo: 'PARADA', corredor: 'COR-OESTE', lat: -16.500, lng: -68.155 },
  { codigo: 'ZONA-BICI', nombre: 'Ciclovía del Parque', tipo: 'ZONA_MICROMOVILIDAD', corredor: 'COR-VERDE', lat: -16.502, lng: -68.140 },
  { codigo: 'INT-HOSPITAL', nombre: 'Intersección Hospital', tipo: 'INTERSECCION', corredor: 'COR-ESTE', lat: -16.503, lng: -68.125 },
  { codigo: 'EST-SUR', nombre: 'Estación Sur', tipo: 'ESTACION', corredor: 'COR-SUR', lat: -16.515, lng: -68.115 },
  { codigo: 'PAR-UNIVERSIDAD', nombre: 'Universidad Metropolitana', tipo: 'PARADA', corredor: 'COR-SUR', lat: -16.520, lng: -68.110 },
];

async function main() {
  // Reejecutable: no borra viajes ni vuelve a activar desvíos existentes.
  const nodos = await Promise.all(paradas.map(data => prisma.nodo.upsert({ where: { codigo: data.codigo }, create: data, update: {} })));
  const conectar = async (desde: number, hasta: number, modo: ModoTransporte, minutosBase: number, costoBaseBs: number, distanciaKm: number, lineaCodigo?: string) => {
    for (const [origenId, destinoId] of [[nodos[desde - 1].id, nodos[hasta - 1].id], [nodos[hasta - 1].id, nodos[desde - 1].id]]) {
      const existe = await prisma.arista.findFirst({ where: { origenId, destinoId, modo, lineaCodigo: lineaCodigo ?? null } });
      if (!existe) await prisma.arista.create({ data: { origenId, destinoId, modo, minutosBase, costoBaseBs, distanciaKm, lineaCodigo, factorCo2GKm: FACTORES_CO2[modo] } });
    }
  };
  await conectar(1, 2, 'CAMINATA', 3, 0, 0.3);
  await conectar(2, 4, 'METRO', 5, 3, 2.5, 'M-ROJA');
  await conectar(4, 5, 'CAMINATA', 2, 0, 0.2);
  await conectar(5, 6, 'SCOOTER', 4, 2, 1.4);
  await conectar(1, 3, 'BUS', 9, 1, 1.8, 'L1-NORTE');
  await conectar(3, 6, 'BUS', 12, 1, 2.6, 'L1-NORTE');
  await conectar(1, 7, 'CAMINATA', 12, 0, 0.9);
  await conectar(7, 8, 'BICI', 9, 0, 1.2);
  await conectar(8, 9, 'BICI', 8, 0, 1.1);
  await conectar(9, 6, 'CAMINATA', 13, 0, 1);
  await conectar(5, 10, 'SCOOTER', 3, 1, 0.7);
  await conectar(10, 6, 'CAMINATA', 7, 0, 0.6);
  await conectar(4, 11, 'METRO', 8, 3, 3, 'M-ROJA');
  await conectar(11, 12, 'CAMINATA', 5, 0, 0.5);
  await conectar(6, 12, 'CARPOOL', 6, 4, 1.5);
  console.log(`Seed UrbanFlow: ${nodos.length} nodos y ${await prisma.arista.count()} tramos. Consulte PAR-01 → PAR-06.`);
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
