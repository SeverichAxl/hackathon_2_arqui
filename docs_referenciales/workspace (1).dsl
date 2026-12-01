workspace "UrbanFlow Technologies" "Plataforma Inteligente de Movilidad Urbana - Kata Quinta Hackathon" {

    !identifiers hierarchical
    !impliedRelationships true

    model {
        ciudadano = person "Ciudadano" "Planifica rutas multimodales, paga y recibe notificaciones (3.2M usuarios)"
        conductor = person "Conductor de bus" "Recibe ordenes de re-enrutamiento (~4.500)"
        operador = person "Operador del Centro de Control" "Monitorea y puede intervenir (~200, turnos 24/7)"
        proveedor = person "Proveedor de movilidad" "Gestiona su flota de scooters, bicicletas y carpooling"
        analista = person "Analista / Autoridad municipal" "Consulta KPIs de movilidad"
        auditor = person "Auditor regulador" "Audita re-enrutamientos y cambios de tarifa (trimestral)"
        admin = person "Administrador del sistema" "Usuarios, roles, tarifas y configuracion"

        semaforos = softwareSystem "Semaforos inteligentes (NTCIP)" "Sistema existente de 20 anios, red 4G privada, integracion bidireccional, mensajes max 256 bytes" "Externo"
        flota = softwareSystem "Flota GPS buses y metro" "Emite posiciones GPS en tiempo real" "Externo"
        emergencias = softwareSystem "Despacho de emergencias" "Informa posicion y alertas de vehiculos de emergencia (ambulancias, bomberos, policia)" "Externo"
        validadores = softwareSystem "Validadores NFC/QR" "Lectores en buses, estaciones de metro y torniquetes" "Externo"
        bancos = softwareSystem "Entidades financieras" "Procesan cobros y liquidaciones del pago unificado" "Externo"
        datalake = softwareSystem "Data Lake AWS S3" "Historico de 10 anios de movilidad (cuenta de la alcaldia)" "Externo"
        plataformasExt = softwareSystem "Plataformas de movilidad compartida" "APIs de scooters, bicicletas y carpooling" "Externo"
        pushProvider = softwareSystem "FCM / APNs" "Entrega de notificaciones push (canal de respaldo)" "Externo"

        urbanflow = softwareSystem "UrbanFlow Plataforma" "Planificacion multimodal, pago unificado, control de semaforos, prediccion y auditoria" {

            appCiudadano = container "App Movil Ciudadano" "Rutas, pago NFC/QR, notificaciones" "React Native" "Frontend"
            appConductor = container "App Conductor" "Recibe y confirma (ack) ordenes de re-ruta por WebSocket" "React Native" "Frontend"
            consolaCC = container "Consola Centro de Control" "Monitoreo en vivo e intervencion manual" "React SPA" "Frontend"
            portalWeb = container "Portal Web" "Panel de analitica, auditoria, administracion y portal de proveedores" "React SPA" "Frontend"

            apiGw = container "API Gateway" "Enrutamiento, autenticacion JWT, rate limiting, proxy WebSocket" "Spring Cloud Gateway"

            identity = container "Identity Service" "Usuarios, roles y permisos (RBAC)" "Spring Boot"
            identityDb = container "identity-db" "Usuarios, roles, perfiles" "PostgreSQL" "Database"

            route = container "Route Service" "Planificacion multimodal con tiempo, costo y CO2; cache de pesos dinamicos y tarifas" "Spring Boot"
            routeGraphDb = container "route-graph-db" "Grafo de paradas y tramos" "Neo4j" "Database"
            routeCatalogDb = container "route-catalog-db" "Lineas, patrones, franjas de servicio, paradas" "PostgreSQL" "Database"

            tracking = container "Tracking Service" "Ingesta de GPS, ETA exacta por parada, retraso y flota (incluye vehiculos de emergencia)" "Spring Boot"
            trackingDb = container "tracking-db" "Telemetria de posiciones y catalogo de flota" "TimescaleDB" "Database"

            trip = container "Trip Service" "Ciclo de vida del viaje, ubicacion viva con TTL y anonimizacion (privacidad diferencial) al finalizar" "Spring Boot"
            tripDb = container "trip-db" "Viajes, tramos, ubicacion viva (TTL) y viajes anonimizados" "PostgreSQL + Redis" "Database"

            payment = container "Payment Service" "Pago unificado NFC/APP/QR, cargo por tramo, tarifas versionadas, liquidaciones. Usa outbox para eventos auditables" "Spring Boot"
            paymentDb = container "payment-db" "Monederos, transacciones, validaciones, tarifas y reglas versionadas, outbox" "PostgreSQL" "Database"

            signal = container "Signal Service" "Decide prioridad de semaforos (bus con retraso > 5 min, emergencias) y la envia via adaptador NTCIP bidireccional (max 256 bytes)" "Spring Boot"
            signalDb = container "signal-db" "Intersecciones, solicitudes, comandos y eventos NTCIP" "PostgreSQL" "Database"

            micromob = container "Micromobility Service" "Disponibilidad, reservas, desbloqueo remoto, usos y danios" "Spring Boot"
            micromobDb = container "micromob-db" "Vehiculos compartidos, reservas, usos, danios" "PostgreSQL + Redis" "Database"

            prediction = container "Congestion Prediction Service" "Prediccion a 30 min con modelo entrenado sobre el data lake" "Python FastAPI"
            predictionDb = container "prediction-db" "Modelos y predicciones" "PostgreSQL" "Database"

            reroute = container "Reroute Service" "Re-enrutamiento automatico de buses en menos de 10 s (deteccion a ack)" "Spring Boot" {
                detector = component "Detector de Anomalias" "Consume predicciones y retrasos" "Kafka Consumer"
                planner = component "Planificador de Ruta Alterna" "Calcula ruta alterna consultando el grafo" "Servicio de dominio"
                dispatcher = component "Despachador de Ordenes" "Emite la orden al conductor" "Kafka Producer"
                ackHandler = component "Manejador de Acks" "Consume acks, marca RECONOCIDA o FALLIDA por timeout" "Kafka Consumer"
                repo = component "Repositorio de Ordenes" "Persiste ordenes y tiempos (ts_deteccion, ts_emision, ts_ack)" "Spring Data JPA"
                outbox = component "Publicador de Auditoria" "Publica eventos auditables de forma atomica con la orden" "Transactional Outbox"
            }
            rerouteDb = container "reroute-db" "Ordenes de re-enrutamiento y outbox" "PostgreSQL" "Database"

            notification = container "Notification Service" "Entrega de ordenes (WebSocket, push de respaldo) y notificaciones personalizadas durante el viaje activo" "Spring Boot"
            notificationDb = container "notification-db" "Dispositivos, suscripciones a viaje, plantillas, notificaciones" "MongoDB / DocumentDB" "Database"

            analytics = container "Analytics Service" "KPIs en tiempo real: flujo, puntualidad, emisiones evitadas, ocupacion" "Spring Boot"
            analyticsDb = container "analytics-db" "Agregados de KPIs" "ClickHouse" "Database"

            lakeSink = container "Lake Ingestion" "Vuelca eventos anonimizados al data lake (raw) y ejecuta jobs a curated/gold" "Kafka Connect S3 Sink + Spark/Glue"

            audit = container "Audit Service" "Trazabilidad append-only de re-enrutamientos y cambios de tarifa, hash encadenado por cadena, checkpoints trimestrales" "Spring Boot"
            auditDb = container "audit-db" "Eventos de auditoria con hash encadenado y checkpoints" "PostgreSQL" "Database"

            kafka = container "Event Streaming" "Bus de eventos (posiciones, viajes, pagos, predicciones, ordenes, acks, auditoria)" "Apache Kafka" "Broker"
        }

        # Las relaciones de contexto (nivel 1) se derivan de las de contenedores

        # Frontends
        ciudadano -> urbanflow.appCiudadano "Usa"
        conductor -> urbanflow.appConductor "Usa"
        operador -> urbanflow.consolaCC "Usa"
        analista -> urbanflow.portalWeb "Usa"
        auditor -> urbanflow.portalWeb "Usa"
        admin -> urbanflow.portalWeb "Usa"
        proveedor -> urbanflow.portalWeb "Usa"
        urbanflow.appCiudadano -> urbanflow.apiGw "HTTPS/REST + WebSocket"
        urbanflow.appConductor -> urbanflow.apiGw "HTTPS/REST + WebSocket (canal de ordenes y acks)"
        urbanflow.consolaCC -> urbanflow.apiGw "HTTPS/REST + WebSocket"
        urbanflow.portalWeb -> urbanflow.apiGw "HTTPS/REST"

        # Gateway
        urbanflow.apiGw -> urbanflow.identity "Autentica y autoriza" "REST"
        urbanflow.apiGw -> urbanflow.route "Planifica rutas" "REST"
        urbanflow.apiGw -> urbanflow.tracking "ETA en vivo" "REST/WebSocket"
        urbanflow.apiGw -> urbanflow.trip "Inicia/finaliza y consulta viajes" "REST"
        urbanflow.apiGw -> urbanflow.payment "Pagos y tarifas" "REST"
        urbanflow.apiGw -> urbanflow.micromob "Reservas y desbloqueo" "REST"
        urbanflow.apiGw -> urbanflow.signal "Estado de semaforos y override manual (consola CC)" "REST"
        urbanflow.apiGw -> urbanflow.prediction "Consulta predicciones (consola CC)" "REST"
        urbanflow.apiGw -> urbanflow.reroute "Consulta ordenes e intervencion manual (consola CC)" "REST"
        urbanflow.apiGw -> urbanflow.notification "Canal WebSocket, acks y registro de dispositivos" "WebSocket/REST"
        urbanflow.apiGw -> urbanflow.analytics "KPIs" "REST"
        urbanflow.apiGw -> urbanflow.audit "Consulta auditoria" "REST"

        # Servicios -> BD propia
        urbanflow.identity -> urbanflow.identityDb "Lee/escribe"
        urbanflow.route -> urbanflow.routeGraphDb "Consulta grafo"
        urbanflow.route -> urbanflow.routeCatalogDb "Lee/escribe catalogo"
        urbanflow.tracking -> urbanflow.trackingDb "Escribe telemetria y flota"
        urbanflow.trip -> urbanflow.tripDb "Lee/escribe"
        urbanflow.payment -> urbanflow.paymentDb "Lee/escribe"
        urbanflow.signal -> urbanflow.signalDb "Lee/escribe"
        urbanflow.micromob -> urbanflow.micromobDb "Lee/escribe"
        urbanflow.prediction -> urbanflow.predictionDb "Lee/escribe"
        urbanflow.reroute -> urbanflow.rerouteDb "Lee/escribe"
        urbanflow.notification -> urbanflow.notificationDb "Lee/escribe"
        urbanflow.analytics -> urbanflow.analyticsDb "Lee/escribe"
        urbanflow.audit -> urbanflow.auditDb "Solo inserta"

        # Event streaming (productores)
        urbanflow.tracking -> urbanflow.kafka "Publica posiciones, retrasos y alertas de interrupcion"
        urbanflow.trip -> urbanflow.kafka "Publica ViajeIniciado/Finalizado, TramoCompletado y viajes anonimizados"
        urbanflow.payment -> urbanflow.kafka "Publica validaciones, cargos y cambios de tarifa (outbox)"
        urbanflow.micromob -> urbanflow.kafka "Publica estado de flota y usos finalizados"
        urbanflow.prediction -> urbanflow.kafka "Publica predicciones de congestion"
        urbanflow.reroute -> urbanflow.kafka "Publica orden de re-enrutamiento y eventos auditables (outbox)"
        urbanflow.notification -> urbanflow.kafka "Publica ack de orden y estado de entrega"

        # Event streaming (consumidores)
        urbanflow.kafka -> urbanflow.route "Consume tarifas, congestion predicha y disponibilidad (pesos dinamicos)"
        urbanflow.kafka -> urbanflow.prediction "Consume posiciones"
        urbanflow.kafka -> urbanflow.reroute "Consume predicciones, retrasos y acks de orden"
        urbanflow.kafka -> urbanflow.signal "Consume posiciones, retrasos y vehiculos de emergencia"
        urbanflow.kafka -> urbanflow.trip "Consume validaciones y usos de micromovilidad"
        urbanflow.kafka -> urbanflow.payment "Consume tramos completados, viajes finalizados y usos de micromovilidad"
        urbanflow.kafka -> urbanflow.notification "Consume ordenes, alertas y ciclo de vida del viaje"
        urbanflow.kafka -> urbanflow.analytics "Consume eventos para KPIs"
        urbanflow.kafka -> urbanflow.lakeSink "Consume eventos anonimizados"
        urbanflow.kafka -> urbanflow.audit "Consume eventos auditables"

        # Integraciones externas
        flota -> urbanflow.tracking "Envia posiciones GPS" "MQTT/HTTPS"
        emergencias -> urbanflow.tracking "Envia posicion y alertas de vehiculos de emergencia" "HTTPS"
        validadores -> urbanflow.payment "Envia validaciones NFC/QR" "HTTPS/MQTT"
        urbanflow.signal -> semaforos "Comandos de prioridad (max 256 bytes)" "NTCIP / 4G privada"
        semaforos -> urbanflow.signal "ACK, estado, alarmas y fallas (max 256 bytes)" "NTCIP / 4G privada"
        urbanflow.payment -> bancos "Cobros y liquidaciones" "HTTPS"
        urbanflow.prediction -> datalake "Lee historico para entrenamiento" "S3 API"
        urbanflow.lakeSink -> datalake "Escribe datos anonimizados (Parquet)" "S3 API"
        urbanflow.micromob -> plataformasExt "Desbloqueo remoto y estado" "HTTPS"
        plataformasExt -> urbanflow.micromob "Reportes de estado de flota" "HTTPS"
        urbanflow.notification -> pushProvider "Envia push (respaldo)" "HTTPS"
        urbanflow.notification -> conductor "Orden de re-ruta (WebSocket, push de respaldo)"
        urbanflow.notification -> ciudadano "Alertas de viaje (WebSocket/push)"

        # Dependencia sincrona de reroute con el grafo
        urbanflow.reroute -> urbanflow.route "Consulta ruta alterna en el grafo" "gRPC"

        # Componentes de Reroute
        urbanflow.reroute.detector -> urbanflow.reroute.planner "Solicita ruta alterna"
        urbanflow.reroute.planner -> urbanflow.route "Consulta ruta alterna en el grafo" "gRPC"
        urbanflow.reroute.planner -> urbanflow.reroute.dispatcher "Entrega ruta"
        urbanflow.reroute.dispatcher -> urbanflow.reroute.repo "Registra orden (ts_emision)"
        urbanflow.reroute.repo -> urbanflow.rerouteDb "Persiste orden y outbox en la misma transaccion"
        urbanflow.reroute.dispatcher -> urbanflow.reroute.outbox "Genera eventos auditables"
        urbanflow.reroute.dispatcher -> urbanflow.kafka "Publica orden"
        urbanflow.reroute.outbox -> urbanflow.kafka "Publica eventos de auditoria (DETECTADO, EMITIDO, RECONOCIDO, FALLIDO)"
        urbanflow.kafka -> urbanflow.reroute.detector "Consume predicciones y retrasos"
        urbanflow.kafka -> urbanflow.reroute.ackHandler "Consume acks de orden"
        urbanflow.reroute.ackHandler -> urbanflow.reroute.repo "Marca RECONOCIDA o FALLIDA (ts_ack)"
        urbanflow.reroute.ackHandler -> urbanflow.reroute.outbox "Genera evento RECONOCIDO / FALLIDO"

        production = deploymentEnvironment "Produccion" {
            deploymentNode "AWS Cloud" "Cuenta de UrbanFlow" "Amazon Web Services" {
                deploymentNode "Region (Multi-AZ, 3 zonas)" "" "AWS" {
                    infrastructureNode "WAF + Load Balancer" "Proteccion, balanceo y TLS" "AWS WAF / ALB"
                    infrastructureNode "Ingesta MQTT" "Broker MQTT para GPS de flota y emergencias" "AWS IoT Core / EMQX"
                    infrastructureNode "Enlace privado a semaforos" "Conexion privada hacia la red 4G privada NTCIP" "Site-to-Site VPN / Direct Connect"
                    infrastructureNode "ElastiCache Redis" "Disponibilidad de micromovilidad y ubicacion viva con TTL" "Amazon ElastiCache"

                    deploymentNode "Amazon EKS" "Cluster de microservicios, un Deployment por servicio con HPA" "Kubernetes" {
                        deploymentNode "api-gateway" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.apiGw
                        }
                        deploymentNode "identity-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.identity
                        }
                        deploymentNode "route-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.route
                        }
                        deploymentNode "tracking-service" "Dimensionado para 50k eventos/s en hora pico" "Deployment + HPA" 6 {
                            containerInstance urbanflow.tracking
                        }
                        deploymentNode "trip-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.trip
                        }
                        deploymentNode "payment-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.payment
                        }
                        deploymentNode "signal-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.signal
                        }
                        deploymentNode "micromobility-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.micromob
                        }
                        deploymentNode "prediction-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.prediction
                        }
                        deploymentNode "reroute-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.reroute
                        }
                        deploymentNode "notification-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.notification
                        }
                        deploymentNode "analytics-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.analytics
                        }
                        deploymentNode "lake-ingestion" "" "Deployment" 2 {
                            containerInstance urbanflow.lakeSink
                        }
                        deploymentNode "audit-service" "" "Deployment + HPA" 3 {
                            containerInstance urbanflow.audit
                        }
                    }
                    deploymentNode "Amazon MSK" "Cluster Kafka" "Kafka, 3 brokers" {
                        containerInstance urbanflow.kafka
                    }
                    deploymentNode "Amazon RDS PostgreSQL (Multi-AZ)" "Una base/instancia logica por microservicio, sin acceso cruzado" "PostgreSQL" {
                        containerInstance urbanflow.identityDb
                        containerInstance urbanflow.routeCatalogDb
                        containerInstance urbanflow.tripDb
                        containerInstance urbanflow.paymentDb
                        containerInstance urbanflow.signalDb
                        containerInstance urbanflow.micromobDb
                        containerInstance urbanflow.predictionDb
                        containerInstance urbanflow.rerouteDb
                        containerInstance urbanflow.auditDb
                    }
                    deploymentNode "TimescaleDB" "Telemetria (EC2 o StatefulSet; RDS no lo ofrece)" "TimescaleDB" {
                        containerInstance urbanflow.trackingDb
                    }
                    deploymentNode "Neo4j" "Grafo de rutas (EC2 o Neo4j Aura)" "Neo4j" {
                        containerInstance urbanflow.routeGraphDb
                    }
                    deploymentNode "Amazon DocumentDB" "Compatible con MongoDB" "DocumentDB" {
                        containerInstance urbanflow.notificationDb
                    }
                    deploymentNode "ClickHouse" "KPIs (EC2 o ClickHouse Cloud)" "ClickHouse" {
                        containerInstance urbanflow.analyticsDb
                    }
                }
            }
            deploymentNode "Cuenta AWS de la Alcaldia" "Cuenta existente, acceso cross-account via IAM" "Amazon Web Services" {
                deploymentNode "Amazon S3" "Data lake historico" "S3" {
                    softwareSystemInstance datalake
                }
            }
        }
    }

    views {
        systemContext urbanflow "01-Contexto" "C4 Nivel 1 - Contexto del sistema" {
            include *
            autoLayout lr
        }

        container urbanflow "02-Contenedores" "C4 Nivel 2 - Contenedores (vista completa)" {
            include *
            autoLayout lr
        }

        container urbanflow "02a-MVP1-Rutas-Tracking-Pago" "MVP 1 - Planificacion multimodal, rastreo y pago unificado" {
            include ciudadano flota validadores bancos
            include urbanflow.appCiudadano urbanflow.apiGw urbanflow.identity urbanflow.identityDb
            include urbanflow.route urbanflow.routeGraphDb urbanflow.routeCatalogDb
            include urbanflow.tracking urbanflow.trackingDb
            include urbanflow.trip urbanflow.tripDb
            include urbanflow.payment urbanflow.paymentDb
            include urbanflow.kafka
            autoLayout lr
        }

        container urbanflow "02b-MVP2-Semaforos-Micromovilidad" "MVP 2 - Semaforos inteligentes y micromovilidad" {
            include operador proveedor semaforos emergencias plataformasExt flota
            include urbanflow.consolaCC urbanflow.portalWeb urbanflow.appCiudadano urbanflow.apiGw
            include urbanflow.signal urbanflow.signalDb urbanflow.micromob urbanflow.micromobDb
            include urbanflow.tracking urbanflow.kafka
            autoLayout lr
        }

        container urbanflow "02c-MVP3-Prediccion-Notificaciones-Analitica" "MVP 3 - Prediccion, notificaciones y panel de analitica" {
            include ciudadano conductor operador analista pushProvider datalake
            include urbanflow.appCiudadano urbanflow.appConductor urbanflow.consolaCC urbanflow.portalWeb urbanflow.apiGw
            include urbanflow.prediction urbanflow.predictionDb urbanflow.reroute urbanflow.rerouteDb
            include urbanflow.notification urbanflow.notificationDb urbanflow.analytics urbanflow.analyticsDb
            include urbanflow.lakeSink urbanflow.kafka
            autoLayout lr
        }

        container urbanflow "02d-MVP4-Auditoria" "MVP 4 - Trazabilidad de re-enrutamientos y cambios de tarifa" {
            include auditor admin
            include urbanflow.portalWeb urbanflow.apiGw urbanflow.audit urbanflow.auditDb
            include urbanflow.payment urbanflow.paymentDb urbanflow.reroute urbanflow.rerouteDb urbanflow.kafka
            autoLayout lr
        }

        component urbanflow.reroute "03-Componentes-Reroute" "C4 Nivel 3 - Reroute Service" {
            include *
            autoLayout lr
        }

        dynamic urbanflow "04-Secuencia-Reenrutamiento" "Flujo de re-enrutamiento (SLA: deteccion a ack menor a 10 s)" {
            urbanflow.tracking -> urbanflow.kafka "1. Publica posicion GPS y retraso del bus"
            urbanflow.kafka -> urbanflow.prediction "2. Entrega posiciones"
            urbanflow.prediction -> urbanflow.kafka "3. Publica congestion predicha"
            urbanflow.kafka -> urbanflow.reroute "4. Entrega prediccion/retraso (ts_deteccion)"
            urbanflow.reroute -> urbanflow.route "5. Consulta ruta alterna en el grafo"
            urbanflow.reroute -> urbanflow.kafka "6. Publica orden (ts_emision) y eventos auditables DETECTADO/EMITIDO (outbox)"
            urbanflow.kafka -> urbanflow.audit "7. Entrega eventos DETECTADO/EMITIDO"
            urbanflow.kafka -> urbanflow.notification "8. Entrega orden"
            urbanflow.notification -> conductor "9. Entrega orden por WebSocket (push FCM de respaldo)"
            conductor -> urbanflow.appConductor "10. Confirma recepcion"
            urbanflow.appConductor -> urbanflow.apiGw "11. Envia ack"
            urbanflow.apiGw -> urbanflow.notification "12. Reenvia ack"
            urbanflow.notification -> urbanflow.kafka "13. Publica ack de orden"
            urbanflow.kafka -> urbanflow.reroute "14. Entrega ack (ts_ack, estado RECONOCIDA)"
            urbanflow.reroute -> urbanflow.kafka "15. Publica evento auditable RECONOCIDO (outbox)"
            urbanflow.kafka -> urbanflow.audit "16. Entrega evento RECONOCIDO"
            autoLayout lr
        }

        dynamic urbanflow "06-Prioridad-Semaforos" "Prioridad a bus con retraso mayor a 5 min o vehiculo de emergencia (bidireccional NTCIP)" {
            urbanflow.tracking -> urbanflow.kafka "1. Publica posicion/retraso (bus o vehiculo de emergencia)"
            urbanflow.kafka -> urbanflow.signal "2. Entrega eventos"
            urbanflow.signal -> urbanflow.signalDb "3. Crea solicitud de prioridad y resuelve conflictos"
            urbanflow.signal -> semaforos "4. Envia comando NTCIP (max 256 bytes)"
            semaforos -> urbanflow.signal "5. ACK / estado de fase"
            autoLayout lr
        }

        deployment urbanflow production "05-Despliegue" "Despliegue en AWS (Multi-AZ)" {
            include *
            autoLayout lr
        }

        styles {
            element "Person" {
                shape Person
                background #08427b
                color #ffffff
            }
            element "Software System" {
                background #1168bd
                color #ffffff
            }
            element "Externo" {
                background #999999
                color #ffffff
            }
            element "Container" {
                background #438dd5
                color #ffffff
            }
            element "Frontend" {
                shape WebBrowser
            }
            element "Database" {
                shape Cylinder
                background #2e7d32
            }
            element "Broker" {
                shape Pipe
                background #e65100
            }
            element "Component" {
                background #85bbf0
                color #000000
            }
        }
    }
}
