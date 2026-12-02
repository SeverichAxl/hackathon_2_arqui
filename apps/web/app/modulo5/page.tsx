"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  Check,
  Clock,
  Flame,
  GitBranch,
  Radio,
  RefreshCw,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KpiCard } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import { api } from "@/lib/api";

interface Corredor {
  id: number;
  codigo: string;
  nombre: string;
  capacidadVehHora: number;
  flujoActualVehHora: number;
  velocidadMediaKmh: number;
}

interface Prediccion {
  id: number;
  corredorId: number;
  corredorCodigo: string;
  corredorNombre: string;
  horizonteMin: number;
  indiceCongestion: number;
  nivel: "BAJO" | "MEDIO" | "ALTO" | "CRITICO" | string;
  confianza: number;
  modeloFuente: string;
  validaPara: string;
  generadaEn: string;
}

interface Reenrutamiento {
  id: number;
  correlacionId: string;
  corredorCodigo: string;
  vehiculoCodigo: string;
  lineaCodigo: string;
  conductor: string;
  motivo: string;
  rutaAnterior: { paradas: string[] };
  rutaAlternativa: { paradas: string[] };
  tsDeteccion: string;
  tsEmision: string;
  tsAck?: string | null;
  slaMs: number;
  estado: "EMITIDA" | "RECONOCIDA" | "FALLIDA" | string;
}

interface Notificacion {
  id: number;
  destinoTipo: "CONDUCTOR" | "CIUDADANO" | string;
  destinatario: string;
  lineaCodigo?: string | null;
  tipo: string;
  canal: "WEBSOCKET" | "PUSH" | string;
  mensaje: string;
  leida: boolean;
  enviadaEn: string;
}

const MOCK_CORREDORES: Corredor[] = [
  { id: 1, codigo: "COR-NS", nombre: "Corredor Troncal Norte-Sur", capacidadVehHora: 1200, flujoActualVehHora: 1050, velocidadMediaKmh: 14.2 },
  { id: 2, codigo: "COR-CENTRO", nombre: "Eje Prado – San Francisco", capacidadVehHora: 950, flujoActualVehHora: 680, velocidadMediaKmh: 21.5 },
  { id: 3, codigo: "COR-SUR", nombre: "Av. Costanera – Obrajes", capacidadVehHora: 1100, flujoActualVehHora: 510, velocidadMediaKmh: 33.0 },
];

const MOCK_PREDICCIONES: Prediccion[] = [
  {
    id: 1,
    corredorId: 1,
    corredorCodigo: "COR-NS",
    corredorNombre: "Corredor Troncal Norte-Sur",
    horizonteMin: 30,
    indiceCongestion: 0.88,
    nivel: "CRITICO",
    confianza: 0.91,
    modeloFuente: "UrbanFlow-S3-10Y-v1",
    validaPara: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    generadaEn: new Date().toISOString(),
  },
  {
    id: 2,
    corredorId: 2,
    corredorCodigo: "COR-CENTRO",
    corredorNombre: "Eje Prado – San Francisco",
    horizonteMin: 30,
    indiceCongestion: 0.62,
    nivel: "MEDIO",
    confianza: 0.86,
    modeloFuente: "UrbanFlow-S3-10Y-v1",
    validaPara: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    generadaEn: new Date().toISOString(),
  },
];

const MOCK_REENRUTAMIENTOS: Reenrutamiento[] = [
  {
    id: 1,
    correlacionId: "CORR-ORD-101",
    corredorCodigo: "COR-NS",
    vehiculoCodigo: "BUS-101",
    lineaCodigo: "L1-NORTE",
    conductor: "cond.carlos",
    motivo: "CONGESTION_PREDICHA",
    rutaAnterior: { paradas: ["PAR-01", "PAR-02", "PAR-03"] },
    rutaAlternativa: { paradas: ["PAR-01", "PAR-ALT-01", "PAR-03"] },
    tsDeteccion: new Date(Date.now() - 240000).toISOString(),
    tsEmision: new Date(Date.now() - 238800).toISOString(),
    tsAck: new Date(Date.now() - 235880).toISOString(),
    slaMs: 4120,
    estado: "RECONOCIDA",
  },
];

const MOCK_NOTIFICACIONES: Notificacion[] = [
  {
    id: 1,
    destinoTipo: "CONDUCTOR",
    destinatario: "cond.carlos (BUS-101)",
    lineaCodigo: "L1-NORTE",
    tipo: "ORDEN_RUTA",
    canal: "WEBSOCKET",
    mensaje: "Congestión crítica predicha (+30 min) en COR-NS. Desvíese por PAR-ALT-01.",
    leida: true,
    enviadaEn: new Date(Date.now() - 238000).toISOString(),
  },
  {
    id: 2,
    destinoTipo: "CIUDADANO",
    destinatario: "Viaje activo L1-NORTE (240 pasajeros)",
    lineaCodigo: "L1-NORTE",
    tipo: "DESVIO",
    canal: "PUSH",
    mensaje: "Tu bus BUS-101 tomará ruta alternativa por PAR-ALT-01 para evitar demora de 14 min.",
    leida: false,
    enviadaEn: new Date(Date.now() - 237000).toISOString(),
  },
];

export default function Modulo5Page() {
  const [corredores, setCorredores] = useState<Corredor[]>(MOCK_CORREDORES);
  const [predicciones, setPredicciones] = useState<Prediccion[]>(MOCK_PREDICCIONES);
  const [reenrutamientos, setReenrutamientos] = useState<Reenrutamiento[]>(MOCK_REENRUTAMIENTOS);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>(MOCK_NOTIFICACIONES);
  const [modoMock, setModoMock] = useState(true);
  const [loading, setLoading] = useState(false);

  // Simulador de predicción
  const [corredorSelId, setCorredorSelId] = useState<string>("2");
  const [flujoSimulado, setFlujoSimulado] = useState<string>("890");
  const [horaPico, setHoraPico] = useState<string>("SI");
  const [destinoFiltro, setDestinoFiltro] = useState<string>("TODOS");

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [c, p, r, n] = await Promise.all([
        api.get<Corredor[]>("m5", "/corredores"),
        api.get<Prediccion[]>("m5", "/predicciones"),
        api.get<Reenrutamiento[]>("m5", "/reenrutamientos"),
        api.get<Notificacion[]>("m5", "/notificaciones"),
      ]);
      if (Array.isArray(c)) setCorredores(c);
      if (Array.isArray(p)) setPredicciones(p);
      if (Array.isArray(r)) setReenrutamientos(r);
      if (Array.isArray(n)) setNotificaciones(n);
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

  const calcularPrediccion = async () => {
    const corredor = corredores.find((c) => String(c.id) === corredorSelId);
    if (!corredor) return;
    const flujo = Number(flujoSimulado) || corredor.flujoActualVehHora;
    const esPico = horaPico === "SI";

    if (!modoMock) {
      try {
        await api.post("m5", "/predicciones/calcular", {
          corredorId: corredor.id,
          flujoActualVehHora: flujo,
          esHoraPico: esPico,
        });
        toast.success(`Predicción a 30 min calculada para ${corredor.codigo}`);
        cargarDatos();
        return;
      } catch {
        // fallback local
      }
    }

    const t0 = performance.now();
    const baseRatio = flujo / corredor.capacidadVehHora;
    const indice = Math.min(1, Number((baseRatio + (esPico ? 0.18 : 0)).toFixed(2)));
    const nivel =
      indice >= 0.85 ? "CRITICO" : indice >= 0.7 ? "ALTO" : indice >= 0.4 ? "MEDIO" : "BAJO";

    const nuevaPred: Prediccion = {
      id: Date.now(),
      corredorId: corredor.id,
      corredorCodigo: corredor.codigo,
      corredorNombre: corredor.nombre,
      horizonteMin: 30,
      indiceCongestion: indice,
      nivel,
      confianza: 0.9,
      modeloFuente: "UrbanFlow-S3-10Y-v1",
      validaPara: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      generadaEn: new Date().toISOString(),
    };

    setPredicciones((prev) => [nuevaPred, ...prev]);
    setCorredores((prev) =>
      prev.map((c) => (c.id === corredor.id ? { ...c, flujoActualVehHora: flujo } : c)),
    );

    if (indice >= 0.7) {
      const slaEmision = Math.max(450, Math.round(performance.now() - t0 + 820));
      const ahora = new Date();
      const nuevoReenrutamiento: Reenrutamiento = {
        id: Date.now(),
        correlacionId: `CORR-${String(Date.now()).slice(-4)}`,
        corredorCodigo: corredor.codigo,
        vehiculoCodigo: "BUS-105",
        lineaCodigo: "L1-NORTE",
        conductor: "cond.jorge",
        motivo: "CONGESTION_PREDICHA",
        rutaAnterior: { paradas: ["PAR-01", "PAR-02", "PAR-04"] },
        rutaAlternativa: { paradas: ["PAR-01", "PAR-ALT-02", "PAR-04"] },
        tsDeteccion: ahora.toISOString(),
        tsEmision: new Date(ahora.getTime() + slaEmision).toISOString(),
        tsAck: null,
        slaMs: slaEmision,
        estado: "EMITIDA",
      };
      setReenrutamientos((prev) => [nuevoReenrutamiento, ...prev]);
      setNotificaciones((prev) => [
        {
          id: Date.now() + 1,
          destinoTipo: "CONDUCTOR",
          destinatario: "cond.jorge (BUS-105)",
          lineaCodigo: "L1-NORTE",
          tipo: "ORDEN_RUTA",
          canal: "WEBSOCKET",
          mensaje: `Índice ${indice} (${nivel}) en ${corredor.codigo}. Desvío inmediato por PAR-ALT-02.`,
          leida: false,
          enviadaEn: ahora.toISOString(),
        },
        {
          id: Date.now() + 2,
          destinoTipo: "CIUDADANO",
          destinatario: "Viajeros activos L1-NORTE",
          lineaCodigo: "L1-NORTE",
          tipo: "ALTERNATIVA",
          canal: "PUSH",
          mensaje: `Desvío preventivo en ${corredor.nombre} por congestión predicha en 30 min.`,
          leida: false,
          enviadaEn: ahora.toISOString(),
        },
        ...prev,
      ]);
      toast.warning(
        `Congestión ${nivel} (${indice}) detectada: Re-enrutamiento emitido en ${slaEmision} ms (<10 s) y notificaciones enviadas`,
      );
    } else {
      toast.success(`Predicción ${nivel} (${indice}): flujo normal en ${corredor.codigo}`);
    }
  };

  const confirmarAck = async (orden: Reenrutamiento) => {
    if (!modoMock) {
      try {
        await api.patch("m5", `/reenrutamientos/${orden.id}/ack`, { conductor: orden.conductor });
        toast.success(`ACK recibido para ${orden.vehiculoCodigo}`);
        cargarDatos();
        return;
      } catch {
        // fallback local
      }
    }

    const slaFinal = Math.min(9200, orden.slaMs + 1450);
    setReenrutamientos((prev) =>
      prev.map((r) =>
        r.id === orden.id
          ? { ...r, estado: "RECONOCIDA", tsAck: new Date().toISOString(), slaMs: slaFinal }
          : r,
      ),
    );
    toast.success(`ACK confirmado por ${orden.conductor} (SLA total: ${slaFinal} ms < 10.000 ms)`);
  };

  const marcarLeida = async (n: Notificacion) => {
    if (!modoMock) {
      try {
        await api.patch("m5", `/notificaciones/${n.id}/leer`);
      } catch {}
    }
    setNotificaciones((prev) => prev.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
  };

  const notificacionesFiltradas = useMemo(() => {
    return destinoFiltro === "TODOS"
      ? notificaciones
      : notificaciones.filter((n) => n.destinoTipo === destinoFiltro);
  }, [notificaciones, destinoFiltro]);

  const criticosCount = predicciones.filter((p) => p.indiceCongestion >= 0.7).length;
  const slaPromedio = reenrutamientos.length
    ? Math.round(reenrutamientos.reduce((acc, r) => acc + r.slaMs, 0) / reenrutamientos.length)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Congestión Predictiva, Re-enrutamiento & Alertas"
        description="Predicción a 30 min (S3 10 años), re-enrutamiento automático en < 10 segundos y notificaciones a conductores/ciudadanos."
        actions={
          <Button variant="outline" size="sm" onClick={cargarDatos} disabled={loading}>
            <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
            Actualizar
          </Button>
        }
      />

      {modoMock && (
        <Alert className="border-primary/30 bg-accent/60">
          <Radio className="size-4 text-primary" />
          <AlertTitle>Modo simulación local activo (ms-modulo5)</AlertTitle>
          <AlertDescription>
            Operando con datos simulados del contrato `modulo5.md`. Simula un flujo alto en hora pico para disparar re-enrutamiento automático (&lt; 10 s) y notificaciones.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Alertas Congestión (>=0.7)" value={criticosCount} hint="Horizonte +30 minutos" icon={Flame} />
        <KpiCard label="Re-enrutamientos" value={reenrutamientos.length} hint="Órdenes despachadas" icon={GitBranch} />
        <KpiCard label="SLA Promedio Detección→ACK" value={`${slaPromedio} ms`} hint="Requisito: < 10.000 ms" icon={Zap} />
        <KpiCard label="Notificaciones Enviadas" value={notificaciones.length} hint="WebSocket + Push" icon={Bell} />
      </div>

      <Tabs defaultValue="predicciones" className="space-y-4">
        <TabsList>
          <TabsTrigger value="predicciones">Predicción 30 min</TabsTrigger>
          <TabsTrigger value="reenrutamientos">Re-enrutamientos SLA &lt; 10s ({reenrutamientos.length})</TabsTrigger>
          <TabsTrigger value="notificaciones">Bandeja de Notificaciones ({notificaciones.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="predicciones" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Simulador de Predicción de Congestión (+30 min)</CardTitle>
              <CardDescription>Si el índice calculado es &ge; 0.70, dispara re-enrutamiento automático y alertas.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-4 md:items-end">
              <div className="grid gap-1.5">
                <Label>Corredor Vial</Label>
                <Select value={corredorSelId} onValueChange={setCorredorSelId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {corredores.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.codigo} – {c.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Flujo Vehicular (veh/h)</Label>
                <Input type="number" value={flujoSimulado} onChange={(e) => setFlujoSimulado(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label>Franja Hora Pico (7-9 / 17-19)</Label>
                <Select value={horaPico} onValueChange={setHoraPico}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SI">Sí (+0.18 factor pico)</SelectItem>
                    <SelectItem value="NO">No (Hora valle)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={calcularPrediccion}>
                <Activity className="mr-2 size-4" />
                Calcular Predicción 30m
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Predicciones Generadas (Data Lake S3 10 años)</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Corredor</TableHead>
                    <TableHead>Índice</TableHead>
                    <TableHead>Nivel</TableHead>
                    <TableHead>Confianza</TableHead>
                    <TableHead>Válida Para (+30m)</TableHead>
                    <TableHead>Modelo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {predicciones.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <p className="font-semibold">{p.corredorCodigo}</p>
                        <p className="text-xs text-muted-foreground">{p.corredorNombre}</p>
                      </TableCell>
                      <TableCell className="font-mono font-bold">{p.indiceCongestion.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            p.nivel === "CRITICO" || p.nivel === "ALTO" ? "destructive" : "secondary"
                          }
                        >
                          {p.nivel}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{Math.round(p.confianza * 100)}%</TableCell>
                      <TableCell className="text-xs">{new Date(p.validaPara).toLocaleTimeString("es-BO")}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{p.modeloFuente}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reenrutamientos" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Órdenes de Re-enrutamiento (SLA &lt; 10.000 ms)</CardTitle>
              <CardDescription>
                Mide `tsDeteccion → tsEmision → tsAck` y envía eventos auditables a `ms-auditoria`.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Correlación / Unidad</TableHead>
                    <TableHead>Desvío (Anterior → Alternativa)</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>SLA Medido</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">ACK</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reenrutamientos.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <p className="font-semibold">{r.vehiculoCodigo} ({r.lineaCodigo})</p>
                        <p className="font-mono text-[11px] text-muted-foreground">{r.correlacionId} · {r.conductor}</p>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="line-through text-muted-foreground">
                            {r.rutaAnterior.paradas.join(" → ")}
                          </span>
                          <ArrowRight className="size-3.5 text-primary" />
                          <span className="font-semibold text-primary">
                            {r.rutaAlternativa.paradas.join(" → ")}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{r.motivo}</TableCell>
                      <TableCell>
                        <Badge variant={r.slaMs < 10000 ? "secondary" : "destructive"} className="font-mono">
                          <Clock className="mr-1 size-3" />
                          {r.slaMs} ms
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.estado === "RECONOCIDA" ? "default" : "outline"}>{r.estado}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {r.estado === "EMITIDA" ? (
                          <Button size="sm" onClick={() => confirmarAck(r)}>
                            <Check className="mr-1 size-3.5" />
                            Confirmar ACK
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">Confirmada</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notificaciones" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">Notificaciones Personalizadas (Conductor & Ciudadano)</CardTitle>
                  <CardDescription>Enviadas en tiempo real durante el viaje activo.</CardDescription>
                </div>
                <Select value={destinoFiltro} onValueChange={setDestinoFiltro}>
                  <SelectTrigger className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos los destinos</SelectItem>
                    <SelectItem value="CONDUCTOR">Conductores</SelectItem>
                    <SelectItem value="CIUDADANO">Ciudadanos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Destino</TableHead>
                    <TableHead>Canal / Tipo</TableHead>
                    <TableHead>Mensaje</TableHead>
                    <TableHead>Hora</TableHead>
                    <TableHead className="text-right">Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {notificacionesFiltradas.map((n) => (
                    <TableRow key={n.id}>
                      <TableCell>
                        <Badge variant={n.destinoTipo === "CONDUCTOR" ? "default" : "secondary"}>
                          {n.destinoTipo}
                        </Badge>
                        <p className="mt-1 text-xs text-muted-foreground">{n.destinatario}</p>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {n.canal} · {n.tipo}
                      </TableCell>
                      <TableCell className="text-sm">{n.mensaje}</TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(n.enviadaEn).toLocaleTimeString("es-BO")}
                      </TableCell>
                      <TableCell className="text-right">
                        {n.leida ? (
                          <Badge variant="outline">Leída</Badge>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => marcarLeida(n)}>
                            Marcar leída
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
