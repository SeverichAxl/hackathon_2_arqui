# Diagrama de Despliegue en Nube – AWS Multi-AZ (**99.95 % Disponibilidad**)

> **Responsable:** Axl (Arquitecto)
> Alineado con el entorno `Produccion` de `workspace.dsl` y los requisitos no funcionales del kata (50.000 ev/s en hora pico, disponibilidad 99.95 %, enlace 4G privado NTCIP y bucket S3 existente de la Alcaldía).

```mermaid
flowchart TB
    subgraph ExternaCiudad["Infraestructura Fisica Urbana y Terceros"]
        FLOTA["Buses, Metro y Emergencias (GPS MQTT/HTTPS)"]
        SEM4G["Red 4G Privada - Semaforos NTCIP (20 anios)"]
        USERS["Ciudadanos, Conductores, Operadores CC y Reguladores"]
        FIN["Entidades Financieras y Proveedores Micromovilidad"]
    end

    subgraph AWS_UF["Cuenta AWS UrbanFlow - Region Principal (Multi-AZ: AZ-a, AZ-b, AZ-c)"]
        EDGE["AWS WAF + Application Load Balancer (TLS / Rate Limit)"]
        IOT["AWS IoT Core / EMQX (Ingesta 50.000 eventos GPS/s)"]
        VPN["AWS Site-to-Site VPN / Direct Connect (Enlace privado 4G NTCIP)"]

        subgraph EKS["Amazon EKS (Kubernetes Multi-AZ con Horizontal Pod Autoscaler)"]
            POD_WEB["Deployment: apps-web / API Gateway (3+ pods)"]
            POD_M1["Deployment: ms-rutas (3+ pods)"]
            POD_M2["Deployment: ms-transporte (6+ pods en hora pico)"]
            POD_M3["Deployment: ms-pagos (3+ pods)"]
            POD_M4["Deployment: ms-movilidad (3+ pods)"]
            POD_M5["Deployment: ms-congestion (3+ pods)"]
            POD_M6["Deployment: ms-auditoria (3+ pods)"]
            SINK["Kafka Connect S3 Sink + AWS Glue Jobs (Anonimizados)"]
        end

        MSK[["Amazon MSK - Apache Kafka Cluster (3 Brokers Multi-AZ)"]]
        REDIS[("Amazon ElastiCache Redis (Ubicacion viva con TTL y disponibilidad)")]

        subgraph CapaDatos["Persistencia Poliglota Administrada (Multi-AZ)"]
            NEO[("Neo4j Aura / Cluster (db_modulo1: Grafo de Rutas)")]
            TSDB[("TimescaleDB StatefulSet Multi-AZ (db_modulo2: Telemetria GPS)")]
            RDS[("Amazon RDS PostgreSQL Multi-AZ (db_modulo3, db_modulo4, db_modulo5)")]
            AUDITDB[("Amazon RDS PostgreSQL Append-Only (db_modulo6: WORM + Backups S3 Object Lock)")]
        end
    end

    subgraph AWS_ALC["Cuenta AWS Existente de la Alcaldia (Cross-Account IAM Role)"]
        S3LAKE[("Amazon S3 Data Lake (10 anios historicos + Capas Raw / Curated / Gold Parquet)")]
    end

    USERS -->|"HTTPS / WebSocket"| EDGE
    EDGE --> POD_WEB
    POD_WEB --> POD_M1 & POD_M2 & POD_M3 & POD_M4 & POD_M5 & POD_M6

    FLOTA -->|"MQTT TLS"| IOT --> POD_M2
    POD_M2 <-->|"NTCIP <= 256B"| VPN <--> SEM4G
    POD_M3 & POD_M4 <-->|"HTTPS"| FIN

    POD_M1 --> NEO & REDIS
    POD_M2 --> TSDB
    POD_M3 & POD_M4 & POD_M5 --> RDS
    POD_M4 --> REDIS
    POD_M6 --> AUDITDB

    POD_M2 & POD_M3 & POD_M5 <--> MSK
    MSK --> POD_M1 & POD_M6 & SINK

    POD_M5 -->|"Lectura modelo historico"| S3LAKE
    SINK -->|"Escritura Parquet anonimizado (Privacidad Diferencial)"| S3LAKE
```
