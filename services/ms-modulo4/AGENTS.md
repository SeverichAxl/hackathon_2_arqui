# AGENTS.md – ms-modulo4 · **ms-movilidad**

**Dueño:** Laura · **Rol:** Dev Backend · **MVP 2 (70%) – Inciso V**
**Puerto:** `3004` · **BD:** `db_modulo4` · relacional (Postgres).
**Gateway del front:** `/api/m4` · **Contrato:** [`contracts/modulo4.md`](../../contracts/modulo4.md) (lo escribe Axl)

## Qué es este servicio (kata UrbanFlow)
**Scooters y bicicletas compartidas**: disponibilidad, reservas, desbloqueo remoto y reportes de daños.

## Modelo propuesto (ajustar al contrato)
`Unidad` (código, tipo SCOOTER/BICI, proveedor, estado DISPONIBLE/RESERVADA/EN_USO/DANADA, bateria, lat, lng, activo) · `Reserva` (unidadId, usuario, expiraEn, estado) · `ReporteDanio` (unidadId, descripcion, severidad, ts)

## Endpoints propuestos
`GET /unidades?estado=&tipo=` · `POST /unidades` · **`POST /reservas`** · **`PATCH /reservas/:id/desbloquear`** · `PATCH /reservas/:id/finalizar` · **`POST /unidades/:id/danios`** · `GET /stats`

## Regla de negocio (en el backend)
Solo se reserva una unidad `DISPONIBLE` con batería ≥ 20 %. La reserva expira a los 10 min. Desbloqueo solo por el titular de la reserva vigente. Un reporte de daño pasa la unidad a `DANADA` (no reservable).

## Eventos (Kafka / Redpanda)
Publica `unidad.danada` (opcional).

Tópicos del sistema: `bus.retraso`, `semaforo.comando`, `bus.reenrutado`, `tarifa.cambiada`, `pago.realizado`, `notificacion.enviada`.
Si Kafka no está operativo a las 19:15 → **Plan B**: el productor hace `POST /eventos` por HTTP al consumidor (mismo formato de mensaje) y el ADR lo documenta.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3004  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- Lee también el [`AGENTS.md` raíz](../../AGENTS.md) y el [plan](../../PLAN_HACKATHON.md).
- **Solo edita archivos dentro de esta carpeta.** Nada de `apps/web`, otros servicios, `docker-compose.yml` ni `services/ms-template`.
- Respeta `contracts/modulo4.md`; si hay que cambiarlo, avisa para que Axl lo acuerde.
- No instales dependencias nuevas sin confirmación (`kafkajs` lo aprueba el equipo una sola vez, para todos).
- BD propia; datos de otros servicios **solo por HTTP o eventos**, nunca leyendo otra BD.
- Validaciones con `class-validator`; errores con excepciones de Nest y mensajes en español.
- Baja lógica (`activo = false`), nunca borrado físico.
- Tras cambiar `prisma/schema.prisma`: `npm run db:setup` y seed realista (montos en Bs).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3004/docs`.
- Al hacer el PR, pasar a Elias endpoints + regla para el informe técnico.

## Hitos (hora real, hackathon 18:30–20:45)
| Hora | Qué |
|---|---|
| 19:30–19:55 | Reservas, desbloqueo y daños → **PR 19:55** |
| 20:00–20:30 | Apoyo a ms-modulo5/6, seed y fixes |

## Mis tareas
- [ ] Modelo Prisma según contrato
- [ ] Endpoints y regla de negocio
- [ ] Eventos publicados / consumidos
- [ ] `GET /stats` para el Dashboard
- [ ] Seed realista
