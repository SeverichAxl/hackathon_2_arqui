# Contrato API – ms-modulo6 · **ms-auditoria** (puerto `3006` · gateway `/api/m6`)

> **Dueño Backend:** Elias · **Dueña Frontend:** Luciana · **MVP 4 (100%) – Contexto Adicional b)**
> **Persistencia:** **Append-Only Inmutable** en `db_modulo6` (PostgreSQL). **Prohibido `UPDATE`, `DELETE` e incluso baja lógica (`activo=false`)**. Garantiza trazabilidad completa de **re-enrutamientos** y **cambios de tarifa** con hash encadenado SHA-256 por cadena y sellado trimestral para el Ente Regulador Nacional de Transporte.

## 1. Entidades principales (alineadas a `05_prediccion_reenrutamiento_notif_auditoria.mmd`)

### `EventoAuditoria` (`EVENTO_AUDITORIA` – 100% Append-Only)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| cadena | string | sí | `REENRUTAMIENTO \| TARIFA` (partición lógica de cadena de hashes) |
| secuencia | int | auto | monótona sin huecos por `cadena` (`UNIQUE(cadena, secuencia)`) |
| eventoOrigenId | string | sí | UUID único del evento productor (`@unique` para idempotencia Kafka/HTTP) |
| correlacionId | string | no | une etapas `DETECTADO → EMITIDO → RECONOCIDO` de una misma orden |
| tipo | string | sí | `REENRUTAMIENTO \| CAMBIO_TARIFA` |
| etapa | string | sí | `DETECTADO \| EMITIDO \| RECONOCIDO \| FALLIDO \| TARIFA_CREADA \| REGLA_CREADA` |
| servicioOrigen | string | sí | `"ms-congestion"` o `"ms-pagos"` |
| entidad | string | sí | `"OrdenReenrutamiento"` o `"Tarifa"` |
| entidadId | string | sí | ID/código del recurso auditado |
| actorTipo | string | auto | `SISTEMA \| USUARIO` |
| actorId | string | no | usuario/conductor/admin responsable |
| payloadAntes | json | no | snapshot anterior (ruta previa o tarifa anterior) |
| payloadDespues | json | sí | snapshot nuevo (ruta nueva o tarifa nueva) |
| hashPrevio | string | auto | `"GENESIS"` en `secuencia = 1`, o `hashActual` del evento `secuencia - 1` de esa misma `cadena` |
| hashActual | string | auto | `SHA-256(cadena + "|" + secuencia + "|" + eventoOrigenId + "|" + tipo + "|" + etapa + "|" + entidadId + "|" + JSON.stringify(payloadAntes) + "|" + JSON.stringify(payloadDespues) + "|" + ts.toISOString() + "|" + hashPrevio)` |
| ts | datetime | auto | timestamp inmutable |

### `CheckpointAuditoria` (`CHECKPOINT_AUDITORIA` – Cierre Regulatorio Trimestral)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| cadena | string | sí | `REENRUTAMIENTO \| TARIFA` |
| trimestre | string | sí | ej. `"2026-T4"` (`UNIQUE(cadena, trimestre)`) |
| secuenciaDesde | int | auto | primer evento del trimestre |
| secuenciaHasta | int | auto | último evento sellado |
| hashRaiz | string | auto | SHA-256 acumulado que sella el rango sin alterar `EventoAuditoria` |
| firmadoPor | string | sí | ej. `"ente.regulador.transporte"` |
| cerradoEn | datetime | auto | |

## 2. Endpoints
| Método | Ruta | Body / Query | Respuesta |
|---|---|---|---|
| GET | `/eventos?cadena=&tipo=&desde=&hasta=` | filtros opcionales | `EventoAuditoria[]` |
| **GET** | **`/eventos/verificar`** | `?cadena=` opcional | `{ integro: boolean, totalVerificados: number, cadenas: ResumenCadena[], primerFallo?: object }` |
| GET | `/eventos/:id` | — | `EventoAuditoria` |
| **POST** | **`/eventos`** | `CreateEventoAuditoriaDto` (o sobre `{ topico, payload }`) | `EventoAuditoria` (idempotente por `eventoOrigenId`) |
| **GET** | **`/reportes/trimestral?anio=2026&trimestre=4`** | — | Reporte consolidado para el regulador + verificación de integridad + checkpoints |
| POST | `/checkpoints/sellar` | `{ cadena, trimestre, firmadoPor }` | `CheckpointAuditoria` |
| **GET** | **`/stats`** | — | `{ total, porCadena, porTipo, integro, checkpointsCerrados }` |
| GET | `/health` | — | `{ status: "ok" }` |

## 3. Reglas de negocio (obligatorias en el backend)
1. **Inmutabilidad absoluta (WORM / Append-Only):** no existe ningún método `update`, `patch` ni `delete` sobre `EventoAuditoria`.
2. **Hash encadenado determinista por `cadena`:** cada nueva inserción obtiene el último evento de la misma `cadena` (`REENRUTAMIENTO` o `TARIFA`), toma su `hashActual` como `hashPrevio` (`"GENESIS"` si es el primero) y calcula `hashActual` con SHA-256 nativo (`crypto`).
3. **Idempotencia ante entrega `at-least-once` de Kafka:** si llega un `eventoOrigenId` ya registrado, devuelve el registro existente sin duplicar eslabón ni romper la secuencia.
4. **Verificación criptográfica en vivo:** `GET /eventos/verificar` recalcula eslabón por eslabón todos los hashes desde `"GENESIS"` y detecta cualquier adulteración en base de datos.

## 4. Eventos Kafka / Redpanda
- **Consume:** `bus.reenrutado` (desde `ms-modulo5`) y `tarifa.cambiada` (desde `ms-modulo3`).
- **Plan B HTTP:** `POST /eventos` acepta tanto el DTO directo como el sobre `{ topico, payload }` de `EventosService`.

## 5. Ejemplo JSON (`POST /eventos`)
```json
{
  "cadena": "TARIFA",
  "eventoOrigenId": "eb8a9f20-4c12-4a89-9a10-001122334455",
  "tipo": "CAMBIO_TARIFA",
  "etapa": "TARIFA_CREADA",
  "servicioOrigen": "ms-pagos",
  "entidad": "Tarifa",
  "entidadId": "METRO-v2",
  "actorTipo": "USUARIO",
  "actorId": "admin.tarifas",
  "payloadAntes": { "modo": "METRO", "montoBaseBs": 2.5, "version": 1 },
  "payloadDespues": { "modo": "METRO", "montoBaseBs": 3.0, "version": 2, "motivo": "Ajuste trimestral IPC" }
}
```
