"use client";

import { useState } from "react";
import { Ban, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { EstadoBadge } from "@/components/widgets";
import { api } from "@/lib/api";
import type { Arista, ModoTransporte, Nodo, TipoNodo } from "@/lib/types";
import { MODOS, ModoChip } from "@/components/widgets/modo-chip";

const TIPOS: TipoNodo[] = ["PARADA", "ESTACION", "INTERSECCION", "ZONA_MICROMOVILIDAD"];

export function RedTransporte({
  nodos,
  aristas,
  simulado,
  recargar,
}: {
  nodos: Nodo[];
  aristas: Arista[];
  simulado: boolean;
  recargar: () => void;
}) {
  const [q, setQ] = useState("");
  const [nuevoNodo, setNuevoNodo] = useState(false);
  const [nuevaArista, setNuevaArista] = useState(false);
  const [baja, setBaja] = useState<{ tipo: "nodo" | "arista"; id: number; nombre: string } | null>(null);

  const filtrados = nodos.filter((n) => `${n.codigo} ${n.nombre}`.toLowerCase().includes(q.toLowerCase()));
  const nombre = (id: number) => nodos.find((n) => n.id === id)?.nombre ?? `#${id}`;

  async function confirmarBaja() {
    if (!baja) return;
    if (simulado) return toast.info("Modo simulado: levante ms-rutas para dar de baja");
    try {
      await api.patch("m1", baja.tipo === "nodo" ? `/nodos/${baja.id}/baja` : `/aristas/${baja.id}/baja`);
      toast.success(`${baja.nombre} dado de baja`);
      recargar();
    } catch {}
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Paradas y estaciones ({nodos.length})</CardTitle>
          <Button size="sm" onClick={() => setNuevoNodo(true)}>
            <Plus /> Nueva
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Buscar por código o nombre..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {filtrados.length === 0 ? (
            <EmptyState />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtrados.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell className="font-mono text-xs">{n.codigo}</TableCell>
                    <TableCell>
                      <p className="font-medium">{n.nombre}</p>
                      {n.corredor && <p className="text-xs text-muted-foreground">{n.corredor}</p>}
                    </TableCell>
                    <TableCell className="text-xs">{n.tipo.replaceAll("_", " ").toLowerCase()}</TableCell>
                    <TableCell>
                      <EstadoBadge estado={n.activo ? "ACTIVO" : "INACTIVO"} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={!n.activo}
                        aria-label="Dar de baja"
                        onClick={() => setBaja({ tipo: "nodo", id: n.id, nombre: n.nombre })}
                      >
                        <Ban className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Tramos multimodales ({aristas.length})</CardTitle>
          <Button size="sm" onClick={() => setNuevaArista(true)}>
            <Plus /> Nuevo
          </Button>
        </CardHeader>
        <CardContent>
          {aristas.length === 0 ? (
            <EmptyState />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tramo</TableHead>
                  <TableHead>Modo</TableHead>
                  <TableHead className="text-right">Min · Bs · km</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {aristas.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-xs">
                      {a.origen?.nombre ?? nombre(a.origenId)} → {a.destino?.nombre ?? nombre(a.destinoId)}
                      {a.lineaCodigo && <p className="text-muted-foreground">{a.lineaCodigo}</p>}
                    </TableCell>
                    <TableCell>
                      <ModoChip modo={a.modo} />
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      {a.minutosBase + a.penalizacionMin} · {Number(a.costoBaseBs).toFixed(2)} · {a.distanciaKm}
                    </TableCell>
                    <TableCell>
                      <EstadoBadge estado={a.activo ? "ACTIVO" : "DESVIADO"} tono={a.activo ? "ok" : "alerta"} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={!a.activo}
                        aria-label="Desactivar tramo"
                        onClick={() => setBaja({ tipo: "arista", id: a.id, nombre: `Tramo #${a.id}` })}
                      >
                        <Ban className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <NodoDialog open={nuevoNodo} onOpenChange={setNuevoNodo} simulado={simulado} onCreado={recargar} />
      <AristaDialog open={nuevaArista} onOpenChange={setNuevaArista} nodos={nodos.filter((n) => n.activo)} simulado={simulado} onCreado={recargar} />
      <ConfirmDialog
        open={!!baja}
        onOpenChange={(o) => !o && setBaja(null)}
        title="Confirmar baja lógica"
        description={`${baja?.nombre ?? ""} quedará inactivo y dejará de usarse en la planificación. No se elimina el registro.`}
        confirmLabel="Dar de baja"
        onConfirm={confirmarBaja}
      />
    </div>
  );
}

function NodoDialog({
  open,
  onOpenChange,
  simulado,
  onCreado,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  simulado: boolean;
  onCreado: () => void;
}) {
  const [f, setF] = useState({ codigo: "", nombre: "", tipo: "PARADA" as TipoNodo, corredor: "", lat: "-16.5", lng: "-68.13" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function guardar() {
    if (!f.codigo.trim() || !f.nombre.trim()) return toast.error("Código y nombre son obligatorios");
    if (simulado) return toast.info("Modo simulado: levante ms-rutas para registrar");
    try {
      await api.post("m1", "/nodos", {
        codigo: f.codigo.trim(),
        nombre: f.nombre.trim(),
        tipo: f.tipo,
        corredor: f.corredor.trim() || undefined,
        lat: Number(f.lat),
        lng: Number(f.lng),
      });
      toast.success("Parada registrada");
      onOpenChange(false);
      onCreado();
    } catch {}
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva parada o estación</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Código">
            <Input value={f.codigo} onChange={set("codigo")} placeholder="PAR-10" />
          </Campo>
          <Campo label="Tipo">
            <Select value={f.tipo} onValueChange={(v) => setF({ ...f, tipo: v as TipoNodo })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.replaceAll("_", " ").toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo label="Nombre" className="col-span-2">
            <Input value={f.nombre} onChange={set("nombre")} placeholder="Estación Central" />
          </Campo>
          <Campo label="Corredor (opcional)" className="col-span-2">
            <Input value={f.corredor} onChange={set("corredor")} placeholder="Corredor Norte-Sur" />
          </Campo>
          <Campo label="Latitud">
            <Input type="number" step="0.0001" value={f.lat} onChange={set("lat")} />
          </Campo>
          <Campo label="Longitud">
            <Input type="number" step="0.0001" value={f.lng} onChange={set("lng")} />
          </Campo>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={guardar}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AristaDialog({
  open,
  onOpenChange,
  nodos,
  simulado,
  onCreado,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  nodos: Nodo[];
  simulado: boolean;
  onCreado: () => void;
}) {
  const [f, setF] = useState({ origenId: "", destinoId: "", modo: "BUS" as ModoTransporte, lineaCodigo: "", distanciaKm: "1", minutosBase: "5", costoBaseBs: "1.5" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function guardar() {
    if (!f.origenId || !f.destinoId) return toast.error("Seleccione origen y destino");
    if (f.origenId === f.destinoId) return toast.error("El origen y el destino deben ser diferentes");
    if ([f.distanciaKm, f.minutosBase, f.costoBaseBs].some((v) => Number(v) < 0)) return toast.error("Los valores deben ser ≥ 0");
    if (simulado) return toast.info("Modo simulado: levante ms-rutas para registrar");
    try {
      await api.post("m1", "/aristas", {
        origenId: Number(f.origenId),
        destinoId: Number(f.destinoId),
        modo: f.modo,
        lineaCodigo: f.lineaCodigo.trim() || undefined,
        distanciaKm: Number(f.distanciaKm),
        minutosBase: Number(f.minutosBase),
        costoBaseBs: Number(f.costoBaseBs),
      });
      toast.success("Tramo registrado");
      onOpenChange(false);
      onCreado();
    } catch {}
  }

  const selectNodo = (k: "origenId" | "destinoId") => (
    <Select value={f[k]} onValueChange={(v) => setF({ ...f, [k]: v })}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Seleccionar..." />
      </SelectTrigger>
      <SelectContent>
        {nodos.map((n) => (
          <SelectItem key={n.id} value={String(n.id)}>
            {n.nombre}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo tramo</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <Campo label="Origen">{selectNodo("origenId")}</Campo>
          <Campo label="Destino">{selectNodo("destinoId")}</Campo>
          <Campo label="Modo">
            <Select value={f.modo} onValueChange={(v) => setF({ ...f, modo: v as ModoTransporte })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(MODOS) as ModoTransporte[]).map((m) => (
                  <SelectItem key={m} value={m}>
                    {MODOS[m].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo label="Línea (opcional)">
            <Input value={f.lineaCodigo} onChange={set("lineaCodigo")} placeholder="L1-NORTE" />
          </Campo>
          <Campo label="Distancia (km)">
            <Input type="number" min="0" step="0.1" value={f.distanciaKm} onChange={set("distanciaKm")} />
          </Campo>
          <Campo label="Tiempo (min)">
            <Input type="number" min="0" value={f.minutosBase} onChange={set("minutosBase")} />
          </Campo>
          <Campo label="Costo (Bs)">
            <Input type="number" min="0" step="0.5" value={f.costoBaseBs} onChange={set("costoBaseBs")} />
          </Campo>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={guardar}>Guardar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Campo({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={`grid gap-1.5 ${className ?? ""}`}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
