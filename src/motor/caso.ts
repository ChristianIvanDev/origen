import type { EstadoOrigen, Material, Pais, Papel, Producto } from './tipos';

/**
 * Un análisis guardado como archivo .json en la computadora de quien lo usa. Al abrirlo se
 * revisa todo: viene de fuera y no se confía en nada.
 */
export interface Caso {
  version: 1;
  producto: Producto;
  materiales: Material[];
}

export const MAX_MATERIALES = 60;
const MAX_TEXTO = 160;
const MAX_VALOR = 1e12;

const PAISES: Pais[] = ['MX', 'US', 'CA', 'OTRO'];
const ESTADOS: EstadoOrigen[] = ['originario', 'no_originario', 'desconocido'];
const PAPELES: Papel[] = ['componente', 'otro', 'hilo_coser', 'bolsillo'];
const MONEDAS: Producto['moneda'][] = ['USD', 'MXN', 'CAD'];

type Obj = Record<string, unknown>;
const esObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

function texto(v: unknown, campo: string, requerido = true): string {
  if (v === undefined && !requerido) return '';
  if (typeof v !== 'string') throw new Error(`«${campo}» debe ser texto.`);
  return v.slice(0, MAX_TEXTO);
}
function fraccion(v: unknown, campo: string): string {
  const t = texto(v, campo);
  if (!/^[\d.\s-]{0,16}$/.test(t)) throw new Error(`«${campo}» no parece una fracción arancelaria.`);
  return t.trim();
}
function numero(v: unknown, campo: string, requerido = true): number | undefined {
  if (v === undefined || v === null) {
    if (requerido) throw new Error(`Falta «${campo}».`);
    return undefined;
  }
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > MAX_VALOR) throw new Error(`«${campo}» debe ser un número entre 0 y ${MAX_VALOR}.`);
  return v;
}
function uno<T extends string>(v: unknown, lista: T[], campo: string): T {
  if (!lista.includes(v as T)) throw new Error(`«${campo}» tiene un valor que no se reconoce.`);
  return v as T;
}
const bool = (v: unknown) => (v === true ? true : undefined);

export function leerCaso(json: string): Caso {
  let datos: unknown;
  try {
    datos = JSON.parse(json);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  if (!esObj(datos) || datos.version !== 1 || !esObj(datos.producto) || !Array.isArray(datos.materiales)) {
    throw new Error('El archivo no es un análisis de Origen.');
  }
  if (datos.materiales.length > MAX_MATERIALES) throw new Error(`Un análisis admite hasta ${MAX_MATERIALES} materiales.`);
  const p = datos.producto;
  const producto: Producto = {
    nombre: texto(p.nombre, 'nombre'),
    descripcion: texto(p.descripcion, 'descripción', false) || undefined,
    fraccion: fraccion(p.fraccion, 'fracción'),
    moneda: uno(p.moneda, MONEDAS, 'moneda'),
    valorTransaccion: numero(p.valorTransaccion, 'valor de transacción')!,
    costoNeto: numero(p.costoNeto, 'costo neto', false),
    costoTotal: numero(p.costoTotal, 'costo total', false),
    pesoComponente: numero(p.pesoComponente, 'peso del componente', false),
    cortadaYCosida: typeof p.cortadaYCosida === 'boolean' ? p.cortadaYCosida : undefined,
    usoVehicular: bool(p.usoVehicular),
  };
  const materiales = datos.materiales.map((m, i): Material => {
    if (!esObj(m)) throw new Error(`El material ${i + 1} está dañado.`);
    const c = (campo: string) => `material ${i + 1}: ${campo}`;
    return {
      id: `m${i + 1}`,
      descripcion: texto(m.descripcion, c('descripción')),
      fraccion: fraccion(m.fraccion, c('fracción')),
      valor: numero(m.valor, c('valor'))!,
      pais: uno(m.pais, PAISES, c('país')),
      estado: uno(m.estado, ESTADOS, c('origen')),
      valorRegional: numero(m.valorRegional, c('valor regional'), false),
      peso: numero(m.peso, c('peso'), false),
      elastomerico: bool(m.elastomerico),
      papel: m.papel === undefined ? undefined : uno(m.papel, PAPELES, c('papel')),
      esParte: bool(m.esParte),
      empaqueVenta: bool(m.empaqueVenta),
      accesorio: bool(m.accesorio),
    };
  });
  return { version: 1, producto, materiales };
}

export function escribirCaso(producto: Producto, materiales: Material[]): string {
  const limpio = materiales.map(({ id: _id, ...resto }) => resto);
  return JSON.stringify({ version: 1, producto, materiales: limpio }, null, 2);
}
