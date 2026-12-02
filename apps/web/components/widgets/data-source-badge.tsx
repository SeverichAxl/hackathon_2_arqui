import { cn } from "@/lib/utils";

/** Indica si la pantalla muestra datos en vivo o simulados (servicio caído). */
export function DataSourceBadge({ isMock, className }: { isMock: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        isMock ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", isMock ? "bg-amber-500" : "bg-emerald-500")} />
      {isMock ? "Datos simulados" : "En vivo"}
    </span>
  );
}
