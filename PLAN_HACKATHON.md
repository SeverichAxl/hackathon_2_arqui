# Plan de Implementación – Hackathon 3er Parcial · Kata **UrbanFlow Technologies**

> **Kata:** Plataforma Inteligente de Movilidad Urbana (buses, metro, scooters, carpooling, semáforos inteligentes) para una metrópolis de +5 M de habitantes.
> **Fecha:** 01/12/2026 · **Horario:** 18:30 – 20:45 (**2 h 15 min**) · Retrospective opcional: 03/12/2026.
> **Arquitectura obligatoria:** microservicios + **event streaming (Kafka o similar)** + **una BD por servicio con persistencia políglota** (time-series para telemetría, relacional para pagos, grafo para rutas).

**Frontend solo Luciana y Axl · Backend solo Jean, Laura y Elias.**

**Equipo:** Jean (Dev backend) · Laura (Dev backend) · Elias (Dev backend + informe técnico) · Luciana (Scrum Master + Frontend + informe de gestión) · Axl (Arquitecto + contratos + Kafka/Docker + Frontend/Integrador)

---

## 1. MVPs del kata y ponderación

| MVP | Incisos | Qué pide | Peso |
|---|---|---|---|
| **1** | I, II, III | Rutas multimodales (tiempo, costo, CO₂) · rastreo GPS en tiempo real con llegadas exactas · pago unificado NFC/App/QR según combinación de modos | **60 %** |
| **2** | IV, V | Semáforos inteligentes con prioridad a buses con retraso > 5 min y emergencias · scooters/bicis: disponibilidad, reservas, desbloqueo, daños | **70 %** |
| **3** | VI, VII, VIII | Predicción de congestión a 30 min + re-enrutamiento automático notificando conductores · notificaciones push al ciudadano · panel de KPIs (flujo por corredor, puntualidad, emisiones evitadas, ocupación) | **80 %** |
| **4** | Contexto b) | Trazabilidad completa de re-enrutamientos y cambios de tarifa para el ente regulador | **100 %** |

> "Los MVPs no pueden ser básicos: complejidad media" → cada servicio tiene **regla de negocio real + evento Kafka + `/stats`**, no solo CRUD.

---

## 2. Arquitectura: **6 microservicios** + front/gateway + bus de eventos

| # | Servicio (carpeta) | Nombre | MVP | Persistencia (políglota) | Puerto | Back | Front |
|---|---|---|---|---|---|---|---|
| 1 | `ms-modulo1` | **ms-rutas** – red de transporte y planificador multimodal | 1 (I) | **Grafo** (nodos/aristas en Postgres + Dijkstra; Neo4j en producción, ADR) | 3001 | Jean | Luciana |
| 2 | `ms-modulo2` | **ms-transporte** – telemetría GPS, llegadas y semáforos | 1 (II) + 2 (IV) | **Time-series** (`PosicionGPS` por `vehiculoId, ts`; TimescaleDB) | 3002 | Elias | Axl |
| 3 | `ms-modulo3` | **ms-pagos** – medios de pago, tarifas y cobro multimodal | 1 (III) | **Relacional** ACID (Postgres) | 3003 | Laura | Luciana |
| 4 | `ms-modulo4` | **ms-movilidad** – scooters y bicis compartidas | 2 (V) | Relacional (Postgres) | 3004 | Laura | Axl |
| 5 | `ms-modulo5` | **ms-congestion** – predicción, re-enrutamiento y notificaciones | 3 (VI, VII) | Relacional (Postgres) | 3005 | Jean | Axl |
| 6 | `ms-modulo6` | **ms-auditoria** – trazabilidad regulatoria | 4 | **Append-only** con hash encadenado | 3006 | Elias | Luciana |
| — | `apps/web` | **API Gateway** (rewrites `/api/m1..m6`) + UI + **Panel de analítica (VIII)** | 3 (VIII) | — (agrega `/stats` de cada servicio) | 3000 | — | Luciana |
| — | `docker-compose` | **Kafka (Redpanda)** + Postgres/TimescaleDB | — | — | 9092 / 5433 | Axl | — |

> Las carpetas se mantienen como `ms-moduloX` (no romper scripts, gateway ni smoke); el nombre real va en Swagger, `lib/modules.ts` y el informe.
> Cada servicio tiene su `AGENTS.md` con modelo, endpoints, regla y eventos propuestos.

### Flujo de eventos (Kafka)
```
ms-transporte ──bus.retraso──► ms-congestion ──bus.reenrutado──► ms-auditoria
      │                              │                       └──► ms-transporte / ms-rutas
      └─semaforo.comando (≤256 B)    └─notificacion.enviada (conductor / ciudadano)
ms-pagos ──tarifa.cambiada──► ms-auditoria        ms-pagos ──pago.realizado──► (analítica)
```
**Flujo crítico (diagrama de secuencia obligatorio):** GPS → retraso > 5 min → `bus.retraso` → predicción/re-enrutamiento (< 10 s) → prioridad semáforo + notificación a conductor y ciudadanos → `bus.reenrutado` → registro de auditoría con hash.

### Decisiones clave (ADRs que redacta Axl)
| ADR | Decisión | Por qué |
|---|---|---|
| 001 | Microservicios + Database per Service | Exigido; escalado independiente en hora pico |
| 002 | **Kafka (Redpanda en local)** para eventos | 50 000 ev/s, desacople, reproceso; Redpanda = Kafka-compatible en 1 contenedor |
| 003 | Persistencia políglota: TimescaleDB (telemetría), Postgres (pagos), grafo (rutas; Neo4j en nube) | Exigido; modelo grafo en tablas por tiempo de hackathon |
| 004 | Auditoría append-only con hash encadenado | Trazabilidad regulatoria e inmutabilidad |
| 005 | Adaptador NTCIP con mensajes ≤ 256 bytes | Semáforos de 20 años sobre 4G privada |
| 006 | Anonimización de ubicación al finalizar el viaje | Privacidad diferencial (RNF) |
| 007 | Despliegue en AWS (EKS/MSK/RDS/Timestream/S3 data lake) | Disponibilidad 99.95 %, data lake ya contratado |

### Decisiones técnicas a confirmar al inicio (18:30–18:45)
- [ ] **`kafkajs`** como única dependencia nueva para todos los servicios (regla: no instalar sin acuerdo). Axl la agrega/valida y avisa.
- [ ] Imagen Postgres → **`timescale/timescaledb:latest-pg16`** (compatible con Prisma) y contenedor **Redpanda** en `docker-compose.yml` (Axl).
- [ ] **Plan B si Kafka falla a las 19:15:** cada productor hace `POST /eventos` por HTTP al consumidor con el mismo formato; se documenta en el ADR 002.

---

## 3. Stack

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15 + React + TypeScript + Tailwind + shadcn/ui, `recharts`, `sonner`, `react-hook-form` + `zod` |
| API Gateway | `rewrites` de Next.js: `/api/m1..m6/*` → `:3001..3006` |
| Backend | NestJS, Prisma, Swagger `/docs`, `/health`, `kafkajs` |
| Eventos | Redpanda (Kafka API) en Docker, `:9092` |
| BD | Postgres 16 / TimescaleDB en Docker (`:5433`), `db_modulo1..6` |
| Pruebas | `npm run smoke` tras cada merge |

---

## 4. Roles

| Persona | Código | Informe |
|---|---|---|
| **Jean** | `ms-rutas` (MVP1) → `ms-congestion` (MVP3) | Pasa a Elias endpoints/reglas |
| **Laura** | `ms-pagos` (MVP1) → `ms-movilidad` (MVP2) → apoyo m5/m6 | Pasa a Elias endpoints/reglas |
| **Elias** | `ms-transporte` (MVP1 + semáforos MVP2) → `ms-auditoria` (MVP4) | **Ejecución técnica**, **diagrama de secuencia del re-enrutamiento**, **modelo de datos del data lake** |
| **Luciana** | Front: Rutas, Pagos, **Panel de analítica (Dashboard = inicio)**, Auditoría | **Carátula con asistentes** + todo lo de gestión/planificación + PDF final |
| **Axl** | Contratos (6), Kafka/Docker/TimescaleDB, setup y paleta del front, UI Transporte/Semáforos, Movilidad, Congestión/Notificaciones, merges, demo | **Arquitectura: C4, ADRs, diagrama de despliegue en nube** |

### 4.0 Reparto del frontend (solo Luciana y Axl)
| Pantalla / área | Archivos | Dueño |
|---|---|---|
| Setup, nombres e iconos de los 6 módulos, paleta/tema, identidad visual, layout, gateway m5/m6 | `lib/modules.ts`, `app/globals.css`, `components/layout/*`, `next.config.ts` | **Axl** |
| **Planificador de rutas** (origen/destino, criterio, 3 opciones con tiempo/costo/CO₂) | `app/modulo1/` | **Luciana** |
| **Pagos** (medios de pago, recarga, cobrar viaje, historial, tarifas) | `app/modulo3/` | **Luciana** |
| **Panel de analítica = pantalla de inicio** (KPIs: flujo por corredor, puntualidad, CO₂ evitado, ocupación) | `app/page.tsx` | **Luciana** |
| **Auditoría** (línea de eventos, filtro, verificación de integridad, reporte trimestral imprimible) | `app/modulo6/` | **Luciana** |
| **Transporte en tiempo real + semáforos** (llegadas por parada, retrasos, comandos) | `app/modulo2/` | **Axl** |
| **Movilidad compartida** (mapa/lista de unidades, reservar, desbloquear, reportar daño) | `app/modulo4/` | **Axl** |
| **Congestión y notificaciones** (predicciones, re-enrutamientos, bandeja de notificaciones) | `app/modulo5/` | **Axl** |

### 4.1 Reparto del informe (estructura del Informe del 1er Hackathon + requisitos del kata)

#### Luciana – gestión, planificación y cierre
| Sección | Contenido |
|---|---|
| **Carátula** | Proyecto, equipo, **detalle de asistentes al hackathon** (exigido) |
| Adaptación del kata al plan | Tabla MVP → servicio → persistencia → dueño (sección 2) |
| 1.1 Acta de constitución | Título, fecha, patrocinador (Alcaldía), gerente, descripción, objetivos, requisitos de alto nivel, equipo, riesgos |
| 1.2 Visión | Necesidad (congestión, contaminación, −30 % CO₂ en 3 años), problema, objetivos, alcances y límites |
| Requerimientos funcionales | RF por MVP (I–VIII + auditoría) |
| Requerimientos no funcionales | 50 000 ev/s, 99.95 %, re-enrutamiento < 10 s, privacidad diferencial, NTCIP 256 B, auditoría trimestral |
| 1.3 Product Backlog | HU con criterios de aceptación, SP y priorización por MVP |
| 2. Planificación | Sprint (objetivo, capacidad, tareas), tablero, cronograma, normas |
| 3.1 Sprint Planning · 3.2 Dailys | Por bloque de 15 min (check de 1 min) |
| 4. Conclusiones · 5. Bibliografía (link GitHub) · 6. Anexos (capturas del front) | — |
| Revisión y PDF | Entrega 20:45 |

#### Axl – arquitectura
Contratos `contracts/modulo1..6.md` · **Diagramas C4** (contexto, contenedores, componentes) · **ADRs 001–007** · **Diagrama de despliegue en nube** (AWS: EKS, MSK, RDS, Timestream, Neptune/Neo4j, S3, API Gateway).

#### Elias – ejecución técnica
- Por cada microservicio: descripción, BD y tipo de persistencia, tabla de endpoints, reglas, eventos publicados/consumidos, evidencias Swagger, pruebas.
- **Diagrama de secuencia del flujo de re-enrutamiento** (exigido).
- **Modelo de datos del data lake** de analítica histórica (S3: zonas raw/curated, tablas de hechos `viajes`, `posiciones`, `congestion`, dimensiones `corredor`, `modo`, `tiempo`; particionado por fecha).

---

## 5. Git sin conflictos

1. `main` protegida. **Solo Axl mergea.** Ramas `feat/ms-rutas`, `feat/web-pagos`, …
2. PRs pequeños; se mergea si compila + `npm run smoke` pasa.
3. `git pull --rebase origin main` antes del PR.
4. Única dependencia nueva acordada: `kafkajs`. Nada más sin avisar.
5. Archivos compartidos (`lib/modules.ts`, layout, `globals.css`, `next.config.ts`, Docker, contratos) → solo Axl.

### Orden de merge
| # | Qué | Hora |
|---|---|---|
| 1 | Contratos + renombrado de dominio + Kafka/TimescaleDB + m5/m6 creados | 18:55 |
| 2 | Back MVP1: rutas, transporte, pagos | 19:25 |
| 3 | Front MVP1 → **HITO 60 %** | 19:30 |
| 4 | Semáforos + movilidad (back + front) → **HITO 70 %** | 20:00 |
| 5 | Congestión + notificaciones + panel de analítica → **HITO 80 %** | 20:10 |
| 6 | Auditoría (back + front) → **HITO 100 %** | 20:25 |
| — | **CODE FREEZE** | **20:30** |

---

## 6. Cronograma cada 15 minutos (hora real)

> En cada marca de 15 min Luciana hace un **check de 1 min** (qué hice / qué haré / impedimentos) → Informe de Dailys.

| Hora | Jean | Laura | Elias | Luciana | Axl |
|---|---|---|---|---|---|
| **18:30–18:45** | Lectura del kata | Lectura | Lectura | Dirige lectura; confirma mapeo de la sección 2; carátula, acta y visión | Lectura; levanta Docker + **Redpanda + TimescaleDB**; crea `ms-modulo5/6` desde template |
| **18:45–19:00** | Setup `ms-rutas`: Nodo/Arista + seed de red | Setup `ms-pagos`: tarifas + medios de pago | Setup `ms-transporte`: Vehiculo/PosicionGPS | **HU + RF + RNF** por MVP | **Contratos (congelados 18:50)**; `modules.ts` (6 módulos) + gateway m5/m6; merge 18:55 |
| **19:00–19:15** | `POST /rutas/planificar` (Dijkstra, tiempo/costo/CO₂) | `POST /viajes/cobrar` (descuento multimodal) + recargas | Ingesta GPS + llegadas + regla retraso > 5 | UI Planificador con mocks | Paleta/tema; UI Transporte con mocks; **verifica Kafka (Plan B si falla)** |
| **19:15–19:30** | **PR 19:25** | Evento `tarifa.cambiada` → **PR 19:25** | Evento `bus.retraso` → **PR 19:25** | Planificador conectado; UI Pagos | Merges MVP1; Transporte conectado → **HITO 60 % (19:30)** |
| **19:30–19:45** | `ms-congestion`: predicción a 30 min | `ms-movilidad`: unidades, reservas | Semáforos: prioridad + validación 256 B | Pagos conectado → PR; arranca Panel de analítica | UI Semáforos + UI Movilidad (mocks) |
| **19:45–20:00** | Re-enrutamiento (< 10 s) + `bus.reenrutado` | Desbloqueo + daños → **PR 19:55** | **PR semáforos 19:55** | Panel de analítica con `/stats` de los servicios | Conecta Semáforos y Movilidad → **HITO 70 % (20:00)** |
| **20:00–20:15** | Notificaciones conductor/ciudadano → **PR 20:10** | Apoyo: seed realista de todos los servicios | `ms-auditoria`: consumidor + hash encadenado | Panel → PR; UI Auditoría con mocks | UI Congestión/Notificaciones → **HITO 80 % (20:10)** |
| **20:15–20:30** | Fixes integración | Fixes + pruebas Swagger | **PR auditoría 20:25**; informe técnico | Auditoría conectada → **HITO 100 % (20:25)**; capturas | Merge final, smoke, ensayo demo; **CODE FREEZE 20:30** |
| **20:30–20:45** | Insumos a Elias | Insumos a Elias | Secuencia re-enrutamiento + data lake + ejecución | Dailys, conclusiones, bibliografía, **PDF entregado 20:45** | Demo; C4, ADRs, despliegue; `git tag v1.0` |

### Vista en paralelo
```
         18:30    18:45      19:00        19:15      19:30        19:45        20:00       20:15     20:30  20:45
Jean     lectura │rutas set │planificar  │PR rutas  │congestión  │reenrutar    │notif PR    │fixes    │insumos
Laura    lectura │pagos set │cobro multi │PR pagos  │movilidad   │movilidad PR │seed/apoyo  │fixes    │insumos
Elias    lectura │transp set│GPS+retraso │PR transp │semáforos   │PR semáforos │auditoría   │PR audit │informe
Luciana  kata→plan│HU/RF/RNF│rutas mocks │rutas API │pagos API   │analítica    │audit UI    │audit API│PDF
Axl      DOCKER  │CONTRATOS │paleta+Kafka│HITO 60%  │UI sem+mov  │HITO 70%     │HITO 80%    │FREEZE   │demo
```

> **Plan B general:** si a las 20:10 auditoría no está encaminada, se entrega MVP 1–3 pulido (80 %) y la auditoría se documenta en diseño. Si Kafka falla, eventos por HTTP (ADR 002).

---

## 7. Docker (dueño: Axl)

```powershell
docker compose up -d
```
- Postgres/TimescaleDB con `db_modulo1..6` en `:5433` (agregar `db_modulo5`, `db_modulo6` a `docker/init.sql`).
- Redpanda (Kafka API) en `:9092`; tópicos se autocrean.
- `DATABASE_URL=postgresql://kata:kata@localhost:5433/db_moduloX` · `KAFKA_BROKERS=localhost:9092`.
- **Nunca** `docker compose down -v` durante la hackathon.

---

## 8. Definición de Hecho por módulo
- Endpoints en Swagger + regla de negocio en el backend + evento publicado/consumido.
- Pantalla conectada a la API real, con validación, toasts y estado vacío.
- Mergeado en `main`, smoke OK, probado por Axl de punta a punta.
- Captura de Swagger (Elias) y de pantalla (Luciana) en el informe.

## 9. Riesgos y mitigación
| Riesgo | Mitigación |
|---|---|
| Kafka/Redpanda no levanta o `kafkajs` da problemas | Plan B HTTP a las 19:15; documentado en ADR |
| TimescaleDB falla | Postgres normal con índice `(vehiculoId, ts)`; ADR explica la decisión |
| Seis servicios para tres backends | Cada back tiene 2 servicios escalonados; Laura apoya desde 20:00 |
| Axl saturado | Contratos cortos (campos + endpoints + JSON); si se atrasa UI de m5, Luciana la toma tras el Panel |
| Documentación exigida extensa (C4, secuencia, ADRs, despliegue, data lake) | Repartida entre Axl y Elias; plantillas en `docs/` preparadas |
| Integración final falla | Code freeze 20:30; demo ensayada en la máquina de Axl |
