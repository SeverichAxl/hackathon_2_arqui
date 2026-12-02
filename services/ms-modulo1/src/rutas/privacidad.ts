import { randomInt } from 'node:crypto';

/** Ruido Laplace de escala 0.01 grados, seguido de geohash de precisión 4.
 * Mecanismo de demo; no certifica un presupuesto de privacidad del sistema completo.
 */
export function geohashAnonimo(lat: number, lng: number): string {
  const laplace = () => {
    const u = (randomInt(1, 2147483647) / 2147483648) - 0.5;
    return -0.01 * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
  };
  const coordenadas = [Math.max(-180, Math.min(180, lng + laplace())), Math.max(-90, Math.min(90, lat + laplace()))];
  const limites = [[-180, 180], [-90, 90]];
  const alfabeto = '0123456789bcdefghjkmnpqrstuvwxyz';
  let resultado = '', valor = 0;
  for (let bit = 0; bit < 20; bit++) {
    const eje = bit % 2;
    const medio = (limites[eje][0] + limites[eje][1]) / 2;
    const superior = coordenadas[eje] >= medio;
    valor = valor * 2 + Number(superior);
    limites[eje][superior ? 0 : 1] = medio;
    if (bit % 5 === 4) { resultado += alfabeto[valor]; valor = 0; }
  }
  return resultado;
}
