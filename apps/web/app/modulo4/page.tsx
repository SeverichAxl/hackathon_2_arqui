"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  BatteryCharging,
  Bike,
  CheckCircle2,
  KeyRound,
  Lock,
  Radio,
  RefreshCw,
  ShieldCheck,
  Unlock,
  Wrench,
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { KpiCard } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import { api } from "@/lib/api";

interface Unidad {
  id: number;
  codigo: string;
  tipo: "SCOOTER" | "BICI" | "CARPOOLING" | string;
  proveedor: string;
  zona: string;
  estado: "DISPONIBLE" | "RESERVADA" | "EN_USO" | "DANADA" | string;
  bateriaPct: number;
  lat: number;
  lng: number;
  activo: boolean;
}

interface Reserva {
  id: number;
  unidadId: number;
  unidadCodigo: string;
  usuario: string;
  metodoDesbloqueo?: string | null;
  estado: "ACTIVA" | "EN_USO" | "FINALIZADA" | "EXPIRADA" | "CANCELADA" | string;
  creadaEn: string;
  expiraEn: string;
  distanciaM?: number | null;
  ubicacionUsuarioPurgada: boolean;
}

interface ReporteDanio {
  id: number;
  unidadCodigo: string;
  reportadoPor: string;
  descripcion: string;
  severidad: "BAJA" | "MEDIA" | "ALTA" | "CRITICA" | string;
  estado: string;
  ts: string;
}

const MOCK_UNIDADES: Unidad[] = [
  {
    id: 1,
    codigo: "SCT-201",
    tipo: "SCOOTER",
    proveedor: "UrbanScoot",
    zona: "Estación Central",
    estado: "DISPONIBLE",
    bateriaPct: 86,
    lat: -16.4958,
    lng: -68.1335,
    activo: true,
  },
  {
    id: 2,
    codigo: "SCT-202",
    tipo: "SCOOTER",
    proveedor: "UrbanScoot",
    zona: "El Prado",
    estado: "DISPONIBLE",
    bateriaPct: 14,
    lat: -16.5011,
    lng: -68.1322,
    activo: true,
  },
  {
    id: 3,
    codigo: "BIC-045",
    tipo: "BICI",
    proveedor: "EcoBici Metropolitana",
    zona: "Sopocachi",
    estado: "DISPONIBLE",
    bateriaPct: 100,
    lat: -16.5122,
    lng: -68.1288,
    activo: true,
  },
  {
    id: 4,
    codigo: "SCT-209",
    tipo: "SCOOTER",
    proveedor: "UrbanScoot",
    zona: "Obrajes",
    estado: "EN_USO",
    bateriaPct: 62,
    lat: -16.5241,
    lng: -68.1092,
    activo: true,
  },
  {
    id: 5,
    codigo: "CAR-012",
    tipo: "CARPOOLING",
    proveedor: "ComparteLaPaz",
    zona: "Zona Sur",
    estado: "DISPONIBLE",
    bateriaPct: 95,
    lat: -16.535,
    lng: -68.089,
    activo: true,
  },
];

const MOCK_RESERVAS: Reserva[] = [
  {
    id: 101,
    unidadId: 4,
    unidadCodigo: "SCT-209",
    usuario: "ciudadano.luis@urbanflow.bo",
    metodoDesbloqueo: "QR",
    estado: "EN_USO",
    creadaEn: new Date(Date.now() - 480000).toISOString(),
    expiraEn: new Date(Date.now() + 120000).toISOString(),
    distanciaM: 1450,
    ubicacionUsuarioPurgada: false,
  },
];

const MOCK_DANIOS: ReporteDanio[] = [
  {
    id: 1,
    unidadCodigo: "SCT-198",
    reportadoPor: "ciudadano.ana@urbanflow.bo",
    descripcion: "Freno trasero suelto en estación El Prado",
    severidad: "ALTA",
    estado: "ABIERTO",
    ts: new Date(Date.now() - 3600000).toISOString(),
  },
];

export default function Modulo4Page() {
  const [unidades, setUnidades] = useState<Unidad[]>(MOCK_UNIDADES);
  const [reservas, setReservas] = useState<Reserva[]>(MOCK_RESERVAS);
  const [danios, setDanios] = useState<ReporteDanio[]>(MOCK_DANIOS);
  const [modoMock, setModoMock] = useState(true);
  const [loading, setLoading] = useState(false);

  const [tipoFiltro, setTipoFiltro] = useState("TODOS");
  const [estadoFiltro, setEstadoFiltro] = useState("TODOS");

  // Dialogo Reserva
  const [reservaOpen, setReservaOpen] = useState(false);
  const [unidadSel, setUnidadSel] = useState<Unidad | null>(null);
  const [usuarioReserva, setUsuarioReserva] = useState("ciudadano.ana@urbanflow.bo");

  // Dialogo Daño
  const [danioOpen, setDanioOpen] = useState(false);
  const [danioUnidad, setDanioUnidad] = useState<Unidad | null>(null);
  const [danioSeveridad, setDanioSeveridad] = useState<"BAJA" | "MEDIA" | "ALTA" | "CRITICA">("ALTA");
  const [danioDesc, setDanioDesc] = useState("");

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [u, r, d] = await Promise.all([
        api.get<Unidad[]>("m4", "/unidades"),
        api.get<Reserva[]>("m4", "/reservas"),
        api.get<ReporteDanio[]>("m4", "/danios"),
      ]);
      if (Array.isArray(u)) setUnidades(u);
      if (Array.isArray(r)) setReservas(r);
      if (Array.isArray(d)) setDanios(d);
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

  const unidadesFiltradas = useMemo(() => {
    return unidades.filter((u) => {
      const okTipo = tipoFiltro === "TODOS" || u.tipo === tipoFiltro;
      const okEstado = estadoFiltro === "TODOS" || u.estado === estadoFiltro;
      return okTipo && okEstado;
    });
  }, [unidades, tipoFiltro, estadoFiltro]);

  const abrirReserva = (u: Unidad) => {
    setUnidadSel(u);
    setReservaOpen(true);
  };

  const confirmarReserva = async () => {
    if (!unidadSel) return;
    if (unidadSel.estado !== "DISPONIBLE" || unidadSel.bateriaPct < 20) {
      toast.error("Regla: solo unidades DISPONIBLE con batería >= 20% pueden reservarse");
      return;
    }

    if (!modoMock) {
      try {
        await api.post("m4", "/reservas", { unidadId: unidadSel.id, usuario: usuarioReserva });
        toast.success(`Unidad ${unidadSel.codigo} reservada por 10 minutos`);
        setReservaOpen(false);
        cargarDatos();
        return;
      } catch {
        // fallback local
      }
    }

    const ahora = new Date();
    const expira = new Date(ahora.getTime() + 10 * 60 * 1000);
    setUnidades((prev) =>
      prev.map((u) => (u.id === unidadSel.id ? { ...u, estado: "RESERVADA" } : u)),
    );
    setReservas((prev) => [
      {
        id: Date.now(),
        unidadId: unidadSel.id,
        unidadCodigo: unidadSel.codigo,
        usuario: usuarioReserva,
        metodoDesbloqueo: null,
        estado: "ACTIVA",
        creadaEn: ahora.toISOString(),
        expiraEn: expira.toISOString(),
        distanciaM: 0,
        ubicacionUsuarioPurgada: false,
      },
      ...prev,
    ]);
    toast.success(`Unidad ${unidadSel.codigo} reservada (expira en 10 min)`);
    setReservaOpen(false);
  };

  const desbloquearReserva = async (res: Reserva, metodo: "QR" | "APP") => {
    if (new Date() > new Date(res.expiraEn)) {
      toast.error("La reserva expiró (> 10 min). Unidad liberada.");
      setReservas((prev) => prev.map((r) => (r.id === res.id ? { ...r, estado: "EXPIRADA" } : r)));
      setUnidades((prev) => prev.map((u) => (u.id === res.unidadId ? { ...u, estado: "DISPONIBLE" } : u)));
      return;
    }

    if (!modoMock) {
      try {
        await api.patch("m4", `/reservas/${res.id}/desbloquear`, { usuario: res.usuario, metodo });
        toast.success(`Desbloqueo remoto vía ${metodo} exitoso`);
        cargarDatos();
        return;
      } catch {
        // fallback local
      }
    }

    setReservas((prev) =>
      prev.map((r) => (r.id === res.id ? { ...r, estado: "EN_USO", metodoDesbloqueo: metodo } : r)),
    );
    setUnidades((prev) => prev.map((u) => (u.id === res.unidadId ? { ...u, estado: "EN_USO" } : u)));
    toast.success(`Unidad ${res.unidadCodigo} desbloqueada remotamente (${metodo})`);
  };

  const finalizarReserva = async (res: Reserva) => {
    if (!modoMock) {
      try {
        await api.patch("m4", `/reservas/${res.id}/finalizar`, { distanciaM: 1800 });
        toast.success("Viaje finalizado y rastro de ubicación anonimizado");
        cargarDatos();
        return;
      } catch {
        // fallback local
      }
    }

    const anonId = `ANON-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    setReservas((prev) =>
      prev.map((r) =>
        r.id === res.id
          ? { ...r, estado: "FINALIZADA", usuario: anonId, distanciaM: r.distanciaM || 1650, ubicacionUsuarioPurgada: true }
          : r,
      ),
    );
    setUnidades((prev) => prev.map((u) => (u.id === res.unidadId ? { ...u, estado: "DISPONIBLE" } : u)));
    toast.success(`Uso finalizado: usuario anonimizado (${anonId}) y ubicación purgada`);
  };

  const confirmarDanio = async () => {
    if (!danioUnidad || !danioDesc.trim()) {
      toast.error("Describe el daño observado");
      return;
    }

    if (!modoMock) {
      try {
        await api.post("m4", `/unidades/${danioUnidad.id}/danios`, {
          reportadoPor: "operador.campo",
          descripcion: danioDesc,
          severidad: danioSeveridad,
        });
        toast.warning(`Unidad ${danioUnidad.codigo} marcada como DANADA`);
        setDanioOpen(false);
        setDanioDesc("");
        cargarDatos();
        return;
      } catch {
        // fallback local
      }
    }

    setUnidades((prev) =>
      prev.map((u) => (u.id === danioUnidad.id ? { ...u, estado: "DANADA" } : u)),
    );
    setDanios((prev) => [
      {
        id: Date.now(),
        unidadCodigo: danioUnidad.codigo,
        reportadoPor: "operador@urbanflow.bo",
        descripcion: danioDesc,
        severidad: danioSeveridad,
        estado: "ABIERTO",
        ts: new Date().toISOString(),
      },
      ...prev,
    ]);
    toast.warning(`Unidad ${danioUnidad.codigo} bloqueada como DANADA`);
    setDanioOpen(false);
    setDanioDesc("");
  };

  const disponiblesCount = unidades.filter((u) => u.estado === "DISPONIBLE" && u.bateriaPct >= 20).length;
  const enUsoCount = unidades.filter((u) => u.estado === "EN_USO" || u.estado === "RESERVADA").length;
  const danadasCount = unidades.filter((u) => u.estado === "DANADA").length;

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <PageHeader
          title="Movilidad Compartida (Scooters, Bicis & Carpooling)"
          description="Disponibilidad en tiempo real, reservas (batería >= 20%, expira 10 min), desbloqueo remoto y reportes de daños."
          actions={
            <Button variant="outline" size="sm" onClick={cargarDatos} disabled={loading}>
              <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
              Actualizar Flota
            </Button>
          }
        />

        {modoMock && (
          <Alert className="border-primary/30 bg-accent/60">
            <Radio className="size-4 text-primary" />
            <AlertTitle>Modo simulación local activo (ms-modulo4)</AlertTitle>
            <AlertDescription>
              Operando con datos simulados del contrato `modulo4.md`. Prueba intentar reservar `SCT-202` (14% batería) para ver la validación de negocio en acción.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Unidades Totales" value={unidades.length} hint="Scooters, Bicis y Carpooling" icon={Bike} />
          <KpiCard label="Listas para Reservar" value={disponiblesCount} hint="Disponibles con batería >= 20%" icon={CheckCircle2} />
          <KpiCard label="En Uso / Reservadas" value={enUsoCount} hint="Viajes activos" icon={KeyRound} />
          <KpiCard label="Bloqueadas por Daño" value={danadasCount} hint="Requieren mantenimiento" icon={Wrench} />
        </div>

        <Tabs defaultValue="unidades" className="space-y-4">
          <TabsList>
            <TabsTrigger value="unidades">Flota Compartida</TabsTrigger>
            <TabsTrigger value="reservas">Reservas & Desbloqueo Remoto ({reservas.length})</TabsTrigger>
            <TabsTrigger value="danios">Reportes de Daños ({danios.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="unidades" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">Unidades por Zona y Batería</CardTitle>
                    <CardDescription>Solo unidades DISPONIBLE con batería &ge; 20% son reservables.</CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Select value={tipoFiltro} onValueChange={setTipoFiltro}>
                      <SelectTrigger className="w-36">
                        <SelectValue placeholder="Tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TODOS">Todos los tipos</SelectItem>
                        <SelectItem value="SCOOTER">Scooter</SelectItem>
                        <SelectItem value="BICI">Bicicleta</SelectItem>
                        <SelectItem value="CARPOOLING">Carpooling</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={estadoFiltro} onValueChange={setEstadoFiltro}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Estado" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="TODOS">Todos los estados</SelectItem>
                        <SelectItem value="DISPONIBLE">Disponible</SelectItem>
                        <SelectItem value="RESERVADA">Reservada</SelectItem>
                        <SelectItem value="EN_USO">En uso</SelectItem>
                        <SelectItem value="DANADA">Dañada</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Unidad</TableHead>
                      <TableHead>Proveedor & Zona</TableHead>
                      <TableHead>Batería</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unidadesFiltradas.map((u) => {
                      const bateriaBaja = u.bateriaPct < 20;
                      const noDisponible = u.estado !== "DISPONIBLE";
                      const bloqueada = bateriaBaja || noDisponible;
                      const motivoBloqueo = noDisponible
                        ? `Estado actual: ${u.estado}`
                        : "Batería menor al 20% mínimo requerido";

                      return (
                        <TableRow key={u.id}>
                          <TableCell>
                            <p className="font-semibold">{u.codigo}</p>
                            <p className="text-xs text-muted-foreground">{u.tipo}</p>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm font-medium">{u.zona}</p>
                            <p className="text-xs text-muted-foreground">{u.proveedor}</p>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <BatteryCharging
                                className={`size-4 ${bateriaBaja ? "text-destructive" : "text-emerald-600"}`}
                              />
                              <span className={`font-mono text-sm font-semibold ${bateriaBaja ? "text-destructive" : ""}`}>
                                {u.bateriaPct}%
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                u.estado === "DANADA"
                                  ? "destructive"
                                  : u.estado === "DISPONIBLE"
                                    ? "secondary"
                                    : "default"
                              }
                            >
                              {u.estado}
                            </Badge>
                          </TableCell>
                          <TableCell className="space-x-2 text-right">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="inline-block">
                                  <Button size="sm" disabled={bloqueada} onClick={() => abrirReserva(u)}>
                                    <Lock className="mr-1.5 size-3.5" />
                                    Reservar
                                  </Button>
                                </span>
                              </TooltipTrigger>
                              {bloqueada && <TooltipContent>{motivoBloqueo}</TooltipContent>}
                            </Tooltip>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={u.estado === "DANADA"}
                              onClick={() => {
                                setDanioUnidad(u);
                                setDanioOpen(true);
                              }}
                            >
                              <AlertOctagon className="mr-1.5 size-3.5 text-destructive" />
                              Daño
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reservas" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Reservas, Desbloqueo Remoto y Privacidad al Finalizar</CardTitle>
                <CardDescription>
                  Al finalizar un uso, el identificador del ciudadano se anonimiza y se purga el rastro de ubicación.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Unidad</TableHead>
                      <TableHead>Usuario / Privacidad</TableHead>
                      <TableHead>Método</TableHead>
                      <TableHead>Expira</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reservas.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-semibold">{r.unidadCodigo}</TableCell>
                        <TableCell>
                          <p className="font-mono text-xs">{r.usuario}</p>
                          {r.ubicacionUsuarioPurgada && (
                            <Badge variant="outline" className="mt-1 gap-1 text-[10px] text-emerald-700">
                              <ShieldCheck className="size-3" />
                              Ubicación purgada
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">{r.metodoDesbloqueo ?? "Pendiente"}</TableCell>
                        <TableCell className="text-xs">{new Date(r.expiraEn).toLocaleTimeString("es-BO")}</TableCell>
                        <TableCell>
                          <Badge variant={r.estado === "EN_USO" ? "default" : "secondary"}>{r.estado}</Badge>
                        </TableCell>
                        <TableCell className="space-x-2 text-right">
                          {r.estado === "ACTIVA" && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => desbloquearReserva(r, "QR")}>
                                <Unlock className="mr-1 size-3.5" />
                                Desbloquear QR
                              </Button>
                              <Button size="sm" onClick={() => desbloquearReserva(r, "APP")}>
                                Desbloquear APP
                              </Button>
                            </>
                          )}
                          {r.estado === "EN_USO" && (
                            <Button size="sm" variant="secondary" onClick={() => finalizarReserva(r)}>
                              Finalizar y Anonimizar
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

          <TabsContent value="danios" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Reportes de Daños en Tiempo Real</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Unidad</TableHead>
                      <TableHead>Severidad</TableHead>
                      <TableHead>Descripción</TableHead>
                      <TableHead>Reportado por</TableHead>
                      <TableHead>Fecha</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {danios.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-semibold">{d.unidadCodigo}</TableCell>
                        <TableCell>
                          <Badge variant={d.severidad === "ALTA" || d.severidad === "CRITICA" ? "destructive" : "outline"}>
                            {d.severidad}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{d.descripcion}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{d.reportadoPor}</TableCell>
                        <TableCell className="text-xs">{new Date(d.ts).toLocaleString("es-BO")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Dialogo Reservar */}
        <Dialog open={reservaOpen} onOpenChange={setReservaOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reservar Unidad – {unidadSel?.codigo}</DialogTitle>
              <DialogDescription>
                La reserva tendrá una vigencia máxima de 10 minutos antes de expirar automáticamente.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="grid gap-1.5">
                <Label>Identificador del Ciudadano</Label>
                <Input value={usuarioReserva} onChange={(e) => setUsuarioReserva(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setReservaOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={confirmarReserva}>Confirmar Reserva (10 min)</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialogo Reportar Daño */}
        <Dialog open={danioOpen} onOpenChange={setDanioOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reportar Daño – {danioUnidad?.codigo}</DialogTitle>
              <DialogDescription>
                La unidad pasará inmediatamente a estado DANADA y no podrá ser reservada.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 py-2">
              <div className="grid gap-1.5">
                <Label>Severidad</Label>
                <Select value={danioSeveridad} onValueChange={(v) => setDanioSeveridad(v as typeof danioSeveridad)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BAJA">BAJA</SelectItem>
                    <SelectItem value="MEDIA">MEDIA</SelectItem>
                    <SelectItem value="ALTA">ALTA</SelectItem>
                    <SelectItem value="CRITICA">CRITICA</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Descripción de la falla</Label>
                <Textarea
                  rows={3}
                  value={danioDesc}
                  onChange={(e) => setDanioDesc(e.target.value)}
                  placeholder="Ej. Llanta pinchada o freno defectuoso"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDanioOpen(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={confirmarDanio}>
                Bloquear Unidad
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
