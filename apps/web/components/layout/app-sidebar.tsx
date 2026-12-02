"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Navigation } from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_NAME, APP_SUBTITLE, NAV } from "@/lib/modules";
import { useRol } from "@/lib/rol";

export function AppSidebar() {
  const pathname = usePathname();
  const { rol, puedeVer } = useRol();
  const itemsVisibles = NAV.filter((item) => puedeVer(item.href));

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex print:hidden">
      <div className="group flex items-center gap-3 border-b border-sidebar-border px-6 py-5">
        <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:rotate-3">
          <Navigation className="size-5" />
        </div>
        <div>
          <p className="font-semibold leading-tight tracking-tight">{APP_NAME}</p>
          <p className="text-xs text-sidebar-primary/90">{APP_SUBTITLE}</p>
        </div>
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3 py-3">
        {itemsVisibles.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200",
                active
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-xs"
                  : "text-sidebar-foreground/75 hover:translate-x-1 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground",
              )}
            >
              <Icon
                className={cn(
                  "size-4 transition-transform duration-200 group-hover:scale-110",
                  active ? "text-sidebar-primary" : "text-sidebar-foreground/60 group-hover:text-sidebar-primary",
                )}
              />
              {item.title}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border px-6 py-4 transition-colors duration-200 hover:bg-white/5">
        <p className="text-xs font-medium text-sidebar-primary">
          {rol ? `Perfil: ${rol.nombre}` : "UrbanFlow Technologies"}
        </p>
        <p className="text-[11px] text-sidebar-foreground/60">Microservicios · Kafka · Políglota</p>
      </div>
    </aside>
  );
}
