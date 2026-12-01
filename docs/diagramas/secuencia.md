# Diagramas de Secuencia – Flujos Críticos de **UrbanFlow Technologies**

> **Responsable:** Elias (Informe Técnico / Ejecución)
> Cubre el diagrama de secuencia obligatorio de **re-enrutamiento automático en `< 10 s` con trazabilidad regulatoria** y el flujo bidireccional de **prioridad semafórica NTCIP `≤ 256 bytes`**.

---

## 1. Flujo Crítico Obligatorio: Predicción / Retraso → Re-enrutamiento (`< 10 s`) → Notificación → Auditoría

```mermaid
sequenceDiagram
    autonumber
    participant GPS as Flota GPS Bus
    participant M2 as ms-transporte (:3002)
    participant K as Kafka / Redpanda (:9092)
    participant M5 as ms-congestion (:3005)
    participant M1 as ms-rutas (:3001)
    participant M6 as ms-auditoria (:3006)
    actor DRV as Conductor (App/UI)
    actor CIU as Ciudadano (Viaje Activo)
    actor CC as Operador Centro Control

    GPS->>M2: POST /telemetria/posiciones (retrasoMin = 7)
    M2->>K: Publica evento bus.retraso (o anomalia de corredor)
    K->>M5: Consume bus.retraso / evalua Prediccion 30 min (indice >= 0.70)
    Note over M5: Registra tsDeteccion (inicio reloj SLA < 10s)

    M5->>M1: GET /rutas/alternativa?evitarCorredor=COR-NS (timeout 1.5s)
    M1-->>M5: Retorna ruta alternativa optima (Dijkstra)

    M5->>M5: Guarda Reenrutamiento (EMITIDA, tsEmision, snapshots JSON)<br/>y crea Notificaciones (CONDUCTOR + CIUDADANO)
    M5->>K: Publica bus.reenrutado (etapa EMITIDO, eventoOrigenId) + notificacion.enviada
    K->>M6: Consume bus.reenrutado
    M6->>M6: Valida idempotencia y encadena SHA-256 en cadena REENRUTAMIENTO
    K->>M2: Consume bus.reenrutado (actualiza rutaActual del bus)

    M5-->>DRV: Entrega orden de desvio en vivo (WebSocket / Push)
    M5-->>CIU: Notificacion push personalizada de desvio en viaje activo

    alt Conductor confirma dentro del umbral (< 10 s)
        DRV->>M5: PATCH /reenrutamientos/{id}/ack
        M5->>M5: Registra tsAck, calcula slaMs = tsAck - tsDeteccion (< 10000 ms) -> RECONOCIDA
        M5->>K: Publica bus.reenrutado (etapa RECONOCIDO)
        K->>M6: Consume y agrega eslabon SHA-256 (RECONOCIDO)
    else Sin ACK antes del umbral (ej. 8 s)
        M5->>M5: Marca estado FALLIDA
        M5->>K: Publica etapa FALLIDO y alerta critica
        K->>M6: Consume y agrega eslabon SHA-256 (FALLIDO)
        M5-->>CC: Alerta en Consola CC para intervencion manual
    end
    Note over M5,DRV: SLA verificado: tsAck - tsDeteccion < 10 segundos
```

---

## 2. Flujo de Prioridad Semafórica Bidireccional NTCIP (`≤ 256 bytes`)

```mermaid
sequenceDiagram
    autonumber
    participant SRC as Bus Retrasado / Emergencia
    participant M2 as ms-transporte (:3002)
    participant NTCIP as Controlador Semaforo NTCIP (4G Privada)
    participant K as Kafka / Redpanda (:9092)

    SRC->>M2: POST /telemetria/posiciones (retrasoMin > 5 o emergencia = true)
    M2->>M2: Evalua regla y arbitraje de prioridad (1: EMERGENCIA > 2: BUS_RETRASADO)
    M2->>M2: Construye trama compacta NTCIP y valida Buffer.byteLength <= 256 bytes
    alt Payload > 256 bytes
        M2-->>SRC: 400 BadRequestException (Excede limite NTCIP 256B)
    else Payload <= 256 bytes
        M2->>NTCIP: Envia comando FORZAR_FASE / EXTENDER_VERDE (<= 256 B)
        NTCIP-->>M2: Responde ACK + fase reportada (<= 256 B)
        M2->>M2: Persiste ComandoSemaforo + actualiza ultimoAck del semaforo
        M2->>K: Publica evento semaforo.comando
    end
```
