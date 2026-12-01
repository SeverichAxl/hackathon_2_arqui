# Contrato API – ms-modulo4 · **ms-movilidad** (puerto `3004` · gateway `/api/m4`)

> **Dueña Backend:** Laura · **Dueño Frontend:** Axl · **MVP 2 (70%) – Inciso V**
> **Persistencia:** Relacional en `db_modulo4` (PostgreSQL). Gestiona scooters, bicicletas compartidas y soporte extensible a carpooling, respetando privacidad de ubicación al finalizar uso.

## 1. Entidades principales (alineadas a `04_semaforos_micromovilidad.mmd`)

### `Unidad` (`VEHICULO_COMPARTIDO` + `ZONA_ESTACION`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| codigo | string | sí | único, ej. `"SCT-201"`, `"BIC-045"` |
| tipo | string | sí | `SCOOTER \| BICI \| CARPOOLING` (carpooling extensible según ADR 007) |
| proveedor | string | sí | ej. `"UrbanScoot"`, `"EcoBici Metropolitana"` (`PROVEEDOR_MOVILIDAD`) |
| zona | string | sí | estación/zona de anclaje, ej. `"Zona Estación Central"` |
| estado | string | auto | `DISPONIBLE \| RESERVADA \| EN_USO \| DANADA` |
| bateriaPct | int | auto | `0..100` % (`100` en bicicletas mecánicas) |
| lat | number | sí | última latitud conocida de la unidad |
| lng | number | sí | última longitud conocida de la unidad |
| activo | boolean | auto | baja lógica (`default: true`) |

### `Reserva` (`RESERVA` + `DESBLOQUEO` + `USO_VEHICULO`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| unidadId | int | sí | FK → `Unidad.id` |
| usuario | string | sí | identificador ciudadano activo; **se anonimiza al finalizar** |
| metodoDesbloqueo | string | no | `QR \| APP` |
| estado | string | auto | `ACTIVA \| EN_USO \| FINALIZADA \| EXPIRADA \| CANCELADA` |
| creadaEn | datetime | auto | inicio de la reserva |
| expiraEn | datetime | auto | `creadaEn + 10 minutos` |
| desbloqueadaEn | datetime | no | timestamp del desbloqueo remoto |
| finalizadaEn | datetime | no | timestamp de devolución |
| distanciaM | int | no | metros recorridos en el uso |
| ubicacionUsuarioPurgada | boolean | auto | `true` al finalizar viaje (privacidad diferencial, sin guardar trayectoria) |

### `ReporteDanio` (`REPORTE_DANO`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| unidadId | int | sí | FK → `Unidad.id` |
| reportadoPor | string | sí | ciudadano u operador |
| descripcion | string | sí | detalle de la falla |
| severidad | string | sí | `BAJA \| MEDIA \| ALTA \| CRITICA` |
| estado | string | auto | `ABIERTO \| EN_REPARACION \| CERRADO` |
| ts | datetime | auto | |

## 2. Endpoints
| Método | Ruta | Body / Query | Respuesta |
|---|---|---|---|
| GET | `/unidades?estado=&tipo=&zona=&activo=` | — | `Unidad[]` |
| GET | `/unidades/:id` | — | `Unidad` |
| POST | `/unidades` | `CreateUnidadDto` | `Unidad` |
| PATCH | `/unidades/:id/baja` | — | `Unidad` (`activo: false`) |
| **POST** | **`/reservas`** | `{ unidadId, usuario }` | `Reserva` (`expiraEn = +10 min`, unidad → `RESERVADA`) |
| GET | `/reservas?estado=` | — | `Reserva[]` |
| **PATCH** | **`/reservas/:id/desbloquear`** | `{ usuario, metodo: "QR" \| "APP" }` | `Reserva` (`EN_USO`, unidad → `EN_USO`) |
| **PATCH** | **`/reservas/:id/finalizar`** | `{ zonaFin?, lat?, lng?, distanciaM? }` | `Reserva` (`FINALIZADA`, unidad → `DISPONIBLE`, anonimiza usuario) |
| **POST** | **`/unidades/:id/danios`** | `{ reportadoPor, descripcion, severidad }` | `{ reporte, unidad }` (unidad → `DANADA`) |
| GET | `/danios` | — | `ReporteDanio[]` |
| **GET** | **`/stats`** | — | KPIs para Analítica (`totalUnidades`, `disponibles`, `enUso`, `danadas`, `reservasActivas`, `usosFinalizados`, `distanciaTotalKm`) |
| GET | `/health` | — | `{ status: "ok" }` |

## 3. Reglas de negocio (obligatorias en el backend)
1. **Disponibilidad y batería mínima (≥ 20%):** `POST /reservas` rechaza con `400 BadRequestException` si la unidad no está `DISPONIBLE`, está inactiva, está `DANADA` o tiene `bateriaPct < 20`.
2. **Expiración a los 10 minutos y titularidad de desbloqueo:** al intentar `PATCH /reservas/:id/desbloquear`, si `now() > expiraEn`, marca la reserva como `EXPIRADA`, libera la unidad a `DISPONIBLE` y lanza `400 BadRequestException`. Solo el mismo `usuario` que reservó puede desbloquear.
3. **Bloqueo inmediato por daño:** `POST /unidades/:id/danios` cambia inmediatamente la unidad a `estado = "DANADA"`, impidiendo futuras reservas hasta reparación.
4. **Privacidad de ubicación (RNF 4):** no se almacena historial de coordenadas del ciudadano durante `EN_USO`; al ejecutar `PATCH /reservas/:id/finalizar`, se anonimiza `usuario` (`"ANON-" + hash corto`) y se marca `ubicacionUsuarioPurgada = true`.

## 4. Eventos Kafka / Redpanda
- **Publica (opcional):** `unidad.danada`, `micromovilidad.uso.finalizado`.

## 5. Ejemplo JSON (`POST /reservas` y `PATCH /reservas/1/desbloquear`)
```json
{ "unidadId": 1, "usuario": "ciudadano.ana@urbanflow.bo" }
```
```json
{ "usuario": "ciudadano.ana@urbanflow.bo", "metodo": "QR" }
```
