# AGENTS.md – ms-modulo1 · **ms-rutas**

**Dueño:** Jean · **Rol:** Dev Backend · **MVP 1 (60%) – Inciso I**
**Puerto:** `3001` · **BD:** `db_modulo1` · **modelo de grafo** (tablas `Nodo` = parada/estación, `Arista` = tramo con modo, minutos, costo, distancia). En producción: Neo4j (ADR).
**Gateway del front:** `/api/m1` · **Contrato:** [`contracts/modulo1.md`](../../contracts/modulo1.md) (lo escribe Axl)

## Qué es este servicio (kata UrbanFlow)
**Planificación de rutas multimodales** (bus + metro + scooter + caminata) con estimación de **tiempo, costo y huella de CO₂** por opción. Es el servicio central de la red: paradas, líneas y tramos.

## Modelo propuesto (ajustar al contrato)
`Nodo` (código, nombre, tipo BUS/METRO/SCOOTER/CICLOVIA, lat, lng, activo) · `Arista` (origenId, destinoId, modo, minutos, costoBs, distanciaKm, activo) · `PlanRuta` (histórico de consultas)

## Endpoints propuestos
`GET/POST/PATCH /nodos`, `PATCH /nodos/:id/baja` · `GET/POST /aristas` · **`POST /rutas/planificar`** `{origenId, destinoId, criterio: TIEMPO|COSTO|CO2}` → 3 opciones ordenadas · `GET /rutas/historial` · `GET /stats`

## Regla de negocio (en el backend)
Dijkstra sobre el grafo en TypeScript (sin librerías). CO₂ por modo (ej. bus 80 g/km, metro 30, scooter 10, caminata 0; auto 170 como referencia para 'CO₂ evitado'). Excluir aristas con `activo=false` (desvíos).

## Eventos (Kafka / Redpanda)
Consume `bus.reenrutado` (opcional, para marcar tramos desviados). No publica.

Tópicos del sistema: `bus.retraso`, `semaforo.comando`, `bus.reenrutado`, `tarifa.cambiada`, `pago.realizado`, `notificacion.enviada`.
Si Kafka no está operativo a las 19:15 → **Plan B**: el productor hace `POST /eventos` por HTTP al consumidor (mismo formato de mensaje) y el ADR lo documenta.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3001  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- Lee también el [`AGENTS.md` raíz](../../AGENTS.md) y el [plan](../../PLAN_HACKATHON.md).
- **Solo edita archivos dentro de esta carpeta.** Nada de `apps/web`, otros servicios, `docker-compose.yml` ni `services/ms-template`.
- Respeta `contracts/modulo1.md`; si hay que cambiarlo, avisa para que Axl lo acuerde.
- No instales dependencias nuevas sin confirmación (`kafkajs` lo aprueba el equipo una sola vez, para todos).
- BD propia; datos de otros servicios **solo por HTTP o eventos**, nunca leyendo otra BD.
- Validaciones con `class-validator`; errores con excepciones de Nest y mensajes en español.
- Baja lógica (`activo = false`), nunca borrado físico.
- Tras cambiar `prisma/schema.prisma`: `npm run db:setup` y seed realista (montos en Bs).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3001/docs`.
- Al hacer el PR, pasar a Elias endpoints + regla para el informe técnico.

## Hitos (hora real, hackathon 18:30–20:45)
| Hora | Qué |
|---|---|
| 18:45–19:00 | Setup, modelo Nodo/Arista, seed de red (≈15 paradas, 3 modos) |
| 19:00–19:25 | `POST /rutas/planificar` + CRUD → **PR 19:25** |
| 19:30 | → pasa a `ms-modulo5` (congestión) |

## Mis tareas
- [ ] Modelo Prisma según contrato
- [ ] Endpoints y regla de negocio
- [ ] Eventos publicados / consumidos
- [ ] `GET /stats` para el Dashboard
- [ ] Seed realista
