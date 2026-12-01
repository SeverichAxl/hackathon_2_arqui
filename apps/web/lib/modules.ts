import {
  Activity,
  Bike,
  Bus,
  CreditCard,
  LayoutDashboard,
  Route,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

/**
 * ÚNICO lugar con el nombre del sistema, títulos, entidades e iconos de los 6 módulos (Dueño: Axl).
 */
export const APP_NAME = "UrbanFlow";
export const APP_SUBTITLE = "Movilidad Urbana Inteligente";

export type ModuleKey = "m1" | "m2" | "m3" | "m4" | "m5" | "m6";

export interface ModuleDef {
  key: ModuleKey;
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  entity: string;
}

export const MODULES: ModuleDef[] = [
  {
    key: "m1",
    href: "/modulo1",
    title: "Rutas Multimodales",
    description: "Planificación óptima en tiempo, costo y huella de CO₂",
    icon: Route,
    entity: "Nodo",
  },
  {
    key: "m2",
    href: "/modulo2",
    title: "Transporte y Semáforos",
    description: "Telemetría GPS exacta y prioridad NTCIP (<=256 B)",
    icon: Bus,
    entity: "Vehículo",
  },
  {
    key: "m3",
    href: "/modulo3",
    title: "Pago Unificado",
    description: "Medios NFC, App y QR con descuento por transbordo",
    icon: CreditCard,
    entity: "Medio de Pago",
  },
  {
    key: "m4",
    href: "/modulo4",
    title: "Movilidad Compartida",
    description: "Scooters, bicicletas, reservas, desbloqueo y daños",
    icon: Bike,
    entity: "Unidad",
  },
  {
    key: "m5",
    href: "/modulo5",
    title: "Congestión y Alertas",
    description: "Predicción a 30 min, re-enrutamiento (<10 s) y notificaciones",
    icon: Activity,
    entity: "Corredor",
  },
  {
    key: "m6",
    href: "/modulo6",
    title: "Auditoría Regulatoria",
    description: "Trazabilidad inmutable de re-enrutamientos y tarifas (SHA-256)",
    icon: ShieldCheck,
    entity: "Evento Auditable",
  },
];

export const NAV = [{ href: "/", title: "Panel de Analítica", icon: LayoutDashboard }, ...MODULES];

export const getModule = (key: ModuleKey) => MODULES.find((m) => m.key === key)!;
