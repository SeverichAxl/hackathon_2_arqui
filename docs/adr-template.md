# ADRs – Registros de Decisiones de Arquitectura (Architecture Decision Records)

> **Responsable:** Elias (Informe técnico / Arquitectura)
> Prellenado con las decisiones clave de la arquitectura para el informe del hackathon.

---

## ADR 01: Adopción del Patrón Arquitectónico de Microservicios con Database per Service

- **Estado:** Aceptado
- **Contexto:**
  El enunciado de la hackathon exige escalabilidad, desacoplamiento, alta disponibilidad y soporte para múltiples células de desarrollo en paralelo trabajando sobre módulos independientes con ponderaciones acumulativas (60%, 70%, 80%, 100%).
- **Decisión:**
  Se implementa una arquitectura de microservicios con NestJS, donde cada servicio gestiona su propia base de datos PostgreSQL aislada (`db_modulo1`, `db_modulo2`, `db_modulo3`, `db_modulo4`). La comunicación inter-servicio se realiza exclusivamente mediante HTTP REST síncrono o eventos, prohibiendo terminantemente lecturas directas entre bases de datos ajenas.
- **Consecuencias:**
  - *Positivas:* Desacoplamiento total entre servicios, despliegue independiente, aislamiento de fallos (si falla m2, m1 sigue operativo).
  - *Negativas:* Requiere orquestación de red y manejo explícito de consistencia eventual o resiliencia mediante timeouts y clientes HTTP.

---

## ADR 02: Persistencia Políglota Simulada Mediante Tipos JSONB en PostgreSQL

- **Estado:** Aceptado
- **Contexto:**
  Los requerimientos funcionales y no funcionales exigen persistencia políglota para eventos no estructurados (telemetría IoT, métricas de salud, GPS, payloads de auditoría). En una hackathon de 2 horas, provisionar motores de bases de datos heterogéneos (MongoDB, InfluxDB, Cassandra) introduce alta sobrecarga operativa y riesgos de configuración.
- **Decisión:**
  Se aprovecha el soporte nativo de PostgreSQL para campos binarios JSON (`JSONB`) gestionados a través de Prisma ORM mediante campos `metadata Json?` y `detalles Json?`.
- **Consecuencias:**
  - *Positivas:* Cero complejidad de infraestructura adicional, flexibilidad de esquemas no estructurados, alto rendimiento de indexación y consulta JSON en PostgreSQL.
  - *Negativas:* No sustituye a un motor de series temporales puro a escala de cientos de miles de escrituras por segundo en producción real, pero satisface completamente el requerimiento arquitectónico y funcional del MVP.

---

## ADR 03: Inmutabilidad Criptográfica para Auditoría y Trazabilidad Regulatoria (MVP 4)

- **Estado:** Aceptado
- **Contexto:**
  El requerimiento del 100% de la evaluación exige que los registros de auditoría estatal/regulatoria sean inmutables y auditables por entes de control externos.
- **Decisión:**
  El microservicio `ms-modulo4` implementa un registro de solo inserción (Append-Only) en el cual cada evento genera automáticamente un hash de integridad SHA-256 sobre el snapshot del evento. El modelo no incluye métodos ni endpoints de actualización (`UPDATE`) ni borrado (`DELETE`), garantizando el principio WORM (Write Once, Read Many).
- **Consecuencias:**
  - *Positivas:* Garantía de no repudio, trazabilidad auditable 100% conforme a las exigencias regulatorias, generación de certificados imprimibles inmediatos.
  - *Negativas:* Mayor consumo de almacenamiento histórico con el paso del tiempo.
