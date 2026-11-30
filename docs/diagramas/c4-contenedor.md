# Diagrama C4 – Nivel 2: Contenedores

> **Responsable:** Elias (Informe técnico / Arquitectura)
> **Instrucciones:** Renombrar los nombres entre corchetes con las entidades del kata asignado.

```mermaid
flowchart TB
    subgraph Cliente["Capa de Presentación"]
        Browser["🌐 Navegador Web / Cliente<br>[Next.js 15 + React 19 + Tailwind]<br>UI con Dashboard, KPIs, Formularios y Reportes"]
    end

    subgraph Gateway["Punto de Entrada / API Gateway"]
        WebGateway["⚡ API Gateway (Next.js Rewrites :3000)<br>Enruta /api/m1..m4 hacia los microservicios"]
    end

    subgraph Backend["Capa de Microservicios (NestJS 10)"]
        MS1["📦 ms-modulo1 (:3001)<br>[Entidad Central / Gestión Principal]<br>Prisma ORM + Swagger"]
        MS2["📦 ms-modulo2 (:3002)<br>[Regla de Negocio / Integración]<br>Prisma ORM + Swagger"]
        MS3["📦 ms-modulo3 (:3003)<br>[Monitoreo / Eventos / Parámetros]<br>Prisma ORM + Swagger"]
        MS4["📦 ms-modulo4 (:3004)<br>[Auditoría & Trazabilidad Inmutable]<br>SHA-256 + Prisma ORM + Swagger"]
    end

    subgraph Datos["Persistencia (Database per Service en Postgres :5433)"]
        DB1[("🗄️ db_modulo1<br>PostgreSQL 16")]
        DB2[("🗄️ db_modulo2<br>PostgreSQL 16")]
        DB3[("🗄️ db_modulo3<br>PostgreSQL 16")]
        DB4[("🗄️ db_modulo4<br>PostgreSQL 16")]
    end

    Browser -->|HTTP REST / JSON| WebGateway
    WebGateway -->|/api/m1/*| MS1
    WebGateway -->|/api/m2/*| MS2
    WebGateway -->|/api/m3/*| MS3
    WebGateway -->|/api/m4/*| MS4

    MS1 -->|Lectura / Escritura| DB1
    MS2 -->|Lectura / Escritura| DB2
    MS3 -->|Lectura / Escritura| DB3
    MS4 -->|Lectura / Escritura Inmutable| DB4

    MS2 -.->|REST HTTP síncrono| MS1
    MS3 -.->|REST HTTP síncrono| MS1
    MS4 -.->|REST HTTP / Evento| MS1
```
