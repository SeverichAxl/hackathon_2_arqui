"use client";

import { Activity, Bike, Bus, CircleDollarSign, Leaf, ShieldCheck, Timer, Users } from "lucide-react";
import { KpiCard } from "@/components/shared/kpi-card";
import { PageHeader } from "@/components/shared/page-header";
import {
  BarChartCard,
  DataSourceBadge,
  DonutChartCard,
  EstadoBadge,
  ProgressKpi,
  ServiceHealthCard,
} from "@/components/widgets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/api";
import {
  mockStatsAuditoria,
  mockStatsCongestion,
  mockStatsMovilidad,
  mockStatsPagos,
  mockStatsRutas,
  mockStatsTransporte,
} from "@/lib/mocks";
import type {
  StatsAuditoria,
  StatsCongestion,
  StatsMovilidad,
  StatsPagos,
  StatsRutas,
  StatsTransporte,
} from "@/lib/types";
import { useApi } from "@/lib/use-api";

/** Panel de Analítica (MVP 3 – VIII): agrega GET /stats de los 6 microservicios. Dueña: Luciana. */
export default function PanelAnaliticaPage() {
  const rutas = useApi<StatsRutas>("m1", "/stats", mockStatsRutas);
  const transporte = useApi<StatsTransporte>("m2", "/stats", mockStatsTransporte);
  const pagos = useApi<StatsPagos>("m3", "/stats", mockStatsPagos);
  const movilidad = useApi<StatsMovilidad>("m4", "/stats", mockStatsMovilidad);
  const congestion = useApi<StatsCongestion>("m5", "/stats", mockStatsCongestion);
  const auditoria = useApi<StatsAuditoria>("m6", "/stats", mockStatsAuditoria);

  const algunMock = [rutas, transporte, pagos, movilidad, congestion, auditoria].some((r) => r.isMock);
  const co2Kg = rutas.data.co2EvitadoTotalG / 1000;
  const m = movilidad.data;

  return (
    <>
      <PageHeader
        title="Panel de Analítica"
        description="KPIs de movilidad en tiempo real para la Alcaldía"
        actions={<DataSourceBadge isMock={algunMock} />}
      />

      {/* KPIs principales del kata (inciso VIII) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Emisiones evitadas"
          value={`${co2Kg.toLocaleString("es-BO", { maximumFractionDigits: 1 })} kg`}
          icon={Leaf}
          hint={`${rutas.data.rutasPlanificadas} rutas planificadas`}
        />
        <ProgressKpi
          label="Índice de puntualidad"
          value={transporte.data.indicePuntualidadPct}
          meta={85}
          icon={Timer}
          hint={`${transporte.data.vehiculosActivos} vehículos activos`}
        />
        <ProgressKpi
          label="Ocupación promedio"
          value={transporte.data.ocupacionPromedioPct}
          meta={85}
          invertir
          icon={Users}
          hint={`${transporte.data.velocidadPromedioKmh} km/h promedio`}
        />
        <KpiCard
          label="Recaudación"
          value={formatMoney(pagos.data.recaudacionTotalBs)}
          icon={CircleDollarSign}
          hint={`Ahorro ciudadano ${formatMoney(pagos.data.ahorroCiudadanosBs)}`}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <BarChartCard
          className="lg:col-span-2"
          title="Flujo por corredor"
          description="Vehículos en circulación por corredor"
          data={transporte.data.flujoPorCorredor}
          xKey="corredor"
          series={[{ key: "vehiculos", label: "Vehículos" }]}
        />
        <ServiceHealthCard />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <DonutChartCard
          title="Viajes por modo"
          data={rutas.data.porModo.filter((p) => p.cantidad > 0).map((p) => ({ nombre: p.modo, cantidad: p.cantidad }))}
          centroLabel="viajes"
        />
        <DonutChartCard title="Pagos por método" data={pagos.data.porMetodoPago.map((p) => ({ nombre: p.tipo, cantidad: p.cantidad }))} centroLabel="viajes" />
        <DonutChartCard
          title="Micromovilidad"
          centroLabel="unidades"
          data={[
            { nombre: "Disponibles", cantidad: m.disponibles },
            { nombre: "En uso", cantidad: m.enUso },
            { nombre: "Dañadas", cantidad: m.danadas },
          ]}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ProgressKpi
          label="Cumplimiento SLA re-enrutamiento"
          value={congestion.data.cumplimientoSla10sPct}
          meta={95}
          icon={Activity}
          hint={`${congestion.data.totalReenrutamientos} re-enrutamientos · ${(congestion.data.slaPromedioMs / 1000).toFixed(1)} s prom.`}
        />
        <KpiCard
          label="Corredores críticos"
          value={congestion.data.corredoresCriticos}
          icon={Bus}
          hint={`Índice promedio ${congestion.data.indiceCongestionPromedio.toFixed(2)}`}
        />
        <KpiCard
          label="Unidades compartidas"
          value={m.totalUnidades}
          icon={Bike}
          hint={`${m.reservasActivas} reservas activas`}
        />
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <ShieldCheck className="size-4" /> Auditoría regulatoria
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <EstadoBadge estado={auditoria.data.integro ? "ÍNTEGRA" : "ALTERADA"} tono={auditoria.data.integro ? "ok" : "error"} />
            <p className="text-2xl font-semibold">{auditoria.data.total} eventos</p>
            <p className="text-xs text-muted-foreground">{auditoria.data.checkpointsCerrados} trimestre(s) sellado(s)</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
