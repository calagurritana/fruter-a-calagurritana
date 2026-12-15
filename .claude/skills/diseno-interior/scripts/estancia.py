#!/usr/bin/env python3
"""Plano amueblado, vistas 3D y presupuesto de una estancia a partir de un JSON.

Uso:
    python3 estancia.py estancia.json [--salida DIR] [--png] [--sin-excel]

Genera en DIR (por defecto, junto al JSON):
    <archivo>-planta.dxf        plano en DXF R12, unidades en milímetros, capas de AutoCAD
    <archivo>-planta.svg        vista del plano
    <archivo>-3d-1.svg, -3d-2.svg   vistas 3D orientativas
    <archivo>-presupuesto.xlsx  presupuesto con fórmulas, precios, tiendas y enlaces
    (con --png, también los PNG; necesita node y playwright)

El formato del JSON está en ../referencia-json.md y hay un ejemplo en ../ejemplos/.
Todo se calcula en metros; el DXF se escribe en milímetros.
"""
from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
import sys
from decimal import Decimal as D, ROUND_HALF_UP
from pathlib import Path

PAREDES = ("izq", "der", "inf", "sup")
NORMAL = {"izq": (1.0, 0.0), "der": (-1.0, 0.0), "inf": (0.0, 1.0), "sup": (0.0, -1.0)}
EJE = {"izq": (0.0, 1.0), "der": (0.0, 1.0), "inf": (1.0, 0.0), "sup": (1.0, 0.0)}


class ErrorDatos(Exception):
    pass


def es(x, dec=2):
    v = D(str(x)).quantize(D(10) ** -dec, ROUND_HALF_UP)
    if v == 0:
        v = abs(v)
    s = f"{v:,.{dec}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def caja_de(m):
    return dict(x0=m["x0"], x1=m["x0"] + m["dx"], y0=m["y0"], y1=m["y0"] + m["dy"], z0=0.0, z1=m["alto"])


class Estancia:
    def __init__(self, d: dict):
        self.d = d
        try:
            e = d["estancia"]
            self.L, self.A, self.H = (float(e[k]) for k in ("largo", "ancho", "altura"))
        except KeyError as k:
            raise ErrorDatos(f"falta estancia.{k.args[0]} (largo, ancho y altura son obligatorios)")
        self.nombre = d.get("nombre", "Estancia")
        self.archivo = d.get("archivo", "estancia")
        mu = d.get("muros", {})
        self.fachadas = set(mu.get("fachada_en", []))
        self.esp = {p: float(mu.get("fachada" if p in self.fachadas else "tabique", 0.10)) for p in PAREDES}
        self.huecos = [self._hueco(h, i) for i, h in enumerate(d.get("huecos", []))]
        self.muebles = [self._mueble(m, i) for i, m in enumerate(d.get("muebles", []))]
        self.elec = d.get("electricidad", [])
        self.suelo = d.get("suelo", {})
        self.supuestos = d.get("supuestos", [])
        self.avisos: list[str] = []
        self._validar()

    # ---------------------------------------------------------------- datos
    def largo(self, p):
        return self.L if p in ("inf", "sup") else self.A

    def punto(self, p, s):
        return {"izq": (0.0, s), "der": (self.L, s), "inf": (s, 0.0), "sup": (s, self.A)}[p]

    def _hueco(self, h, i):
        tipo, p = h.get("tipo"), h.get("pared")
        if tipo not in ("puerta", "ventana") or p not in PAREDES:
            raise ErrorDatos(f"huecos[{i}]: tipo debe ser puerta|ventana y pared izq|der|inf|sup")
        for k in ("ancho", "alto"):
            if k not in h:
                raise ErrorDatos(f"huecos[{i}]: falta '{k}'")
        w = float(h["ancho"])
        if "centro" in h:
            s0 = float(h["centro"]) - w / 2
        elif "desde" in h:
            s0 = float(h["desde"])
        else:
            raise ErrorDatos(f"huecos[{i}]: indica 'centro' o 'desde' (posición a lo largo de la pared)")
        if tipo == "ventana" and "antepecho" not in h:
            raise ErrorDatos(f"huecos[{i}]: la ventana necesita 'antepecho' (altura del alféizar)")
        z0 = float(h.get("antepecho", 0.0)) if tipo == "ventana" else 0.0
        return dict(tipo=tipo, pared=p, s0=s0, s1=s0 + w, ancho=w, alto=float(h["alto"]), z0=z0,
                    z1=z0 + float(h["alto"]), bisagra=h.get("bisagra", "inicio"),
                    nombre=h.get("nombre", ("P " if tipo == "puerta" else "V ")
                                  + f"{round(w * 100)}x{round(float(h['alto']) * 100)}"))

    def _mueble(self, m, i):
        for k in ("tipo", "x0", "y0", "dx", "dy", "alto"):
            if k not in m:
                raise ErrorDatos(f"muebles[{i}]: falta '{k}'")
        m = dict(m)
        for k in ("x0", "y0", "dx", "dy", "alto"):
            m[k] = float(m[k])
        if m["tipo"] == "cama" and m.get("cabecero") not in PAREDES:
            raise ErrorDatos(f"muebles[{i}]: la cama necesita 'cabecero' (izq|der|inf|sup: lado de la caja)")
        if m["tipo"] == "armario" and m.get("frente") not in PAREDES:
            raise ErrorDatos(f"muebles[{i}]: el armario necesita 'frente' (izq|der|inf|sup: lado de las puertas)")
        m.setdefault("nombre", m["tipo"].upper())
        return m

    # ----------------------------------------------------------- validación
    def _validar(self):
        eps = 1e-6
        for h in self.huecos:
            if h["s0"] < -eps or h["s1"] > self.largo(h["pared"]) + eps:
                raise ErrorDatos(f"{h['nombre']} se sale de la pared {h['pared']}")
            if h["z1"] > self.H + eps:
                raise ErrorDatos(f"{h['nombre']} es más alto que la estancia")
        for p in PAREDES:
            hs = sorted((h for h in self.huecos if h["pared"] == p), key=lambda h: h["s0"])
            for a, b in zip(hs, hs[1:]):
                if b["s0"] < a["s1"] - eps:
                    raise ErrorDatos(f"{a['nombre']} y {b['nombre']} se solapan en la pared {p}")
        for m in self.muebles:
            c = caja_de(m)
            if c["x0"] < -eps or c["y0"] < -eps or c["x1"] > self.L + eps or c["y1"] > self.A + eps:
                raise ErrorDatos(f"{m['nombre']} se sale de la estancia")
            if c["z1"] > self.H + eps:
                raise ErrorDatos(f"{m['nombre']} es más alto que la estancia")
        for i, a in enumerate(self.muebles):
            for b in self.muebles[i + 1:]:
                ca, cb = caja_de(a), caja_de(b)
                if ca["x0"] < cb["x1"] - eps and cb["x0"] < ca["x1"] - eps and \
                   ca["y0"] < cb["y1"] - eps and cb["y0"] < ca["y1"] - eps:
                    self.avisos.append(f"{a['nombre']} y {b['nombre']} se solapan en planta")
        for h in self.puertas():
            for nombre, margen in self.margenes_puerta(h):
                if margen < -eps:
                    self.avisos.append(f"{nombre} invade el barrido de {h['nombre']} ({es(-margen)} m)")

    def margenes_puerta(self, h):
        """Margen (m) entre el barrido de la hoja y cada mueble situado delante de la puerta."""
        eps = 1e-6
        hx, hy = h["bisagra_xy"]
        nx, ny = NORMAL[h["pared"]]
        jx, jy = h["jamba_xy"][0] - hx, h["jamba_xy"][1] - hy
        out = []
        for m in self.muebles:
            c = caja_de(m)
            px, py = min(max(hx, c["x0"]), c["x1"]), min(max(hy, c["y0"]), c["y1"])
            if (px - hx) * nx + (py - hy) * ny > eps and (px - hx) * jx + (py - hy) * jy > -eps:
                out.append((m["nombre"], math.hypot(px - hx, py - hy) - h["ancho"]))
        return out

    def puertas(self):
        out = []
        for h in self.huecos:
            if h["tipo"] != "puerta":
                continue
            p = h["pared"]
            s_b, s_j = (h["s0"], h["s1"]) if h["bisagra"] == "inicio" else (h["s1"], h["s0"])
            out.append(dict(h, bisagra_xy=self.punto(p, s_b), jamba_xy=self.punto(p, s_j), s_bis=s_b, s_jam=s_j))
        return out

    # ------------------------------------------------------------ mediciones
    def mediciones(self):
        L, A, H = (D(str(v)) for v in (self.L, self.A, self.H))
        sup, per = L * A, 2 * (L + A)
        hv = sum((D(str(h["ancho"])) * D(str(h["alto"])) for h in self.huecos if h["tipo"] == "ventana"), D(0))
        hp = sum((D(str(h["ancho"])) * D(str(h["alto"])) for h in self.huecos if h["tipo"] == "puerta"), D(0))
        wp = sum((D(str(h["ancho"])) for h in self.huecos if h["tipo"] == "puerta"), D(0))
        neto = per * H - hv - hp
        return {"sup_util": sup, "perimetro": per, "volumen": sup * H, "paredes_bruto": per * H,
                "huecos_ventana": hv, "huecos_puerta": hp, "paredes_neto": neto, "techo": sup,
                "pintura_total": neto + sup, "rodapie_m": per - wp,
                "ratio_ventana": (hv / sup * 100) if sup else D(0)}

    def holguras(self):
        out = []
        for m in self.muebles:
            c = caja_de(m)
            out.append((m["nombre"], {"izq": c["x0"], "der": self.L - c["x1"],
                                      "inf": c["y0"], "sup": self.A - c["y1"]}))
        return out


def svg_a_png(svg: Path, png: Path, escala=2) -> bool:
    js = Path(__file__).with_name("svg2png.js")
    if not shutil.which("node"):
        return False
    r = subprocess.run(["node", str(js), str(svg), str(png), str(escala)], capture_output=True, text=True)
    return r.returncode == 0


def main():
    ap = argparse.ArgumentParser(description="Plano, 3D y presupuesto de una estancia desde un JSON")
    ap.add_argument("json", type=Path)
    ap.add_argument("--salida", type=Path)
    ap.add_argument("--png", action="store_true", help="exportar también PNG (node + playwright)")
    ap.add_argument("--sin-excel", action="store_true")
    a = ap.parse_args()

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import estancia as modulo        # los demás módulos usan esta copia de ErrorDatos
    import plano
    import vista3d
    errores = (ErrorDatos, modulo.ErrorDatos, json.JSONDecodeError)

    try:
        est = Estancia(json.loads(a.json.read_text(encoding="utf-8")))
        if est.d.get("presupuesto") and not a.sin_excel:
            import presupuesto_xlsx
            presupuesto_xlsx.totales(est)          # valida partidas, mediciones y parámetros
    except errores as e:
        sys.exit(f"ERROR en {a.json}: {e}")
    out = a.salida or a.json.resolve().parent
    out.mkdir(parents=True, exist_ok=True)
    base = out / est.archivo

    archivos = plano.generar(est, base)
    archivos += vista3d.generar(est, base)
    if not a.sin_excel and est.d.get("presupuesto"):
        archivos.append(presupuesto_xlsx.generar(est, base))
    if a.png:
        for f in [f for f in archivos if f.suffix == ".svg"]:
            png = f.with_suffix(".png")
            if svg_a_png(f, png):
                archivos.append(png)
            else:
                print(f"Aviso: no se pudo exportar {png.name} (falta node o playwright)")

    m = est.mediciones()
    print(f"# {est.nombre}")
    print(f"Superficie útil {es(m['sup_util'])} m² · perímetro {es(m['perimetro'])} m · "
          f"volumen {es(m['volumen'])} m³")
    print(f"Paredes netas {es(m['paredes_neto'])} m² · a pintar (paredes + techo) {es(m['pintura_total'])} m² · "
          f"rodapié {es(m['rodapie_m'])} m · ventana/superficie {es(m['ratio_ventana'], 1)} %")
    for nombre, hol in est.holguras():
        print(f"Holguras de {nombre} a las paredes: " + ", ".join(f"{k} {es(v)} m" for k, v in hol.items()))
    for h in est.puertas():
        for nombre, margen in est.margenes_puerta(h):
            print(f"Margen entre el barrido de {h['nombre']} y {nombre}: {es(margen)} m")
    for av in est.avisos:
        print(f"AVISO: {av}")
    if est.d.get("presupuesto") and not a.sin_excel:
        import presupuesto_xlsx
        r = presupuesto_xlsx.totales(est)
        print("Presupuesto (calculado en Python; el Excel lo recalcula con fórmulas):")
        for cap, v in r["capitulos"].items():
            print(f"  {cap}: {es(v)} €")
        print(f"  Imprevistos: {es(r['imprevistos'])} € · TOTAL: {es(r['total'])} € · "
              f"partidas sin precio: {r['sin_precio']}")
    print("Archivos:")
    for f in archivos:
        print(f"  {f}")


if __name__ == "__main__":
    main()
