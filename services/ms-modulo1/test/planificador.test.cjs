const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buscarCamino, calcularOpciones, describirOpcion } = require('../dist/rutas/planificador');
const { geohashAnonimo } = require('../dist/rutas/privacidad');

const nodo = (id, corredor = null, activo = true) => ({ id, nombre: `Parada ${id}`, corredor, activo });
const tramo = (id, origen, destino, modo, minutosBase, costoBaseBs, factorCo2GKm, extra = {}) => ({
  id, origenId: origen.id, destinoId: destino.id, origen, destino,
  modo, minutosBase, costoBaseBs, factorCo2GKm, distanciaKm: 1, penalizacionMin: 0, activo: true, lineaCodigo: null, ...extra,
});
const a = nodo(1), b = nodo(2, 'COR-CENTRO'), c = nodo(3, 'COR-VERDE'), d = nodo(4);
const red = [
  tramo(1, a, b, 'METRO', 1, 3, 30), tramo(2, b, d, 'SCOOTER', 1, 2, 10),
  tramo(3, a, d, 'BUS', 5, 1, 80),
  tramo(4, a, c, 'CAMINATA', 6, 0, 0), tramo(5, c, d, 'BICI', 6, 2, 0),
];

test('HU-03: tres opciones distintas y orden correcto para cada criterio', () => {
  for (const [criterio, campo] of [['TIEMPO', 'tiempoTotalMin'], ['COSTO', 'costoTotalBs'], ['CO2', 'co2EmitidoG']]) {
    const opciones = calcularOpciones(red, 1, 4, criterio);
    assert.equal(opciones.length, 3);
    assert.deepEqual(opciones.map(o => o[campo]), opciones.map(o => o[campo]).sort((x, y) => x - y));
  }
  assert.deepEqual(calcularOpciones(red, 1, 4, 'TIEMPO')[0].modos, ['METRO', 'SCOOTER']);
});

test('HU-04: excluye tramos y nodos inactivos y aplica penalizaciones', () => {
  const inactivos = red.map(t => ({ ...t, activo: ![1, 3].includes(t.id) }));
  assert.deepEqual(buscarCamino(inactivos, 1, 4, 'TIEMPO').map(t => t.id), [4, 5]);
  const nodoInactivo = red.map(t => ({ ...t, destino: t.destinoId === 2 ? { ...b, activo: false } : t.destino }));
  assert.deepEqual(buscarCamino(nodoInactivo, 1, 4, 'TIEMPO').map(t => t.id), [3]);
  const penalizada = red.map(t => ({ ...t, penalizacionMin: t.id === 1 ? 20 : 0 }));
  assert.deepEqual(buscarCamino(penalizada, 1, 4, 'TIEMPO').map(t => t.id), [3]);
});

test('Alternativa evita el corredor solicitado y respeta dirección de tramos', () => {
  assert.deepEqual(buscarCamino(red, 1, 4, 'TIEMPO', 'COR-CENTRO').map(t => t.id), [3]);
  assert.equal(buscarCamino(red, 4, 1, 'TIEMPO'), null);
});

test('HU-03: deduplica rutas coincidentes y devuelve vacío si no hay conexión', () => {
  assert.equal(calcularOpciones([red[2]], 1, 4, 'COSTO').length, 1);
  assert.deepEqual(calcularOpciones(red, 1, 99, 'TIEMPO'), []);
});

test('HU-03: pesos cero y ciclos no impiden terminar Dijkstra', () => {
  const cero = [tramo(1, a, b, 'CAMINATA', 0, 0, 0), tramo(2, b, a, 'CAMINATA', 0, 0, 0), tramo(3, b, d, 'BICI', 1, 0, 0)];
  assert.deepEqual(buscarCamino(cero, 1, 4, 'CO2').map(t => t.id), [1, 3]);
});

test('RF-04: suma métricas y calcula CO₂ evitado con base 170 g/km', () => {
  const opcion = describirOpcion(red.slice(0, 2), 'TIEMPO');
  assert.equal(opcion.tiempoTotalMin, 2);
  assert.equal(opcion.costoTotalBs, 5);
  assert.equal(opcion.co2EmitidoG, 40);
  assert.equal(opcion.co2EvitadoG, 300);
});

test('Privacidad: genera solo celdas geohash de precisión reducida', () => {
  for (let i = 0; i < 50; i++) assert.match(geohashAnonimo(-16.5, -68.15), /^[0-9bcdefghjkmnpqrstuvwxyz]{4}$/);
});
