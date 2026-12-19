import { useId } from 'react';
import { nuevoId } from '../id';
import { MAX_MATERIALES } from '../motor/caso';
import { esValida, formato } from '../motor/fraccion';
import type { EstadoOrigen, Material, Pais, Papel, Producto, Regla } from '../motor/tipos';

interface Props {
  producto: Producto;
  materiales: Material[];
  regla: Regla | null;
  onProducto: (p: Producto) => void;
  onMateriales: (m: Material[]) => void;
}

const PAISES: { v: Pais; t: string }[] = [
  { v: 'MX', t: 'México' },
  { v: 'US', t: 'Estados Unidos' },
  { v: 'CA', t: 'Canadá' },
  { v: 'OTRO', t: 'Otro país' },
];
const ESTADOS: { v: EstadoOrigen; t: string }[] = [
  { v: 'originario', t: 'Originario' },
  { v: 'no_originario', t: 'No originario' },
  { v: 'desconocido', t: 'Origen desconocido' },
];
const PAPELES: { v: Papel; t: string }[] = [
  { v: 'componente', t: 'Componente que clasifica' },
  { v: 'otro', t: 'Otra parte de la prenda' },
  { v: 'hilo_coser', t: 'Hilo de coser' },
  { v: 'bolsillo', t: 'Tela de bolsa o bolsillo' },
];

/** Número de un campo de texto: vacío o inválido es undefined. */
const num = (s: string): number | undefined => {
  if (s.trim() === '') return undefined;
  const n = Number(s.replace(/,/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

function CampoNumero({ etiqueta, valor, onCambio, ayuda, paso = 'any', sufijo }: { etiqueta: string; valor: number | undefined; onCambio: (n: number | undefined) => void; ayuda?: string; paso?: string; sufijo?: string }) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo__con-sufijo">
        <input id={id} type="number" inputMode="decimal" min={0} step={paso} value={valor ?? ''} onChange={(e) => onCambio(num(e.target.value))} aria-describedby={ayuda ? `${id}-a` : undefined} />
        {sufijo && <span className="campo__sufijo">{sufijo}</span>}
      </div>
      {ayuda && <p className="campo__ayuda" id={`${id}-a`}>{ayuda}</p>}
    </div>
  );
}

function FilaMaterial({ m, i, prenda, moneda, onCambio, onQuitar }: { m: Material; i: number; prenda: boolean; moneda: string; onCambio: (m: Material) => void; onQuitar: () => void }) {
  const id = useId();
  const set = (p: Partial<Material>) => onCambio({ ...m, ...p });
  const regional = m.pais !== 'OTRO' && m.estado !== 'originario';
  const fraccionMal = m.fraccion !== '' && !esValida(m.fraccion);
  return (
    <li className={`material estado-${m.estado}`}>
      <div className="material__cabeza">
        <span className="material__num">{String(i + 1).padStart(2, '0')}</span>
        <textarea rows={1} className="material__nombre" aria-label={`Descripción del material ${i + 1}`} placeholder="Descripción del material" value={m.descripcion} maxLength={160} onChange={(e) => set({ descripcion: e.target.value.replace(/\n/g, ' ') })} />
        <button type="button" className="boton-icono" onClick={onQuitar} aria-label={`Quitar ${m.descripcion || `material ${i + 1}`}`} title="Quitar">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
        </button>
      </div>
      <div className="material__campos">
        <div className="campo">
          <label htmlFor={`${id}-f`}>Fracción</label>
          <input id={`${id}-f`} className="mono" value={m.fraccion} maxLength={16} placeholder="0000.00" aria-invalid={fraccionMal} onChange={(e) => set({ fraccion: e.target.value })} onBlur={() => esValida(m.fraccion) && set({ fraccion: formato(m.fraccion) })} />
        </div>
        <CampoNumero etiqueta="Valor" valor={m.valor} sufijo={moneda} onCambio={(v) => set({ valor: v ?? 0 })} />
        <div className="campo">
          <label htmlFor={`${id}-p`}>País</label>
          <select id={`${id}-p`} value={m.pais} onChange={(e) => set({ pais: e.target.value as Pais })}>
            {PAISES.map((p) => <option key={p.v} value={p.v}>{p.t}</option>)}
          </select>
        </div>
        <div className="campo">
          <label htmlFor={`${id}-e`}>Origen</label>
          <select id={`${id}-e`} value={m.estado} onChange={(e) => set({ estado: e.target.value as EstadoOrigen })}>
            {ESTADOS.map((p) => <option key={p.v} value={p.v}>{p.t}</option>)}
          </select>
        </div>
        {regional && (
          <CampoNumero etiqueta="Contenido regional" valor={m.valorRegional} sufijo={moneda} ayuda="Procesamiento o materiales de la región dentro de este material (4.5.5)." onCambio={(v) => set({ valorRegional: v })} />
        )}
        {prenda && (
          <>
            <div className="campo">
              <label htmlFor={`${id}-r`}>Papel en la prenda</label>
              <select id={`${id}-r`} value={m.papel ?? 'componente'} onChange={(e) => set({ papel: e.target.value as Papel })}>
                {PAPELES.map((p) => <option key={p.v} value={p.v}>{p.t}</option>)}
              </select>
            </div>
            <CampoNumero etiqueta="Peso" valor={m.peso} sufijo="kg" paso="0.001" onCambio={(v) => set({ peso: v })} />
          </>
        )}
      </div>
      {fraccionMal && <p className="campo__error">Escribe al menos los seis dígitos de la subpartida.</p>}
      <details className="material__mas">
        <summary>Más condiciones</summary>
        <div className="casillas">
          <label><input type="checkbox" checked={!!m.esParte} onChange={(e) => set({ esParte: e.target.checked || undefined })} /> Se clasifica como parte de la mercancía (4.2(d))</label>
          <label><input type="checkbox" checked={!!m.empaqueVenta} onChange={(e) => set({ empaqueVenta: e.target.checked || undefined })} /> Empaque o envase para venta al menudeo (4.15)</label>
          <label><input type="checkbox" checked={!!m.accesorio} onChange={(e) => set({ accesorio: e.target.checked || undefined })} /> Accesorio, repuesto o instructivo que va con la mercancía (4.14)</label>
          {prenda && <label><input type="checkbox" checked={!!m.elastomerico} onChange={(e) => set({ elastomerico: e.target.checked || undefined })} /> Hilado elastomérico (tope de 7 % en el de minimis)</label>}
        </div>
      </details>
    </li>
  );
}

export function Expediente({ producto, materiales, regla, onProducto, onMateriales }: Props) {
  const id = useId();
  const set = (p: Partial<Producto>) => onProducto({ ...producto, ...p });
  const prenda = regla?.capitulo === 61 || producto.fraccion.replace(/\D/g, '').startsWith('61');
  const fraccionMal = producto.fraccion !== '' && !esValida(producto.fraccion);

  const agregar = () =>
    onMateriales([...materiales, { id: nuevoId(), descripcion: '', fraccion: '', valor: 0, pais: 'OTRO', estado: 'no_originario', ...(prenda ? { papel: 'componente' as const } : {}) }]);

  return (
    <section className="expediente" aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`} className="seccion-titulo">Expediente</h2>

      <fieldset className="tarjeta">
        <legend>La mercancía</legend>
        <div className="rejilla">
          <div className="campo ancho">
            <label htmlFor={`${id}-n`}>Nombre</label>
            <input id={`${id}-n`} value={producto.nombre} maxLength={160} placeholder="Silla de oficina, cable, playera…" onChange={(e) => set({ nombre: e.target.value })} />
          </div>
          <div className="campo">
            <label htmlFor={`${id}-f`}>Fracción arancelaria</label>
            <input id={`${id}-f`} className="mono" value={producto.fraccion} maxLength={16} placeholder="9401.30" aria-invalid={fraccionMal} aria-describedby={`${id}-fr`} onChange={(e) => set({ fraccion: e.target.value })} onBlur={() => esValida(producto.fraccion) && set({ fraccion: formato(producto.fraccion) })} />
            <p className={`campo__ayuda regla-chip${regla ? ' hay' : ''}`} id={`${id}-fr`}>
              {fraccionMal ? 'Faltan dígitos: escribe la subpartida.' : regla ? `Regla ${regla.etiqueta} del anexo 4-B` : esValida(producto.fraccion) ? 'Sin regla en Origen' : 'Nomenclatura 2017'}
            </p>
          </div>
          <div className="campo">
            <label htmlFor={`${id}-m`}>Moneda</label>
            <select id={`${id}-m`} value={producto.moneda} onChange={(e) => set({ moneda: e.target.value as Producto['moneda'] })}>
              <option value="USD">USD</option>
              <option value="MXN">MXN</option>
              <option value="CAD">CAD</option>
            </select>
          </div>
          <CampoNumero etiqueta="Valor de transacción" valor={producto.valorTransaccion || undefined} sufijo={producto.moneda} ayuda="Sin el envío internacional (4.5.2)." onCambio={(v) => set({ valorTransaccion: v ?? 0 })} />
          <CampoNumero etiqueta="Costo neto (opcional)" valor={producto.costoNeto} sufijo={producto.moneda} ayuda="Para el método de costo neto (4.5.3)." onCambio={(v) => set({ costoNeto: v })} />
          <CampoNumero etiqueta="Costo total (opcional)" valor={producto.costoTotal} sufijo={producto.moneda} ayuda="Otra base para el de minimis (4.12)." onCambio={(v) => set({ costoTotal: v })} />
          {prenda && (
            <>
              <div className="campo">
                <label htmlFor={`${id}-c`}>¿Se corta y cose en la región?</label>
                <select id={`${id}-c`} value={producto.cortadaYCosida === undefined ? '' : producto.cortadaYCosida ? 'si' : 'no'} onChange={(e) => set({ cortadaYCosida: e.target.value === '' ? undefined : e.target.value === 'si' })}>
                  <option value="">Sin indicar</option>
                  <option value="si">Sí, en México, EUA o Canadá</option>
                  <option value="no">No</option>
                </select>
              </div>
              <CampoNumero etiqueta="Peso del componente" valor={producto.pesoComponente} sufijo="kg" paso="0.001" ayuda="Para el de minimis por peso (6.1.3)." onCambio={(v) => set({ pesoComponente: v })} />
            </>
          )}
        </div>
        {regla?.notaVehicular && (
          <label className="casilla-sola">
            <input type="checkbox" checked={!!producto.usoVehicular} onChange={(e) => set({ usoVehicular: e.target.checked || undefined })} />
            Es para usarse en un vehículo del capítulo 87
          </label>
        )}
      </fieldset>

      <fieldset className="tarjeta">
        <legend>Lista de materiales</legend>
        <p className="nota">
          Un material de México, Estados Unidos o Canadá solo es <em>originario</em> si él mismo calificó y tienes cómo demostrarlo; si no lo sabes, márcalo como de origen desconocido.
          No agregues cajas ni tarimas de embarque (4.16).
        </p>
        {materiales.length === 0 ? (
          <p className="vacio">Todavía no hay materiales.</p>
        ) : (
          <ol className="materiales">
            {materiales.map((m, i) => (
              <FilaMaterial
                key={m.id}
                m={m}
                i={i}
                prenda={prenda}
                moneda={producto.moneda}
                onCambio={(nuevo) => onMateriales(materiales.map((x) => (x.id === m.id ? nuevo : x)))}
                onQuitar={() => onMateriales(materiales.filter((x) => x.id !== m.id))}
              />
            ))}
          </ol>
        )}
        <button type="button" className="boton agregar" onClick={agregar} disabled={materiales.length >= MAX_MATERIALES}>
          + Agregar material
        </button>
      </fieldset>
    </section>
  );
}
