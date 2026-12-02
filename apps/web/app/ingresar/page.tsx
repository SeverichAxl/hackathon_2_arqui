"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Info, Leaf, Navigation, Radio, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_SUBTITLE, MODULES } from "@/lib/modules";
import { ROLES, guardarRol, useRol, type RolId } from "@/lib/rol";
import { cn } from "@/lib/utils";

/**
 * Pantalla de ingreso por rol (HU-30). Pantalla dividida a pantalla completa:
 * se dibuja encima del layout (fixed inset-0) para no modificar layout/sidebar/header.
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
      {/* ── Panel izquierdo: marca, brillo ambiental e impacto ── */}
      <section className="relative hidden overflow-hidden bg-sidebar text-sidebar-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Image
          src="/ingresar-ciudad.jpg"
          alt="Ciudad de noche con una carretera iluminada por el tráfico"
          fill
          priority
          sizes="55vw"
          className="object-cover object-center transition-transform duration-1000 hover:scale-105"
        />
        {/* Degradado cinematográfico + resplandor sutil Sky Blue */}
        <div className="absolute inset-0 bg-gradient-to-b from-sidebar/90 via-sidebar/35 to-sidebar/95" aria-hidden />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-sidebar-primary/20 blur-3xl"
          aria-hidden
        />

        {/* Marca */}
        <div className="group relative flex w-fit items-center gap-3.5">
          <div className="flex size-11 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_0_24px_rgba(129,195,215,0.4)] transition-all duration-300 group-hover:scale-105 group-hover:rotate-3 group-hover:shadow-[0_0_32px_rgba(129,195,215,0.65)]">
            <Navigation className="size-6" />
          </div>
          <div>
            <p className="text-xl font-semibold tracking-tight">{APP_NAME}</p>
            <p className="text-sm text-sidebar-primary/95">{APP_SUBTITLE}</p>
          </div>
        </div>

        {/* Hero principal */}
        <div className="relative max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-sidebar/65 px-3.5 py-1 text-xs font-medium text-sidebar-primary ring-1 ring-sidebar-primary/35 backdrop-blur-md">
            <Sparkles className="size-3.5" />
            Plataforma Inteligente de Movilidad Urbana
          </div>

          <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight">
            Una ciudad que se mueve{" "}
            <span className="text-sidebar-primary drop-shadow-[0_0_18px_rgba(129,195,215,0.5)]">mejor</span>, con menos
            emisiones.
          </h1>

          <p className="text-sm leading-relaxed text-sidebar-foreground/80">
            Buses, metro, scooters, carpooling y semáforos inteligentes integrados en tiempo real para más de{" "}
            <span className="font-medium text-sidebar-foreground">3,2 millones de ciudadanos</span>.
          </p>

          <div className="grid grid-cols-3 gap-3.5 pt-1">
            <Dato icon={Leaf} valor="−30 %" texto="CO₂ en 3 años" />
            <Dato icon={Timer} valor="< 10 s" texto="re-enrutamiento" />
            <Dato icon={Radio} valor="50 mil" texto="eventos / seg" />
          </div>
        </div>

        {/* Pills de módulos con brillo sutil al hover */}
        <div className="relative flex flex-wrap gap-2">
          {MODULES.map((m) => (
            <span
              key={m.key}
              className="inline-flex items-center gap-1.5 rounded-full bg-sidebar/65 px-3 py-1.5 text-xs ring-1 ring-white/15 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-sidebar/85 hover:ring-sidebar-primary/60 hover:shadow-[0_4px_16px_-4px_rgba(129,195,215,0.35)]"
            >
              <m.icon className="size-3.5 text-sidebar-primary" />
              {m.title}
            </span>
          ))}
        </div>
      </section>

      {/* ── Panel derecho: selección de rol organizada ── */}
      <section className="relative flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-lg space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Navigation className="size-5" />
            </div>
            <div>
              <p className="text-lg font-semibold leading-tight">{APP_NAME}</p>
              <p className="text-xs text-muted-foreground">{APP_SUBTITLE}</p>
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center rounded-full border border-border bg-accent/70 px-3 py-0.5 text-xs font-medium text-accent-foreground">
              Red Metropolitana · Acceso por Perfil
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              ¿Cómo vas a usar {APP_NAME} hoy?
            </h2>
            <p className="text-sm text-muted-foreground">
              Elige tu rol para ingresar directamente a las herramientas y módulos habilitados para tu operación.
            </p>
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
                    "group relative flex items-start gap-4 overflow-hidden rounded-xl border bg-card p-4 text-left transition-all duration-200",
                    "hover:-translate-y-0.5 hover:border-primary/55 hover:shadow-[0_10px_24px_-12px_rgba(47,102,144,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    activo &&
                      "border-primary bg-primary/[0.04] ring-1 ring-primary/30 shadow-[0_8px_22px_-10px_rgba(47,102,144,0.35)]",
                  )}
                >
                  <div
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-xl transition-all duration-200 group-hover:scale-105 group-hover:rotate-3",
                      activo
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted text-primary group-hover:bg-primary/15",
                    )}
                  >
                    <r.icon className="size-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-foreground transition-colors group-hover:text-primary">
                        {r.nombre}
                      </p>
                      <span className="rounded-md bg-muted/80 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {r.rutas.length === 7 ? "Acceso total" : `${r.rutas.length} módulos`}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">{r.descripcion}</p>
                    <p className="pt-0.5 font-mono text-[11px] text-muted-foreground/80">{r.correo}</p>
                  </div>
                  <span
                    className={cn(
                      "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200",
                      activo
                        ? "scale-105 border-primary bg-primary text-primary-foreground shadow-xs"
                        : "border-border group-hover:border-primary/50",
                    )}
                  >
                    {activo && <Check className="size-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <Button
            size="lg"
            className="group w-full shadow-[0_8px_20px_-6px_rgba(47,102,144,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_-6px_rgba(47,102,144,0.6)]"
            disabled={!elegido}
            onClick={ingresar}
          >
            {elegido ? `Ingresar como ${elegido.nombre}` : "Selecciona un rol para continuar"}
            <ArrowRight className="ml-2 size-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Button>

          <div className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/50 p-3.5 text-xs text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <p className="leading-relaxed">
              <span className="font-medium text-foreground">Acceso por perfil (demo):</span> selección sin contraseña
              para pruebas de hackathon. En producción se integra con proveedor OAuth2 / JWT.
            </p>
            <ShieldCheck className="ml-auto mt-0.5 size-4 shrink-0 text-emerald-600" />
          </div>
        </div>
      </section>
    </div>
  );
}

function Dato({ icon: Icon, valor, texto }: { icon: typeof Leaf; valor: string; texto: string }) {
  return (
    <div className="group rounded-xl bg-sidebar/65 p-3.5 ring-1 ring-white/15 backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:bg-sidebar/80 hover:ring-sidebar-primary/60 hover:shadow-[0_8px_24px_-8px_rgba(129,195,215,0.4)]">
      <Icon className="mb-2 size-4 text-sidebar-primary transition-transform duration-200 group-hover:scale-110 group-hover:rotate-3" />
      <p className="text-lg font-semibold tracking-tight">{valor}</p>
      <p className="text-xs text-sidebar-foreground/70">{texto}</p>
    </div>
  );
}
