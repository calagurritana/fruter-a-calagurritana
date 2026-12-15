"""Plano de planta amueblado: DXF R12 (mm) y SVG. Coordenadas internas en metros."""
import math
from pathlib import Path

import geometria as geo
from estancia import NORMAL, PAREDES, caja_de, es

CAPAS = {"A-MURO": 7, "A-TABIQUE": 8, "A-PUERTA": 3, "A-VENTANA": 4, "A-MOBIL": 6,
         "A-SUELO": 30, "A-RECINTO": 1, "A-RECINTO-TXT": 2, "A-COTA": 5, "A-TEXTO": 7, "E-ELEC": 1}
COLOR = {"A-MURO": "#222", "A-TABIQUE": "#333", "A-PUERTA": "#2a7a2a", "A-VENTANA": "#1f6fb2",
         "A-MOBIL": "#6b4f2a", "A-SUELO": "#7a5230", "A-RECINTO": "#c0392b", "A-RECINTO-TXT": "#7a5c00",
         "A-COTA": "#2c3e94", "A-TEXTO": "#111", "E-ELEC": "#c0392b"}
RELLENO_MUEBLE = {"cama": "#f4efe6", "armario": "#eef2f5"}


class Dibujo:
    def __init__(self):
        self.g = []
        self.bb = [math.inf, math.inf, -math.inf, -math.inf]

    def _bb(self, x, y):
        b = self.bb
        b[0], b[1], b[2], b[3] = min(b[0], x), min(b[1], y), max(b[2], x), max(b[3], y)

    def line(self, capa, a, b, dashed=False):
        self.g.append(("line", capa, (a, b), {"dashed": dashed}))
        self._bb(*a), self._bb(*b)

    def poly(self, capa, pts, closed=True, fill=None, dashed=False):
        self.g.append(("poly", capa, (pts, closed), {"fill": fill, "dashed": dashed}))
        for p in pts:
            self._bb(*p)

    def rect(self, capa, x0, y0, x1, y1, fill=None, dashed=False):
        self.poly(capa, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], True, fill, dashed)

    def arc(self, capa, c, r, a0, a1, dashed=False):
        self.g.append(("arc", capa, (c, r, a0, a1), {"dashed": dashed}))
        self._bb(c[0] - r, c[1] - r), self._bb(c[0] + r, c[1] + r)

    def circle(self, capa, c, r, fill=None):
        self.g.append(("circle", capa, (c, r), {"fill": fill}))
        self._bb(c[0] - r, c[1] - r), self._bb(c[0] + r, c[1] + r)

    def text(self, capa, p, h, s, rot=0, anchor="middle"):
        self.g.append(("text", capa, (p, h, s, rot), {"anchor": anchor}))
        w = len(s) * h * 0.76
        if rot:
            self._bb(p[0] - h, p[1] - w / 2), self._bb(p[0] + h, p[1] + w / 2)
        elif anchor == "start":
            self._bb(p[0], p[1] - h), self._bb(p[0] + w, p[1] + h)
        else:
            self._bb(p[0] - w / 2, p[1] - h), self._bb(p[0] + w / 2, p[1] + h)


def _muros(d, est):
    L, A, e = est.L, est.A, est.esp
    gris = {p: ("#8d8d8d" if p in est.fachadas else "#b5b5b5") for p in PAREDES}
    tramos = {"izq": (-e["inf"], A + e["sup"]), "der": (-e["inf"], A + e["sup"]), "inf": (0, L), "sup": (0, L)}
    for p in PAREDES:
        capa = "A-MURO" if p in est.fachadas else "A-TABIQUE"
        a, b = tramos[p]
        cortes = sorted((h["s0"], h["s1"]) for h in est.huecos if h["pared"] == p)
        segs, cur = [], a
        for s0, s1 in cortes:
            segs.append((cur, s0))
            cur = s1
        segs.append((cur, b))
        for s0, s1 in segs:
            if s1 - s0 < 1e-6:
                continue
            if p == "izq":
                d.rect(capa, -e[p], s0, 0, s1, gris[p])
            elif p == "der":
                d.rect(capa, L, s0, L + e[p], s1, gris[p])
            elif p == "inf":
                d.rect(capa, s0, -e[p], s1, 0, gris[p])
            else:
                d.rect(capa, s0, A, s1, A + e[p], gris[p])


def _huecos(d, est):
    L, A, e = est.L, est.A, est.esp
    for h in est.huecos:
        p = h["pared"]
        if h["tipo"] == "ventana":
            for k in (0.0, 0.4, 0.6, 1.0):
                t = e[p] * k
                if p == "izq":
                    d.line("A-VENTANA", (-t, h["s0"]), (-t, h["s1"]))
                elif p == "der":
                    d.line("A-VENTANA", (L + t, h["s0"]), (L + t, h["s1"]))
                elif p == "inf":
                    d.line("A-VENTANA", (h["s0"], -t), (h["s1"], -t))
                else:
                    d.line("A-VENTANA", (h["s0"], A + t), (h["s1"], A + t))
    for h in est.puertas():
        hx, hy = h["bisagra_xy"]
        nx, ny = NORMAL[h["pared"]]
        w = h["ancho"]
        fin = (hx + nx * w, hy + ny * w)
        # hoja abierta a 90° (rectángulo de 4 cm de grueso hacia la jamba)
        jx, jy = h["jamba_xy"][0] - hx, h["jamba_xy"][1] - hy
        lj = math.hypot(jx, jy)
        ux, uy = jx / lj * 0.04, jy / lj * 0.04
        d.poly("A-PUERTA", [(hx, hy), fin, (fin[0] + ux, fin[1] + uy), (hx + ux, hy + uy)], True, "#ffffff")
        a0, a1 = geo.arco_cuarto((hx, hy), fin, h["jamba_xy"])
        d.arc("A-PUERTA", (hx, hy), w, a0, a1, dashed=True)


def _muebles(d, est):
    for m in est.muebles:
        c = caja_de(m)
        fill = m.get("relleno", RELLENO_MUEBLE.get(m["tipo"], "#efe9df"))
        d.rect("A-MOBIL", c["x0"], c["y0"], c["x1"], c["y1"], fill)
        cx, cy = (c["x0"] + c["x1"]) / 2, (c["y0"] + c["y1"]) / 2
        if m["tipo"] == "cama":
            for nombre, (x0, x1, y0, y1), _, _ in geo.partes_cama(m):
                if nombre == "cabecero":
                    d.rect("A-MOBIL", x0, y0, x1, y1, "#cdbfa8")
                elif nombre == "almohada":
                    d.rect("A-MOBIL", x0, y0, x1, y1, "#ffffff")
            a, b = geo.embozo_cama(m)
            d.line("A-MOBIL", a, b)
            W, Lb, f = geo.marco_cama(m)
            x0, x1, y0, y1 = f(0, W, 0.42 * Lb, 0.42 * Lb)
            tx, ty = (x0 + x1) / 2, (y0 + y1) / 2
            d.text("A-MOBIL", (tx, ty + 0.07), 0.09, m["nombre"])
            if m.get("texto2"):
                d.text("A-MOBIL", (tx, ty - 0.07), 0.07, m["texto2"])
        elif m["tipo"] == "armario":
            Lf, F, g, nf = geo.marco_armario(m)
            d.line("A-MOBIL", g(0.05, F / 2), g(Lf - 0.05, F / 2), dashed=True)      # barra de colgar
            if m.get("batientes", True):
                for sh, so in geo.hojas_armario(m):
                    hp = g(sh, 0)
                    w = abs(so - sh)
                    fin = (hp[0] + nf[0] * w, hp[1] + nf[1] * w)
                    a0, a1 = geo.arco_cuarto(hp, fin, g(so, 0))
                    d.arc("A-MOBIL", hp, w, a0, a1, dashed=True)
            rot = 90 if m["frente"] in ("izq", "der") else 0
            p1, p2 = g(Lf / 2, F * 0.25), g(Lf / 2, F * 0.75)
            d.text("A-MOBIL", p1, 0.07, m["nombre"], rot=rot)
            if m.get("texto2"):
                d.text("A-MOBIL", p2, 0.055, m["texto2"], rot=rot)
        else:
            d.text("A-MOBIL", (cx, cy), 0.07, m["nombre"])


def _electricidad(d, est):
    luces = []
    mecanismos = []
    for it in est.elec:
        if it["tipo"] == "luz":
            c = (float(it["x"]), float(it["y"]))
            luces.append(c)
            r = 0.11
            k = r / math.sqrt(2)
            d.circle("E-ELEC", c, r)
            d.line("E-ELEC", (c[0] - k, c[1] - k), (c[0] + k, c[1] + k))
            d.line("E-ELEC", (c[0] - k, c[1] + k), (c[0] + k, c[1] - k))
            d.text("E-ELEC", (c[0], c[1] - 0.20), 0.06, it.get("nombre", "Punto de luz"))
            continue
        p, s = it["pared"], float(it["pos"])
        base = est.punto(p, s)
        nx, ny = NORMAL[p]
        q = (base[0] + nx * 0.12, base[1] + ny * 0.12)
        if it["tipo"] == "base":
            d.line("E-ELEC", base, q)
            ang = math.degrees(math.atan2(ny, nx))
            d.arc("E-ELEC", q, 0.07, ang - 90, ang + 90)
            lab, off = f"B h={es(it['altura'])}", 0.23
        else:
            d.circle("E-ELEC", q, 0.045, fill=COLOR["E-ELEC"])
            d.line("E-ELEC", q, (q[0] + ny * 0.11 + nx * 0.08, q[1] - nx * 0.11 + ny * 0.08))
            letra = "C" if it["tipo"] == "conmutador" else "I"
            lab, off = f"{letra} h={es(it['altura'])}", 0.40
            mecanismos.append(q)
        d.text("E-ELEC", (base[0] + nx * off, base[1] + ny * off), 0.055, lab)
    if luces:
        for q in mecanismos:
            d.line("E-ELEC", q, luces[0], dashed=True)


def _cotas(d, est, extras):
    L, A, e = est.L, est.A, est.esp

    def cadena(lado, puntos, k):
        off = e[lado] + 0.35 * (k + 1)
        pts = sorted(set(round(v, 6) for v in puntos))
        for a, b in zip(pts, pts[1:]):
            if lado in ("inf", "sup"):
                y = -off if lado == "inf" else A + off
                ini, fin = (a, y), (b, y)
                txt_p, rot = ((a + b) / 2, y + 0.07), 0
            else:
                x = -off if lado == "izq" else L + off
                ini, fin = (x, a), (x, b)
                txt_p, rot = (x - 0.07, (a + b) / 2), 90
            d.line("A-COTA", ini, fin)
            for px, py in (ini, fin):
                d.line("A-COTA", (px - 0.03, py - 0.03), (px + 0.03, py + 0.03))
            d.text("A-COTA", txt_p, 0.07, es(b - a), rot=rot)

    nivel = {p: 0 for p in PAREDES}
    for p in PAREDES:
        hs = [h for h in est.huecos if h["pared"] == p]
        if hs:
            cadena(p, [0, est.largo(p)] + [v for h in hs for v in (h["s0"], h["s1"])], nivel[p])
            nivel[p] += 1
    for c in extras:
        cadena(c["lado"], c["puntos"], nivel[c["lado"]])
        nivel[c["lado"]] += 1
    cadena("inf", [0, L], nivel["inf"])
    cadena("izq", [0, A], nivel["izq"])
    for h in est.huecos:                                   # rótulo del hueco
        p, mid = h["pared"], (h["s0"] + h["s1"]) / 2
        if p == "izq":
            d.text("A-TEXTO", (-e[p] - 0.12, mid), 0.06, h["nombre"], rot=90)
        elif p == "der":
            d.text("A-TEXTO", (L + e[p] + 0.12, mid), 0.06, h["nombre"], rot=90)
        elif p == "inf":
            d.text("A-TEXTO", (mid, -e[p] - 0.12), 0.06, h["nombre"])
        else:
            d.text("A-TEXTO", (mid, A + e[p] + 0.12), 0.06, h["nombre"])


def construir(est):
    d = Dibujo()
    _muros(d, est)
    _huecos(d, est)
    _muebles(d, est)
    _electricidad(d, est)
    s = est.suelo
    if s.get("flecha"):
        x0, y0, x1, y1 = (float(v) for v in s["flecha"])
        d.line("A-SUELO", (x0, y0), (x1, y1))
        ang = math.atan2(y1 - y0, x1 - x0)
        ca, sa = math.cos(ang), math.sin(ang)
        d.poly("A-SUELO", [(x1, y1), (x1 - 0.09 * ca + 0.05 * sa, y1 - 0.09 * sa - 0.05 * ca),
                           (x1 - 0.09 * ca - 0.05 * sa, y1 - 0.09 * sa + 0.05 * ca)], True, "#7a5230")
        if s.get("texto"):
            d.text("A-SUELO", ((x0 + x1) / 2, (y0 + y1) / 2 + 0.11), 0.058, s["texto"])
    d.rect("A-RECINTO", 0, 0, est.L, est.A, None, dashed=True)
    ex, ey = est.d.get("etiqueta", [est.L / 2, est.A / 2])
    m = est.mediciones()
    d.text("A-RECINTO-TXT", (ex, ey + 0.07), 0.09, est.d.get("uso", est.nombre).upper())
    d.text("A-RECINTO-TXT", (ex, ey - 0.07), 0.062, f"Su = {es(m['sup_util'])} m²  ·  h = {es(est.H)} m")
    _cotas(d, est, est.d.get("cotas_extra", []))

    # Leyenda bajo el dibujo
    ancho_mm = (d.bb[2] - d.bb[0]) * 1000
    escala = 50 if ancho_mm / 50 <= 270 else 100
    luces = sum(1 for i in est.elec if i["tipo"] == "luz")
    bases = sum(1 for i in est.elec if i["tipo"] == "base")
    mec = sum(1 for i in est.elec if i["tipo"] in ("conmutador", "interruptor"))
    lineas = [f"PLANTA AMUEBLADA - {est.nombre.upper()} {es(est.L)} x {es(est.A)} m  |  unidades del dibujo: mm"
              f"  |  E 1:{escala} en A4"]
    if est.elec:
        lineas.append(f"Electricidad: {luces} punto(s) de luz, {mec} mecanismo(s) de encendido (C conmutador, "
                      f"I interruptor) y {bases} base(s) 16 A 2P+T (B). Alturas en m.")
    lineas += est.d.get("leyenda", [])
    if est.supuestos:
        lineas.append("Supuestos: " + "; ".join(est.supuestos) + ".")
    y = d.bb[1] - 0.30
    x = d.bb[0]
    for i, t in enumerate(lineas):
        d.text("A-TEXTO", (x, y - i * 0.14), 0.085 if i == 0 else 0.065, t, anchor="start")
    return d


def a_dxf(d, ruta):
    o = []
    w = lambda c, v: o.extend([str(c), str(v)])
    mm = lambda v: round(v * 1000, 2)
    w(0, "SECTION"); w(2, "HEADER")
    w(9, "$ACADVER"); w(1, "AC1009")
    w(9, "$DWGCODEPAGE"); w(3, "ANSI_1252")
    w(9, "$LTSCALE"); w(40, 1.0)
    w(0, "ENDSEC")
    w(0, "SECTION"); w(2, "TABLES")
    w(0, "TABLE"); w(2, "LTYPE"); w(70, 2)
    w(0, "LTYPE"); w(2, "CONTINUOUS"); w(70, 0); w(3, "Solid line"); w(72, 65); w(73, 0); w(40, 0.0)
    w(0, "LTYPE"); w(2, "DASHED"); w(70, 0); w(3, "__ __ __"); w(72, 65); w(73, 2); w(40, 120.0)
    w(49, 80.0); w(49, -40.0)
    w(0, "ENDTAB")
    w(0, "TABLE"); w(2, "LAYER"); w(70, len(CAPAS))
    for n, col in CAPAS.items():
        w(0, "LAYER"); w(2, n); w(70, 0); w(62, col); w(6, "CONTINUOUS")
    w(0, "ENDTAB"); w(0, "ENDSEC")
    w(0, "SECTION"); w(2, "ENTITIES")
    for kind, capa, dt, st in d.g:
        lt = "DASHED" if st.get("dashed") else None
        if kind == "line":
            (x0, y0), (x1, y1) = dt
            w(0, "LINE"); w(8, capa)
            if lt:
                w(6, lt)
            w(10, mm(x0)); w(20, mm(y0)); w(30, 0); w(11, mm(x1)); w(21, mm(y1)); w(31, 0)
        elif kind == "poly":
            pts, closed = dt
            w(0, "POLYLINE"); w(8, capa)
            if lt:
                w(6, lt)
            w(66, 1); w(10, 0); w(20, 0); w(30, 0); w(70, 1 if closed else 0)
            for x, y in pts:
                w(0, "VERTEX"); w(8, capa); w(10, mm(x)); w(20, mm(y)); w(30, 0)
            w(0, "SEQEND"); w(8, capa)
        elif kind == "arc":
            (cx, cy), r, a0, a1 = dt
            w(0, "ARC"); w(8, capa)
            if lt:
                w(6, lt)
            w(10, mm(cx)); w(20, mm(cy)); w(30, 0); w(40, mm(r))
            w(50, round(a0 % 360, 4)); w(51, round(a1 % 360, 4))
        elif kind == "circle":
            (cx, cy), r = dt
            w(0, "CIRCLE"); w(8, capa); w(10, mm(cx)); w(20, mm(cy)); w(30, 0); w(40, mm(r))
        elif kind == "text":
            (x, y), h, s, rot = dt
            w(0, "TEXT"); w(8, capa); w(10, mm(x)); w(20, mm(y)); w(30, 0); w(40, mm(h)); w(1, s)
            if rot:
                w(50, rot)
            if st["anchor"] == "middle":
                w(72, 1); w(73, 2); w(11, mm(x)); w(21, mm(y)); w(31, 0)
    w(0, "ENDSEC"); w(0, "EOF")
    Path(ruta).write_bytes(("\r\n".join(o) + "\r\n").encode("cp1252", errors="replace"))


def a_svg(d, est, ruta, px_m=210):
    xmin, ymin, xmax, ymax = d.bb[0] - 0.15, d.bb[1] - 0.15, d.bb[2] + 0.15, d.bb[3] + 0.15
    W, H = (xmax - xmin) * px_m, (ymax - ymin) * px_m
    X = lambda x: (x - xmin) * px_m
    Y = lambda y: (ymax - y) * px_m
    rot = ' patternTransform="rotate(90)"' if est.suelo.get("direccion") == "y" else ""
    sv = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W:.0f}" height="{H:.0f}" '
          f'viewBox="0 0 {W:.0f} {H:.0f}" font-family="Arial, Helvetica, sans-serif">',
          f'<defs><pattern id="tablas" width="200" height="42" patternUnits="userSpaceOnUse"{rot}>'
          '<rect width="200" height="42" fill="#e7cfa9"/>'
          '<line x1="0" y1="41.5" x2="200" y2="41.5" stroke="#cfae80" stroke-width="1"/>'
          '<line x1="120" y1="0" x2="120" y2="42" stroke="#cfae80" stroke-width="1"/></pattern></defs>',
          '<rect width="100%" height="100%" fill="#ffffff"/>']
    relleno_suelo = "url(#tablas)" if est.suelo.get("direccion") in ("x", "y") else "#f3efe8"
    sv.append(f'<rect x="{X(0):.1f}" y="{Y(est.A):.1f}" width="{est.L * px_m:.1f}" '
              f'height="{est.A * px_m:.1f}" fill="{relleno_suelo}"/>')
    for kind, capa, dt, st in d.g:
        col = COLOR[capa]
        da = ' stroke-dasharray="6 4"' if st.get("dashed") else ""
        sw = 1.6 if capa in ("A-MURO", "A-TABIQUE") else 1.1
        if kind == "line":
            (x0, y0), (x1, y1) = dt
            sv.append(f'<line x1="{X(x0):.1f}" y1="{Y(y0):.1f}" x2="{X(x1):.1f}" y2="{Y(y1):.1f}" '
                      f'stroke="{col}" stroke-width="{sw}"{da}/>')
        elif kind == "poly":
            pts, closed = dt
            p = " ".join(f"{X(x):.1f},{Y(y):.1f}" for x, y in pts)
            tag = "polygon" if closed else "polyline"
            sv.append(f'<{tag} points="{p}" fill="{st["fill"] or "none"}" stroke="{col}" '
                      f'stroke-width="{sw}"{da}/>')
        elif kind == "arc":
            (cx, cy), r, a0, a1 = dt
            span = (a1 - a0) % 360 or 360
            n = max(8, int(span / 5))
            p = " ".join(f"{X(cx + r * math.cos(math.radians(a0 + span * i / n))):.1f},"
                         f"{Y(cy + r * math.sin(math.radians(a0 + span * i / n))):.1f}" for i in range(n + 1))
            sv.append(f'<polyline points="{p}" fill="none" stroke="{col}" stroke-width="{sw}"{da}/>')
        elif kind == "circle":
            (cx, cy), r = dt
            sv.append(f'<circle cx="{X(cx):.1f}" cy="{Y(cy):.1f}" r="{r * px_m:.1f}" '
                      f'fill="{st["fill"] or "#ffffff"}" stroke="{col}" stroke-width="{sw}"/>')
        elif kind == "text":
            (x, y), h, s, r_ = dt
            tr = f' transform="rotate({-r_} {X(x):.1f} {Y(y):.1f})"' if r_ else ""
            sv.append(f'<text x="{X(x):.1f}" y="{Y(y):.1f}" font-size="{max(h * px_m * 1.35, 9):.1f}" '
                      f'fill="{col}" text-anchor="{st["anchor"]}" dominant-baseline="middle"{tr}>'
                      f'{s.replace("&", "&amp;").replace("<", "&lt;")}</text>')
    sv.append("</svg>")
    Path(ruta).write_text("\n".join(sv), encoding="utf-8")


def generar(est, base: Path):
    d = construir(est)
    dxf = base.with_name(base.name + "-planta.dxf")
    svg = base.with_name(base.name + "-planta.svg")
    a_dxf(d, dxf)
    a_svg(d, est, svg)
    return [dxf, svg]
