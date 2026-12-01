# Contrato API – ms-modulo5 · **ms-congestion** (puerto `3005` · gateway `/api/m5`)

> **Dueño Backend:** Jean · **Dueño Frontend:** Axl · **MVP 3 (80%) – Incisos VI y VII**
> **Persistencia:** Relacional en `db_modulo5` (PostgreSQL). Cubre predicción de congestión a 30 min, re-enrutamiento automático en **< 10 segundos** con ACK del conductor y notificaciones personalizadas durante viajes activos.

## 1. Entidades principales (alineadas a `05_prediccion_reenrutamiento_notif_auditoria.mmd` y C4 Nivel 3)

### `Corredor`
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| codigo | string | sí | único, ej. `"COR-NS"`, `"COR-CENTRO"` |
| nombre | string | sí | ej. `"Corredor Troncal Norte-Sur"` |
| capacidadVehHora | int | sí | ej. `1200` veh/h |
| flujoActualVehHora | int | sí | flujo observado actual |
| velocidadMediaKmh | number | auto | velocidad promedio actual |
| activo | boolean | auto | `default: true` |

### `Prediccion` (`PREDICCION_CONGESTION` + `MODELO_ML`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| corredorId | int | sí | FK → `Corredor.id` |
| horizonteMin | int | auto | siempre `30` minutos |
| indiceCongestion | number | auto | `0.00` a `1.00` |
| nivel | string | auto | `BAJO \| MEDIO \| ALTO \| CRITICO` (`>= 0.70` dispara re-ruta) |
| confianza | number | auto | ej. `0.89` |
| modeloFuente | string | auto | `"UrbanFlow-S3-10Y-v1"` (entrenado con histórico 10 años S3) |
| validaPara | datetime | auto | `generadaEn + 30 min` |
| generadaEn | datetime | auto | |

### `Reenrutamiento` (`ORDEN_REENRUTAMIENTO` + SLA `< 10 s`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| correlacionId | string | auto | UUID que agrupa etapas `DETECTADO → EMITIDO → RECONOCIDO` en auditoría |
| prediccionId | int | no | nullable (puede originarse por `RETRASO` o `EMERGENCIA`) |
| corredorId | int | sí | FK → `Corredor.id` |
| vehiculoCodigo | string | sí | ej. `"BUS-101"` |
| lineaCodigo | string | sí | ej. `"L1-NORTE"` |
| conductor | string | sí | ej. `"cond.carlos"` |
| motivo | string | sí | `CONGESTION_PREDICHA \| RETRASO \| EMERGENCIA` |
| rutaAnterior | json | sí | snapshot inmutable de paradas/tramos previos (evidencia regulador) |
| rutaAlternativa | json | sí | snapshot inmutable de paradas/tramos nuevos |
| tsDeteccion | datetime | auto | inicio del reloj SLA |
| tsEmision | datetime | auto | momento en que se despacha la orden |
| tsAck | datetime | no | confirmación del conductor |
| slaMs | int | auto | milisegundos transcurridos (**requisito RNF: `< 10000` ms**) |
| estado | string | auto | `EMITIDA \| RECONOCIDA \| FALLIDA` |

### `Notificacion` (`NOTIFICACION` + `SUSCRIPCION_VIAJE`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| destinoTipo | string | sí | `CONDUCTOR \| CIUDADANO` |
| destinatario | string | sí | identificador (solo ciudadanos con viaje activo; anonimizable al cerrar) |
| lineaCodigo | string | no | línea afectada |
| tipo | string | sí | `ORDEN_RUTA \| INTERRUPCION \| DESVIO \| ALTERNATIVA` |
| canal | string | auto | `WEBSOCKET \| PUSH` |
| mensaje | string | sí | instrucción o alternativa personalizada |
| leida | boolean | auto | `default: false` |
| enviadaEn | datetime | auto | |

## 2. Endpoints
| Método | Ruta | Body / Query | Respuesta |
|---|---|---|---|
| GET | `/corredores` | — | `Corredor[]` |
| POST | `/corredores` | `CreateCorredorDto` | `Corredor` |
| **POST** | **`/predicciones/calcular`** | `{ corredorId, flujoActualVehHora?, esHoraPico? }` | `{ prediccion, reenrutamientosDisparados, notificacionesEnviadas }` |
| GET | `/predicciones?corredorId=` | — | `Prediccion[]` |
| **POST** | **`/reenrutamientos`** | `{ corredorId, vehiculoCodigo, lineaCodigo, conductor, motivo, rutaAnterior?, rutaAlternativa? }` | `Reenrutamiento` |
| GET | `/reenrutamientos` | — | `Reenrutamiento[]` |
| **PATCH** | **`/reenrutamientos/:id/ack`** | `{ conductor? }` | `Reenrutamiento` (`estado: "RECONOCIDA"`, calcula `slaMs = tsAck - tsDeteccion`) |
| GET | `/notificaciones?destinoTipo=&destinatario=&leida=` | — | `Notificacion[]` |
| PATCH | `/notificaciones/:id/leer` | — | `Notificacion` (`leida: true`) |
| POST | `/eventos` | `{ topico, payload }` | `{ recibido: true }` (consume `bus.retraso` en Plan B HTTP) |
| **GET** | **`/stats`** | — | KPIs para Analítica (`corredoresCriticos`, `indiceCongestionPromedio`, `totalReenrutamientos`, `slaPromedioMs`, `cumplimientoSla10sPct`, `notificacionesEnviadas`) |
| GET | `/health` | — | `{ status: "ok" }` |

## 3. Reglas de negocio (obligatorias en el backend)
1. **Predicción a 30 minutos:** combina ratio `flujoActualVehHora / capacidadVehHora` + factor de hora pico (`07:00–09:00` y `17:00–19:00` = `+0.20`) calibrado con baseline histórico S3. Clasifica `BAJO (<0.4)`, `MEDIO (0.4–0.69)`, `ALTO (0.70–0.84)`, `CRITICO (>=0.85)`.
2. **Re-enrutamiento automático en `< 10 segundos` (SLA estricto):** si `indiceCongestion >= 0.70` (o al recibir evento `bus.retraso`), consulta ruta alterna a `ms-rutas` (`GET /rutas/alternativa`, con fallback instantáneo local para nunca superar el SLA), registra `tsDeteccion` y `tsEmision`, valida `slaMs < 10000`, crea notificaciones para el `CONDUCTOR` y los `CIUDADANO` en viaje activo, y emite evento auditable a `ms-auditoria`.
3. **Confirmación (ACK) del conductor o escalamiento a Operador CC:** `PATCH /reenrutamientos/:id/ack` actualiza `tsAck`, recalcula `slaMs = tsAck - tsDeteccion` (`RECONOCIDA` si `< 10000 ms`) y emite etapa `RECONOCIDO` a auditoría.

## 4. Eventos Kafka / Redpanda
- **Consume:** `bus.retraso` (desde `ms-transporte`).
- **Publica:**
  - `bus.reenrutado` → consumido por `ms-auditoria` (`ms-modulo6`, cadena `REENRUTAMIENTO`), `ms-transporte` (`ms-modulo2`) y `ms-rutas` (`ms-modulo1`).
  - `notificacion.enviada`.
  - *(Envía respaldo automático por HTTP `POST /eventos` a `ms-modulo6` si Kafka no está disponible).*

## 5. Ejemplo JSON (`POST /predicciones/calcular`)
```json
{
  "corredorId": 1,
  "flujoActualVehHora": 1080,
  "esHoraPico": true
}
```
