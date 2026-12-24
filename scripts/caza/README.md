# Georreferenciar los planos del coto LR-10222

Scripts con los que se generaron `caza/datos/coto-lr10222.*` a partir de los
planos en PDF de la S.D.C. Miralbueno. Los PDF **no** están en el repositorio
(son documentos de la sociedad): ponlos en una carpeta de trabajo.

Requisitos: `pip install opencv-python-headless scikit-image scipy shapely pyproj networkx`
y `pdfimages` (poppler). Acceso a `www.ign.es` para la ortofoto PNOA.

Orden (en una carpeta de trabajo con subcarpetas `img/`, `work/`, `red/`; los
scripts usan esas rutas relativas):

1. `pdfimages -j plano_general.pdf img/aparc` y `pdfimages -j plano_manchas.pdf img/agudo`.
2. `python extract.py img/aparc-000.jpg work/aparc` y lo mismo con `agudo`:
   máscara de la línea azul (`LR_10222_limite_coto_car`).
3. `python gaps.py work/aparc_mask.png work/aparc_mask2.png 2300 120`: une los
   huecos donde un símbolo tapa la línea (2300 = fila desde la que empieza la leyenda).
4. `python centerline.py work/aparc_mask2.png work/aparc_center.json 0 5`: eje
   de la línea (polígono en píxeles).
5. `python puntos.py` y `python puntos2.py`: triángulos de aparcamiento y puestos de
   zorzal. **Los números de los aparcamientos se leen a mano** de `work/grid.png`
   y se escriben en la lista `nums` de `puntos2.py`.
6. `python manchas.py`, `python gaps.py work/manchas_mask.png work/manchas_mask2.png 0 200`
   y `python manchas2.py`: manchas de caza mayor (línea negra y verde).
7. Ortofoto PNOA (WMS del IGN, EPSG:25830) de la zona, por ejemplo:
   `curl -o red/pnoa_fine.jpg "https://www.ign.es/wms-inspire/pnoa-ma?service=WMS&version=1.3.0&request=GetMap&layers=OI.OrthoimageCoverage&styles=&crs=EPSG:25830&bbox=584400,4667200,598200,4681000&width=4000&height=4000&format=image/jpeg"`
8. `python match.py img/aparc-000.jpg red/pnoa_fine.jpg 1.0 work/m_fine.json 2200 4`
   y `python match.py img/agudo-000.jpg red/pnoa_fine.jpg 0.45 work/m_agudo.json 0 4`:
   encaje (afín) del plano con la ortofoto por SIFT + RANSAC. Debe dar miles de
   puntos comunes y residuo medio de menos de 1 píxel.
9. `python hibrido2.py`: límite final, con el tramo del plano detallado donde existe.
10. `python exportar.py RUTA_DEL_REPO/caza/datos`: escribe el GeoJSON, KML y GPX.
11. `python overlay.py`: imagen de control (`work/overlay_full.jpg`) con todo
    dibujado sobre la ortofoto. **Revísala siempre** antes de dar los datos por buenos.

Los recortes de cajetín y leyenda (coordenadas en píxeles) y la caja de la
ortofoto (`X0`, `Y1`, `RES`) son de estos planos concretos: ajústalos si el plano
nuevo tiene otra composición.
