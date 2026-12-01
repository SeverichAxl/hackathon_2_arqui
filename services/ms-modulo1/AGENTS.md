# AGENTS.md – ms-modulo1 · **ms-rutas**

**Dueño Backend:** Jean · **Dueña Frontend:** Luciana (`apps/web/app/modulo1`) · **MVP 1 (60%) – Inciso I + Privacidad de Viaje**
**Puerto:** `3001` · **BD:** `db_modulo1` · **Modelo de Grafo** (`Nodo` = parada/estación/zona, `Arista` = tramo dirigido multimodal; Neo4j en producción AWS, ADR 003).
**Gateway del front:** `/api/m1` · **Contrato oficial:** [`contracts/modulo1.md`](../../contracts/modulo1.md) · **ER de referencia:** `docs_referenciales/03_catalogo_rastreo.mmd` y `02_viajes_pagos.mmd`.

## Qué es este servicio (kata UrbanFlow)
**Planificación de rutas multimodales** (`BUS`, `METRO`, `SCOOTER`, `BICI`, `CARPOOL`, `CAMINATA`) con cálculo de **tiempo, costo y huella de CO₂** (y ahorro frente a auto particular `170 g/km`), más gestión del ciclo del viaje (`iniciar` → `finalizar`) aplicando **privacidad diferencial / anonimización** al concluir el viaje.

## Entidades del contrato (`contracts/modulo1.md`)
- `Nodo` (`codigo`, `nombre`, `tipo`: `PARADA | ESTACION | INTERSECCION | ZONA_MICROMOVILIDAD`, `corredor`, `lat`, `lng`, `activo`)
- `Arista` (`origenId`, `destinoId`, `modo`, `lineaCodigo`, `distanciaKm`, `minutosBase`, `costoBaseBs`, `factorCo2GKm`, `penalizacionMin`, `activo`)
- `PlanRuta` (`origenId`, `destinoId`, `criterio`: `TIEMPO | COSTO | CO2`, `estado`: `PLANIFICADO | ACTIVO | FINALIZADO`, `ciudadanoRef`, `origenGeohashAnonimo`, `destinoGeohashAnonimo`, `modosUsados`, `tiempoTotalMin`, `costoTotalBs`, `co2EmitidoG`, `co2EvitadoG`, `opcionesJson`, `ubicacionPurgadaEn`)

## Endpoints clave a implementar
- `GET/POST/PATCH /nodos`, `PATCH /nodos/:id/baja`
- `GET/POST /aristas`, `PATCH /aristas/:id/baja`
- **`POST /rutas/planificar`** `{ origenId, destinoId, criterio, ciudadanoRef? }` → devuelve hasta 3 opciones (óptima en tiempo, costo y CO₂) con Dijkstra en TypeScript excluyendo `activo = false`.
- **`POST /rutas/:id/iniciar`** y **`PATCH /rutas/:id/finalizar`** → al finalizar, purga `ciudadanoRef = null`, marca `ubicacionPurgadaEn` y guarda solo `origenGeohashAnonimo` / `destinoGeohashAnonimo` (RNF privacidad diferencial).
- **`GET /rutas/alternativa?origenId=&destinoId=&evitarCorredor=`** → consultado por `ms-modulo5` (`ms-congestion`) para re-enrutar buses en `< 10 s`.
- `GET /rutas/historial`, `GET /stats`, `POST /eventos` (ya incluido en `src/eventos`), `GET /health`.

## Eventos (Kafka / Redpanda + Plan B HTTP en `src/eventos`)
- Usa `EventosService` (`src/eventos/eventos.service.ts`) que soporta Kafka (`localhost:9092`) y fallback automático por HTTP (`POST /eventos`).
- Consume `bus.reenrutado` (penaliza o desactiva aristas del corredor afectado) y `tarifa.cambiada` (opcional).

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3001  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- Lee el [`AGENTS.md` raíz](../../AGENTS.md), [`PLAN_HACKATHON.md`](../../PLAN_HACKATHON.md) y **respeta estrictamente [`contracts/modulo1.md`](../../contracts/modulo1.md)**.
- **Solo edita archivos dentro de `services/ms-modulo1/`.**
- No instales dependencias nuevas sin confirmación. No hagas commit/push salvo que el usuario lo pida.
- Baja lógica (`activo = false`), nunca borrado físico.
- Verificar antes de terminar: `npm run build` sin errores y endpoints visibles en `http://localhost:3001/docs`.

## Mis tareas (Jean)
- [ ] Reemplazar/ampliar `prisma/schema.prisma` con `Nodo`, `Arista`, `PlanRuta` y seed realista (~12–15 paradas y tramos multimodales en Bs)
- [ ] Implementar Dijkstra multimodal en `POST /rutas/planificar` y `GET /rutas/alternativa`
- [ ] Implementar anonimización en `PATCH /rutas/:id/finalizar`
- [ ] Exponer `GET /stats` con `co2EvitadoTotalG` y rutas por modo para el Panel de Analítica
