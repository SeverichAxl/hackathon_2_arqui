/**
 * Modelo de datos del front – UrbanFlow.
 * Tipos alineados 1:1 con contracts/modulo1..6.md (los EventoAuditoria / VerificacionIntegridad viven en api.ts).
 * Compartido entre Luciana (m1, m3, m6, Dashboard) y Axl (m2, m4, m5): avisar antes de cambiar un tipo.
 */

/* ───────────── Comunes ───────────── */
export type ModoTransporte = "BUS" | "METRO" | "SCOOTER" | "BICI" | "CARPOOL" | "CAMINATA";
export type CriterioRuta = "TIEMPO" | "COSTO" | "CO2";
export interface Conteo {
  nombre: string;
  cantidad: number;
}

/* ───────────── m1 · ms-rutas ───────────── */
export type TipoNodo = "PARADA" | "ESTACION" | "INTERSECCION" | "ZONA_MICROMOVILIDAD";

export interface Nodo {
  id: number;
  codigo: string;
  nombre: string;
  tipo: TipoNodo;
  corredor?: string | null;
  lat: number;
  lng: number;
  activo: boolean;
}

export interface Arista {
  id: number;
  origenId: number;
  destinoId: number;
  origen?: Nodo;
  destino?: Nodo;
  modo: ModoTransporte;
  lineaCodigo?: string | null;
  distanciaKm: number;
  minutosBase: number;
  costoBaseBs: number;
  factorCo2GKm: number;
  penalizacionMin: number;
  activo: boolean;
}

export interface TramoRuta {
  aristaId?: number;
  origenId?: number;
  destinoId?: number;
  distanciaKm?: number;
  origen: string;
  destino: string;
  modo: ModoTransporte;
  linea: string | null;
  minutos: number;
  costoBs: number;
  co2G: number;
}

export interface OpcionRuta {
  etiqueta: string;
  modos: ModoTransporte[];
  tramos: TramoRuta[];
  tiempoTotalMin: number;
  costoTotalBs: number;
  co2EmitidoG: number;
  co2EvitadoG: number;
}

export interface PlanificarRutaDto {
  origenId: number;
  destinoId: number;
  criterio: CriterioRuta;
  ciudadanoRef?: string;
}

export interface PlanificarRutaRespuesta {
  planId: number;
  criterio: CriterioRuta;
  opciones: OpcionRuta[];
}

export interface PlanRuta {
  id: number;
  origenId: number;
  destinoId: number;
  criterio: CriterioRuta;
  estado: "PLANIFICADO" | "ACTIVO" | "FINALIZADO";
  ciudadanoRef?: string | null;
  modosUsados: ModoTransporte[];
  tiempoTotalMin: number;
  costoTotalBs: number;
  co2EmitidoG: number;
  co2EvitadoG: number;
  ubicacionPurgadaEn?: string | null;
  createdAt: string;
}

export interface StatsRutas {
  totalNodos: number;
  tramosActivos: number;
  rutasPlanificadas: number;
  co2EvitadoTotalG: number;
  /** ms-rutas devuelve { modo, cantidad } (viajes finalizados por modo) */
  porModo: { modo: ModoTransporte; cantidad: number }[];
}

/* ───────────── m2 · ms-transporte ───────────── */
export type TipoVehiculo = "BUS" | "METRO" | "AMBULANCIA" | "BOMBEROS" | "POLICIA";

export interface Vehiculo {
  id: number;
  codigo: string;
  tipo: TipoVehiculo;
  lineaCodigo?: string | null;
  corredor: string;
  conductor: string;
  capacidad: number;
  ocupacionPct: number;
  emergencia: boolean;
  rutaActual?: string | null;
  activo: boolean;
}

export interface PosicionGPS {
  id: number;
  vehiculoId: number;
  lat: number;
  lng: number;
  velocidadKmh: number;
  ocupacionPct?: number | null;
  retrasoMin: number;
  paradaCercana?: string | null;
  ts: string;
}

export interface Llegada {
  id: number;
  vehiculoId: number;
  vehiculo?: Vehiculo;
  paradaCodigo: string;
  horaProgramada: string;
  horaReal: string;
  retrasoMin: number;
}

export interface Semaforo {
  id: number;
  codigo: string;
  interseccion: string;
  corredor: string;
  estado: "OPERATIVO" | "PRIORIDAD_ACTIVA" | "FALLA" | "MANUAL";
  faseActual: "VERDE_NS" | "VERDE_EO" | "ROJO";
  ultimoAck?: string | null;
  activo: boolean;
}

export interface ComandoSemaforo {
  id: number;
  semaforoId: number;
  vehiculoId?: number | null;
  motivo: "EMERGENCIA" | "BUS_RETRASADO" | "OVERRIDE_OPERADOR";
  prioridad: 1 | 2;
  tipoMensaje: "FORZAR_FASE" | "EXTENDER_VERDE" | "RESTAURAR_PLAN";
  faseObjetivo: string;
  duracionSeg: number;
  payloadNtcip: string;
  bytes: number;
  ackPayload?: string | null;
  estado: "ACK" | "ENVIADO" | "REEMPLAZADO" | "RECHAZADO";
  ts: string;
}

export interface StatsTransporte {
  vehiculosActivos: number;
  indicePuntualidadPct: number;
  ocupacionPromedioPct: number;
  velocidadPromedioKmh: number;
  flujoPorCorredor: { corredor: string; vehiculos: number }[];
  prioridadesSemaforo: number;
}

/* ───────────── m3 · ms-pagos ───────────── */
export type TipoMedioPago = "NFC" | "APP" | "QR";

export interface MedioPago {
  id: number;
  codigo: string;
  titular: string;
  tipo: TipoMedioPago;
  saldoBs: number | string;
  entidadFinanciera?: string | null;
  activo: boolean;
}

export interface Tarifa {
  id: number;
  modo: Exclude<ModoTransporte, "CAMINATA">;
  montoBaseBs: number | string;
  version: number;
  vigenteDesde: string;
  vigenteHasta?: string | null;
  motivo?: string | null;
  creadoPor: string;
  activo: boolean;
}

export interface CargoTramo {
  orden?: number;
  descuentoPct?: number;
  modo: ModoTransporte;
  tarifaVersion: number;
  brutoBs: number;
  descuentoBs: number;
  netoBs: number;
}

export interface Viaje {
  id: number;
  medioPagoId: number;
  modos: ModoTransporte[];
  montoBrutoBs: number | string;
  descuentoBs: number | string;
  montoCobradoBs: number | string;
  detalleTramos: CargoTramo[];
  referenciaBancaria: string;
  estado: "CONFIRMADA" | "RECHAZADA";
  ts: string;
}

export interface Recarga {
  id: number;
  medioPagoId: number;
  montoBs: number | string;
  entidadFinanciera?: string | null;
  ts: string;
}

export interface StatsPagos {
  totalViajesPagados: number;
  recaudacionTotalBs: number;
  ahorroCiudadanosBs: number;
  porMetodoPago: { tipo: TipoMedioPago; cantidad: number; recaudacionBs: number }[];
  porModo: { modo: ModoTransporte; cantidad: number }[];
}

/* ───────────── m4 · ms-movilidad ───────────── */
export type EstadoUnidad = "DISPONIBLE" | "RESERVADA" | "EN_USO" | "DANADA";

export interface Unidad {
  id: number;
  codigo: string;
  tipo: "SCOOTER" | "BICI" | "CARPOOLING";
  proveedor: string;
  zona: string;
  estado: EstadoUnidad;
  bateriaPct: number;
  lat: number;
  lng: number;
  activo: boolean;
}

export interface Reserva {
  id: number;
  unidadId: number;
  unidad?: Unidad;
  usuario: string;
  metodoDesbloqueo?: "QR" | "APP" | null;
  estado: "ACTIVA" | "EN_USO" | "FINALIZADA" | "EXPIRADA" | "CANCELADA";
  creadaEn: string;
  expiraEn: string;
  desbloqueadaEn?: string | null;
  finalizadaEn?: string | null;
  distanciaM?: number | null;
  ubicacionUsuarioPurgada: boolean;
}

export interface ReporteDanio {
  id: number;
  unidadId: number;
  reportadoPor: string;
  descripcion: string;
  severidad: "BAJA" | "MEDIA" | "ALTA" | "CRITICA";
  estado: "ABIERTO" | "EN_REPARACION" | "CERRADO";
  ts: string;
}

export interface StatsMovilidad {
  totalUnidades: number;
  disponibles: number;
  enUso: number;
  danadas: number;
  reservasActivas: number;
  usosFinalizados: number;
  distanciaTotalKm: number;
}

/* ───────────── m5 · ms-congestion ───────────── */
export type NivelCongestion = "BAJO" | "MEDIO" | "ALTO" | "CRITICO";

export interface Corredor {
  id: number;
  codigo: string;
  nombre: string;
  capacidadVehHora: number;
  flujoActualVehHora: number;
  velocidadMediaKmh: number;
  activo: boolean;
}

export interface Prediccion {
  id: number;
  corredorId: number;
  corredor?: Corredor;
  horizonteMin: number;
  indiceCongestion: number;
  nivel: NivelCongestion;
  confianza: number;
  modeloFuente: string;
  validaPara: string;
  generadaEn: string;
}

export interface Reenrutamiento {
  id: number;
  correlacionId: string;
  prediccionId?: number | null;
  corredorId: number;
  vehiculoCodigo: string;
  lineaCodigo: string;
  conductor: string;
  motivo: "CONGESTION_PREDICHA" | "RETRASO" | "EMERGENCIA";
  rutaAnterior: unknown;
  rutaAlternativa: unknown;
  tsDeteccion: string;
  tsEmision: string;
  tsAck?: string | null;
  slaMs: number;
  estado: "EMITIDA" | "RECONOCIDA" | "FALLIDA";
}

export interface Notificacion {
  id: number;
  destinoTipo: "CONDUCTOR" | "CIUDADANO";
  destinatario: string;
  lineaCodigo?: string | null;
  tipo: "ORDEN_RUTA" | "INTERRUPCION" | "DESVIO" | "ALTERNATIVA";
  canal: "WEBSOCKET" | "PUSH";
  mensaje: string;
  leida: boolean;
  enviadaEn: string;
}

export interface StatsCongestion {
  corredoresCriticos: number;
  indiceCongestionPromedio: number;
  totalReenrutamientos: number;
  slaPromedioMs: number;
  cumplimientoSla10sPct: number;
  notificacionesEnviadas: number;
}

/* ───────────── m6 · ms-auditoria ───────────── */
export interface StatsAuditoria {
  total: number;
  porCadena: { cadena: string; cantidad: number }[];
  porTipo?: Conteo[];
  integro: boolean;
  checkpointsCerrados: number;
}
