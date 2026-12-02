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
  tipo: string;
  proveedor: string;
  zona: string;
  estado: string;
  bateriaPct: number;
  lat: number;
  lng: number;
  activo: boolean;
}

interface ReservaApi {
  id: number;
  unidadId: number;
  usuario: string;
  metodoDesbloqueo?: string | null;
  estado: string;
  creadaEn: string;
  expiraEn: string;
  distanciaM?: number | null;
  ubicacionUsuarioPurgada: boolean;
  unidad?: { codigo: string; tipo: string; zona: string };
  unidadCodigo?: string;
}

interface ReporteDanioApi {
  id: number;
  unidadId: number;
  reportadoPor: string;
  descripcion: string;
  severidad: string;
  estado: string;
  ts: string;
  unidad?: { codigo: string; tipo: string };
  unidadCodigo?: string;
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
];

export default function Modulo4Page() {
  const [unidades, setUnidades] = useState<Unidad[]>(MOCK_UNIDADES);
  const [reservas, setReservas] = useState<ReservaApi[]>([]);
  const [danios, setDanios] = useState<ReporteDanioApi[]>([]);
  const [conectadoApi, setConectadoApi] = useState(false);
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
        api.get<Unidad[]>("m4", "/unidades?activo=true"),
        api.get<ReservaApi[]>("m4", "/reservas"),
        api.get<ReporteDanioApi[]>("m4", "/danios"),
      ]);
      setUnidades(u);
      setReservas(r);
      setDanios(d);
      setConectadoApi(true);
    } catch {
      setConectadoApi(false);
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
    try {
      await api.post("m4", "/reservas", {
        unidadId: unidadSel.id,
        usuario: usuarioReserva.trim(),
      });
      toast.success(`Unidad ${unidadSel.codigo} reservada por 10 minutos`);
      setReservaOpen(false);
      await cargarDatos();
    } catch {
      // api.post muestra toast con el mensaje del backend (ej. batería < 20%)
    }
  };

  const desbloquearReserva = async (res: ReservaApi, metodo: "QR" | "APP") => {
    try {
      await api.patch("m4", `/reservas/${res.id}/desbloquear`, {
        usuario: res.usuario,
        metodo,
      });
      toast.success(`Unidad ${res.unidad?.codigo ?? res.unidadId} desbloqueada vía ${metodo}`);
      await cargarDatos();
    } catch {
      await cargarDatos();
    }
  };

  const finalizarReserva = async (res: ReservaApi) => {
    try {
      const fin = await api.patch<ReservaApi>("m4", `/reservas/${res.id}/finalizar`, {
        distanciaM: 1850,
      });
      toast.success(`Viaje finalizado: usuario anonimizado (${fin.usuario}) y ubicación purgada`);
      await cargarDatos();
    } catch {
      // api.patch ya notifica
    }
  };

  const confirmarDanio = async () => {
    if (!danioUnidad || !danioDesc.trim()) {
      toast.error("Describe el daño observado");
      return;
    }
    try {
      await api.post("m4", `/unidades/${danioUnidad.id}/danios`, {
        reportadoPor: "operador.campo@urbanflow.bo",
        descripcion: danioDesc.trim(),
        severidad: danioSeveridad,
      });
      toast.warning(`Unidad ${danioUnidad.codigo} bloqueada como DANADA`);
      setDanioOpen(false);
      setDanioDesc("");
      await cargarDatos();
    } catch {
      // api.post notifica
    }
  };

  const disponiblesCount = unidades.filter((u) => u.estado === "DISPONIBLE" && u.bateriaPct >= 20).length;
  const enUsoCount = unidades.filter((u) => u.estado === "EN_USO" || u.estado === "RESERVADA").length;
  const danadasCount = unidades.filter((u) => u.estado === "DANADA").length;

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <PageHeader
          title="Movilidad Compartida (Scooters, Bicis & Carpooling)"
          description="Conectado a ms-movilidad (:3004): disponibilidad, reservas (batería >= 20%, 10 min), desbloqueo y privacidad."
          actions={
            <Button variant="outline" size="sm" onClick={cargarDatos} disabled={loading}>
              <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
              Actualizar Flota
            </Button>
          }
        />

        {conectadoApi ? (
          <Alert className="border-emerald-300 bg-emerald-50/70 text-emerald-900">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <AlertTitle>Conectado a ms-modulo4 (API Real)</AlertTitle>
            <AlertDescription>
              Operando directamente contra `/api/m4/unidades`, `/api/m4/reservas` y `/api/m4/danios`.
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-amber-300 bg-amber-50/70 text-amber-900">
            <Radio className="size-4 text-amber-600" />
            <AlertTitle>ms-modulo4 no responde en :3004 (vista previa)</AlertTitle>
            <AlertDescription>
              Levanta `services/ms-modulo4` (`npm run db:setup && npm run start:dev`) y presiona Actualizar Flota.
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
            <TabsTrigger value="unidades">Flota Compartida ({unidades.length})</TabsTrigger>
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
                  Al finalizar un uso, el backend anonimiza el usuario (`ANON-...`) y purga el rastro de ubicación.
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
                        <TableCell className="font-semibold">
                          {r.unidad?.codigo ?? r.unidadCodigo ?? `#${r.unidadId}`}
                        </TableCell>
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
                    {reservas.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                          Sin reservas registradas aún.
                        </TableCell>
                      </TableRow>
                    )}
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
                        <TableCell className="font-semibold">
                          {d.unidad?.codigo ?? d.unidadCodigo ?? `#${d.unidadId}`}
                        </TableCell>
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
                    {danios.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                          Sin reportes de daños registrados.
                        </TableCell>
                      </TableRow>
                    )}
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
                Envía a `POST /api/m4/reservas`. Vigencia máxima de 10 minutos.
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
                Envía a `POST /api/m4/unidades/{danioUnidad?.id}/danios`. La unidad pasará a DANADA.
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
