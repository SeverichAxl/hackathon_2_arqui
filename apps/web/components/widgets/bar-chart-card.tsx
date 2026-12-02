"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { EmptyState } from "@/components/shared/empty-state";

export interface SerieBarra {
  key: string;
  label: string;
  /** var(--chart-1..5) por defecto según el orden */
  color?: string;
}

/**
 * Gráfico de barras genérico.
 * <BarChartCard title="Flujo por corredor" data={stats.flujoPorCorredor} xKey="corredor" series={[{ key: "vehiculos", label: "Vehículos" }]} />
 */
export function BarChartCard<T extends object>({
  title,
  description,
  data,
  xKey,
  series,
  horizontal = false,
  className,
}: {
  title: string;
  description?: string;
  data: T[];
  xKey: keyof T & string;
  series: SerieBarra[];
  horizontal?: boolean;
  className?: string;
}) {
  const config = Object.fromEntries(
    series.map((s, i) => [s.key, { label: s.label, color: s.color ?? `var(--chart-${(i % 5) + 1})` }]),
  ) satisfies ChartConfig;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <EmptyState />
        ) : (
          <ChartContainer config={config} className="h-64 w-full">
            <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"}>
              <CartesianGrid vertical={horizontal} horizontal={!horizontal} />
              {horizontal ? (
                <>
                  <XAxis type="number" hide />
                  <YAxis dataKey={xKey as string} type="category" tickLine={false} axisLine={false} width={110} />
                </>
              ) : (
                <XAxis dataKey={xKey as string} tickLine={false} axisLine={false} />
              )}
              <ChartTooltip content={<ChartTooltipContent />} />
              {series.length > 1 && <ChartLegend content={<ChartLegendContent />} />}
              {series.map((s) => (
                <Bar key={s.key} dataKey={s.key} fill={`var(--color-${s.key})`} radius={6} />
              ))}
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
