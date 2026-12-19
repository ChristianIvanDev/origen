import { describe, expect, it } from 'vitest';
import { EJEMPLOS } from '../datos/ejemplos';
import { escribirCaso, leerCaso, MAX_MATERIALES } from './caso';
import { evaluar } from './evaluar';
import type { Material } from './tipos';

const conId = (ms: Omit<Material, 'id'>[]): Material[] => ms.map((m, i) => ({ ...m, id: `m${i}` }));

describe('ejemplos', () => {
  const esperado: Record<string, { originario: boolean; via?: number; fundamento: RegExp }> = {
    silla: { originario: true, via: 1, fundamento: /9401\.10-9401\.80, vía 2/ },
    mesa: { originario: true, via: 0, fundamento: /9403\.10-9403\.89, vía 1/ },
    playera: { originario: true, via: 0, fundamento: /61\.09/ },
    sudadera: { originario: false, fundamento: /6110\.11-6110\.20/ },
    cable: { originario: true, via: 1, fundamento: /8544\.11-8544\.60, vía 2/ },
    tostador: { originario: true, via: 0, fundamento: /8516\.10-8516\.80/ },
  };
  for (const e of EJEMPLOS) {
    it(`${e.titulo} da el resultado que explica el README`, () => {
      const d = evaluar(e.producto, conId(e.materiales));
      const x = esperado[e.id];
      expect(d.originario).toBe(x.originario);
      expect(d.fundamento).toMatch(x.fundamento);
      if (x.via !== undefined) expect(d.vias[d.viaElegida!].indice).toBe(x.via);
    });
  }

  it('la mesa califica por de minimis', () => {
    const e = EJEMPLOS.find((x) => x.id === 'mesa')!;
    const d = evaluar(e.producto, conId(e.materiales));
    expect(d.vias[0].pasos.find((p) => p.titulo === 'De minimis')?.veredicto).toBe('cumple');
  });

  it('el cable califica por costo neto, no por valor de transacción', () => {
    const e = EJEMPLOS.find((x) => x.id === 'cable')!;
    const vcr = evaluar(e.producto, conId(e.materiales)).vias[1].vcr;
    expect(vcr.map((c) => c.cumple)).toEqual([false, true]);
  });
});

describe('archivo de análisis', () => {
  const e = EJEMPLOS[0];
  it('ida y vuelta', () => {
    const caso = leerCaso(escribirCaso(e.producto, conId(e.materiales)));
    expect(caso.producto).toEqual({ ...e.producto });
    expect(caso.materiales.map(({ id: _, ...m }) => m)).toEqual(e.materiales);
  });

  it('rechaza lo que no es un análisis', () => {
    expect(() => leerCaso('no es json')).toThrow(/JSON/);
    expect(() => leerCaso('{"version":2}')).toThrow(/no es un análisis/);
    expect(() => leerCaso('[]')).toThrow();
  });

  it('valida cada campo', () => {
    const base = JSON.parse(escribirCaso(e.producto, conId(e.materiales)));
    const malo = (cambio: (x: any) => void) => {
      const c = structuredClone(base);
      cambio(c);
      return () => leerCaso(JSON.stringify(c));
    };
    expect(malo((c) => (c.producto.valorTransaccion = -1))).toThrow();
    expect(malo((c) => (c.producto.valorTransaccion = 'mucho'))).toThrow();
    expect(malo((c) => (c.producto.moneda = 'EUR'))).toThrow(/moneda/);
    expect(malo((c) => (c.materiales[0].pais = 'CN'))).toThrow(/país/);
    expect(malo((c) => (c.materiales[0].fraccion = '<img src=x>'))).toThrow(/fracción/);
    expect(malo((c) => (c.materiales = Array(MAX_MATERIALES + 1).fill(c.materiales[0])))).toThrow(/hasta/);
  });

  it('recorta textos largos y descarta campos desconocidos', () => {
    const base = JSON.parse(escribirCaso(e.producto, conId(e.materiales)));
    base.producto.nombre = 'x'.repeat(1000);
    base.materiales[0].extra = 'no';
    const caso = leerCaso(JSON.stringify(base));
    expect(caso.producto.nombre).toHaveLength(160);
    expect('extra' in caso.materiales[0]).toBe(false);
  });
});
