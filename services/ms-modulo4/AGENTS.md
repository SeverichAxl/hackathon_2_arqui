# AGENTS.md – ms-modulo4 · **ms-movilidad**

**Dueña Backend:** Laura · **Dueño Frontend:** Axl (`apps/web/app/modulo4`) · **MVP 2 (70%) – Inciso V**
**Puerto:** `3004` · **BD:** `db_modulo4` · Relacional (PostgreSQL).
**Gateway del front:** `/api/m4` · **Contrato oficial:** [`contracts/modulo4.md`](../../contracts/modulo4.md) · **ER de referencia:** `docs_referenciales/04_semaforos_micromovilidad.mmd`.

## Qué es este servicio (kata UrbanFlow)
**Gestión de scooters eléctricos, bicicletas compartidas y soporte extensible a carpooling**: disponibilidad por zona, reservas con expiración a los 10 minutos, desbloqueo remoto (`QR` / `APP`), devolución con anonimización del rastro del ciudadano y reportes de daños en tiempo real.

## Entidades del contrato (`contracts/modulo4.md`)
- `Unidad` (`codigo`, `tipo`: `SCOOTER | BICI | CARPOOLING`, `proveedor`, `zona`, `estado`: `DISPONIBLE | RESERVADA | EN_USO | DANADA`, `bateriaPct`, `lat`, `lng`, `activo`)
- `Reserva` (`unidadId`, `usuario`, `metodoDesbloqueo`: `QR | APP`, `estado`: `ACTIVA | EN_USO | FINALIZADA | EXPIRADA | CANCELADA`, `creadaEn`, `expiraEn`, `desbloqueadaEn`, `finalizadaEn`, `distanciaM`, `ubicacionUsuarioPurgada`)
- `ReporteDanio` (`unidadId`, `reportadoPor`, `descripcion`, `severidad`: `BAJA | MEDIA | ALTA | CRITICA`, `estado`, `ts`)

## Endpoints clave a implementar
- `GET /unidades?estado=&tipo=&zona=&activo=`, `GET /unidades/:id`, `POST /unidades`, `PATCH /unidades/:id/baja`
- **`POST /reservas`** `{ unidadId, usuario }` → valida `estado === 'DISPONIBLE'`, `activo === true` y `bateriaPct >= 20`; fija `expiraEn = now + 10 min` y pasa la unidad a `RESERVADA`.
- **`PATCH /reservas/:id/desbloquear`** `{ usuario, metodo }` → valida titularidad y vigencia (`now <= expiraEn`); si expiró, libera unidad y rechaza con `400`; si es válida, pasa reserva y unidad a `EN_USO`.
- **`PATCH /reservas/:id/finalizar`** `{ zonaFin?, lat?, lng?, distanciaM? }` → pasa unidad a `DISPONIBLE` y aplica **privacidad diferencial** anonimizando `usuario` (`ANON-...`) y marcando `ubicacionUsuarioPurgada = true`.
- **`POST /unidades/:id/danios`** y `GET /danios` → pasa la unidad inmediatamente a `DANADA`.
- `GET /stats`, `POST /eventos`, `GET /health`.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3004  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- **Solo edita archivos dentro de `services/ms-modulo4/`.** Respeta [`contracts/modulo4.md`](../../contracts/modulo4.md).
- No instales dependencias nuevas sin confirmación. Baja lógica (`activo = false`).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3004/docs`.

## Mis tareas (Laura – parte 2, 19:30–19:55)
- [ ] Modelos `Unidad`, `Reserva`, `ReporteDanio` y seed realista (scooters con batería <20% y >=20%, bicis, zonas)
- [ ] Regla de reserva (disponible + batería ≥ 20% + expiración 10 min) y desbloqueo `QR`/`APP`
- [ ] Finalización de uso con anonimización de usuario y reporte de daños (`unidad → DANADA`)
- [ ] `GET /stats` para el Panel de Analítica
