# Contrato API – ms-modulo2 · **ms-transporte** (puerto `3002` · gateway `/api/m2`)

> **Dueño Backend:** Elias · **Dueño Frontend:** Axl · **MVP 1 (60%) Inciso II + MVP 2 (70%) Inciso IV**
> **Persistencia:** **Time-Series** en `db_modulo2` (TimescaleDB / PostgreSQL con índice `(vehiculoId, ts)`) para telemetría GPS + tablas relacionales para semáforos NTCIP bidireccionales.

## 1. Entidades principales (alineadas a `03_catalogo_rastreo.mmd` y `04_semaforos_micromovilidad.mmd`)

### `Vehiculo` (`VEHICULO` + `ASIGNACION_CONDUCTOR` simplificado)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| codigo | string | sí | placa/código único, ej. `"BUS-101"`, `"METRO-04"`, `"AMB-911"` |
| tipo | string | sí | `BUS \| METRO \| AMBULANCIA \| BOMBEROS \| POLICIA` |
| lineaCodigo | string | no | ej. `"L1-NORTE"`, `null` si emergencia |
| corredor | string | sí | ej. `"Corredor Norte-Sur"` |
| conductor | string | sí | nombre o licencia del conductor en turno |
| capacidad | int | auto | pasajeros (`default: 80`) |
| ocupacionPct | int | auto | `0..100` % |
| emergencia | boolean | auto | `true` para ambulancia/bomberos/policía o alerta activa |
| rutaActual | string | no | se actualiza al consumir `bus.reenrutado` |
| activo | boolean | auto | baja lógica (`default: true`) |

### `PosicionGPS` (`POSICION_VEHICULO` – Hypertable / Time-Series)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| vehiculoId | int | sí | FK → `Vehiculo.id` (indexado `(vehiculoId, ts DESC)`) |
| lat | number | sí | latitud en tiempo real |
| lng | number | sí | longitud en tiempo real |
| velocidadKmh | number | sí | km/h |
| ocupacionPct | int | no | % ocupación reportada |
| retrasoMin | number | auto | retraso respecto a franja programada (minutos) |
| paradaCercana | string | no | código de parada más próxima (`"PAR-03"`) |
| ts | datetime | auto | timestamp exacto de telemetría |

### `Llegada` (`LLEGADA_PARADA`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| vehiculoId | int | sí | FK → `Vehiculo.id` |
| paradaCodigo | string | sí | ej. `"PAR-03"` |
| horaProgramada | datetime | sí | según frecuencia de `FRANJA_SERVICIO` |
| horaReal | datetime | sí | llegada exacta medida por GPS |
| retrasoMin | number | auto | `>= 0` minutos |

### `Semaforo` + `ComandoSemaforo` (`SEMAFORO`, `SOLICITUD_PRIORIDAD`, `COMANDO_NTCIP`, `EVENTO_NTCIP`)
| Entidad | Campos clave |
|---|---|
| `Semaforo` | `id`, `codigo` (`idNtcip` único, ej. `"NTCIP-INT-01"`), `interseccion`, `corredor`, `estado` (`OPERATIVO \| PRIORIDAD_ACTIVA \| FALLA \| MANUAL`), `faseActual` (`VERDE_NS \| VERDE_EO \| ROJO`), `ultimoAck`, `activo` |
| `ComandoSemaforo` | `id`, `semaforoId`, `vehiculoId?`, `motivo` (`EMERGENCIA \| BUS_RETRASADO \| OVERRIDE_OPERADOR`), `prioridad` (`1` = EMERGENCIA > `2` = BUS_RETRASADO), `tipoMensaje` (`FORZAR_FASE \| EXTENDER_VERDE \| RESTAURAR_PLAN`), `faseObjetivo`, `duracionSeg`, `payloadNtcip` (string trama NTCIP), `bytes` (int `<= 256`), `ackPayload` (respuesta bidireccional del semáforo `<= 256` B), `estado` (`ACK \| ENVIADO \| REEMPLAZADO \| RECHAZADO`), `ts` |

## 2. Endpoints
| Método | Ruta | Body / Query | Respuesta |
|---|---|---|---|
| GET | `/vehiculos?tipo=&corredor=&activo=` | — | `Vehiculo[]` |
| POST | `/vehiculos` | `CreateVehiculoDto` | `Vehiculo` |
| PATCH | `/vehiculos/:id/baja` | — | `Vehiculo` |
| **POST** | **`/telemetria/posiciones`** | `{ vehiculoId, lat, lng, velocidadKmh, ocupacionPct?, retrasoMin, paradaCercana?, semaforoCodigo? }` | `{ posicion, llegada, alertaEmitida, comandoSemaforo? }` |
| GET | `/vehiculos/:id/ultima-posicion` | — | `PosicionGPS` |
| **GET** | **`/paradas/:codigo/llegadas`** | — | `Llegada[]` (llegadas exactas por GPS) |
| GET | `/semaforos` | — | `Semaforo[]` |
| **POST** | **`/semaforos/prioridad`** | `{ semaforoId, vehiculoId?, motivo, tipoMensaje?, faseObjetivo, duracionSeg, payloadExtra? }` | `ComandoSemaforo` (con ACK bidireccional NTCIP) |
| GET | `/semaforos/comandos?semaforoId=` | — | `ComandoSemaforo[]` |
| POST | `/eventos` | `{ topico, payload }` | `{ recibido: true }` (consume `bus.reenrutado` en Plan B HTTP) |
| **GET** | **`/stats`** | — | KPIs para Analítica (`vehiculosActivos`, `indicePuntualidadPct`, `ocupacionPromedioPct`, `velocidadPromedioKmh`, `flujoPorCorredor`, `prioridadesSemaforo`) |
| GET | `/health` | — | `{ status: "ok" }` |

## 3. Reglas de negocio (obligatorias en el backend)
1. **Detección en tiempo real y prioridad automática:** al ingerir `POST /telemetria/posiciones`, si `retrasoMin > 5` o `vehiculo.emergencia === true` (`AMBULANCIA | BOMBEROS | POLICIA`):
   - Publica evento `bus.retraso` (si es transporte público retrasado).
   - Dispara instrucción de prioridad al semáforo de la intersección.
2. **Arbitraje de conflictos (`SOLICITUD_PRIORIDAD`):** `EMERGENCIA` (`prioridad = 1`) **siempre prevalece y reemplaza** cualquier prioridad activa de `BUS_RETRASADO` (`prioridad = 2`), marcando la anterior como `REEMPLAZADO`.
3. **Protocolo NTCIP bidireccional con límite estricto de 256 bytes:** se construye la trama `payloadNtcip` y se valida `Buffer.byteLength(payloadNtcip, 'utf8') <= 256`. Si supera **256 bytes**, se rechaza con **`400 BadRequestException`** (`"Mensaje NTCIP excede el límite de 256 bytes de la red 4G privada"`). Si es válido, simula el canal bidireccional registrando el `ACK` entrante (`ackPayload`, `ultimoAck`) y publica `semaforo.comando`.

## 4. Eventos Kafka / Redpanda
- **Publica:** `bus.retraso` (`{ eventoOrigenId, vehiculoId, codigo, lineaCodigo, corredor, retrasoMin, lat, lng, ts }`), `semaforo.comando`.
- **Consume:** `bus.reenrutado` (actualiza `Vehiculo.rutaActual`).

## 5. Ejemplo JSON (`POST /telemetria/posiciones`)
```json
{
  "vehiculoId": 1,
  "lat": -16.5002,
  "lng": -68.1342,
  "velocidadKmh": 14.5,
  "ocupacionPct": 88,
  "retrasoMin": 7,
  "paradaCercana": "PAR-03",
  "semaforoCodigo": "NTCIP-INT-01"
}
```
