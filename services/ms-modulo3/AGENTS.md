# AGENTS.md – ms-modulo3 · **ms-pagos**

**Dueña Backend:** Laura · **Dueña Frontend:** Luciana (`apps/web/app/modulo3`) · **MVP 1 (60%) – Inciso III**
**Puerto:** `3003` · **BD:** `db_modulo3` · **Relacional ACID** (PostgreSQL con `prisma.$transaction`, tarifas versionadas inmutables y trazabilidad de cambios hacia auditoría).
**Gateway del front:** `/api/m3` · **Contrato oficial:** [`contracts/modulo3.md`](../../contracts/modulo3.md) · **ER de referencia:** `docs_referenciales/02_viajes_pagos.mmd`.

## Qué es este servicio (kata UrbanFlow)
**Sistema de pago unificado** con tarjeta física `NFC`, `APP` móvil y código `QR`, integrado con entidades financieras (`LegadoClient`), que descuenta automáticamente según la **combinación de modos** usada en un viaje y audita cada cambio de tarifa.

## Entidades del contrato (`contracts/modulo3.md`)
- `MedioPago` (`codigo`, `titular`, `tipo`: `NFC | APP | QR`, `saldoBs`, `entidadFinanciera`, `activo`)
- `Tarifa` (`modo`: `BUS | METRO | SCOOTER | BICI | CARPOOL`, `montoBaseBs`, `version`, `vigenteDesde`, `vigenteHasta`, `motivo`, `creadoPor`, `eventoAuditoriaId`, `activo`)
- `Viaje` (`medioPagoId`, `modos`, `montoBrutoBs`, `descuentoBs`, `montoCobradoBs`, `detalleTramos` JSON, `referenciaBancaria`, `estado`, `ts`)
- `Recarga` (`medioPagoId`, `montoBs`, `entidadFinanciera`, `ts`)

## Endpoints clave a implementar
- `GET/POST /medios-pago`, `PATCH /medios-pago/:id/baja`
- **`POST /medios-pago/:id/recargas`**
- **`POST /viajes/cobrar`** `{ medioPagoId, modos: ["BUS", "METRO", "SCOOTER"] }` → aplica descuento multimodal (1er modo 100%, 2do modo -50%, 3er+ modo -75%; `CAMINATA` = 0 Bs), valida saldo y descuenta en `prisma.$transaction`.
- `GET /viajes?medioPagoId=`
- `GET /tarifas?soloVigentes=true`
- **`POST /tarifas/cambiar`** (y `PATCH /tarifas/:id`) → **nunca sobrescribe** la tarifa anterior: cierra `vigenteHasta = now()`, `activo = false`, crea nueva fila `version + 1` con `eventoAuditoriaId` UUID y publica `tarifa.cambiada` hacia `ms-modulo6` (`ms-auditoria`).
- `GET /stats`, `POST /eventos`, `GET /health`.

## Eventos (Kafka / Redpanda + Plan B HTTP en `src/eventos`)
- **Publica:** `tarifa.cambiada` (con `eventoOrigenId`, `payloadAntes` y `payloadDespues` hacia `ms-modulo6` cadena `TARIFA` — usa `EventosService` que envía por Kafka y respalda por HTTP a `MS_MODULO6_URL/eventos`) y `pago.realizado`.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3003  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- **Solo edita archivos dentro de `services/ms-modulo3/`.** Respeta [`contracts/modulo3.md`](../../contracts/modulo3.md).
- No instales dependencias nuevas sin confirmación. Baja lógica (`activo = false`), y en `Tarifa` versionado inmutable.
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3003/docs`.

## Mis tareas (Laura – parte 1, 18:45–19:25)
- [ ] Modelos `MedioPago`, `Tarifa`, `Viaje`, `Recarga` y seed realista en Bs
- [ ] `POST /viajes/cobrar` con cálculo por combinación de modos y `$transaction` ACID
- [ ] `POST /medios-pago/:id/recargas`
- [ ] `POST /tarifas/cambiar` versionado + emisión de `tarifa.cambiada` hacia `ms-auditoria`
- [ ] `GET /stats` para el Panel de Analítica
