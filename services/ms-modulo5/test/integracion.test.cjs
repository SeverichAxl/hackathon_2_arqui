require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { CongestionService } = require('../dist/congestion/congestion.service');

test('Predicción crítica consulta buses por nombre del corredor y emite ruta compatible', async () => {
  const original = global.fetch;
  const publicaciones = [], ordenes = [];
  const corredor = { id: 1, codigo: 'COR-NS', nombre: 'Corredor Norte-Sur', activo: true, capacidadVehHora: 100, flujoActualVehHora: 90 };
  global.fetch = async url => {
    if (url.includes('/vehiculos?')) { assert.match(url, /Corredor%20Norte-Sur/); return { ok: true, json: async () => [{ codigo: 'BUS-1', lineaCodigo: 'L1', conductor: 'Ana', rutaActual: JSON.stringify({ origenId: 1, destinoId: 3 }) }] }; }
    assert.match(url, /rutas\/alternativa/); return { ok: true, json: async () => ({ tramos: [{ origen: 'A', destino: 'C', modo: 'BUS' }] }) };
  };
  const prisma = {
    corredor: { findUnique: async () => corredor },
    prediccion: { create: async ({ data }) => ({ id: 3, ...data }) },
    reenrutamiento: { create: async ({ data }) => { const orden = { id: 9, correlacionId: 'abc', ...data }; ordenes.push(orden); return orden; } },
    notificacion: { create: async ({ data }) => ({ id: 1, ...data }) },
  };
  const eventos = { suscribir() {}, publicar: async (topico, payload) => publicaciones.push({ topico, payload }) };
  try {
    const resultado = await new CongestionService(prisma, eventos).predecir({ corredorId: 1, esHoraPico: false });
    assert.equal(resultado.reenrutamientosDisparados, 1);
    assert.equal(ordenes[0].prediccionId, 3);
    assert.equal(publicaciones[0].payload.etapa, 'EMITIDO');
    assert.deepEqual(publicaciones[0].payload.rutaAlternativa, { origenId: 1, destinoId: 3, tramos: [{ origen: 'A', destino: 'C', modo: 'BUS' }] });
    assert.equal(publicaciones.some(p => p.topico === 'notificacion.enviada'), false);
  } finally { global.fetch = original; }
});

test('Sin extremos de ruta registra fallo y no envía orden a transporte', async () => {
  const publicaciones = [];
  const corredor = { id: 1, codigo: 'COR-NS', activo: true };
  const prisma = { corredor: { findUnique: async () => corredor }, reenrutamiento: { create: async ({ data }) => ({ id: 1, correlacionId: 'x', ...data }) } };
  const servicio = new CongestionService(prisma, { suscribir() {}, publicar: async (...args) => publicaciones.push(args) });
  const orden = await servicio.crearReenrutamiento({ corredorId: 1, vehiculoCodigo: 'BUS-1', lineaCodigo: 'L1', conductor: 'Ana', motivo: 'RETRASO' });
  assert.equal(orden.estado, 'FALLIDA');
  assert.equal(publicaciones.length, 0);
});
