/**
 * scripts/smoke/checks/modulo5.js
 * Pruebas smoke para ms-modulo5 (ms-congestion: predicción, re-enrutamiento y notificaciones).
 *
 * Mantenido por: Jean
 * Contrato: contracts/modulo5.md
 * Puerto: 3005 (directo) o /api/m5 (gateway)
 */

module.exports = {
  name: 'Módulo 5 - ms-congestion (Predicción, Re-enrutamiento y Notificaciones)',
  owner: 'Jean',
  run: async (ctx) => {
    const { urls } = ctx;
    const baseUrl = process.env.USE_GATEWAY ? `${urls.gateway}/api/m5` : urls.modulo5;
    let serviceIsAlive = true;

    await ctx.test('ms-modulo5 está arriba y reporta health ok', async () => {
      try {
        const res = await ctx.get(`${baseUrl}/health`);
        ctx.assertEqual(res.status, 200, 'Código de estado');
        ctx.assert(res.data && res.data.status === 'ok', 'Debe responder con status: ok');
      } catch (err) {
        serviceIsAlive = false;
        throw err;
      }
    });

    await ctx.test('GET /stats o /registros/stats devuelve métricas para analítica', async () => {
      if (!serviceIsAlive) ctx.skip(`Servicio ms-modulo5 no responde en ${baseUrl}`);
      let res = await ctx.get(`${baseUrl}/stats`).catch(() => null);
      if (!res || res.status === 404) {
        res = await ctx.get(`${baseUrl}/registros/stats`);
      }
      ctx.assertEqual(res.status, 200, 'Código de estado de stats');
    });
  },
};
