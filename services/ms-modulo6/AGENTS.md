# AGENTS.md – ms-modulo6 · **ms-auditoria**

**Dueño Backend:** Elias · **Dueña Frontend:** Luciana (`apps/web/app/modulo6`) · **MVP 4 (100%) – Contexto Adicional b)**
**Puerto:** `3006` · **BD:** `db_modulo6` · **Append-Only Inmutable** (PostgreSQL: solo `INSERT`, prohibido `UPDATE`, `DELETE` e incluso baja lógica).
**Gateway del front:** `/api/m6` · **Contrato oficial:** [`contracts/modulo6.md`](../../contracts/modulo6.md) · **ER de referencia:** `docs_referenciales/05_prediccion_reenrutamiento_notif_auditoria.mmd`.

> ✅ **Base preconfigurada lista en esta carpeta:** Ya cuentas con `EventoAuditoria`, `CheckpointAuditoria`, cálculo de hash encadenado SHA-256 por `cadena`, idempotencia por `eventoOrigenId`, verificación criptográfica y reporte trimestral listos en `src/eventos-auditoria/` para conectar consumidores o pulir detalles.

## Qué es este servicio (kata UrbanFlow)
**Trazabilidad regulatoria trimestral** para el Ente Regulador de Transporte Nacional: almacena de forma inmutable todos los eventos de **re-enrutamientos** (`cadena = "REENRUTAMIENTO"`) y **cambios de tarifa** (`cadena = "TARIFA"`), enlazados con **hash encadenado SHA-256** y cierres por trimestre (`CheckpointAuditoria`).

## Entidades del contrato (`contracts/modulo6.md`)
- `EventoAuditoria` (`id`, `cadena`: `REENRUTAMIENTO | TARIFA`, `secuencia`, `eventoOrigenId` `@unique`, `correlacionId`, `tipo`, `etapa`, `servicioOrigen`, `entidad`, `entidadId`, `actorTipo`, `actorId`, `payloadAntes`, `payloadDespues`, `hashPrevio`, `hashActual`, `ts`)
- `CheckpointAuditoria` (`id`, `cadena`, `trimestre`, `secuenciaDesde`, `secuenciaHasta`, `hashRaiz`, `firmadoPor`, `cerradoEn`)

## Endpoints implementados / del contrato
- `GET /eventos?cadena=&tipo=&desde=&hasta=`
- **`GET /eventos/verificar?cadena=`** → recalcula toda la cadena de hashes SHA-256 desde `"GENESIS"` y certifica integridad.
- `GET /eventos/:id`
- **`POST /eventos`** → acepta tanto el DTO directo como el sobre `{ topico, payload }` de Kafka/Plan B HTTP, con idempotencia por `eventoOrigenId`.
- **`GET /reportes/trimestral?anio=2026&trimestre=4`** y **`POST /checkpoints/sellar`**
- `GET /stats` y `GET /health`.

## Eventos (Kafka / Redpanda + Plan B HTTP)
- **Consume:** `bus.reenrutado` (desde `ms-modulo5`) y `tarifa.cambiada` (desde `ms-modulo3`). No publica.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3006  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- **Solo edita archivos dentro de `services/ms-modulo6/`.** Respeta [`contracts/modulo6.md`](../../contracts/modulo6.md).
- **REGLA ESTRICTA DE AUDITORÍA:** Este servicio es **100 % append-only**. Jamás agregues endpoints ni métodos `update`, `delete` ni baja lógica (`activo = false`) sobre `EventoAuditoria`.
- No instales dependencias nuevas sin confirmación.
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3006/docs`.

## Mis tareas (Elias – parte 2, 20:00–20:25)
- [ ] Ejecutar `npm run db:setup` y validar cadena de hashes inicial en Swagger (`/docs`)
- [ ] Verificar recepción de eventos `bus.reenrutado` y `tarifa.cambiada` desde `ms-modulo5` y `ms-modulo3` (vía Kafka o `POST /eventos`)
- [ ] Probar `GET /eventos/verificar` y `GET /reportes/trimestral` con el frontend de Luciana (`app/modulo6`)
