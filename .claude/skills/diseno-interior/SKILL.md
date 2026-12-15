---
name: diseno-interior
description: Diseño interior de una estancia (dormitorio, despacho, salón, local pequeño) desde sus medidas hasta un paquete completo. Genera el plano amueblado en DXF para AutoCAD (milímetros, capas A-MURO, A-MOBIL, A-RECINTO, E-ELEC), su vista en SVG o PNG, dos vistas 3D orientativas y un presupuesto en Excel con fórmulas, mediciones, precio de cada elemento, tienda, enlace y fecha de consulta. Todo sale de un único archivo JSON, de modo que al cambiar una medida, un mueble o un precio se regenera todo. Incluye comprobación de holguras, barrido de puertas y validación de que cada precio tiene fuente. Úsalo cuando el usuario dé las medidas de una habitación y pida distribución, plano, diseño interior, vista 3D, mediciones o presupuesto de reforma y mobiliario.
---

# Diseño interior de estancias

Un **JSON** describe la estancia: medidas, huecos, muebles, electricidad y partidas del presupuesto. El script `scripts/estancia.py` genera a partir de él el plano, el 3D y el presupuesto. Para iterar, se cambia el JSON y se vuelve a ejecutar; nunca se editan las salidas a mano.

```bash
python3 scripts/estancia.py estancia.json --salida DIR --png
```

| Salida | Contenido |
|---|---|
| `<archivo>-planta.dxf` | Plano en DXF R12, en **mm**, con capas `A-MURO`, `A-TABIQUE`, `A-PUERTA`, `A-VENTANA`, `A-MOBIL`, `A-SUELO`, `A-RECINTO` (polilínea cerrada del recinto), `A-RECINTO-TXT`, `A-COTA`, `A-TEXTO`, `E-ELEC` |
| `<archivo>-planta.svg/.png` | Vista del plano con suelo, muebles, electricidad, cotas y leyenda |
| `<archivo>-3d-1/2.svg/.png` | Vistas 3D en perspectiva, sin muros delanteros ni techo. Orientativas |
| `<archivo>-presupuesto.xlsx` | Hojas Resumen, Presupuesto y Mediciones, con fórmulas enlazadas |

El script también imprime las mediciones, las holguras de cada mueble a las paredes, el margen entre el barrido de cada puerta y los muebles, los avisos y el total del presupuesto, calculado en Python.

El formato completo del JSON está en `referencia-json.md`. Hay un ejemplo en `ejemplos/dormitorio-3x3.json`: dormitorio de 3 × 3 m con cama, armario, electricidad, pintura, suelo laminado y precios con fuente.

## Flujo de trabajo

1. **Datos de partida.** Si falta alguno de estos datos y cambia el diseño, pregunta (máximo 3 o 4 preguntas):
   - medidas interiores y altura libre;
   - posición y medidas de puertas y ventanas (pared, distancia, ancho, alto, alféizar);
   - uso de la estancia y muebles que quiere el usuario;
   - comunidad autónoma y municipio, que fijan la habitabilidad.

   Lo que no sepas y no cambie el diseño, supónlo, anótalo en `supuestos` y dilo en la respuesta.
2. **Distribución.** Coloca los muebles con sus medidas **exteriores** reales y comprueba:
   - que ningún mueble invade el barrido de las puertas (el script avisa);
   - los pasos libres alrededor de la cama y delante del armario;
   - que la ventana queda accesible.

   Si algo no cabe, propón una alternativa con su motivo; por ejemplo, una cama más estrecha o el cabecero en otra pared. Los pasos mínimos que valen son los del decreto de habitabilidad y el planeamiento (skill `normativa-construccion`, `habitabilidad-ccaa.md`). No cites valores que no hayas comprobado.
3. **Electricidad.** En vivienda, el mínimo por estancia lo fija la ITC-BT-25 del REBT, tabla 2. Por ejemplo, un dormitorio lleva 1 punto de luz y 3 bases de 16 A. Verifica la tabla vigente y dibuja los mecanismos con su altura.
4. **Precios.** Sigue la regla de `CLAUDE.md`: **no inventes precios**.
   - Busca cada producto en una tienda real (WebSearch y, si se puede, su ficha) y guarda en la partida el precio, la tienda, la `url` y la fecha de consulta.
   - La mano de obra sale de una base de precios citada, como el generador de precios de CYPE o una base autonómica, o de guías de precios con su año.
   - Si no hay dato, pon `"precio": null`: la partida sale en amarillo y no suma.
   - El script rechaza un precio sin fuente.
5. **Ejecutar y revisar.**
   - Ejecuta el script con `--png` y **mira las imágenes** con la herramienta de lectura.
   - Si hay textos que se pisan, mueve `etiqueta`, `suelo.flecha` o la posición de los mecanismos en el JSON y vuelve a ejecutar.
   - Si hay LibreOffice, recalcula el Excel (skill `xlsx`, `recalc.py`) y comprueba que el total coincide con el que imprime el script.
6. **Entregar.** Entrega el DXF, los PNG y el Excel, y un resumen breve con:
   - la distribución y sus holguras;
   - el total por capítulos;
   - las partidas sin precio;
   - los supuestos;
   - lo que no se ha podido comprobar.

## Reglas
- El DXF está en **milímetros**. Dilo al entregarlo y recuerda que no se ha abierto en AutoCAD si no ha sido así. El script solo comprueba que su estructura sea válida.
- Las vistas 3D son un render propio y simplificado, no fotorrealista. Preséntalas como orientativas.
- El presupuesto de este skill es de **compra y contratación directa**: precios de tienda con IVA y mano de obra de mercado. Si hace falta un presupuesto de obra con PEM, gastos generales, beneficio industrial, certificaciones o plazo, usa el skill `presupuestos-obra`.
- IVA en reformas de vivienda: puede aplicarse el 10 % si se cumplen los requisitos de la Ley 37/1992, art. 91.Uno.2.10º. Confírmalo en cada caso.
- La habitabilidad (superficie mínima de cada pieza, iluminación y ventilación naturales, altura libre) se comprueba con el skill `normativa-construccion` una vez que se conozcan la comunidad y el municipio. El script da la relación ventana/superficie para esa comprobación.

## Relación con otros skills
- `autocad-dotnet`: la polilínea de la capa `A-RECINTO` sirve para los comandos de cuadro de superficies (CUADROSUP) y de mediciones por capas.
- `arquitectura-edificios`: programa de necesidades y comprobaciones del CTE cuando la estancia forma parte de un proyecto.
- `presupuestos-obra`: presupuesto de contrata, plazos y certificaciones.
