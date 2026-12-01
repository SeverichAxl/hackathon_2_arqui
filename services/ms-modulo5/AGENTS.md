# AGENTS.md – ms-modulo5 · **ms-congestion**

**Dueño Backend:** Jean · **Dueño Frontend:** Axl (`apps/web/app/modulo5`) · **MVP 3 (80%) – Incisos VI y VII**
**Puerto:** `3005` · **BD:** `db_modulo5` · Relacional (PostgreSQL).
**Gateway del front:** `/api/m5` · **Contrato oficial:** [`contracts/modulo5.md`](../../contracts/modulo5.md) · **ER y C4 de referencia:** `docs_referenciales/05_prediccion_reenrutamiento_notif_auditoria.mmd` y `docs/diagramas/c4-componentes-reenrutamiento.md`.

## Qué es este servicio (kata UrbanFlow)
**Predicción de congestión con 30 minutos de anticipación**, **re-enrutamiento automático de buses en `< 10 segundos`** (desde detección hasta despacho/ACK del conductor) y **notificaciones personalizadas** a conductores y ciudadanos con viaje activo, emitiendo eventos auditables hacia `ms-modulo6` (`ms-auditoria`).

## Entidades del contrato (`contracts/modulo5.md`)
- `Corredor` (`codigo`, `nombre`, `capacidadVehHora`, `flujoActualVehHora`, `velocidadMediaKmh`, `activo`)
- `Prediccion` (`corredorId`, `horizonteMin` = 30, `indiceCongestion` 0–1, `nivel`: `BAJO | MEDIO | ALTO | CRITICO`, `confianza`, `modeloFuente`, `validaPara`, `generadaEn`)
- `Reenrutamiento` (`correlacionId`, `prediccionId?`, `corredorId`, `vehiculoCodigo`, `lineaCodigo`, `conductor`, `motivo`: `CONGESTION_PREDICHA | RETRASO | EMERGENCIA`, `rutaAnterior` JSON, `rutaAlternativa` JSON, `tsDeteccion`, `tsEmision`, `tsAck`, `slaMs`, `estado`: `EMITIDA | RECONOCIDA | FALLIDA`)
- `Notificacion` (`destinoTipo`: `CONDUCTOR | CIUDADANO`, `destinatario`, `lineaCodigo`, `tipo`, `canal`: `WEBSOCKET | PUSH`, `mensaje`, `leida`, `enviadaEn`)

## Endpoints clave a implementar
- `GET/POST /corredores`
- **`POST /predicciones/calcular`** y `GET /predicciones` → calcula `indiceCongestion` a 30 min; si `>= 0.70`, dispara re-enrutamiento automático y notificaciones.
- **`POST /reenrutamientos`**, `GET /reenrutamientos` y **`PATCH /reenrutamientos/:id/ack`** → mide `slaMs < 10000` (< 10 s), consulta ruta alternativa a `ms-modulo1` (`GET /rutas/alternativa` con timeout corto y fallback local para garantizar el SLA) y publica eventos auditables (`DETECTADO` / `EMITIDO` / `RECONOCIDO`).
- `GET /notificaciones`, `PATCH /notificaciones/:id/leer`
- `POST /eventos` (consume `bus.retraso` desde `ms-modulo2`), `GET /stats`, `GET /health`.

## Eventos (Kafka / Redpanda + Plan B HTTP en `src/eventos`)
- **Consume:** `bus.retraso` (dispara re-enrutamiento con `motivo = 'RETRASO'`).
- **Publica:** `bus.reenrutado` (hacia `ms-modulo6` cadena `REENRUTAMIENTO`, `ms-modulo2` y `ms-modulo1`) y `notificacion.enviada`.

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3005  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- **Solo edita archivos dentro de `services/ms-modulo5/`.** Respeta [`contracts/modulo5.md`](../../contracts/modulo5.md).
- No instales dependencias nuevas sin confirmación. Baja lógica (`activo = false`).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3005/docs`.

## Mis tareas (Jean – parte 2, 19:30–20:10)
- [ ] Modelos `Corredor`, `Prediccion`, `Reenrutamiento`, `Notificacion` y seed realista
- [ ] `POST /predicciones/calcular` (horizonte 30 min + umbral ≥ 0.70)
- [ ] Motor de re-enrutamiento con `slaMs < 10000`, `PATCH /reenrutamientos/:id/ack`, notificaciones y emisión a `ms-auditoria`
- [ ] `GET /stats` con `slaPromedioMs` y `corredoresCriticos` para el Panel de Analítica
