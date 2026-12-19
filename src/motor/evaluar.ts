import { buscarRegla, COBERTURA } from '../datos/reglas';
import { corte, dentro, esValida, formato, rango, textoRango } from './fraccion';
import type {
  Alternativa,
  CalculoVcr,
  Cambio,
  Dictamen,
  Material,
  Paso,
  Producto,
  Regla,
  ResultadoVia,
  RevisionMaterial,
} from './tipos';

/** Tope del de minimis (artículo 4.12) y de la exención de VCR (4.12.3): 10 %. */
export const DE_MINIMIS = 0.1;
/** De minimis textil por peso (artículo 6.1.3): 10 % del componente, 7 % de elastomérico. */
export const DE_MINIMIS_PESO = 0.1;
export const TOPE_ELASTOMERICO = 0.07;

const PAISES = { MX: 'México', US: 'Estados Unidos', CA: 'Canadá', OTRO: 'fuera del T-MEC' } as const;

export function dinero(n: number, moneda: Producto['moneda']): string {
  return `${new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} ${moneda}`;
}

export function porciento(n: number): string {
  return `${new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)} %`;
}

const cuenta = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const esNoOriginario = (m: Material) => m.estado !== 'originario';

/** Valor que entra al VMNO: el no originario menos lo regional que lleva dentro (4.5.5, 4.11.3). */
export function valorNoOriginario(m: Material): number {
  if (!esNoOriginario(m)) return 0;
  const regional = m.pais !== 'OTRO' ? Math.min(Math.max(m.valorRegional ?? 0, 0), m.valor) : 0;
  return Math.max(m.valor - regional, 0);
}

export function vmno(materiales: Material[]): number {
  return materiales.reduce((s, m) => s + valorNoOriginario(m), 0);
}

/** VCR por valor de transacción y, si hay costo neto, por costo neto (artículo 4.5.2 y 4.5.3). */
export function calcularVcr(producto: Producto, materiales: Material[], minimos?: { vt: number; cn: number }): CalculoVcr[] {
  const v = vmno(materiales);
  const out: CalculoVcr[] = [];
  const calc = (metodo: 'vt' | 'cn', base: number) => {
    const porcentaje = base > 0 ? ((base - v) / base) * 100 : 0;
    const minimo = minimos ? minimos[metodo] : 0;
    out.push({ metodo, base, vmno: v, porcentaje, minimo, cumple: base > 0 && porcentaje + 1e-9 >= minimo });
  };
  calc('vt', producto.valorTransaccion);
  if (producto.costoNeto && producto.costoNeto > 0) calc('cn', producto.costoNeto);
  return out;
}

/** ¿El origen del material está permitido por el cambio que pide la regla? */
export function permitido(material: string, mercancia: string, regla: Regla, cambio: Cambio): { ok: boolean; motivo: string } {
  const f = formato(material);
  const desde = cambio.tambienDesde?.find((t) => dentro(material, t));
  if (desde) return { ok: true, motivo: `La regla admite expresamente materiales de la ${textoRango(desde)}.` };
  const exc = cambio.excepto?.find((t) => dentro(material, t));
  if (exc) return { ok: false, motivo: `${f} está en la ${textoRango(exc)}, que la regla excluye.` };
  const [mismo, otro] = {
    capitulo: ['el mismo capítulo', 'otro capítulo'],
    partida: ['la misma partida', 'otra partida'],
    subpartida: ['la misma subpartida', 'otra subpartida'],
  }[cambio.nivel];
  if (cambio.alcance === 'fuera_grupo') {
    if (dentro(material, regla.rango)) return { ok: false, motivo: `${f} está dentro del grupo ${regla.etiqueta}; la regla pide venir de fuera de ese grupo.` };
    return { ok: true, motivo: `${f} viene de fuera del grupo ${regla.etiqueta}.` };
  }
  if (corte(material, cambio.nivel) === corte(mercancia, cambio.nivel)) {
    return { ok: false, motivo: `${f} está en ${mismo} que la mercancía (${formato(corte(mercancia, cambio.nivel))}).` };
  }
  return { ok: true, motivo: `${f} viene de ${otro} (${formato(corte(material, cambio.nivel))}).` };
}

const ANEXO = (g: Regla) => `Anexo 4-B, Sección B, capítulo ${g.capitulo}, regla ${g.etiqueta}`;

/** Notas 2 a 4 del capítulo 61: estos materiales deben ser de la región sí o sí. */
const TEJIDOS_61 = [rango('5806.20'), rango('60.02')];
const HILOS_61 = [rango('52.04'), rango('54.01'), rango('55.08')];

function notasPrenda(materiales: Material[]): { material: Material; nota: string }[] {
  const out: { material: Material; nota: string }[] = [];
  for (const m of materiales) {
    if (!esNoOriginario(m)) continue;
    if (TEJIDOS_61.some((t) => dentro(m.fraccion, t))) out.push({ material: m, nota: 'nota 2 (tejidos de la 5806.20 o 60.02)' });
    else if (m.papel === 'hilo_coser' || HILOS_61.some((t) => dentro(m.fraccion, t))) out.push({ material: m, nota: 'nota 3 (hilo de coser)' });
    else if (m.papel === 'bolsillo') out.push({ material: m, nota: 'nota 4 (tela de bolsas y bolsillos)' });
  }
  return out;
}

/** ¿El material entra a la revisión del salto arancelario? */
function seRevisaSalto(m: Material, textil: boolean): string | null {
  if (!esNoOriginario(m)) return 'Es originario: el salto solo se exige a los no originarios (Sección A, inciso (d)).';
  if (m.empaqueVenta) return 'Empaque para venta al menudeo: no cuenta para el salto (artículo 4.15.1).';
  if (m.accesorio) return 'Accesorio, repuesto o instructivo entregado con la mercancía: no cuenta para el salto (artículo 4.14.1(a)).';
  if (textil && m.papel && m.papel !== 'componente') return 'No está en el componente que determina la clasificación (capítulo 61, nota 1).';
  return null;
}

function revisarVia(
  producto: Producto,
  materiales: Material[],
  regla: Regla,
  alt: Alternativa,
  indice: number,
): ResultadoVia {
  const textil = regla.capitulo === 61;
  const pasos: Paso[] = [];
  const m$ = (n: number) => dinero(n, producto.moneda);
  const vt = producto.valorTransaccion;

  // 1. Cambio de clasificación arancelaria
  const revision: RevisionMaterial[] = materiales.map((m) => {
    const base = { id: m.id, descripcion: m.descripcion, fraccion: m.fraccion, valor: m.valor, estado: m.estado, valorNoOriginario: valorNoOriginario(m) };
    const fuera = seRevisaSalto(m, textil);
    if (fuera) return { ...base, salto: 'no_se_revisa', motivo: fuera };
    if (!alt.cambio) return { ...base, salto: 'no_se_revisa', motivo: 'Esta vía no pide cambio de clasificación arancelaria.' };
    const p = permitido(m.fraccion, producto.fraccion, regla, alt.cambio);
    return { ...base, salto: p.ok ? 'cumple' : 'no_cumple', motivo: p.motivo };
  });
  const fallan = revision.filter((r) => r.salto === 'no_cumple');
  let saltoOk = fallan.length === 0;

  if (!alt.cambio) {
    pasos.push({ titulo: 'Cambio de clasificación', veredicto: 'no_aplica', detalle: ['Esta vía no pide cambio de clasificación arancelaria: basta el valor de contenido regional.'], fundamento: ANEXO(regla) });
  } else {
    const revisados = revision.filter((r) => r.salto !== 'no_se_revisa');
    pasos.push({
      titulo: 'Cambio de clasificación arancelaria',
      veredicto: saltoOk ? 'cumple' : 'no_cumple',
      detalle: saltoOk
        ? [revisados.length === 0 ? 'No hay materiales no originarios que revisar.' : revisados.length === 1 ? 'El material no originario que se revisa cumple el salto.' : `Los ${revisados.length} materiales no originarios que se revisan cumplen el salto.`]
        : fallan.map((r) => `${r.descripcion}: ${r.motivo}`),
      fundamento: `${ANEXO(regla)}; Sección A, inciso (d)`,
    });
  }

  // 2. De minimis, solo si el salto falló
  if (!saltoOk && alt.cambio) {
    if (textil) {
      const fallanM = fallan.map((r) => materiales.find((m) => m.id === r.id)!);
      const sinPeso = fallanM.filter((m) => !(m.peso && m.peso > 0));
      const pc = producto.pesoComponente ?? 0;
      if (sinPeso.length || !(pc > 0)) {
        pasos.push({
          titulo: 'De minimis textil',
          veredicto: 'falta_dato',
          detalle: ['Para el de minimis de una prenda se necesita el peso de las fibras o hilados que no cumplen y el peso del componente que determina la clasificación.'],
          fundamento: 'Artículo 6.1.3; artículo 4.12.4',
        });
      } else {
        const peso = fallanM.reduce((s, m) => s + (m.peso ?? 0), 0);
        const elast = fallanM.filter((m) => m.elastomerico).reduce((s, m) => s + (m.peso ?? 0), 0);
        const ok = peso <= pc * DE_MINIMIS_PESO + 1e-9 && elast <= pc * TOPE_ELASTOMERICO + 1e-9;
        saltoOk = ok;
        pasos.push({
          titulo: 'De minimis textil',
          veredicto: ok ? 'cumple' : 'no_cumple',
          detalle: [
            `Las fibras e hilados que no cumplen pesan ${peso.toLocaleString('es-MX')} kg de ${pc.toLocaleString('es-MX')} kg del componente (${porciento((peso / pc) * 100)}; el tope es 10 %).`,
            elast > 0 ? `De eso, ${elast.toLocaleString('es-MX')} kg son elastoméricos (${porciento((elast / pc) * 100)}; el tope es 7 %).` : 'No hay contenido elastomérico entre ellos.',
          ],
          fundamento: 'Artículo 6.1.3; artículo 4.12.4',
        });
      }
    } else {
      const suma = fallan.reduce((s, r) => s + r.valor, 0);
      const bases = [{ nombre: 'valor de transacción', base: vt }];
      if (producto.costoTotal && producto.costoTotal > 0) bases.push({ nombre: 'costo total', base: producto.costoTotal });
      const ok = bases.some((b) => suma <= b.base * DE_MINIMIS + 1e-9);
      saltoOk = ok;
      pasos.push({
        titulo: 'De minimis',
        veredicto: ok ? 'cumple' : 'no_cumple',
        detalle: [
          ...bases.map((b) => `Materiales que no cumplen el salto: ${m$(suma)}, ${porciento((suma / b.base) * 100)} del ${b.nombre} (${m$(b.base)}). El tope es 10 %.`),
          `El anexo 4-A no excluye el capítulo ${regla.capitulo} del de minimis.`,
          ...(ok && alt.vcr ? ['Si la vía pide valor de contenido regional, esos materiales siguen contando como no originarios (artículo 4.12.2).'] : []),
        ],
        fundamento: 'Artículo 4.12.1 y 4.12.2; anexo 4-A',
      });
    }
  }

  // 3. Proceso de las prendas
  let procesoOk = true;
  if (alt.corteCosido) {
    procesoOk = producto.cortadaYCosida === true;
    pasos.push({
      titulo: 'Corte y costura en la región',
      veredicto: producto.cortadaYCosida === undefined ? 'falta_dato' : procesoOk ? 'cumple' : 'no_cumple',
      detalle: [
        producto.cortadaYCosida === undefined
          ? 'Falta indicar si la prenda se corta (o teje a forma) y se cose o ensambla en México, Estados Unidos o Canadá.'
          : procesoOk
            ? 'La prenda se corta (o teje a forma) y se cose o ensambla en la región.'
            : 'La prenda no se corta y cose en la región, y la regla lo exige.',
      ],
      fundamento: ANEXO(regla),
    });
  }

  // 4. Valor de contenido regional
  let vcrOk = true;
  let vcr: CalculoVcr[] = [];
  if (alt.vcr) {
    vcr = calcularVcr(producto, materiales, alt.vcr);
    const total = vmno(materiales);
    const exento = total <= vt * DE_MINIMIS + 1e-9 || (!!producto.costoTotal && total <= producto.costoTotal * DE_MINIMIS + 1e-9);
    vcrOk = exento || vcr.some((c) => c.cumple);
    pasos.push({
      titulo: 'Valor de contenido regional',
      veredicto: vcrOk ? 'cumple' : 'no_cumple',
      detalle: [
        ...vcr.map((c) =>
          c.metodo === 'vt'
            ? `Valor de transacción: (${m$(c.base)} − ${m$(c.vmno)}) ÷ ${m$(c.base)} = ${porciento(c.porcentaje)}; mínimo ${c.minimo} %. ${c.cumple ? 'Cumple.' : 'No cumple.'}`
            : `Costo neto: (${m$(c.base)} − ${m$(c.vmno)}) ÷ ${m$(c.base)} = ${porciento(c.porcentaje)}; mínimo ${c.minimo} %. ${c.cumple ? 'Cumple.' : 'No cumple.'}`,
        ),
        ...(producto.costoNeto ? [] : ['Sin costo neto solo se calcula el método de valor de transacción.']),
        ...(exento ? ['Los materiales no originarios no pasan del 10 %, así que el requisito no se exige (artículo 4.12.3).'] : []),
        'El importador, exportador o productor elige el método (artículo 4.5.1); basta con que uno cumpla.',
      ],
      fundamento: exento ? 'Artículo 4.5 y 4.12.3' : 'Artículo 4.5.1, 4.5.2 y 4.5.3',
    });
  }

  return { alternativa: alt, indice, cumple: saltoOk && procesoOk && vcrOk, pasos, materiales: revision, vcr };
}

/** Artículo 4.2(d): partes en la misma subpartida que la mercancía, con VCR de 60 / 50. */
function revisarPartes(producto: Producto, materiales: Material[], regla: Regla, via: ResultadoVia): ResultadoVia | null {
  const fallan = via.materiales.filter((r) => r.salto === 'no_cumple');
  if (!fallan.length) return null;
  const todas = fallan.every((r) => {
    const m = materiales.find((x) => x.id === r.id)!;
    const misma = corte(m.fraccion, 'subpartida') === corte(producto.fraccion, 'subpartida');
    const partidaSinDividir = corte(producto.fraccion, 'subpartida').endsWith('00') && corte(m.fraccion, 'partida') === corte(producto.fraccion, 'partida');
    return m.esParte && (misma || partidaSinDividir);
  });
  if (!todas) return null;
  const alt: Alternativa = { nombre: 'Artículo 4.2(d): partes en la misma subpartida', cambio: null, vcr: { vt: 60, cn: 50 } };
  const r = revisarVia(producto, materiales, regla, alt, -1);
  r.pasos.unshift({
    titulo: 'Partes que no pueden dar el salto',
    veredicto: 'info',
    detalle: [
      'Todos los materiales que no cumplen son partes clasificadas en la misma subpartida que la mercancía, así que el salto es imposible.',
      'En ese caso la mercancía puede calificar con un valor de contenido regional de 60 % (valor de transacción) o 50 % (costo neto).',
    ],
    fundamento: 'Artículo 4.2(d)',
  });
  return r;
}

/** Qué falló en una vía, en palabras: «falla el cambio de clasificación arancelaria y el de minimis». */
function faltas(via: ResultadoVia): string {
  const t = via.pasos.filter((p) => p.veredicto === 'no_cumple' || p.veredicto === 'falta_dato').map((p) => p.titulo.toLowerCase());
  if (!t.length) return 'no cumple la regla específica';
  return `no pasa ${t.length === 1 ? 'el paso' : 'los pasos'} de ${t.length === 1 ? t[0] : `${t.slice(0, -1).join(', ')} y ${t.at(-1)}`}`;
}

function sinDictamen(resumen: string, pasos: Paso[], regla: Regla | null = null, avisos: string[] = []): Dictamen {
  return { originario: null, resumen, regla, fundamento: '', pasos, vias: [], viaElegida: null, avisos };
}

export function evaluar(producto: Producto, materiales: Material[]): Dictamen {
  const m$ = (n: number) => dinero(n, producto.moneda);
  const avisos: string[] = [];

  // Datos mínimos
  if (!esValida(producto.fraccion)) {
    return sinDictamen('Escribe la fracción arancelaria de la mercancía, con al menos seis dígitos.', [
      { titulo: 'Fracción de la mercancía', veredicto: 'falta_dato', detalle: ['Hace falta la subpartida (seis dígitos) para encontrar la regla.'], fundamento: 'Anexo 4-B, Sección A, inciso (g)' },
    ]);
  }
  const regla = buscarRegla(producto.fraccion);
  if (!regla) {
    const cap = Number(corte(producto.fraccion, 'capitulo'));
    const cubierto = COBERTURA.capitulos.some((c) => c.capitulo === cap);
    return sinDictamen(
      `Origen no tiene la regla de la ${formato(producto.fraccion.slice(0, 7))}.`,
      [
        {
          titulo: 'Regla específica',
          veredicto: 'no_aplica',
          detalle: cubierto
            ? [
                `El capítulo ${cap} está cubierto solo en parte, y esta subpartida quedó fuera porque su regla no se puede aplicar con certeza a partir de la fracción.`,
                'Revisa también que la fracción esté en la nomenclatura de 2017, que es la del anexo 4-B.',
              ]
            : [`Origen solo trae las reglas de los capítulos ${COBERTURA.capitulos.map((c) => c.capitulo).join(', ')}.`],
          fundamento: 'Anexo 4-B, Sección B',
        },
      ],
    );
  }
  if (regla.notaVehicular && producto.usoVehicular) {
    return sinDictamen(
      'Para uso en un vehículo del capítulo 87 aplica el apéndice automotriz, que Origen no calcula.',
      [{ titulo: 'Mercancía automotriz', veredicto: 'no_aplica', detalle: ['La regla lleva la nota: «Si la mercancía es para uso en un vehículo del Capítulo 87, se aplicarán las disposiciones del Apéndice de este Anexo».'], fundamento: `${ANEXO(regla)}, nota al pie; artículo 4.10` }],
      regla,
    );
  }
  const malas = materiales.filter((m) => !esValida(m.fraccion) || !(m.valor >= 0) || !Number.isFinite(m.valor));
  if (!(producto.valorTransaccion > 0) || malas.length) {
    return sinDictamen(
      'Faltan datos para dictaminar.',
      [
        {
          titulo: 'Datos incompletos',
          veredicto: 'falta_dato',
          detalle: [
            ...(producto.valorTransaccion > 0 ? [] : ['Falta el valor de transacción de la mercancía.']),
            ...malas.map((m) => `«${m.descripcion || 'Material sin nombre'}»: necesita fracción de seis dígitos y un valor.`),
          ],
          fundamento: 'Artículo 4.5 y 4.6',
        },
      ],
      regla,
    );
  }

  const pasos: Paso[] = [];
  pasos.push({
    titulo: 'Regla específica aplicable',
    veredicto: 'info',
    detalle: [`La ${formato(producto.fraccion.slice(0, 7))} cae en la regla ${regla.etiqueta}, con ${regla.alternativas.length === 1 ? 'una vía' : `${regla.alternativas.length} vías alternativas`}.`, `«${regla.texto}»`],
    fundamento: ANEXO(regla),
  });

  // Materiales y acumulación
  const noOrig = materiales.filter(esNoOriginario);
  const deLaRegion = materiales.filter((m) => m.estado === 'originario' && m.pais !== 'OTRO');
  const conRegional = noOrig.filter((m) => m.pais !== 'OTRO' && (m.valorRegional ?? 0) > 0);
  const desconocidos = materiales.filter((m) => m.estado === 'desconocido');
  pasos.push({
    titulo: 'Materiales y acumulación',
    veredicto: 'info',
    detalle: [
      `${cuenta(materiales.length, 'material', 'materiales')}: ${cuenta(materiales.length - noOrig.length, 'originario', 'originarios')} y ${cuenta(noOrig.length, 'no originario o de origen desconocido', 'no originarios o de origen desconocido')}.`,
      ...(deLaRegion.length
        ? [`${deLaRegion.map((m) => `${m.descripcion} (${PAISES[m.pais]})`).join(', ')}: ${deLaRegion.length === 1 ? 'es originario de una Parte y cuenta como originario' : 'son originarios de una Parte y cuentan como originarios'} en la producción de esta mercancía (artículo 4.11.2).`]
        : []),
      ...conRegional.map((m) => `${m.descripcion}: no es originario, pero ${m$(m.valorRegional ?? 0)} de su valor es procesamiento o material de la región y no entra al VMNO (artículos 4.5.5 y 4.11.3).`),
      ...(desconocidos.length ? [`${desconocidos.map((m) => m.descripcion).join(', ')}: de origen desconocido, ${desconocidos.length === 1 ? 'cuenta' : 'cuentan'} como no originario (artículo 4.5.2).`] : []),
      `Valor de los materiales no originarios (VMNO): ${m$(vmno(materiales))}.`,
    ],
    fundamento: 'Artículos 4.5, 4.6 y 4.11',
  });
  const excluidos = materiales.filter((m) => m.empaqueVenta || m.accesorio);
  if (excluidos.length) {
    pasos.push({
      titulo: 'Empaques y accesorios',
      veredicto: 'info',
      detalle: [
        `${excluidos.map((m) => m.descripcion).join(', ')}: no cuentan para el salto arancelario, pero su valor sí entra al valor de contenido regional.`,
        'Los empaques y contenedores para embarque no se toman en cuenta en absoluto (artículo 4.16): no los agregues.',
      ],
      fundamento: 'Artículos 4.14, 4.15 y 4.16',
    });
  }

  // Prendas: notas 2 a 4 del capítulo 61
  if (regla.capitulo === 61) {
    const faltas = notasPrenda(materiales);
    if (faltas.length) {
      pasos.push({
        titulo: 'Materiales que deben ser de la región',
        veredicto: 'no_cumple',
        detalle: faltas.map((f) => `${f.material.descripcion}: no es originario y lo exige la ${f.nota}.`),
        fundamento: 'Anexo 4-B, capítulo 61, notas 2 a 4',
      });
      return {
        originario: false,
        resumen: 'No es originaria: lleva hilo de coser, tela de bolsillo o tejidos que el capítulo 61 exige de la región.',
        regla,
        fundamento: 'Anexo 4-B, capítulo 61, notas 2 a 4',
        pasos,
        vias: [],
        viaElegida: null,
        avisos,
      };
    }
    pasos.push({ titulo: 'Hilo de coser, bolsillos y tejidos especiales', veredicto: 'cumple', detalle: ['Ninguno de esos materiales es no originario.'], fundamento: 'Anexo 4-B, capítulo 61, notas 2 a 4' });
  }

  // Todos originarios: artículo 4.2(c)
  if (!noOrig.length) {
    pasos.push({ titulo: 'Solo materiales originarios', veredicto: 'cumple', detalle: ['Todos los materiales son originarios, así que la mercancía califica sin revisar la regla específica.'], fundamento: 'Artículo 4.2(c)' });
    return { originario: true, resumen: 'Es originaria: se produce solo con materiales originarios.', regla, fundamento: 'Artículo 4.2(c)', pasos, vias: [], viaElegida: null, avisos };
  }

  const vias = regla.alternativas.map((a, i) => revisarVia(producto, materiales, regla, a, i));
  let elegida = vias.findIndex((v) => v.cumple);
  if (elegida < 0 && regla.capitulo !== 61) {
    const base = vias.find((v) => v.alternativa.cambio);
    const partes = base ? revisarPartes(producto, materiales, regla, base) : null;
    if (partes) {
      vias.push(partes);
      if (partes.cumple) elegida = vias.length - 1;
    }
  }

  if (elegida >= 0) {
    const v = vias[elegida];
    const fundamento = v.indice < 0 ? 'Artículo 4.2(d)' : `Artículo 4.2(b); ${ANEXO(regla)}${regla.alternativas.length > 1 ? `, vía ${v.indice + 1}` : ''}`;
    return { originario: true, resumen: `Es originaria por la vía «${v.alternativa.nombre}».`, regla, fundamento, pasos, vias, viaElegida: elegida, avisos };
  }
  return {
    originario: false,
    resumen:
      regla.alternativas.length > 1
        ? 'No es originaria: no cumple ninguna de las vías de la regla.'
        : `No es originaria: ${faltas(vias[0])}.`,
    regla,
    fundamento: `Artículo 4.2; ${ANEXO(regla)}`,
    pasos,
    vias,
    viaElegida: 0,
    avisos,
  };
}

