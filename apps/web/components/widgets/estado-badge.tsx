import { cn } from "@/lib/utils";

type Tono = "ok" | "alerta" | "error" | "info" | "neutro";

const tonos: Record<Tono, string> = {
  ok: "bg-emerald-100 text-emerald-800",
  alerta: "bg-amber-100 text-amber-800",
  error: "bg-rose-100 text-rose-800",
  info: "bg-sky-100 text-sky-800",
  neutro: "bg-muted text-muted-foreground",
};

/** Mapa único de estados de los contratos → color. Agregar aquí los estados nuevos. */
const mapa: Record<string, Tono> = {
  // genéricos
  ACTIVO: "ok",
  INACTIVO: "neutro",
  // m1 rutas
  PLANIFICADO: "info",
  FINALIZADO: "neutro",
  // m2 transporte / semáforos
  OPERATIVO: "ok",
  PRIORIDAD_ACTIVA: "info",
  FALLA: "error",
  MANUAL: "alerta",
  ACK: "ok",
  ENVIADO: "info",
  REEMPLAZADO: "neutro",
  RECHAZADO: "error",
  EMERGENCIA: "error",
  BUS_RETRASADO: "alerta",
  // m3 pagos
  CONFIRMADA: "ok",
  RECHAZADA: "error",
  // m4 movilidad
  DISPONIBLE: "ok",
  RESERVADA: "info",
  EN_USO: "info",
  DANADA: "error",
  ACTIVA: "info",
  FINALIZADA: "neutro",
  EXPIRADA: "alerta",
  CANCELADA: "neutro",
  // m5 congestión
  BAJO: "ok",
  MEDIO: "alerta",
  ALTO: "error",
  CRITICO: "error",
  EMITIDA: "info",
  RECONOCIDA: "ok",
  FALLIDA: "error",
  // severidad
  BAJA: "ok",
  MEDIA: "alerta",
  ALTA: "error",
  CRITICA: "error",
};

const etiqueta = (estado: string) => estado.replaceAll("_", " ").toLowerCase();

/** Badge de estado para cualquier entidad: <EstadoBadge estado={unidad.estado} /> */
export function EstadoBadge({ estado, tono, className }: { estado: string; tono?: Tono; className?: string }) {
  const t = tono ?? mapa[estado] ?? "neutro";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        tonos[t],
        className,
      )}
    >
      {etiqueta(estado)}
    </span>
  );
}
