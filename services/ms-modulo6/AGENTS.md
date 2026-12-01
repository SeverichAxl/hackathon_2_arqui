# AGENTS.md – ms-modulo6 · **ms-auditoria**

**Dueño:** Elias · **Rol:** Dev Backend · **MVP 4 (100%) – Contexto adicional b)**
**Puerto:** `3006` · **BD:** `db_modulo6` · **append-only** (Postgres; solo INSERT, sin UPDATE ni DELETE).
**Gateway del front:** `/api/m6` · **Contrato:** [`contracts/modulo6.md`](../../contracts/modulo6.md) (lo escribe Axl)

> ⚠️ **Carpeta aún sin código:** Axl debe copiar `services/ms-template` aquí (puerto, `.env.example`, BD en `docker/init.sql`, rewrite en `next.config.ts`) antes de empezar.

## Qué es este servicio (kata UrbanFlow)
**Trazabilidad regulatoria**: registro inmutable de todos los **re-enrutamientos** y **cambios de tarifa** para la auditoría trimestral.

## Modelo propuesto (ajustar al contrato)
`EventoAuditoria` (id, tipo REENRUTAMIENTO/CAMBIO_TARIFA, servicioOrigen, entidadId, payload JSON, hash, hashAnterior, ts)

## Endpoints propuestos
`GET /eventos?tipo=&desde=&hasta=` · `GET /eventos/:id` · **`GET /eventos/verificar`** (integridad de la cadena de hashes) · `GET /reportes/trimestral?anio=&trimestre=` · `GET /stats`

## Regla de negocio (en el backend)
Consumir `bus.reenrutado` y `tarifa.cambiada` y guardar con **hash encadenado** (SHA-256 de payload + hash anterior, con `crypto` nativo). Ningún endpoint modifica ni borra: aquí no hay ni siquiera baja lógica.

## Eventos (Kafka / Redpanda)
Consume `bus.reenrutado`, `tarifa.cambiada`. No publica.

Tópicos del sistema: `bus.retraso`, `semaforo.comando`, `bus.reenrutado`, `tarifa.cambiada`, `pago.realizado`, `notificacion.enviada`.
Si Kafka no está operativo a las 19:15 → **Plan B**: el productor hace `POST /eventos` por HTTP al consumidor (mismo formato de mensaje) y el ADR lo documenta.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3006  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- Lee también el [`AGENTS.md` raíz](../../AGENTS.md) y el [plan](../../PLAN_HACKATHON.md).
- **Solo edita archivos dentro de esta carpeta.** Nada de `apps/web`, otros servicios, `docker-compose.yml` ni `services/ms-template`.
- Respeta `contracts/modulo6.md`; si hay que cambiarlo, avisa para que Axl lo acuerde.
- No instales dependencias nuevas sin confirmación (`kafkajs` lo aprueba el equipo una sola vez, para todos).
- BD propia; datos de otros servicios **solo por HTTP o eventos**, nunca leyendo otra BD.
- Validaciones con `class-validator`; errores con excepciones de Nest y mensajes en español.
- Baja lógica (`activo = false`), nunca borrado físico.
- Tras cambiar `prisma/schema.prisma`: `npm run db:setup` y seed realista (montos en Bs).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3006/docs`.
- Al hacer el PR, pasar a Elias endpoints + regla para el informe técnico.

## Hitos (hora real, hackathon 18:30–20:45)
| Hora | Qué |
|---|---|
| 20:00–20:25 | Consumidor + hash encadenado + reporte → **PR 20:25** |

## Mis tareas
- [ ] Modelo Prisma según contrato
- [ ] Endpoints y regla de negocio
- [ ] Eventos publicados / consumidos
- [ ] `GET /stats` para el Dashboard
- [ ] Seed realista
