"use client";

import { Cell, Pie, PieChart } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { EmptyState } from "@/components/shared/empty-state";
import type { Conteo } from "@/lib/types";

/**
 * Dona para distribuciones (pagos por método, rutas por modo, unidades por estado…).
 * <DonutChartCard title="Pagos por método" data={stats.porMetodoPago} />
 */
export function DonutChartCard({
  title,
  description,
  data,
  centroLabel = "Total",
  className,
}: {
  title: string;
  description?: string;
  data: Conteo[];
  centroLabel?: string;
  className?: string;
}) {
  const total = data.reduce((acc, d) => acc + d.cantidad, 0);
  const config = Object.fromEntries(
    data.map((d, i) => [d.nombre, { label: d.nombre, color: `var(--chart-${(i % 5) + 1})` }]),
  ) satisfies ChartConfig;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <EmptyState />
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative">
              <ChartContainer config={config} className="aspect-square h-44">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="nombre" hideLabel />} />
                  <Pie data={data} dataKey="cantidad" nameKey="nombre" innerRadius={52} outerRadius={78} strokeWidth={2}>
                    {data.map((d, i) => (
                      <Cell key={d.nombre} fill={`var(--chart-${(i % 5) + 1})`} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-semibold">{total.toLocaleString("es-BO")}</span>
                <span className="text-xs text-muted-foreground">{centroLabel}</span>
              </div>
            </div>
            <ul className="w-full space-y-2 text-sm">
              {data.map((d, i) => (
                <li key={d.nombre} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-sm" style={{ background: `var(--chart-${(i % 5) + 1})` }} />
                    {d.nombre}
                  </span>
                  <span className="text-muted-foreground">
                    {d.cantidad.toLocaleString("es-BO")} · {((d.cantidad / total) * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
