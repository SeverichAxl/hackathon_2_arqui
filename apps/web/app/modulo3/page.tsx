"use client";

import { CircleDollarSign, CreditCard, History, PiggyBank, Receipt, Tags, Ticket } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { KpiCard } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import { DataSourceBadge, EstadoBadge, ModoChip } from "@/components/widgets";
import { formatMoney } from "@/lib/api";
import { mockMediosPago, mockStatsPagos, mockTarifas, mockViajes } from "@/lib/mocks";
import type { MedioPago, StatsPagos, Tarifa, Viaje } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { CobrarViaje } from "./cobrar-viaje";
import { MediosPago } from "./medios-pago";
import { Tarifas } from "./tarifas";

/** Módulo 3 – Pago Unificado (ms-pagos :3003). Dueña front: Luciana · Back: Laura. HU-09 a HU-13. */
export default function Modulo3Page() {
  const medios = useApi<MedioPago[]>("m3", "/medios-pago", mockMediosPago);
  const tarifas = useApi<Tarifa[]>("m3", "/tarifas", mockTarifas);
  const viajes = useApi<Viaje[]>("m3", "/viajes", mockViajes);
  const stats = useApi<StatsPagos>("m3", "/stats", mockStatsPagos);
  const simulado = medios.isMock;
  const nombreMedio = (id: number) => medios.data.find((m) => m.id === id)?.codigo ?? `#${id}`;

  const refrescar = () => {
    void medios.reload();
    void viajes.reload();
    void stats.reload();
  };

  return (
    <>
      <PageHeader
        title="Pago Unificado"
        description="Tarjeta NFC, app móvil y QR con descuento automático por transbordo multimodal"
        actions={<DataSourceBadge isMock={simulado} />}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Viajes pagados" value={stats.data.totalViajesPagados} icon={Ticket} />
        <KpiCard label="Recaudación" value={formatMoney(stats.data.recaudacionTotalBs)} icon={CircleDollarSign} />
        <KpiCard label="Ahorro ciudadano" value={formatMoney(stats.data.ahorroCiudadanosBs)} icon={PiggyBank} hint="Descuentos por transbordo" />
      </div>

      <Tabs defaultValue="cobrar">
        <TabsList className="mb-4">
          <TabsTrigger value="cobrar">
            <Receipt /> Cobrar viaje
          </TabsTrigger>
          <TabsTrigger value="medios">
            <CreditCard /> Medios de pago
          </TabsTrigger>
          <TabsTrigger value="historial">
            <History /> Historial
          </TabsTrigger>
          <TabsTrigger value="tarifas">
            <Tags /> Tarifas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cobrar">
          <CobrarViaje medios={medios.data} tarifas={tarifas.data} simulado={simulado} onCobrado={refrescar} />
        </TabsContent>

        <TabsContent value="medios">
          <MediosPago medios={medios.data} simulado={simulado} recargar={refrescar} />
        </TabsContent>

        <TabsContent value="historial">
          <Card>
            <CardContent>
              {viajes.data.length === 0 ? (
                <EmptyState title="Sin viajes" description="Los viajes cobrados aparecerán aquí." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Medio</TableHead>
                      <TableHead>Modos</TableHead>
                      <TableHead className="text-right">Bruto</TableHead>
                      <TableHead className="text-right">Descuento</TableHead>
                      <TableHead className="text-right">Cobrado</TableHead>
                      <TableHead>Referencia</TableHead>
                      <TableHead>Estado</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viajes.data.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="whitespace-nowrap text-xs">{new Date(v.ts).toLocaleString("es-BO")}</TableCell>
                        <TableCell className="font-mono text-xs">{nombreMedio(v.medioPagoId)}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {v.modos.map((m, i) => (
                              <ModoChip key={`${m}-${i}`} modo={m} />
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{formatMoney(v.montoBrutoBs)}</TableCell>
                        <TableCell className="text-right text-emerald-700">−{formatMoney(v.descuentoBs)}</TableCell>
                        <TableCell className="text-right font-semibold">{formatMoney(v.montoCobradoBs)}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{v.referenciaBancaria}</TableCell>
                        <TableCell>
                          <EstadoBadge estado={v.estado} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tarifas">
          <Tarifas tarifas={tarifas.data} simulado={simulado} recargar={() => void tarifas.reload()} />
        </TabsContent>
      </Tabs>
    </>
  );
}
