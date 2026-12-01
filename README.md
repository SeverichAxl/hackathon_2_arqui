# Hackathon 3er Parcial – **UrbanFlow Technologies** (Movilidad Urbana Inteligente)

Plataforma de movilidad urbana basada en **6 microservicios + Event Streaming (Redpanda/Kafka) + Persistencia Políglota** (ver [PLAN_HACKATHON.md](PLAN_HACKATHON.md) y documentación arquitectónica en [`docs/`](docs/)).

## Arquitectura (6 Microservicios + API Gateway + Bus de Eventos)

```
Navegador ──► apps/web (Next.js :3000) ── API Gateway (/api/m1..m6/*) + Panel de Analítica (/)
                     │
   ┌────────────┬────┴───────┬────────────┬────────────┬────────────┐
   ▼            ▼            ▼            ▼            ▼            ▼
ms-modulo1   ms-modulo2   ms-modulo3   ms-modulo4   ms-modulo5   ms-modulo6
ms-rutas     ms-transporte ms-pagos    ms-movilidad ms-congestion ms-auditoria
 :3001        :3002        :3003        :3004        :3005        :3006
 Grafo        Time-Series  Relacional   Relacional   Relacional   Append-Only
(Dijkstra)   (TimescaleDB) (ACID)      (Scoot/Bici)  (SLA <10s)   (SHA-256)
   │            │            │            │            │            │
db_modulo1   db_modulo2   db_modulo3   db_modulo4   db_modulo5   db_modulo6   ← TimescaleDB/PG16 (:5433)
   └────────────┴────────────┴─────► Redpanda / Kafka (:9092) ◄─────┘
```

## Asignación por Módulo y Dueño

| Carpeta | Servicio | MVP | Dueño Backend | Dueño Frontend | Puerto | Contrato |
|---|---|---|---|---|---|---|
| `apps/web` (`app/page.tsx`) | **Panel de Analítica + Gateway** | MVP 3 (VIII) | — | **Luciana** (Panel) / **Axl** (Setup/Layout) | `3000` | — |
| `services/ms-modulo1` | **ms-rutas** (Grafo + Privacidad viaje) | MVP 1 (60%) | **Jean** | **Luciana** (`app/modulo1`) | `3001` | [`contracts/modulo1.md`](contracts/modulo1.md) |
| `services/ms-modulo2` | **ms-transporte** (GPS + Semáforos NTCIP) | MVP 1 + MVP 2 | **Elias** | **Axl** (`app/modulo2`) | `3002` | [`contracts/modulo2.md`](contracts/modulo2.md) |
| `services/ms-modulo3` | **ms-pagos** (NFC/App/QR + Tarifas versionadas) | MVP 1 (60%) | **Laura** | **Luciana** (`app/modulo3`) | `3003` | [`contracts/modulo3.md`](contracts/modulo3.md) |
| `services/ms-modulo4` | **ms-movilidad** (Scooters, Bicis, Carpooling) | MVP 2 (70%) | **Laura** | **Axl** (`app/modulo4`) | `3004` | [`contracts/modulo4.md`](contracts/modulo4.md) |
| `services/ms-modulo5` | **ms-congestion** (Predicción 30m + Re-ruta <10s) | MVP 3 (80%) | **Jean** | **Axl** (`app/modulo5`) | `3005` | [`contracts/modulo5.md`](contracts/modulo5.md) |
| `services/ms-modulo6` | **ms-auditoria** (Append-Only + Hash SHA-256) | MVP 4 (100%) | **Elias** | **Luciana** (`app/modulo6`) | `3006` | [`contracts/modulo6.md`](contracts/modulo6.md) |
| `docker-compose.yml` | **TimescaleDB/PG16 + Redpanda** | Infra | **Axl** | — | `5433` / `9092` | — |

## Arranque Rápido

Requisitos: Node 20+, Docker Desktop abierto.

```powershell
# 1. Levantar bases de datos (db_modulo1..6 con TimescaleDB) y Redpanda (Kafka)
docker compose up -d
```

Cada backend (en su carpeta `services/ms-moduloX`):
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup
npm run start:dev
```

Frontend (`apps/web`):
```powershell
npm install
npm run dev
```

- **App / Gateway:** http://localhost:3000
- **Swagger de cada servicio:** `http://localhost:3001/docs` .. `http://localhost:3006/docs`
- **Health checks:** `http://localhost:3001/health` .. `http://localhost:3006/health`
- **Smoke tests:** `npm run smoke` (o por módulo: `npm run smoke -- m1`, `npm run smoke -- m6`)

## Documentación Arquitectónica (`docs/`)
- **ADRs (001–008):** [`docs/adr-template.md`](docs/adr-template.md)
- **Diagrama C4 Nivel 1 (Contexto):** [`docs/diagramas/c4-contexto.md`](docs/diagramas/c4-contexto.md)
- **Diagrama C4 Nivel 2 (Contenedores):** [`docs/diagramas/c4-contenedor.md`](docs/diagramas/c4-contenedor.md)
- **Diagrama C4 Nivel 3 (Componentes Re-enrutamiento):** [`docs/diagramas/c4-componentes-reenrutamiento.md`](docs/diagramas/c4-componentes-reenrutamiento.md)
- **Diagramas de Secuencia (Re-enrutamiento <10s y Semáforos NTCIP):** [`docs/diagramas/secuencia.md`](docs/diagramas/secuencia.md)
- **Diagrama de Despliegue AWS Multi-AZ:** [`docs/diagramas/despliegue-aws.md`](docs/diagramas/despliegue-aws.md)
- **Modelo Estrella del Data Lake (AWS S3):** [`docs/diagramas/modelo-datalake.md`](docs/diagramas/modelo-datalake.md)
