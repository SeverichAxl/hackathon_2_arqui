# Diagrama de Secuencia – Flujo Típico de Integración y Auditoría

> **Responsable:** Elias (Informe técnico / Arquitectura)
> **Instrucciones:** Muestra el flujo entre Frontend, Gateway, Microservicios y Registro Inmutable.

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as 👤 Usuario / Operador
    participant Web as 🌐 Frontend (Next.js)
    participant Gateway as ⚡ API Gateway (:3000)
    participant MS2 as 📦 ms-modulo2 (:3002)
    participant MS1 as 📦 ms-modulo1 (:3001)
    participant MS4 as 📦 ms-modulo4 (:3004)
    participant DB as 🗄️ PostgreSQL

    Usuario->>Web: Ejecuta acción / Solicitud (ej: crear o aplicar regla)
    Web->>Gateway: POST /api/m2/registros (payload)
    Gateway->>MS2: POST /registros (payload)
    
    Note over MS2,MS1: Comunicación síncrona REST para validar entidad central
    MS2->>MS1: GET /registros/{id} (valida existencia y estado activo)
    MS1->>DB: Consulta db_modulo1
    DB-->>MS1: Datos entidad central
    MS1-->>MS2: 200 OK (Registro válido)

    Note over MS2: Aplica regla de negocio (validación / cálculo)
    MS2->>DB: Guarda en db_modulo2
    DB-->>MS2: Confirmación

    Note over MS2,MS4: Registro asíncrono o síncrono de traza inmutable (MVP 4)
    MS2->>MS4: POST /auditoria (entidad, acción, detalles)
    MS4->>MS4: Calcula Hash SHA-256 de no repudio
    MS4->>DB: Almacena registro inmutable en db_modulo4
    MS4-->>MS2: 201 Created (Hash generado)

    MS2-->>Gateway: 201 Created (Resultado con regla aplicada)
    Gateway-->>Web: 201 Created
    Web-->>Usuario: Muestra notificación de éxito (Toast) y actualiza UI
```
