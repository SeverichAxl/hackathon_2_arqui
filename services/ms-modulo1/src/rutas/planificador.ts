import { Arista, CriterioRuta, ModoTransporte, Nodo } from '@prisma/client';

export const FACTORES_CO2: Record<ModoTransporte, number> = {
  BUS: 80, METRO: 30, SCOOTER: 10, BICI: 0, CARPOOL: 55, CAMINATA: 0,
};
export type TramoGrafo = Arista & { origen: Nodo; destino: Nodo };
const redondear = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;

export function peso(tramo: TramoGrafo, criterio: CriterioRuta): number {
  if (criterio === 'COSTO') return tramo.costoBaseBs;
  if (criterio === 'CO2') return tramo.distanciaKm * tramo.factorCo2GKm;
  return tramo.minutosBase + tramo.penalizacionMin;
}

/** Dijkstra para grafo dirigido y pesos no negativos, incluidos tramos de peso cero. */
export function buscarCamino(tramos: TramoGrafo[], origenId: number, destinoId: number, criterio: CriterioRuta, evitarCorredor?: string): TramoGrafo[] | null {
  const salidas = new Map<number, TramoGrafo[]>();
  for (const tramo of tramos) {
    if (!tramo.activo || !tramo.origen.activo || !tramo.destino.activo) continue;
    // Permite salir/llegar a los extremos, pero no atravesar el corredor evitado.
    if (evitarCorredor && (
      (tramo.origen.corredor === evitarCorredor && tramo.origenId !== origenId) ||
      (tramo.destino.corredor === evitarCorredor && tramo.destinoId !== destinoId)
    )) continue;
    salidas.set(tramo.origenId, [...(salidas.get(tramo.origenId) ?? []), tramo]);
  }
  const distancias = new Map<number, number>([[origenId, 0]]);
  const anteriores = new Map<number, TramoGrafo>();
  const pendientes = new Set<number>([origenId]);
  const visitados = new Set<number>();
  while (pendientes.size) {
    let actual = -1;
    let menor = Infinity;
    for (const id of pendientes) {
      const valor = distancias.get(id)!;
      if (valor < menor) { menor = valor; actual = id; }
    }
    pendientes.delete(actual);
    if (actual === destinoId) {
      const camino: TramoGrafo[] = [];
      let id = destinoId;
      while (id !== origenId) {
        const tramo = anteriores.get(id)!;
        camino.unshift(tramo);
        id = tramo.origenId;
      }
      return camino;
    }
    visitados.add(actual);
    for (const tramo of salidas.get(actual) ?? []) {
      if (visitados.has(tramo.destinoId)) continue;
      const distancia = menor + peso(tramo, criterio);
      if (distancia < (distancias.get(tramo.destinoId) ?? Infinity)) {
        distancias.set(tramo.destinoId, distancia);
        anteriores.set(tramo.destinoId, tramo);
        pendientes.add(tramo.destinoId);
      }
    }
  }
  return null;
}

export function describirOpcion(camino: TramoGrafo[], criterio: CriterioRuta) {
  const suma = (fn: (t: TramoGrafo) => number) => camino.reduce((total, t) => total + fn(t), 0);
  const co2 = suma(t => t.distanciaKm * t.factorCo2GKm);
  return {
    etiqueta: { TIEMPO: 'Más rápida', COSTO: 'Más económica', CO2: 'Menor huella de CO₂' }[criterio],
    modos: [...new Set(camino.map(t => t.modo))],
    tramos: camino.map(t => ({
      aristaId: t.id, origenId: t.origenId, destinoId: t.destinoId,
      origen: t.origen.nombre, destino: t.destino.nombre,
      modo: t.modo, linea: t.lineaCodigo,
      minutos: redondear(t.minutosBase + t.penalizacionMin), costoBs: redondear(t.costoBaseBs),
      co2G: redondear(t.distanciaKm * t.factorCo2GKm), distanciaKm: t.distanciaKm,
    })),
    tiempoTotalMin: redondear(suma(t => t.minutosBase + t.penalizacionMin)),
    costoTotalBs: redondear(suma(t => t.costoBaseBs)),
    co2EmitidoG: redondear(co2),
    co2EvitadoG: redondear(Math.max(0, suma(t => t.distanciaKm) * 170 - co2)),
  };
}

export function calcularOpciones(tramos: TramoGrafo[], origenId: number, destinoId: number, criterio: CriterioRuta) {
  const criterios: CriterioRuta[] = [criterio, ...Object.values(CriterioRuta).filter(c => c !== criterio)];
  const caminos = new Set<string>();
  const opciones: ReturnType<typeof describirOpcion>[] = [];
  for (const c of criterios) {
    const camino = buscarCamino(tramos, origenId, destinoId, c);
    if (!camino?.length) continue;
    const clave = camino.map(t => t.id).join(',');
    if (caminos.has(clave)) continue;
    caminos.add(clave);
    opciones.push(describirOpcion(camino, c));
  }
  const campo = { TIEMPO: 'tiempoTotalMin', COSTO: 'costoTotalBs', CO2: 'co2EmitidoG' }[criterio];
  return opciones.sort((a, b) => a[campo] - b[campo]);
}
