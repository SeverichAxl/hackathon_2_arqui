# Diagrama C4 – Nivel 1: Contexto del Sistema

> **Responsable:** Elias (Informe técnico / Arquitectura)
> **Instrucciones:** Renombrar los nombres entre corchetes con el dominio del kata asignado en el minuto 0–15.

```mermaid
flowchart TD
    subgraph Usuarios["Actores / Usuarios"]
        U1["👤 Usuario Principal<br>[Estudiante / Paciente / Ciudadano]"]
        U2["👤 Usuario Operativo / Profesional<br>[Profesor / Médico / Conductor]"]
        U3["👤 Auditor / Regulador Estatal<br>[Auditoría y Fiscalización]"]
    end

    subgraph Sistema["Límite del Sistema"]
        SYS["💻 Plataforma Central Microservicios<br>[FrogSoft / MediConnect / UrbanFlow]<br>Gestiona flujos de negocio, eventos y auditoría inmutable"]
    end

    subgraph Legados["Sistemas Externos y Legados"]
        EXT1["🏛️ Sistema Legado Estatal / Base<br>[LMS Mainframe / Registro Civil COBOL / NTCIP 4G]"]
        EXT2["🌐 Servicio Externo Especializado<br>[TurnItIn / Laboratorios Clínicos / Data Lake S3]"]
    end

    U1 -->|Usa la plataforma vía Web/Móvil| SYS
    U2 -->|Gestiona operaciones y atenciones| SYS
    U3 -->|Audita trazabilidad e informes regulatorios| SYS

    SYS -->|Consulta solo lectura o sincronización| EXT1
    SYS -->|Intercambio de datos / eventos| EXT2
```
