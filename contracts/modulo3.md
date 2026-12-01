# Contrato API – ms-modulo3 · **ms-pagos** (puerto `3003` · gateway `/api/m3`)

> **Dueña Backend:** Laura · **Dueña Frontend:** Luciana · **MVP 1 (60%) – Inciso III**
> **Persistencia:** **Relacional ACID** en `db_modulo3` (PostgreSQL con `prisma.$transaction`, tarifas versionadas inmutables y outbox auditable).

## 1. Entidades principales (alineadas a `02_viajes_pagos.mmd`)

### `MedioPago` (`MONEDERO` + `MEDIO_PAGO`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| codigo | string | sí | único (hash/serial tarjeta NFC, QR o wallet APP), ej. `"NFC-8841"` |
| titular | string | sí | ciudadano titular |
| tipo | string | sí | `NFC \| APP \| QR` |
| saldoBs | decimal | auto | saldo actual en Bs (`default: 0`) |
| entidadFinanciera | string | auto | ej. `"Banco Unión"`, `"BNB"` (`ENTIDAD_FINANCIERA`) |
| activo | boolean | auto | baja lógica (`default: true`) |

### `Tarifa` (`TARIFA` versionada e inmutable)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| modo | string | sí | `BUS \| METRO \| SCOOTER \| BICI \| CARPOOL` |
| montoBaseBs | decimal | sí | monto en Bs (> 0) |
| version | int | auto | monótona por modo (`1, 2, 3...`) |
| vigenteDesde | datetime | auto | inicio de vigencia |
| vigenteHasta | datetime | no | `null` = versión vigente actual |
| motivo | string | no | justificación regulatoria del cambio |
| creadoPor | string | auto | ej. `"admin.tarifas"` |
| eventoAuditoriaId | string | auto | UUID único enviado a `ms-auditoria` (idempotencia outbox) |
| activo | boolean | auto | `true` si es la tarifa vigente del modo |

### `Viaje` (`TRANSACCION` + `CARGO_TRAMO`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| medioPagoId | int | sí | FK → `MedioPago.id` |
| modos | string[] | sí | secuencia de modos usados, ej. `["BUS", "METRO", "SCOOTER"]` |
| montoBrutoBs | decimal | auto | suma sin descuento |
| descuentoBs | decimal | auto | ahorro aplicado por combinación multimodal |
| montoCobradoBs | decimal | auto | monto neto descontado del saldo |
| detalleTramos | json | auto | desglose `CargoTramo[]` (modo, tarifaVersion, bruto, descuento, neto) |
| referenciaBancaria | string | auto | código de liquidación financiera |
| estado | string | auto | `CONFIRMADA \| RECHAZADA` |
| ts | datetime | auto | |

### `Recarga`
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| medioPagoId | int | sí | FK → `MedioPago.id` |
| montoBs | decimal | sí | `> 0` |
| entidadFinanciera | string | no | banco emisor |
| ts | datetime | auto | |

## 2. Endpoints
| Método | Ruta | Body / Query | Respuesta |
|---|---|---|---|
| GET | `/medios-pago?tipo=&q=&activo=` | — | `MedioPago[]` |
| GET | `/medios-pago/:id` | — | `MedioPago` |
| POST | `/medios-pago` | `{ codigo, titular, tipo, saldoInicialBs?, entidadFinanciera? }` | `MedioPago` |
| PATCH | `/medios-pago/:id/baja` | — | `MedioPago` (`activo: false`) |
| **POST** | **`/medios-pago/:id/recargas`** | `{ montoBs, entidadFinanciera? }` | `{ medioPago, recarga }` |
| **POST** | **`/viajes/cobrar`** | `{ medioPagoId, modos: string[] }` | `Viaje` (descuenta saldo en transacción ACID) |
| GET | `/viajes?medioPagoId=` | — | `Viaje[]` |
| GET | `/tarifas?soloVigentes=true` | — | `Tarifa[]` |
| **POST** | **`/tarifas/cambiar`** (y alias `PATCH /tarifas/:id`) | `{ modo, nuevoMontoBs, motivo, creadoPor? }` | `Tarifa` (nueva versión + evento auditable) |
| **GET** | **`/stats`** | — | KPIs para Analítica (`totalViajesPagados`, `recaudacionTotalBs`, `ahorroCiudadanosBs`, `porMetodoPago`, `porModo`) |
| GET | `/health` | — | `{ status: "ok" }` |

## 3. Reglas de negocio (obligatorias en el backend)
1. **Descuento automático por combinación multimodal (`REGLA_COMBINACION`):**
   - **1er modo** del viaje: paga **100%** de su tarifa vigente (`CAMINATA` = `0 Bs`).
   - **2do modo** (transbordo): **50% de descuento** sobre su tarifa vigente.
   - **3er modo en adelante**: **75% de descuento** sobre su tarifa vigente.
2. **Transacción ACID y validación de saldo:** en `POST /viajes/cobrar`, dentro de `prisma.$transaction`, verifica que `medioPago.activo === true` y `saldoBs >= montoCobradoBs`; si no alcanza, lanza **`400 BadRequestException`** (`"Saldo insuficiente para cubrir el viaje multimodal"`).
3. **Versionado inmutable de tarifas + Trazabilidad (MVP 4):** cambiar una tarifa **nunca sobrescribe** el monto histórico: cierra la tarifa anterior (`vigenteHasta = now()`, `activo = false`), inserta una nueva fila con `version = anterior.version + 1` y `eventoAuditoriaId = crypto.randomUUID()`, y publica `tarifa.cambiada` con `payloadAntes` y `payloadDespues`.

## 4. Eventos Kafka / Redpanda
- **Publica:**
  - `tarifa.cambiada` → consumido por `ms-auditoria` (`ms-modulo6`, cadena `TARIFA`) y `ms-rutas` (`ms-modulo1`).
  - `pago.realizado` → consumido para analítica/trazabilidad.
  - *(Si Kafka no responde, envía también vía Plan B HTTP `POST http://localhost:3006/eventos`).*

## 5. Ejemplo JSON (`POST /viajes/cobrar`)
```json
{
  "medioPagoId": 1,
  "modos": ["BUS", "METRO", "SCOOTER"]
}
```
