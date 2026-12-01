# AGENTS.md – ms-modulo2 · **ms-transporte**

**Dueño:** Elias · **Rol:** Dev Backend · **MVP 1 (60%) – Inciso II · MVP 2 (70%) – Inciso IV**
**Puerto:** `3002` · **BD:** `db_modulo2` · **time-series**: tabla `PosicionGPS` indexada por `(vehiculoId, ts)` (hypertable TimescaleDB si Axl activa esa imagen; si no, Postgres con índice temporal).
**Gateway del front:** `/api/m2` · **Contrato:** [`contracts/modulo2.md`](../../contracts/modulo2.md) (lo escribe Axl)

## Qué es este servicio (kata UrbanFlow)
**Rastreo en tiempo real** de buses y metros (posición GPS → llegadas a cada parada) y **control de semáforos inteligentes** con prioridad.

## Modelo propuesto (ajustar al contrato)
`Vehiculo` (código, tipo BUS/METRO, línea, conductor, emergencia, activo) · `PosicionGPS` (vehiculoId, lat, lng, velocidad, ts) · `Llegada` (vehiculoId, paradaCodigo, horaProgramada, horaReal, retrasoMin) · `Semaforo` (código, intersección, estado) · `ComandoSemaforo` (semaforoId, motivo BUS_RETRASADO/EMERGENCIA, payload, bytes, ts)

## Endpoints propuestos
`GET/POST /vehiculos` · **`POST /telemetria/posiciones`** (ingesta) · `GET /vehiculos/:id/ultima-posicion` · `GET /paradas/:codigo/llegadas` · `GET /semaforos` · **`POST /semaforos/prioridad`** · `GET /semaforos/comandos` · `GET /stats`

## Regla de negocio (en el backend)
Si `retrasoMin > 5` → publicar `bus.retraso` y generar comando de prioridad al semáforo. Vehículo de emergencia → prioridad inmediata. **Mensaje NTCIP ≤ 256 bytes**: validar `Buffer.byteLength(payload) <= 256` o rechazar con `BadRequestException`.

## Eventos (Kafka / Redpanda)
Publica `bus.retraso`, `semaforo.comando`. Consume `bus.reenrutado` (actualiza la ruta del vehículo).

Tópicos del sistema: `bus.retraso`, `semaforo.comando`, `bus.reenrutado`, `tarifa.cambiada`, `pago.realizado`, `notificacion.enviada`.
Si Kafka no está operativo a las 19:15 → **Plan B**: el productor hace `POST /eventos` por HTTP al consumidor (mismo formato de mensaje) y el ADR lo documenta.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3002  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- Lee también el [`AGENTS.md` raíz](../../AGENTS.md) y el [plan](../../PLAN_HACKATHON.md).
- **Solo edita archivos dentro de esta carpeta.** Nada de `apps/web`, otros servicios, `docker-compose.yml` ni `services/ms-template`.
- Respeta `contracts/modulo2.md`; si hay que cambiarlo, avisa para que Axl lo acuerde.
- No instales dependencias nuevas sin confirmación (`kafkajs` lo aprueba el equipo una sola vez, para todos).
- BD propia; datos de otros servicios **solo por HTTP o eventos**, nunca leyendo otra BD.
- Validaciones con `class-validator`; errores con excepciones de Nest y mensajes en español.
- Baja lógica (`activo = false`), nunca borrado físico.
- Tras cambiar `prisma/schema.prisma`: `npm run db:setup` y seed realista (montos en Bs).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3002/docs`.
- Al hacer el PR, pasar a Elias endpoints + regla para el informe técnico.

## Hitos (hora real, hackathon 18:30–20:45)
| Hora | Qué |
|---|---|
| 18:45–19:00 | Setup, modelos Vehiculo/PosicionGPS/Llegada, seed |
| 19:00–19:25 | Ingesta GPS + llegadas + evento `bus.retraso` → **PR 19:25** |
| 19:30–19:55 | Semáforos + regla 256 bytes → **PR 19:55** |
| 20:00 | → pasa a `ms-modulo6` (auditoría) |

## Mis tareas
- [ ] Modelo Prisma según contrato
- [ ] Endpoints y regla de negocio
- [ ] Eventos publicados / consumidos
- [ ] `GET /stats` para el Dashboard
- [ ] Seed realista
