# AGENTS.md – apps/web (Frontend)

**Dueños:** Luciana (Rutas m1, Pagos m3, Panel de analítica, Auditoría m6) · Axl (setup, paleta, layout, Transporte/Semáforos m2, Movilidad m4, Congestión/Notificaciones m5)
**Kata:** UrbanFlow – Movilidad Urbana (ver [plan](../../PLAN_HACKATHON.md)).
**Puerto:** `3000` · Lee también el [`AGENTS.md` raíz](../../AGENTS.md).

## Stack
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind v4 · shadcn/ui (estilo radix-nova, iconos lucide) · `sonner` (toasts) · `recharts` vía `components/ui/chart` · `react-hook-form` + `zod`.

## Cómo habla con el backend
- `next.config.ts` = **API Gateway**: `/api/m1..m6/*` → `localhost:3001..3006`. Nunca llamar a `localhost:300X` directo desde el navegador.
- Usar siempre `lib/api.ts`: `api.get("m1", "/registros")`, `api.post(...)`, `api.patch(...)`. Ya muestra toast de error.
- Tipos de datos en `lib/api.ts` (ajustar al contrato de `contracts/moduloX.md`).

## Estructura y dueños
| Ruta | Dueño | Qué es |
|---|---|---|
| `lib/modules.ts` | **Axl** | ÚNICO lugar con nombre del sistema, títulos, entidades e iconos de cada módulo |
| `app/layout.tsx`, `components/layout/*`, `next.config.ts` | **Axl** | layout, sidebar, header, gateway |
| `app/globals.css` | **Axl** | paleta de colores y tema (variables, tipografía, modo oscuro). Se define una vez antes de las 19:15; nadie pone colores sueltos en pantallas |
| `app/favicon.ico`, logo y nombre en header | **Axl** | identidad visual |
| Setup inicial del front (`npm install`, compila, rutas base) | **Axl** | antes de la hackathon / 18:30–18:55 |
| `app/page.tsx` | Luciana | **Pantalla de inicio = Panel de analítica** (MVP3-VIII): flujo por corredor, puntualidad, CO₂ evitado, ocupación (agrega `/stats` de m1..m6) |
| `app/modulo1/` | Luciana | **Planificador de rutas**: origen/destino, criterio, 3 opciones con tiempo/costo/CO₂ |
| `app/modulo3/` | Luciana | **Pagos**: medios NFC/App/QR, recarga, cobrar viaje, historial, tarifas |
| `app/modulo6/` | Luciana | **Auditoría**: eventos, filtros, verificación de integridad, reporte trimestral imprimible |
| `app/modulo2/` | Axl | **Transporte en tiempo real + semáforos**: llegadas, retrasos, comandos de prioridad |
| `app/modulo4/` | Axl | **Movilidad compartida**: unidades, reservar, desbloquear, reportar daño |
| `app/modulo5/` | Axl | **Congestión y notificaciones**: predicciones, re-enrutamientos, bandeja |
| `components/shared/*` | compartido (avisar antes de cambiar) | `RegistrosCrud`, `RegistroFormDialog`, `ConfirmDialog`, `KpiCard`, `StatusBadge`, `PageHeader`, `EmptyState`, `PrintableDocument` + `renderTemplate` |
| `components/ui/*` | — | componentes shadcn: no modificar |

> El frontend lo hacen **solo Luciana y Axl**; el backend es de Jean, Laura y Elias.

## Patrones a seguir
- Pantalla nueva = copiar el patrón de `components/shared/registros-crud.tsx` (tabla + búsqueda + diálogo + baja) y ajustar columnas/campos. Si se necesita una versión distinta, **crear un componente nuevo en la carpeta del módulo** en vez de modificar el compartido.
- Formularios: `react-hook-form` + `zod` como en `registro-form-dialog.tsx`.
- Regla de negocio visible: `Alert`, `StatusBadge`, botón deshabilitado + `Tooltip` con el motivo.
- Feedback: `toast.success(...)` tras cada acción; `Skeleton` al cargar; `EmptyState` sin datos.
- Mientras el back no esté listo: datos simulados con el JSON de ejemplo del contrato, luego cambiar a `api.*`.
- Textos en español. Montos con `formatMoney`, fechas con `formatDate` (`lib/api.ts`).

## Reglas para el asistente de IA
- Edita solo los archivos del dueño que te usa (tabla de arriba). Los de Axl solo si el usuario es Axl.
- **No instales paquetes** ni agregues componentes shadcn nuevos sin confirmación.
- No hagas commit/push salvo que te lo pidan.
- Verifica con `npm run build` antes de terminar.

## Comandos
```powershell
npm install
npm run dev      # http://localhost:3000
npm run build    # verificar compilación
```

## Tareas de Luciana
- [ ] Planificador de rutas (m1) – mocks 19:00, API 19:15
- [ ] Pagos (m3) – conectado 19:45
- [ ] Panel de analítica (inicio) – PR 20:10
- [ ] Auditoría (m6) – conectada 20:25

## Tareas de Axl
- [ ] `lib/modules.ts` con los 6 módulos y nombres reales; rewrites m5/m6 en `next.config.ts`; paleta
- [ ] Transporte/Semáforos (m2) – 19:30 / 20:00
- [ ] Movilidad (m4) – 20:00
- [ ] Congestión/Notificaciones (m5) – 20:10
