#!/usr/bin/env python3
"""Presupuesto, certificación y plazo de obra a partir de un CSV de partidas.

Uso:
    python3 presupuesto.py partidas.csv [--gg 13] [--bi 6] [--iva 21]
        [--baja 0] [--retencion 5] [--horas-dia 8] [--inicio 2027-01-11]
        [--xlsx salida.xlsx] [--gantt]

Columnas del CSV (separador ',' o ';', UTF-8). Obligatorias:
    capitulo, codigo, ud, descripcion, medicion, precio
Opcionales:
    rendimiento     horas de cuadrilla por unidad (h/ud) para calcular plazo
    operarios       personas de la cuadrilla (por defecto 1)
    predecesoras    códigos separados por ';' o '|' (por defecto: la partida anterior)
    origen          medición ejecutada a origen (para certificar)
    anterior        medición ya certificada en certificaciones anteriores

Importes con redondeo a céntimos (ROUND_HALF_UP) partida a partida.
Los porcentajes de GG/BI de obra pública (RGLCAP art. 131) son 13-17 % y 6 %;
en obra privada son libres. Verifica el IVA aplicable a cada caso.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import math
import sys
from dataclasses import dataclass, field
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

CENT = Decimal("0.01")


def money(x: Decimal) -> Decimal:
    return x.quantize(CENT, rounding=ROUND_HALF_UP)


def num(text: str | None, default: str = "0") -> Decimal:
    """Convierte '1.234,56', '1234.56' o '1234,56' a Decimal."""
    t = (text or "").strip() or default
    if "," in t and "." in t:  # formato español con miles
        t = t.replace(".", "").replace(",", ".")
    else:
        t = t.replace(",", ".")
    return Decimal(t)


def fmt(x: Decimal, dec: int = 2) -> str:
    """Formato español: 1.234,56"""
    s = f"{x:,.{dec}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def fmt_q(x: Decimal) -> str:
    """Cantidad con los decimales necesarios (hasta 3), formato español."""
    return fmt(x, 3).rstrip("0").rstrip(",") if x % 1 else fmt(x, 0)


@dataclass
class Partida:
    capitulo: str
    codigo: str
    ud: str
    descripcion: str
    medicion: Decimal
    precio: Decimal
    rendimiento: Decimal | None = None
    operarios: int = 1
    predecesoras: list[str] = field(default_factory=list)
    origen: Decimal | None = None
    anterior: Decimal | None = None
    # calculados
    duracion: int = 0
    inicio: int = 0
    fin: int = 0
    holgura: int = 0

    @property
    def importe(self) -> Decimal:
        return money(self.medicion * self.precio)


def leer_csv(ruta: Path) -> list[Partida]:
    texto = ruta.read_text(encoding="utf-8-sig")
    dialecto = csv.Sniffer().sniff(texto.splitlines()[0], delimiters=",;")
    filas = list(csv.DictReader(texto.splitlines(), dialect=dialecto))
    obligatorias = {"capitulo", "codigo", "ud", "descripcion", "medicion", "precio"}
    faltan = obligatorias - set(filas[0].keys() if filas else [])
    if faltan:
        sys.exit(f"Faltan columnas obligatorias: {', '.join(sorted(faltan))}")
    partidas: list[Partida] = []
    for i, f in enumerate(filas):
        pred_txt = (f.get("predecesoras") or "").replace("|", ";")
        preds = [p.strip() for p in pred_txt.split(";") if p.strip()]
        if not pred_txt.strip() and i > 0:
            preds = [partidas[-1].codigo]  # secuencial por defecto
        partidas.append(Partida(
            capitulo=f["capitulo"].strip(),
            codigo=f["codigo"].strip(),
            ud=f["ud"].strip(),
            descripcion=f["descripcion"].strip(),
            medicion=num(f["medicion"]),
            precio=num(f["precio"]),
            rendimiento=num(f["rendimiento"]) if (f.get("rendimiento") or "").strip() else None,
            operarios=int(num(f.get("operarios"), "1")) or 1,
            predecesoras=preds,
            origen=num(f["origen"]) if (f.get("origen") or "").strip() else None,
            anterior=num(f["anterior"]) if (f.get("anterior") or "").strip() else None,
        ))
    codigos = [p.codigo for p in partidas]
    if len(codigos) != len(set(codigos)):
        sys.exit("Hay códigos de partida repetidos.")
    return partidas


# ---------------------------------------------------------------- presupuesto
def resumen_presupuesto(partidas, gg, bi, iva, baja):
    capitulos: dict[str, Decimal] = {}
    for p in partidas:
        capitulos[p.capitulo] = capitulos.get(p.capitulo, Decimal(0)) + p.importe
    pem = sum(capitulos.values(), Decimal(0))
    imp_gg = money(pem * gg / 100)
    imp_bi = money(pem * bi / 100)
    pec = pem + imp_gg + imp_bi
    imp_baja = money(pec * baja / 100)
    base = pec - imp_baja
    imp_iva = money(base * iva / 100)
    return {
        "capitulos": capitulos, "pem": pem, "gg": imp_gg, "bi": imp_bi,
        "pec": pec, "baja": imp_baja, "base": base, "iva": imp_iva,
        "total": base + imp_iva,
    }


# ---------------------------------------------------------------- certificación
def certificacion(partidas, gg, bi, iva, baja, retencion):
    if not any(p.origen is not None for p in partidas):
        return None
    filas = []
    tot_origen = tot_anterior = Decimal(0)
    for p in partidas:
        o = p.origen or Decimal(0)
        a = p.anterior or Decimal(0)
        if o > p.medicion:
            print(f"AVISO: {p.codigo} ejecutado a origen ({o}) supera la medición del proyecto "
                  f"({p.medicion}): posible exceso de medición o precio contradictorio.",
                  file=sys.stderr)
        imp_o, imp_a = money(o * p.precio), money(a * p.precio)
        filas.append((p, o, a, imp_o, imp_a, imp_o - imp_a))
        tot_origen += imp_o
        tot_anterior += imp_a

    def a_contrata(pem):
        pec = pem + money(pem * gg / 100) + money(pem * bi / 100)
        return pec - money(pec * baja / 100)

    origen_c, anterior_c = a_contrata(tot_origen), a_contrata(tot_anterior)
    actual = origen_c - anterior_c
    imp_iva = money(actual * iva / 100)
    imp_ret = money(actual * retencion / 100)
    return {
        "filas": filas, "pem_origen": tot_origen, "pem_anterior": tot_anterior,
        "origen": origen_c, "anterior": anterior_c, "actual": actual,
        "iva": imp_iva, "retencion": imp_ret, "liquido": actual + imp_iva - imp_ret,
    }


# ---------------------------------------------------------------- plazo (CPM)
def plazo(partidas, horas_dia: Decimal):
    con_rend = [p for p in partidas if p.rendimiento is not None]
    if not con_rend:
        return None
    por_codigo = {p.codigo: p for p in partidas}
    for p in partidas:
        for c in p.predecesoras:
            if c not in por_codigo:
                sys.exit(f"{p.codigo}: predecesora desconocida '{c}'")
        horas = p.medicion * (p.rendimiento or Decimal(0))
        p.duracion = math.ceil(horas / (p.operarios * horas_dia)) if horas > 0 else 0

    # orden topológico
    orden, estado = [], {}

    def visita(c):
        if estado.get(c) == 1:
            sys.exit(f"Ciclo en las predecesoras (partida {c}).")
        if estado.get(c) == 2:
            return
        estado[c] = 1
        for q in por_codigo[c].predecesoras:
            visita(q)
        estado[c] = 2
        orden.append(c)

    for p in partidas:
        visita(p.codigo)

    for c in orden:  # pasada hacia delante
        p = por_codigo[c]
        p.inicio = max((por_codigo[q].fin for q in p.predecesoras), default=0)
        p.fin = p.inicio + p.duracion
    total = max(p.fin for p in partidas)
    sucesoras = {c: [] for c in por_codigo}
    for p in partidas:
        for q in p.predecesoras:
            sucesoras[q].append(p.codigo)
    fin_tardio = {}
    for c in reversed(orden):  # pasada hacia atrás
        p = por_codigo[c]
        lf = min((fin_tardio[s] - por_codigo[s].duracion for s in sucesoras[c]), default=total)
        fin_tardio[c] = lf
        p.holgura = lf - p.fin
    critico = [c for c in orden if por_codigo[c].holgura == 0 and por_codigo[c].duracion > 0]
    return {"total": total, "critico": critico}


def dias_laborables(inicio: dt.date, n: int) -> dt.date:
    """Fecha tras n días laborables (lunes-viernes) desde inicio (inicio = día 0)."""
    d = inicio
    while d.weekday() >= 5:
        d += dt.timedelta(days=1)
    contados = 0
    while contados < n:
        d += dt.timedelta(days=1)
        if d.weekday() < 5:
            contados += 1
    return d


def gantt_mermaid(partidas, inicio: dt.date) -> str:
    lineas = ["```mermaid", "gantt", "  title Planificación de obra (días laborables)",
              "  dateFormat YYYY-MM-DD", "  axisFormat %d/%m", "  excludes weekends"]
    cap = None
    for p in partidas:
        if p.duracion == 0:
            continue
        if p.capitulo != cap:
            cap = p.capitulo
            lineas.append(f"  section {cap}")
        ini = dias_laborables(inicio, p.inicio)
        crit = "crit, " if p.holgura == 0 else ""
        nombre = p.descripcion[:40].replace(":", " ")
        lineas.append(f"  {p.codigo} {nombre} :{crit}{p.codigo.replace('.', '_')}, "
                      f"{ini.isoformat()}, {p.duracion}d")
    lineas.append("```")
    return "\n".join(lineas)


# ---------------------------------------------------------------- salida
def imprimir(partidas, r, cert, pl, args):
    print("# Presupuesto\n")
    print("| Capítulo | Importe (€) | % |\n|---|---:|---:|")
    for c, imp in r["capitulos"].items():
        pct = imp / r["pem"] * 100 if r["pem"] else Decimal(0)
        print(f"| {c} | {fmt(imp)} | {fmt(pct)} |")
    print(f"\n| Concepto | Importe (€) |\n|---|---:|")
    print(f"| **Presupuesto de ejecución material (PEM)** | **{fmt(r['pem'])}** |")
    print(f"| Gastos generales ({args.gg} %) | {fmt(r['gg'])} |")
    print(f"| Beneficio industrial ({args.bi} %) | {fmt(r['bi'])} |")
    print(f"| Presupuesto de ejecución por contrata | {fmt(r['pec'])} |")
    if args.baja:
        print(f"| Baja ({args.baja} %) | -{fmt(r['baja'])} |")
        print(f"| Base imponible | {fmt(r['base'])} |")
    print(f"| IVA ({args.iva} %) | {fmt(r['iva'])} |")
    print(f"| **TOTAL** | **{fmt(r['total'])}** |")

    if cert:
        print("\n# Certificación\n")
        print("| Código | Ud | Med. origen | Med. anterior | Importe actual (€) |\n|---|---|---:|---:|---:|")
        for p, o, a, _, _, act in cert["filas"]:
            if o or a:
                print(f"| {p.codigo} | {p.ud} | {fmt_q(o)} | {fmt_q(a)} | {fmt(act)} |")
        print(f"\n| Concepto | Importe (€) |\n|---|---:|")
        print(f"| PEM a origen | {fmt(cert['pem_origen'])} |")
        print(f"| A contrata a origen (con GG, BI y baja) | {fmt(cert['origen'])} |")
        print(f"| A deducir: certificado anterior | -{fmt(cert['anterior'])} |")
        print(f"| **Certificación actual (base)** | **{fmt(cert['actual'])}** |")
        print(f"| IVA ({args.iva} %) | {fmt(cert['iva'])} |")
        print(f"| Retención de garantía ({args.retencion} %) | -{fmt(cert['retencion'])} |")
        print(f"| **Líquido a percibir** | **{fmt(cert['liquido'])}** |")
        avance = cert["pem_origen"] / r["pem"] * 100 if r["pem"] else Decimal(0)
        print(f"\nAvance económico a origen: {fmt(avance, 1)} % del PEM.")

    if pl:
        print("\n# Plazo\n")
        print("| Código | Duración (días lab.) | Inicio | Fin | Holgura |\n|---|---:|---:|---:|---:|")
        for p in partidas:
            print(f"| {p.codigo} | {p.duracion} | {p.inicio} | {p.fin} | {p.holgura} |")
        meses = math.ceil(pl["total"] / 21)
        print(f"\nPlazo total: **{pl['total']} días laborables** "
              f"(≈ {meses} {'mes' if meses == 1 else 'meses'} de 21 días laborables).")
        print(f"Camino crítico: {' → '.join(pl['critico'])}")
        print("Plazo SIN reserva de riesgo: añade margen por clima, suministros, inspecciones y festivos.")
        if args.gantt:
            inicio = dt.date.fromisoformat(args.inicio) if args.inicio else dt.date.today()
            print("\n" + gantt_mermaid(partidas, inicio))


def exportar_xlsx(ruta, partidas, r, cert, pl, args):
    from openpyxl import Workbook
    from openpyxl.styles import Font

    eur = '#,##0.00 "€"'
    wb = Workbook()
    ws = wb.active
    ws.title = "Presupuesto"
    ws.append(["Capítulo", "Código", "Ud", "Descripción", "Medición", "Precio (€)", "Importe (€)"])
    for c in ws[1]:
        c.font = Font(bold=True)
    for p in partidas:
        ws.append([p.capitulo, p.codigo, p.ud, p.descripcion, float(p.medicion),
                   float(p.precio), float(p.importe)])
        ws.cell(ws.max_row, 6).number_format = eur
        ws.cell(ws.max_row, 7).number_format = eur
    for col, w in zip("ABCDEFG", (22, 10, 6, 60, 12, 12, 14)):
        ws.column_dimensions[col].width = w

    rs = wb.create_sheet("Resumen")
    rs.append(["Concepto", "Importe (€)"])
    for c, imp in r["capitulos"].items():
        rs.append([c, float(imp)])
    for etiqueta, clave in (("PEM", "pem"), (f"GG {args.gg} %", "gg"), (f"BI {args.bi} %", "bi"),
                            ("PEC", "pec"), (f"Baja {args.baja} %", "baja"), ("Base imponible", "base"),
                            (f"IVA {args.iva} %", "iva"), ("TOTAL", "total")):
        rs.append([etiqueta, float(r[clave])])
    for fila in rs.iter_rows(min_row=2, min_col=2, max_col=2):
        fila[0].number_format = eur
    rs.column_dimensions["A"].width = 30
    rs.column_dimensions["B"].width = 16

    if cert:
        cs = wb.create_sheet("Certificación")
        cs.append(["Código", "Ud", "Precio", "Med. origen", "Med. anterior",
                   "Imp. origen", "Imp. anterior", "Imp. actual"])
        for p, o, a, io, ia, act in cert["filas"]:
            cs.append([p.codigo, p.ud, float(p.precio), float(o), float(a),
                       float(io), float(ia), float(act)])
        cs.append([])
        for etiqueta, clave in (("A contrata a origen", "origen"), ("Anterior", "anterior"),
                                ("Actual (base)", "actual"), ("IVA", "iva"),
                                ("Retención", "retencion"), ("Líquido", "liquido")):
            cs.append([etiqueta, None, None, None, None, None, None, float(cert[clave])])

    if pl:
        ps = wb.create_sheet("Plazo")
        ps.append(["Código", "Descripción", "Predecesoras", "Duración", "Inicio", "Fin", "Holgura", "Crítica"])
        for p in partidas:
            ps.append([p.codigo, p.descripcion, ";".join(p.predecesoras), p.duracion,
                       p.inicio, p.fin, p.holgura, "sí" if p.holgura == 0 and p.duracion else ""])
    wb.save(ruta)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("csv", type=Path)
    ap.add_argument("--gg", type=Decimal, default=Decimal("13"), help="gastos generales %% (def. 13)")
    ap.add_argument("--bi", type=Decimal, default=Decimal("6"), help="beneficio industrial %% (def. 6)")
    ap.add_argument("--iva", type=Decimal, default=Decimal("21"), help="IVA %% (def. 21)")
    ap.add_argument("--baja", type=Decimal, default=Decimal("0"), help="baja de adjudicación %%")
    ap.add_argument("--retencion", type=Decimal, default=Decimal("5"), help="retención de garantía %%")
    ap.add_argument("--horas-dia", type=Decimal, default=Decimal("8"))
    ap.add_argument("--inicio", help="fecha de inicio AAAA-MM-DD (para el Gantt)")
    ap.add_argument("--xlsx", type=Path, help="exportar a Excel")
    ap.add_argument("--gantt", action="store_true", help="imprimir diagrama Gantt en Mermaid")
    args = ap.parse_args()

    partidas = leer_csv(args.csv)
    r = resumen_presupuesto(partidas, args.gg, args.bi, args.iva, args.baja)
    cert = certificacion(partidas, args.gg, args.bi, args.iva, args.baja, args.retencion)
    pl = plazo(partidas, args.horas_dia)
    imprimir(partidas, r, cert, pl, args)
    if args.xlsx:
        exportar_xlsx(args.xlsx, partidas, r, cert, pl, args)
        print(f"\nExcel guardado en {args.xlsx}")


if __name__ == "__main__":
    main()
