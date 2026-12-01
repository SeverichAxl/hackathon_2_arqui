# Diagrama C4 – Nivel 2: Contenedores (**UrbanFlow Technologies**)

> **Responsable:** Axl (Arquitecto)
> Muestra los **6 microservicios independientes + API Gateway/Portal + Bus Kafka (Redpanda) + Persistencia Políglota** implementados en el repositorio, alineados con el modelo C4 de referencia.

```mermaid
flowchart TB
    subgraph Usuarios["Actores"]
        U_CIU["Ciudadano / Conductor"]
        U_OPE["Operador CC / Proveedor"]
        U_REG["Analista Municipal / Auditor Regulador"]
    end

    subgraph CapaWeb["Frontend + API Gateway (Next.js 15 :3000)"]
        WEB["apps/web: Portal Unificado + Panel de Analitica (KPIs) + BFF Rewrites /api/m1..m6"]
    end

    subgraph Microservicios["Capa de Microservicios (NestJS 10)"]
        M1["ms-modulo1 :3001 (ms-rutas) - Grafo Dijkstra, CO2 y Anonimizacion"]
        M2["ms-modulo2 :3002 (ms-transporte) - GPS en vivo y Semaforos NTCIP <=256B"]
        M3["ms-modulo3 :3003 (ms-pagos) - Pago NFC/App/QR y Tarifas Versionadas"]
        M4["ms-modulo4 :3004 (ms-movilidad) - Scooters, Bicis, Reservas y Danios"]
        M5["ms-modulo5 :3005 (ms-congestion) - Prediccion 30m, Re-ruta <10s y Alertas"]
        M6["ms-modulo6 :3006 (ms-auditoria) - Append-Only y Cadena SHA-256"]
    end

    subgraph Streaming["Event Streaming (:9092)"]
        KAFKA[["Apache Kafka / Redpanda (bus.retraso, semaforo.comando, bus.reenrutado, tarifa.cambiada, pago.realizado, notificacion.enviada)"]]
    end

    subgraph Persistencia["Persistencia Poliglota (Database per Service :5433)"]
        DB1[("db_modulo1: Grafo Nodos/Aristas (Postgres / Neo4j en nube)")]
        DB2[("db_modulo2: Time-Series (TimescaleDB Hypertable GPS)")]
        DB3[("db_modulo3: Relacional ACID (PostgreSQL)")]
        DB4[("db_modulo4: Relacional Flota (PostgreSQL + TTL)")]
        DB5[("db_modulo5: Relacional SLA y Alertas (PostgreSQL)")]
        DB6[("db_modulo6: Append-Only Inmutable (PostgreSQL WORM)")]
    end

    subgraph Externos["Sistemas Externos"]
        NTCIP["Red Semaforica NTCIP 4G (<=256 B)"]
        BANCOS["Entidades Financieras"]
        S3["AWS S3 Data Lake (10 anios)"]
    end

    U_CIU --> WEB
    U_OPE --> WEB
    U_REG --> WEB

    WEB -->|"/api/m1/*"| M1
    WEB -->|"/api/m2/*"| M2
    WEB -->|"/api/m3/*"| M3
    WEB -->|"/api/m4/*"| M4
    WEB -->|"/api/m5/*"| M5
    WEB -->|"/api/m6/*"| M6

    M1 --> DB1
    M2 --> DB2
    M3 --> DB3
    M4 --> DB4
    M5 --> DB5
    M6 -->|"Solo INSERT"| DB6

    M2 -->|"Publica bus.retraso, semaforo.comando"| KAFKA
    M3 -->|"Publica tarifa.cambiada, pago.realizado"| KAFKA
    M5 -->|"Publica bus.reenrutado, notificacion.enviada"| KAFKA

    KAFKA -->|"Consume bus.retraso"| M5
    KAFKA -->|"Consume bus.reenrutado"| M2
    KAFKA -->|"Consume bus.reenrutado, tarifa.cambiada"| M1
    KAFKA -->|"Consume bus.reenrutado, tarifa.cambiada"| M6

    M5 -.->|"Consulta ruta alterna (<1.5s)"| M1
    M2 <-->|"Tramas bidireccionales <=256B"| NTCIP
    M3 <-->|"Liquidacion HTTPS"| BANCOS
    M5 -.->|"Modelo entrenado con historico"| S3
```
