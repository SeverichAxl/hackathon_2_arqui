"use client";

import { useState } from "react";
import { ArrowRight, Clock, Coins, Flag, Leaf, Loader2, Navigation, Play, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { EstadoBadge } from "@/components/widgets";
import { api } from "@/lib/api";
import { mockPlanRuta } from "@/lib/mocks";
import type { CriterioRuta, Nodo, OpcionRuta, PlanificarRutaRespuesta, PlanRuta } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ModoChip } from "@/components/widgets/modo-chip";

const CRITERIOS: { value: CriterioRuta; label: string; icon: typeof Clock }[] = [
  { value: "TIEMPO", label: "Menor tiempo", icon: Clock },
  { value: "COSTO", label: "Menor costo", icon: Coins },
  { value: "CO2", label: "Menor CO₂", icon: Leaf },
];

const bs = (n: number) => `Bs ${n.toFixed(2)}`;
const kg = (g: number) => (g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${Math.round(g)} g`);

export function Planificador({ nodos, simulado }: { nodos: Nodo[]; simulado: boolean }) {
  const [origenId, setOrigenId] = useState("");
  const [destinoId, setDestinoId] = useState("");
  const [criterio, setCriterio] = useState<CriterioRuta>("TIEMPO");
  const [ciudadano, setCiudadano] = useState("USR-CIUD-104");
  const [resultado, setResultado] = useState<PlanificarRutaRespuesta | null>(null);
  const [viaje, setViaje] = useState<PlanRuta | null>(null);
  const [cargando, setCargando] = useState(false);

  const activos = nodos.filter((n) => n.activo);

  async function planificar() {
    if (!origenId || !destinoId) return toast.error("Seleccione origen y destino");
    if (origenId === destinoId) return toast.error("El origen y el destino deben ser diferentes");
    setCargando(true);
    setViaje(null);
    try {
      if (simulado) {
        setResultado({ ...mockPlanRuta, criterio });
        toast.info("Ruta simulada: ms-rutas no está disponible");
      } else {
        const r = await api.post<PlanificarRutaRespuesta>("m1", "/rutas/planificar", {
          origenId: Number(origenId),
          destinoId: Number(destinoId),
          criterio,
          ciudadanoRef: ciudadano || undefined,
        });
        setResultado(r);
        toast.success(`${r.opciones.length} opción(es) calculada(s)`);
      }
    } catch {
      setResultado(null);
    } finally {
      setCargando(false);
    }
  }

  async function iniciar() {
    if (!resultado) return;
    if (!ciudadano) return toast.error("Ingrese el identificador del ciudadano");
    try {
      const p = await api.post<PlanRuta>("m1", `/rutas/${resultado.planId}/iniciar`, { ciudadanoRef: ciudadano });
      setViaje(p);
      toast.success("Viaje iniciado: tu ubicación se usa solo durante el viaje activo");
    } catch {}
  }

  async function finalizar() {
    if (!resultado) return;
    try {
      const p = await api.patch<PlanRuta>("m1", `/rutas/${resultado.planId}/finalizar`);
      setViaje(p);
      toast.success("Viaje finalizado: ubicación anonimizada (privacidad diferencial)");
    } catch {}
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Navigation className="size-4 text-primary" /> Planificar viaje
          </CardTitle>
          <CardDescription>Bus + metro + scooter + caminata</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <SelectorNodo label="Origen" icon={Navigation} value={origenId} onChange={setOrigenId} nodos={activos} />
          <SelectorNodo label="Destino" icon={Flag} value={destinoId} onChange={setDestinoId} nodos={activos} />

          <div className="grid gap-1.5">
            <Label>Optimizar por</Label>
            <div className="grid grid-cols-3 gap-2">
              {CRITERIOS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCriterio(c.value)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border p-2 text-xs transition-colors",
                    criterio === c.value ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted",
                  )}
                >
                  <c.icon className="size-4" />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="ciudadano">Ciudadano (opcional)</Label>
            <Input id="ciudadano" value={ciudadano} onChange={(e) => setCiudadano(e.target.value)} placeholder="USR-CIUD-104" />
          </div>

          <Button className="w-full" onClick={planificar} disabled={cargando}>
            {cargando ? <Loader2 className="animate-spin" /> : <Sparkles />} Calcular rutas
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {!resultado ? (
          <Card>
            <CardContent>
              <EmptyState title="Sin ruta calculada" description="Elija origen, destino y criterio para ver hasta 3 opciones." />
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 lg:grid-cols-3">
              {resultado.opciones.map((o, i) => (
                <OpcionCard key={`${o.etiqueta}-${i}`} opcion={o} recomendada={i === 0} />
              ))}
            </div>

            {!simulado && (
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="size-5 text-emerald-600" />
                    <div>
                      <p className="text-sm font-medium">
                        Viaje #{resultado.planId} {viaje && <EstadoBadge estado={viaje.estado} className="ml-1" />}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {viaje?.estado === "FINALIZADO"
                          ? `Ubicación anonimizada el ${new Date(viaje.ubicacionPurgadaEn ?? Date.now()).toLocaleString("es-BO")}`
                          : "La ubicación solo se usa durante el viaje activo y se anonimiza al finalizar."}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={iniciar} disabled={!!viaje}>
                      <Play /> Iniciar opción recomendada
                    </Button>
                    <Button onClick={finalizar} disabled={viaje?.estado !== "ACTIVO"}>
                      <Flag /> Finalizar viaje
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function SelectorNodo({
  label,
  icon: Icon,
  value,
  onChange,
  nodos,
}: {
  label: string;
  icon: typeof Navigation;
  value: string;
  onChange: (v: string) => void;
  nodos: Nodo[];
}) {
  return (
    <div className="grid gap-1.5">
      <Label className="flex items-center gap-1.5">
        <Icon className="size-3.5" /> {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Seleccionar parada o estación..." />
        </SelectTrigger>
        <SelectContent>
          {nodos.map((n) => (
            <SelectItem key={n.id} value={String(n.id)}>
              {n.nombre} <span className="text-muted-foreground">· {n.codigo}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function OpcionCard({ opcion: o, recomendada }: { opcion: OpcionRuta; recomendada: boolean }) {
  return (
    <Card className={cn(recomendada && "border-primary ring-1 ring-primary/30")}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">{o.etiqueta}</CardTitle>
          {recomendada && <EstadoBadge estado="Recomendada" tono="ok" />}
        </div>
        <div className="flex flex-wrap gap-1 pt-1">
          {o.modos.map((m) => (
            <ModoChip key={m} modo={m} />
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <Metrica icon={Clock} label="Tiempo" valor={`${o.tiempoTotalMin} min`} />
          <Metrica icon={Coins} label="Costo" valor={bs(o.costoTotalBs)} />
          <Metrica icon={Leaf} label="CO₂ emitido" valor={kg(o.co2EmitidoG)} />
          <Metrica icon={Leaf} label="CO₂ evitado" valor={kg(o.co2EvitadoG)} destacado />
        </div>
        <ol className="space-y-2 border-l pl-4">
          {o.tramos.map((t, i) => (
            <li key={i} className="relative text-xs">
              <span className="absolute -left-[21px] top-1 size-2.5 rounded-full border-2 border-background bg-primary" />
              <div className="flex items-center gap-1 font-medium">
                {t.origen} <ArrowRight className="size-3" /> {t.destino}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-muted-foreground">
                <ModoChip modo={t.modo} />
                {t.linea && <span>{t.linea}</span>}
                <span>{t.minutos} min</span>
                <span>{bs(t.costoBs)}</span>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

function Metrica({ icon: Icon, label, valor, destacado }: { icon: typeof Clock; label: string; valor: string; destacado?: boolean }) {
  return (
    <div className={cn("rounded-lg bg-muted/50 p-2", destacado && "bg-emerald-50 text-emerald-800")}>
      <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
        <Icon className="size-3" /> {label}
      </p>
      <p className="font-semibold">{valor}</p>
    </div>
  );
}
