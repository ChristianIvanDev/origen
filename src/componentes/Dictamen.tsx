import { useState } from 'react';
import { calcularVcr, dinero, porciento } from '../motor/evaluar';
import { formato } from '../motor/fraccion';
import type { CalculoVcr, Dictamen, Material, Paso, Producto, ResultadoVia, Veredicto } from '../motor/tipos';
import { Deslizable } from './Deslizable';

const ETIQUETA: Record<Veredicto, string> = {
  cumple: 'Cumple',
  no_cumple: 'No cumple',
  no_aplica: 'No aplica',
  falta_dato: 'Falta un dato',
  info: 'Dato',
};

const ORIGEN: Record<Material['estado'], string> = { originario: 'Originario', no_originario: 'No originario', desconocido: 'Desconocido' };
const PAIS: Record<Material['pais'], string> = { MX: 'MX', US: 'EUA', CA: 'CAN', OTRO: 'Otro' };

function Pasos({ pasos, inicio = 1 }: { pasos: Paso[]; inicio?: number }) {
  return (
    <ol className="pasos" start={inicio}>
      {pasos.map((p, i) => (
        <li key={i} className={`paso v-${p.veredicto}`}>
          <div className="paso__cabeza">
            <h4>{p.titulo}</h4>
            <span className={`chip v-${p.veredicto}`}>{ETIQUETA[p.veredicto]}</span>
          </div>
          {p.detalle.map((d, j) =>
            d.startsWith('«') ? (
              <blockquote key={j} className="cita">{d.slice(1, -1)}</blockquote>
            ) : (
              <p key={j}>{d}</p>
            ),
          )}
          <p className="fundamento">{p.fundamento}</p>
        </li>
      ))}
    </ol>
  );
}

function Medidor({ c, moneda, exigido }: { c: CalculoVcr; moneda: Producto['moneda']; exigido: boolean }) {
  const ancho = Math.max(0, Math.min(100, c.porcentaje));
  return (
    <div className={`medidor${exigido ? (c.cumple ? ' bien' : ' mal') : ''}`}>
      <div className="medidor__cabeza">
        <span>{c.metodo === 'vt' ? 'Valor de transacción' : 'Costo neto'}</span>
        <strong className="mono">{porciento(c.porcentaje)}</strong>
      </div>
      <div className="medidor__barra" role="img" aria-label={`${porciento(c.porcentaje)}${exigido ? `; mínimo ${c.minimo} %` : ''}`}>
        <span className="medidor__relleno" style={{ width: `${ancho}%` }} />
        {exigido && <span className="medidor__minimo" style={{ left: `${c.minimo}%` }} />}
      </div>
      <p className="medidor__formula mono">
        ({dinero(c.base, moneda)} − {dinero(c.vmno, moneda)}) ÷ {dinero(c.base, moneda)}
        {exigido && <> · mínimo {c.minimo} %</>}
      </p>
    </div>
  );
}

function Via({ via, elegida, producto, abierta, onAlternar }: { via: ResultadoVia; elegida: boolean; producto: Producto; abierta: boolean; onAlternar: () => void }) {
  const titulo = via.indice < 0 ? 'Artículo 4.2(d)' : `Vía ${via.indice + 1}`;
  return (
    <section className={`via${via.cumple ? ' cumple' : ''}${elegida ? ' elegida' : ''}${abierta ? '' : ' plegada'}`}>
      <button type="button" className="via__cabeza" aria-expanded={abierta} onClick={onAlternar}>
        <span className="via__num">{titulo}</span>
        <span className="via__nombre">{via.alternativa.nombre}</span>
        <span className={`chip v-${via.cumple ? 'cumple' : 'no_cumple'}`}>{via.cumple ? 'Cumple' : 'No cumple'}</span>
      </button>
      <div className="via__cuerpo">
        <Pasos pasos={via.pasos} />
        <Deslizable nombre="Materiales en esta vía">
        <table className="tabla">
          <caption>Materiales en esta vía</caption>
          <thead>
            <tr>
              <th scope="col">Material</th>
              <th scope="col">Fracción</th>
              <th scope="col" className="num">Valor</th>
              <th scope="col">Origen</th>
              <th scope="col">Salto</th>
            </tr>
          </thead>
          <tbody>
            {via.materiales.map((m) => (
              <tr key={m.id}>
                <th scope="row">{m.descripcion || '—'}</th>
                <td className="mono">{formato(m.fraccion)}</td>
                <td className="num mono">{dinero(m.valor, producto.moneda)}</td>
                <td>{ORIGEN[m.estado]}</td>
                <td title={m.motivo}>
                  <span className={`punto s-${m.salto}`} aria-hidden="true" />
                  {m.salto === 'cumple' ? 'Cumple' : m.salto === 'no_cumple' ? 'No cumple' : 'No se revisa'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </Deslizable>
      </div>
    </section>
  );
}

// La dirección solo se imprime en el sitio público: si Origen se sirve desde otro lugar, llevaría al lector a otra copia.
const DIRECCION = import.meta.env.BASE_URL === '/origen/' ? ': christianivandev.github.io/origen' : '';

export function DictamenVista({ producto, materiales, dictamen }: { producto: Producto; materiales: Material[]; dictamen: Dictamen }) {
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const { originario } = dictamen;
  const sello = originario === true ? 'Originaria' : originario === false ? 'No originaria' : 'Sin dictamen';
  const clase = originario === true ? 'si' : originario === false ? 'no' : 'nada';
  const via = dictamen.viaElegida !== null ? dictamen.vias[dictamen.viaElegida] : null;
  const exigido = !!via?.alternativa.vcr;
  const vcr = via?.vcr.length ? via.vcr : producto.valorTransaccion > 0 ? calcularVcr(producto, materiales) : [];
  const hoy = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  const clave = (v: ResultadoVia) => `${dictamen.regla?.etiqueta}:${v.indice}`;

  return (
    <aside className="dictamen" aria-labelledby="dictamen-titulo" aria-live="polite">
      <div className="solo-impresion encabezado-hoja">
        <p className="hoja__marca">Origen · análisis de reglas de origen del T-MEC</p>
        <p>{hoy}</p>
      </div>
      <h2 id="dictamen-titulo" className="seccion-titulo">Dictamen</h2>

      <div className={`sello-dictamen ${clase}`}>
        <div className="sello-dictamen__marca" aria-hidden="true">
          {originario === true ? (
            <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          ) : originario === false ? (
            <svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" /></svg>
          ) : (
            <svg viewBox="0 0 24 24"><path d="M6 12h12" /></svg>
          )}
        </div>
        <div>
          <p className="sello-dictamen__producto">
            {producto.nombre || 'Mercancía sin nombre'}
            {producto.fraccion && <span className="mono"> · {producto.fraccion}</span>}
          </p>
          <p className="sello-dictamen__veredicto">{sello}</p>
          <p className="sello-dictamen__resumen">{dictamen.resumen}</p>
          {dictamen.fundamento && <p className="fundamento">{dictamen.fundamento}</p>}
        </div>
      </div>

      {vcr.length > 0 && (
        <section className="bloque">
          <h3>Valor de contenido regional</h3>
          <p className="nota">
            {exigido
              ? 'La vía con la que se dictamina lo exige: basta con que cumpla uno de los dos métodos.'
              : originario === false ? 'Informativo: la vía revisada no lo exige.' : 'Informativo: la vía con la que se dictamina no lo exige.'}
          </p>
          <div className="medidores">
            {vcr.map((c) => <Medidor key={c.metodo} c={c} moneda={producto.moneda} exigido={exigido} />)}
          </div>
          {!producto.costoNeto && <p className="nota">Escribe el costo neto para ver también ese método.</p>}
        </section>
      )}

      <section className="bloque">
        <h3>Análisis paso a paso</h3>
        <Pasos pasos={dictamen.pasos} />
      </section>

      {dictamen.vias.length > 0 && (
        <section className="bloque">
          <h3>{dictamen.vias.length > 1 ? 'Vías de la regla' : 'La regla'}</h3>
          {dictamen.vias.map((v, i) => {
            const k = clave(v);
            const abierta = abiertas[k] ?? i === dictamen.viaElegida;
            return <Via key={k} via={v} elegida={i === dictamen.viaElegida} producto={producto} abierta={abierta} onAlternar={() => setAbiertas((a) => ({ ...a, [k]: !abierta }))} />;
          })}
        </section>
      )}

      <section className="bloque solo-impresion">
        <h3>Datos del análisis</h3>
        <dl className="datos">
          <dt>Valor de transacción</dt><dd>{dinero(producto.valorTransaccion, producto.moneda)}</dd>
          {producto.costoNeto ? <><dt>Costo neto</dt><dd>{dinero(producto.costoNeto, producto.moneda)}</dd></> : null}
          {producto.costoTotal ? <><dt>Costo total</dt><dd>{dinero(producto.costoTotal, producto.moneda)}</dd></> : null}
        </dl>
        <Deslizable nombre="Materiales del producto">
        <table className="tabla">
          <thead>
            <tr><th scope="col">Material</th><th scope="col">Fracción</th><th scope="col" className="num">Valor</th><th scope="col">País</th><th scope="col">Origen</th></tr>
          </thead>
          <tbody>
            {materiales.map((m) => (
              <tr key={m.id}>
                <th scope="row">{m.descripcion || '—'}</th>
                <td className="mono">{m.fraccion}</td>
                <td className="num mono">{dinero(m.valor, producto.moneda)}</td>
                <td>{PAIS[m.pais]}</td>
                <td>{ORIGEN[m.estado]}{m.valorRegional ? ` (regional ${dinero(m.valorRegional, producto.moneda)})` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </Deslizable>
        <p className="nota">
          Herramienta informativa. No sustituye una certificación de origen ni la opinión de un agente aduanal. Reglas del anexo 4-B del T-MEC
          (Sistema Armonizado 2017). Hecho con Origen{DIRECCION}
        </p>
      </section>
    </aside>
  );
}
