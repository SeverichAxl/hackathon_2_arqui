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
      <div className="flex items-center gap-3 border-b border-sidebar-border px-6 py-5">
        <div className="flex size-9 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm">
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
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-xs"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/40 hover:text-sidebar-foreground",
              )}
            >
              <Icon className={cn("size-4", active ? "text-sidebar-primary" : "text-sidebar-foreground/60")} />
              {item.title}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border px-6 py-4">
        <p className="text-xs font-medium text-sidebar-primary">
          {rol ? `Perfil: ${rol.nombre}` : "UrbanFlow Technologies"}
        </p>
        <p className="text-[11px] text-sidebar-foreground/60">Microservicios · Kafka · Políglota</p>
      </div>
    </aside>
  );
}
