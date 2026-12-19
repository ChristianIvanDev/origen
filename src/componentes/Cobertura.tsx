import { COBERTURA, REGLAS } from '../datos/reglas';

export function Cobertura() {
  return (
    <section className="cobertura" aria-labelledby="cobertura-titulo">
      <h2 id="cobertura-titulo" className="seccion-titulo">Qué cubre Origen</h2>
      <div className="cobertura__rejilla">
        {COBERTURA.capitulos.map((c) => (
          <article key={c.capitulo} className="capitulo">
            <p className="capitulo__num">Capítulo {c.capitulo}</p>
            <h3>{c.titulo}</h3>
            <p>{c.cubre}</p>
            <p className="capitulo__reglas mono">
              {REGLAS.filter((r) => r.capitulo === c.capitulo).map((r) => r.etiqueta).join(' · ')}
            </p>
          </article>
        ))}
      </div>
      <div className="cobertura__notas">
        <div>
          <h3>Lo que queda fuera</h3>
          <ul>{COBERTURA.fuera.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>
        <div>
          <h3>Cómo se dictamina</h3>
          <ul>
            <li>Si todos los materiales son originarios, la mercancía lo es (artículo 4.2(c)).</li>
            <li>Si no, se prueba cada vía de la regla específica del anexo 4-B: cambio de clasificación de los materiales no originarios, de minimis cuando no alcanza, proceso en las prendas y valor de contenido regional cuando la vía lo pide.</li>
            <li>El valor de contenido regional se calcula por valor de transacción y por costo neto; basta uno (artículo 4.5).</li>
            <li>Las reglas están en la nomenclatura del Sistema Armonizado de 2017, que es la del texto publicado del anexo 4-B. Algunas subpartidas cambiaron en 2022 (por ejemplo, 9401.90 se dividió en 9401.91 y 9401.99): escribe la equivalente de 2017.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
