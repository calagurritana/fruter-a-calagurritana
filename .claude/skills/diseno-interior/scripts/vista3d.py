"""Vistas 3D orientativas (perspectiva, algoritmo del pintor) en SVG."""
import math
from pathlib import Path

import geometria as geo
from estancia import PAREDES, caja_de

sub = lambda a, b: (a[0] - b[0], a[1] - b[1], a[2] - b[2])
dot = lambda a, b: a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def norm(a):
    n = math.sqrt(dot(a, a))
    return (a[0] / n, a[1] / n, a[2] / n)


LUZ = norm((-0.45, -0.55, 0.70))
COLORES = {"pared": "#f4f1ea", "suelo": "#c9a57a", "junta": "#a7835a", "cabecero": "#cdbfa8",
           "base": "#bfae94", "colchon": "#f7f5f0", "nordico": "#9fb4c7", "almohada": "#ffffff",
           "armario": "#f1f1ee", "mueble": "#d9cbb5"}


def tono(col, n, amb=0.80):
    k = amb + (1 - amb) * max(0.0, dot(n, LUZ))
    h = col.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return f"rgb({min(255, int(r * k))},{min(255, int(g * k))},{min(255, int(b * k))})"


class Camara:
    def __init__(self, pos, objetivo, W=1400, H=960, fov=54):
        self.C = tuple(pos)
        f = norm(sub(objetivo, pos))
        r = norm(cross(f, (0, 0, 1)))
        self.f, self.r, self.u = f, r, cross(r, f)
        self.W, self.H = W, H
        self.k = (W / 2) / math.tan(math.radians(fov / 2))

    def prof(self, P):
        return dot(sub(P, self.C), self.f)

    def p(self, P):
        d = sub(P, self.C)
        z = dot(d, self.f)
        return (self.W / 2 + self.k * dot(d, self.r) / z, self.H / 2 - self.k * dot(d, self.u) / z)

    def ve(self, centro, n):
        return dot(sub(self.C, centro), n) > 0


def caras(x0, x1, y0, y1, z0, z1):
    return [
        ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1)),
        ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)),
        ([(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)], (0, 1, 0)),
        ([(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)], (-1, 0, 0)),
        ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0)),
    ]


def camaras_por_defecto(est):
    L, A, H = est.L, est.A, est.H
    return [
        {"pos": [0.68 * L, -1.10 * A, 0.90 * H], "objetivo": [0.50 * L, 0.57 * A, 0.34 * H],
         "ocultar": ["inf"], "titulo": "vista desde la pared inferior del plano"},
        {"pos": [1.32 * L, -0.52 * A, 0.92 * H], "objetivo": [0.38 * L, 0.60 * A, 0.30 * H],
         "ocultar": ["inf", "der"], "titulo": "vista desde la esquina inferior derecha del plano"},
    ]


def render(est, cam, ocultar, titulo, ruta):
    L, A, H = est.L, est.A, est.H
    svg = [f'<rect width="{cam.W}" height="{cam.H}" fill="#f2f0ec"/>']

    def poly(pts, col, n=None, stroke="#00000033", sw=0.8, plano=False):
        if any(cam.prof(P) <= 0.05 for P in pts):
            return
        q = " ".join(f"{x:.1f},{y:.1f}" for x, y in (cam.p(P) for P in pts))
        fill = col if plano or n is None else tono(col, n)
        svg.append(f'<polygon points="{q}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" '
                   f'stroke-linejoin="round"/>')

    def seg(a, b, col, sw=1.0):
        if cam.prof(a) <= 0.05 or cam.prof(b) <= 0.05:
            return
        (x0, y0), (x1, y1) = cam.p(a), cam.p(b)
        svg.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{col}" '
                   f'stroke-width="{sw}"/>')

    def pp(p, s, z, eps=0.0):
        """Punto sobre la cara interior de la pared p (s a lo largo, z altura), separado eps hacia dentro."""
        return {"izq": (eps, s, z), "der": (L - eps, s, z), "inf": (s, eps, z), "sup": (s, A - eps, z)}[p]

    NORM3 = {"izq": (1, 0, 0), "der": (-1, 0, 0), "inf": (0, 1, 0), "sup": (0, -1, 0)}

    # Suelo y juntas de las lamas
    poly([(0, 0, 0), (L, 0, 0), (L, A, 0), (0, A, 0)], COLORES["suelo"], (0, 0, 1))
    direc = est.suelo.get("direccion")
    if direc in ("x", "y"):
        ancho, largo = float(est.suelo.get("ancho_lama", 0.195)), float(est.suelo.get("largo_lama", 1.285))
        La, Lb = (L, A) if direc == "x" else (A, L)
        t, fila = 0.0, 0
        while t < Lb - 1e-6:
            t2 = min(Lb, t + ancho)
            P = (lambda a, b: (a, b, 0)) if direc == "x" else (lambda a, b: (b, a, 0))
            seg(P(0, t2), P(La, t2), COLORES["junta"], 0.7)
            a = -(fila * 0.43 % largo)
            while a < La:
                if a > 0:
                    seg(P(a, t), P(a, t2), COLORES["junta"], 0.6)
                a += largo
            t, fila = t2, fila + 1

    # Paredes visibles: cara interior, rodapié y huecos
    for p in PAREDES:
        if p in ocultar:
            continue
        n = NORM3[p]
        ln = est.largo(p)
        poly([pp(p, 0, 0), pp(p, ln, 0), pp(p, ln, H), pp(p, 0, H)], COLORES["pared"], n)
        puertas = sorted((h["s0"], h["s1"]) for h in est.huecos if h["pared"] == p and h["tipo"] == "puerta")
        cur = 0.0
        for a, b in puertas + [(ln, ln)]:
            if a - cur > 1e-6:
                poly([pp(p, cur, 0, 0.003), pp(p, a, 0, 0.003), pp(p, a, 0.07, 0.003), pp(p, cur, 0.07, 0.003)],
                     "#ffffff", n)
            cur = b
        for h in est.huecos:
            if h["pared"] != p:
                continue
            s0, s1, z0, z1 = h["s0"], h["s1"], h["z0"], h["z1"]
            if h["tipo"] == "puerta":
                poly([pp(p, s0 - 0.06, 0, .004), pp(p, s1 + 0.06, 0, .004), pp(p, s1 + 0.06, z1 + 0.06, .004),
                      pp(p, s0 - 0.06, z1 + 0.06, .004)], "#e3ded5", n)
                poly([pp(p, s0, 0, .006), pp(p, s1, 0, .006), pp(p, s1, z1, .006), pp(p, s0, z1, .006)],
                     "#fbfaf7", n)
                sj = s1 if h["bisagra"] == "inicio" else s0
                dirm = -1 if h["bisagra"] == "inicio" else 1
                seg(pp(p, sj + dirm * 0.08, 1.05, .008), pp(p, sj + dirm * 0.20, 1.05, .008), "#7d7d7d", 3)
            else:
                poly([pp(p, s0, z0, .004), pp(p, s1, z0, .004), pp(p, s1, z1, .004), pp(p, s0, z1, .004)],
                     "#d9d9d9", n)
                poly([pp(p, s0 + .05, z0 + .05, .006), pp(p, s1 - .05, z0 + .05, .006),
                      pp(p, s1 - .05, z1 - .05, .006), pp(p, s0 + .05, z1 - .05, .006)],
                     "#bfe0f5", plano=True, stroke="#8fb3c9")
                if s1 - s0 >= 0.8:
                    sm = (s0 + s1) / 2
                    seg(pp(p, sm, z0 + .05, .007), pp(p, sm, z1 - .05, .007), "#d9d9d9", 3)
                poly([pp(p, s0 - .03, z0, 0), pp(p, s1 + .03, z0, 0), pp(p, s1 + .03, z0, .05),
                      pp(p, s0 - .03, z0, .05)], "#e8e4dc", (0, 0, 1))
        for it in est.elec:
            if it["tipo"] == "luz" or it.get("pared") != p:
                continue
            s, z, k = float(it["pos"]), float(it["altura"]), 0.04
            poly([pp(p, s - k, z - k, .006), pp(p, s + k, z - k, .006), pp(p, s + k, z + k, .006),
                  pp(p, s - k, z + k, .006)], "#ffffff", n, stroke="#9a9a9a")

    # Muebles: grupos ordenados de lejos a cerca; dentro de cada grupo, orden fijo
    grupos = []
    for m in est.muebles:
        c = caja_de(m)
        centro = ((c["x0"] + c["x1"]) / 2, (c["y0"] + c["y1"]) / 2, c["z1"] / 2)
        if m["tipo"] == "cama":
            partes = [((x0, x1, y0, y1, z0, z1), m.get("colores", {}).get(nom, COLORES[nom]))
                      for nom, (x0, x1, y0, y1), z0, z1 in geo.partes_cama(m)]
        else:
            col = m.get("color", COLORES["armario" if m["tipo"] == "armario" else "mueble"])
            partes = [((c["x0"], c["x1"], c["y0"], c["y1"], 0.0, c["z1"]), col)]
        d = sub(centro, cam.C)
        grupos.append((dot(d, d), m, partes))
    for _, m, partes in sorted(grupos, key=lambda g: g[0], reverse=True):
        for box, col in partes:
            for pts, n in caras(*box):
                cen = tuple(sum(P[i] for P in pts) / 4 for i in range(3))
                if cam.ve(cen, n):
                    poly(pts, col, n)
        if m["tipo"] == "armario":
            Lf, F, g, nf = geo.marco_armario(m)
            n3 = (nf[0], nf[1], 0)
            fx, fy = g(Lf / 2, 0)
            if cam.ve((fx, fy, m["alto"] / 2), n3):
                def P(s, z):
                    x, y = g(s, 0)
                    return (x + nf[0] * 0.002, y + nf[1] * 0.002, z)
                hojas = geo.hojas_armario(m)
                cortes = sorted(set(round(v, 6) for h in hojas for v in h))[1:-1]
                for s in cortes:
                    seg(P(s, 0.02), P(s, m["alto"] - 0.02), "#b9b9b5", 1.2)
                for sh, so in hojas:
                    sm = so - 0.04 if so > sh else so + 0.04
                    seg(P(sm, 0.95), P(sm, 1.15), "#8a8a86", 2.5)

    svg.append(f'<rect x="0" y="0" width="{cam.W}" height="84" fill="#f2f0ec" opacity="0.9"/>')
    svg.append(f'<text x="24" y="40" font-family="Arial, sans-serif" font-size="22" fill="#333">'
               f'{est.nombre} {fmt(L)} x {fmt(A)} m · {titulo}</text>')
    svg.append('<text x="24" y="68" font-family="Arial, sans-serif" font-size="15" fill="#666">'
               'Vista orientativa generada por script: muros delanteros ocultos, sin techo.</text>')
    head = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{cam.W}" height="{cam.H}" '
            f'viewBox="0 0 {cam.W} {cam.H}">')
    Path(ruta).write_text("\n".join([head] + svg + ["</svg>"]), encoding="utf-8")


def fmt(v):
    return f"{v:.2f}".replace(".", ",")


def generar(est, base: Path):
    rutas = []
    for i, c in enumerate(est.d.get("camaras") or camaras_por_defecto(est), 1):
        cam = Camara(c["pos"], c["objetivo"], fov=c.get("fov", 54))
        ruta = base.with_name(f"{base.name}-3d-{i}.svg")
        render(est, cam, set(c.get("ocultar", [])), c.get("titulo", f"vista {i}"), ruta)
        rutas.append(ruta)
    return rutas
