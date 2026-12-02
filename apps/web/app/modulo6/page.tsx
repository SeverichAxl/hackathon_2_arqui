"use client";

import { useCallback, useEffect, useState } from "react";
import { FileCheck2, Hash, Printer, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/shared/page-header";
import { DataSourceBadge } from "@/components/widgets";
import { PrintableDocument } from "@/components/shared/printable-document";
import { api, type EventoAuditoria, type VerificacionIntegridad } from "@/lib/api";

// Dueña: Luciana – Auditoría Regulatoria (ms-modulo6: Append-Only + Hash Encadenado SHA-256)
export default function Modulo6Page() {
  const [eventos, setEventos] = useState<EventoAuditoria[]>([]);
  const [verificacion, setVerificacion] = useState<VerificacionIntegridad | null>(null);
  const [cadenaFiltro, setCadenaFiltro] = useState<string>("TODAS");
  const [loading, setLoading] = useState(false);
  const [modoImpresion, setModoImpresion] = useState(false);
  const [simulado, setSimulado] = useState(false);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const query = cadenaFiltro !== "TODAS" ? `?cadena=${cadenaFiltro}` : "";
      const [lista, verif] = await Promise.all([
        api.get<EventoAuditoria[]>("m6", `/eventos${query}`),
        api.get<VerificacionIntegridad>("m6", "/eventos/verificar"),
      ]);
      setEventos(lista);
      setVerificacion(verif);
      setSimulado(false);
    } catch {
      setSimulado(true);
      // Datos simulados del contrato mientras ms-modulo6 no esté levantado
      setEventos([
        {
          id: 1,
          cadena: "REENRUTAMIENTO",
          secuencia: 1,
          eventoOrigenId: "11111111-1111-4111-8111-000000000001",
          correlacionId: "CORR-ORD-101",
          tipo: "REENRUTAMIENTO",
          etapa: "EMITIDO",
          servicioOrigen: "ms-congestion",
          entidad: "OrdenReenrutamiento",
          entidadId: "ORD-101",
          actorTipo: "SISTEMA",
          actorId: "motor-prediccion-s3",
          payloadAntes: { corredor: "COR-NS", paradas: ["PAR-01", "PAR-02"] },
          payloadDespues: { motivo: "CONGESTION_PREDICHA", slaMs: 4120 },
          hashPrevio: "GENESIS",
          hashActual: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
          ts: new Date().toISOString(),
        },
        {
          id: 2,
          cadena: "TARIFA",
          secuencia: 1,
          eventoOrigenId: "22222222-2222-4222-8222-000000000001",
          tipo: "CAMBIO_TARIFA",
          etapa: "TARIFA_CREADA",
          servicioOrigen: "ms-pagos",
          entidad: "Tarifa",
          entidadId: "METRO-v2",
          actorTipo: "USUARIO",
          actorId: "admin.tarifas",
          payloadAntes: { modo: "METRO", montoBaseBs: 2.5, version: 1 },
          payloadDespues: { modo: "METRO", montoBaseBs: 3.0, version: 2 },
          hashPrevio: "GENESIS",
          hashActual: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
          ts: new Date().toISOString(),
        },
      ]);
      setVerificacion({
        integro: true,
        algoritmo: "SHA-256 Encadenado (Append-Only)",
        totalVerificados: 2,
        cadenas: [
          { cadena: "REENRUTAMIENTO", eventos: 1, integro: true, ultimoHash: "8f434346..." },
          { cadena: "TARIFA", eventos: 1, integro: true, ultimoHash: "e3b0c442..." },
        ],
      });
    } finally {
      setLoading(false);
    }
  }, [cadenaFiltro]);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const textoReporteTrimestral = `INFORME REGULATORIO TRIMESTRAL – ENTE REGULADOR NACIONAL DE TRANSPORTE
================================================================================
Plataforma auditada: UrbanFlow Technologies Ltda.
Periodo: 2026-T4 | Fecha de corte: ${new Date().toLocaleString("es-BO")}
Integridad criptográfica: ${verificacion?.integro !== false ? "VERIFICADA E ÍNTEGRA (SHA-256 ENCADENADO)" : "ALERTA DE ALTERACIÓN"}
Total eslabones verificados: ${verificacion?.totalVerificados ?? eventos.length}

TRAZABILIDAD INMUTABLE DE RE-ENRUTAMIENTOS Y CAMBIOS DE TARIFA:
${eventos
  .map(
    (e) =>
      `[${e.cadena} #${e.secuencia}] ${new Date(e.ts).toLocaleString("es-BO")} | ${e.tipo} (${e.etapa})
  Origen: ${e.servicioOrigen} | Recurso: ${e.entidad} (${e.entidadId}) | Actor: ${e.actorTipo} ${e.actorId ?? ""}
  Hash Previo: ${e.hashPrevio}
  Hash Actual: ${e.hashActual}`,
  )
  .join("\n\n")}
================================================================================
Registro WORM (Write-Once, Read-Many): sin operaciones UPDATE ni DELETE habilitadas.`;

  const esIntegro = verificacion?.integro !== false;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <PageHeader
          title="Auditoría Regulatoria Trimestral"
          description="Trazabilidad append-only con hash encadenado SHA-256 para re-enrutamientos y cambios de tarifa."
        />
        <div className="flex items-center gap-2">
          <DataSourceBadge isMock={simulado} />
          <Select value={cadenaFiltro} onValueChange={setCadenaFiltro}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrar cadena" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODAS">Todas las cadenas</SelectItem>
              <SelectItem value="REENRUTAMIENTO">Cadena Re-enrutamiento</SelectItem>
              <SelectItem value="TARIFA">Cadena Tarifas</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={cargarDatos} disabled={loading}>
            <RefreshCw className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`} />
            Verificar Cadena
          </Button>
          <Button size="sm" onClick={() => setModoImpresion(!modoImpresion)}>
            {modoImpresion ? <FileCheck2 className="mr-2 size-4" /> : <Printer className="mr-2 size-4" />}
            {modoImpresion ? "Volver al Libro" : "Reporte Trimestral"}
          </Button>
        </div>
      </div>

      {modoImpresion ? (
        <PrintableDocument
          title="Certificado Trimestral de Trazabilidad Regulatoria"
          footer={
            <div className="flex justify-around text-center text-xs">
              <div className="w-56 border-t pt-2">Ente Regulador Nacional de Transporte</div>
              <div className="w-56 border-t pt-2">Auditoría UrbanFlow Technologies</div>
            </div>
          }
        >
          {textoReporteTrimestral}
        </PrintableDocument>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-3 print:hidden">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Integridad de Cadenas</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-2">
                {esIntegro ? (
                  <ShieldCheck className="size-6 text-emerald-600" />
                ) : (
                  <ShieldAlert className="size-6 text-destructive" />
                )}
                <div>
                  <p className={`text-xl font-bold ${esIntegro ? "text-emerald-600" : "text-destructive"}`}>
                    {esIntegro ? "ÍNTEGRA (100%)" : "ALTERACIÓN DETECTADA"}
                  </p>
                  <p className="text-xs text-muted-foreground">{verificacion?.algoritmo ?? "SHA-256 Encadenado"}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Eslabones Verificados</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{verificacion?.totalVerificados ?? eventos.length}</div>
                <p className="text-xs text-muted-foreground">Almacenamiento Append-Only sin baja ni edición</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Cadenas Activas</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {(verificacion?.cadenas ?? []).map((c) => (
                  <Badge key={c.cadena} variant={c.integro ? "secondary" : "destructive"}>
                    {c.cadena}: {c.eventos} ev.
                  </Badge>
                ))}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Hash className="size-4 text-primary" />
                Libro Inmutable de Eventos Auditables
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cadena / Sec.</TableHead>
                    <TableHead>Fecha UTC</TableHead>
                    <TableHead>Tipo / Etapa</TableHead>
                    <TableHead>Origen / Entidad</TableHead>
                    <TableHead>Hash Previo → Hash Actual (SHA-256)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventos.map((ev) => (
                    <TableRow key={ev.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {ev.cadena} #{ev.secuencia}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs">
                        {new Date(ev.ts).toLocaleString("es-BO")}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs">
                          {ev.etapa}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className="font-medium">{ev.servicioOrigen}</span> · {ev.entidadId}
                      </TableCell>
                      <TableCell className="max-w-[260px] truncate font-mono text-[11px] text-muted-foreground">
                        {ev.hashPrevio.slice(0, 10)}… → {ev.hashActual.slice(0, 16)}…
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
