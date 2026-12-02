"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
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

interface PrediccionApi {
  id: number;
  corredorId: number;
  horizonteMin: number;
  indiceCongestion: number;
  nivel: string;
  confianza?: number | null;
  modeloFuente: string;
  validaPara: string;
  generadaEn: string;
}

interface ReenrutamientoApi {
  id: number;
  correlacionId: string;
  prediccionId?: number | null;
  corredorId: number;
  vehiculoCodigo: string;
  lineaCodigo: string;
  conductor: string;
  motivo: string;
  rutaAnterior: Record<string, unknown>;
  rutaAlternativa: Record<string, unknown>;
  tsDeteccion: string;
  tsEmision: string;
  tsAck?: string | null;
  slaMs?: number | null;
  estado: string;
}

interface NotificacionApi {
  id: number;
  destinoTipo: string;
  destinatario: string;
  lineaCodigo?: string | null;
  tipo: string;
  canal: string;
  mensaje: string;
  leida: boolean;
  enviadaEn: string;
}

function resumenRuta(ruta: Record<string, unknown> | null | undefined): string {
  if (!ruta) return "—";
  if (Array.isArray(ruta.paradas)) return (ruta.paradas as string[]).join(" → ");
  if (typeof ruta.etiqueta === "string") return ruta.etiqueta;
  if (typeof ruta.ruta === "string") return ruta.ruta;
  if (Array.isArray(ruta.tramos)) {
    return (ruta.tramos as Array<{ origen?: string; destino?: string }>)
      .map((t) => `${t.origen ?? "?"}→${t.destino ?? "?"}`)
      .join(", ");
  }
  return JSON.stringify(ruta).slice(0, 60);
}

const MOCK_CORREDORES: Corredor[] = [
  { id: 1, codigo: "COR-NS", nombre: "Corredor Troncal Norte-Sur", capacidadVehHora: 1200, flujoActualVehHora: 1050, velocidadMediaKmh: 14.2 },
];

export default function Modulo5Page() {
  const [corredores, setCorredores] = useState<Corredor[]>(MOCK_CORREDORES);
  const [predicciones, setPredicciones] = useState<PrediccionApi[]>([]);
  const [reenrutamientos, setReenrutamientos] = useState<ReenrutamientoApi[]>([]);
  const [notificaciones, setNotificaciones] = useState<NotificacionApi[]>([]);
  const [conectadoApi, setConectadoApi] = useState(false);
  const [loading, setLoading] = useState(false);

  // Simulador de predicción
  const [corredorSelId, setCorredorSelId] = useState<string>("1");
  const [flujoSimulado, setFlujoSimulado] = useState<string>("1050");
  const [horaPico, setHoraPico] = useState<string>("SI");
  const [destinoFiltro, setDestinoFiltro] = useState<string>("TODOS");

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [c, r, n] = await Promise.all([
        api.get<Corredor[]>("m5", "/corredores"),
        api.get<ReenrutamientoApi[]>("m5", "/reenrutamientos"),
        api.get<NotificacionApi[]>("m5", "/notificaciones"),
      ]);
      setCorredores(c);
      if (c.length > 0 && !c.some((item) => String(item.id) === corredorSelId)) {
        setCorredorSelId(String(c[0].id));
      }

      // ms-modulo5 exige numeric string en corredorId en GET /predicciones
      const predsPorCorredor = await Promise.all(
        c.map((cor) =>
          api.get<PrediccionApi[]>("m5", `/predicciones?corredorId=${cor.id}`).catch(() => []),
        ),
      );
      const todasPreds = predsPorCorredor
        .flat()
        .sort((a, b) => new Date(b.generadaEn).getTime() - new Date(a.generadaEn).getTime());

      setPredicciones(todasPreds);
      setReenrutamientos(r);
      setNotificaciones(n);
      setConectadoApi(true);
    } catch {
      setConectadoApi(false);
    } finally {
      setLoading(false);
    }
  }, [corredorSelId]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const corredoresMap = useMemo(() => {
    const m = new Map<number, Corredor>();
    corredores.forEach((c) => m.set(c.id, c));
    return m;
  }, [corredores]);

  const calcularPrediccion = async () => {
    const corredor = corredores.find((c) => String(c.id) === corredorSelId);
    if (!corredor) return;
    try {
      const res = await api.post<{
        prediccion: PrediccionApi;
        reenrutamientosDisparados?: number;
      }>("m5", "/predicciones/calcular", {
        corredorId: corredor.id,
        flujoActualVehHora: Number(flujoSimulado) || corredor.flujoActualVehHora,
        esHoraPico: horaPico === "SI",
      });
      if ((res.reenrutamientosDisparados ?? 0) > 0) {
        toast.warning(
          `Predicción ${res.prediccion.nivel} (${res.prediccion.indiceCongestion.toFixed(2)}): ${res.reenrutamientosDisparados} re-enrutamiento(s) disparado(s)`,
        );
      } else {
        toast.success(
          `Predicción ${res.prediccion.nivel} (${res.prediccion.indiceCongestion.toFixed(2)}) calculada para ${corredor.codigo}`,
        );
      }
      await cargarDatos();
    } catch {
      // api.post notifica
    }
  };

  const confirmarAck = async (orden: ReenrutamientoApi) => {
    try {
      const updated = await api.patch<ReenrutamientoApi>("m5", `/reenrutamientos/${orden.id}/ack`, {
        conductor: orden.conductor,
      });
      toast.success(
        `ACK confirmado por ${orden.conductor} (SLA: ${updated.slaMs ?? "—"} ms)`,
      );
      await cargarDatos();
    } catch {
      // api.patch notifica
    }
  };

  const marcarLeida = async (n: NotificacionApi) => {
    try {
      await api.patch("m5", `/notificaciones/${n.id}/leer`);
      setNotificaciones((prev) => prev.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
      toast.success("Notificación marcada como leída");
    } catch {
      // api.patch notifica
    }
  };

  const notificacionesFiltradas = useMemo(() => {
    return destinoFiltro === "TODOS"
      ? notificaciones
      : notificaciones.filter((n) => n.destinoTipo === destinoFiltro);
  }, [notificaciones, destinoFiltro]);

  const criticosCount = predicciones.filter((p) => p.indiceCongestion >= 0.7).length;
  const conSla = reenrutamientos.filter((r) => typeof r.slaMs === "number");
  const slaPromedio = conSla.length
    ? Math.round(conSla.reduce((acc, r) => acc + (r.slaMs ?? 0), 0) / conSla.length)
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Congestión Predictiva, Re-enrutamiento & Alertas"
        description="Conectado a ms-congestion (:3005): predicción a 30 min, re-enrutamiento automático (< 10 s) y notificaciones."
        actions={
          <Button variant="outline" size="sm" onClick={cargarDatos} disabled={loading}>
            <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
            Actualizar
          </Button>
        }
      />

      {conectadoApi ? (
        <Alert className="border-emerald-300 bg-emerald-50/70 text-emerald-900">
          <CheckCircle2 className="size-4 text-emerald-600" />
          <AlertTitle>Conectado a ms-modulo5 (API Real)</AlertTitle>
          <AlertDescription>
            Operando directamente contra `/api/m5/corredores`, `/predicciones`, `/reenrutamientos` y `/notificaciones`.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="border-amber-300 bg-amber-50/70 text-amber-900">
          <Radio className="size-4 text-amber-600" />
          <AlertTitle>ms-modulo5 no responde en :3005 (vista previa)</AlertTitle>
          <AlertDescription>
            Levanta `services/ms-modulo5` (`npm run db:setup && npm run start:dev`) y presiona Actualizar.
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
          <TabsTrigger value="predicciones">Predicción 30 min ({predicciones.length})</TabsTrigger>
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
                    <SelectItem value="SI">Sí (+0.20 factor pico)</SelectItem>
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
              <CardTitle className="text-base">Predicciones Generadas</CardTitle>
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
                  {predicciones.map((p) => {
                    const cor = corredoresMap.get(p.corredorId);
                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <p className="font-semibold">{cor?.codigo ?? `COR-${p.corredorId}`}</p>
                          <p className="text-xs text-muted-foreground">{cor?.nombre ?? "Corredor"}</p>
                        </TableCell>
                        <TableCell className="font-mono font-bold">{p.indiceCongestion.toFixed(2)}</TableCell>
                        <TableCell>
                          <Badge variant={p.nivel === "CRITICO" || p.nivel === "ALTO" ? "destructive" : "secondary"}>
                            {p.nivel}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{p.confianza ? `${Math.round(p.confianza * 100)}%` : "85%"}</TableCell>
                        <TableCell className="text-xs">{new Date(p.validaPara).toLocaleTimeString("es-BO")}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{p.modeloFuente}</TableCell>
                      </TableRow>
                    );
                  })}
                  {predicciones.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                        Sin predicciones registradas. Presiona &quot;Calcular Predicción 30m&quot;.
                      </TableCell>
                    </TableRow>
                  )}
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
                        <p className="font-semibold">
                          {r.vehiculoCodigo} ({r.lineaCodigo})
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {r.correlacionId.slice(0, 12)}… · {r.conductor}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="line-through text-muted-foreground">{resumenRuta(r.rutaAnterior)}</span>
                          <ArrowRight className="size-3.5 text-primary" />
                          <span className="font-semibold text-primary">{resumenRuta(r.rutaAlternativa)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{r.motivo}</TableCell>
                      <TableCell>
                        <Badge variant={(r.slaMs ?? 0) < 10000 ? "secondary" : "destructive"} className="font-mono">
                          <Clock className="mr-1 size-3" />
                          {r.slaMs ?? 0} ms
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
                  {reenrutamientos.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                        Sin órdenes de re-enrutamiento registradas.
                      </TableCell>
                    </TableRow>
                  )}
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
                      <TableCell className="whitespace-nowrap text-xs">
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
                  {notificacionesFiltradas.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                        Sin notificaciones registradas.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
