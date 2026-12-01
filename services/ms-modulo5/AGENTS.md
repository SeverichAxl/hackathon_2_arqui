# AGENTS.md – ms-modulo5 · **ms-congestion**

**Dueño:** Jean · **Rol:** Dev Backend · **MVP 3 (80%) – Incisos VI y VII**
**Puerto:** `3005` · **BD:** `db_modulo5` · relacional (Postgres).
**Gateway del front:** `/api/m5` · **Contrato:** [`contracts/modulo5.md`](../../contracts/modulo5.md) (lo escribe Axl)

> ⚠️ **Carpeta aún sin código:** Axl debe copiar `services/ms-template` aquí (puerto, `.env.example`, BD en `docker/init.sql`, rewrite en `next.config.ts`) antes de empezar.

## Qué es este servicio (kata UrbanFlow)
**Predicción de congestión a 30 min**, **re-enrutamiento automático** de buses notificando a conductores y **notificaciones push** a ciudadanos con viaje activo.

## Modelo propuesto (ajustar al contrato)
`Corredor` (código, nombre, capacidad) · `Prediccion` (corredorId, horizonteMin=30, indiceCongestion 0–1, nivel, ts) · `Reenrutamiento` (vehiculoId, corredorOrigen, rutaAlternativa, motivo, msDeteccion, ts) · `Notificacion` (destino CONDUCTOR/CIUDADANO, destinatario, mensaje, leida, ts)

## Endpoints propuestos
**`POST /predicciones/calcular`** · `GET /predicciones` · **`POST /reenrutamientos`** · `GET /reenrutamientos` · `GET /notificaciones?destinatario=` · `PATCH /notificaciones/:id/leer` · `GET /stats`

## Regla de negocio (en el backend)
Predicción simple y explicable: promedio móvil del flujo + factor de hora pico (7–9, 17–19); si índice ≥ 0.7 → re-enrutar buses del corredor y notificar a conductores y ciudadanos afectados. Medir y guardar el tiempo de re-enrutamiento (**< 10 s**). El histórico de 10 años (S3) se documenta en el modelo del data lake.

## Eventos (Kafka / Redpanda)
Consume `bus.retraso`. Publica **`bus.reenrutado`** y `notificacion.enviada`.

Tópicos del sistema: `bus.retraso`, `semaforo.comando`, `bus.reenrutado`, `tarifa.cambiada`, `pago.realizado`, `notificacion.enviada`.
Si Kafka no está operativo a las 19:15 → **Plan B**: el productor hace `POST /eventos` por HTTP al consumidor (mismo formato de mensaje) y el ADR lo documenta.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3005  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- Lee también el [`AGENTS.md` raíz](../../AGENTS.md) y el [plan](../../PLAN_HACKATHON.md).
- **Solo edita archivos dentro de esta carpeta.** Nada de `apps/web`, otros servicios, `docker-compose.yml` ni `services/ms-template`.
- Respeta `contracts/modulo5.md`; si hay que cambiarlo, avisa para que Axl lo acuerde.
- No instales dependencias nuevas sin confirmación (`kafkajs` lo aprueba el equipo una sola vez, para todos).
- BD propia; datos de otros servicios **solo por HTTP o eventos**, nunca leyendo otra BD.
- Validaciones con `class-validator`; errores con excepciones de Nest y mensajes en español.
- Baja lógica (`activo = false`), nunca borrado físico.
- Tras cambiar `prisma/schema.prisma`: `npm run db:setup` y seed realista (montos en Bs).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3005/docs`.
- Al hacer el PR, pasar a Elias endpoints + regla para el informe técnico.

## Hitos (hora real, hackathon 18:30–20:45)
| Hora | Qué |
|---|---|
| 19:30–20:10 | Predicción + re-enrutamiento + notificaciones → **PR 20:10** |
| 20:10–20:30 | Fixes y seed |

## Mis tareas
- [ ] Modelo Prisma según contrato
- [ ] Endpoints y regla de negocio
- [ ] Eventos publicados / consumidos
- [ ] `GET /stats` para el Dashboard
- [ ] Seed realista
