# Diagrama C4 – Nivel 1: Contexto del Sistema (**UrbanFlow Technologies**)

> **Responsable:** Axl (Arquitecto)
> Alineado con `c4.puml` / `workspace.dsl` y los 6 grupos de usuarios + auditor regulador del kata.

```mermaid
flowchart LR
    subgraph Actores["Usuarios y Actores del Ecosistema"]
        C["Ciudadano (3.2M usuarios)"]
        D["Conductor de Bus (~4.500)"]
        O["Operador Centro de Control (~200, 24/7)"]
        P["Proveedor Movilidad (Scooters, Bicis, Carpooling)"]
        A["Autoridad Municipal / Analista Urbano"]
        R["Auditor Ente Regulador Nacional"]
    end

    subgraph Core["Sistema Principal"]
        UF["UrbanFlow Plataforma Inteligente de Movilidad Urbana"]
    end

    subgraph Externos["Sistemas Externos e Infraestructura Legada"]
        SEM["Semaforos Inteligentes NTCIP (Red 4G privada, max 256 B, bidireccional)"]
        GPS["Flota GPS Buses y Metro (Tiempo real)"]
        EMG["Despacho de Emergencias (Ambulancias, Bomberos, Policia)"]
        VAL["Validadores Fisicos NFC y Lectores QR"]
        FIN["Entidades Financieras (Cobros y Liquidaciones)"]
        S3["Data Lake Alcaldia AWS S3 (Historico 10 anios)"]
        EXT["APIs Externas de Flota Compartida"]
        PUSH["Proveedores Push FCM / APNs"]
    end

    C -->|"Planifica rutas, paga NFC/QR/App, reserva y recibe alertas"| UF
    D -->|"Recibe ordenes de re-enrutamiento y confirma ACK"| UF
    O -->|"Monitorea trafico e interviene semaforos/desvios"| UF
    P -->|"Gestiona disponibilidad y estado de flota"| UF
    A -->|"Consulta KPIs en tiempo real (flujo, puntualidad, CO2)"| UF
    R -->|"Audita trazabilidad trimestral (re-rutas y tarifas)"| UF

    GPS -->|"Envia telemetria GPS (MQTT/HTTPS)"| UF
    EMG -->|"Reporta posicion de emergencia (HTTPS)"| UF
    VAL -->|"Envia validaciones de viaje"| UF
    UF <-->|"Comandos prioridad y ACK de fase (NTCIP <= 256 B)"| SEM
    UF <-->|"Autorizacion de cobros y liquidaciones (HTTPS)"| FIN
    UF <-->|"Lee historico 10 anios y escribe viajes anonimizados (S3 API)"| S3
    UF <-->|"Estado de unidades y desbloqueo remoto (HTTPS)"| EXT
    UF -->|"Notificaciones push personalizadas"| PUSH
```
