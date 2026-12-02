export function jsonCanonico(valor: unknown): string {
  if (valor === undefined || valor === null) return 'null';
  if (valor instanceof Date) return JSON.stringify(valor.toISOString());
  if (typeof valor !== 'object') return JSON.stringify(valor);
  if (Array.isArray(valor)) return `[${valor.map((v) => jsonCanonico(v)).join(',')}]`;
  const obj = valor as Record<string, unknown>;
  const claves = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
  return `{${claves.map((k) => `${JSON.stringify(k)}:${jsonCanonico(obj[k])}`).join(',')}}`;
}
