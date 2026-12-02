/**
 * Datos simulados basados en los ejemplos de contracts/modulo1..6.md.
 * Se usan con useApi(..., mock) mientras el microservicio no esté levantado.
 */
import type {
  Arista,
  ComandoSemaforo,
  Corredor,
  Llegada,
  MedioPago,
  Nodo,
  Notificacion,
  PlanificarRutaRespuesta,
  Prediccion,
  Reenrutamiento,
  Semaforo,
  StatsAuditoria,
  StatsCongestion,
  StatsMovilidad,
  StatsPagos,
  StatsRutas,
  StatsTransporte,
  Tarifa,
  Unidad,
  Vehiculo,
  Viaje,
} from "./types";

const ahora = () => new Date().toISOString();
const enMin = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

/* ───────────── m1 · Rutas ───────────── */
export const mockNodos: Nodo[] = [
  { id: 1, codigo: "EST-NORTE", nombre: "Estación Norte", tipo: "ESTACION", corredor: "Corredor Norte-Sur", lat: -16.48, lng: -68.12, activo: true },
  { id: 2, codigo: "PAR-01", nombre: "Plaza Murillo", tipo: "PARADA", corredor: "Corredor Centro", lat: -16.495, lng: -68.133, activo: true },
  { id: 3, codigo: "EST-CENTRAL", nombre: "Estación Central", tipo: "ESTACION", corredor: "Corredor Norte-Sur", lat: -16.5, lng: -68.13, activo: true },
  { id: 4, codigo: "PAR-03", nombre: "Av. 6 de Agosto", tipo: "PARADA", corredor: "Corredor Norte-Sur", lat: -16.51, lng: -68.125, activo: true },
  { id: 5, codigo: "ZM-SOPO", nombre: "Zona Scooters Sopocachi", tipo: "ZONA_MICROMOVILIDAD", corredor: null, lat: -16.512, lng: -68.128, activo: true },
  { id: 6, codigo: "ZF-01", nombre: "Zona Financiera", tipo: "PARADA", corredor: "Corredor Sur", lat: -16.52, lng: -68.11, activo: true },
];

export const mockAristas: Arista[] = [
  { id: 1, origenId: 1, destinoId: 3, modo: "METRO", lineaCodigo: "M-ROJA", distanciaKm: 5.5, minutosBase: 11, costoBaseBs: 3, factorCo2GKm: 30, penalizacionMin: 0, activo: true },
  { id: 2, origenId: 3, destinoId: 6, modo: "SCOOTER", lineaCodigo: null, distanciaKm: 1.5, minutosBase: 5, costoBaseBs: 2, factorCo2GKm: 10, penalizacionMin: 0, activo: true },
  { id: 3, origenId: 1, destinoId: 2, modo: "BUS", lineaCodigo: "L1-NORTE", distanciaKm: 4.2, minutosBase: 14, costoBaseBs: 1.5, factorCo2GKm: 80, penalizacionMin: 3, activo: true },
  { id: 4, origenId: 2, destinoId: 6, modo: "CAMINATA", lineaCodigo: null, distanciaKm: 1.1, minutosBase: 13, costoBaseBs: 0, factorCo2GKm: 0, penalizacionMin: 0, activo: true },
];

export const mockPlanRuta: PlanificarRutaRespuesta = {
  planId: 12,
  criterio: "TIEMPO",
  opciones: [
    {
      etiqueta: "Más rápida (Multimodal)",
      modos: ["METRO", "SCOOTER"],
      tramos: [
        { origen: "Estación Norte", destino: "Estación Central", modo: "METRO", linea: "M-ROJA", minutos: 11, costoBs: 3, co2G: 165 },
        { origen: "Estación Central", destino: "Zona Financiera", modo: "SCOOTER", linea: null, minutos: 5, costoBs: 2, co2G: 15 },
      ],
      tiempoTotalMin: 16,
      costoTotalBs: 5,
      co2EmitidoG: 180,
      co2EvitadoG: 990,
    },
    {
      etiqueta: "Más económica",
      modos: ["BUS", "CAMINATA"],
      tramos: [
        { origen: "Estación Norte", destino: "Plaza Murillo", modo: "BUS", linea: "L1-NORTE", minutos: 17, costoBs: 1.5, co2G: 336 },
        { origen: "Plaza Murillo", destino: "Zona Financiera", modo: "CAMINATA", linea: null, minutos: 13, costoBs: 0, co2G: 0 },
      ],
      tiempoTotalMin: 30,
      costoTotalBs: 1.5,
      co2EmitidoG: 336,
      co2EvitadoG: 565,
    },
    {
      etiqueta: "Menor CO₂",
      modos: ["METRO", "CAMINATA"],
      tramos: [
        { origen: "Estación Norte", destino: "Estación Central", modo: "METRO", linea: "M-ROJA", minutos: 11, costoBs: 3, co2G: 165 },
        { origen: "Estación Central", destino: "Zona Financiera", modo: "CAMINATA", linea: null, minutos: 18, costoBs: 0, co2G: 0 },
      ],
      tiempoTotalMin: 29,
      costoTotalBs: 3,
      co2EmitidoG: 165,
      co2EvitadoG: 1025,
    },
  ],
};

export const mockStatsRutas: StatsRutas = {
  totalNodos: 15,
  tramosActivos: 28,
  rutasPlanificadas: 142,
  co2EvitadoTotalG: 184_300,
  porModo: [
    { modo: "BUS", cantidad: 64 },
    { modo: "METRO", cantidad: 48 },
    { modo: "SCOOTER", cantidad: 21 },
    { modo: "CAMINATA", cantidad: 9 },
  ],
};

/* ───────────── m2 · Transporte ───────────── */
export const mockVehiculos: Vehiculo[] = [
  { id: 1, codigo: "BUS-101", tipo: "BUS", lineaCodigo: "L1-NORTE", corredor: "Corredor Norte-Sur", conductor: "cond.carlos", capacidad: 80, ocupacionPct: 88, emergencia: false, rutaActual: null, activo: true },
  { id: 2, codigo: "METRO-04", tipo: "METRO", lineaCodigo: "M-ROJA", corredor: "Corredor Norte-Sur", conductor: "cond.maria", capacidad: 600, ocupacionPct: 64, emergencia: false, rutaActual: null, activo: true },
  { id: 3, codigo: "AMB-911", tipo: "AMBULANCIA", lineaCodigo: null, corredor: "Corredor Centro", conductor: "cond.luis", capacidad: 4, ocupacionPct: 50, emergencia: true, rutaActual: null, activo: true },
];

export const mockLlegadas: Llegada[] = [
  { id: 1, vehiculoId: 1, paradaCodigo: "PAR-03", horaProgramada: enMin(-7), horaReal: ahora(), retrasoMin: 7 },
  { id: 2, vehiculoId: 2, paradaCodigo: "PAR-03", horaProgramada: enMin(4), horaReal: enMin(4), retrasoMin: 0 },
];

export const mockSemaforos: Semaforo[] = [
  { id: 1, codigo: "NTCIP-INT-01", interseccion: "Av. 6 de Agosto / Aspiazu", corredor: "Corredor Norte-Sur", estado: "PRIORIDAD_ACTIVA", faseActual: "VERDE_NS", ultimoAck: ahora(), activo: true },
  { id: 2, codigo: "NTCIP-INT-02", interseccion: "Av. Arce / Belisario Salinas", corredor: "Corredor Centro", estado: "OPERATIVO", faseActual: "VERDE_EO", ultimoAck: ahora(), activo: true },
];

export const mockComandos: ComandoSemaforo[] = [
  { id: 1, semaforoId: 1, vehiculoId: 1, motivo: "BUS_RETRASADO", prioridad: 2, tipoMensaje: "EXTENDER_VERDE", faseObjetivo: "VERDE_NS", duracionSeg: 20, payloadNtcip: "SET|INT-01|VERDE_NS|20|BUS-101", bytes: 31, ackPayload: "ACK|INT-01|OK", estado: "ACK", ts: ahora() },
];

export const mockStatsTransporte: StatsTransporte = {
  vehiculosActivos: 248,
  indicePuntualidadPct: 87.4,
  ocupacionPromedioPct: 71,
  velocidadPromedioKmh: 22.5,
  flujoPorCorredor: [
    { corredor: "Norte-Sur", vehiculos: 96 },
    { corredor: "Centro", vehiculos: 74 },
    { corredor: "Sur", vehiculos: 48 },
    { corredor: "Este-Oeste", vehiculos: 30 },
  ],
  prioridadesSemaforo: 37,
};

/* ───────────── m3 · Pagos ───────────── */
export const mockMediosPago: MedioPago[] = [
  { id: 1, codigo: "NFC-8841", titular: "Ana Quispe", tipo: "NFC", saldoBs: 45.5, entidadFinanciera: "Banco Unión", activo: true },
  { id: 2, codigo: "APP-2201", titular: "Carlos Mamani", tipo: "APP", saldoBs: 12, entidadFinanciera: "BNB", activo: true },
  { id: 3, codigo: "QR-5530", titular: "Lucía Rojas", tipo: "QR", saldoBs: 2.5, entidadFinanciera: "Banco Unión", activo: true },
];

export const mockTarifas: Tarifa[] = [
  { id: 1, modo: "BUS", montoBaseBs: 1.5, version: 1, vigenteDesde: "2026-01-01T00:00:00Z", vigenteHasta: null, creadoPor: "admin.tarifas", activo: true },
  { id: 2, modo: "METRO", montoBaseBs: 3, version: 2, vigenteDesde: "2026-11-01T00:00:00Z", vigenteHasta: null, motivo: "Ajuste trimestral IPC", creadoPor: "admin.tarifas", activo: true },
  { id: 3, modo: "SCOOTER", montoBaseBs: 2, version: 1, vigenteDesde: "2026-01-01T00:00:00Z", vigenteHasta: null, creadoPor: "admin.tarifas", activo: true },
  { id: 4, modo: "BICI", montoBaseBs: 1, version: 1, vigenteDesde: "2026-01-01T00:00:00Z", vigenteHasta: null, creadoPor: "admin.tarifas", activo: true },
];

export const mockViajes: Viaje[] = [
  {
    id: 1,
    medioPagoId: 1,
    modos: ["BUS", "METRO", "SCOOTER"],
    montoBrutoBs: 6.5,
    descuentoBs: 3,
    montoCobradoBs: 3.5,
    detalleTramos: [
      { modo: "BUS", tarifaVersion: 1, brutoBs: 1.5, descuentoBs: 0, netoBs: 1.5 },
      { modo: "METRO", tarifaVersion: 2, brutoBs: 3, descuentoBs: 1.5, netoBs: 1.5 },
      { modo: "SCOOTER", tarifaVersion: 1, brutoBs: 2, descuentoBs: 1.5, netoBs: 0.5 },
    ],
    referenciaBancaria: "LIQ-20261201-0001",
    estado: "CONFIRMADA",
    ts: ahora(),
  },
];

export const mockStatsPagos: StatsPagos = {
  totalViajesPagados: 1_284,
  recaudacionTotalBs: 4_512.5,
  ahorroCiudadanosBs: 1_830,
  porMetodoPago: [
    { tipo: "NFC", cantidad: 640, recaudacionBs: 2_240 },
    { tipo: "APP", cantidad: 452, recaudacionBs: 1_580 },
    { tipo: "QR", cantidad: 192, recaudacionBs: 692.5 },
  ],
  porModo: [
    { modo: "BUS", cantidad: 702 },
    { modo: "METRO", cantidad: 410 },
    { modo: "SCOOTER", cantidad: 172 },
  ],
};

/* ───────────── m4 · Movilidad ───────────── */
export const mockUnidades: Unidad[] = [
  { id: 1, codigo: "SCT-201", tipo: "SCOOTER", proveedor: "UrbanScoot", zona: "Zona Estación Central", estado: "DISPONIBLE", bateriaPct: 82, lat: -16.5, lng: -68.13, activo: true },
  { id: 2, codigo: "SCT-202", tipo: "SCOOTER", proveedor: "UrbanScoot", zona: "Zona Sopocachi", estado: "DISPONIBLE", bateriaPct: 14, lat: -16.512, lng: -68.128, activo: true },
  { id: 3, codigo: "BIC-045", tipo: "BICI", proveedor: "EcoBici Metropolitana", zona: "Zona Estación Central", estado: "EN_USO", bateriaPct: 100, lat: -16.501, lng: -68.131, activo: true },
  { id: 4, codigo: "BIC-046", tipo: "BICI", proveedor: "EcoBici Metropolitana", zona: "Zona Financiera", estado: "DANADA", bateriaPct: 100, lat: -16.52, lng: -68.11, activo: true },
];

export const mockStatsMovilidad: StatsMovilidad = {
  totalUnidades: 320,
  disponibles: 198,
  enUso: 84,
  danadas: 12,
  reservasActivas: 26,
  usosFinalizados: 1_120,
  distanciaTotalKm: 3_410,
};

/* ───────────── m5 · Congestión ───────────── */
export const mockCorredores: Corredor[] = [
  { id: 1, codigo: "COR-NS", nombre: "Corredor Troncal Norte-Sur", capacidadVehHora: 1200, flujoActualVehHora: 1080, velocidadMediaKmh: 14, activo: true },
  { id: 2, codigo: "COR-CENTRO", nombre: "Corredor Centro", capacidadVehHora: 900, flujoActualVehHora: 520, velocidadMediaKmh: 26, activo: true },
];

export const mockPredicciones: Prediccion[] = [
  { id: 1, corredorId: 1, horizonteMin: 30, indiceCongestion: 0.9, nivel: "CRITICO", confianza: 0.89, modeloFuente: "UrbanFlow-S3-10Y-v1", validaPara: enMin(30), generadaEn: ahora() },
  { id: 2, corredorId: 2, horizonteMin: 30, indiceCongestion: 0.58, nivel: "MEDIO", confianza: 0.86, modeloFuente: "UrbanFlow-S3-10Y-v1", validaPara: enMin(30), generadaEn: ahora() },
];

export const mockReenrutamientos: Reenrutamiento[] = [
  {
    id: 1,
    correlacionId: "CORR-ORD-101",
    prediccionId: 1,
    corredorId: 1,
    vehiculoCodigo: "BUS-101",
    lineaCodigo: "L1-NORTE",
    conductor: "cond.carlos",
    motivo: "CONGESTION_PREDICHA",
    rutaAnterior: { paradas: ["PAR-01", "PAR-02", "PAR-03"] },
    rutaAlternativa: { paradas: ["PAR-01", "PAR-07", "PAR-03"] },
    tsDeteccion: ahora(),
    tsEmision: ahora(),
    tsAck: ahora(),
    slaMs: 4120,
    estado: "RECONOCIDA",
  },
];

export const mockNotificaciones: Notificacion[] = [
  { id: 1, destinoTipo: "CONDUCTOR", destinatario: "cond.carlos", lineaCodigo: "L1-NORTE", tipo: "ORDEN_RUTA", canal: "WEBSOCKET", mensaje: "Desvíe por Av. Arce: congestión crítica en Corredor Norte-Sur.", leida: false, enviadaEn: ahora() },
  { id: 2, destinoTipo: "CIUDADANO", destinatario: "USR-CIUD-104", lineaCodigo: "L1-NORTE", tipo: "ALTERNATIVA", canal: "PUSH", mensaje: "Tu bus L1 se desvía. Alternativa: Metro Línea Roja (+2 min).", leida: false, enviadaEn: ahora() },
];

export const mockStatsCongestion: StatsCongestion = {
  corredoresCriticos: 2,
  indiceCongestionPromedio: 0.62,
  totalReenrutamientos: 18,
  slaPromedioMs: 3_850,
  cumplimientoSla10sPct: 100,
  notificacionesEnviadas: 412,
};

/* ───────────── m6 · Auditoría ───────────── */
export const mockStatsAuditoria: StatsAuditoria = {
  total: 54,
  porCadena: [
    { cadena: "REENRUTAMIENTO", cantidad: 42 },
    { cadena: "TARIFA", cantidad: 12 },
  ],
  porTipo: [
    { nombre: "REENRUTAMIENTO", cantidad: 42 },
    { nombre: "CAMBIO_TARIFA", cantidad: 12 },
  ],
  integro: true,
  checkpointsCerrados: 1,
};
