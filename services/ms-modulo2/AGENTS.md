# AGENTS.md – ms-modulo2 · **ms-transporte**

**Dueño Backend:** Elias · **Dueño Frontend:** Axl (`apps/web/app/modulo2`) · **MVP 1 (60%) Inciso II + MVP 2 (70%) Inciso IV**
**Puerto:** `3002` · **BD:** `db_modulo2` · **Time-Series** (`PosicionGPS` indexada por `(vehiculoId, ts DESC)` sobre TimescaleDB) + control bidireccional de semáforos NTCIP.
**Gateway del front:** `/api/m2` · **Contrato oficial:** [`contracts/modulo2.md`](../../contracts/modulo2.md) · **ER de referencia:** `docs_referenciales/03_catalogo_rastreo.mmd` y `04_semaforos_micromovilidad.mmd`.

## Qué es este servicio (kata UrbanFlow)
1. **Rastreo GPS en tiempo real** de buses, metros y vehículos de emergencia (`AMBULANCIA`, `BOMBEROS`, `POLICIA`), registrando llegadas exactas por parada.
2. **Control de semáforos inteligentes NTCIP** sobre red 4G privada: otorga prioridad cuando `retrasoMin > 5` o se detecta un vehículo de emergencia, arbitrando conflictos (`EMERGENCIA` prioridad 1 desplaza a `BUS_RETRASADO` prioridad 2) y validando mensajes bidireccionales de **máximo 256 bytes**.

## Entidades del contrato (`contracts/modulo2.md`)
- `Vehiculo` (`codigo`, `tipo`, `lineaCodigo`, `corredor`, `conductor`, `capacidad`, `ocupacionPct`, `emergencia`, `rutaActual`, `activo`)
- `PosicionGPS` (`vehiculoId`, `lat`, `lng`, `velocidadKmh`, `ocupacionPct`, `retrasoMin`, `paradaCercana`, `ts` — índice `@@index([vehiculoId, ts(sort: Desc)])`)
- `Llegada` (`vehiculoId`, `paradaCodigo`, `horaProgramada`, `horaReal`, `retrasoMin`)
- `Semaforo` (`codigo` NTCIP, `interseccion`, `corredor`, `estado`, `faseActual`, `ultimoAck`, `activo`)
- `ComandoSemaforo` (`semaforoId`, `vehiculoId`, `motivo`, `prioridad`, `tipoMensaje`, `faseObjetivo`, `duracionSeg`, `payloadNtcip`, `bytes`, `ackPayload`, `estado`, `ts`)

## Endpoints clave a implementar
- `GET/POST /vehiculos`, `PATCH /vehiculos/:id/baja`
- **`POST /telemetria/posiciones`** → guarda posición y llegada; si `retrasoMin > 5` publica `bus.retraso` (hacia `ms-modulo5`) y si hay retraso > 5 o `emergencia = true` dispara prioridad en el semáforo cercano.
- `GET /vehiculos/:id/ultima-posicion`, **`GET /paradas/:codigo/llegadas`**
- `GET /semaforos`, **`POST /semaforos/prioridad`**, `GET /semaforos/comandos`
- `GET /stats` (incluye `indicePuntualidadPct`, `ocupacionPromedioPct`, `flujoPorCorredor` para el Panel de Analítica), `POST /eventos`, `GET /health`.

## Regla crítica NTCIP ≤ 256 bytes
- En `POST /semaforos/prioridad` (y al disparar prioridad automática), calcular `const bytes = Buffer.byteLength(payloadNtcip, 'utf8')`. Si `bytes > 256`, lanzar `BadRequestException('Mensaje NTCIP excede 256 bytes')`. Usar `LegadoClient` (`src/integracion/legado.client.ts`) para simular el `ACK` entrante bidireccional del controlador semafórico.

## Eventos (Kafka / Redpanda + Plan B HTTP en `src/eventos`)
- **Publica:** `bus.retraso` (a `ms-modulo5`) y `semaforo.comando`.
- **Consume:** `bus.reenrutado` (actualiza `Vehiculo.rutaActual`).

## Comandos
```powershell
Copy-Item .env.example .env
npm install
npm run db:setup      # prisma db push + seed
npm run start:dev     # http://localhost:3002  ·  Swagger: /docs
npx prisma studio
```

## Reglas para el asistente de IA
- **Solo edita archivos dentro de `services/ms-modulo2/`.** Respeta [`contracts/modulo2.md`](../../contracts/modulo2.md).
- No instales dependencias nuevas sin confirmación. Baja lógica (`activo = false`).
- Verificar: `npm run build` sin errores y endpoints probados en `http://localhost:3002/docs`.

## Mis tareas (Elias)
- [ ] Modelos `Vehiculo`, `PosicionGPS` (con índice time-series), `Llegada`, `Semaforo`, `ComandoSemaforo` y seed realista
- [ ] `POST /telemetria/posiciones` + llegadas por parada + emisión de `bus.retraso` (PR 19:25)
- [ ] `POST /semaforos/prioridad` con arbitraje `EMERGENCIA > BUS_RETRASADO` y validación `<= 256 bytes` + ACK NTCIP (PR 19:55)
- [ ] `GET /stats` completo para el Panel de Analítica
