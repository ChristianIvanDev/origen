/**
 * Fracciones arancelarias del Sistema Armonizado. Se aceptan con o sin puntos
 * (9401.61, 940161, 9401.61.01) y se trabaja siempre con los dígitos.
 */

export type Nivel = 'capitulo' | 'partida' | 'subpartida';

const DIGITOS: Record<Nivel, number> = { capitulo: 2, partida: 4, subpartida: 6 };

/** Solo los dígitos de una fracción escrita por una persona. */
export function digitos(fraccion: string): string {
  return fraccion.replace(/\D/g, '');
}

/** ¿Tiene por lo menos los seis dígitos de la subpartida? */
export function esValida(fraccion: string): boolean {
  const d = digitos(fraccion);
  return d.length >= 6 && d.length <= 10 && /^\d+$/.test(d) && d.slice(0, 2) !== '00';
}

/** Los primeros dígitos que corresponden al nivel: capítulo (2), partida (4) o subpartida (6). */
export function corte(fraccion: string, nivel: Nivel): string {
  return digitos(fraccion).slice(0, DIGITOS[nivel]);
}

/** La fracción con la puntuación de siempre: 9401.61 o 9401.61.01. */
export function formato(fraccion: string): string {
  const d = digitos(fraccion);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 6) return `${d.slice(0, 4)}.${d.slice(4)}`;
  return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`;
}

/**
 * Un tramo de la nomenclatura como lo escribe el anexo 4-B: «partida 51.06 a 51.13»,
 * «Capítulo 54» o «subpartida 9401.10 a 9401.80».
 */
export interface Rango {
  nivel: Nivel;
  desde: string;
  hasta: string;
}

export function rango(texto: string): Rango {
  const [a, b = a] = texto.split('-').map((s) => digitos(s));
  const nivel: Nivel = a.length === 2 ? 'capitulo' : a.length === 4 ? 'partida' : 'subpartida';
  if (a.length !== b.length || ![2, 4, 6].includes(a.length)) throw new Error(`Rango mal escrito: ${texto}`);
  return { nivel, desde: a, hasta: b };
}

/** ¿La fracción cae dentro del tramo? Se compara al nivel del tramo. */
export function dentro(fraccion: string, r: Rango): boolean {
  const c = corte(fraccion, r.nivel);
  return c.length === DIGITOS[r.nivel] && c >= r.desde && c <= r.hasta;
}

/** El tramo como se lee en el tratado: «partida 51.06 a 51.13», «Capítulo 54». */
export function textoRango(r: Rango): string {
  const f = (d: string) => formato(d);
  if (r.nivel === 'capitulo') return r.desde === r.hasta ? `capítulo ${Number(r.desde)}` : `capítulos ${Number(r.desde)} a ${Number(r.hasta)}`;
  const nombre = r.nivel === 'partida' ? 'partida' : 'subpartida';
  return r.desde === r.hasta ? `${nombre} ${f(r.desde)}` : `${nombre} ${f(r.desde)} a ${f(r.hasta)}`;
}
