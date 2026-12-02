"use client";

/**
 * Selección de rol simulada (HU-30 / RF-40). NO es autenticación real:
 * no hay contraseña; el rol se guarda en localStorage del navegador.
 * Dueña: Luciana. Axl lo consume en header y sidebar con useRol() / puedeVer().
 */
import { useCallback, useEffect, useState } from "react";
import { Building2, BusFront, MonitorCog, UserRound, type LucideIcon } from "lucide-react";

export type RolId = "CIUDADANO" | "CONDUCTOR" | "OPERADOR" | "ALCALDIA";

export interface RolDef {
  id: RolId;
  nombre: string;
  descripcion: string;
  icon: LucideIcon;
  /** usuario de demostración que se muestra en el header */
  usuario: string;
  correo: string;
  /** rutas que puede ver ("/" = Panel de analítica) */
  rutas: string[];
  /** a dónde entra al elegir el rol */
  inicio: string;
}

export const ROLES: RolDef[] = [
  {
    id: "CIUDADANO",
    nombre: "Ciudadano",
    descripcion: "Planifica rutas multimodales, paga tus viajes y reserva scooters o bicis.",
    icon: UserRound,
    usuario: "Ana Quispe",
    correo: "ana.quispe@urbanflow.bo",
    rutas: ["/modulo1", "/modulo3", "/modulo4"],
    inicio: "/modulo1",
  },
  {
    id: "CONDUCTOR",
    nombre: "Conductor de bus",
    descripcion: "Consulta tu recorrido, llegadas y las órdenes de re-enrutamiento asignadas.",
    icon: BusFront,
    usuario: "Carlos Mamani",
    correo: "cond.carlos@urbanflow.bo",
    rutas: ["/modulo2", "/modulo5"],
    inicio: "/modulo5",
  },
  {
    id: "OPERADOR",
    nombre: "Operador del Centro de Control",
    descripcion: "Monitorea flota, semáforos, congestión y la operación de toda la red 24/7.",
    icon: MonitorCog,
    usuario: "Centro de Control",
    correo: "operador@urbanflow.bo",
    rutas: ["/", "/modulo1", "/modulo2", "/modulo3", "/modulo4", "/modulo5", "/modulo6"],
    inicio: "/",
  },
  {
    id: "ALCALDIA",
    nombre: "Autoridad Municipal",
    descripcion: "Analítica de movilidad, tarifas y auditoría regulatoria trimestral.",
    icon: Building2,
    usuario: "Alcaldía Metropolitana",
    correo: "planificacion@alcaldia.gob.bo",
    rutas: ["/", "/modulo3", "/modulo5", "/modulo6"],
    inicio: "/",
  },
];

const CLAVE = "urbanflow.rol";
const EVENTO = "urbanflow:rol";

export const getRolDef = (id: RolId | null) => ROLES.find((r) => r.id === id) ?? null;

export function guardarRol(id: RolId) {
  localStorage.setItem(CLAVE, id);
  window.dispatchEvent(new Event(EVENTO));
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE);
  window.dispatchEvent(new Event(EVENTO));
}

/** true si el rol puede ver la ruta. Sin rol elegido se permite todo (modo demo). */
export function puedeVer(rol: RolDef | null, href: string) {
  if (!rol) return true;
  return rol.rutas.some((r) => (r === "/" ? href === "/" : href.startsWith(r)));
}

/** Rol actual + helpers. Se sincroniza entre componentes y pestañas. */
export function useRol() {
  const [rolId, setRolId] = useState<RolId | null>(null);
  const [listo, setListo] = useState(false);

  const leer = useCallback(() => {
    setRolId((localStorage.getItem(CLAVE) as RolId | null) ?? null);
    setListo(true);
  }, []);

  useEffect(() => {
    leer();
    window.addEventListener(EVENTO, leer);
    window.addEventListener("storage", leer);
    return () => {
      window.removeEventListener(EVENTO, leer);
      window.removeEventListener("storage", leer);
    };
  }, [leer]);

  const rol = getRolDef(rolId);
  return { rol, listo, puedeVer: (href: string) => puedeVer(rol, href), guardarRol, cerrarSesion };
}
