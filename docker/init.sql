-- Database per Service: una BD por microservicio (UrbanFlow - 6 microservicios)
CREATE DATABASE db_template;
CREATE DATABASE db_modulo1; -- ms-rutas (grafo en tablasNodo/Arista; Neo4j en nube)
CREATE DATABASE db_modulo2; -- ms-transporte (time-series TimescaleDB + semáforos NTCIP)
CREATE DATABASE db_modulo3; -- ms-pagos (relacional ACID + tarifas versionadas)
CREATE DATABASE db_modulo4; -- ms-movilidad (scooters, bicicletas y carpooling)
CREATE DATABASE db_modulo5; -- ms-congestion (predicción 30 min, re-enrutamiento <10s y notificaciones)
CREATE DATABASE db_modulo6; -- ms-auditoria (append-only con hash encadenado SHA-256 + checkpoints)

-- Habilitar extensión TimescaleDB en db_modulo2 (telemetría GPS time-series)
\connect db_modulo2;
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;
