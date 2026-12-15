"""Geometría común del plano y la vista 3D: camas, armarios y arcos."""
import math


def marco_cama(m):
    """Sistema local de la cama: u = ancho, v = desde los pies hacia el cabecero.

    Devuelve (W, Lb, f) con f(u0, u1, v0, v1) -> (x0, x1, y0, y1) en planta.
    """
    x0, y0, dx, dy, cab = m["x0"], m["y0"], m["dx"], m["dy"], m["cabecero"]
    W, Lb = (dx, dy) if cab in ("sup", "inf") else (dy, dx)

    def f(u0, u1, v0, v1):
        if cab == "sup":
            return (x0 + u0, x0 + u1, y0 + v0, y0 + v1)
        if cab == "inf":
            return (x0 + u0, x0 + u1, y0 + dy - v1, y0 + dy - v0)
        if cab == "der":
            return (x0 + v0, x0 + v1, y0 + u0, y0 + u1)
        return (x0 + dx - v1, x0 + dx - v0, y0 + u0, y0 + u1)       # izq
    return W, Lb, f


def partes_cama(m):
    """Cajas de la cama: lista de (nombre, (x0, x1, y0, y1), z0, z1) en orden de dibujo."""
    W, Lb, f = marco_cama(m)
    h = m["alto"]
    hc = float(m.get("alto_cabecero", h))
    ec = 0.06                                   # grosor del cabecero
    gc = float(m.get("grosor_colchon", 0.22))
    aw = min(0.56, (W - 0.20) / 2)
    g = 0.04
    vc = Lb - ec
    partes = [
        ("cabecero", f(0, W, vc, Lb), 0.0, hc),
        ("base", f(0, W, 0, vc), 0.0, h),
        ("colchon", f(0.03, W - 0.03, 0.02, vc), h, h + gc),
        ("nordico", f(-0.03, W + 0.03, -0.03, 0.72 * Lb), h + gc - 0.10, h + gc + 0.05),
    ]
    za, zb = h + gc, h + gc + 0.12
    if W < 1.20:                                # cama individual: una almohada centrada
        a1 = min(0.60, W - 0.20)
        partes.append(("almohada", f(W / 2 - a1 / 2, W / 2 + a1 / 2, vc - 0.42, vc - 0.06), za, zb))
    else:
        partes.append(("almohada", f(W / 2 - g / 2 - aw, W / 2 - g / 2, vc - 0.42, vc - 0.06), za, zb))
        partes.append(("almohada", f(W / 2 + g / 2, W / 2 + g / 2 + aw, vc - 0.42, vc - 0.06), za, zb))
    return partes


def embozo_cama(m):
    """Segmento en planta de la línea del embozo (borde del nórdico)."""
    W, Lb, f = marco_cama(m)
    x0, x1, y0, y1 = f(0, W, 0.72 * Lb, 0.72 * Lb)
    return (x0, y0), (x1, y1)


def marco_armario(m):
    """Sistema local del armario: s a lo largo del frente, t = fondo hacia dentro.

    Devuelve (Lf, F, g, nf) con g(s, t) -> (x, y) y nf la normal exterior del frente.
    """
    x0, y0, dx, dy, fr = m["x0"], m["y0"], m["dx"], m["dy"], m["frente"]
    if fr == "der":
        return dy, dx, (lambda s, t: (x0 + dx - t, y0 + s)), (1.0, 0.0)
    if fr == "izq":
        return dy, dx, (lambda s, t: (x0 + t, y0 + s)), (-1.0, 0.0)
    if fr == "sup":
        return dx, dy, (lambda s, t: (x0 + s, y0 + dy - t)), (0.0, 1.0)
    return dx, dy, (lambda s, t: (x0 + s, y0 + t)), (0.0, -1.0)       # inf


def hojas_armario(m):
    """Hojas del armario: lista de (s_bisagra, s_otro_extremo)."""
    Lf, _, _, _ = marco_armario(m)
    n = int(m.get("puertas", 2))
    w = Lf / n
    hojas = []
    for i in range(n):
        a, b = i * w, (i + 1) * w
        hojas.append((a, b) if i < n / 2 else (b, a))
    return hojas


def arco_cuarto(c, pa, pb):
    """Ángulos (a0, a1) en grados para el arco de 90° de pa a pb con centro c, en sentido antihorario."""
    aa = math.degrees(math.atan2(pa[1] - c[1], pa[0] - c[0]))
    ab = math.degrees(math.atan2(pb[1] - c[1], pb[0] - c[0]))
    if abs(((ab - aa) % 360) - 90) < 1e-6:
        return aa % 360, ab % 360
    return ab % 360, aa % 360
