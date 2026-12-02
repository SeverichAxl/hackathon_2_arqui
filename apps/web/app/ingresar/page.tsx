"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Info, Leaf, Navigation, Radio, ShieldCheck, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_SUBTITLE, MODULES } from "@/lib/modules";
import { ROLES, guardarRol, useRol, type RolId } from "@/lib/rol";
import { cn } from "@/lib/utils";

/**
 * Pantalla de ingreso por rol (HU-30). Pantalla dividida a pantalla completa:
 * se dibuja encima del layout (fixed inset-0) para no modificar layout/sidebar/header de Axl.
 */
export default function IngresarPage() {
  const router = useRouter();
  const { rol: rolActual } = useRol();
  const [seleccion, setSeleccion] = useState<RolId | null>(null);
  const elegido = ROLES.find((r) => r.id === (seleccion ?? rolActual?.id));

  function ingresar() {
    if (!elegido) return;
    guardarRol(elegido.id);
    router.push(elegido.inicio);
  }

  return (
    <div className="fixed inset-0 z-50 grid overflow-y-auto bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* ── Panel izquierdo: marca e impacto ── */}
      <section className="relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src="/ingresar-ciudad.jpg"
          alt="Ciudad de noche con una carretera iluminada por el tráfico"
          fill
          priority
          sizes="55vw"
          className="object-cover object-center"
        />
        {/* Degradado para legibilidad del texto sobre la foto */}
        <div className="absolute inset-0 bg-gradient-to-b from-sidebar/85 via-sidebar/25 to-sidebar/90" aria-hidden />

        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm">
            <Navigation className="size-6" />
          </div>
          <div>
            <p className="text-xl font-semibold tracking-tight">{APP_NAME}</p>
            <p className="text-sm text-sidebar-primary">{APP_SUBTITLE}</p>
          </div>
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Una ciudad que se mueve <span className="text-sidebar-primary">mejor</span>, con menos emisiones.
          </h1>
          <p className="text-sidebar-foreground/75">
            Buses, metro, scooters, carpooling y semáforos inteligentes integrados en tiempo real para más de 3,2 millones de
            ciudadanos.
          </p>
          <div className="grid grid-cols-3 gap-3">
            <Dato icon={Leaf} valor="−30 %" texto="CO₂ en 3 años" />
            <Dato icon={Timer} valor="< 10 s" texto="re-enrutamiento" />
            <Dato icon={Radio} valor="50 mil" texto="eventos/seg" />
          </div>
        </div>

        <div className="relative flex flex-wrap gap-2">
          {MODULES.map((m) => (
            <span key={m.key} className="inline-flex items-center gap-1.5 rounded-full bg-sidebar/60 px-3 py-1 text-xs ring-1 ring-white/15 backdrop-blur-sm">
              <m.icon className="size-3.5 text-sidebar-primary" />
              {m.title}
            </span>
          ))}
        </div>
      </section>

      {/* ── Panel derecho: selección de rol ── */}
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-lg space-y-7">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Navigation className="size-5" />
            </div>
            <p className="text-lg font-semibold">{APP_NAME}</p>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight">¿Cómo vas a usar UrbanFlow hoy?</h2>
            <p className="text-sm text-muted-foreground">Elige tu perfil: verás solo los módulos que corresponden a tu rol.</p>
          </div>

          <div role="radiogroup" aria-label="Rol de usuario" className="grid gap-3">
            {ROLES.map((r) => {
              const activo = elegido?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  onClick={() => setSeleccion(r.id)}
                  onDoubleClick={() => {
                    guardarRol(r.id);
                    router.push(r.inicio);
                  }}
                  className={cn(
                    "group flex items-start gap-4 rounded-xl border bg-card p-4 text-left transition-all",
                    "hover:border-primary/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    activo && "border-primary bg-primary/5 ring-1 ring-primary/30",
                  )}
                >
                  <div
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors",
                      activo ? "bg-primary text-primary-foreground" : "bg-muted text-primary group-hover:bg-primary/10",
                    )}
                  >
                    <r.icon className="size-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="font-medium">{r.nombre}</p>
                    <p className="text-sm text-muted-foreground">{r.descripcion}</p>
                    <p className="text-xs text-muted-foreground/80">
                      {r.rutas.length === 7 ? "Acceso a todos los módulos" : `${r.rutas.length} módulos`} · {r.correo}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border",
                      activo ? "border-primary bg-primary text-primary-foreground" : "border-border",
                    )}
                  >
                    {activo && <Check className="size-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <Button size="lg" className="w-full" disabled={!elegido} onClick={ingresar}>
            {elegido ? `Ingresar como ${elegido.nombre}` : "Selecciona un rol"} <ArrowRight />
          </Button>

          <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            Prototipo académico: el acceso por rol es simulado (sin contraseña). En producción se integraría un proveedor de
            identidad (OAuth2/JWT).
            <ShieldCheck className="ml-auto size-3.5 shrink-0 text-emerald-600" />
          </p>
        </div>
      </section>
    </div>
  );
}

function Dato({ icon: Icon, valor, texto }: { icon: typeof Leaf; valor: string; texto: string }) {
  return (
    <div className="rounded-xl bg-sidebar/60 p-3 ring-1 ring-white/15 backdrop-blur-sm">
      <Icon className="mb-2 size-4 text-sidebar-primary" />
      <p className="text-lg font-semibold">{valor}</p>
      <p className="text-xs text-sidebar-foreground/65">{texto}</p>
    </div>
  );
}
