"use client";

import { History, Map, Navigation } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { DataSourceBadge, EstadoBadge } from "@/components/widgets";
import { mockAristas, mockNodos } from "@/lib/mocks";
import type { Arista, Nodo, PlanRuta } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ModoChip } from "@/components/widgets/modo-chip";
import { Planificador } from "./planificador";
import { RedTransporte } from "./red-transporte";

/** Módulo 1 – Rutas Multimodales (ms-rutas :3001). Dueña front: Luciana · Back: Jean. HU-01 a HU-04. */
export default function Modulo1Page() {
  const nodos = useApi<Nodo[]>("m1", "/nodos", mockNodos);
  const aristas = useApi<Arista[]>("m1", "/aristas", mockAristas);
  const historial = useApi<PlanRuta[]>("m1", "/rutas/historial", []);
  const simulado = nodos.isMock;

  const recargar = () => {
    void nodos.reload();
    void aristas.reload();
  };

  return (
    <>
      <PageHeader
        title="Rutas Multimodales"
        description="Planificación óptima por tiempo, costo y huella de CO₂ sobre la red de transporte"
        actions={<DataSourceBadge isMock={simulado} />}
      />
      <Tabs defaultValue="planificar">
        <TabsList className="mb-4">
          <TabsTrigger value="planificar">
            <Navigation /> Planificar
          </TabsTrigger>
          <TabsTrigger value="red">
            <Map /> Red de transporte
          </TabsTrigger>
          <TabsTrigger value="historial" onClick={() => void historial.reload()}>
            <History /> Historial
          </TabsTrigger>
        </TabsList>

        <TabsContent value="planificar">
          <Planificador nodos={nodos.data} simulado={simulado} />
        </TabsContent>

        <TabsContent value="red">
          <RedTransporte nodos={nodos.data} aristas={aristas.data} simulado={simulado} recargar={recargar} />
        </TabsContent>

        <TabsContent value="historial">
          <Card>
            <CardContent>
              {historial.data.length === 0 ? (
                <EmptyState title="Sin viajes" description="Las rutas planificadas aparecerán aquí." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Criterio</TableHead>
                      <TableHead>Modos</TableHead>
                      <TableHead className="text-right">Tiempo</TableHead>
                      <TableHead className="text-right">Costo</TableHead>
                      <TableHead className="text-right">CO₂ evitado</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Privacidad</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historial.data.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">{p.id}</TableCell>
                        <TableCell className="text-xs">{p.criterio}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {p.modosUsados.map((m) => (
                              <ModoChip key={m} modo={m} />
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{p.tiempoTotalMin} min</TableCell>
                        <TableCell className="text-right">Bs {Number(p.costoTotalBs).toFixed(2)}</TableCell>
                        <TableCell className="text-right">{Math.round(p.co2EvitadoG)} g</TableCell>
                        <TableCell>
                          <EstadoBadge estado={p.estado} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.ubicacionPurgadaEn ? "Anonimizada" : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
