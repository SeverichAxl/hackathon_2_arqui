"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bus,
  CheckCircle2,
  Clock,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Siren,
  TrafficCone,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { KpiCard } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import { api } from "@/lib/api";

interface PosicionGPS {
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

interface VehiculoApi {
  id: number;
  codigo: string;
  tipo: string;
  lineaCodigo?: string | null;
  corredor: string;
  conductor: string;
  capacidad: number;
  ocupacionPct: number;
  emergencia: boolean;
  rutaActual?: string | null;
  activo: boolean;
}

interface VehiculoUI extends VehiculoApi {
  velocidadKmh: number;
  retrasoMin: number;
  lat: number;
  lng: number;
  paradaCercana: string;
}

interface LlegadaApi {
  id: number;
  vehiculoId: number;
  paradaCodigo: string;
  horaProgramada: string;
  horaReal: string;
  retrasoMin: number;
  vehiculo?: { codigo: string; tipo: string; lineaCodigo?: string | null };
  vehiculoCodigo?: string;
  lineaCodigo?: string;
}

interface Semaforo {
  id: number;
  codigo: string;
  interseccion: string;
  corredor: string;
  estado: string;
  faseActual: string;
  ultimoAck?: string | null;
}

interface ComandoSemaforoApi {
  id: number;
  semaforoId?: number;
  vehiculoId?: number | null;
  motivo: string;
  prioridad: number;
  tipoMensaje: string;
  faseObjetivo: string;
  duracionSeg: number;
  payloadNtcip: string;
  bytes: number;
  ackPayload?: string | null;
  estado: string;
  ts: string;
  semaforo?: { codigo: string; interseccion: string };
  vehiculo?: { codigo: string; tipo: string } | null;
  semaforoCodigo?: string;
  vehiculoCodigo?: string | null;
}

const PARADAS_CONOCIDAS = ["PAR-01", "PAR-02", "PAR-03", "PAR-04"];

const MOCK_VEHICULOS: VehiculoUI[] = [
  {
    id: 1,
    codigo: "BUS-101",
    tipo: "BUS",
    lineaCodigo: "L1-NORTE",
    corredor: "Corredor Norte-Sur",
    conductor: "Carlos Mendoza",
    capacidad: 80,
    ocupacionPct: 88,
    velocidadKmh: 16.4,
    retrasoMin: 7,
    emergencia: false,
    lat: -16.4958,
    lng: -68.1335,
    paradaCercana: "PAR-01",
    rutaActual: "Troncal Av. Mariscal Santa Cruz",
    activo: true,
  },
  {
    id: 2,
    codigo: "METRO-04",
    tipo: "METRO",
    lineaCodigo: "M-ROJA",
    corredor: "Eje Central",
    conductor: "Ana Rojas",
    capacidad: 120,
    ocupacionPct: 72,
    velocidadKmh: 38.0,
    retrasoMin: 1,
    emergencia: false,
    lat: -16.4912,
    lng: -68.1445,
    paradaCercana: "PAR-02",
    rutaActual: "Línea Roja",
    activo: true,
  },
];

const MOCK_SEMAFOROS: Semaforo[] = [
  {
    id: 1,
    codigo: "NTCIP-INT-01",
    interseccion: "Av. Mariscal Santa Cruz & Colón",
    corredor: "Corredor Norte-Sur",
    estado: "OPERATIVO",
    faseActual: "VERDE_NS",
    ultimoAck: new Date().toISOString(),
  },
];

const utf8Bytes = (text: string) => new TextEncoder().encode(text).length;

const formatHora = (isoOrTime: string) => {
  if (!isoOrTime.includes("T")) return isoOrTime;
  return new Date(isoOrTime).toLocaleTimeString("es-BO");
};

export default function Modulo2Page() {
  const [vehiculos, setVehiculos] = useState<VehiculoUI[]>(MOCK_VEHICULOS);
  const [llegadas, setLlegadas] = useState<LlegadaApi[]>([]);
  const [semaforos, setSemaforos] = useState<Semaforo[]>(MOCK_SEMAFOROS);
  const [comandos, setComandos] = useState<ComandoSemaforoApi[]>([]);
  const [conectadoApi, setConectadoApi] = useState(false);
  const [loading, setLoading] = useState(false);

  // Filtros
  const [busqueda, setBusqueda] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("TODOS");
  const [paradaFiltro, setParadaFiltro] = useState("TODAS");

  // Diálogo telemetría GPS
  const [gpsOpen, setGpsOpen] = useState(false);
  const [gpsVehiculo, setGpsVehiculo] = useState<VehiculoUI | null>(null);
  const [gpsLat, setGpsLat] = useState("-16.5002");
  const [gpsLng, setGpsLng] = useState("-68.1342");
  const [gpsVelocidad, setGpsVelocidad] = useState("15");
  const [gpsRetraso, setGpsRetraso] = useState("8");
  const [gpsOcupacion, setGpsOcupacion] = useState("85");
  const [gpsParada, setGpsParada] = useState("PAR-01");
  const [gpsSemaforo, setGpsSemaforo] = useState("NTCIP-INT-01");

  // Diálogo comando NTCIP
  const [ntcipOpen, setNtcipOpen] = useState(false);
  const [ntcipSemaforo, setNtcipSemaforo] = useState<Semaforo | null>(null);
  const [ntcipMotivo, setNtcipMotivo] = useState<"EMERGENCIA" | "BUS_RETRASADO" | "OVERRIDE_OPERADOR">("EMERGENCIA");
  const [ntcipTipoMsg, setNtcipTipoMsg] = useState<"FORZAR_FASE" | "EXTENDER_VERDE" | "RESTAURAR_PLAN">("FORZAR_FASE");
  const [ntcipFase, setNtcipFase] = useState<"VERDE_NS" | "VERDE_EO" | "ROJO">("VERDE_NS");
  const [ntcipDuracion, setNtcipDuracion] = useState("30");
  const [ntcipExtra, setNtcipExtra] = useState("AMB-911");

  const cargarLlegadas = useCallback(async (parada: string) => {
    try {
      const codigos = parada === "TODAS" ? PARADAS_CONOCIDAS : [parada];
      const resultados = await Promise.all(
        codigos.map((c) => api.get<LlegadaApi[]>("m2", `/paradas/${c}/llegadas`).catch(() => [])),
      );
      const combinadas = resultados
        .flat()
        .sort((a, b) => new Date(b.horaReal).getTime() - new Date(a.horaReal).getTime());
      setLlegadas(combinadas);
    } catch {
      // ignora
    }
  }, []);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [vList, sList, cList] = await Promise.all([
        api.get<VehiculoApi[]>("m2", "/vehiculos?activo=true"),
        api.get<Semaforo[]>("m2", "/semaforos"),
        api.get<ComandoSemaforoApi[]>("m2", "/semaforos/comandos"),
      ]);

      // Enriquecer cada vehículo con su última posición GPS real
      const vehiculosConGps: VehiculoUI[] = await Promise.all(
        vList.map(async (v) => {
          try {
            const res = await fetch(`/api/m2/vehiculos/${v.id}/ultima-posicion`, { cache: "no-store" });
            if (res.ok) {
              const pos = (await res.json()) as PosicionGPS;
              return {
                ...v,
                velocidadKmh: pos.velocidadKmh,
                retrasoMin: pos.retrasoMin,
                lat: pos.lat,
                lng: pos.lng,
                paradaCercana: pos.paradaCercana ?? "PAR-01",
              };
            }
          } catch {}
          return {
            ...v,
            velocidadKmh: 0,
            retrasoMin: 0,
            lat: -16.5,
            lng: -68.133,
            paradaCercana: "PAR-01",
          };
        }),
      );

      setVehiculos(vehiculosConGps);
      setSemaforos(sList);
      setComandos(cList);
      setConectadoApi(true);
      await cargarLlegadas(paradaFiltro);
    } catch {
      setConectadoApi(false);
    } finally {
      setLoading(false);
    }
  }, [cargarLlegadas, paradaFiltro]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  useEffect(() => {
    if (conectadoApi) {
      cargarLlegadas(paradaFiltro);
    }
  }, [paradaFiltro, conectadoApi, cargarLlegadas]);

  const vehiculosFiltrados = useMemo(() => {
    return vehiculos.filter((v) => {
      const coincideTipo =
        tipoFiltro === "TODOS" ||
        (tipoFiltro === "EMERGENCIA" ? v.emergencia : v.tipo === tipoFiltro);
      const q = busqueda.trim().toLowerCase();
      const coincideQ =
        !q ||
        v.codigo.toLowerCase().includes(q) ||
        v.corredor.toLowerCase().includes(q) ||
        v.conductor.toLowerCase().includes(q);
      return coincideTipo && coincideQ;
    });
  }, [vehiculos, tipoFiltro, busqueda]);

  const payloadPreview = useMemo(() => {
    const cod = ntcipSemaforo?.codigo ?? "NTCIP-INT-01";
    const prio = ntcipMotivo === "EMERGENCIA" ? 1 : ntcipMotivo === "BUS_RETRASADO" ? 2 : 3;
    return `NTCIP|INT=${cod}|PRIO=${prio}|CMD=${ntcipTipoMsg}|FASE=${ntcipFase}|DUR=${ntcipDuracion}|${ntcipExtra}`;
  }, [ntcipSemaforo, ntcipMotivo, ntcipTipoMsg, ntcipFase, ntcipDuracion, ntcipExtra]);

  const payloadBytes = utf8Bytes(payloadPreview);
  const excede256 = payloadBytes > 256;

  const abrirTelemetria = (v: VehiculoUI) => {
    setGpsVehiculo(v);
    setGpsLat(String(v.lat));
    setGpsLng(String(v.lng));
    setGpsVelocidad(String(v.velocidadKmh || 15));
    setGpsRetraso(String(v.retrasoMin || 0));
    setGpsOcupacion(String(v.ocupacionPct));
    setGpsParada(v.paradaCercana || "PAR-01");
    setGpsOpen(true);
  };

  const enviarTelemetria = async () => {
    if (!gpsVehiculo) return;
    try {
      const resp = await api.post<{
        alertaEmitida?: boolean;
        comandoSemaforo?: ComandoSemaforoApi | null;
      }>("m2", "/telemetria/posiciones", {
        vehiculoId: gpsVehiculo.id,
        lat: Number(gpsLat) || -16.5,
        lng: Number(gpsLng) || -68.133,
        velocidadKmh: Number(gpsVelocidad) || 0,
        ocupacionPct: Math.min(100, Math.max(0, Number(gpsOcupacion) || 0)),
        retrasoMin: Math.max(0, Number(gpsRetraso) || 0),
        paradaCercana: gpsParada,
        semaforoCodigo: gpsSemaforo,
      });

      if (resp?.alertaEmitida || resp?.comandoSemaforo) {
        toast.warning(
          `Telemetría registrada: prioridad disparada en ${gpsSemaforo} (retraso/emergencia)`,
        );
      } else {
        toast.success(`Posición GPS registrada para ${gpsVehiculo.codigo}`);
      }
      setGpsOpen(false);
      await cargarDatos();
    } catch {
      // api.post ya muestra el toast de error del backend
    }
  };

  const abrirNtcip = (sem: Semaforo) => {
    setNtcipSemaforo(sem);
    setNtcipOpen(true);
  };

  const enviarComandoNtcip = async () => {
    if (!ntcipSemaforo) return;
    if (excede256) {
      toast.error(`Rechazado: el mensaje NTCIP pesa ${payloadBytes} bytes (máximo 256 bytes)`);
      return;
    }

    try {
      const cmd = await api.post<ComandoSemaforoApi>("m2", "/semaforos/prioridad", {
        semaforoId: ntcipSemaforo.id,
        motivo: ntcipMotivo,
        tipoMensaje: ntcipTipoMsg,
        faseObjetivo: ntcipFase,
        duracionSeg: Math.min(180, Math.max(5, Number(ntcipDuracion) || 30)),
        payloadExtra: ntcipExtra || undefined,
      });
      toast.success(`Comando NTCIP (${cmd.bytes} B) confirmado: ${cmd.ackPayload ?? cmd.estado}`);
      setNtcipOpen(false);
      await cargarDatos();
    } catch {
      // api.post muestra error exacto (ej. 400 si >256B)
    }
  };

  const retrasados = vehiculos.filter((v) => v.retrasoMin > 5).length;
  const puntualidadPct = vehiculos.length
    ? Math.round(((vehiculos.length - retrasados) / vehiculos.length) * 100)
    : 100;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transporte en Tiempo Real & Semáforos NTCIP"
        description="Conectado a ms-transporte (:3002): telemetría GPS time-series, llegadas exactas y prioridad NTCIP (<=256 B)."
        actions={
          <Button variant="outline" size="sm" onClick={cargarDatos} disabled={loading}>
            <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
            Sincronizar
          </Button>
        }
      />

      {conectadoApi ? (
        <Alert className="border-emerald-300 bg-emerald-50/70 text-emerald-900">
          <CheckCircle2 className="size-4 text-emerald-600" />
          <AlertTitle>Conectado a ms-modulo2 (API Real)</AlertTitle>
          <AlertDescription>
            Leyendo vehículos, posiciones GPS, llegadas y semáforos NTCIP directamente desde `/api/m2`.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="border-amber-300 bg-amber-50/70 text-amber-900">
          <Radio className="size-4 text-amber-600" />
          <AlertTitle>ms-modulo2 no responde en :3002 (vista previa)</AlertTitle>
          <AlertDescription>
            Levanta `services/ms-modulo2` (`npm run db:setup && npm run start:dev`) y presiona Sincronizar para operar en vivo.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Flota Monitoreada" value={vehiculos.length} hint="Buses, Metro y Emergencias" icon={Bus} />
        <KpiCard label="Puntualidad Actual" value={`${puntualidadPct}%`} hint="Meta operativa >= 85%" icon={Clock} />
        <KpiCard label="Unidades con Retraso > 5m" value={retrasados} hint="Disparan bus.retraso" icon={AlertTriangle} />
        <KpiCard label="Comandos NTCIP" value={comandos.length} hint="Tramas <= 256 bytes" icon={TrafficCone} />
      </div>

      <Tabs defaultValue="flota" className="space-y-4">
        <TabsList>
          <TabsTrigger value="flota">Rastreo GPS & Flota</TabsTrigger>
          <TabsTrigger value="llegadas">Llegadas Exactas por Parada ({llegadas.length})</TabsTrigger>
          <TabsTrigger value="semaforos">Semáforos Inteligentes NTCIP ({semaforos.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="flota" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Telemetría GPS de Flota en Vivo</CardTitle>
                  <CardDescription>Envía una posición GPS real a `POST /telemetria/posiciones`.</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-56">
                    <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar código, corredor..."
                      className="pl-8"
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                    />
                  </div>
                  <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODOS">Todos</SelectItem>
                      <SelectItem value="BUS">Bus</SelectItem>
                      <SelectItem value="METRO">Metro</SelectItem>
                      <SelectItem value="EMERGENCIA">Emergencias</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vehículo / Línea</TableHead>
                    <TableHead>Corredor & Conductor</TableHead>
                    <TableHead>Última Posición GPS</TableHead>
                    <TableHead>Velocidad / Ocup.</TableHead>
                    <TableHead>Estado / Retraso</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vehiculosFiltrados.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {v.emergencia ? <Siren className="size-4 text-destructive" /> : <Bus className="size-4 text-primary" />}
                          <div>
                            <p className="font-semibold">{v.codigo}</p>
                            <p className="text-xs text-muted-foreground">
                              {v.tipo} {v.lineaCodigo ? `· ${v.lineaCodigo}` : "· PRIORIDAD 1"}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm font-medium">{v.corredor}</p>
                        <p className="text-xs text-muted-foreground">{v.conductor}</p>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        <div className="flex items-center gap-1">
                          <MapPin className="size-3.5 text-primary" />
                          {v.lat.toFixed(4)}, {v.lng.toFixed(4)}
                        </div>
                        <span className="text-[11px] text-muted-foreground">Parada: {v.paradaCercana}</span>
                      </TableCell>
                      <TableCell className="text-sm">
                        <span className="font-medium">{v.velocidadKmh} km/h</span>
                        <p className="text-xs text-muted-foreground">Ocupación {v.ocupacionPct}%</p>
                      </TableCell>
                      <TableCell>
                        {v.emergencia ? (
                          <Badge variant="destructive">EMERGENCIA</Badge>
                        ) : v.retrasoMin > 5 ? (
                          <Badge variant="destructive">Retraso +{v.retrasoMin} min</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">
                            A tiempo ({v.retrasoMin}m)
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => abrirTelemetria(v)}>
                          <Radio className="mr-1.5 size-3.5" />
                          Enviar GPS
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="llegadas" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Llegadas Exactas Medidas por GPS</CardTitle>
                  <CardDescription>Consultado en `GET /paradas/:codigo/llegadas`.</CardDescription>
                </div>
                <Select value={paradaFiltro} onValueChange={setParadaFiltro}>
                  <SelectTrigger className="w-52">
                    <SelectValue placeholder="Filtrar parada" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODAS">Todas las paradas</SelectItem>
                    {PARADAS_CONOCIDAS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parada</TableHead>
                    <TableHead>Vehículo / Línea</TableHead>
                    <TableHead>Hora Programada</TableHead>
                    <TableHead>Llegada Real (GPS)</TableHead>
                    <TableHead>Desviación</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {llegadas.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">{l.paradaCodigo}</TableCell>
                      <TableCell>
                        {l.vehiculo?.codigo ?? l.vehiculoCodigo ?? `#${l.vehiculoId}`}{" "}
                        <span className="text-xs text-muted-foreground">
                          ({l.vehiculo?.lineaCodigo ?? l.lineaCodigo ?? "N/A"})
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{formatHora(l.horaProgramada)}</TableCell>
                      <TableCell className="font-mono text-xs font-semibold">{formatHora(l.horaReal)}</TableCell>
                      <TableCell>
                        <Badge variant={l.retrasoMin > 5 ? "destructive" : "secondary"}>+{l.retrasoMin} min</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {llegadas.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                        Sin llegadas registradas para esta parada.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="semaforos" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {semaforos.map((s) => (
              <Card key={s.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-sm font-semibold">{s.codigo}</CardTitle>
                      <CardDescription className="text-xs">{s.interseccion}</CardDescription>
                    </div>
                    <Badge variant={s.estado === "PRIORIDAD_ACTIVA" ? "default" : "secondary"}>{s.estado}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Fase actual:</span>
                    <span className="font-mono font-semibold">{s.faseActual}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Último ACK:</span>
                    <span>{s.ultimoAck ? new Date(s.ultimoAck).toLocaleTimeString("es-BO") : "—"}</span>
                  </div>
                  <Button size="sm" className="w-full" onClick={() => abrirNtcip(s)}>
                    <Send className="mr-2 size-3.5" />
                    Enviar Prioridad NTCIP
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Historial Bidireccional NTCIP (Máx. 256 Bytes)</CardTitle>
              <CardDescription>Arbitraje automático: EMERGENCIA (P1) reemplaza BUS_RETRASADO (P2).</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Semáforo</TableHead>
                    <TableHead>Motivo / Prio</TableHead>
                    <TableHead>Trama Enviada</TableHead>
                    <TableHead>Bytes</TableHead>
                    <TableHead>ACK Recibido</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {comandos.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {c.semaforo?.codigo ?? c.semaforoCodigo ?? `#${c.semaforoId}`}
                      </TableCell>
                      <TableCell className="text-xs">
                        <Badge variant={c.prioridad === 1 ? "destructive" : "outline"}>
                          P{c.prioridad} · {c.motivo}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[240px] truncate font-mono text-[11px]">{c.payloadNtcip}</TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-primary">{c.bytes} / 256 B</TableCell>
                      <TableCell className="max-w-[180px] truncate font-mono text-[11px] text-muted-foreground">
                        {c.ackPayload ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.estado === "REEMPLAZADO" ? "secondary" : "default"}>{c.estado}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogo Telemetría GPS */}
      <Dialog open={gpsOpen} onOpenChange={setGpsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ingestar Telemetría GPS – {gpsVehiculo?.codigo}</DialogTitle>
            <DialogDescription>
              Envía a `POST /api/m2/telemetria/posiciones`. Si retraso &gt; 5 min o emergencia, dispara prioridad.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Latitud</Label>
                <Input type="number" step="0.0001" value={gpsLat} onChange={(e) => setGpsLat(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>Longitud</Label>
                <Input type="number" step="0.0001" value={gpsLng} onChange={(e) => setGpsLng(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5">
                <Label>Velocidad (km/h)</Label>
                <Input type="number" value={gpsVelocidad} onChange={(e) => setGpsVelocidad(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>Retraso (min)</Label>
                <Input type="number" value={gpsRetraso} onChange={(e) => setGpsRetraso(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>Ocupación (%)</Label>
                <Input type="number" value={gpsOcupacion} onChange={(e) => setGpsOcupacion(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Parada Cercana</Label>
                <Select value={gpsParada} onValueChange={setGpsParada}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PARADAS_CONOCIDAS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Semáforo próximo</Label>
                <Select value={gpsSemaforo} onValueChange={setGpsSemaforo}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {semaforos.map((s) => (
                      <SelectItem key={s.id} value={s.codigo}>
                        {s.codigo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGpsOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={enviarTelemetria}>Enviar Posición GPS</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialogo Comando NTCIP */}
      <Dialog open={ntcipOpen} onOpenChange={setNtcipOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Comando de Prioridad NTCIP – {ntcipSemaforo?.codigo}</DialogTitle>
            <DialogDescription>
              Envía a `POST /api/m2/semaforos/prioridad` (máximo 256 bytes).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Motivo (Arbitraje)</Label>
                <Select value={ntcipMotivo} onValueChange={(v) => setNtcipMotivo(v as typeof ntcipMotivo)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EMERGENCIA">EMERGENCIA (Prioridad 1)</SelectItem>
                    <SelectItem value="BUS_RETRASADO">BUS_RETRASADO (Prioridad 2)</SelectItem>
                    <SelectItem value="OVERRIDE_OPERADOR">OVERRIDE_OPERADOR (Prioridad 3)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Tipo de Mensaje</Label>
                <Select value={ntcipTipoMsg} onValueChange={(v) => setNtcipTipoMsg(v as typeof ntcipTipoMsg)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FORZAR_FASE">FORZAR_FASE</SelectItem>
                    <SelectItem value="EXTENDER_VERDE">EXTENDER_VERDE</SelectItem>
                    <SelectItem value="RESTAURAR_PLAN">RESTAURAR_PLAN</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Fase Objetivo</Label>
                <Select value={ntcipFase} onValueChange={(v) => setNtcipFase(v as typeof ntcipFase)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VERDE_NS">VERDE_NS</SelectItem>
                    <SelectItem value="VERDE_EO">VERDE_EO</SelectItem>
                    <SelectItem value="ROJO">ROJO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Duración (5..180 seg)</Label>
                <Input type="number" min={5} max={180} value={ntcipDuracion} onChange={(e) => setNtcipDuracion(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Payload adicional</Label>
              <Input value={ntcipExtra} onChange={(e) => setNtcipExtra(e.target.value)} placeholder="Ej. AMB-911" />
            </div>
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <Label>Tamaño estimado trama NTCIP</Label>
                <span className={`font-mono text-xs font-semibold ${excede256 ? "text-destructive" : "text-primary"}`}>
                  {payloadBytes} / 256 bytes
                </span>
              </div>
              <Textarea rows={2} readOnly value={payloadPreview} className="font-mono text-xs" />
              {excede256 && (
                <p className="flex items-center gap-1 text-xs font-medium text-destructive">
                  <ShieldAlert className="size-3.5" />
                  Supera el límite de 256 bytes de la red 4G privada.
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNtcipOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={enviarComandoNtcip} disabled={excede256}>
              Enviar Trama NTCIP
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
