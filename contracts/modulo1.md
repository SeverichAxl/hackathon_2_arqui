# Contrato API – ms-modulo1 · **ms-rutas** (puerto `3001` · gateway `/api/m1`)

> **Dueño Backend:** Jean · **Dueña Frontend:** Luciana · **MVP 1 (60%) – Inciso I + Privacidad de Viaje**
> **Persistencia:** Modelo de **Grafo** (`Nodo` = parada/estación/zona, `Arista` = tramo dirigido multimodal) en `db_modulo1` (PostgreSQL; Neo4j en despliegue AWS, ADR 003).

## 1. Entidades principales (alineadas a `03_catalogo_rastreo.mmd` y `02_viajes_pagos.mmd`)

### `Nodo` (equivalente a `PARADA`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| codigo | string | sí | único, ej. `"PAR-01"`, `"EST-CENTRAL"` |
| nombre | string | sí | ej. `"Estación Central"` |
| tipo | string | sí | `PARADA \| ESTACION \| INTERSECCION \| ZONA_MICROMOVILIDAD` |
| corredor | string | no | ej. `"Corredor Norte-Sur"` (ref lógica a `CORREDOR`) |
| lat | number | sí | latitud |
| lng | number | sí | longitud |
| activo | boolean | auto | baja lógica (`default: true`) |

### `Arista` (equivalente a `TRAMO_GRAFO`)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| origenId | int | sí | FK → `Nodo.id` |
| destinoId | int | sí | FK → `Nodo.id` |
| modo | string | sí | `BUS \| METRO \| SCOOTER \| BICI \| CARPOOL \| CAMINATA` |
| lineaCodigo | string | no | ej. `"L1-BUS"`, `"M-ROJA"`, `null` en caminata/scooter |
| distanciaKm | number | sí | distancia en km |
| minutosBase | number | sí | tiempo base sin congestión |
| costoBaseBs | number | sí | tarifa referencial del tramo en Bs |
| factorCo2GKm | number | auto | g CO₂/km (`BUS: 80`, `METRO: 30`, `SCOOTER: 10`, `CARPOOL: 55`, `BICI: 0`, `CAMINATA: 0`) |
| penalizacionMin | number | auto | sobrecosto dinámico por congestión/desvío (`default: 0`) |
| activo | boolean | auto | `false` excluye el tramo en desvíos (`default: true`) |

### `PlanRuta` / `ViajePlanificado` (une consulta multimodal + ciclo de viaje con anonimización)
| Campo | Tipo | Requerido | Notas |
|---|---|---|---|
| id | int | auto | PK |
| origenId | int | sí | FK → `Nodo.id` |
| destinoId | int | sí | FK → `Nodo.id` |
| criterio | string | sí | `TIEMPO \| COSTO \| CO2` |
| estado | string | auto | `PLANIFICADO \| ACTIVO \| FINALIZADO` |
| ciudadanoRef | string | no | se purga (`null`) al pasar a `FINALIZADO` (privacidad diferencial) |
| origenGeohashAnonimo | string | no | geohash truncado + ruido al finalizar (para Data Lake) |
| destinoGeohashAnonimo | string | no | geohash truncado + ruido al finalizar |
| modosUsados | string[] | auto | ej. `["BUS", "METRO", "SCOOTER"]` |
| tiempoTotalMin | number | auto | minutos totales |
| costoTotalBs | number | auto | costo estimado con transbordo |
| co2EmitidoG | number | auto | gramos de CO₂ emitidos |
| co2EvitadoG | number | auto | vs línea base auto particular (`170 g/km`) |
| opcionesJson | json | auto | detalle de las 3 mejores opciones calculadas |
| ubicacionPurgadaEn | datetime | no | timestamp en que se anonimizó la ubicación viva |
| createdAt | datetime | auto | |

## 2. Endpoints
| Método | Ruta | Body / Query | Respuesta |
|---|---|---|---|
| GET | `/nodos?q=&tipo=&activo=` | filtros opcionales | `Nodo[]` |
| GET | `/nodos/:id` | — | `Nodo` |
| POST | `/nodos` | `CreateNodoDto` | `Nodo` |
| PATCH | `/nodos/:id` | `UpdateNodoDto` | `Nodo` |
| PATCH | `/nodos/:id/baja` | — | `Nodo` (`activo: false`) |
| GET | `/aristas?modo=&activo=` | filtros opcionales | `Arista[]` (incluye `origen`, `destino`) |
| POST | `/aristas` | `CreateAristaDto` | `Arista` |
| PATCH | `/aristas/:id/baja` | — | `Arista` (`activo: false`) |
| **POST** | **`/rutas/planificar`** | `{ origenId, destinoId, criterio, ciudadanoRef? }` | `{ planId, criterio, opciones: OpcionRuta[3] }` |
| **POST** | **`/rutas/:id/iniciar`** | `{ ciudadanoRef }` | `PlanRuta` (`estado: "ACTIVO"`) |
| **PATCH** | **`/rutas/:id/finalizar`** | — | `PlanRuta` (`estado: "FINALIZADO"`, purga `ciudadanoRef` y genera geohash anónimo) |
| GET | `/rutas/historial` | — | `PlanRuta[]` |
| **GET** | **`/rutas/alternativa?origenId=&destinoId=&evitarCorredor=`** | usado por `ms-congestion` (< 10 s) | `OpcionRuta` |
| POST | `/eventos` | `{ topico, payload }` | `{ recibido: true }` (Plan B HTTP) |
| **GET** | **`/stats`** | — | KPIs para el Panel de Analítica (`totalNodos`, `tramosActivos`, `rutasPlanificadas`, `co2EvitadoTotalG`, `porModo`) |
| GET | `/health` | — | `{ status: "ok" }` |

## 3. Reglas de negocio (obligatorias en el backend)
1. **Búsqueda en grafo (Dijkstra / Yen K-shortest en TypeScript):** calcula y retorna hasta **3 opciones multimodales** (óptima por `TIEMPO`, por `COSTO` y por `CO2`, ordenadas según `criterio` elegido), excluyendo nodos o aristas con `activo = false`.
2. **Cálculo de huella de carbono y ahorro ambiental:** `co2EmitidoG = sum(distanciaKm * factorCo2GKm)`; `co2EvitadoG = max(0, distanciaTotalKm * 170 - co2EmitidoG)` (base auto particular `170 g/km`, meta municipal `-30% CO₂`).
3. **Privacidad diferencial al finalizar viaje (RNF 4):** `PATCH /rutas/:id/finalizar` borra `ciudadanoRef = null`, sella `ubicacionPurgadaEn = now()` y guarda únicamente `origenGeohashAnonimo` / `destinoGeohashAnonimo` con precisión truncada + ruido Laplace.

## 4. Eventos Kafka / Redpanda
- **Consume:** `bus.reenrutado` (penaliza o marca en desvío el tramo afectado), `tarifa.cambiada` (actualiza costo referencial por modo).
- **Publica (opcional):** `viaje.anonimizado` al finalizar viaje.

## 5. Ejemplo JSON (`POST /rutas/planificar`)
```json
{
  "origenId": 1,
  "destinoId": 6,
  "criterio": "TIEMPO",
  "ciudadanoRef": "USR-CIUD-104"
}
```
**Respuesta:**
```json
{
  "planId": 12,
  "criterio": "TIEMPO",
  "opciones": [
    {
      "etiqueta": "Más rápida (Multimodal)",
      "modos": ["METRO", "SCOOTER"],
      "tramos": [
        { "origen": "Estación Norte", "destino": "Estación Central", "modo": "METRO", "linea": "M-ROJA", "minutos": 11, "costoBs": 3.0, "co2G": 165 },
        { "origen": "Estación Central", "destino": "Zona Financiera", "modo": "SCOOTER", "linea": null, "minutos": 5, "costoBs": 2.0, "co2G": 15 }
      ],
      "tiempoTotalMin": 16,
      "costoTotalBs": 5.0,
      "co2EmitidoG": 180,
      "co2EvitadoG": 990
    }
  ]
}
```
