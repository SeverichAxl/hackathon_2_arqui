"use client";

import { useState } from "react";
import { Ban, CreditCard, Nfc, Plus, QrCode, Search, Smartphone, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { EstadoBadge } from "@/components/widgets";
import { api, formatMoney } from "@/lib/api";
import type { MedioPago, TipoMedioPago } from "@/lib/types";

export const ICONO_MEDIO: Record<TipoMedioPago, typeof Nfc> = { NFC: Nfc, APP: Smartphone, QR: QrCode };

export function MediosPago({ medios, simulado, recargar }: { medios: MedioPago[]; simulado: boolean; recargar: () => void }) {
  const [q, setQ] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const [recarga, setRecarga] = useState<MedioPago | null>(null);
  const [baja, setBaja] = useState<MedioPago | null>(null);

  const filtrados = medios.filter((m) => `${m.codigo} ${m.titular}`.toLowerCase().includes(q.toLowerCase()));

  async function darBaja() {
    if (!baja) return;
    if (simulado) return toast.info("Modo simulado: levante ms-pagos para dar de baja");
    try {
      await api.patch("m3", `/medios-pago/${baja.id}/baja`);
      toast.success(`Medio ${baja.codigo} dado de baja`);
      recargar();
    } catch {}
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="size-4 text-primary" /> Medios de pago ({medios.length})
        </CardTitle>
        <Button size="sm" onClick={() => setNuevo(true)}>
          <Plus /> Nuevo medio
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Buscar por código o titular..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {filtrados.length === 0 ? (
          <EmptyState />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medio</TableHead>
                <TableHead>Titular</TableHead>
                <TableHead>Entidad</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtrados.map((m) => {
                const Icono = ICONO_MEDIO[m.tipo] ?? CreditCard;
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <span className="flex items-center gap-2">
                        <Icono className="size-4 text-primary" />
                        <span className="font-mono text-xs">{m.codigo}</span>
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{m.titular}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{m.entidadFinanciera}</TableCell>
                    <TableCell className="text-right font-semibold">{formatMoney(m.saldoBs)}</TableCell>
                    <TableCell>
                      <EstadoBadge estado={m.activo ? "ACTIVO" : "INACTIVO"} />
                    </TableCell>
                    <TableCell className="space-x-1 text-right">
                      <Button variant="outline" size="sm" disabled={!m.activo} onClick={() => setRecarga(m)}>
                        <Wallet /> Recargar
                      </Button>
                      <Button variant="ghost" size="icon" disabled={!m.activo} aria-label="Dar de baja" onClick={() => setBaja(m)}>
                        <Ban className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <NuevoMedioDialog open={nuevo} onOpenChange={setNuevo} simulado={simulado} onCreado={recargar} />
      <RecargaDialog medio={recarga} onClose={() => setRecarga(null)} simulado={simulado} onRecargado={recargar} />
      <ConfirmDialog
        open={!!baja}
        onOpenChange={(o) => !o && setBaja(null)}
        title="Dar de baja medio de pago"
        description={`${baja?.codigo ?? ""} quedará inactivo y no podrá pagar viajes. El historial se conserva.`}
        confirmLabel="Dar de baja"
        onConfirm={darBaja}
      />
    </Card>
  );
}

function NuevoMedioDialog({ open, onOpenChange, simulado, onCreado }: { open: boolean; onOpenChange: (o: boolean) => void; simulado: boolean; onCreado: () => void }) {
  const [f, setF] = useState({ codigo: "", titular: "", tipo: "NFC" as TipoMedioPago, saldo: "20", entidad: "Banco Unión" });

  async function guardar() {
    if (!f.codigo.trim() || !f.titular.trim()) return toast.error("Código y titular son obligatorios");
    if (Number(f.saldo) < 0) return toast.error("El saldo inicial no puede ser negativo");
    if (simulado) return toast.info("Modo simulado: levante ms-pagos para registrar");
    try {
      await api.post("m3", "/medios-pago", {
        codigo: f.codigo.trim(),
        titular: f.titular.trim(),
        tipo: f.tipo,
        saldoInicialBs: Number(f.saldo),
        entidadFinanciera: f.entidad.trim() || undefined,
      });
      toast.success("Medio de pago registrado");
      onOpenChange(false);
      setF({ ...f, codigo: "", titular: "" });
      onCreado();
    } catch {}
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo medio de pago</DialogTitle>
          <DialogDescription>Tarjeta física NFC, billetera en app móvil o código QR.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 grid grid-cols-3 gap-2">
            {(["NFC", "APP", "QR"] as TipoMedioPago[]).map((t) => {
              const Icono = ICONO_MEDIO[t];
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setF({ ...f, tipo: t })}
                  className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-xs ${f.tipo === t ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}
                >
                  <Icono className="size-5" /> {t === "APP" ? "App móvil" : t}
                </button>
              );
            })}
          </div>
          <div className="grid gap-1.5">
            <Label>Código</Label>
            <Input value={f.codigo} onChange={(e) => setF({ ...f, codigo: e.target.value })} placeholder={`${f.tipo}-0001`} />
          </div>
          <div className="grid gap-1.5">
            <Label>Saldo inicial (Bs)</Label>
            <Input type="number" min="0" step="0.5" value={f.saldo} onChange={(e) => setF({ ...f, saldo: e.target.value })} />
          </div>
          <div className="col-span-2 grid gap-1.5">
            <Label>Titular</Label>
            <Input value={f.titular} onChange={(e) => setF({ ...f, titular: e.target.value })} placeholder="Nombre del ciudadano" />
          </div>
          <div className="col-span-2 grid gap-1.5">
            <Label>Entidad financiera</Label>
            <Select value={f.entidad} onValueChange={(v) => setF({ ...f, entidad: v })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["Banco Unión", "BNB", "Banco Mercantil Santa Cruz", "BancoSol"].map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={guardar}>Registrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RecargaDialog({ medio, onClose, simulado, onRecargado }: { medio: MedioPago | null; onClose: () => void; simulado: boolean; onRecargado: () => void }) {
  const [monto, setMonto] = useState("20");

  async function recargar() {
    if (!medio) return;
    if (!(Number(monto) > 0)) return toast.error("El monto debe ser mayor a 0");
    if (simulado) return toast.info("Modo simulado: levante ms-pagos para recargar");
    try {
      await api.post("m3", `/medios-pago/${medio.id}/recargas`, { montoBs: Number(monto) });
      toast.success(`Recarga de ${formatMoney(monto)} aplicada a ${medio.codigo}`);
      onClose();
      onRecargado();
    } catch {}
  }

  return (
    <Dialog open={!!medio} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Recargar saldo</DialogTitle>
          <DialogDescription>
            {medio?.codigo} · {medio?.titular} · saldo actual {medio ? formatMoney(medio.saldoBs) : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="flex gap-2">
            {[10, 20, 50, 100].map((v) => (
              <Button key={v} variant={Number(monto) === v ? "default" : "outline"} size="sm" onClick={() => setMonto(String(v))}>
                Bs {v}
              </Button>
            ))}
          </div>
          <div className="grid gap-1.5">
            <Label>Monto (Bs)</Label>
            <Input type="number" min="0.5" step="0.5" value={monto} onChange={(e) => setMonto(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={recargar}>
            <Wallet /> Recargar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
