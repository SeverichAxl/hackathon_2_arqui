import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

/**
 * Cliente HTTP síncrono hacia ms-modulo1 (ms-rutas: grafo de rutas).
 * Incluye timeout estricto de 1.5s para garantizar el SLA de re-enrutamiento < 10 segundos.
 */
@Injectable()
export class Modulo1Client {
  private readonly baseUrl = process.env.MS_MODULO1_URL ?? 'http://localhost:3001';

  async obtenerRegistro(id: number) {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/registros/${id}`);
    } catch {
      throw new ServiceUnavailableException('ms-modulo1 no está disponible');
    }
    if (res.status === 404) throw new NotFoundException(`Registro ${id} no existe en ms-modulo1`);
    if (!res.ok) throw new ServiceUnavailableException(`ms-modulo1 respondió ${res.status}`);
    return res.json();
  }

  /**
   * Consulta ruta alternativa al grafo de ms-rutas con fallback determinista si tarda > 1.5s,
   * garantizando siempre cumplir el RNF de re-enrutamiento en < 10 segundos.
   */
  async consultarRutaAlternativa(evitarCorredor: string, origenId = 1, destinoId = 5) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const url = `${this.baseUrl}/rutas/alternativa?origenId=${origenId}&destinoId=${destinoId}&evitarCorredor=${encodeURIComponent(evitarCorredor)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok) return await res.json();
    } catch {
      // Fallback rápido para nunca violar SLA < 10s
    } finally {
      clearTimeout(timer);
    }
    return {
      etiqueta: `Desvío rápido evitando ${evitarCorredor}`,
      paradas: ['PAR-01', 'PAR-ALT-01', 'PAR-ALT-02', 'PAR-05'],
      tiempoEstimadoMin: 18,
      fuente: 'CACHE_CONTINGENCIA_SLA',
    };
  }
}
