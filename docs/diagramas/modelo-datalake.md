# Modelo de Datos del Data Lake de Analítica Histórica (**AWS S3**)

> **Responsable:** Elias (Informe Técnico / Modelo de Datos Analítico)
> Exigido por la rúbrica del kata: integra los **10 años históricos en AWS S3 de la Alcaldía** con los nuevos flujos en tiempo real de UrbanFlow, garantizando **privacidad diferencial** antes del ingreso al lago (alineado con `06_datalake_analitica.mmd`).

---

## 1. Arquitectura Medallion en Amazon S3 (Particionado en Parquet)

| Zona S3 | Ruta / Formato | Contenido y Regla de Privacidad |
|---|---|---|
| **1. Raw (Bronze)** | `s3://alcaldia-urbanflow-lake/raw/evento=.../fecha=YYYY-MM-DD/` (JSON/Avro comprimido) | Volcado desde Kafka Connect S3 Sink únicamente de eventos **ya anonimizados** (`viaje.anonimizado`, agregados de línea, predicciones, emisiones). **Nunca ingresa `ciudadano_id` ni trayectorias GPS personales.** |
| **2. Curated (Silver)** | `s3://alcaldia-urbanflow-lake/curated/.../anio=YYYY/mes=MM/` (Apache Parquet + Snappy) | Limpieza, normalización y homologación mediante Spark / AWS Glue de los **10 años históricos de movilidad de la Alcaldía** junto con los eventos diarios de UrbanFlow. |
| **3. Gold (Modelo Estrella)** | `s3://alcaldia-urbanflow-lake/gold/fact_.../fecha=YYYY-MM-DD/` (Parquet particionado, consultable vía Athena / ClickHouse) | Tablas de hechos y dimensiones con SCD Tipo 2 (`vigente_desde`, `vigente_hasta`) para entrenamiento ML de congestión a 30 min y seguimiento de la meta **−30 % CO₂ en 3 años**. |

---

## 2. Esquema Estrella (Capa Gold)

```mermaid
erDiagram
    DIM_TIEMPO ||--o{ FACT_VIAJE : "fecha_minuto"
    DIM_CORREDOR ||--o{ FACT_VIAJE : "corredor"
    DIM_MODO ||--o{ FACT_VIAJE : "modo"

    DIM_TIEMPO ||--o{ FACT_POSICION : "grano_minuto"
    DIM_LINEA ||--o{ FACT_POSICION : "linea"

    DIM_TIEMPO ||--o{ FACT_PUNTUALIDAD : "fecha"
    DIM_LINEA ||--o{ FACT_PUNTUALIDAD : "linea"
    DIM_PARADA ||--o{ FACT_PUNTUALIDAD : "parada"

    DIM_TIEMPO ||--o{ FACT_CONGESTION : "fecha"
    DIM_CORREDOR ||--o{ FACT_CONGESTION : "corredor"

    DIM_TIEMPO ||--o{ FACT_PREDICCION : "fecha"
    DIM_CORREDOR ||--o{ FACT_PREDICCION : "corredor"
    DIM_MODELO ||--o{ FACT_PREDICCION : "modelo_ml"

    DIM_TIEMPO ||--o{ FACT_EMISION : "fecha"
    DIM_ZONA ||--o{ FACT_EMISION : "zona"
    DIM_MODO ||--o{ FACT_EMISION : "modo"
    DIM_BASELINE ||--o{ FACT_EMISION : "meta_30pct_co2"

    DIM_TIEMPO ||--o{ FACT_USO_MICROMOV : "fecha"
    DIM_ZONA ||--o{ FACT_USO_MICROMOV : "zona"
    DIM_MODO ||--o{ FACT_USO_MICROMOV : "modo"

    DIM_ZONA ||--o{ DIM_CORREDOR : "agrupa"
    DIM_MODO ||--o{ DIM_LINEA : "clasifica"

    DIM_TIEMPO {
        int tiempo_id PK
        date fecha
        int hora
        int minuto
        int dia_semana
        boolean es_hora_pico "07-09 y 17-19"
    }
    DIM_CORREDOR {
        int corredor_id PK
        varchar corredor_codigo
        varchar nombre
        int zona_id FK
        date vigente_desde
        date vigente_hasta
    }
    DIM_MODO {
        int modo_id PK
        varchar nombre "BUS, METRO, SCOOTER, BICI, CARPOOL, CAMINATA"
        decimal factor_co2_g_km
    }
    DIM_LINEA {
        int linea_id PK
        varchar codigo
        int modo_id FK
        date vigente_desde
        date vigente_hasta
    }
    DIM_PARADA {
        int parada_id PK
        varchar codigo
        varchar nombre
        varchar tipo
        date vigente_desde
        date vigente_hasta
    }
    DIM_ZONA {
        int zona_id PK
        varchar nombre
        varchar distrito
    }
    DIM_MODELO {
        int modelo_id PK
        varchar nombre
        varchar version
    }
    DIM_BASELINE {
        int baseline_id PK
        int anio_base
        varchar modo_referencia "Auto particular 170 g/km"
        decimal factor_co2_g_km
    }
    FACT_VIAJE {
        bigint viaje_sk PK
        varchar viaje_anon_id "Aleatorio no enlazable a ciudadano"
        int tiempo_id FK
        int corredor_id FK
        int modo_id FK
        int duracion_seg
        decimal costo_bs
        decimal co2_gramos
        varchar origen_geohash_anonimo "Precision truncada + ruido Laplace"
        varchar destino_geohash_anonimo
        float epsilon "Presupuesto privacidad diferencial"
        int k_min "K-anonimato minimo por celda"
    }
    FACT_POSICION {
        bigint pos_sk PK
        int tiempo_id FK
        int linea_id FK
        float velocidad_prom_kmh
        float ocupacion_prom_pct
        float retraso_prom_seg
        int n_vehiculos
    }
    FACT_PUNTUALIDAD {
        bigint punt_sk PK
        int tiempo_id FK
        int linea_id FK
        int parada_id FK
        int n_llegadas
        float retraso_prom_seg
        float indice_puntualidad
    }
    FACT_CONGESTION {
        bigint cong_sk PK
        int tiempo_id FK
        int corredor_id FK
        float indice_congestion
        float flujo_veh_hora
    }
    FACT_PREDICCION {
        bigint pred_sk PK
        int tiempo_id FK
        int corredor_id FK
        int modelo_id FK
        varchar nivel_predicho
        varchar nivel_real
        float error_abs
        float confianza
    }
    FACT_EMISION {
        bigint emi_sk PK
        int tiempo_id FK
        int zona_id FK
        int modo_id FK
        int baseline_id FK
        decimal co2_emitido_g
        decimal co2_evitado_g
    }
    FACT_USO_MICROMOV {
        bigint uso_sk PK
        int tiempo_id FK
        int zona_id FK
        int modo_id FK
        int n_usos
        bigint distancia_total_m
        float duracion_prom_seg
    }
```
