"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MODULES, type ModuleKey } from "@/lib/modules";
import { checkHealth } from "@/lib/use-api";
import { cn } from "@/lib/utils";

const PUERTOS: Record<ModuleKey, number> = { m1: 3001, m2: 3002, m3: 3003, m4: 3004, m5: 3005, m6: 3006 };

/** Estado en vivo de los 6 microservicios (GET /health vía gateway). Se refresca cada 15 s. */
export function ServiceHealthCard({ className }: { className?: string }) {
  const [estado, setEstado] = useState<Partial<Record<ModuleKey, boolean>>>({});
  const [cargando, setCargando] = useState(false);

  const revisar = useCallback(async () => {
    setCargando(true);
    const res = await Promise.all(MODULES.map(async (m) => [m.key, await checkHealth(m.key)] as const));
    setEstado(Object.fromEntries(res));
    setCargando(false);
  }, []);

  useEffect(() => {
    void revisar();
    const id = setInterval(revisar, 15_000);
    return () => clearInterval(id);
  }, [revisar]);

  const arriba = Object.values(estado).filter(Boolean).length;

  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle>Estado de microservicios</CardTitle>
          <CardDescription>
            {arriba}/{MODULES.length} en línea
          </CardDescription>
        </div>
        <Button variant="ghost" size="icon" onClick={revisar} disabled={cargando} aria-label="Actualizar">
          <RefreshCw className={cn("size-4", cargando && "animate-spin")} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {MODULES.map((m) => {
          const ok = estado[m.key];
          return (
            <div key={m.key} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <m.icon className="size-4 text-muted-foreground" />
                {m.title}
              </span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                :{PUERTOS[m.key]}
                <span
                  className={cn(
                    "size-2.5 rounded-full",
                    ok === undefined ? "bg-muted-foreground/30" : ok ? "bg-emerald-500" : "bg-rose-500",
                  )}
                />
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
