"use client";

import { useState } from "react";
import { History, Pencil, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { EstadoBadge, ModoChip } from "@/components/widgets";
import { api, formatMoney } from "@/lib/api";
import type { Tarifa } from "@/lib/types";

export function Tarifas({ tarifas, simulado, recargar }: { tarifas: Tarifa[]; simulado: boolean; recargar: () => void }) {
  const [editar, setEditar] = useState<Tarifa | null>(null);
  const vigentes = tarifas.filter((t) => t.activo);
  const historial = [...tarifas].sort((a, b) => a.modo.localeCompare(b.modo) || b.version - a.version);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {vigentes.map((t) => (
          <Card key={t.id}>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between">
                <ModoChip modo={t.modo} />
                <span className="text-xs text-muted-foreground">v{t.version}</span>
              </div>
              <p className="text-2xl font-semibold">{formatMoney(t.montoBaseBs)}</p>
              <Button variant="outline" size="sm" className="w-full" onClick={() => setEditar(t)}>
                <Pencil /> Cambiar tarifa
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4 text-primary" /> Historial de versiones
          </CardTitle>
          <CardDescription className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" /> Las tarifas nunca se sobrescriben: cada cambio crea una versión y se envía a Auditoría.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {historial.length === 0 ? (
            <EmptyState />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Modo</TableHead>
                  <TableHead>Versión</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead>Vigencia</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historial.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <ModoChip modo={t.modo} />
                    </TableCell>
                    <TableCell className="font-mono text-xs">v{t.version}</TableCell>
                    <TableCell className="text-right font-medium">{formatMoney(t.montoBaseBs)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(t.vigenteDesde).toLocaleDateString("es-BO")} →{" "}
                      {t.vigenteHasta ? new Date(t.vigenteHasta).toLocaleDateString("es-BO") : "actual"}
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-xs">{t.motivo ?? "—"}</TableCell>
                    <TableCell>
                      <EstadoBadge estado={t.activo ? "VIGENTE" : "HISTÓRICA"} tono={t.activo ? "ok" : "neutro"} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CambiarTarifaDialog tarifa={editar} onClose={() => setEditar(null)} simulado={simulado} onCambiada={recargar} />
    </div>
  );
}

function CambiarTarifaDialog({ tarifa, onClose, simulado, onCambiada }: { tarifa: Tarifa | null; onClose: () => void; simulado: boolean; onCambiada: () => void }) {
  const [monto, setMonto] = useState("");
  const [motivo, setMotivo] = useState("");

  async function guardar() {
    if (!tarifa) return;
    if (!(Number(monto) > 0)) return toast.error("El nuevo monto debe ser mayor a 0");
    if (!motivo.trim()) return toast.error("El motivo regulatorio es obligatorio");
    if (simulado) return toast.info("Modo simulado: levante ms-pagos para cambiar tarifas");
    try {
      await api.post("m3", "/tarifas/cambiar", { modo: tarifa.modo, nuevoMontoBs: Number(monto), motivo: motivo.trim(), creadoPor: "admin.tarifas" });
      toast.success(`Tarifa ${tarifa.modo} actualizada a v${tarifa.version + 1} (registrada en auditoría)`);
      setMonto("");
      setMotivo("");
      onClose();
      onCambiada();
    } catch {}
  }

  return (
    <Dialog open={!!tarifa} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar tarifa {tarifa?.modo}</DialogTitle>
          <DialogDescription>
            Vigente: {tarifa ? formatMoney(tarifa.montoBaseBs) : ""} (v{tarifa?.version}). Se creará la versión v{(tarifa?.version ?? 0) + 1}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label>Nuevo monto (Bs)</Label>
            <Input type="number" min="0.1" step="0.1" value={monto} onChange={(e) => setMonto(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label>Motivo regulatorio</Label>
            <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ajuste trimestral IPC" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={guardar}>Crear nueva versión</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
