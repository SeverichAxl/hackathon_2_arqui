"use client";

import { useCallback, useEffect, useState } from "react";
import type { ModuleKey } from "./modules";

export interface UseApiResult<T> {
  data: T;
  loading: boolean;
  /** true cuando el servicio no respondió y se muestran los datos simulados del contrato */
  isMock: boolean;
  reload: () => Promise<void>;
}

/**
 * GET con respaldo a datos simulados: si el microservicio no está levantado,
 * la pantalla sigue funcionando con el mock (sin toast de error).
 * Uso: const { data, isMock, reload } = useApi("m1", "/stats", mockStatsRutas);
 */
export function useApi<T>(mod: ModuleKey, path: string | null, mock: T): UseApiResult<T> {
  const [data, setData] = useState<T>(mock);
  const [loading, setLoading] = useState(Boolean(path));
  const [isMock, setIsMock] = useState(false);

  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/${mod}${path}`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setData((await res.json()) as T);
      setIsMock(false);
    } catch {
      setData(mock);
      setIsMock(true);
    } finally {
      setLoading(false);
    }
    // el mock es un valor constante del módulo de mocks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mod, path]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, isMock, reload };
}

/** Comprueba GET /health de un servicio (para el widget de estado). */
export async function checkHealth(mod: ModuleKey): Promise<boolean> {
  try {
    const res = await fetch(`/api/${mod}/health`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}
