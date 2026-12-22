<img src="public/favicon.svg" width="72" height="72" alt="">

# Origen

**Calculadora de reglas de origen del T-MEC.** Describes la mercancía con su fracción arancelaria y su lista de materiales (fracción, valor, país y si es originario), y Origen te dice si califica como originaria. Revisa el cambio de clasificación arancelaria de la regla específica, el valor de contenido regional por valor de transacción y por costo neto, el de minimis y la acumulación, y explica cada paso con el artículo o el anexo que lo fundamenta. El análisis se imprime o se guarda como PDF desde el navegador. Nada se sube a ningún lado.

🔗 **Pruébalo:** https://christianivandev.github.io/origen/

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/principal-oscuro.png">
  <img alt="Origen con el ejemplo de la silla de oficina: a la izquierda la mercancía (fracción 9401.30, valor de transacción 145 USD, costo neto 128 USD) y su lista de materiales; a la derecha el dictamen «Originaria» por la vía de partes de la 9401.90 con valor de contenido regional, 63.8 % por valor de transacción y 59.0 % por costo neto" src="docs/principal-claro.png">
</picture>

## Qué hace

- **Encuentra la regla específica** del anexo 4-B para la fracción de la mercancía y muestra su texto oficial.
- **Prueba cada vía de la regla.** Muchas reglas tienen dos caminos, por ejemplo un salto de capítulo, o venir de partes de la misma partida con un valor de contenido regional mínimo. Origen revisa los dos y dice con cuál califica.
- **Cambio de clasificación arancelaria:** revisa cada material no originario contra el salto que pide la regla (de capítulo, partida o subpartida, desde fuera del grupo, con sus excepciones) y explica por qué pasa o no pasa.
- **Valor de contenido regional por los dos métodos:** valor de transacción, `(VT − VMNO) ÷ VT`, y costo neto, `(CN − VMNO) ÷ CN`, con los mínimos de la regla (60 / 50 % en la mayoría, 30 / 25 % en la 8518.90). Basta con que cumpla uno.
- **De minimis:** materiales que no dan el salto pero no pasan del 10 % del valor de transacción o del costo total (artículo 4.12). En las prendas se calcula por peso: 10 % del componente, y no más de 7 % de elastomérico (artículo 6.1.3). Si los materiales no originarios no pasan del 10 %, tampoco se exige el valor de contenido regional (4.12.3).
- **Acumulación:** un material originario de otro país del T-MEC cuenta como originario (4.11.2). Si un material no es originario pero lleva procesamiento o materiales de la región, esa parte se descuenta del VMNO (4.5.5 y 4.11.3). El de origen desconocido cuenta como no originario.
- **Casos especiales:** partes que no pueden dar el salto porque están en la misma subpartida que la mercancía (4.2(d)), empaques para venta al menudeo (4.15), accesorios y repuestos (4.14), mercancías hechas solo con materiales originarios (4.2(c)). En las prendas del capítulo 61 también revisa el corte y la costura en la región y las notas del capítulo: el componente que determina la clasificación, el hilo de coser, la tela de bolsas y bolsillos y los tejidos de la 5806.20 y la 60.02.
- **Seis ejemplos ficticios** para ver cada caso: una silla de oficina (califica por la vía con valor de contenido regional), una mesa de comedor (por de minimis), una playera (originaria), una sudadera con tela de Asia (no originaria), un cable de alimentación (solo califica por costo neto) y un tostador.
- **Imprimir o guardar en PDF** el dictamen como hoja de análisis, con los datos, las vías y la tabla de materiales ([ejemplo en PDF](docs/hoja-silla.pdf)). El análisis también se guarda y se abre como archivo `.json` en tu computadora.
- Modo claro y oscuro, y se puede usar desde el celular.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/vias-oscuro.png">
  <img alt="Las vías de la regla del cable de alimentación: la vía 1 (salto de subpartida fuera del grupo, sin alambre de cobre) no cumple; la vía 2 cumple porque, aunque el valor de transacción da 56.5 % y el mínimo es 60 %, el costo neto da 51.8 % y el mínimo es 50 %. Abajo, la tabla de materiales con el resultado del salto de cada uno" src="docs/vias-claro.png" width="560">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/sudadera-oscuro.png">
  <img alt="El dictamen de la sudadera con capucha: «No originaria», porque la tela de felpa de la 6001.21 es no originaria y la regla excluye la partida 60.01 a 60.06, y el de minimis por peso tampoco alcanza" src="docs/sudadera-claro.png" width="560">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/expediente-oscuro.png">
  <img alt="El expediente de la playera de algodón: la mercancía 6109.10 cortada y cosida en la región, con el peso del componente, y sus materiales: tela de punto y tejido de cuello de México, hilo de coser de Estados Unidos, una etiqueta y la bolsa de venta, cada uno con su papel en la prenda" src="docs/expediente-claro.png" width="560">
</picture>

## Qué cubre

Las reglas están **transcritas a mano del texto oficial** del anexo 4-B, en la versión en español que publica la Secretaría de Economía, y cotejadas con el texto en inglés de Global Affairs Canada. Solo están las reglas que se pueden aplicar con certeza a partir de la fracción de seis dígitos:

| Capítulo | Qué cubre |
| --- | --- |
| 61 · Prendas de vestir de punto | Todo el capítulo, salvo seis subpartidas |
| 85 · Máquinas y aparatos eléctricos | 16 grupos: 8509.40, 8509.90, 8510, 8513, 8514, 8515, 8516.10 a 8516.80, 8518.40 a 8518.90 y 8544 |
| 94 · Muebles y aparatos de alumbrado | Todo el capítulo, salvo la partida 94.04 |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/cobertura-oscuro.png">
  <img alt="La sección «Qué cubre Origen»: los capítulos 61, 85 y 94 con sus reglas, lo que queda fuera y cómo se dictamina" src="docs/cobertura-claro.png">
</picture>

## Qué no hace

- **El sector automotriz queda fuera.** El apéndice del anexo 4-B (valor de contenido regional del vehículo, valor de contenido laboral, acero y aluminio, partes esenciales) es demasiado complejo para hacerlo bien aquí. Si una silla o un cable es para un vehículo del capítulo 87, Origen lo dice y no dictamina.
- **6103.23, 6104.23 y 6110.30** tienen una regla distinta para el comercio entre México y Estados Unidos, y **6107.21, 6108.21 y 6108.31** tienen una vía que depende del título del hilado. Quedan fuera.
- **La partida 94.04** (colchones, sacos de dormir, cojines) queda fuera porque varias son mercancías textiles con disposiciones propias del capítulo 6.
- **Reglas que dependen de fracciones de ocho dígitos** propias de cada país (como la 8516.90.cc) o de «otra mercancía dentro de la misma subpartida».
- **Los niveles de preferencia arancelaria** del anexo 6-A para prendas no originarias.
- **La nomenclatura es la de 2017**, que es la del texto publicado del anexo 4-B. Algunas subpartidas cambiaron en 2022 (por ejemplo, la 9401.90 se dividió en 9401.91 y 9401.99): escribe la equivalente de 2017. No encontré un traslado oficial trilateral del anexo a la versión 2022.
- No revisa el tránsito y transbordo (4.18) ni hace la certificación de origen del capítulo 5.

## Fuentes

- Capítulo 4 (Reglas de Origen) con los anexos 4-A y 4-B, en español, Secretaría de Economía: https://www.gob.mx/cms/uploads/attachment/file/465788/04ESPReglasdeOrigen.pdf
- Capítulo 4 con el anexo 4-B, en inglés, Global Affairs Canada: https://international.gc.ca/trade-commerce/trade-agreements-accords-commerciaux/agr-acc/cusma-aceum/text-texte/04.aspx?lang=eng
- Capítulo 6 (Mercancías Textiles y Prendas de Vestir), Global Affairs Canada: https://international.gc.ca/trade-commerce/trade-agreements-accords-commerciaux/agr-acc/cusma-aceum/text-texte/06.aspx?lang=eng
- Capítulo 4 en inglés, USTR: https://ustr.gov/sites/default/files/files/agreements/FTA/USMCA/Text/04%20Rules%20of%20Origin.pdf

Cada paso del dictamen cita el artículo o el renglón del anexo que aplica. Las reglas están en [`src/datos/reglas.ts`](src/datos/reglas.ts), con su texto.

## Descargo de responsabilidad

Al abrir Origen por primera vez tienes que aceptar un descargo: es una herramienta informativa, no asesoría aduanera; no sustituye una certificación de origen ni la resolución de una autoridad, solo cubre algunos capítulos, y el resultado puede no ser correcto. Confírmalo siempre con el texto oficial del T-MEC y su Reglamentación Uniforme, con tu agente aduanal o con un certificador de origen. La aceptación se guarda en tu navegador (`localStorage`) con la fecha, y puedes volver a leer el descargo desde el pie de la página.

## Privacidad

Origen no tiene servidor, cuentas, cookies ni analítica. Lo que escribes vive en la memoria de la pestaña y se pierde al cerrarla. Los archivos que guardas o abres no salen de tu computadora, y al abrir uno se valida cada campo. Lo único que se guarda en tu navegador (`localStorage`) es la fecha en que aceptaste el descargo.

## Desarrollo

```sh
npm install
npm run dev        # servidor local
npm test           # pruebas de cada regla, de los artículos y de los ejemplos
npm run typecheck
npm run build
npm run capturas   # capturas del README y la hoja en PDF, con el servidor local encendido
```

Hecho con React, TypeScript y Vite. Las pruebas revisan cada regla del anexo, los artículos 4.2, 4.5, 4.11, 4.12, 4.14, 4.15 y 6.1.3, el resultado de los seis ejemplos y la lectura de archivos.

## Licencia

[MIT](LICENSE)
