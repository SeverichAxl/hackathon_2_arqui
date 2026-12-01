# Plan de Implementación GENÉRICO – 2do Hackathon Kata Arquitectónico (2 horas)

> Plan **independiente del dominio** para un kata con: **4 a 6 módulos MVP con ponderación acumulativa** (ej. 60/70/80/100% + bonus), **BD relacional**, **microservicios**, **"capa de presentación con impacto"** e **informe** según `FormatoDocumento.docx` (misma estructura que el *Informe del 1er Hackathon*).
> El esqueleto ya está listo en este repositorio. El día de la hackathon **no se crea nada desde cero**: se adapta.

**Frontend solo Luciana y Axl · Backend solo Jean, Laura y Elias.**

**Equipo:** Jean (Dev backend) · Laura (Dev backend) · Elias (Dev backend + informe técnico) · Luciana (Scrum Master + Frontend + informe de gestión) · Axl (Arquitecto + contratos + Frontend/Integrador)

---

## 1. Patrón de los katas

| Elemento del enunciado | Qué hacemos |
|---|---|
| Módulos con **ponderación acumulativa** | Se entrega en orden 1 → 2 → 3 → 4 (→ 5 → 6). Nunca se integra el siguiente si el anterior no funciona. |
| Módulo 1 = **entidad central** (alta / modificación / baja) | `ms-modulo1` es el servicio maestro; los demás le consultan por HTTP. |
| Módulos 2–3 con **regla de negocio** | La regla va en el **backend** y se **muestra en la UI** (badge, alerta, botón deshabilitado). |
| Último módulo **genera y almacena** algo | `POST /generar` + histórico + vista imprimible. |
| "No pueden ser básicos / impacto" | Dashboard con KPIs y gráfico, tablas con búsqueda, diálogos, toasts (ya incluidos en el esqueleto). |
| BD relacional + microservicios | PostgreSQL, **una BD por servicio**, API Gateway (rewrites de Next.js), REST entre servicios. |
| "Documentado según desafíos anteriores" | Informe con la plantilla: Luciana (gestión), Axl (arquitectura), Elias (ejecución técnica). |

---

## 2. Stack tecnológico (ya instalado en el repo)

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15 + React + TypeScript + Tailwind + shadcn/ui, `recharts`, `sonner`, `react-hook-form` + `zod` |
| API Gateway | `rewrites` de Next.js: `/api/m1..m6/*` → `:3001..3006` |
| Backend | NestJS, una app por módulo, Swagger en `/docs`, `/health` |
| ORM | Prisma (`npm run db:setup` = crear tablas + seed) |
| BD | PostgreSQL 16 en Docker (puerto **5433** del host), `db_modulo1..6` |
| Pruebas rápidas | `npm run smoke` (raíz) tras cada merge |
| Repo | Monorepo GitHub, una carpeta por servicio |

**Puertos:** web `3000` · ms-modulo1..6 `3001–3006` · Postgres `5433`.

---

## 3. Roles

| Persona | Rol | Código | Informe |
|---|---|---|---|
| **Jean** | Dev Backend | `ms-modulo1` (crítico) → `ms-modulo4` | Pasa a Elias endpoints/reglas de m1 y m4 |
| **Laura** | Dev Backend | `ms-modulo2` → apoyo back de `ms-modulo4` (cálculos, reglas, seed, pruebas) | Pasa a Elias endpoints/reglas de m2 |
| **Elias** | Dev Backend + informe técnico | `ms-modulo3` (→ `ms-modulo5` si existe) | **Fase de Ejecución técnica** (ver 3.1) |
| **Luciana** | Scrum Master + Frontend + informe de gestión | Pantallas m1, m2 y Dashboard | **Todo el informe salvo arquitectura y ejecución técnica** + PDF final |
| **Axl** | Arquitecto + Frontend / Integrador | **Contratos de todos los módulos**, setup e identidad visual del front, pantallas m3 y m4, merges, demo | **Arquitectura** |

### 3.0 Reparto del frontend (solo Luciana y Axl)
| Área | Archivos | Dueño | Cuándo |
|---|---|---|---|
| Setup inicial del front (`npm install`, compila, rutas base) | `apps/web` | **Axl** | antes / 0:15–0:30 |
| Nombre del sistema, títulos, iconos de módulos | `lib/modules.ts` | **Axl** | 0:15–0:30 |
| **Paleta de colores y tema** (variables, tipografía, modo oscuro) | `app/globals.css` | **Axl** | 0:30–0:45 |
| Identidad visual: logo, favicon, nombre en header | `app/favicon.ico`, `components/layout/*` | **Axl** | 0:30–0:45 |
| Layout, sidebar, header, API Gateway | `app/layout.tsx`, `components/layout/*`, `next.config.ts` | **Axl** | ya listo / ajustes |
| **Pantalla de inicio = Dashboard** (KPIs + gráfico) | `app/page.tsx` | **Luciana** | 1:15–1:30 |
| **Login / selección de rol** (si el kata lo pide, ligado a m1) | `app/login/` | **Luciana** | tras m1 |
| Pantallas m1 y m2 | `app/modulo1/`, `app/modulo2/` | **Luciana** | 0:30–1:10 |
| Pantallas m3 y m4 (y m5/m6 si existen) | `app/modulo3/`, `app/modulo4/`… | **Axl** | 0:30–1:30 |

> La paleta se define **una sola vez** en `globals.css` antes de las 0:45: nadie pone colores sueltos en las pantallas.

> Si el kata trae 5 módulos, `ms-modulo5` lo toma Elias; si trae 6, `ms-modulo6` lo toma quien termine primero (Jean o Laura). Si trae 3, Jean y Laura comparten el último.

### 3.1 Reparto del informe (basado en la estructura del Informe del 1er Hackathon)

Google Docs, cada uno en sus secciones → sin choques.

#### Luciana – planificación, gestión y cierre
| Sección | Contenido | Hackathon 1 (referencia) |
|---|---|---|
| **Adaptación del kata al plan de implementación** | Tabla módulo del kata → servicio → entidad → regla → dueño back/front; ponderación | Tabla de mapeo de módulos |
| **1.1 Acta de constitución** | Título, fecha, patrocinador, gerente, descripción, objetivo general, **requisitos de alto nivel**, conformación del equipo, riesgos iniciales | Igual |
| **1.2 Visión del proyecto** | Descripción, necesidad del negocio, identificación y formulación del problema, objetivos general y específicos, **alcances y límites** | Igual |
| **Requerimientos funcionales por módulo** | RF-XX agrupados por módulo (qué debe hacer cada servicio) | Dentro de alcances / backlog |
| **Requerimientos no funcionales** | Rendimiento, seguridad (cifrado, bloqueo), disponibilidad, usabilidad, mantenibilidad, BD por servicio | Dentro de alcances |
| **1.3 Product Backlog** | **Historias de usuario** (Como… quiero… para…) con criterios de aceptación, story points y **priorización** (épicas por módulo) | HU-01 a HU-25 |
| **2.1 Planificación** | Selección de elementos del backlog, objetivo del sprint, estimación de capacidad | Igual |
| **2.2 Plan de sprints** | Tareas y subtareas por sprint, tablero de seguimiento (captura del Kanban) | Igual |
| **2.3 Cronograma de lanzamiento** y **2.4 Normas del equipo** | Hitos por minuto (sección 6 de este plan), normas de Git y trabajo | Igual |
| **3.1 Sprint Planning** | Por sprint: objetivo, HU seleccionadas, SP, entregables clave, responsables | Sprint 1 (75%) y Sprint 2 (100% + bonus) |
| **3.2 Informe de Dailys** | Bloques de control: qué hizo, qué hará, impedimentos/soluciones por integrante (lo recoge en cada check de 15 min) | Bloques 1–3 por sprint |
| **4. Cierre – Conclusiones** | Conclusiones del equipo | Igual |
| **5. Bibliografía** | Link de GitHub, documentación de NestJS/Prisma/Next.js | Igual |
| **6. Anexos – capturas de pantallas** | Capturas del front funcionando (login, dashboard, cada módulo, comprobantes) | 6.1 Capturas de funcionamiento |
| **Revisión final y PDF** | Unificar formato, índice, exportar y entregar | — |

#### Axl – arquitectura y contratos
| Sección | Contenido |
|---|---|
| Contratos `contracts/moduloX.md` | Entidad, campos, endpoints, JSON de ejemplo (todos los módulos) |
| Arquitectura | Estilo microservicios, Database per Service, API Gateway, comunicación REST, stack |
| Diagramas | C4 contexto y contenedor, secuencia (de `docs/diagramas/*.md`, Mermaid) |
| Decisiones (ADR) | Decisiones clave con `docs/adr-template.md` |

#### Elias – ejecución técnica (nada de planificación)
Por **cada microservicio** (m1 … m4/5/6), una subsección dentro de la **Fase de Ejecución**, tras los dailys (como en el Hackathon 1):

| Contenido por microservicio | Hackathon 1 (referencia) |
|---|---|
| Descripción técnica: responsabilidad, puerto, BD propia, modelo Prisma (tablas y campos) | Esquemas `db_moduloX` |
| **Tabla de endpoints** (Método · Ruta · Descripción) | Ej. `GET /proveedores`, `POST /transferencias`, `PATCH /prestamos/:id/aprobar` |
| **Reglas de negocio implementadas** y sus validaciones / mensajes de error | Límite Bs 50.000, bloqueo por 3 intentos, cifrado scrypt |
| Comunicación entre servicios (qué consulta a quién por HTTP, manejo de caídas/timeout) | Compensación/reverso con 503, timeout de 5 s |
| Formatos generados (códigos, comprobantes) | `PAG-AAAAMMDD-0001`, código ACH |
| **Evidencias de Swagger** (`http://localhost:300X/docs`): capturas de endpoints probados | "Evidencias de Swagger" por servicio |
| **Pruebas**: casos verificados (éxito, error, regla violada) y resultado de `npm run smoke` | Suite de pruebas de pagos/transferencias |

> Jean y Laura le pasan a Elias (por chat) endpoints y reglas de sus servicios **al hacer cada PR**, no al final.

---

## 4. Estructura del repositorio

```
2do_Hackathon/
├── apps/web/
│   ├── lib/modules.ts          ← ÚNICO lugar para renombrar el dominio (Axl)
│   ├── app/page.tsx            ← Dashboard (Luciana)
│   ├── app/modulo1, modulo2    ← Luciana
│   ├── app/globals.css         ← paleta y tema (Axl)
│   ├── app/modulo3, modulo4    ← Axl
│   └── components/shared/*     ← RegistrosCrud, FormDialog, KpiCard, PrintableDocument…
├── services/
│   ├── ms-template/            ← referencia, no tocar
│   ├── ms-modulo1/             ← Jean
│   ├── ms-modulo2/             ← Laura
│   ├── ms-modulo3/             ← Elias
│   ├── ms-modulo4/             ← Jean (Laura apoya)
│   └── ms-modulo5, 6/          ← preparados de reserva (Axl), se usan solo si el kata los trae
├── contracts/moduloX.md        ← contratos de API (Axl; se congelan al minuto 20)
├── docs/diagramas, docs/adr    ← Axl
├── docker-compose.yml, docker/ ← Axl
└── README.md                   ← cómo levantar todo
```

---

## 5. Git sin conflictos

1. `main` protegida, requiere PR. **Solo Axl mergea.**
2. Ramas por persona y carpeta: `feat/ms-modulo1`, `feat/web-modulo1`, …
3. PRs **pequeños** cada 15–30 min. Se mergea si `npm run build` (front) / arranque del servicio + `npm run smoke` pasan: sin revisión manual larga.
4. Antes del PR: `git pull --rebase origin main`.
5. **Nadie instala dependencias nuevas** sin avisar (`package-lock.json` estable).
6. Archivos compartidos (`lib/modules.ts`, layout, `next.config.ts`, Docker, contratos) → solo Axl.
7. En `ms-modulo4` Jean es dueño del `schema.prisma` y del controller; Laura solo agrega archivos nuevos.
8. El informe vive en **Google Docs**; Luciana, Axl y Elias escriben en secciones distintas.

### Orden de merge
| # | Rama | Minuto | Motivo |
|---|---|---|---|
| 1 | Contratos + renombrado de dominio (Axl) | 0:25 | Base común |
| 2 | `feat/ms-modulo1` (CRUD genérico adaptado) | 0:40 | Los demás dependen de él |
| 3 | `feat/web-modulo1` | 0:55 | **Hito 1** (1:00) |
| 4 | Módulo 2 (back + front) | 1:05 – 1:10 | Hito 2 |
| 5 | Módulo 3 (back + front) | 1:10 – 1:15 | Hito 3 |
| 6 | Módulo 4 (back 1:25 + front 1:30) | 1:30 | 100% |
| 7 | Dashboard + pulido | 1:40 | Impacto |
| — | **CODE FREEZE** | **1:45** | Solo fixes críticos |

---

## 6. Cronograma cada 15 minutos

> En cada marca de 15 min Luciana hace un **check de 1 minuto** (qué hice / qué haré / impedimentos) → alimenta el **Informe de Dailys**.

| Tiempo | Jean (m1 → m4) | Laura (m2 → m4) | Elias (m3 + inf. técnico) | Luciana (SM, front m1/m2/Dash, inf. gestión) | Axl (arquitecto, contratos, m3 UI, integrador) |
|---|---|---|---|---|---|
| **0:00–0:15** | Lectura del kata | Lectura | Lectura | Dirige la lectura; **adaptación del kata** (tabla de mapeo); Acta y Visión | Lectura; `docker compose up -d`; define nº de servicios y entidades |
| **0:15–0:30** | Rama, `.env`, `db:setup`; adapta modelo de m1 al contrato | Rama y setup m2 | Rama y setup m3 | **HU + RF por módulo + RNF**; rama front, `npm run dev` | **Contratos de todos los módulos (congelados 0:20)**; renombra `modules.ts`; merge 0:25 |
| **0:30–0:45** | m1 CRUD → **PR 0:40** | Modelo + endpoints base m2 | Modelo + endpoints base m3 | UI m1 con mocks del contrato; tipos en `api.ts` | Paleta/tema e identidad visual; merge m1; UI m3 con mocks |
| **0:45–1:00** | Validaciones, baja lógica, `/stats`; empieza schema m4 | Regla de negocio m2 (consulta m1 por HTTP) | Lógica m3 (consulta m1) | m1 conectado → **PR 0:55** | Prueba m1 punta a punta → **Hito 1 (1:00)** |
| **1:00–1:15** | Back m4 (generar y almacenar) | **PR m2 1:05**; lógica de apoyo de m4 (archivos nuevos) | **PR m3 1:10** | m2 conectado, regla visible → **PR 1:10**; Backlog priorizado + Sprint Planning | Merges m2 y m3; conecta UI m3 → **Hitos 2 y 3**; UI m4 con mocks |
| **1:15–1:30** | **PR back m4 1:25** + histórico | Pruebas de m4 vía Swagger + seed de m4 | Informe técnico m1–m3 (endpoints, reglas, Swagger) | Dashboard con KPIs de `/stats` | UI m4 conectada → **PR 1:30**; merge m4, `smoke`. **Plan B a 1:25** |
| **1:30–1:45** | Fixes + seed realista | Fixes + seed | Informe técnico m4 + pruebas | Pulido visual; capturas de pantallas (Anexos); Planificación/sprints | Integración final; diagramas C4; ensayo de demo 1:40; **CODE FREEZE 1:45** |
| **1:45–2:00** | Insumos a Elias | Insumos a Elias | Cierra Ejecución técnica | Dailys, conclusiones, bibliografía, revisión y **PDF entregado** | Demo final; cierra arquitectura; `git tag v1.0` |

### Vista en paralelo
```
         0:00     0:15      0:30        0:45         1:00          1:15          1:30       1:45   2:00
Jean     lectura │setup m1 │m1 PR      │m1 reglas   │m4 back       │m4 PR        │fixes     │insumos
Laura    lectura │setup m2 │m2 base    │m2 regla    │m2 PR + m4 back│m4 pruebas   │fixes     │insumos
Elias    lectura │setup m3 │m3 base    │m3 lógica   │m3 PR         │inf. técnico │inf.+test │ejecución
Luciana  kata→plan│HU/RF/RNF│m1 mocks  │m1 API PR   │m2 API PR     │Dashboard    │capturas  │PDF
Axl      lectura │CONTRATOS│paleta+m3  │HITO 1      │merges+m3 UI  │m4 UI + merge│FREEZE    │demo
```

> **Plan B:** si a 1:25 el módulo 4 no se termina en 10 min, se congela y se pulen m1–m3. Mejor 3 módulos impecables que 4 rotos.

---

## 7. Docker

**Dueño: Axl.** Docker levanta **solo la base de datos**; los servicios y el front corren localmente con hot reload.

```powershell
docker compose up -d
```
- Un solo Postgres 16 (alpine) con `db_modulo1..6` (Database per Service), en el puerto **5433** del host.
- Cada servicio: `DATABASE_URL=postgresql://kata:kata@localhost:5433/db_moduloX` (en `.env`, copiado de `.env.example`).
- Abrir Docker Desktop **antes** de empezar (tarda ~1 min en Windows).
- Demo opcional todo containerizado: `docker compose --profile full up --build`.
- **Nunca** `docker compose down -v` durante la hackathon (borra los datos).

---

## 8. Qué preparar ANTES

### Todos
- [ ] Docker Desktop, Node 20+, Git. Clonar, `docker compose up -d`, levantar su servicio / el front.
- [ ] Un PR de prueba mergeado por Axl.
- [ ] **Ensayo de 45 min** con el kata anterior y cronómetro.

### Axl
- [ ] Proteger `main`; practicar renombrado en `lib/modules.ts`.
- [ ] Preparar `ms-modulo5` y `ms-modulo6` (copia de `ms-template`, puertos 3005/3006, BD en `init.sql`, rewrite).
- [ ] Setup del front verificado y propuesta de paleta lista para aplicar en `globals.css`.
- [ ] Script `scripts/dev-all.ps1` que levante todos los servicios y la web.
- [ ] Plantilla de contrato y sección de arquitectura genérica + diagramas Mermaid prellenados.

### Jean, Laura, Elias
- [ ] Practicar: renombrar `Registro` (o mantener campos genéricos y cambiar solo etiquetas), `npm run db:setup`, probar en Swagger.
- [ ] Revisar `src/integracion/modulo1.client.ts`.

### Luciana
- [ ] Practicar `RegistrosCrud`, `RegistroFormDialog` y `api.get/post/patch`.
- [ ] Informe en Google Docs prellenado con lo independiente del dominio: integrantes y roles, normas del equipo, riesgos genéricos, estructura de sprints, definición de hecho, link GitHub.
- [ ] Plantillas: HU (Como/Quiero/Para/Criterios/SP), RF-XX por módulo, RNF, tabla de dailys.

### Elias
- [ ] Plantilla por microservicio: descripción, tabla de endpoints, reglas, comunicación, evidencias Swagger, pruebas.

---

## 9. Definición de Hecho por módulo
- Endpoints en Swagger y regla de negocio en el backend.
- Pantalla conectada a la API real, con validación, toasts y estado vacío.
- Mergeado en `main`, `npm run smoke` OK, probado por Axl de punta a punta.
- Captura de Swagger (Elias) y de pantalla (Luciana) en el informe.

## 10. Riesgos y mitigación
| Riesgo | Mitigación |
|---|---|
| Kata con 5 o 6 módulos | `ms-modulo5/6` preparados; regla de la sección 3 |
| Docker no levanta | Abrir Docker Desktop antes; fallback: BD de Axl por IP |
| Un servicio se atrasa | El front sigue con datos simulados del contrato |
| Axl saturado (contratos + front + merges) | Setup visual preparado antes; merges con checks automáticos; si se atrasa m4 UI, Luciana lo toma tras el Dashboard |
| Conflictos en `package-lock` | Nadie instala nada nuevo |
| Conflictos en `ms-modulo4` | Jean dueño de schema/controller; Laura solo archivos nuevos |
| Integración falla al final | Code freeze 1:45; demo ensayada a 1:40 |
| Informe incompleto | Prellenado; tres autores en secciones separadas; insumos al hacer cada PR; Luciana cierra el PDF |
