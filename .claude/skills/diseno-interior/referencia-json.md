# Formato del JSON de una estancia

Unidades en **metros**. Origen en la esquina **interior** inferior izquierda del plano: x hacia la derecha, y hacia arriba.

Las paredes se nombran como se ven en el plano:

| Pared | Dónde | Posición `pos`/`centro`/`desde` |
|---|---|---|
| `izq` | x = 0 | a lo largo de y |
| `der` | x = largo | a lo largo de y |
| `inf` | y = 0 | a lo largo de x |
| `sup` | y = ancho | a lo largo de x |

El ejemplo completo está en `ejemplos/dormitorio-3x3.json`.

## Claves

| Clave | Obligatoria | Contenido |
|---|---|---|
| `nombre` | sí | Título, p. ej. "Dormitorio doble" |
| `archivo` | sí | Prefijo de los archivos de salida |
| `uso` | no | Rótulo del recinto en el plano |
| `origen_medidas` | no | Quién dio las medidas (sale en el Excel). Por defecto "Usuario" |
| `estancia` | sí | `largo` (x), `ancho` (y), `altura` libre |
| `muros` | no | `tabique` y `fachada` (espesores, solo para dibujar) y `fachada_en`: lista de paredes de fachada |
| `huecos` | no | Puertas y ventanas (ver abajo) |
| `muebles` | no | Cajas en planta (ver abajo) |
| `electricidad` | no | Puntos de luz y mecanismos (ver abajo) |
| `suelo` | no | `direccion` de las lamas (`x` o `y`), `ancho_lama`, `largo_lama`, `flecha` [x0, y0, x1, y1] y `texto` |
| `etiqueta` | no | [x, y] del rótulo del recinto. Por defecto, el centro |
| `cotas_extra` | no | Cadenas de cotas: `{"lado": "inf", "puntos": [0, 0.95, 2.36, 3.00]}` |
| `leyenda` | no | Líneas extra para la leyenda del plano |
| `supuestos` | no | Lista de supuestos que salen en la leyenda |
| `camaras` | no | Vistas 3D: `{"pos": [x, y, z], "objetivo": [x, y, z], "ocultar": ["inf"], "titulo": "...", "fov": 54}`. Oculta las paredes que quedan entre la cámara y la estancia |
| `presupuesto` | no | Ver abajo. Sin esta clave no se genera Excel |

### Huecos
```json
{"tipo": "puerta", "pared": "izq", "centro": 1.50, "ancho": 0.90, "alto": 2.10, "bisagra": "inicio"}
{"tipo": "ventana", "pared": "der", "desde": 1.00, "ancho": 1.00, "alto": 1.20, "antepecho": 0.90}
```
- Posición con `centro` o con `desde` (inicio del hueco), medida a lo largo de la pared.
- `bisagra`: `inicio` (en el extremo de coordenada menor) o `fin`. La puerta abre hacia dentro.
- `antepecho` es obligatorio en las ventanas. `origen_alto` documenta un alto supuesto.

### Muebles
```json
{"tipo": "cama", "nombre": "CAMA 135x190", "texto2": "(exterior 141x194)",
 "x0": 0.95, "y0": 1.06, "dx": 1.41, "dy": 1.94, "alto": 0.32, "cabecero": "sup", "alto_cabecero": 1.00}
{"tipo": "armario", "nombre": "ARMARIO", "x0": 0, "y0": 0, "dx": 0.60, "dy": 1.00, "alto": 2.01,
 "frente": "der", "puertas": 2, "batientes": true}
{"tipo": "mueble", "nombre": "ESCRITORIO", "x0": 1.2, "y0": 2.2, "dx": 1.2, "dy": 0.6, "alto": 0.75, "color": "#c9b79c"}
```
- `x0`, `y0`: esquina inferior izquierda de la caja en planta. `dx`, `dy`: medidas en x y en y.
- **Cama**: `cabecero` dice en qué lado de la caja está el cabecero. Con menos de 1,20 m de ancho se dibuja una sola almohada.
- **Armario**: `frente` dice en qué lado están las puertas. Con `batientes` se dibuja el barrido de cada hoja.
- Usa las medidas **exteriores** reales del producto elegido, que no son las del colchón.

### Electricidad
```json
{"tipo": "luz", "x": 1.50, "y": 1.50, "nombre": "Plafón LED"}
{"tipo": "conmutador", "pared": "izq", "pos": 2.12, "altura": 1.10}
{"tipo": "interruptor", "pared": "inf", "pos": 1.15, "altura": 1.10}
{"tipo": "base", "pared": "sup", "pos": 0.75, "altura": 0.30}
```
Los conmutadores e interruptores se unen con línea discontinua al primer punto de luz.

### Presupuesto
```json
"presupuesto": {
  "fecha_consulta": "15/12/2026",
  "parametros": {"largo_barra_rodapie": {"valor": 2.43, "origen": "Ficha del rodapié, ref. ..."}},
  "imprevistos": {"porcentaje": 0.10, "capitulos": ["01 Electricidad", "02 Pintura"]},
  "partidas": [
    {"codigo": "02.01", "capitulo": "02 Pintura", "concepto": "...", "detalle": "...", "ud": "ud",
     "cantidad": "pintura_botes", "precio": 26.99, "tienda": "...", "url": "https://...", "nota": "..."}
  ],
  "notas": ["..."]
}
```
- `cantidad`: un número o el nombre de una medición. El Excel la enlaza con su fórmula.
- `precio`: número **con** `url` o `fuente`, o `null` si no se conoce. El script rechaza precios sin fuente. Una partida sin precio se marca en amarillo y no suma en el total.
- Mediciones disponibles: `sup_util`, `perimetro`, `volumen`, `paredes_bruto`, `huecos_ventana`, `huecos_puerta`, `paredes_neto`, `techo`, `pintura_total`, `pintura_litros`, `pintura_botes`, `laminado_compra`, `base_compra`, `rodapie_m`, `rodapie_barras`, `sup_instalacion`, `ratio_ventana`.
- Parámetros, con su valor por defecto:
  - `merma_laminado`: 0,10 (supuesto);
  - `solape_base`: 0,05 (supuesto);
  - `merma_rodapie`: 0,10 (supuesto);
  - `rendimiento_pintura`: 10 m²/L por mano (supuesto);
  - `manos_pintura`: 2;
  - `minimo_instalacion_m2`: 0.

  Sin valor por defecto, y obligatorios si usas la medición que los necesita, porque dependen del producto:
  - `largo_barra_rodapie` (para `rodapie_barras`);
  - `bote_pintura_l` (para `pintura_botes`).
- Los importes se redondean a céntimos partida a partida. La reserva de imprevistos se aplica solo a los `capitulos` indicados (por defecto, a todos).
