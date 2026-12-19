import { useMemo, useRef, useState } from 'react';
import { Aviso, abrirDescargo } from './componentes/Aviso';
import { Cobertura } from './componentes/Cobertura';
import { DictamenVista } from './componentes/Dictamen';
import { Expediente } from './componentes/Expediente';
import { EJEMPLOS, type Ejemplo } from './datos/ejemplos';
import { escribirCaso, leerCaso } from './motor/caso';
import { nuevoId } from './id';
import { evaluar } from './motor/evaluar';
import type { Material, Producto } from './motor/tipos';


const desdeEjemplo = (e: Ejemplo) => ({
  producto: { ...e.producto },
  materiales: e.materiales.map((m) => ({ ...m, id: nuevoId() })),
});

const VACIO: Producto = { nombre: '', fraccion: '', moneda: 'USD', valorTransaccion: 0 };

export function App() {
  const [ejemplo, setEjemplo] = useState<string | null>(EJEMPLOS[0].id);
  const [{ producto, materiales }, setCaso] = useState(() => desdeEjemplo(EJEMPLOS[0]));
  const [mensaje, setMensaje] = useState<string | null>(null);
  const archivo = useRef<HTMLInputElement>(null);

  const dictamen = useMemo(() => evaluar(producto, materiales), [producto, materiales]);

  const cambiarProducto = (p: Producto) => {
    setCaso((c) => ({ ...c, producto: p }));
    setEjemplo(null);
  };
  const cambiarMateriales = (ms: Material[]) => {
    setCaso((c) => ({ ...c, materiales: ms }));
    setEjemplo(null);
  };

  const cargarEjemplo = (e: Ejemplo) => {
    setCaso(desdeEjemplo(e));
    setEjemplo(e.id);
    setMensaje(null);
  };

  const nuevo = () => {
    setCaso({ producto: { ...VACIO }, materiales: [] });
    setEjemplo(null);
    setMensaje(null);
  };

  const guardar = () => {
    const blob = new Blob([escribirCaso(producto, materiales)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const nombre = (producto.nombre || 'analisis').toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
    a.href = url;
    a.download = `origen-${nombre || 'analisis'}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const abrir = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 512 * 1024) {
      setMensaje('El archivo pesa demasiado para ser un análisis de Origen.');
      return;
    }
    try {
      const caso = leerCaso(await f.text());
      setCaso({ producto: caso.producto, materiales: caso.materiales.map((m) => ({ ...m, id: nuevoId() })) });
      setEjemplo(null);
      setMensaje(`Se abrió «${f.name}».`);
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : 'No se pudo abrir el archivo.');
    }
  };

  return (
    <>
      <header className="cabecera">
        <div className="marca">
          <svg viewBox="0 0 64 64" aria-hidden="true" className="marca__sello">
            <circle cx="32" cy="32" r="29" />
            <circle cx="32" cy="32" r="22" className="marca__anillo" />
            <path d="M22 33l7 7 14-15" className="marca__palomita" />
          </svg>
          <div>
            <h1>Origen</h1>
            <p>Reglas de origen del T-MEC, paso por paso y con su fundamento.</p>
          </div>
        </div>
        <nav className="acciones" aria-label="Análisis">
          <button type="button" className="boton" onClick={nuevo}>Nuevo</button>
          <button type="button" className="boton" onClick={() => archivo.current?.click()}>Abrir…</button>
          <button type="button" className="boton" onClick={guardar}>Guardar</button>
          <button type="button" className="boton primario" onClick={() => window.print()}>Imprimir o PDF</button>
          <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={(e) => { void abrir(e.target.files?.[0]); e.target.value = ''; }} />
        </nav>
      </header>

      <section className="ejemplos" aria-label="Ejemplos">
        <span className="ejemplos__titulo">Ejemplos ficticios</span>
        <div className="ejemplos__lista">
          {EJEMPLOS.map((e) => (
            <button key={e.id} type="button" className={`ficha${ejemplo === e.id ? ' activa' : ''}`} aria-pressed={ejemplo === e.id} onClick={() => cargarEjemplo(e)}>
              {e.titulo}
              <span className="ficha__fraccion">{e.producto.fraccion}</span>
            </button>
          ))}
        </div>
        {mensaje && <p className="mensaje" role="status">{mensaje}</p>}
      </section>

      <main className="mesa">
        <Expediente producto={producto} materiales={materiales} regla={dictamen.regla} onProducto={cambiarProducto} onMateriales={cambiarMateriales} />
        <DictamenVista producto={producto} materiales={materiales} dictamen={dictamen} />
      </main>

      <Cobertura />

      <footer className="pie">
        <details className="privacidad">
          <summary>Aviso de privacidad</summary>
          <p>
            Origen no tiene servidor, cuentas ni analítica. Lo que escribes se queda en la memoria de esta pestaña y se pierde al cerrarla.
            Los archivos que guardas o abres nunca salen de tu computadora. Lo único que se guarda en este navegador (localStorage) es la fecha en
            que aceptaste el descargo de responsabilidad. No se recaban datos personales, así que no hay derechos ARCO que ejercer ante nadie.
          </p>
        </details>
        <p>
          Herramienta informativa: no sustituye una certificación de origen. Lee el{' '}
          <button type="button" className="enlace-descargo" onClick={abrirDescargo}>descargo de responsabilidad</button>.
        </p>
        <p>
          Fuentes: <a href="https://www.gob.mx/cms/uploads/attachment/file/465788/04ESPReglasdeOrigen.pdf" rel="noreferrer">capítulo 4 y anexo 4-B en español (Secretaría de Economía)</a> ·{' '}
          <a href="https://international.gc.ca/trade-commerce/trade-agreements-accords-commerciaux/agr-acc/cusma-aceum/text-texte/04.aspx?lang=eng" rel="noreferrer">capítulo 4 en inglés (Global Affairs Canada)</a> ·{' '}
          <a href="https://github.com/ChristianIvanDev/origen" rel="noreferrer">código</a> · MIT · Christian Ivan Espinoza Gaytan
        </p>
      </footer>

      <Aviso
        clave="origen:descargo:v1"
        nombre="Origen"
        fuenteOficial="el texto oficial del T-MEC y su Reglamentación Uniforme, tu agente aduanal o un certificador de origen"
        especificos={[
          <><strong>No sustituye una certificación de origen</strong> ni la resolución de una autoridad aduanera: solo te ayuda a ordenar el análisis.</>,
          <><strong>Solo cubre algunos capítulos</strong> y las reglas tal como se publicaron en el anexo 4-B (Sistema Armonizado 2017). Una fracción mal clasificada cambia todo el resultado.</>,
        ]}
      />
    </>
  );
}
