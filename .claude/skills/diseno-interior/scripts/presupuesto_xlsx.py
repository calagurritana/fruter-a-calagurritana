"""Presupuesto de la estancia en Excel: mediciones con fórmulas, partidas con fuente y resumen."""
import math
from decimal import Decimal as D, ROUND_HALF_UP
from pathlib import Path

from estancia import ErrorDatos

PARAM_DEF = {
    # clave: (valor por defecto, unidad, origen, etiqueta)
    "merma_laminado": (0.10, "%", "SUPUESTO: merma por cortes en colocación recta", "Merma del suelo"),
    "solape_base": (0.05, "%", "SUPUESTO", "Solape de la base aislante"),
    "merma_rodapie": (0.10, "%", "SUPUESTO", "Merma del rodapié"),
    "rendimiento_pintura": (10, "m²/L", "SUPUESTO: comprobar en la ficha del bote", "Rendimiento de la pintura por mano"),
    "manos_pintura": (2, "ud", "SUPUESTO: paredes en buen estado", "Número de manos"),
    "minimo_instalacion_m2": (0, "m²", "Sin mínimo", "Superficie mínima facturada por la instalación"),
    "largo_barra_rodapie": (None, "m", "Ficha del rodapié elegido", "Largo de cada barra de rodapié"),
    "bote_pintura_l": (None, "L", "Ficha de la pintura elegida", "Capacidad del bote de pintura"),
}
# medición: (etiqueta, unidad, parámetros que necesita)
MEDICIONES = {
    "sup_util": ("Superficie útil (suelo)", "m²", []),
    "perimetro": ("Perímetro", "m", []),
    "volumen": ("Volumen", "m³", []),
    "paredes_bruto": ("Paredes, superficie bruta", "m²", []),
    "huecos_ventana": ("Huecos de ventana", "m²", []),
    "huecos_puerta": ("Huecos de puerta", "m²", []),
    "paredes_neto": ("Paredes, superficie neta (sin huecos)", "m²", []),
    "techo": ("Techo", "m²", []),
    "pintura_total": ("Superficie total a pintar (paredes + techo)", "m²", []),
    "pintura_litros": ("Pintura necesaria", "L", ["rendimiento_pintura", "manos_pintura"]),
    "pintura_botes": ("Botes de pintura", "ud", ["rendimiento_pintura", "manos_pintura", "bote_pintura_l"]),
    "laminado_compra": ("Suelo a comprar (con merma)", "m²", ["merma_laminado"]),
    "base_compra": ("Base aislante a comprar (con solape)", "m²", ["solape_base"]),
    "rodapie_m": ("Rodapié (perímetro menos puertas)", "m", []),
    "rodapie_barras": ("Barras de rodapié", "ud", ["merma_rodapie", "largo_barra_rodapie"]),
    "sup_instalacion": ("Superficie facturada por la instalación", "m²", ["minimo_instalacion_m2"]),
    "ratio_ventana": ("Superficie de ventana / superficie útil", "%", []),
}


def _params(est):
    pres = est.d["presupuesto"]
    out = {}
    for k, (v, ud, ori, lab) in PARAM_DEF.items():
        j = pres.get("parametros", {}).get(k)
        if isinstance(j, dict):
            v, ori = j.get("valor", v), j.get("origen", ori)
        elif j is not None:
            v = j
        out[k] = (v, ud, ori, lab)
    return out


def _necesarias(est, params):
    pres = est.d["presupuesto"]
    claves = {p["cantidad"] for p in pres.get("partidas", []) if isinstance(p.get("cantidad"), str)}
    for c in claves:
        if c not in MEDICIONES:
            raise ErrorDatos(f"cantidad '{c}' no es una medición conocida ({', '.join(MEDICIONES)})")
        for prm in MEDICIONES[c][2]:
            if params[prm][0] is None:
                raise ErrorDatos(f"la medición '{c}' necesita presupuesto.parametros.{prm}")
    return claves


def _validar_partidas(est):
    vistos = set()
    for i, p in enumerate(est.d["presupuesto"].get("partidas", [])):
        for k in ("codigo", "capitulo", "concepto", "ud", "cantidad"):
            if k not in p:
                raise ErrorDatos(f"partidas[{i}]: falta '{k}'")
        if p["codigo"] in vistos:
            raise ErrorDatos(f"código de partida repetido: {p['codigo']}")
        vistos.add(p["codigo"])
        if p.get("precio") is not None and not (p.get("url") or p.get("fuente")):
            raise ErrorDatos(f"partida {p['codigo']}: tiene precio pero no fuente (url o fuente). "
                             "No se admiten precios sin fuente: deja precio en null si no lo tienes.")


def valores(est):
    """Mediciones calculadas en Python (Decimal), con las mismas fórmulas que el Excel."""
    params = _params(est)
    m = est.mediciones()
    P = {k: (D(str(v[0])) if v[0] is not None else None) for k, v in params.items()}
    out = dict(m)
    out["ratio_ventana"] = m["huecos_ventana"] / m["sup_util"] if m["sup_util"] else D(0)
    if P["rendimiento_pintura"]:
        out["pintura_litros"] = m["pintura_total"] * P["manos_pintura"] / P["rendimiento_pintura"]
        if P["bote_pintura_l"]:
            out["pintura_botes"] = D(math.ceil(out["pintura_litros"] / P["bote_pintura_l"]))
    out["laminado_compra"] = m["sup_util"] * (1 + P["merma_laminado"])
    out["base_compra"] = m["sup_util"] * (1 + P["solape_base"])
    if P["largo_barra_rodapie"]:
        out["rodapie_barras"] = D(math.ceil(m["rodapie_m"] * (1 + P["merma_rodapie"]) / P["largo_barra_rodapie"]))
    out["sup_instalacion"] = max(m["sup_util"], P["minimo_instalacion_m2"])
    return out


def totales(est):
    _validar_partidas(est)
    params = _params(est)
    _necesarias(est, params)
    v = valores(est)
    pres = est.d["presupuesto"]
    caps, sin_precio = {}, 0
    for p in pres["partidas"]:
        q = v[p["cantidad"]] if isinstance(p["cantidad"], str) else D(str(p["cantidad"]))
        caps.setdefault(p["capitulo"], D(0))
        if p.get("precio") is None:
            sin_precio += 1
            continue
        imp = (q * D(str(p["precio"]))).quantize(D("0.01"), ROUND_HALF_UP)
        caps[p["capitulo"]] += imp
    imp_cfg = pres.get("imprevistos", {})
    pct = D(str(imp_cfg.get("porcentaje", 0)))
    base_imp = sum((caps[c] for c in imp_cfg.get("capitulos", list(caps)) if c in caps), D(0))
    impr = (base_imp * pct).quantize(D("0.01"), ROUND_HALF_UP)
    return {"capitulos": caps, "imprevistos": impr, "total": sum(caps.values(), D(0)) + impr,
            "sin_precio": sin_precio}


def generar(est, base: Path):
    from openpyxl import Workbook
    from openpyxl.comments import Comment
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter

    _validar_partidas(est)
    params = _params(est)
    claves = _necesarias(est, params)
    pres = est.d["presupuesto"]
    fecha = pres.get("fecha_consulta", "")

    F = "Arial"
    f_tit, f_n, f_b = Font(name=F, size=14, bold=True), Font(name=F, size=10), Font(name=F, size=10, bold=True)
    f_h = Font(name=F, size=10, bold=True, color="FFFFFF")
    f_in, f_ln = Font(name=F, size=10, color="0000FF"), Font(name=F, size=10, color="008000")
    f_link = Font(name=F, size=10, color="0563C1", underline="single")
    f_nota = Font(name=F, size=9, italic=True, color="555555")
    fill_h, fill_conf = PatternFill("solid", fgColor="44546A"), PatternFill("solid", fgColor="FFFF00")
    fill_tot = PatternFill("solid", fgColor="E2EFDA")
    thin = Side(style="thin", color="BFBFBF")
    borde = Border(left=thin, right=thin, top=thin, bottom=thin)
    EUR, NUM = '#,##0.00 "€";-#,##0.00 "€";"-"', "#,##0.00"
    wrap = Alignment(wrap_text=True, vertical="top")

    wb = Workbook()
    # ------------------------------------------------------------- Mediciones
    md = wb.active
    md.title = "Mediciones"
    md["A1"] = f"Mediciones · {est.nombre}"
    md["A1"].font = f_tit
    md["A2"] = "Azul = dato de entrada (puedes cambiarlo). Negro = fórmula. Unidades en metros."
    md["A2"].font = f_nota
    for j, h in enumerate(["Dato", "Valor", "Ud", "Origen"], 1):
        c = md.cell(row=3, column=j, value=h)
        c.font, c.fill, c.border = f_h, fill_h, borde
    r = 4
    ref = {}

    def fila(nombre, valor, ud, origen, entrada, clave=None):
        nonlocal r
        md.cell(row=r, column=1, value=nombre).font = f_n
        c = md.cell(row=r, column=2, value=valor)
        c.font = f_in if entrada else f_n
        c.number_format = ("0%" if entrada else "0.0%") if ud == "%" else ("0" if ud == "ud" else NUM)
        md.cell(row=r, column=3, value=ud).font = f_n
        md.cell(row=r, column=4, value=origen).font = f_n
        if clave:
            ref[clave] = f"B{r}"
        r += 1

    origen_med = est.d.get("origen_medidas", "Usuario")
    fila("Largo interior (x)", est.L, "m", origen_med, True, "L")
    fila("Ancho interior (y)", est.A, "m", origen_med, True, "A")
    fila("Altura libre", est.H, "m", origen_med, True, "H")
    vent, puer = [], []
    for i, h in enumerate(est.huecos):
        fila(f"{h['nombre']} ({h['tipo']}, pared {h['pared']}): ancho", h["ancho"], "m", origen_med, True, f"h{i}w")
        fila(f"{h['nombre']} ({h['tipo']}, pared {h['pared']}): alto", h["alto"], "m",
             h.get("origen_alto", origen_med), True, f"h{i}h")
        (vent if h["tipo"] == "ventana" else puer).append(i)
    for k, (v, ud, ori, lab) in params.items():
        if v is not None:
            fila(lab, v, ud, ori, True, k)
    r += 1
    md.cell(row=r, column=1, value="Resultados").font = f_b
    r += 1
    R = ref
    suma = lambda idx: "+".join(f"{R[f'h{i}w']}*{R[f'h{i}h']}" for i in idx) or "0"
    formulas = {
        "sup_util": f"={R['L']}*{R['A']}",
        "perimetro": f"=2*({R['L']}+{R['A']})",
        "volumen": "={sup_util}*" + R["H"],
        "paredes_bruto": "={perimetro}*" + R["H"],
        "huecos_ventana": "=" + suma(vent),
        "huecos_puerta": "=" + suma(puer),
        "paredes_neto": "={paredes_bruto}-{huecos_ventana}-{huecos_puerta}",
        "techo": "={sup_util}",
        "pintura_total": "={paredes_neto}+{techo}",
        "pintura_litros": "={pintura_total}*{manos_pintura}/{rendimiento_pintura}",
        "pintura_botes": "=ROUNDUP({pintura_litros}/{bote_pintura_l},0)",
        "laminado_compra": "={sup_util}*(1+{merma_laminado})",
        "base_compra": "={sup_util}*(1+{solape_base})",
        "rodapie_m": "={perimetro}-(" + ("+".join(R[f"h{i}w"] for i in puer) or "0") + ")",
        "rodapie_barras": "=ROUNDUP({rodapie_m}*(1+{merma_rodapie})/{largo_barra_rodapie},0)",
        "sup_instalacion": "=MAX({sup_util},{minimo_instalacion_m2})",
        "ratio_ventana": "=IF({sup_util}=0,0,{huecos_ventana}/{sup_util})",
    }
    for k, (lab, ud, deps) in MEDICIONES.items():
        if any(params[d][0] is None for d in deps):
            continue
        fo = formulas[k]
        for kk, cell in R.items():
            fo = fo.replace("{" + kk + "}", cell)
        fila(lab, fo, ud, "Fórmula", False, k)
        R[k] = f"B{r - 1}"
    for col, w in zip("ABCD", (48, 12, 8, 60)):
        md.column_dimensions[col].width = w

    # ------------------------------------------------------------ Presupuesto
    ps = wb.create_sheet("Presupuesto")
    ps["A1"] = "Presupuesto detallado: elementos, precios y dónde comprarlos"
    ps["A1"].font = f_tit
    ps["A2"] = (f"Precios orientativos consultados el {fecha} en las fuentes indicadas: comprueba precio y stock "
                "antes de comprar. Celdas amarillas = precio a confirmar (no suman).")
    ps["A2"].font = f_nota
    cols = ["Código", "Capítulo", "Concepto", "Detalle / especificación", "Ud", "Cantidad",
            "Precio unitario (€)", "Importe (€)", "Dónde comprar / fuente", "Enlace", "Consultado", "Notas"]
    for j, h in enumerate(cols, 1):
        c = ps.cell(row=4, column=j, value=h)
        c.font, c.fill, c.border = f_h, fill_h, borde
        c.alignment = Alignment(wrap_text=True, vertical="center")
    r0 = 5
    partidas = pres.get("partidas", [])
    for i, p in enumerate(partidas):
        rr = r0 + i
        cant = p["cantidad"]
        cant_v = f"=Mediciones!{R[cant]}" if isinstance(cant, str) else cant
        vals = [p["codigo"], p["capitulo"], p["concepto"], p.get("detalle", ""), p["ud"], cant_v,
                p.get("precio"), f"=IF(ISNUMBER(G{rr}),ROUND(F{rr}*G{rr},2),0)", p.get("tienda", p.get("fuente", "")),
                "Ver ficha" if p.get("url") else "", p.get("consultado", fecha), p.get("nota", "")]
        for j, v in enumerate(vals, 1):
            c = ps.cell(row=rr, column=j, value=v)
            c.font, c.border, c.alignment = f_n, borde, wrap
        ps.cell(row=rr, column=6).number_format = NUM
        ps.cell(row=rr, column=6).font = f_ln if isinstance(cant, str) else f_in
        ps.cell(row=rr, column=7).number_format = EUR
        ps.cell(row=rr, column=8).number_format = EUR
        if p.get("precio") is None:
            ps.cell(row=rr, column=7).fill = fill_conf
            ps.cell(row=rr, column=7).comment = Comment("Precio a confirmar: escribe aquí el precio.", "Presupuesto")
        else:
            ps.cell(row=rr, column=7).font = f_in
        if p.get("url"):
            ps.cell(row=rr, column=10).hyperlink = p["url"]
            ps.cell(row=rr, column=10).font = f_link
    r_fin = r0 + len(partidas) - 1
    ps.cell(row=r_fin + 2, column=7, value="TOTAL partidas").font = f_b
    c = ps.cell(row=r_fin + 2, column=8, value=f"=SUM(H{r0}:H{r_fin})")
    c.font, c.number_format, c.fill = f_b, EUR, fill_tot
    for j, w in enumerate((8, 15, 30, 48, 6, 10, 13, 13, 26, 11, 12, 46), 1):
        ps.column_dimensions[get_column_letter(j)].width = w
    ps.freeze_panes = "C5"

    # ---------------------------------------------------------------- Resumen
    rs = wb.create_sheet("Resumen", 0)
    rs["A1"] = f"{est.nombre} · resumen del presupuesto"
    rs["A1"].font = f_tit
    rs["A2"] = f"Precios orientativos consultados el {fecha}."
    rs["A2"].font = f_nota
    for j, h in enumerate(["Capítulo", "Importe (€)", "% del total"], 1):
        c = rs.cell(row=4, column=j, value=h)
        c.font, c.fill, c.border = f_h, fill_h, borde
    caps = list(dict.fromkeys(p["capitulo"] for p in partidas))
    n = len(caps)
    f_tot = 5 + n + 3          # fila del total
    for i, cap in enumerate(caps):
        rr = 5 + i
        rs.cell(row=rr, column=1, value=cap).font = f_n
        c = rs.cell(row=rr, column=2, value=f"=SUMIF(Presupuesto!$B${r0}:$B${r_fin},A{rr},"
                                            f"Presupuesto!$H${r0}:$H${r_fin})")
        c.number_format, c.font = EUR, f_n
        c = rs.cell(row=rr, column=3, value=f"=IF($B${f_tot}=0,0,B{rr}/$B${f_tot})")
        c.number_format, c.font = "0.0%", f_n
        for j in (1, 2, 3):
            rs.cell(row=rr, column=j).border = borde
    imp = pres.get("imprevistos", {})
    imp_caps = imp.get("capitulos", caps)
    fi = 5 + n
    filas_imp = [5 + caps.index(c) for c in imp_caps if c in caps]
    rs.cell(row=fi, column=1, value="Base para imprevistos: " + ", ".join(imp_caps)).font = f_n
    c = rs.cell(row=fi, column=2, value="=" + ("+".join(f"B{x}" for x in filas_imp) or "0"))
    c.number_format, c.font = EUR, f_n
    rs.cell(row=fi + 1, column=1, value="Reserva para imprevistos").font = f_n
    c = rs.cell(row=fi + 1, column=2, value=f"=ROUND(B{fi}*B{fi + 2},2)")
    c.number_format, c.font = EUR, f_n
    rs.cell(row=fi + 2, column=1, value="Porcentaje de imprevistos (editable)").font = f_n
    c = rs.cell(row=fi + 2, column=2, value=float(imp.get("porcentaje", 0)))
    c.number_format, c.font = "0%", f_in
    rs.cell(row=fi + 2, column=3, value=imp.get("origen", "SUPUESTO: ponlo a 0 % si no quieres reserva.")).font = f_nota
    rs.cell(row=f_tot, column=1, value="TOTAL ESTIMADO").font = f_b
    c = rs.cell(row=f_tot, column=2, value=f"=SUM(B5:B{4 + n})+B{fi + 1}")
    c.font, c.number_format, c.fill = f_b, EUR, fill_tot
    rs.cell(row=f_tot + 2, column=1, value="Partidas con precio a confirmar (no suman en el total)").font = f_n
    c = rs.cell(row=f_tot + 2, column=2, value=f'=COUNTIFS(Presupuesto!$C${r0}:$C${r_fin},"<>",'
                                                 f'Presupuesto!$G${r0}:$G${r_fin},"")')
    c.font, c.fill = f_b, fill_conf
    notas = pres.get("notas", [])
    if notas:
        fn = f_tot + 4
        rs.cell(row=fn, column=1, value="Notas").font = f_b
        for i, t in enumerate(notas, 1):
            c = rs.cell(row=fn + i, column=1, value=f"{i}. {t}")
            c.font, c.alignment = f_n, Alignment(wrap_text=True, vertical="top")
            rs.merge_cells(start_row=fn + i, start_column=1, end_row=fn + i, end_column=3)
            rs.row_dimensions[fn + i].height = 30
    rs.column_dimensions["A"].width = 52
    rs.column_dimensions["B"].width = 16
    rs.column_dimensions["C"].width = 60

    ruta = base.with_name(base.name + "-presupuesto.xlsx")
    wb.save(ruta)
    return ruta
