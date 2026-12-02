require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { RutasService } = require('../dist/rutas/rutas.service');
const { CrearAristaDto, CrearNodoDto } = require('../dist/rutas/rutas.dto');
const { validate } = require('class-validator');

function servicio(planInicial) {
  let plan = { id: 1, origenId: 1, destinoId: 2, estado: 'ACTIVO', ciudadanoRef: 'USR-1', opcionesJson: [{ tramos: [{ aristaId: 4 }] }], ...planInicial };
  const handlers = new Map();
  const prisma = {
    planRuta: {
      findUnique: async () => plan,
      updateMany: async ({ where, data }) => {
        if (plan.estado !== where.estado) return { count: 0 };
        plan = { ...plan, ...data };
        return { count: 1 };
      },
    },
    nodo: { findUnique: async ({ where }) => ({ id: where.id, lat: -16.5, lng: -68.15 }) },
    arista: { count: async () => 1, updateMany: async () => ({ count: 1 }) },
  };
  return { rutas: new RutasService(prisma, { suscribir: (topico, fn) => handlers.set(topico, fn) }), handlers, prisma };
}

test('Finalizar purga identidad, paradas exactas y trayecto; repetir no genera ruido nuevo', async () => {
  const { rutas } = servicio();
  const final = await rutas.finalizar(1);
  assert.equal(final.estado, 'FINALIZADO');
  assert.equal(final.ciudadanoRef, null);
  assert.equal(final.origenId, null);
  assert.equal(final.destinoId, null);
  assert.deepEqual(final.opcionesJson, []);
  assert.equal(final.origenGeohashAnonimo.length, 4);
  assert.ok(final.ubicacionPurgadaEn instanceof Date);
  assert.deepEqual(await rutas.finalizar(1), final);
  await assert.rejects(rutas.iniciar(1, 'USR-1'), /Solo se puede iniciar/);
});

test('El ciclo del viaje rechaza finalizar antes de iniciar y cambiar de titular', async () => {
  const { rutas } = servicio({ estado: 'PLANIFICADO' });
  await assert.rejects(rutas.finalizar(1), /Solo se puede finalizar/);
  await assert.rejects(rutas.iniciar(1, 'OTRO'), /otro ciudadano/);
  const activo = await rutas.iniciar(1, 'USR-1');
  assert.equal(activo.estado, 'ACTIVO');
  assert.deepEqual(await rutas.iniciar(1, 'USR-1'), activo);
});

test('No inicia un viaje cuyo tramo fue dado de baja tras planificar', async () => {
  const { rutas, prisma } = servicio({ estado: 'PLANIFICADO' });
  prisma.arista.count = async () => 0;
  await assert.rejects(rutas.iniciar(1, 'USR-1'), /vuelva a planificar/);
});

test('Desvíos incompletos no desactivan todas las aristas', async () => {
  const { handlers, prisma } = servicio();
  let mutaciones = 0;
  prisma.arista.updateMany = async ({ where }) => { mutaciones++; assert.deepEqual(where, { id: { in: [4] } }); return { count: 1 }; };
  await assert.rejects(handlers.get('bus.reenrutado')({}), /requiere/);
  assert.equal(mutaciones, 0);
  await handlers.get('bus.reenrutado')({ aristasAfectadas: [4], etapa: 'EMITIDO' });
  await handlers.get('bus.reenrutado')({ aristasAfectadas: [4], etapa: 'RECONOCIDO' });
  assert.equal(mutaciones, 1);
});

test('HU-01/02: rechaza coordenadas inválidas, valores negativos y modos desconocidos', async () => {
  const nodo = Object.assign(new CrearNodoDto(), { codigo: 'X', nombre: 'Parada', tipo: 'PARADA', lat: 91, lng: -181 });
  assert.deepEqual((await validate(nodo)).map(e => e.property).sort(), ['lat', 'lng']);
  const arista = Object.assign(new CrearAristaDto(), { origenId: 1, destinoId: 2, modo: 'AVION', distanciaKm: -1, minutosBase: -1, costoBaseBs: -1 });
  assert.deepEqual((await validate(arista)).map(e => e.property).sort(), ['costoBaseBs', 'distanciaKm', 'minutosBase', 'modo']);
});
