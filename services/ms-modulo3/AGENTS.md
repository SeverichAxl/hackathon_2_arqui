# AGENTS.md – ms-modulo3 · **ms-pagos**

**Dueño:** Laura · **Rol:** Dev Backend · **MVP 1 (60%) – Inciso III**
**Puerto:** `3003` · **BD:** `db_modulo3` · **relacional** (Postgres, transacciones ACID con `prisma.$transaction`).
**Gateway del front:** `/api/m3` · **Contrato:** [`contracts/modulo3.md`](../../contracts/modulo3.md) (lo escribe Axl)

## Qué es este servicio (kata UrbanFlow)
**Pago unificado** con tarjeta física NFC, app móvil y QR. Descuenta automáticamente según la **combinación de modos** del viaje.

## Modelo propuesto (ajustar al contrato)
`MedioPago` (tipo NFC/APP/QR, código, titular, saldo, activo) · `Tarifa` (modo, montoBase, vigenteDesde, activo) · `Viaje` (medioPagoId, modos[], montoCobrado, descuento, ts) · `Recarga`

## Endpoints propuestos
`GET/POST /medios-pago`, `PATCH /medios-pago/:id/baja` · `POST /medios-pago/:id/recargas` · **`POST /viajes/cobrar`** `{medioPagoId, modos:[BUS,METRO,SCOOTER]}` · `GET /viajes?medioPagoId=` · `GET/POST /tarifas`, **`PATCH /tarifas/:id`** · `GET /stats`

## Regla de negocio (en el backend)
Cobro = suma de tarifas con **descuento por transbordo multimodal** (ej. 2º modo −50 %, 3º gratis; se fija en el contrato). Saldo insuficiente → `BadRequestException`. Cobro y descuento de saldo dentro de `$transaction`. Un cambio de tarifa crea una nueva fila vigente (no se sobrescribe).

## Eventos (Kafka / Redpanda)
Publica `tarifa.cambiada` y `pago.realizado`.

Tópicos del sistema: `bus.retraso`, `semaforo.comando`, `bus.reenrutado`, `tarifa.cambiada`, `pago.realizado`, `notificacion.enviada`.
Si Kafka no está operativo a las 19:15 → **Plan B**: el productor hace `POST /eventos` por HTTP al consumidor (mismo formato de mensaje) y el ADR lo documenta.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3003  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- Lee también el [`AGENTS.md` raíz](../../AGENTS.md) y el [plan](../../PLAN_HACKATHON.md).
- **Solo edita archivos dentro de esta carpeta.** Nada de `apps/web`, otros servicios, `docker-compose.yml` ni `services/ms-template`.
- Respeta `contracts/modulo3.md`; si hay que cambiarlo, avisa para que Axl lo acuerde.
- No instales dependencias nuevas sin confirmación (`kafkajs` lo aprueba el equipo una sola vez, para todos).
- BD propia; datos de otros servicios **solo por HTTP o eventos**, nunca leyendo otra BD.
- Validaciones con `class-validator`; errores con excepciones de Nest y mensajes en español.
- Baja lógica (`activo = false`), nunca borrado físico.
- Tras cambiar `prisma/schema.prisma`: `npm run db:setup` y seed realista (montos en Bs).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3003/docs`.
- Al hacer el PR, pasar a Elias endpoints + regla para el informe técnico.

## Hitos (hora real, hackathon 18:30–20:45)
| Hora | Qué |
|---|---|
| 18:45–19:00 | Setup, modelos, seed de tarifas y medios de pago |
| 19:00–19:25 | Cobro multimodal + recargas → **PR 19:25** |
| 19:30 | → pasa a `ms-modulo4` (movilidad) |

## Mis tareas
- [ ] Modelo Prisma según contrato
- [ ] Endpoints y regla de negocio
- [ ] Eventos publicados / consumidos
- [ ] `GET /stats` para el Dashboard
- [ ] Seed realista
