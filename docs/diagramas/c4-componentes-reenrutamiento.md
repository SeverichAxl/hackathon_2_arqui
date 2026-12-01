# Diagrama C4 – Nivel 3: Componentes del Motor de Re-enrutamiento (`ms-modulo5`)

> **Responsable:** Axl (Arquitecto)
> Detalla la arquitectura interna de `ms-congestion` (`ms-modulo5`) para garantizar el RNF de **re-enrutamiento en menos de 10 segundos** y trazabilidad atómica hacia auditoría (`03-Componentes-Reroute` en `c4.puml`).

```mermaid
flowchart LR
    KAFKA[["Kafka / Redpanda (bus.retraso, predicciones, acks)"]]
    M1["ms-modulo1 (ms-rutas: Grafo Multimodal)"]
    DB5[("db_modulo5 (PostgreSQL: Corredor, Prediccion, Reenrutamiento, Notificacion)")]
    M6["ms-modulo6 (ms-auditoria)"]

    subgraph MS5["Contenedor: ms-modulo5 (ms-congestion :3005)"]
        PRED["Motor de Prediccion 30m (Flujo + Hora Pico + Baseline S3)"]
        DET["Detector de Anomalias (Umbral indice >= 0.70 o bus.retraso)"]
        PLAN["Cliente Ruta Alterna (Modulo1Client con timeout 1.5s y fallback SLA)"]
        DISP["Despachador de Ordenes y Alertas (Notifica Conductor y Ciudadanos activos)"]
        ACK["Manejador de ACKs (Registra tsAck, calcula slaMs < 10000 o escala a CC)"]
        OUT["Publicador de Eventos Auditables (EventosService Kafka + Plan B HTTP)"]
    end

    KAFKA -->|"Entrega bus.retraso"| DET
    PRED -->|"Indice >= 0.70 (ALTO/CRITICO)"| DET
    DET -->|"Marca tsDeteccion y solicita desvio"| PLAN
    PLAN -->|"GET /rutas/alternativa"| M1
    PLAN -->|"Entrega ruta optima"| DISP
    DISP -->|"Persiste orden (tsEmision) y notificaciones"| DB5
    DISP -->|"Emite bus.reenrutado y notificacion.enviada"| OUT
    OUT -->|"Publica eventos con correlacionId"| KAFKA
    OUT -.->|"Plan B HTTP POST /eventos"| M6
    ACK -->|"Actualiza RECONOCIDA / FALLIDA y slaMs"| DB5
    ACK -->|"Emite etapa RECONOCIDO / FALLIDO"| OUT
```
