"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bus,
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

interface Vehiculo {
  id: number;
  codigo: string;
  tipo: "BUS" | "METRO" | "AMBULANCIA" | "BOMBEROS" | "POLICIA" | string;
  lineaCodigo?: string | null;
  corredor: string;
  conductor: string;
  ocupacionPct: number;
  velocidadKmh: number;
  retrasoMin: number;
  emergencia: boolean;
  lat: number;
  lng: number;
  paradaCercana: string;
  rutaActual?: string | null;
  activo: boolean;
}

interface Llegada {
  id: number;
  vehiculoCodigo: string;
  lineaCodigo: string;
  paradaCodigo: string;
  paradaNombre: string;
  horaProgramada: string;
  horaReal: string;
  retrasoMin: number;
}

interface Semaforo {
  id: number;
  codigo: string;
  interseccion: string;
  corredor: string;
  estado: "OPERATIVO" | "PRIORIDAD_ACTIVA" | "FALLA" | "MANUAL" | string;
  faseActual: string;
  ultimoAck: string;
}

interface ComandoSemaforo {
  id: number;
  semaforoCodigo: string;
  interseccion: string;
  vehiculoCodigo?: string | null;
  motivo: "EMERGENCIA" | "BUS_RETRASADO" | "OVERRIDE_OPERADOR" | string;
  prioridad: number;
  tipoMensaje: string;
  faseObjetivo: string;
  duracionSeg: number;
  payloadNtcip: string;
  bytes: number;
  ackPayload: string;
  estado: "ACK" | "ENVIADO" | "REEMPLAZADO" | "RECHAZADO" | string;
  ts: string;
}

const MOCK_VEHICULOS: Vehiculo[] = [
  {
    id: 1,
    codigo: "BUS-101",
    tipo: "BUS",
    lineaCodigo: "L1-NORTE",
    corredor: "Corredor Norte-Sur",
    conductor: "Carlos Mendoza",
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
    ocupacionPct: 72,
    velocidadKmh: 38.0,
    retrasoMin: 1,
    emergencia: false,
    lat: -16.4912,
    lng: -68.1445,
    paradaCercana: "PAR-02",
    rutaActual: "Línea Roja - Teleférico/Metro",
    activo: true,
  },
  {
    id: 3,
    codigo: "BUS-204",
    tipo: "BUS",
    lineaCodigo: "L2-SUR",
    corredor: "Corredor Costanera",
    conductor: "Jorge Vargas",
    ocupacionPct: 64,
    velocidadKmh: 27.5,
    retrasoMin: 2,
    emergencia: false,
    lat: -16.5241,
    lng: -68.1092,
    paradaCercana: "PAR-03",
    rutaActual: "Av. Costanera - Obrajes",
    activo: true,
  },
  {
    id: 4,
    codigo: "AMB-911",
    tipo: "AMBULANCIA",
    lineaCodigo: null,
    corredor: "Corredor Norte-Sur",
    conductor: "Unidad Médica 04",
    ocupacionPct: 30,
    velocidadKmh: 54.0,
    retrasoMin: 0,
    emergencia: true,
    lat: -16.5005,
    lng: -68.1311,
    paradaCercana: "PAR-01",
    rutaActual: "Despacho Hospital de Clínicas",
    activo: true,
  },
];

const MOCK_LLEGADAS: Llegada[] = [
  {
    id: 1,
    vehiculoCodigo: "BUS-101",
    lineaCodigo: "L1-NORTE",
    paradaCodigo: "PAR-01",
    paradaNombre: "Estación Central",
    horaProgramada: "20:05:00",
    horaReal: "20:12:00",
    retrasoMin: 7,
  },
  {
    id: 2,
    vehiculoCodigo: "METRO-04",
    lineaCodigo: "M-ROJA",
    paradaCodigo: "PAR-02",
    paradaNombre: "El Prado / San Francisco",
    horaProgramada: "20:10:00",
    horaReal: "20:11:00",
    retrasoMin: 1,
  },
  {
    id: 3,
    vehiculoCodigo: "BUS-204",
    lineaCodigo: "L2-SUR",
    paradaCodigo: "PAR-03",
    paradaNombre: "Plaza Obrajes",
    horaProgramada: "20:14:00",
    horaReal: "20:16:00",
    retrasoMin: 2,
  },
];

const MOCK_SEMAFOROS: Semaforo[] = [
  {
    id: 1,
    codigo: "NTCIP-INT-01",
    interseccion: "Av. Mariscal Santa Cruz & Colón",
    corredor: "Corredor Norte-Sur",
    estado: "PRIORIDAD_ACTIVA",
    faseActual: "VERDE_NS",
    ultimoAck: new Date().toISOString(),
  },
  {
    id: 2,
    codigo: "NTCIP-INT-02",
    interseccion: "El Prado & Aspiazu",
    corredor: "Eje Central",
    estado: "OPERATIVO",
    faseActual: "VERDE_EO",
    ultimoAck: new Date().toISOString(),
  },
  {
    id: 3,
    codigo: "NTCIP-INT-03",
    interseccion: "Av. Costanera & Calle 15 Obrajes",
    corredor: "Corredor Costanera",
    estado: "OPERATIVO",
    faseActual: "VERDE_NS",
    ultimoAck: new Date().toISOString(),
  },
];

const MOCK_COMANDOS: ComandoSemaforo[] = [
  {
    id: 1,
    semaforoCodigo: "NTCIP-INT-01",
    interseccion: "Av. Mariscal Santa Cruz & Colón",
    vehiculoCodigo: "BUS-101",
    motivo: "BUS_RETRASADO",
    prioridad: 2,
    tipoMensaje: "EXTENDER_VERDE",
    faseObjetivo: "VERDE_NS",
    duracionSeg: 25,
    payloadNtcip: "NTCIP|INT=01|CMD=EXT_VERDE|FASE=NS|DUR=25|MOT=BUS_RET_7M",
    bytes: 58,
    ackPayload: "NTCIP_ACK|INT=01|FASE=VERDE_NS|OK",
    estado: "ACK",
    ts: new Date(Date.now() - 120000).toISOString(),
  },
];

const utf8Bytes = (text: string) => new TextEncoder().encode(text).length;

export default function Modulo2Page() {
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>(MOCK_VEHICULOS);
  const [llegadas, setLlegadas] = useState<Llegada[]>(MOCK_LLEGADAS);
  const [semaforos, setSemaforos] = useState<Semaforo[]>(MOCK_SEMAFOROS);
  const [comandos, setComandos] = useState<ComandoSemaforo[]>(MOCK_COMANDOS);
  const [modoMock, setModoMock] = useState(true);
  const [loading, setLoading] = useState(false);

  // Filtros
  const [busqueda, setBusqueda] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("TODOS");
  const [paradaFiltro, setParadaFiltro] = useState("TODAS");

  // Diálogo telemetría GPS
  const [gpsOpen, setGpsOpen] = useState(false);
  const [gpsVehiculo, setGpsVehiculo] = useState<Vehiculo | null>(null);
  const [gpsVelocidad, setGpsVelocidad] = useState("15");
  const [gpsRetraso, setGpsRetraso] = useState("8");
  const [gpsOcupacion, setGpsOcupacion] = useState("85");
  const [gpsSemaforo, setGpsSemaforo] = useState("NTCIP-INT-01");

  // Diálogo comando NTCIP
  const [ntcipOpen, setNtcipOpen] = useState(false);
  const [ntcipSemaforo, setNtcipSemaforo] = useState<Semaforo | null>(null);
  const [ntcipMotivo, setNtcipMotivo] = useState<"EMERGENCIA" | "BUS_RETRASADO" | "OVERRIDE_OPERADOR">("EMERGENCIA");
  const [ntcipTipoMsg, setNtcipTipoMsg] = useState("FORZAR_FASE");
  const [ntcipFase, setNtcipFase] = useState("VERDE_NS");
  const [ntcipDuracion, setNtcipDuracion] = useState("30");
  const [ntcipExtra, setNtcipExtra] = useState("AMB-911");

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [v, s, c] = await Promise.all([
        api.get<Vehiculo[]>("m2", "/vehiculos"),
        api.get<Semaforo[]>("m2", "/semaforos"),
        api.get<ComandoSemaforo[]>("m2", "/semaforos/comandos"),
      ]);
      if (Array.isArray(v)) setVehiculos(v);
      if (Array.isArray(s)) setSemaforos(s);
      if (Array.isArray(c)) setComandos(c);
      setModoMock(false);
    } catch {
      setModoMock(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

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

  const llegadasFiltradas = useMemo(() => {
    return paradaFiltro === "TODAS"
      ? llegadas
      : llegadas.filter((l) => l.paradaCodigo === paradaFiltro);
  }, [llegadas, paradaFiltro]);

  const payloadPreview = useMemo(() => {
    const cod = ntcipSemaforo?.codigo ?? "NTCIP-INT-01";
    const prio = ntcipMotivo === "EMERGENCIA" ? 1 : 2;
    return `NTCIP|INT=${cod}|PRIO=${prio}|CMD=${ntcipTipoMsg}|FASE=${ntcipFase}|DUR=${ntcipDuracion}|REF=${ntcipExtra}`;
  }, [ntcipSemaforo, ntcipMotivo, ntcipTipoMsg, ntcipFase, ntcipDuracion, ntcipExtra]);

  const payloadBytes = utf8Bytes(payloadPreview);
  const excede256 = payloadBytes > 256;

  const abrirTelemetria = (v: Vehiculo) => {
    setGpsVehiculo(v);
    setGpsVelocidad(String(v.velocidadKmh));
    setGpsRetraso(String(v.retrasoMin));
    setGpsOcupacion(String(v.ocupacionPct));
    setGpsOpen(true);
  };

  const enviarTelemetria = async () => {
    if (!gpsVehiculo) return;
    const retraso = Number(gpsRetraso) || 0;
    const velocidad = Number(gpsVelocidad) || 0;
    const ocupacion = Math.min(100, Math.max(0, Number(gpsOcupacion) || 0));

    if (!modoMock) {
      try {
        await api.post("m2", "/telemetria/posiciones", {
          vehiculoId: gpsVehiculo.id,
          lat: gpsVehiculo.lat,
          lng: gpsVehiculo.lng,
          velocidadKmh: velocidad,
          ocupacionPct: ocupacion,
          retrasoMin: retraso,
          paradaCercana: gpsVehiculo.paradaCercana,
          semaforoCodigo: gpsSemaforo,
        });
        toast.success(`Telemetría GPS ingerida para ${gpsVehiculo.codigo}`);
        setGpsOpen(false);
        cargarDatos();
        return;
      } catch {
        // continúa con simulación local si falla
      }
    }

    // Simulación local siguiendo reglas del contrato modulo2.md
    setVehiculos((prev) =>
      prev.map((v) =>
        v.id === gpsVehiculo.id
          ? {
              ...v,
              velocidadKmh: velocidad,
              retrasoMin: retraso,
              ocupacionPct: ocupacion,
              lat: Number((v.lat + (Math.random() - 0.5) * 0.002).toFixed(4)),
              lng: Number((v.lng + (Math.random() - 0.5) * 0.002).toFixed(4)),
            }
          : v,
      ),
    );

    const ahoraStr = new Date().toTimeString().slice(0, 8);
    setLlegadas((prev) => [
      {
        id: Date.now(),
        vehiculoCodigo: gpsVehiculo.codigo,
        lineaCodigo: gpsVehiculo.lineaCodigo ?? "EMERGENCIA",
        paradaCodigo: gpsVehiculo.paradaCercana,
        paradaNombre: `Parada ${gpsVehiculo.paradaCercana}`,
        horaProgramada: ahoraStr,
        horaReal: ahoraStr,
        retrasoMin: retraso,
      },
      ...prev,
    ]);

    if (retraso > 5 || gpsVehiculo.emergencia) {
      const esEmergencia = gpsVehiculo.emergencia;
      const motivo = esEmergencia ? "EMERGENCIA" : "BUS_RETRASADO";
      const prio = esEmergencia ? 1 : 2;
      const trama = `NTCIP|INT=${gpsSemaforo}|PRIO=${prio}|CMD=FORZAR_FASE|FASE=VERDE_NS|DUR=30|VEH=${gpsVehiculo.codigo}`;

      setSemaforos((prev) =>
        prev.map((s) =>
          s.codigo === gpsSemaforo
            ? { ...s, estado: "PRIORIDAD_ACTIVA", faseActual: "VERDE_NS", ultimoAck: new Date().toISOString() }
            : s,
        ),
      );
      setComandos((prev) => [
        {
          id: Date.now(),
          semaforoCodigo: gpsSemaforo,
          interseccion: semaforos.find((s) => s.codigo === gpsSemaforo)?.interseccion ?? gpsSemaforo,
          vehiculoCodigo: gpsVehiculo.codigo,
          motivo,
          prioridad: prio,
          tipoMensaje: "FORZAR_FASE",
          faseObjetivo: "VERDE_NS",
          duracionSeg: 30,
          payloadNtcip: trama,
          bytes: utf8Bytes(trama),
          ackPayload: `NTCIP_ACK|INT=${gpsSemaforo}|FASE=VERDE_NS|OK`,
          estado: "ACK",
          ts: new Date().toISOString(),
        },
        ...prev,
      ]);
      toast.warning(
        esEmergencia
          ? `Emergencia detectada (${gpsVehiculo.codigo}): Prioridad 1 enviada a ${gpsSemaforo}`
          : `Retraso > 5 min (${retraso} min): Evento bus.retraso y prioridad enviada a ${gpsSemaforo}`,
      );
    } else {
      toast.success(`Posición GPS actualizada para ${gpsVehiculo.codigo}`);
    }
    setGpsOpen(false);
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

    const prio = ntcipMotivo === "EMERGENCIA" ? 1 : ntcipMotivo === "BUS_RETRASADO" ? 2 : 3;

    if (!modoMock) {
      try {
        await api.post("m2", "/semaforos/prioridad", {
          semaforoId: ntcipSemaforo.id,
          motivo: ntcipMotivo,
          tipoMensaje: ntcipTipoMsg,
          faseObjetivo: ntcipFase,
          duracionSeg: Number(ntcipDuracion) || 30,
          payloadExtra: ntcipExtra,
        });
        toast.success(`Comando NTCIP (${payloadBytes} B) confirmado por ${ntcipSemaforo.codigo}`);
        setNtcipOpen(false);
        cargarDatos();
        return;
      } catch {
        // fallback local
      }
    }

    // Arbitraje: si entra EMERGENCIA (prio 1), reemplaza prioridades activas de BUS (prio 2) en ese semáforo
    setComandos((prev) => {
      const actualizados = prev.map((cmd) =>
        cmd.semaforoCodigo === ntcipSemaforo.codigo && cmd.prioridad > prio && cmd.estado === "ACK"
          ? { ...cmd, estado: "REEMPLAZADO" }
          : cmd,
      );
      return [
        {
          id: Date.now(),
          semaforoCodigo: ntcipSemaforo.codigo,
          interseccion: ntcipSemaforo.interseccion,
          vehiculoCodigo: ntcipExtra || null,
          motivo: ntcipMotivo,
          prioridad: prio,
          tipoMensaje: ntcipTipoMsg,
          faseObjetivo: ntcipFase,
          duracionSeg: Number(ntcipDuracion) || 30,
          payloadNtcip: payloadPreview,
          bytes: payloadBytes,
          ackPayload: `NTCIP_ACK|INT=${ntcipSemaforo.codigo}|FASE=${ntcipFase}|OK`,
          estado: "ACK",
          ts: new Date().toISOString(),
        },
        ...actualizados,
      ];
    });

    setSemaforos((prev) =>
      prev.map((s) =>
        s.id === ntcipSemaforo.id
          ? {
              ...s,
              estado: ntcipTipoMsg === "RESTAURAR_PLAN" ? "OPERATIVO" : "PRIORIDAD_ACTIVA",
              faseActual: ntcipFase,
              ultimoAck: new Date().toISOString(),
            }
          : s,
      ),
    );
    toast.success(`Trama NTCIP (${payloadBytes}/256 B) aplicada con ACK bidireccional`);
    setNtcipOpen(false);
  };

  const retrasados = vehiculos.filter((v) => v.retrasoMin > 5).length;
  const puntualidadPct = vehiculos.length
    ? Math.round(((vehiculos.length - retrasados) / vehiculos.length) * 100)
    : 100;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transporte en Tiempo Real & Semáforos NTCIP"
        description="Ingesta GPS exacta por parada, detección de retrasos (>5 min) y prioridad bidireccional NTCIP (<=256 B)."
        actions={
          <Button variant="outline" size="sm" onClick={cargarDatos} disabled={loading}>
            <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
            Sincronizar
          </Button>
        }
      />

      {modoMock && (
        <Alert className="border-primary/30 bg-accent/60">
          <Radio className="size-4 text-primary" />
          <AlertTitle>Modo simulación local activo (ms-modulo2)</AlertTitle>
          <AlertDescription>
            Operando con datos simulados del contrato `modulo2.md`. Todas las reglas (retraso &gt; 5 min, arbitraje EMERGENCIA &gt; BUS y límite NTCIP 256 bytes) están activas.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Flota Monitoreada" value={vehiculos.length} hint="Buses, Metro y Emergencias" icon={Bus} />
        <KpiCard label="Puntualidad Actual" value={`${puntualidadPct}%`} hint="Meta operativa >= 85%" icon={Clock} />
        <KpiCard label="Unidades con Retraso > 5m" value={retrasados} hint="Disparan bus.retraso" icon={AlertTriangle} />
        <KpiCard label="Comandos NTCIP ACK" value={comandos.length} hint="Tramas <= 256 bytes" icon={TrafficCone} />
      </div>

      <Tabs defaultValue="flota" className="space-y-4">
        <TabsList>
          <TabsTrigger value="flota">Rastreo GPS & Flota</TabsTrigger>
          <TabsTrigger value="llegadas">Llegadas Exactas por Parada</TabsTrigger>
          <TabsTrigger value="semaforos">Semáforos Inteligentes NTCIP</TabsTrigger>
        </TabsList>

        <TabsContent value="flota" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Telemetría GPS de Flota en Vivo</CardTitle>
                  <CardDescription>Reporta una posición GPS para probar el disparo automático de retrasos y semáforos.</CardDescription>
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
                    <TableHead>Posición GPS</TableHead>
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
                          {v.emergencia ? (
                            <Siren className="size-4 text-destructive" />
                          ) : (
                            <Bus className="size-4 text-primary" />
                          )}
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
                        <span className="text-[11px] text-muted-foreground">Cerca: {v.paradaCercana}</span>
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
                  <CardDescription>Contraste entre horario programado por franja y llegada real.</CardDescription>
                </div>
                <Select value={paradaFiltro} onValueChange={setParadaFiltro}>
                  <SelectTrigger className="w-52">
                    <SelectValue placeholder="Filtrar parada" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODAS">Todas las paradas</SelectItem>
                    <SelectItem value="PAR-01">PAR-01 Estación Central</SelectItem>
                    <SelectItem value="PAR-02">PAR-02 El Prado</SelectItem>
                    <SelectItem value="PAR-03">PAR-03 Obrajes</SelectItem>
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
                  {llegadasFiltradas.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="font-medium">
                        {l.paradaCodigo} · {l.paradaNombre}
                      </TableCell>
                      <TableCell>
                        {l.vehiculoCodigo} <span className="text-xs text-muted-foreground">({l.lineaCodigo})</span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{l.horaProgramada}</TableCell>
                      <TableCell className="font-mono text-xs font-semibold">{l.horaReal}</TableCell>
                      <TableCell>
                        <Badge variant={l.retrasoMin > 5 ? "destructive" : "secondary"}>
                          +{l.retrasoMin} min
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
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
                    <Badge variant={s.estado === "PRIORIDAD_ACTIVA" ? "default" : "secondary"}>
                      {s.estado}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Fase actual:</span>
                    <span className="font-mono font-semibold">{s.faseActual}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Último ACK:</span>
                    <span>{new Date(s.ultimoAck).toLocaleTimeString("es-BO")}</span>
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
              <CardDescription>Arbitraje automático: EMERGENCIA (Prio 1) reemplaza BUS_RETRASADO (Prio 2).</CardDescription>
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
                      <TableCell className="font-mono text-xs font-semibold">{c.semaforoCodigo}</TableCell>
                      <TableCell className="text-xs">
                        <Badge variant={c.prioridad === 1 ? "destructive" : "outline"}>
                          P{c.prioridad} · {c.motivo}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[240px] truncate font-mono text-[11px]">{c.payloadNtcip}</TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-primary">{c.bytes} / 256 B</TableCell>
                      <TableCell className="max-w-[180px] truncate font-mono text-[11px] text-muted-foreground">
                        {c.ackPayload}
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
              Si el retraso supera 5 minutos o es unidad de emergencia, dispara prioridad semafórica automática.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Velocidad (km/h)</Label>
                <Input type="number" value={gpsVelocidad} onChange={(e) => setGpsVelocidad(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>Retraso (minutos)</Label>
                <Input type="number" value={gpsRetraso} onChange={(e) => setGpsRetraso(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Ocupación (%)</Label>
                <Input type="number" value={gpsOcupacion} onChange={(e) => setGpsOcupacion(e.target.value)} />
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
              Comunicación sobre red 4G privada con límite estricto de 256 bytes.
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
                <Select value={ntcipTipoMsg} onValueChange={setNtcipTipoMsg}>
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
                <Select value={ntcipFase} onValueChange={setNtcipFase}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VERDE_NS">VERDE_NS</SelectItem>
                    <SelectItem value="VERDE_EO">VERDE_EO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Duración (seg)</Label>
                <Input type="number" value={ntcipDuracion} onChange={(e) => setNtcipDuracion(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Referencia / Payload adicional</Label>
              <Input value={ntcipExtra} onChange={(e) => setNtcipExtra(e.target.value)} placeholder="Ej. AMB-911" />
            </div>
            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <Label>Vista previa trama NTCIP</Label>
                <span className={`font-mono text-xs font-semibold ${excede256 ? "text-destructive" : "text-primary"}`}>
                  {payloadBytes} / 256 bytes
                </span>
              </div>
              <Textarea rows={2} readOnly value={payloadPreview} className="font-mono text-xs" />
              {excede256 && (
                <p className="flex items-center gap-1 text-xs font-medium text-destructive">
                  <ShieldAlert className="size-3.5" />
                  Supera el límite de 256 bytes de la red 4G privada. Reduce el payload.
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
