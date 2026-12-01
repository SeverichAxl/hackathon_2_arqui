/**
 * scripts/smoke/checks/modulo6.js
 * Pruebas smoke para ms-modulo6 (ms-auditoria: trazabilidad append-only y hash encadenado).
 *
 * Mantenido por: Elias
 * Contrato: contracts/modulo6.md
 * Puerto: 3006 (directo) o /api/m6 (gateway)
 */

module.exports = {
  name: 'Módulo 6 - ms-auditoria (Append-Only + Hash Encadenado SHA-256)',
  owner: 'Elias',
  run: async (ctx) => {
    const { urls } = ctx;
    const baseUrl = process.env.USE_GATEWAY ? `${urls.gateway}/api/m6` : urls.modulo6;
    let serviceIsAlive = true;

    await ctx.test('ms-modulo6 está arriba y reporta health ok', async () => {
      try {
        const res = await ctx.get(`${baseUrl}/health`);
        ctx.assertEqual(res.status, 200, 'Código de estado');
        ctx.assert(res.data && res.data.status === 'ok', 'Debe responder con status: ok');
      } catch (err) {
        serviceIsAlive = false;
        throw err;
      }
    });

    await ctx.test('GET /eventos lista eventos auditables inmutables', async () => {
      if (!serviceIsAlive) ctx.skip(`Servicio ms-modulo6 no responde en ${baseUrl}`);
      const res = await ctx.get(`${baseUrl}/eventos`);
      ctx.assertEqual(res.status, 200, 'Código de estado');
      ctx.assert(Array.isArray(res.data), 'La respuesta debe ser un array de eventos');
    });

    await ctx.test('GET /eventos/verificar valida integridad de las cadenas SHA-256', async () => {
      if (!serviceIsAlive) ctx.skip(`Servicio ms-modulo6 no responde en ${baseUrl}`);
      const res = await ctx.get(`${baseUrl}/eventos/verificar`);
      ctx.assertEqual(res.status, 200, 'Código de estado');
      ctx.assert(res.data && res.data.integro === true, 'La cadena de hashes debe ser íntegra');
    });

    await ctx.test('GET /stats devuelve métricas regulatorias', async () => {
      if (!serviceIsAlive) ctx.skip(`Servicio ms-modulo6 no responde en ${baseUrl}`);
      const res = await ctx.get(`${baseUrl}/stats`);
      ctx.assertEqual(res.status, 200, 'Código de estado');
      ctx.assert(res.data && typeof res.data.total === 'number', 'Debe incluir total de eventos');
    });
  },
};
