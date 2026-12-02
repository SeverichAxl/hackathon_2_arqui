"use client";

import { useState } from "react";
import { BadgePercent, Loader2, Receipt, Ticket, X } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MODOS, ModoChip } from "@/components/widgets";
import { api, formatMoney } from "@/lib/api";
import type { MedioPago, ModoTransporte, Tarifa, Viaje } from "@/lib/types";

const MODOS_PAGO: ModoTransporte[] = ["BUS", "METRO", "SCOOTER", "BICI", "CARPOOL", "CAMINATA"];
/** Regla del contrato (la calcula el backend; aquí solo se muestra la vista previa). */
const FACTOR = [1, 0.5, 0.25];
const DESC_PCT = [0, 50, 75];

export function CobrarViaje({
  medios,
  tarifas,
  simulado,
  onCobrado,
}: {
  medios: MedioPago[];
  tarifas: Tarifa[];
  simulado: boolean;
  onCobrado: () => void;
}) {
  const [medioId, setMedioId] = useState("");
  const [modos, setModos] = useState<ModoTransporte[]>(["BUS", "METRO"]);
  const [cobrando, setCobrando] = useState(false);
  const [comprobante, setComprobante] = useState<Viaje | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activos = medios.filter((m) => m.activo);
  const medio = activos.find((m) => String(m.id) === medioId);
  const tarifaDe = (modo: ModoTransporte) =>
    modo === "CAMINATA" ? 0 : Number(tarifas.find((t) => t.modo === modo && t.activo)?.montoBaseBs ?? 0);

  const preview = modos.map((modo, i) => {
    const bruto = tarifaDe(modo);
    const idx = Math.min(i, 2);
    return { modo, bruto, pct: DESC_PCT[idx], neto: bruto * FACTOR[idx] };
  });
  const total = preview.reduce((a, p) => ({ bruto: a.bruto + p.bruto, neto: a.neto + p.neto }), { bruto: 0, neto: 0 });

  async function cobrar() {
    if (!medio) return toast.error("Seleccione un medio de pago");
    if (modos.length === 0) return toast.error("Agregue al menos un modo de transporte");
    setError(null);
    if (simulado) return toast.info("Modo simulado: levante ms-pagos para cobrar");
    setCobrando(true);
    try {
      const v = await api.post<Viaje>("m3", "/viajes/cobrar", { medioPagoId: medio.id, modos });
      setComprobante(v);
      toast.success(`Viaje cobrado: ${formatMoney(v.montoCobradoBs)}`);
      onCobrado();
    } catch (e) {
      setComprobante(null);
      setError(e instanceof Error ? e.message : "No se pudo cobrar el viaje");
    } finally {
      setCobrando(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ticket className="size-4 text-primary" /> Cobrar viaje multimodal
          </CardTitle>
          <CardDescription>1er modo 100 % · 2do modo −50 % · 3er modo en adelante −75 %</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-1.5">
            <Label>Medio de pago</Label>
            <Select value={medioId} onValueChange={setMedioId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar tarjeta NFC, app o QR..." />
              </SelectTrigger>
              <SelectContent>
                {activos.map((m) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.tipo} · {m.codigo} · {m.titular} — {formatMoney(m.saldoBs)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>Secuencia de modos del viaje (en orden)</Label>
            <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-dashed p-2">
              {modos.length === 0 && <span className="text-xs text-muted-foreground">Agregue modos con los botones de abajo</span>}
              {modos.map((m, i) => (
                <span key={`${m}-${i}`} className="flex items-center gap-1">
                  <span className="text-xs text-muted-foreground">{i + 1}.</span>
                  <ModoChip modo={m} />
                  <button type="button" aria-label="Quitar" onClick={() => setModos(modos.filter((_, j) => j !== i))}>
                    <X className="size-3.5 text-muted-foreground hover:text-foreground" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {MODOS_PAGO.map((m) => {
                const Icono = MODOS[m].icon;
                return (
                  <Button key={m} variant="outline" size="sm" onClick={() => setModos([...modos, m])}>
                    <Icono /> {MODOS[m].label}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg bg-muted/40 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <BadgePercent className="size-3.5" /> Vista previa según tarifas vigentes
            </p>
            <div className="space-y-1 text-sm">
              {preview.map((p, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <ModoChip modo={p.modo} />
                    {p.pct > 0 && <span className="text-xs text-emerald-700">−{p.pct}%</span>}
                  </span>
                  <span>
                    {p.pct > 0 && <span className="mr-2 text-xs text-muted-foreground line-through">{formatMoney(p.bruto)}</span>}
                    {formatMoney(p.neto)}
                  </span>
                </div>
              ))}
              <div className="mt-2 flex justify-between border-t pt-2 font-semibold">
                <span>Total estimado</span>
                <span>{formatMoney(total.neto)}</span>
              </div>
              {medio && Number(medio.saldoBs) < total.neto && (
                <p className="text-xs text-destructive">El saldo de {medio.codigo} no alcanza para este viaje.</p>
              )}
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>Cobro rechazado</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button className="w-full" onClick={cobrar} disabled={cobrando || !medio || modos.length === 0}>
            {cobrando ? <Loader2 className="animate-spin" /> : <Receipt />} Cobrar viaje
          </Button>
        </CardContent>
      </Card>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="size-4 text-primary" /> Comprobante
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!comprobante ? (
            <p className="py-8 text-center text-sm text-muted-foreground">El comprobante aparecerá aquí tras el cobro.</p>
          ) : (
            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between">
                <span>Referencia</span>
                <span className="font-semibold">{comprobante.referenciaBancaria}</span>
              </div>
              <div className="flex justify-between">
                <span>Fecha</span>
                <span>{new Date(comprobante.ts).toLocaleString("es-BO")}</span>
              </div>
              <div className="space-y-1 border-y py-2">
                {comprobante.detalleTramos.map((t, i) => (
                  <div key={i} className="flex justify-between">
                    <span>
                      {t.orden ?? i + 1}. {t.modo} v{t.tarifaVersion}
                      {t.descuentoPct ? ` (−${t.descuentoPct}%)` : ""}
                    </span>
                    <span>{formatMoney(t.netoBs)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between">
                <span>Bruto</span>
                <span>{formatMoney(comprobante.montoBrutoBs)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Descuento multimodal</span>
                <span>−{formatMoney(comprobante.descuentoBs)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold">
                <span>Cobrado</span>
                <span>{formatMoney(comprobante.montoCobradoBs)}</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
