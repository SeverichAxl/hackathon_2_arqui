"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, LogIn, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRol } from "@/lib/rol";

export function AppHeader() {
  const router = useRouter();
  const { rol, cerrarSesion } = useRol();

  const iniciales = rol
    ? rol.usuario
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "UF";

  const handleSalir = () => {
    cerrarSesion();
    router.push("/ingresar");
  };

  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-6 print:hidden">
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="border border-border bg-accent text-accent-foreground font-medium">
          {rol ? `${rol.nombre} · Tiempo Real` : "Red Metropolitana · Modo Demo"}
        </Badge>
      </div>
      <div className="flex items-center gap-4">
        <Bell className="size-5 text-primary" />
        <div className="flex items-center gap-2.5">
          <Avatar className="size-8 border border-border">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              {iniciales}
            </AvatarFallback>
          </Avatar>
          <div className="text-sm leading-tight">
            <p className="font-medium text-foreground">{rol ? rol.usuario : "Invitado Demo"}</p>
            <p className="text-xs text-muted-foreground">{rol ? rol.correo : "Sin rol seleccionado"}</p>
          </div>
        </div>
        {rol ? (
          <Button variant="outline" size="sm" onClick={handleSalir} title="Cerrar sesión y volver al menú de ingreso">
            <LogOut className="mr-1.5 size-4" />
            Cerrar sesión
          </Button>
        ) : (
          <Button variant="outline" size="sm" asChild>
            <Link href="/ingresar">
              <LogIn className="mr-1.5 size-4" />
              Ingresar
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}
