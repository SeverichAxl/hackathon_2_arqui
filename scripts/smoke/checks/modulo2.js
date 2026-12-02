/**
 * scripts/smoke/checks/modulo2.js
 * Pruebas smoke para ms-modulo2 (ms-transporte: GPS time-series + semáforos NTCIP <= 256 B).
 *
 * Mantenido por: Elias
 * Contrato: contracts/modulo2.md
 * Puerto: 3002 (directo) o /api/m2 (gateway)
 */

module.exports = {
  name: 'Módulo 2 - ms-transporte (GPS + Semáforos NTCIP)',
  owner: 'Elias',
  run: async (ctx) => {
    const { urls } = ctx;
    const baseUrl = process.env.USE_GATEWAY ? `${urls.gateway}/api/m2` : urls.modulo2;
    let serviceIsAlive = true;
    let vehiculoId = null;
    let semaforoId = null;

    await ctx.test('ms-modulo2 está arriba y reporta health ok', async () => {
      try {
        const res = await ctx.get(`${baseUrl}/health`);
        ctx.assertEqual(res.status, 200, 'Código de estado');
        ctx.assert(res.data && res.data.status === 'ok', 'Debe responder con status: ok');
      } catch (err) {
        serviceIsAlive = false;
        throw err;
      }
    });

    const ensure = () => {
      if (!serviceIsAlive) ctx.skip(`Servicio ms-modulo2 no responde en ${baseUrl}`);
    };

    await ctx.test('GET /vehiculos lista vehículos', async () => {
      ensure();
      const res = await ctx.get(`${baseUrl}/vehiculos?tipo=BUS&activo=true`);
      ctx.assertEqual(res.status, 200, 'Código de estado');
      ctx.assert(Array.isArray(res.data) && res.data.length > 0, 'Debe haber buses en el seed');
      vehiculoId = res.data[0].id;
    });

    await ctx.test('POST /vehiculos rechaza datos inválidos con 400', async () => {
      ensure();
      const res = await ctx.post(`${baseUrl}/vehiculos`, {});
      ctx.assertEqual(res.status, 400, 'Debe rechazar DTO incompleto con 400');
    });

    await ctx.test('POST /telemetria/posiciones con retraso > 5 emite alerta', async () => {
      ensure();
      if (!vehiculoId) ctx.skip('No hay vehículo de prueba');
      const res = await ctx.post(`${baseUrl}/telemetria/posiciones`, {
        vehiculoId,
        lat: -16.5002,
        lng: -68.1342,
        velocidadKmh: 14.5,
        ocupacionPct: 80,
        retrasoMin: 7,
        paradaCercana: 'PAR-03',
      });
      ctx.assert(res.status === 201 || res.status === 200, `Código esperado 201/200, recibido: ${res.status}`);
      ctx.assertEqual(res.data.alertaEmitida, true, 'Debe publicar bus.retraso');
      ctx.assert(res.data.llegada && res.data.llegada.paradaCodigo === 'PAR-03', 'Debe registrar la llegada');
    });

    await ctx.test('GET /paradas/PAR-03/llegadas devuelve llegadas exactas', async () => {
      ensure();
      const res = await ctx.get(`${baseUrl}/paradas/PAR-03/llegadas`);
      ctx.assertEqual(res.status, 200, 'Código de estado');
      ctx.assert(Array.isArray(res.data) && res.data.length > 0, 'Debe haber llegadas');
    });

    await ctx.test('GET /semaforos lista semáforos NTCIP', async () => {
      ensure();
      const res = await ctx.get(`${baseUrl}/semaforos`);
      ctx.assertEqual(res.status, 200, 'Código de estado');
      const operativo = (res.data || []).find((s) => s.estado !== 'FALLA');
      ctx.assert(operativo, 'Debe existir al menos un semáforo operativo');
      semaforoId = operativo.id;
    });

    await ctx.test('POST /semaforos/prioridad rechaza trama > 256 bytes con 400', async () => {
      ensure();
      if (!semaforoId) ctx.skip('No hay semáforo de prueba');
      const res = await ctx.post(`${baseUrl}/semaforos/prioridad`, {
        semaforoId,
        motivo: 'BUS_RETRASADO',
        faseObjetivo: 'VERDE_NS',
        duracionSeg: 30,
        payloadExtra: 'x'.repeat(300),
      });
      ctx.assertEqual(res.status, 400, 'Debe rechazar mensajes NTCIP mayores a 256 bytes');
    });

    await ctx.test('POST /semaforos/prioridad EMERGENCIA devuelve ACK <= 256 bytes', async () => {
      ensure();
      if (!semaforoId) ctx.skip('No hay semáforo de prueba');
      const res = await ctx.post(`${baseUrl}/semaforos/prioridad`, {
        semaforoId,
        motivo: 'EMERGENCIA',
        faseObjetivo: 'VERDE_NS',
        duracionSeg: 10,
      });
      ctx.assert(res.status === 201 || res.status === 200, `Código esperado 201/200, recibido: ${res.status}`);
      ctx.assertEqual(res.data.estado, 'ACK', 'El controlador debe confirmar con ACK');
      ctx.assert(res.data.bytes <= 256, 'La trama debe medir <= 256 bytes');
    });

    await ctx.test('GET /stats devuelve KPIs de transporte', async () => {
      ensure();
      const res = await ctx.get(`${baseUrl}/stats`);
      ctx.assertEqual(res.status, 200, 'Código de estado');
      ctx.assert(typeof res.data.indicePuntualidadPct === 'number', 'Debe incluir indicePuntualidadPct');
      ctx.assert(Array.isArray(res.data.flujoPorCorredor), 'Debe incluir flujoPorCorredor');
    });
  },
};
