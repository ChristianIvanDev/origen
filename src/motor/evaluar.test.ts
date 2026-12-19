import { describe, expect, it } from 'vitest';
import { buscarRegla, REGLAS } from '../datos/reglas';
import { calcularVcr, evaluar, permitido, valorNoOriginario } from './evaluar';
import { corte, dentro, digitos, esValida, formato, rango } from './fraccion';
import type { Material, Producto } from './tipos';

let n = 0;
const mat = (fraccion: string, valor: number, extra: Partial<Material> = {}): Material => ({
  id: `m${++n}`,
  descripcion: `material ${fraccion}`,
  fraccion,
  valor,
  pais: 'OTRO',
  estado: 'no_originario',
  ...extra,
});
const prod = (fraccion: string, valorTransaccion: number, extra: Partial<Producto> = {}): Producto => ({
  nombre: 'prueba',
  fraccion,
  moneda: 'USD',
  valorTransaccion,
  ...extra,
});

describe('fracciones', () => {
  it('normaliza y corta por nivel', () => {
    expect(digitos('9401.61.01')).toBe('94016101');
    expect(formato('940161')).toBe('9401.61');
    expect(formato('94016101')).toBe('9401.61.01');
    expect(corte('9401.61', 'partida')).toBe('9401');
    expect(esValida('9401')).toBe(false);
    expect(esValida('9401.61')).toBe(true);
  });
  it('compara tramos al nivel del tramo', () => {
    expect(dentro('5108.20', rango('51.06-51.13'))).toBe(true);
    expect(dentro('5114.11', rango('51.06-51.13'))).toBe(false);
    expect(dentro('5402.44', rango('54'))).toBe(true);
    expect(() => rango('51.06-5113.10')).toThrow();
  });
});

describe('cada regla del anexo', () => {
  // Para cada regla: un material de un capítulo ajeno y no excluido debe pasar la primera vía,
  // y uno de la misma subpartida que la mercancía debe fallarla.
  for (const regla of REGLAS) {
    it(`${regla.etiqueta}`, () => {
      const mercancia = `${regla.rango.desde.padEnd(6, '1')}`.slice(0, 6);
      const fr = formato(dentro(mercancia, regla.rango) ? mercancia : regla.rango.desde.padEnd(6, '0'));
      expect(buscarRegla(fr)).toBe(regla);
      const alt = regla.alternativas[0];
      if (!alt.cambio) return;
      expect(permitido('3926.90', fr, regla, alt.cambio).ok).toBe(true);
      expect(permitido(fr, fr, regla, alt.cambio).ok).toBe(false);
    });
  }
});

describe('capítulo 94', () => {
  it('silla con materiales de otros capítulos: originaria por salto de capítulo', () => {
    const d = evaluar(prod('9401.61', 200), [mat('4407.11', 40), mat('5407.61', 25), mat('7318.15', 5)]);
    expect(d.originario).toBe(true);
    expect(d.regla?.etiqueta).toBe('9401.10-9401.80');
    expect(d.vias[d.viaElegida!].indice).toBe(0);
  });

  it('partes de la 9401.90: solo por la segunda vía, con VCR', () => {
    const materiales = [mat('9401.90', 30), mat('5407.61', 10), mat('3921.13', 20, { pais: 'US', estado: 'originario' })];
    const d = evaluar(prod('9401.30', 120), materiales);
    expect(d.originario).toBe(true);
    expect(d.vias[0].cumple).toBe(false);
    expect(d.vias[1].cumple).toBe(true);
    expect(d.vias[1].vcr[0].porcentaje).toBeCloseTo(((120 - 40) / 120) * 100);
  });

  it('partes de la 9401.90 con VCR bajo: no originaria', () => {
    const d = evaluar(prod('9401.30', 100), [mat('9401.90', 50)]);
    expect(d.originario).toBe(false);
  });

  it('el costo neto puede salvar lo que el valor de transacción no', () => {
    // VT: (100 - 45) / 100 = 55 % < 60; CN: (90 - 45) / 90 = 50 % ≥ 50
    const d = evaluar(prod('9401.30', 100, { costoNeto: 90 }), [mat('9401.90', 45)]);
    expect(d.originario).toBe(true);
    const vcr = d.vias[1].vcr;
    expect(vcr.find((c) => c.metodo === 'vt')!.cumple).toBe(false);
    expect(vcr.find((c) => c.metodo === 'cn')!.cumple).toBe(true);
  });

  it('de minimis: material del mismo capítulo por debajo del 10 %', () => {
    const d = evaluar(prod('9403.60', 300), [mat('4407.11', 80), mat('9403.90', 25)]);
    expect(d.originario).toBe(true);
    expect(d.vias[0].pasos.find((p) => p.titulo === 'De minimis')?.veredicto).toBe('cumple');
  });

  it('de minimis: arriba del 10 % no alcanza', () => {
    const d = evaluar(prod('9403.20', 100), [mat('9403.10', 11)]);
    expect(d.originario).toBe(false);
  });

  it('el costo total también sirve de base al de minimis', () => {
    const d = evaluar(prod('9403.20', 100, { costoTotal: 120 }), [mat('9403.10', 11)]);
    expect(d.originario).toBe(true);
  });

  it('9405.10-9405.40 exige venir de fuera del grupo', () => {
    const regla = buscarRegla('9405.20')!;
    expect(permitido('9405.40', '9405.20', regla, regla.alternativas[0].cambio!).ok).toBe(false);
    expect(permitido('9405.99', '9405.20', regla, regla.alternativas[0].cambio!).ok).toBe(true);
  });

  it('9402.10-9402.90 admite otra subpartida dentro del grupo', () => {
    const regla = buscarRegla('9402.90')!;
    expect(permitido('9402.10', '9402.90', regla, regla.alternativas[0].cambio!).ok).toBe(true);
  });

  it('94.04 queda fuera', () => {
    expect(buscarRegla('9404.21')).toBeNull();
    expect(evaluar(prod('9404.21', 100), []).originario).toBeNull();
  });

  it('uso vehicular: manda el apéndice automotriz', () => {
    const d = evaluar(prod('9401.20', 100, { usoVehicular: true }), [mat('4407.11', 10)]);
    expect(d.originario).toBeNull();
    expect(d.resumen).toMatch(/apéndice automotriz/);
  });
});

describe('artículos generales', () => {
  it('4.2(c): solo materiales originarios', () => {
    const d = evaluar(prod('9403.60', 100), [mat('9403.90', 50, { estado: 'originario', pais: 'CA' })]);
    expect(d.originario).toBe(true);
    expect(d.fundamento).toBe('Artículo 4.2(c)');
  });

  it('origen desconocido cuenta como no originario', () => {
    expect(valorNoOriginario(mat('4407.11', 10, { estado: 'desconocido', pais: 'MX' }))).toBe(10);
  });

  it('4.5.5: el contenido regional de un material no originario sale del VMNO', () => {
    expect(valorNoOriginario(mat('9401.90', 50, { pais: 'MX', valorRegional: 20 }))).toBe(30);
    // Fuera de la región no se descuenta nada
    expect(valorNoOriginario(mat('9401.90', 50, { pais: 'OTRO', valorRegional: 20 }))).toBe(50);
    // Nunca negativo
    expect(valorNoOriginario(mat('9401.90', 50, { pais: 'US', valorRegional: 80 }))).toBe(0);
    const d = evaluar(prod('9401.30', 100), [mat('9401.90', 50, { pais: 'MX', valorRegional: 20 })]);
    expect(d.originario).toBe(true); // (100 - 30) / 100 = 70 %
  });

  it('4.12.3: si el VMNO no pasa del 10 % no se exige el VCR', () => {
    const d = evaluar(prod('8509.90', 100), [mat('8509.90', 9)]);
    expect(d.originario).toBe(true);
    expect(d.vias[1].pasos.at(-1)!.fundamento).toMatch(/4\.12\.3/);
  });

  it('4.14 y 4.15: empaque y accesorios no cuentan para el salto, sí para el VCR', () => {
    const d = evaluar(prod('9401.30', 100), [mat('9401.90', 30), mat('9401.90', 20, { accesorio: true }), mat('4819.20', 5, { empaqueVenta: true })]);
    const via = d.vias[1];
    expect(via.materiales.filter((m) => m.salto === 'no_se_revisa')).toHaveLength(2);
    expect(via.vcr[0].vmno).toBe(55);
  });

  it('4.2(d): partes en la misma subpartida, con VCR de 60 %', () => {
    const d = evaluar(prod('9405.60', 100), [mat('9405.60', 30, { esParte: true })]);
    expect(d.originario).toBe(true);
    expect(d.fundamento).toBe('Artículo 4.2(d)');
  });

  it('4.2(d) no aplica si no son partes', () => {
    expect(evaluar(prod('9405.60', 100), [mat('9405.60', 30)]).originario).toBe(false);
  });

  it('fracción fuera de cobertura o incompleta', () => {
    expect(evaluar(prod('0101.21', 100), []).originario).toBeNull();
    expect(evaluar(prod('94', 100), []).pasos[0].veredicto).toBe('falta_dato');
    expect(evaluar(prod('9403.60', 0), [mat('4407.11', 1)]).resumen).toMatch(/Faltan datos/);
  });

  it('calcula los dos métodos', () => {
    const c = calcularVcr(prod('9401.30', 200, { costoNeto: 160 }), [mat('9401.90', 40)]);
    expect(c.map((x) => Math.round(x.porcentaje))).toEqual([80, 75]);
  });
});

describe('capítulo 61', () => {
  const tela = (estado: Material['estado'], extra: Partial<Material> = {}) => mat('6006.22', 3, { estado, pais: estado === 'originario' ? 'MX' : 'OTRO', ...extra });

  it('playera con tela originaria y corte y costura en la región', () => {
    const d = evaluar(prod('6109.10', 8, { cortadaYCosida: true }), [tela('originario'), mat('5204.11', 0.1, { estado: 'originario', pais: 'US', papel: 'hilo_coser' })]);
    expect(d.originario).toBe(true);
  });

  it('tela de punto no originaria de la 60.06: no originaria', () => {
    const d = evaluar(prod('6109.10', 8, { cortadaYCosida: true }), [tela('no_originario')]);
    expect(d.originario).toBe(false);
    expect(d.vias[0].pasos[0].detalle[0]).toMatch(/excluye/);
  });

  it('sin corte y costura en la región: no originaria aunque cumpla el salto', () => {
    const d = evaluar(prod('6109.10', 8, { cortadaYCosida: false }), [mat('3926.90', 1)]);
    expect(d.originario).toBe(false);
  });

  it('96.19 excluida solo donde la regla lo dice', () => {
    const r6109 = buscarRegla('6109.10')!;
    const r6105 = buscarRegla('6105.10')!;
    expect(permitido('9619.00', '6109.10', r6109, r6109.alternativas[0].cambio!).ok).toBe(false);
    expect(permitido('9619.00', '6105.10', r6105, r6105.alternativas[0].cambio!).ok).toBe(true);
  });

  it('nota 3: hilo de coser no originario', () => {
    const d = evaluar(prod('6109.10', 8, { cortadaYCosida: true }), [tela('originario'), mat('5204.11', 0.1)]);
    expect(d.originario).toBe(false);
    expect(d.fundamento).toMatch(/notas 2 a 4/);
  });

  it('nota 4: tela de bolsillo no originaria', () => {
    const d = evaluar(prod('6110.20', 20, { cortadaYCosida: true }), [tela('originario'), mat('5208.21', 0.5, { papel: 'bolsillo' })]);
    expect(d.originario).toBe(false);
  });

  it('nota 1: solo cuenta el componente que determina la clasificación', () => {
    const d = evaluar(prod('6109.10', 8, { cortadaYCosida: true }), [tela('originario'), mat('5807.10', 0.2, { papel: 'otro' })]);
    expect(d.originario).toBe(true);
  });

  it('de minimis textil por peso, con tope de elastomérico', () => {
    const base = [tela('originario', { peso: 0.18 })];
    const ok = evaluar(prod('6109.10', 8, { cortadaYCosida: true, pesoComponente: 0.2 }), [...base, mat('5402.44', 0.3, { peso: 0.012, elastomerico: true })]);
    expect(ok.originario).toBe(true);
    const mucho = evaluar(prod('6109.10', 8, { cortadaYCosida: true, pesoComponente: 0.2 }), [...base, mat('5402.44', 0.3, { peso: 0.016, elastomerico: true })]);
    expect(mucho.originario).toBe(false);
    const sinPeso = evaluar(prod('6109.10', 8, { cortadaYCosida: true }), [...base, mat('5402.44', 0.3)]);
    expect(sinPeso.vias[0].pasos.find((p) => p.titulo === 'De minimis textil')?.veredicto).toBe('falta_dato');
  });

  it('subpartidas con regla especial quedan fuera', () => {
    for (const f of ['6103.23', '6104.23', '6110.30', '6107.21', '6108.21', '6108.31']) expect(buscarRegla(f)).toBeNull();
  });
});

describe('capítulo 85', () => {
  it('cable con alambre de cobre importado: solo por la vía con VCR', () => {
    const d = evaluar(prod('8544.42', 50), [mat('7408.11', 15), mat('3901.10', 5, { pais: 'US', estado: 'originario' })]);
    expect(d.vias[0].cumple).toBe(false);
    expect(d.vias[1].cumple).toBe(true);
    expect(d.originario).toBe(true);
  });

  it('cable desde otra subpartida del grupo sin VCR suficiente', () => {
    const d = evaluar(prod('8544.42', 50), [mat('8544.49', 30)]);
    expect(d.originario).toBe(false);
  });

  it('8544.70 excluye fibra óptica de la 90.01 en la primera vía', () => {
    const r = buscarRegla('8544.70')!;
    expect(permitido('9001.10', '8544.70', r, r.alternativas[0].cambio!).ok).toBe(false);
  });

  it('8518.90 usa 30 % / 25 % en su segunda vía', () => {
    const d = evaluar(prod('8518.90', 100), [mat('8518.29', 68)]);
    expect(d.originario).toBe(true); // 32 % ≥ 30 %
    expect(evaluar(prod('8518.90', 100), [mat('8518.29', 71)]).originario).toBe(false);
  });

  it('tostador: salto de subpartida, incluso dentro del grupo', () => {
    const d = evaluar(prod('8516.72', 30), [mat('8516.80', 4), mat('8516.90', 5), mat('7326.90', 3)]);
    expect(d.originario).toBe(true);
  });

  it('8516.90 tiene fracciones de ocho dígitos y queda fuera', () => {
    expect(buscarRegla('8516.90')).toBeNull();
  });

  it('uso vehicular en cables: apéndice', () => {
    expect(evaluar(prod('8544.30', 10, { usoVehicular: true }), []).originario).toBeNull();
  });
});
