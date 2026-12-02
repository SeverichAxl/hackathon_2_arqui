import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * KPI porcentual con barra de progreso (puntualidad, ocupación, SLA, batería…).
 * `meta` marca el umbral esperado: por debajo se pinta en ámbar.
 */
export function ProgressKpi({
  label,
  value,
  meta,
  hint,
  icon: Icon,
  invertir = false,
}: {
  label: string;
  value: number;
  meta?: number;
  hint?: string;
  icon: LucideIcon;
  /** true si un valor alto es malo (ej. ocupación, congestión) */
  invertir?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const bien = meta === undefined ? true : invertir ? pct <= meta : pct >= meta;
  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight">{pct.toFixed(1)}%</p>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="size-5" />
          </div>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full transition-all", bien ? "bg-emerald-500" : "bg-amber-500")}
            style={{ width: `${pct}%` }}
          />
        </div>
        {(hint || meta !== undefined) && (
          <p className="text-xs text-muted-foreground">
            {hint}
            {hint && meta !== undefined && " · "}
            {meta !== undefined && `Meta ${invertir ? "≤" : "≥"} ${meta}%`}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
