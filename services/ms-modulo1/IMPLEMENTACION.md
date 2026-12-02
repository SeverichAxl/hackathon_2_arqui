# M1 — Rutas multimodales

Implementa HU-01 a HU-04 del documento UrbanFlow y el ciclo del viaje del contrato M1.

## Puesta en marcha

Con PostgreSQL del equipo disponible en localhost:5433:

```powershell
Copy-Item .env.example .env # solo si todavía no existe
npm.cmd install --package-lock=false
npm.cmd run db:setup
npm.cmd run build
node --test test/*.test.cjs
npm.cmd run start:dev
```

Swagger: http://localhost:3001/docs. El seed agrega 12 nodos y 30 tramos dirigidos con los seis modos, sin borrar datos ni reactivar bajas. Consulte `GET /nodos` para obtener IDs; el par de demostración es `PAR-01` → `PAR-06`.

```json
{ "origenId": 1, "destinoId": 6, "criterio": "TIEMPO", "ciudadanoRef": "USR-CIUD-104" }
```

Enviar a `POST /rutas/planificar`. Las opciones son óptimas por tiempo, costo y CO₂, sin duplicar caminos coincidentes, ordenadas por el criterio elegido. Tiempo incluye `penalizacionMin`; costo suma las tarifas referenciales de los tramos (el cobro y descuento definitivo corresponde a M3). Al iniciar se usa la primera opción del plan, ya que el contrato no define un selector de opción. Se rechaza iniciar si se desactivó algún tramo de esa opción.

`POST /rutas/:planId/iniciar` recibe `{ "ciudadanoRef": "USR-CIUD-104" }`. Después, `PATCH /rutas/:planId/finalizar` purga identidad, origen/destino exactos y `opcionesJson`; conserva métricas y geohashes de precisión 4 con ruido Laplace. Inicio y finalización repetidos son idempotentes. El historial general omite `ciudadanoRef`.

**Aclaración para Axl:** el contrato pide conservar únicamente ubicación aproximada al finalizar; por ello `origenId` y `destinoId` pasan a `null` y `opcionesJson` a `[]` en viajes finalizados. Se mantienen obligatorios al planificar. El ruido implementado es una demostración, no una certificación de privacidad diferencial del sistema completo. El contrato no define autenticación; `ciudadanoRef` no reemplaza una identidad autenticada.

`GET /stats` cuenta las emisiones evitadas y modos de viajes **finalizados**, para no atribuir ahorros a consultas de rutas que nunca se realizaron.

## Integración por eventos

Se registran consumidores antes del inicio del bus de eventos. HTTP alternativo: `POST /eventos` con `{ "topico": "bus.reenrutado", "payload": { "aristasAfectadas": [1, 2], "etapa": "EMITIDO" } }`. También se acepta `corredorCodigo` (p. ej. `COR-CENTRO`), `corredorOrigen` o `corredor`. Los eventos sin segmento/corredor válido se rechazan; `DETECTADO` y `RECONOCIDO` no vuelven a aplicar desvíos. Dar de baja un corredor desactiva sus tramos adyacentes; la consulta de alternativa permite salir/llegar a extremos pero evita sus nodos intermedios.

`tarifa.cambiada` admite `{ "payloadDespues": { "modo": "BUS", "montoBaseBs": 2, "version": 2 } }` como payload, o esos campos directamente. La proyección local de versiones ignora eventos antiguos/duplicados y actualiza costos referenciales sin consultar la BD de pagos.

`Registro` se conserva en el esquema por compatibilidad con datos anteriores; sus endpoints ya no se montan. No se elimina información del esqueleto.
