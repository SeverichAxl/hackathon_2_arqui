# Requerimientos e Historias de Usuario – UrbanFlow Technologies

> Plataforma Inteligente de Movilidad Urbana · Hackathon 3er Parcial (01/12/2026, 18:30–20:45)
> Formato del Informe del 1er Hackathon (sección 1.3 Product Backlog Inicial). Responsable: Luciana (Scrum Master).

**Contenido:** 1. Requerimientos Funcionales (40) · 2. Requerimientos No Funcionales (15) · 3. Historias de Usuario (30 HU, 71 SP) · 4. Product Backlog Priorizado

---

## 1. Requerimientos Funcionales

Los requerimientos funcionales planteados son los siguientes:

### MÓDULO 1 – PLANIFICACIÓN DE RUTAS, RASTREO EN TIEMPO REAL Y PAGO UNIFICADO (60 %)

| ID | Requerimiento | Servicio / módulo | Criterio de Aceptación | Prioridad |
|---|---|---|---|---|
| RF-01 | El sistema debe permitir registrar, modificar, listar y dar de baja lógica paradas y estaciones de la red (bus, metro, scooter, ciclovía) con código, nombre, tipo y ubicación (latitud, longitud). | Microservicio de Rutas | El sistema registra la parada cuando los datos son válidos, no permite códigos duplicados y al darla de baja cambia su estado a inactivo sin eliminarla. | Alta |
| RF-02 | El sistema debe permitir registrar los tramos que conectan dos paradas indicando el modo de transporte, tiempo estimado, costo y distancia. | Microservicio de Rutas | El sistema guarda el tramo solo si las paradas de origen y destino existen y están activas; tiempo, costo y distancia deben ser mayores o iguales a cero. | Alta |
| RF-03 | El sistema debe permitir al ciudadano planificar una ruta multimodal (bus + metro + scooter + caminata) indicando origen, destino y criterio de optimización (menor tiempo, menor costo o menor CO₂). | Microservicio de Rutas | El sistema devuelve hasta 3 opciones de ruta ordenadas según el criterio elegido, con los tramos y el modo de cada uno. Si no existe conexión, muestra un mensaje claro. | Alta |
| RF-04 | El sistema debe calcular para cada opción de ruta el tiempo total, el costo total y la huella de carbono (g de CO₂), junto con las emisiones evitadas frente al uso de un auto particular. | Microservicio de Rutas | Cada opción muestra tiempo (min), costo (Bs), CO₂ emitido y CO₂ evitado, calculados según el factor de emisión de cada modo. | Alta |
| RF-05 | El sistema debe excluir de la planificación los tramos inactivos o desviados. | Microservicio de Rutas | Una ruta nunca incluye un tramo con estado inactivo; al desactivarse un tramo, la siguiente consulta ofrece una alternativa. | Media |
| RF-06 | El sistema debe permitir registrar y administrar los vehículos (buses y metros) con código, tipo, línea y conductor asignado. | Microservicio de Transporte | El sistema registra el vehículo con datos válidos, no permite códigos duplicados y permite su baja lógica. | Alta |
| RF-07 | El sistema debe recibir en tiempo real la posición GPS de buses y metros (latitud, longitud, velocidad y hora). | Microservicio de Transporte | Cada posición recibida se almacena con su marca de tiempo; el sistema rechaza posiciones de vehículos inexistentes o inactivos. | Alta |
| RF-08 | El sistema debe mostrar la última posición conocida de cada vehículo. | Microservicio de Transporte | La consulta devuelve la posición más reciente del vehículo con su hora de registro. | Alta |
| RF-09 | El sistema debe mostrar las llegadas exactas a cada parada (hora programada, hora real y minutos de retraso). | Microservicio de Transporte | Al consultar una parada, el sistema lista los próximos vehículos con su hora real de llegada y el retraso calculado. | Alta |
| RF-10 | El sistema debe detectar los buses con retraso mayor a 5 minutos y publicar el evento correspondiente. | Microservicio de Transporte | Cuando el retraso supera los 5 minutos se publica el evento bus.retraso y el vehículo aparece marcado como retrasado. | Alta |
| RF-11 | El sistema debe permitir registrar medios de pago unificados de tipo tarjeta física NFC, app móvil o código QR, asociados a un titular. | Microservicio de Pagos | El sistema registra el medio de pago con código único y saldo inicial; no permite códigos duplicados y permite su baja lógica. | Alta |
| RF-12 | El sistema debe permitir recargar saldo a un medio de pago. | Microservicio de Pagos | La recarga incrementa el saldo y queda registrada en el historial; no se aceptan montos menores o iguales a cero. | Alta |
| RF-13 | El sistema debe cobrar automáticamente un viaje según la combinación de modos utilizados (bus, metro, scooter), aplicando el descuento por transbordo multimodal. | Microservicio de Pagos | El monto cobrado corresponde a la suma de tarifas vigentes con el descuento definido; el cobro y el descuento del saldo se ejecutan en una sola transacción. | Alta |
| RF-14 | El sistema debe rechazar el cobro de un viaje cuando el saldo del medio de pago sea insuficiente o el medio esté inactivo. | Microservicio de Pagos | El sistema no descuenta saldo y muestra el mensaje "Saldo insuficiente" o "Medio de pago inactivo". | Alta |
| RF-15 | El sistema debe permitir consultar el historial de viajes y recargas de un medio de pago. | Microservicio de Pagos | El historial muestra fecha, modos utilizados, monto cobrado, descuento y saldo resultante. | Media |
| RF-16 | El sistema debe permitir administrar las tarifas por modo de transporte, conservando el historial de cambios. | Microservicio de Pagos | Un cambio de tarifa crea una nueva tarifa vigente sin sobrescribir la anterior y publica el evento tarifa.cambiada. | Alta |
| RF-40 | El sistema debe permitir seleccionar el rol de usuario (Ciudadano, Conductor, Operador de Control, Autoridad Municipal) y mostrar solo las funcionalidades correspondientes a ese rol. | Frontend / Capa de presentación | Al elegir un rol, el menú y las pantallas se ajustan a sus permisos; el panel de analítica y la auditoría solo son visibles para Operador y Autoridad Municipal. | Media |

### MÓDULO 2 – CONTROL DE SEMÁFOROS INTELIGENTES Y MOVILIDAD COMPARTIDA (70 %)

| ID | Requerimiento | Servicio / módulo | Criterio de Aceptación | Prioridad |
|---|---|---|---|---|
| RF-17 | El sistema debe permitir registrar y consultar los semáforos inteligentes con su código, intersección y estado actual. | Microservicio de Transporte / Semáforos | El sistema lista los semáforos con su estado y no permite códigos duplicados. | Alta |
| RF-18 | El sistema debe enviar automáticamente una instrucción de prioridad al semáforo cuando un bus tenga un retraso mayor a 5 minutos. | Microservicio de Transporte / Semáforos | Al recibirse un evento bus.retraso, se genera un comando de prioridad con motivo "BUS_RETRASADO" para el semáforo del corredor. | Alta |
| RF-19 | El sistema debe dar prioridad inmediata a los vehículos de emergencia detectados. | Microservicio de Transporte / Semáforos | Un vehículo marcado como emergencia genera un comando de prioridad con motivo "EMERGENCIA" sin esperar umbral de retraso. | Alta |
| RF-20 | El sistema debe validar que cada mensaje enviado al semáforo (protocolo NTCIP) no exceda los 256 bytes. | Microservicio de Transporte / Semáforos | Si el mensaje supera 256 bytes, el sistema lo rechaza con un mensaje de error y no lo registra como enviado. | Alta |
| RF-21 | El sistema debe registrar y permitir consultar el historial de comandos enviados a los semáforos. | Microservicio de Transporte / Semáforos | El historial muestra semáforo, motivo, tamaño del mensaje en bytes y fecha/hora. | Media |
| RF-22 | El sistema debe permitir registrar scooters y bicicletas compartidas con código, tipo, proveedor, nivel de batería y ubicación. | Microservicio de Movilidad Compartida | El sistema registra la unidad en estado "Disponible", no permite códigos duplicados y permite su baja lógica. | Alta |
| RF-23 | El sistema debe mostrar la disponibilidad de unidades filtrando por tipo y estado. | Microservicio de Movilidad Compartida | La consulta lista solo las unidades del tipo y estado solicitados, con su batería y ubicación. | Alta |
| RF-24 | El sistema debe permitir reservar una unidad disponible. | Microservicio de Movilidad Compartida | Solo se reservan unidades "Disponibles" con batería ≥ 20 %; la unidad pasa a "Reservada" y la reserva expira a los 10 minutos si no se desbloquea. | Alta |
| RF-25 | El sistema debe permitir el desbloqueo remoto de la unidad reservada y la finalización del uso. | Microservicio de Movilidad Compartida | Solo el titular de una reserva vigente puede desbloquear; la unidad pasa a "En uso" y al finalizar vuelve a "Disponible". | Alta |
| RF-26 | El sistema debe permitir reportar daños de una unidad en tiempo real. | Microservicio de Movilidad Compartida | El reporte queda registrado con descripción y severidad; la unidad pasa a "Dañada" y deja de ser reservable. | Media |

### MÓDULO 3 – PREDICCIÓN DE CONGESTIÓN, NOTIFICACIONES Y PANEL DE ANALÍTICA (80 %)

| ID | Requerimiento | Servicio / módulo | Criterio de Aceptación | Prioridad |
|---|---|---|---|---|
| RF-27 | El sistema debe predecir con 30 minutos de anticipación el nivel de congestión de cada corredor vial. | Microservicio de Congestión | Para cada corredor se genera un índice de congestión (0 a 1) y un nivel (bajo, medio, alto) con horizonte de 30 minutos, considerando el flujo reciente y las horas pico. | Alta |
| RF-28 | El sistema debe re-enrutar automáticamente los buses de un corredor con congestión alta o con retraso detectado. | Microservicio de Congestión | Cuando el índice es ≥ 0.7 o se recibe bus.retraso, se registra un re-enrutamiento con ruta alternativa y se publica bus.reenrutado. | Alta |
| RF-29 | El sistema debe registrar el tiempo transcurrido entre la detección de la anomalía y el re-enrutamiento. | Microservicio de Congestión | Cada re-enrutamiento guarda el tiempo en milisegundos; el objetivo es menor a 10 segundos. | Media |
| RF-30 | El sistema debe notificar a los conductores afectados la nueva ruta asignada. | Microservicio de Congestión / Notificaciones | El conductor del bus re-enrutado recibe una notificación con la ruta alternativa y el motivo. | Alta |
| RF-31 | El sistema debe enviar notificaciones push personalizadas a los ciudadanos con viaje activo sobre interrupciones, desvíos o alternativas. | Microservicio de Congestión / Notificaciones | Solo los ciudadanos con viaje activo en el corredor afectado reciben la notificación, con la alternativa sugerida. | Alta |
| RF-32 | El sistema debe permitir consultar la bandeja de notificaciones y marcarlas como leídas. | Microservicio de Congestión / Notificaciones | El usuario ve sus notificaciones ordenadas por fecha y al marcarlas cambian a estado "Leída". | Media |
| RF-33 | El sistema debe mostrar un panel de analítica para la alcaldía con KPIs de movilidad en tiempo real: flujo por corredor, índice de puntualidad, emisiones evitadas y ocupación promedio. | Frontend / Panel de analítica | El panel muestra los 4 KPIs actualizados con datos reales de los microservicios y al menos un gráfico por corredor. | Alta |

### MÓDULO 4 – TRAZABILIDAD PARA AUDITORÍA REGULATORIA (100 %)

| ID | Requerimiento | Servicio / módulo | Criterio de Aceptación | Prioridad |
|---|---|---|---|---|
| RF-34 | El sistema debe registrar automáticamente cada re-enrutamiento de buses como evento de auditoría. | Microservicio de Auditoría | Cada evento bus.reenrutado genera un registro con vehículo, motivo, ruta alternativa, servicio de origen y fecha/hora. | Alta |
| RF-35 | El sistema debe registrar automáticamente cada cambio de tarifa como evento de auditoría. | Microservicio de Auditoría | Cada evento tarifa.cambiada genera un registro con tarifa anterior, tarifa nueva, modo y fecha/hora. | Alta |
| RF-36 | El sistema debe garantizar que los registros de auditoría sean inmutables. | Microservicio de Auditoría | No existe ninguna operación para modificar ni eliminar eventos; cada registro guarda un hash encadenado con el registro anterior. | Alta |
| RF-37 | El sistema debe permitir verificar la integridad de la cadena de eventos de auditoría. | Microservicio de Auditoría | La verificación recorre la cadena y responde "Íntegra" o indica el primer registro alterado. | Media |
| RF-38 | El sistema debe permitir consultar y filtrar los eventos de auditoría por tipo y rango de fechas. | Microservicio de Auditoría | La consulta devuelve solo los eventos que cumplen los filtros, ordenados por fecha. | Alta |
| RF-39 | El sistema debe generar el reporte trimestral para el ente regulador de transporte. | Microservicio de Auditoría | El reporte resume la cantidad de re-enrutamientos y cambios de tarifa del trimestre y puede imprimirse o exportarse. | Media |

---

## 2. Requerimientos No Funcionales

| ID | Requerimiento | Atributo | Criterio de Aceptación | Prioridad |
|---|---|---|---|---|
| RNF-01 | El sistema debe usar arquitectura de microservicios: un servicio independiente por dominio. | Arquitectura de microservicios | Existen 6 servicios (Rutas, Transporte, Pagos, Movilidad, Congestión, Auditoría) que se ejecutan por separado, cada uno con su propio puerto. | Alta |
| RNF-02 | Los microservicios deben comunicarse en tiempo real mediante event streaming (Kafka o similar). | Event streaming / Bajo acoplamiento | Los eventos bus.retraso, bus.reenrutado, tarifa.cambiada, semaforo.comando y notificacion.enviada se publican y consumen a través de Kafka (Redpanda); ningún servicio llama directamente a otro para reaccionar a un evento. | Alta |
| RNF-03 | Cada microservicio debe tener su propia base de datos, usando el tipo de base más adecuado a sus datos (persistencia políglota). | Datos descentralizados | Telemetría GPS en una base de series de tiempo (TimescaleDB), pagos en una relacional (PostgreSQL), rutas en un modelo de grafo y auditoría en un almacén de solo inserción; ningún servicio accede a la base de otro. | Alta |
| RNF-04 | El sistema debe soportar el procesamiento de más de 50 000 eventos por segundo en horas pico (7–9 AM y 5–7 PM). | Rendimiento / Escalabilidad | La arquitectura permite escalar horizontalmente los consumidores y particionar los tópicos de Kafka; en el prototipo se demuestra con ingesta simulada y se documenta la estrategia en el diagrama de despliegue. | Alta |
| RNF-05 | El sistema debe tener una disponibilidad del 99.95 %. | Disponibilidad | El diagrama de despliegue en la nube contempla múltiples zonas de disponibilidad, réplicas de cada servicio y bases de datos administradas; en el prototipo, la caída de un servicio no detiene a los demás (responden 503 controlado). | Alta |
| RNF-06 | El re-enrutamiento de un bus debe ejecutarse en menos de 10 segundos desde la detección de la anomalía. | Rendimiento / Latencia | Cada re-enrutamiento registra el tiempo de detección a ejecución en milisegundos y el valor es menor a 10 000 ms. | Alta |
| RNF-07 | Los datos de ubicación de los usuarios solo pueden usarse durante el viaje activo y deben anonimizarse al finalizar (privacidad diferencial). | Privacidad | Al finalizar un viaje, los datos de ubicación del ciudadano se desvinculan de su identidad; las notificaciones solo usan la ubicación de viajes activos. | Alta |
| RNF-08 | La comunicación con los semáforos debe ser bidireccional sobre protocolo NTCIP con mensajes de máximo 256 bytes. | Interoperabilidad | Todo comando a un semáforo se valida antes del envío y se rechaza si supera los 256 bytes. | Alta |
| RNF-09 | El sistema debe garantizar la trazabilidad completa e inmutable de los re-enrutamientos y cambios de tarifa para la auditoría trimestral. | Trazabilidad / Integridad | Los eventos de auditoría no pueden modificarse ni eliminarse; cada registro tiene un hash encadenado verificable. | Alta |
| RNF-10 | Los modelos de predicción de congestión deben usar los datos históricos del data lake de la alcaldía (AWS S3, 10 años). | Integración de datos | El modelo de datos del data lake (zonas raw y curated, tablas de hechos y dimensiones, particionado por fecha) está diseñado y documentado. | Media |
| RNF-11 | Las operaciones de pago deben ser atómicas y consistentes. | Consistencia | El cobro de un viaje y el descuento del saldo se ejecutan en una única transacción; ante un error no queda saldo descontado sin viaje registrado. | Alta |
| RNF-12 | El frontend debe acceder a los servicios a través de un único punto de entrada. | API Gateway | El navegador solo consume /api/m1..m6, y el gateway enruta a cada microservicio. | Alta |
| RNF-13 | Cada microservicio debe exponer su documentación de API y su estado de salud. | Mantenibilidad / Observabilidad | Cada servicio publica Swagger/OpenAPI en /docs y un endpoint /health. | Media |
| RNF-14 | Cada microservicio debe poder ejecutarse y desplegarse de forma independiente. | Despliegue independiente | Cada servicio tiene su propio package.json, puerto y Dockerfile, y la infraestructura (bases de datos y Kafka) se levanta con Docker Compose. | Media |
| RNF-15 | La interfaz debe ser clara y responder con retroalimentación inmediata a cada acción del usuario. | Usabilidad | Toda acción muestra un mensaje de éxito o error en español, con estados de carga y de "sin datos". | Media |

> **Límite del prototipo:** RNF-04 (50 000 eventos/s) y RNF-05 (99.95 %) se demuestran por diseño (Kafka particionado, réplicas y diagrama de despliegue en la nube), no con pruebas de carga reales. La autenticación real (OAuth2/JWT con proveedor de identidad) queda fuera del prototipo; se simula la selección de rol (RF-40).

---

## 3. Historias de Usuario

El Product Backlog se organiza en **9 épicas** (Rutas Multimodales, Transporte en Tiempo Real, Pago Unificado, Semáforos Inteligentes, Movilidad Compartida, Congestión y Notificaciones, Panel de Analítica, Auditoría Regulatoria y Acceso por Rol) y **30 historias de usuario**, estimadas en story points. **Total: 71 SP.**

### Épica 1 – Rutas Multimodales

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-01 (RF-01) | Como operador del centro de control, quiero registrar, modificar y dar de baja paradas y estaciones de la red para mantener actualizado el mapa de transporte. | La parada se guarda con código, nombre, tipo y ubicación; no se permiten códigos duplicados; la baja la deja Inactiva sin eliminarla. | Alta | 2 |
| HU-02 (RF-02) | Como operador del centro de control, quiero registrar los tramos entre paradas con su modo, tiempo, costo y distancia para que el sistema pueda calcular rutas. | El tramo solo se guarda si ambas paradas existen y están activas; tiempo, costo y distancia son ≥ 0. | Alta | 2 |
| HU-03 (RF-03, RF-04) | Como ciudadano, quiero planificar una ruta multimodal (bus + metro + scooter + caminata) entre un origen y un destino para elegir la opción más conveniente según tiempo, costo o CO₂. | Se muestran hasta 3 opciones ordenadas por el criterio elegido, cada una con tiempo (min), costo (Bs), CO₂ emitido y CO₂ evitado; si no hay conexión se muestra un mensaje claro. | Alta | 5 |
| HU-04 (RF-05) | Como ciudadano, quiero que las rutas sugeridas eviten tramos desviados o inactivos para no encontrarme con interrupciones. | Ninguna opción incluye tramos inactivos; al desactivarse un tramo, la siguiente consulta ofrece una alternativa. | Media | 1 |

### Épica 2 – Transporte en Tiempo Real

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-05 (RF-06) | Como operador del centro de control, quiero registrar buses y metros con su línea y conductor para tener la flota identificada. | El vehículo se guarda con código único; se permite su baja lógica. | Alta | 1 |
| HU-06 (RF-07, RF-08) | Como operador del centro de control, quiero recibir y ver la posición GPS de cada vehículo en tiempo real para monitorear la operación. | Cada posición se almacena con su hora; se muestra la última posición de cada vehículo; se rechazan posiciones de vehículos inexistentes o inactivos. | Alta | 3 |
| HU-07 (RF-09) | Como ciudadano, quiero ver las llegadas exactas a mi parada para saber cuándo llega mi bus o metro. | Al elegir una parada se listan los próximos vehículos con hora programada, hora real y minutos de retraso. | Alta | 3 |
| HU-08 (RF-10) | Como operador del centro de control, quiero que el sistema detecte automáticamente los buses con más de 5 minutos de retraso para actuar a tiempo. | Si el retraso es > 5 min, el bus aparece marcado como retrasado y se publica el evento bus.retraso. | Alta | 2 |

### Épica 3 – Pago Unificado

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-09 (RF-11) | Como ciudadano, quiero registrar mi medio de pago (tarjeta NFC, app móvil o QR) para pagar todos los modos de transporte con un solo medio. | El medio se guarda con código único, tipo y saldo inicial; no se permiten duplicados; se permite su baja lógica. | Alta | 2 |
| HU-10 (RF-12) | Como ciudadano, quiero recargar saldo en mi medio de pago para poder seguir viajando. | El saldo aumenta y la recarga queda en el historial; no se aceptan montos ≤ 0. | Alta | 1 |
| HU-11 (RF-13, RF-14) | Como ciudadano, quiero que el costo de mi viaje se descuente automáticamente según la combinación de modos que usé para pagar lo justo con descuento por transbordo. | Se cobra la suma de tarifas vigentes con el descuento multimodal en una sola transacción; con saldo insuficiente o medio inactivo no se descuenta nada y se muestra el mensaje correspondiente. | Alta | 5 |
| HU-12 (RF-15) | Como ciudadano, quiero ver el historial de mis viajes y recargas para controlar mis gastos. | El historial muestra fecha, modos, monto cobrado, descuento y saldo resultante. | Media | 1 |
| HU-13 (RF-16) | Como autoridad municipal, quiero actualizar las tarifas por modo de transporte conservando el historial para tener control sobre los precios. | El cambio crea una nueva tarifa vigente sin borrar la anterior y publica el evento tarifa.cambiada. | Alta | 2 |

### Épica 4 – Semáforos Inteligentes

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-14 (RF-17) | Como operador del centro de control, quiero consultar los semáforos inteligentes y su estado para supervisar las intersecciones. | Se listan los semáforos con código, intersección y estado; no se permiten códigos duplicados. | Alta | 1 |
| HU-15 (RF-18, RF-19) | Como operador del centro de control, quiero que los semáforos den prioridad automáticamente a los buses con más de 5 min de retraso y a los vehículos de emergencia para recuperar la puntualidad y salvar vidas. | Al recibir bus.retraso se genera un comando con motivo BUS_RETRASADO; un vehículo de emergencia genera un comando EMERGENCIA de inmediato. | Alta | 3 |
| HU-16 (RF-20) | Como operador del centro de control, quiero que cada mensaje al semáforo respete el límite de 256 bytes del protocolo NTCIP para no saturar la red 4G de semáforos antiguos. | Un mensaje de más de 256 bytes se rechaza con un error y no se registra como enviado. | Alta | 2 |
| HU-17 (RF-21) | Como operador del centro de control, quiero ver el historial de comandos enviados a los semáforos para revisar qué instrucciones se dieron. | El historial muestra semáforo, motivo, tamaño en bytes y fecha/hora. | Media | 1 |

### Épica 5 – Movilidad Compartida

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-18 (RF-22) | Como proveedor de movilidad compartida, quiero registrar mis scooters y bicicletas para ofrecerlos a los ciudadanos. | La unidad se guarda como Disponible con código único, tipo, batería y ubicación; se permite su baja lógica. | Alta | 1 |
| HU-19 (RF-23) | Como ciudadano, quiero ver los scooters y bicicletas disponibles filtrando por tipo para encontrar uno cercano. | Se listan solo las unidades del tipo y estado elegidos, con batería y ubicación. | Alta | 2 |
| HU-20 (RF-24, RF-25) | Como ciudadano, quiero reservar y desbloquear remotamente un scooter o bicicleta para usarlo sin intermediarios. | Solo se reservan unidades Disponibles con batería ≥ 20 %; la reserva expira a los 10 min; solo el titular puede desbloquear (pasa a En uso) y al finalizar vuelve a Disponible. | Alta | 3 |
| HU-21 (RF-26) | Como ciudadano, quiero reportar daños de una unidad para que no la use otra persona. | El reporte se guarda con descripción y severidad; la unidad pasa a Dañada y deja de ser reservable. | Media | 2 |

### Épica 6 – Congestión y Notificaciones

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-22 (RF-27) | Como operador del centro de control, quiero conocer con 30 minutos de anticipación los corredores que se van a congestionar para anticiparme. | Cada corredor tiene un índice de congestión de 0 a 1 y un nivel (bajo, medio, alto) con horizonte de 30 min, considerando el flujo reciente y las horas pico. | Alta | 3 |
| HU-23 (RF-28, RF-29) | Como operador del centro de control, quiero que los buses se re-enruten automáticamente ante congestión alta o retraso en menos de 10 segundos para evitar el colapso del corredor. | Con índice ≥ 0.7 o un evento bus.retraso se registra el re-enrutamiento con ruta alternativa y su tiempo en ms (< 10 000), y se publica bus.reenrutado. | Alta | 5 |
| HU-24 (RF-30) | Como conductor de bus, quiero recibir la nueva ruta asignada para cambiar mi recorrido de inmediato. | El conductor del bus re-enrutado recibe una notificación con la ruta alternativa y el motivo. | Alta | 2 |
| HU-25 (RF-31, RF-32) | Como ciudadano con un viaje activo, quiero recibir notificaciones sobre interrupciones, desvíos o alternativas para no perder tiempo. | Solo los ciudadanos con viaje activo en el corredor afectado reciben la notificación; pueden verla en su bandeja y marcarla como leída. | Alta | 2 |

### Épica 7 – Panel de Analítica

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-26 (RF-33) | Como autoridad municipal, quiero ver un panel con KPIs de movilidad en tiempo real para tomar decisiones de planificación urbana. | El panel muestra flujo por corredor, índice de puntualidad, emisiones evitadas y ocupación promedio con datos reales de los microservicios, y al menos un gráfico. | Alta | 3 |

### Épica 8 – Auditoría Regulatoria

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-27 (RF-34, RF-35, RF-36) | Como auditor del ente regulador de transporte, quiero que cada re-enrutamiento y cambio de tarifa quede registrado de forma inmutable para tener trazabilidad completa. | Cada evento bus.reenrutado y tarifa.cambiada genera un registro con su detalle y un hash encadenado; no existe ninguna operación para modificarlo ni eliminarlo. | Alta | 5 |
| HU-28 (RF-37) | Como auditor del ente regulador, quiero verificar la integridad de los registros de auditoría para asegurar que nadie los alteró. | La verificación responde Íntegra o indica el primer registro alterado. | Media | 2 |
| HU-29 (RF-38, RF-39) | Como auditor del ente regulador, quiero filtrar los eventos por tipo y fechas y generar el reporte trimestral para cumplir la auditoría periódica. | Los filtros devuelven solo los eventos que cumplen, ordenados por fecha; el reporte trimestral resume re-enrutamientos y cambios de tarifa y se puede imprimir. | Media | 3 |

### Épica 9 – Acceso por Rol

| ID (RF) | Historia de usuario | Criterio de Aceptación | Prioridad | SP |
|---|---|---|---|---|
| HU-30 (RF-40) | Como usuario de la plataforma, quiero seleccionar mi rol (ciudadano, conductor, operador o autoridad) para ver solo las funciones que me corresponden. | El menú y las pantallas se ajustan al rol; el panel de analítica y la auditoría solo son visibles para Operador y Autoridad Municipal. | Media | 1 |

---

## 4. Product Backlog Priorizado

Los ítems se ordenan según la ponderación acumulativa del kata y, dentro de cada MVP, por prioridad de negocio (Alta, Media):
- **Sprint 1 (18:45 – 19:30):** MVP 1 – rutas, transporte en tiempo real y pago unificado. Meta: **60 %**.
- **Sprint 2 (19:30 – 20:30):** MVP 2 – semáforos y movilidad compartida (70 %); MVP 3 – congestión, notificaciones y analítica (80 %); MVP 4 – auditoría regulatoria (**100 %**).

| # | ID | Historia de usuario | Prioridad | SP | Sprint |
|---|---|---|---|---|---|
| 1 | HU-01 | Como operador, quiero registrar, modificar y dar de baja paradas y estaciones para mantener actualizado el mapa de transporte. | Alta | 2 | Sprint 1 |
| 2 | HU-02 | Como operador, quiero registrar los tramos entre paradas para que el sistema pueda calcular rutas. | Alta | 2 | Sprint 1 |
| 3 | HU-03 | Como ciudadano, quiero planificar una ruta multimodal para elegir la opción más conveniente según tiempo, costo o CO₂. | Alta | 5 | Sprint 1 |
| 4 | HU-05 | Como operador, quiero registrar buses y metros con su línea y conductor para tener la flota identificada. | Alta | 1 | Sprint 1 |
| 5 | HU-06 | Como operador, quiero ver la posición GPS de cada vehículo en tiempo real para monitorear la operación. | Alta | 3 | Sprint 1 |
| 6 | HU-07 | Como ciudadano, quiero ver las llegadas exactas a mi parada para saber cuándo llega mi transporte. | Alta | 3 | Sprint 1 |
| 7 | HU-08 | Como operador, quiero que se detecten los buses con más de 5 min de retraso para actuar a tiempo. | Alta | 2 | Sprint 1 |
| 8 | HU-09 | Como ciudadano, quiero registrar mi medio de pago NFC, app o QR para pagar todos los modos con un solo medio. | Alta | 2 | Sprint 1 |
| 9 | HU-10 | Como ciudadano, quiero recargar saldo para poder seguir viajando. | Alta | 1 | Sprint 1 |
| 10 | HU-11 | Como ciudadano, quiero que el costo del viaje se descuente según la combinación de modos para pagar lo justo. | Alta | 5 | Sprint 1 |
| 11 | HU-13 | Como autoridad municipal, quiero actualizar las tarifas conservando el historial para controlar los precios. | Alta | 2 | Sprint 1 |
| 12 | HU-04 | Como ciudadano, quiero que las rutas eviten tramos desviados para no encontrar interrupciones. | Media | 1 | Sprint 1 |
| 13 | HU-12 | Como ciudadano, quiero ver el historial de viajes y recargas para controlar mis gastos. | Media | 1 | Sprint 1 |
| 14 | HU-14 | Como operador, quiero consultar los semáforos y su estado para supervisar las intersecciones. | Alta | 1 | Sprint 2 |
| 15 | HU-15 | Como operador, quiero que los semáforos prioricen buses retrasados y emergencias para recuperar puntualidad y salvar vidas. | Alta | 3 | Sprint 2 |
| 16 | HU-16 | Como operador, quiero que los mensajes al semáforo respeten los 256 bytes de NTCIP para no saturar la red. | Alta | 2 | Sprint 2 |
| 17 | HU-18 | Como proveedor, quiero registrar mis scooters y bicicletas para ofrecerlos a los ciudadanos. | Alta | 1 | Sprint 2 |
| 18 | HU-19 | Como ciudadano, quiero ver las unidades disponibles por tipo para encontrar una cercana. | Alta | 2 | Sprint 2 |
| 19 | HU-20 | Como ciudadano, quiero reservar y desbloquear remotamente una unidad para usarla sin intermediarios. | Alta | 3 | Sprint 2 |
| 20 | HU-17 | Como operador, quiero ver el historial de comandos a semáforos para revisar las instrucciones dadas. | Media | 1 | Sprint 2 |
| 21 | HU-21 | Como ciudadano, quiero reportar daños de una unidad para que no la use otra persona. | Media | 2 | Sprint 2 |
| 22 | HU-22 | Como operador, quiero conocer con 30 min de anticipación los corredores que se congestionarán para anticiparme. | Alta | 3 | Sprint 2 |
| 23 | HU-23 | Como operador, quiero que los buses se re-enruten automáticamente en menos de 10 s para evitar el colapso del corredor. | Alta | 5 | Sprint 2 |
| 24 | HU-24 | Como conductor, quiero recibir la nueva ruta asignada para cambiar mi recorrido de inmediato. | Alta | 2 | Sprint 2 |
| 25 | HU-25 | Como ciudadano con viaje activo, quiero recibir notificaciones de interrupciones y alternativas para no perder tiempo. | Alta | 2 | Sprint 2 |
| 26 | HU-26 | Como autoridad municipal, quiero ver un panel con KPIs de movilidad en tiempo real para tomar decisiones. | Alta | 3 | Sprint 2 |
| 27 | HU-27 | Como auditor del ente regulador, quiero que cada re-enrutamiento y cambio de tarifa quede registrado de forma inmutable para tener trazabilidad completa. | Alta | 5 | Sprint 2 |
| 28 | HU-28 | Como auditor, quiero verificar la integridad de los registros para asegurar que nadie los alteró. | Media | 2 | Sprint 2 |
| 29 | HU-29 | Como auditor, quiero filtrar eventos y generar el reporte trimestral para cumplir la auditoría periódica. | Media | 3 | Sprint 2 |
| 30 | HU-30 | Como usuario, quiero seleccionar mi rol para ver solo las funciones que me corresponden. | Media | 1 | Sprint 2 |

| Sprint | Historias | Story Points | Meta |
|---|---|---|---|
| Sprint 1 | HU-01 a HU-13 | 30 SP | 60 % |
| Sprint 2 | HU-14 a HU-30 | 41 SP | 100 % |
| **Total** | **30 HU** | **71 SP** | |
