# ADRs – Registros de Decisiones de Arquitectura · **UrbanFlow Technologies Ltda.**

> **Proyecto:** Plataforma Inteligente de Movilidad Urbana (+5 M habitantes, meta −30 % emisiones CO₂ en 3 años)
> **Responsables:** Axl (Arquitecto) · Elias (Documentación Técnica)

---

## ADR 001: Arquitectura de Microservicios, Database per Service y Consolidación Pragmática en 6 Servicios

- **Estado:** Aceptado
- **Contexto:**
  UrbanFlow debe soportar +3.2 millones de ciudadanos, ~4.500 conductores y > 50.000 eventos/segundo en horas pico (`07:00–09:00` y `17:00–19:00`) con disponibilidad del `99.95 %`. El modelo de referencia en nube distingue hasta 12 dominios funcionales, mientras que la entrega de los 4 MVPs acumulativos debe completarse de forma funcional e integrada por 3 desarrolladores backend y 2 desarrolladores frontend.
- **Decisión:**
  1. Adoptar **Microservicios + Database per Service**: ningún servicio accede a la base de datos de otro; toda integración ocurre vía **Event Streaming (Kafka/Redpanda)** o **REST HTTP** a través de contratos congelados (`contracts/modulo1..6.md`).
  2. Consolidar los bounded contexts en **6 microservicios desplegables independientemente** + **1 API Gateway / Portal de Analítica (`apps/web`)**:
     - `ms-modulo1` (`ms-rutas`): Grafo de red + planificación multimodal + ciclo y anonimización de viaje.
     - `ms-modulo2` (`ms-transporte`): Telemetría GPS time-series + control bidireccional de semáforos NTCIP.
     - `ms-modulo3` (`ms-pagos`): Monedero/medios NFC-APP-QR + cobro multimodal ACID + tarifas versionadas.
     - `ms-modulo4` (`ms-movilidad`): Flota compartida (scooters, bicicletas y soporte extensible a carpooling).
     - `ms-modulo5` (`ms-congestion`): Predicción a 30 min + motor de re-enrutamiento (`< 10 s`) + notificaciones.
     - `ms-modulo6` (`ms-auditoria`): Registro regulatorio inmutable append-only con hash encadenado.
- **Consecuencias:**
  - *Positivas:* Cero acoplamiento en base de datos, escalado horizontal selectivo (ej. más réplicas en `ms-transporte` durante hora pico) y entrega 100 % ejecutable de los 4 MVPs sin sobrecarga operativa.
  - *Negativas:* Exige idempotencia y consistencia eventual entre dominios.

---

## ADR 002: Event Streaming con Apache Kafka (Redpanda en Local) y Plan B HTTP Resiliente

- **Estado:** Aceptado
- **Contexto:**
  El procesamiento de telemetría GPS, alertas de retraso (`bus.retraso`), órdenes de desvío (`bus.reenrutado`) y eventos regulatorios (`tarifa.cambiada`) requiere desacoplamiento asíncrono y alto throughput (> 50.000 ev/s). En entornos locales de desarrollo rápido, un clúster Kafka tradicional con ZooKeeper/KRaft pesado puede consumir excesiva memoria o demorar el arranque.
- **Decisión:**
  Utilizar **Redpanda** en Docker (`:9092`, 100 % compatible con el protocolo Apache Kafka mediante `kafkajs`) en entorno local y **Amazon MSK** en producción nube. Adicionalmente, incorporar en `EventosModule` un **Plan B HTTP automático (`POST /eventos`)** con exactamente el mismo esquema de mensaje y `eventoOrigenId` (patrón Outbox/Idempotencia) en caso de indisponibilidad temporal del broker local.
- **Consecuencias:**
  - *Positivas:* Latencia sub-milisegundo, arranque en segundos con 512 MB de RAM y tolerancia a fallos garantizada durante las demostraciones en vivo.
  - *Negativas:* Requiere consumidores idempotentes ante entregas *at-least-once* (`eventoOrigenId` único).

---

## ADR 003: Estrategia de Persistencia Políglota por Dominio

- **Estado:** Aceptado
- **Contexto:**
  Cada microservicio presenta patrones de acceso radicalmente distintos: recorridos de caminos mínimos en rutas, escrituras masivas ordenadas por tiempo en GPS, transacciones financieras ACID en cobros y escritura inmutable en auditoría.
- **Decisión:**
  Aplicar **Persistencia Políglota**:
  - **Time-Series (`ms-transporte` / `db_modulo2`):** **TimescaleDB** sobre PostgreSQL 16 (hypertables/índices `(vehiculoId, ts DESC)`) para telemetría GPS y llegadas.
  - **Grafo (`ms-rutas` / `db_modulo1`):** Modelo explícito de **Grafo dirigido (`Nodo`, `Arista`)** ejecutando Dijkstra multimodal en memoria/tablas en el MVP local, proyectado a **Neo4j** en nube AWS para millones de aristas dinámicas.
  - **Relacional ACID (`ms-pagos`, `ms-movilidad`, `ms-congestion`):** **PostgreSQL 16** con transacciones serializables/atómicas (`prisma.$transaction`) y columnas `JSONB` para snapshots de rutas y desgloses de tramos.
  - **Append-Only Ledger (`ms-auditoria` / `db_modulo6`):** Tabla WORM sin operaciones `UPDATE`/`DELETE` con verificación criptográfica.
  - **Analítica Histórica:** **AWS S3 (Parquet particionado)** en modelo estrella (capas Raw → Curated → Gold).
- **Consecuencias:**
  - *Positivas:* Cumple el requisito de persistencia políglota manteniendo simplicidad operativa en Docker local (`timescale/timescaledb:latest-pg16`).
  - *Negativas:* El grafo sobre tablas relacionales requiere cargar los tramos activos para ejecutar Dijkstra en memoria, adecuado para redes metropolitanas de cientos/miles de estaciones.

---

## ADR 004: Trazabilidad Regulatoria Append-Only con Hash Encadenado SHA-256 y Checkpoints Trimestrales

- **Estado:** Aceptado
- **Contexto:**
  El Ente Regulador Nacional de Transporte audita trimestralmente todos los **re-enrutamientos** y **cambios de tarifa**, exigiendo evidencia inalterable de los estados previo y nuevo.
- **Decisión:**
  Implementar en `ms-modulo6` (`ms-auditoria`) un libro **100 % Append-Only** particionado lógicamente por `cadena` (`REENRUTAMIENTO` y `TARIFA`) con secuencia monótona. Cada eslabón calcula `hashActual = SHA-256(campos_canónicos + hashPrevio)` a partir de `"GENESIS"`. Los cierres regulatorios trimestrales se registran en `CheckpointAuditoria` (`2026-T4`, `hashRaiz`) **sin modificar jamás** las filas de `EventoAuditoria`. Asimismo, `Tarifa` en `ms-pagos` es versionada e inmutable (nunca se sobrescribe).
- **Consecuencias:**
  - *Positivas:* Cualquier alteración manual en la base de datos rompe inmediatamente la verificación en `GET /eventos/verificar`; no repudio criptográfico completo.
  - *Negativas:* Las escrituras dentro de una misma `cadena` se serializan por transacción para preservar el orden estricto de `secuencia`.

---

## ADR 005: Adaptador Bidireccional NTCIP con Límite Estricto de 256 Bytes y Arbitraje de Prioridad

- **Estado:** Aceptado
- **Contexto:**
  La red semafórica existente tiene 20 años de antigüedad y opera sobre protocolo **NTCIP en red 4G privada**, exigiendo integración bidireccional con tramas de **máximo 256 bytes**, priorizando buses con retraso `> 5 min` y vehículos de emergencia.
- **Decisión:**
  1. Incorporar en `ms-transporte` un validador estricto previo al despacho: `Buffer.byteLength(payloadNtcip, 'utf8') <= 256` (rechazando tramas mayores con HTTP `400`).
  2. Soportar comunicación bidireccional registrando tanto el comando saliente (`FORZAR_FASE`, `EXTENDER_VERDE`, `RESTAURAR_PLAN`) como el `ACK` / estado de fase entrante del controlador semafórico (≤ 256 B).
  3. Resolver conflictos en una misma intersección mediante nivel de prioridad numérico: **`EMERGENCIA` (prioridad 1) desplaza siempre a `BUS_RETRASADO` (prioridad 2)**.
- **Consecuencias:**
  - *Positivas:* Compatibilidad total con hardware legado de 20 años sin saturar el enlace 4G privado y seguridad vial ante ambulancias/bomberos.
  - *Negativas:* Los payloads deben usar códigos compactos en lugar de JSON verboso.

---

## ADR 006: Privacidad Diferencial y Anonimización de Ubicación al Finalizar Viaje

- **Estado:** Aceptado
- **Contexto:**
  El RNF 4 establece que los datos de ubicación de los ciudadanos solo pueden emplearse durante el viaje activo y deben anonimizarse inmediatamente al finalizar.
- **Decisión:**
  Mantener la referencia de usuario/ubicación únicamente mientras el viaje o reserva está `ACTIVO` / `EN_USO` (en producción sobre Redis con TTL automático). Al invocar la finalización (`PATCH /rutas/:id/finalizar` o `PATCH /reservas/:id/finalizar`), se purga el identificador personal (`ciudadanoRef = null` / hash irreversible), se sella `ubicacionPurgadaEn` y solo se exportan celdas **Geohash truncadas con ruido Laplace (`epsilon`, `k_min`)** hacia el Data Lake S3 (`FACT_VIAJE`).
- **Consecuencias:**
  - *Positivas:* Cumplimiento estricto de privacidad por diseño; el Data Lake jamás almacena PII ni trayectorias individuales reconstruibles.
  - *Negativas:* No es posible auditar reclamos individuales de ubicación histórica una vez cerrado el viaje.

---

## ADR 007: SLA de Re-enrutamiento `< 10 s`, Modelo Predictivo con S3 (10 años) y Extensibilidad a Carpooling

- **Estado:** Aceptado
- **Contexto:**
  La plataforma debe predecir congestión con 30 min de anticipación aprovechando los 10 años históricos en AWS S3 de la Alcaldía, ejecutar re-enrutamientos en **menos de 10 segundos** desde la detección y contemplar proveedores de movilidad compartida (scooters, bicicletas y carpooling).
- **Decisión:**
  1. Instrumentar el ciclo completo de re-enrutamiento en `ms-congestion` con marcas `tsDeteccion`, `tsEmision` y `tsAck`, consultando ruta alterna a `ms-rutas` con *timeout* de `1.5 s` y caché de contingencia local para asegurar `slaMs < 10.000 ms` incluso bajo degradación parcial; si el conductor no envía `ACK` dentro del umbral, se escala alerta al Operador del Centro de Control.
  2. Alimentar el motor predictivo con parámetros calibrados sobre el Data Lake S3 (`AWS S3 Cross-Account IAM`) y exportar `FACT_PREDICCION` para reentrenamiento continuo.
  3. Soportar `SCOOTER | BICI | CARPOOLING` en el modelo de dominio de movilidad y tarifas, priorizando scooters y bicicletas en los flujos operativos de los MVPs.
- **Consecuencias:**
  - *Positivas:* SLA medible y auditable milisegundo a milisegundo; extensibilidad limpia sin reestructurar esquemas.
  - *Negativas:* El fallback de ruta en caché prioriza velocidad de respuesta (< 10 s) sobre optimalidad global cuando el grafo tarda en responder.

---

## ADR 008: Despliegue Cloud-Native Multi-AZ en AWS para Disponibilidad 99.95 %

- **Estado:** Aceptado
- **Contexto:**
  Una caída en hora pico colapsa la movilidad metropolitana; se exige **99.95 % de disponibilidad** (< 4.38 horas de inactividad anual) e integración con el bucket S3 existente de la Alcaldía.
- **Decisión:**
  Diseñar el despliegue productivo en **AWS sobre 3 Zonas de Disponibilidad (Multi-AZ)**:
  - **Cómputo:** **Amazon EKS** con *Horizontal Pod Autoscaler (HPA)* por CPU/lag de Kafka (escalando `tracking` a 6+ réplicas en horas pico).
  - **Streaming e Ingesta:** **AWS IoT Core / EMQX** (MQTT GPS) + **Amazon MSK** (3 brokers Multi-AZ).
  - **Conectividad Legada:** **AWS Site-to-Site VPN / Direct Connect** hacia la red 4G privada de semáforos NTCIP.
  - **Datos:** **Amazon RDS PostgreSQL Multi-AZ** (instancias lógicas aisladas por servicio), **TimescaleDB** en StatefulSet Multi-AZ, **Neo4j Aura/Cluster**, **Amazon ElastiCache Redis** (ubicaciones vivas con TTL) y acceso *Cross-Account IAM Role* al **Data Lake Amazon S3** de la Alcaldía.
- **Consecuencias:**
  - *Positivas:* Tolerancia a la caída completa de una zona de disponibilidad, autoescalado en horas pico (`07–09` y `17–19`) e integración nativa sin copiar los 10 años históricos fuera de S3.
  - *Negativas:* Mayor costo de infraestructura gestionada frente a una topología de zona única.
