// Requiere M1 ejecutándose y su propia BD de prueba. Solo crea datos y aplica bajas lógicas.
const assert = require('node:assert/strict');
const base = process.env.M1_URL ?? 'http://localhost:3001';
const prefijo = `PRUEBA-${Date.now()}`;
async function solicitar(metodo, ruta, datos, estado = 200) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    ...(datos !== undefined ? { body: JSON.stringify(datos) } : {}),
  });
  const contenido = await respuesta.json();
  assert.equal(respuesta.status, estado, `${metodo} ${ruta}: ${JSON.stringify(contenido)}`);
  return contenido;
}

async function main() {
  const swagger = await solicitar('GET', '/docs-json');
  assert.ok(swagger.paths['/rutas/planificar']);
  assert.ok(swagger.paths['/rutas/{id}/finalizar']);
  const crearNodo = (sufijo, corredor = 'PRUEBA') => solicitar('POST', '/nodos', { codigo: `${prefijo}-${sufijo}`, nombre: `Parada ${sufijo}`, tipo: 'PARADA', corredor, lat: -16.5, lng: -68.15 }, 201);
  const [a, b, c, d] = await Promise.all([crearNodo('A'), crearNodo('B', 'COR-PRUEBA'), crearNodo('C'), crearNodo('D')]);
  await solicitar('POST', '/nodos', { codigo: a.codigo, nombre: 'Duplicada', tipo: 'PARADA', lat: 0, lng: 0 }, 409);
  await solicitar('POST', '/nodos', { codigo: 'INVALIDA', nombre: 'Fuera del mapa', tipo: 'PARADA', lat: 91, lng: 0 }, 400);
  const crearTramo = (origenId, destinoId, modo, minutosBase, costoBaseBs) => solicitar('POST', '/aristas', { origenId, destinoId, modo, minutosBase, costoBaseBs, distanciaKm: 1 }, 201);
  const rapido = await crearTramo(a.id, b.id, 'METRO', 1, 3);
  await crearTramo(b.id, d.id, 'SCOOTER', 1, 2);
  await crearTramo(a.id, d.id, 'BUS', 5, 1);
  await crearTramo(a.id, c.id, 'CAMINATA', 6, 0);
  await crearTramo(c.id, d.id, 'BICI', 6, 2);
  await solicitar('POST', '/aristas', { origenId: a.id, destinoId: 2147483647, modo: 'BUS', minutosBase: 1, costoBaseBs: 1, distanciaKm: 1 }, 400);
  await solicitar('POST', '/aristas', { origenId: a.id, destinoId: b.id, modo: 'BUS', minutosBase: -1, costoBaseBs: 1, distanciaKm: 1 }, 400);
  const cuerpo = { origenId: a.id, destinoId: d.id, criterio: 'TIEMPO', ciudadanoRef: 'USR-PRUEBA' };
  const plan = await solicitar('POST', '/rutas/planificar', cuerpo, 201);
  assert.equal(plan.opciones.length, 3);
  assert.deepEqual(plan.opciones[0].modos, ['METRO', 'SCOOTER']);
  assert.equal(plan.opciones[0].tiempoTotalMin, 2);
  assert.equal(plan.opciones[0].co2EmitidoG, 40);
  assert.equal(plan.opciones[0].co2EvitadoG, 300);
  await solicitar('POST', `/rutas/${plan.planId}/iniciar`, { ciudadanoRef: 'OTRO' }, 409);
  await solicitar('POST', `/rutas/${plan.planId}/iniciar`, { ciudadanoRef: 'USR-PRUEBA' }, 201);
  const final = await solicitar('PATCH', `/rutas/${plan.planId}/finalizar`);
  assert.equal(final.ciudadanoRef, null);
  assert.equal(final.origenId, null);
  assert.equal(final.destinoId, null);
  assert.deepEqual(final.opcionesJson, []);
  assert.match(final.origenGeohashAnonimo, /^[0-9bcdefghjkmnpqrstuvwxyz]{4}$/);
  assert.deepEqual(await solicitar('PATCH', `/rutas/${plan.planId}/finalizar`), final);
  const alterna = await solicitar('GET', `/rutas/alternativa?origenId=${a.id}&destinoId=${d.id}&evitarCorredor=COR-PRUEBA`);
  assert.ok(alterna.tramos.every(t => t.origenId !== b.id && t.destinoId !== b.id));
  await solicitar('POST', '/eventos', { topico: 'bus.reenrutado', payload: { aristasAfectadas: [rapido.id], etapa: 'EMITIDO' } }, 201);
  const despues = await solicitar('POST', '/rutas/planificar', cuerpo, 201);
  assert.ok(despues.opciones.every(o => o.tramos.every(t => t.aristaId !== rapido.id)));
  await solicitar('PATCH', `/nodos/${c.id}/baja`);
  await solicitar('POST', '/aristas', { origenId: a.id, destinoId: c.id, modo: 'BUS', minutosBase: 1, costoBaseBs: 1, distanciaKm: 1 }, 400);
  const filtrados = await solicitar('GET', '/nodos?activo=false');
  assert.ok(filtrados.some(n => n.id === c.id));
  await solicitar('POST', '/rutas/planificar', { origenId: d.id, destinoId: a.id, criterio: 'CO2' }, 404);
  await solicitar('POST', '/eventos', { topico: 'tarifa.cambiada', payload: { payloadDespues: { modo: 'BUS', montoBaseBs: 2, version: 100 } } }, 201);
  await solicitar('POST', '/eventos', { topico: 'tarifa.cambiada', payload: { payloadDespues: { modo: 'BUS', montoBaseBs: 9, version: 99 } } }, 201);
  const buses = await solicitar('GET', '/aristas?modo=BUS');
  assert.ok(buses.every(t => t.costoBaseBs === 2));
  const stats = await solicitar('GET', '/stats');
  assert.ok(stats.co2EvitadoTotalG >= 300);
  console.log('Smoke M1 OK: Swagger, HU-01 a HU-04, ciclo del viaje, privacidad, desvíos, tarifas versionadas y estadísticas.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
