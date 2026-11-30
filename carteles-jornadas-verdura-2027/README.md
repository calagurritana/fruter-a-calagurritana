# Carteles · XXXI Jornadas Gastronómicas de la Verdura · Calahorra 2027

Cuatro propuestas de cartel, cada una inspirada en una tradición distinta del cartelismo europeo.
Formato: **46,5 × 65 cm, vertical, a sangre**. Es el formato que pedían las bases municipales de
Calahorra en convocatorias recientes; hay que confirmarlo en las bases de 2027.

![Hoja de contactos](output/hoja-de-contactos.jpg)

| # | Título | Referencia europea | Idea |
|---|--------|--------------------|------|
| 1 | **Calagurris** | Art Déco francés: A. M. Cassandre; carteles de la *Fête de l'Asperge* (Alsacia) y del *Spargelfest* de Schwetzingen (Alemania) | Los **espárragos blancos son las columnas** de un templo romano (Calagurris Iulia). La **coliflor es el sol** que amanece entre una corona de hojas sobre los surcos de la huerta. El nombre de la ciudad va grabado en la piedra como una inscripción romana. |
| 2 | **Coliflor** | Estilo Tipográfico Internacional (Escuela Suiza): Josef Müller-Brockmann, carteles de la Tonhalle de Zúrich, ferias agrícolas suizas y alemanas | La **coliflor de Calahorra** construida solo con círculos (casi 1.400, empaquetados por algoritmo) y hojas geométricas en forma de lente. Retícula estricta, tipografía grotesca y un único color de acento. |
| 3 | **Huerta recortada** | Henri Matisse, *Jazz* y los *gouaches découpés* de Niza; carteles de mercados provenzales y de la *Sagra* italiana | Un bodegón **hecho con tijera** sobre azul ultramar: coliflor de ramilletes recortados, pimiento rojo, alcachofa, espárragos blancos con punta violeta y **flores de borraja** convertidas en estrellas. |
| 4 | **Capas de huerta** | Risografía contemporánea: estudios y festivales de Ámsterdam, Berlín, Copenhague y Milán; mercados de productores de los Países Bajos y Escandinavia | **Cada tinta es una verdura**: amarillo para la coliflor, rosa para el pimiento, verde para la alcachofa y el espárrago, y azul para la borraja, el dibujo y el texto. Las tintas se sobreimprimen en multiplicar y llevan trama de semitono, grano y registro imperfecto. |

Todas incluyen la **coliflor**, que las bases de 2026 pedían como verdura de Calahorra, y el texto:
*XXXI Jornadas Gastronómicas de la Verdura · Calahorra · Abril 2027 · Fiesta de Interés Turístico Regional · La Rioja*.

## Archivos (`output/`)

| Archivo | Uso |
|---------|-----|
| `*_46,5x65cm.pdf` | **Impresión a tamaño real.** Los carteles 1 y 2 son vectoriales, con las tipografías incrustadas. Los carteles 3 y 4 son PDF a 300 ppp, porque sus texturas de papel y de grano se rasterizan. |
| `*_300ppp.jpg` | Imagen de 5492 × 7677 px (300 ppp a 46,5 × 65 cm). |
| `*.jpg` | Vista previa ligera (1860 × 2600 px). |
| `*.svg` | Fuente vectorial editable en Illustrator o Inkscape. Las tipografías van incrustadas en el SVG, salvo en el cartel 2, que usa Inter y necesita tenerla instalada (es gratuita, en rsms.me/inter). |
| `hoja-de-contactos.jpg` | Los cuatro carteles juntos. |

## Antes de presentarlos

1. **Fechas.** Las de 2027 aún no se conocen y he puesto «Abril 2027». Cuando salgan, cambia `fechas`, `mes` y `anio` en `src/lib.js` y vuelve a generar los carteles. En 2026 las Jornadas fueron del 17 al 26 de abril.
2. **Bases 2027.** Revisa el texto obligatorio, el formato, los logotipos, la plica o el pseudónimo y el tipo de archivo exigido.
3. **Autoría.** Estos diseños se han generado por código con ayuda de una IA. Muchas bases exigen obra original e inédita del autor, y algunas excluyen expresamente las obras hechas con IA. Úsalos como **bocetos de partida**, reinterprétalos con tu propia mano y comprueba lo que dicen las bases.

## Regenerar

```bash
npm install              # tipografías (@fontsource)
node src/build.js --print   # SVG + vista previa + PDF + PNG 300 ppp  (o: node src/build.js 2 4)
python3 src/postproceso.py  # JPG, PDF ráster de 3 y 4, hoja de contactos
```

Tipografías: Josefin Sans, Limelight, Cinzel, Inter Display, Fraunces, Bricolage Grotesque y DM Mono. Todas tienen licencia libre (SIL OFL).
