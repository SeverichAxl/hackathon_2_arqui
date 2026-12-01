# AGENTS.md – Contexto general del repositorio

> Instrucciones para cualquier asistente de IA (Claude Code, Codex, Copilot, Cursor, Gemini…).
> Cada carpeta de trabajo tiene su propio `AGENTS.md` con el dueño y sus tareas: **léelo también**.

## Qué es este proyecto
Hackathon 3er Parcial (01/12/2026, 18:30–20:45): kata **UrbanFlow Technologies – Plataforma Inteligente de Movilidad Urbana**.
Arquitectura obligatoria: **microservicios + event streaming (Kafka/Redpanda) + persistencia políglota** (una BD por servicio).
4 MVPs acumulativos: **60 %** rutas + GPS + pagos · **70 %** semáforos + scooters · **80 %** congestión + notificaciones + analítica · **100 %** auditoría.
Plan completo: [PLAN_HACKATHON.md](PLAN_HACKATHON.md).

**Prioridad absoluta:** entregar en orden MVP 1 → 2 → 3 → 4. Algo simple que funciona > algo complejo a medias.

## Arquitectura (6 microservicios)
```
Navegador ─► apps/web (Next.js :3000) ── API Gateway: rewrites /api/m1..m6/* → :3001..3006
                                          + Panel de analítica (agrega /stats)
 ms-modulo1 ms-rutas       :3001  grafo (nodos/aristas)      MVP1
 ms-modulo2 ms-transporte  :3002  time-series (GPS)          MVP1 + MVP2 (semáforos)
 ms-modulo3 ms-pagos       :3003  relacional ACID            MVP1
 ms-modulo4 ms-movilidad   :3004  relacional                 MVP2
 ms-modulo5 ms-congestion  :3005  relacional                 MVP3
 ms-modulo6 ms-auditoria   :3006  append-only + hash         MVP4
            └──────── Kafka / Redpanda :9092 ────────┘     Postgres/TimescaleDB :5433 (db_modulo1..6)
Eventos: bus.retraso · semaforo.comando · bus.reenrutado · tarifa.cambiada · pago.realizado · notificacion.enviada
```
- **Database per Service:** **nunca** leer la BD de otro servicio; se consulta por HTTP o se reacciona a eventos.
- Plan B si Kafka falla: eventos por `POST /eventos` HTTP con el mismo formato.

## Stack
- **Front:** Next.js 15 (App Router) + React 19 + TypeScript + Tailwind v4 + shadcn/ui (estilo radix-nova), `sonner`, `recharts`, `react-hook-form` + `zod`.
- **Back:** NestJS 10 + Prisma 5 + class-validator + Swagger (`/docs`) + `/health` + `kafkajs` (única dependencia nueva acordada).
- **BD / eventos:** PostgreSQL 16 / TimescaleDB y Redpanda vía `docker-compose.yml` (los servicios corren local).

## Estructura y dueños
| Carpeta | Dueño | Notas |
|---|---|---|
| `apps/web/` | **Solo Luciana y Axl.** Luciana: Rutas (m1), Pagos (m3), Panel de analítica (inicio), Auditoría (m6) · Axl: setup, paleta, layout, Transporte/Semáforos (m2), Movilidad (m4), Congestión (m5) | ver `apps/web/AGENTS.md` |
| `services/ms-modulo1/` ms-rutas | Jean | MVP1 |
| `services/ms-modulo2/` ms-transporte | Elias | MVP1 + MVP2 |
| `services/ms-modulo3/` ms-pagos | Laura | MVP1 |
| `services/ms-modulo4/` ms-movilidad | Laura | MVP2 |
| `services/ms-modulo5/` ms-congestion | Jean | MVP3 |
| `services/ms-modulo6/` ms-auditoria | Elias | MVP4 |
| `services/ms-template/` | — | **referencia, no modificar** |
| `contracts/moduloX.md` | **Axl** (arquitecto) | contratos de API de todos los módulos; congelados a las 18:50 |
| `docker-compose.yml`, `docker/`, `apps/web/lib/modules.ts`, `apps/web/next.config.ts`, `apps/web/app/globals.css`, favicon, layout | **solo Axl** | archivos compartidos |

## Comandos
```powershell
docker compose up -d                       # BD (raíz del repo)
# en services/ms-moduloX
Copy-Item .env.example .env; npm install; npm run db:setup; npm run start:dev
npx prisma studio                          # ver datos
# en apps/web
npm install; npm run dev                   # http://localhost:3000
npm run build                              # verificar que compila
```

## Reglas para el asistente de IA
1. **Trabaja solo en la carpeta del dueño** que te está usando. No edites archivos de otras carpetas ni los compartidos (tabla de arriba).
2. **No instales dependencias nuevas** (`npm install <paquete>`) sin que el usuario lo confirme: el `package-lock.json` causa conflictos.
3. **Respeta el contrato** de `contracts/moduloX.md`. Si hace falta cambiarlo, dilo para que Axl (dueño de los contratos) lo acuerde con el equipo.
4. **No hagas commits, push ni merges** salvo que el usuario lo pida. Solo Axl mergea a `main`; cada uno trabaja en su rama `feat/...`.
5. Reglas de negocio **en el backend** (servicio NestJS), nunca solo en el front.
6. Baja **lógica** (`activo = false`), nunca borrado físico (ms-auditoria es append-only: ni eso).
7. Comunicación entre servicios **solo por HTTP o eventos Kafka**; nunca compartir BD ni importar código de otro servicio.
8. Antes de terminar: el servicio debe arrancar (`npm run start:dev`) y el front compilar (`npm run build`).
9. Código y textos de UI en **español**; seguir el estilo existente (shadcn, Tailwind, componentes de `components/shared`).
10. Cambios **pequeños y rápidos**: es una hackathon de 2 horas.

## Dominio del kata
| MVP | Módulo | Servicio | Entidades principales | Regla de negocio |
|---|---|---|---|---|
| 1 | Rutas multimodales | ms-modulo1 | Nodo, Arista, PlanRuta | Mejor ruta por tiempo/costo/CO₂ (Dijkstra); excluye tramos inactivos; anonimiza ubicación al finalizar viaje (privacidad diferencial) |
| 1–2 | Transporte y semáforos | ms-modulo2 | Vehiculo, PosicionGPS, Llegada, Semaforo, ComandoSemaforo | Retraso > 5 min o emergencia → prioridad (EMERGENCIA > BUS); NTCIP bidireccional ≤ 256 B |
| 1 | Pago unificado | ms-modulo3 | MedioPago, Tarifa, Viaje, Recarga | Descuento multimodal (2º -50%, 3º+ -75%) en `$transaction`; tarifas versionadas inmutables + evento auditable |
| 2 | Movilidad compartida | ms-modulo4 | Unidad, Reserva, ReporteDanio | Reserva disponible con batería ≥ 20 % (SCOOTER/BICI/CARPOOLING); expira 10 min; daño → DANADA; purga rastro al finalizar |
| 3 | Congestión y notificaciones | ms-modulo5 | Corredor, Prediccion, Reenrutamiento, Notificacion | Predicción 30 min (índice ≥ 0.7) → re-enrutar en SLA < 10 s (`tsDeteccion → tsAck`), notificar conductor/ciudadano y auditar |
| 4 | Auditoría regulatoria | ms-modulo6 | EventoAuditoria, CheckpointAuditoria | 100 % append-only (sin update/delete/baja), hash SHA-256 encadenado por cadena (`REENRUTAMIENTO`/`TARIFA`), idempotencia y sellado trimestral |
