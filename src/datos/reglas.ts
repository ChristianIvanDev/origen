import { dentro, digitos, rango, type Rango } from '../motor/fraccion';
import type { Alternativa, Cambio, Regla } from '../motor/tipos';

/**
 * Reglas de origen específicas por producto del anexo 4-B del T-MEC, transcritas de la versión
 * en español publicada por la Secretaría de Economía (capítulo 4, «04ESPReglasdeOrigen.pdf»)
 * y cotejadas con el texto en inglés que publica Global Affairs Canada.
 *
 * Solo están las reglas que se pueden aplicar con la fracción arancelaria de seis dígitos.
 * Lo que se deja fuera, y por qué, está en COBERTURA.
 *
 * El anexo usa la nomenclatura del Sistema Armonizado de 2017.
 */

const VCR_60_50 = { vt: 60, cn: 50 };
const r = rango;

const salto = (nivel: Cambio['nivel'], extra: Partial<Cambio> = {}): Cambio => ({ nivel, alcance: 'distinto', ...extra });

const TEXTO_VCR = 'cumpliendo con un valor de contenido regional no menor a: (a) 60 por ciento cuando se utilice el método de valor de transacción; o (b) 50 por ciento cuando se utilice el método de costo neto.';

function regla(etiqueta: string, capitulo: number, texto: string, alternativas: Alternativa[], notaVehicular = false): Regla {
  return { rango: r(etiqueta), etiqueta, capitulo, texto, alternativas, notaVehicular };
}

/* ---------------------------------------------------------------- Capítulo 94 */

const capitulo94: Regla[] = [
  regla(
    '9401.10-9401.80',
    94,
    `Un cambio a la subpartida 9401.10 a 9401.80 de cualquier otro capítulo; o Un cambio a la subpartida 9401.10 a 9401.80 de la subpartida 9401.90, habiendo o no cambios de cualquier otro capítulo, ${TEXTO_VCR}`,
    [
      { nombre: 'Salto de capítulo', cambio: salto('capitulo') },
      { nombre: 'Desde partes de la 9401.90, con valor de contenido regional', cambio: salto('capitulo', { tambienDesde: [r('9401.90')] }), vcr: VCR_60_50 },
    ],
    true,
  ),
  regla('9401.90', 94, 'Un cambio a la subpartida 9401.90 de cualquier otra partida.', [{ nombre: 'Salto de partida', cambio: salto('partida') }]),
  regla(
    '9402.10-9402.90',
    94,
    'Un cambio a la subpartida 9402.10 a 9402.90 de cualquier otra subpartida, incluyendo otra subpartida dentro de ese grupo.',
    [{ nombre: 'Salto de subpartida', cambio: salto('subpartida') }],
  ),
  regla(
    '9403.10-9403.89',
    94,
    `Un cambio a la subpartida 9403.10 a 9403.89 de cualquier otro capítulo; o Un cambio a la subpartida 9403.10 a 9403.89 de la subpartida 9403.90, habiendo o no cambios de cualquier otro capítulo, ${TEXTO_VCR}`,
    [
      { nombre: 'Salto de capítulo', cambio: salto('capitulo') },
      { nombre: 'Desde partes de la 9403.90, con valor de contenido regional', cambio: salto('capitulo', { tambienDesde: [r('9403.90')] }), vcr: VCR_60_50 },
    ],
  ),
  regla('9403.90', 94, 'Un cambio a la subpartida 9403.90 de cualquier otra partida.', [{ nombre: 'Salto de partida', cambio: salto('partida') }]),
  regla(
    '9405.10-9405.40',
    94,
    'Un cambio a la subpartida 9405.10 a 9405.40 de cualquier otra subpartida fuera de ese grupo.',
    [{ nombre: 'Salto de subpartida fuera del grupo', cambio: { nivel: 'subpartida', alcance: 'fuera_grupo' } }],
  ),
  regla(
    '9405.50',
    94,
    `Un cambio a la subpartida 9405.50 de cualquier otro capítulo; o Un cambio a la subpartida 9405.50 de la subpartida 9405.91 a 9405.99, habiendo o no cambios de cualquier otro capítulo, ${TEXTO_VCR}`,
    [
      { nombre: 'Salto de capítulo', cambio: salto('capitulo') },
      { nombre: 'Desde partes de la 9405.91 a 9405.99, con valor de contenido regional', cambio: salto('capitulo', { tambienDesde: [r('9405.91-9405.99')] }), vcr: VCR_60_50 },
    ],
  ),
  regla('9405.60', 94, 'Un cambio a la subpartida 9405.60 de cualquier otra subpartida.', [{ nombre: 'Salto de subpartida', cambio: salto('subpartida') }]),
  regla('9405.91-9405.99', 94, 'Un cambio a la subpartida 9405.91 a 9405.99 de cualquier otra partida.', [{ nombre: 'Salto de partida', cambio: salto('partida') }]),
  regla('94.06', 94, 'Un cambio a la partida 94.06 de cualquier otro capítulo.', [{ nombre: 'Salto de capítulo', cambio: salto('capitulo') }]),
];

/* ---------------------------------------------------------------- Capítulo 61 */

/** Hilados y tejidos que las reglas del capítulo 61 no dejan usar si no son originarios. */
export const EXCEPCIONES_61 = ['51.06-51.13', '52.04-52.12', '53.10-53.11', '54', '55.08-55.16', '60.01-60.06'].map((t) => r(t));

function prenda(etiqueta: string, con9619: boolean, tanto = false): Regla {
  const d = digitos(etiqueta.split('-')[0]);
  const nombre = d.length === 4 ? 'la partida' : 'la subpartida';
  const tramo = etiqueta.replace('-', ' a ');
  const proceso = tanto
    ? 'siempre que la mercancía esté tanto cortada (o tejida a forma) como cosida o de otra manera ensamblada en el territorio de una o más de las Partes.'
    : 'siempre que la mercancía esté cortada (o tejida a forma) y cosida o de otra manera ensamblada en el territorio de una o más de las Partes.';
  const texto =
    `Un cambio a ${nombre} ${tramo} de cualquier otro capítulo, excepto de la partida 51.06 a 51.13, 52.04 a 52.12, 53.10 a 53.11, Capítulo 54 o partida 55.08 a 55.16 o 60.01 a 60.06` +
    (con9619 ? ', u otros artículos confeccionados con textiles de la partida 96.19, ' : ', ') +
    proceso;
  const excepto = con9619 ? [...EXCEPCIONES_61, r('96.19')] : EXCEPCIONES_61;
  return regla(etiqueta, 61, texto, [{ nombre: 'Salto de capítulo, cortada y cosida en la región', cambio: salto('capitulo', { excepto }), corteCosido: true }]);
}

const capitulo61: Regla[] = [
  prenda('61.01-61.02', false),
  prenda('6103.10-6103.22', false),
  prenda('6103.29-6103.49', false),
  prenda('6104.13-6104.22', false),
  prenda('6104.29-6104.69', false),
  prenda('61.05-61.06', false),
  prenda('6107.11-6107.19', true),
  prenda('6107.22-6107.99', false),
  prenda('6108.11-6108.19', false),
  prenda('6108.22-6108.29', true),
  prenda('6108.32-6108.99', false),
  prenda('61.09', true),
  prenda('6110.11-6110.20', true),
  prenda('6110.90', true, true),
  prenda('61.11', true, true),
  prenda('61.12-61.17', false, true),
];

/* ---------------------------------------------------------------- Capítulo 85 */

const VCR_SIN_CAMBIO = (sub: string) => `No se requiere cambio de clasificación arancelaria a la subpartida ${sub}, ${TEXTO_VCR}`;

function conPartes(etiqueta: string, partes: string): Regla {
  const tramo = etiqueta.replace('-', ' a ');
  return regla(
    etiqueta,
    85,
    `Un cambio a la subpartida ${tramo} de cualquier otra partida; o Un cambio a la subpartida ${tramo} de la subpartida ${partes}, habiendo o no cambios de cualquier otra partida, ${TEXTO_VCR}`,
    [
      { nombre: 'Salto de partida', cambio: salto('partida') },
      { nombre: `Desde partes de la ${partes}, con valor de contenido regional`, cambio: salto('partida', { tambienDesde: [r(partes)] }), vcr: VCR_60_50 },
    ],
  );
}

function partesConVcr(sub: string): Regla {
  return regla(sub, 85, `Un cambio a la subpartida ${sub} de cualquier otra partida; o ${VCR_SIN_CAMBIO(sub)}`, [
    { nombre: 'Salto de partida', cambio: salto('partida') },
    { nombre: 'Sin cambio de clasificación, con valor de contenido regional', cambio: null, vcr: VCR_60_50 },
  ]);
}

const soloPartida = (sub: string) =>
  regla(sub, 85, `Un cambio a la subpartida ${sub} de cualquier otra partida.`, [{ nombre: 'Salto de partida', cambio: salto('partida') }]);

const capitulo85: Regla[] = [
  regla('8509.40', 85, 'Un cambio a la subpartida 8509.40 de cualquier otra subpartida.', [{ nombre: 'Salto de subpartida', cambio: salto('subpartida') }]),
  partesConVcr('8509.90'),
  conPartes('8510.10-8510.30', '8510.90'),
  soloPartida('8510.90'),
  conPartes('8513.10', '8513.90'),
  soloPartida('8513.90'),
  regla(
    '8514.10-8514.30',
    85,
    'Un cambio a la subpartida 8514.10 a 8514.30 de cualquier otra subpartida, incluyendo otra subpartida dentro de ese grupo.',
    [{ nombre: 'Salto de subpartida', cambio: salto('subpartida') }],
  ),
  conPartes('8514.40', '8514.90'),
  partesConVcr('8514.90'),
  conPartes('8515.11-8515.80', '8515.90'),
  soloPartida('8515.90'),
  regla(
    '8516.10-8516.80',
    85,
    'Un cambio a la subpartida 8516.10 a 8516.80 de cualquier otra subpartida, incluyendo otra subpartida dentro de ese grupo.',
    [{ nombre: 'Salto de subpartida', cambio: salto('subpartida') }],
  ),
  conPartes('8518.40-8518.50', '8518.90'),
  regla(
    '8518.90',
    85,
    'Un cambio a la subpartida 8518.90 de cualquier otra partida; o Un cambio a la subpartida 8518.90 de cualquier otra subpartida dentro de la partida 85.18, habiendo o no cambios de cualquier otra partida, cumpliendo con un valor de contenido regional no menor a: (a) 30 por ciento cuando se utilice el método de valor de transacción; o (b) 25 por ciento cuando se utilice el método de costo neto.',
    [
      { nombre: 'Salto de partida', cambio: salto('partida') },
      { nombre: 'Desde otra subpartida de la 85.18, con valor de contenido regional', cambio: salto('subpartida'), vcr: { vt: 30, cn: 25 } },
    ],
  ),
  regla(
    '8544.11-8544.60',
    85,
    `Un cambio a la subpartida 8544.11 a 8544.60 de cualquier subpartida fuera de ese grupo, excepto de la partida 74.08, 74.13, 76.05 o 76.14; o Un cambio a la subpartida 8544.11 a 8544.60 de cualquier otra subpartida dentro de ese grupo o de la partida 74.08, 74.13, 76.05 o 76.14, habiendo o no cambios de cualquier otra subpartida, ${TEXTO_VCR}`,
    [
      {
        nombre: 'Salto de subpartida fuera del grupo, sin alambre de cobre ni de aluminio',
        cambio: { nivel: 'subpartida', alcance: 'fuera_grupo', excepto: ['74.08', '74.13', '76.05', '76.14'].map((t) => r(t)) },
      },
      { nombre: 'Desde otra subpartida o desde alambre de cobre o aluminio, con valor de contenido regional', cambio: salto('subpartida'), vcr: VCR_60_50 },
    ],
    true,
  ),
  regla(
    '8544.70',
    85,
    `Un cambio a la subpartida 8544.70 de cualquier otra subpartida, excepto de la partida 70.02 o 90.01; o Un cambio a la subpartida 8544.70 de la partida 70.02 o 90.01, habiendo o no cambios de cualquier otra subpartida, ${TEXTO_VCR}`,
    [
      { nombre: 'Salto de subpartida, sin fibra óptica de la 70.02 o 90.01', cambio: salto('subpartida', { excepto: [r('70.02'), r('90.01')] }) },
      { nombre: 'Desde la 70.02 o 90.01, con valor de contenido regional', cambio: salto('subpartida'), vcr: VCR_60_50 },
    ],
  ),
];

export const REGLAS: Regla[] = [...capitulo61, ...capitulo85, ...capitulo94];

/** La regla que aplica a una mercancía, o null si no está entre las cubiertas. */
export function buscarRegla(fraccion: string): Regla | null {
  return REGLAS.find((g) => dentro(fraccion, g.rango)) ?? null;
}

/** Lo que cubre la calculadora y lo que deja fuera, para decirlo en la interfaz. */
export const COBERTURA = {
  capitulos: [
    { capitulo: 61, titulo: 'Prendas y complementos de vestir, de punto', cubre: 'Todo el capítulo, salvo seis subpartidas.' },
    { capitulo: 85, titulo: 'Máquinas y aparatos eléctricos', cubre: '16 grupos: aparatos de cocina, linternas, hornos, soldadoras, aparatos electrotérmicos, amplificadores y cables.' },
    { capitulo: 94, titulo: 'Muebles y aparatos de alumbrado', cubre: 'Todo el capítulo, salvo la partida 94.04.' },
  ],
  fuera: [
    'Mercancías automotrices: el apéndice del anexo 4-B (valor de contenido laboral, acero y aluminio, partes esenciales) no está calculado. Si la mercancía es para un vehículo del capítulo 87, el resultado lo dice y no dictamina.',
    '6103.23, 6104.23 y 6110.30: tienen una regla distinta para el comercio entre México y Estados Unidos.',
    '6107.21, 6108.21 y 6108.31: la vía de tela circular de algodón depende del título del hilado, que no se ve en la fracción.',
    'Partida 94.04 (colchones, sacos de dormir, cojines): varias son mercancías textiles con disposiciones propias del capítulo 6.',
    'Reglas que dependen de fracciones de ocho dígitos propias de cada país (como 8516.90.cc) o de «otra mercancía dentro de la misma subpartida».',
    'Niveles de preferencia arancelaria del anexo 6-A para prendas no originarias.',
  ],
};

/** Los rangos cubiertos, para la lista de la interfaz. */
export const RANGOS_CUBIERTOS: Rango[] = REGLAS.map((g) => g.rango);
