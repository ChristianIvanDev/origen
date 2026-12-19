import type { Nivel, Rango } from './fraccion';

/** Los tres países del T-MEC y «otro» para cualquier país fuera del tratado. */
export type Pais = 'MX' | 'US' | 'CA' | 'OTRO';

/**
 * Lo que se sabe del origen de un material. Un material hecho en México, Estados Unidos
 * o Canadá no es originario por eso: tiene que haber calificado él mismo (y tener cómo
 * demostrarlo). El de origen desconocido cuenta como no originario (artículo 4.5).
 */
export type EstadoOrigen = 'originario' | 'no_originario' | 'desconocido';

/** Papel especial de un material en una prenda del capítulo 61 (notas 1 a 4 del capítulo). */
export type Papel = 'componente' | 'otro' | 'hilo_coser' | 'bolsillo';

export interface Material {
  id: string;
  descripcion: string;
  fraccion: string;
  /** Valor del material según el artículo 4.6, en la moneda del análisis. */
  valor: number;
  pais: Pais;
  estado: EstadoOrigen;
  /**
   * Para un material no originario hecho en la región: la parte de su valor que es
   * procesamiento regional o materiales originarios (artículos 4.5.5 y 4.11.3).
   */
  valorRegional?: number;
  /** Peso en kilos, solo para el de minimis de las prendas (artículo 6.1.3). */
  peso?: number;
  /** El material es hilado elastomérico (tope de 7 % dentro del de minimis textil). */
  elastomerico?: boolean;
  /** Solo prendas del capítulo 61. Si falta, se toma como «componente». */
  papel?: Papel;
  /** Clasificado como parte de la mercancía (artículo 4.2(d)). */
  esParte?: boolean;
  /** Empaque o envase para venta al menudeo, clasificado con la mercancía (artículo 4.15). */
  empaqueVenta?: boolean;
  /** Accesorio, repuesto, herramienta o instructivo entregado con la mercancía (artículo 4.14). */
  accesorio?: boolean;
}

export interface Producto {
  nombre: string;
  descripcion?: string;
  fraccion: string;
  moneda: 'USD' | 'MXN' | 'CAD';
  /** Valor de transacción ajustado sin el envío internacional (artículo 4.5.2). */
  valorTransaccion: number;
  /** Costo neto (artículo 4.5.3). Opcional: sin él solo se calcula el valor de transacción. */
  costoNeto?: number;
  /** Costo total, que el artículo 4.12 admite como base del de minimis. */
  costoTotal?: number;
  /** Prendas: ¿se corta (o teje a forma) y se cose o ensambla en la región? */
  cortadaYCosida?: boolean;
  /** Peso del componente que determina la clasificación, en kilos (artículo 6.1.3). */
  pesoComponente?: number;
  /** ¿La mercancía es para un vehículo del capítulo 87? Entonces manda el apéndice automotriz. */
  usoVehicular?: boolean;
}

/** Cambio de clasificación arancelaria que exige una alternativa de la regla. */
export interface Cambio {
  nivel: Nivel;
  /**
   * distinto: el material debe venir de otro capítulo, partida o subpartida que la mercancía.
   * fuera_grupo: además, de fuera de todo el tramo de la regla («fuera de ese grupo»).
   */
  alcance: 'distinto' | 'fuera_grupo';
  excepto?: Rango[];
  /** Orígenes que la regla admite además del salto («de la subpartida 9401.90, habiendo o no…»). */
  tambienDesde?: Rango[];
}

export interface Alternativa {
  /** null: «No se requiere cambio de clasificación arancelaria». */
  cambio: Cambio | null;
  /** Porcentajes mínimos de valor de contenido regional. */
  vcr?: { vt: number; cn: number };
  /** Prendas: cortada (o tejida a forma) y cosida o ensamblada en la región. */
  corteCosido?: boolean;
  /** Cómo se llama esta vía en el análisis. */
  nombre: string;
}

export interface Regla {
  /** Mercancías a las que aplica, como el encabezado del renglón en el anexo. */
  rango: Rango;
  etiqueta: string;
  capitulo: number;
  /** Texto del anexo 4-B en la versión en español publicada por la Secretaría de Economía. */
  texto: string;
  alternativas: Alternativa[];
  /** La regla lleva la nota de pie: si es para un vehículo del capítulo 87, aplica el apéndice. */
  notaVehicular?: boolean;
}

export type Veredicto = 'cumple' | 'no_cumple' | 'no_aplica' | 'falta_dato' | 'info';

/** Un renglón del dictamen: qué se revisó, qué salió y en qué se fundamenta. */
export interface Paso {
  titulo: string;
  veredicto: Veredicto;
  detalle: string[];
  fundamento: string;
  cifras?: { etiqueta: string; valor: string }[];
}

export interface RevisionMaterial {
  id: string;
  descripcion: string;
  fraccion: string;
  valor: number;
  estado: EstadoOrigen;
  /** Valor que entra al VMNO después de descontar el contenido regional (4.5.5). */
  valorNoOriginario: number;
  /** Resultado del salto arancelario en la vía elegida. */
  salto: 'cumple' | 'no_cumple' | 'no_se_revisa';
  motivo: string;
}

export interface CalculoVcr {
  metodo: 'vt' | 'cn';
  base: number;
  vmno: number;
  porcentaje: number;
  minimo: number;
  cumple: boolean;
}

export interface ResultadoVia {
  alternativa: Alternativa;
  indice: number;
  cumple: boolean;
  pasos: Paso[];
  materiales: RevisionMaterial[];
  vcr: CalculoVcr[];
}

export interface Dictamen {
  originario: boolean | null;
  resumen: string;
  regla: Regla | null;
  /** Fundamento principal del resultado. */
  fundamento: string;
  pasos: Paso[];
  vias: ResultadoVia[];
  /** Índice de la vía con la que califica, o la que estuvo más cerca. */
  viaElegida: number | null;
  avisos: string[];
}
