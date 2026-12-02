import { Bike, Bus, Car, Footprints, TrainFront, Zap, type LucideIcon } from "lucide-react";
import type { ModoTransporte } from "@/lib/types";
import { cn } from "@/lib/utils";

export const MODOS: Record<ModoTransporte, { label: string; icon: LucideIcon; clase: string }> = {
  BUS: { label: "Bus", icon: Bus, clase: "bg-sky-100 text-sky-800" },
  METRO: { label: "Metro", icon: TrainFront, clase: "bg-rose-100 text-rose-800" },
  SCOOTER: { label: "Scooter", icon: Zap, clase: "bg-amber-100 text-amber-800" },
  BICI: { label: "Bici", icon: Bike, clase: "bg-emerald-100 text-emerald-800" },
  CARPOOL: { label: "Carpool", icon: Car, clase: "bg-violet-100 text-violet-800" },
  CAMINATA: { label: "Caminata", icon: Footprints, clase: "bg-muted text-muted-foreground" },
};

export function ModoChip({ modo, className }: { modo: ModoTransporte; className?: string }) {
  const m = MODOS[modo] ?? MODOS.CAMINATA;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", m.clase, className)}>
      <m.icon className="size-3.5" />
      {m.label}
    </span>
  );
}
