#!/usr/bin/env python3
"""Calculadora de intereses de demora en facturas a administraciones públicas.

Aplica:
  - art. 198.4 y 210.4 LCSP (30 días para la conformidad + 30 días para pagar;
    si la factura se registró más de 30 días después de la entrega, el devengo
    empieza 30 días después del registro),
  - art. 7 Ley 3/2004 (tipo BCE + 8 puntos, por semestres),
  - art. 8 Ley 3/2004 (40 € por factura como compensación por costes de cobro).

Uso:
  # Una factura (si no se indica --pago, calcula hasta hoy)
  python3 intereses_demora.py --total 2450.80 --entrega 2026-03-10 \
      --registro 2026-03-20 [--conformidad 2026-04-02] [--pago 2026-07-15]

  # Todas las facturas del registro y un informe en Markdown para el expediente
  python3 intereses_demora.py --csv asesoria/privado/registro-facturas.csv \
      --informe asesoria/privado/informe-intereses.md

Opciones de base: por defecto se calcula sobre el total con IVA (criterio
mayoritario de los tribunales). Con --base-sin-iva se usa la base imponible.

Los tipos de cada semestre se leen de tipos_demora.csv (mismo directorio).
Revísalos: los marcados como "derivado" o "verificar" deben confirmarse en el
BOE antes de presentar una reclamación.
"""

from __future__ import annotations

import argparse
import csv
import sys
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path

DIR = Path(__file__).resolve().parent
TIPOS_CSV = DIR / "tipos_demora.csv"
COSTES_COBRO = 40.00
PLAZO_CONFORMIDAD = 30
PLAZO_PAGO = 30
PLAZO_REGISTRO = 30


# --------------------------------------------------------------------------- #
# Utilidades
# --------------------------------------------------------------------------- #
def fecha(texto: str | None) -> date | None:
    """Acepta aaaa-mm-dd o dd/mm/aaaa. Devuelve None si está vacío."""
    if texto is None:
        return None
    texto = texto.strip()
    if not texto:
        return None
    if "/" in texto:
        d, m, a = texto.split("/")
        return date(int(a), int(m), int(d))
    return date.fromisoformat(texto)


def euros(valor: float) -> str:
    """Formato español: 1.234,56 €."""
    s = f"{valor:,.2f}"
    s = s.replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{s} €"


def fes(d: date | None) -> str:
    return d.strftime("%d/%m/%Y") if d else "—"


def numero(texto: str | None) -> float | None:
    if texto is None or not str(texto).strip():
        return None
    t = str(texto).strip().replace("€", "").replace(" ", "")
    if "," in t:  # formato español 1.234,56
        t = t.replace(".", "").replace(",", ".")
    return float(t)


# --------------------------------------------------------------------------- #
# Tipos de interés por semestre
# --------------------------------------------------------------------------- #
@dataclass
class Tipo:
    inicio: date
    porcentaje: float
    fuente: str


def cargar_tipos(ruta: Path = TIPOS_CSV) -> list[Tipo]:
    tipos: list[Tipo] = []
    with ruta.open(encoding="utf-8") as f:
        for fila in csv.DictReader(f):
            tipos.append(
                Tipo(
                    inicio=fecha(fila["inicio_semestre"]),
                    porcentaje=float(fila["tipo_porcentaje"]),
                    fuente=fila.get("fuente", ""),
                )
            )
    tipos.sort(key=lambda t: t.inicio)
    return tipos


def inicio_semestre(d: date) -> date:
    return date(d.year, 1 if d.month <= 6 else 7, 1)


def siguiente_semestre(d: date) -> date:
    return date(d.year, 7, 1) if d.month <= 6 else date(d.year + 1, 1, 1)


def tipo_para(d: date, tipos: list[Tipo]) -> Tipo:
    sem = inicio_semestre(d)
    for t in tipos:
        if t.inicio == sem:
            return t
    raise LookupError(
        f"Falta el tipo de interés del semestre que empieza el {fes(sem)} "
        f"en {TIPOS_CSV.name}. Añádelo (BOE, Resolución del Tesoro)."
    )


# --------------------------------------------------------------------------- #
# Cálculo
# --------------------------------------------------------------------------- #
@dataclass
class Tramo:
    desde: date
    hasta: date
    dias: int
    tipo: Tipo
    interes: float


@dataclass
class Resultado:
    vencimiento: date
    regla: str
    hasta: date
    pagada: bool
    dias: int
    tramos: list[Tramo] = field(default_factory=list)
    base_calculo: float = 0.0
    intereses: float = 0.0
    costes_cobro: float = 0.0
    avisos: list[str] = field(default_factory=list)

    @property
    def total_reclamable(self) -> float:
        return self.intereses + self.costes_cobro


def calcular_vencimiento(
    entrega: date, registro: date | None, conformidad: date | None
) -> tuple[date, str, list[str]]:
    avisos: list[str] = []
    if registro is None:
        avisos.append(
            "Sin fecha de registro de la factura: se supone presentada en plazo. "
            "Sin justificante de registro no se pueden reclamar intereses."
        )
        registro = entrega
    limite_registro = entrega + timedelta(days=PLAZO_REGISTRO)
    if registro > limite_registro:
        venc = registro + timedelta(days=PLAZO_PAGO)
        regla = (
            "Factura registrada más de 30 días después de la entrega: el devengo "
            "empieza 30 días después del registro (art. 198.4 LCSP, último párrafo)."
        )
        return venc, regla, avisos
    limite_conformidad = entrega + timedelta(days=PLAZO_CONFORMIDAD)
    if conformidad and conformidad <= limite_conformidad:
        venc = conformidad + timedelta(days=PLAZO_PAGO)
        regla = "Conformidad en plazo: vencimiento = conformidad + 30 días (art. 198.4 LCSP)."
    else:
        venc = limite_conformidad + timedelta(days=PLAZO_PAGO)
        regla = (
            "Vencimiento = entrega + 30 días (conformidad, art. 210.4) + 30 días "
            "(pago, art. 198.4 LCSP)."
        )
        if conformidad and conformidad > limite_conformidad:
            regla += " La conformidad tardía no retrasa el vencimiento."
    return venc, regla, avisos


def calcular(
    total: float,
    entrega: date,
    registro: date | None = None,
    conformidad: date | None = None,
    pago: date | None = None,
    base_imponible: float | None = None,
    base_sin_iva: bool = False,
    tipos: list[Tipo] | None = None,
    hoy: date | None = None,
) -> Resultado:
    tipos = tipos if tipos is not None else cargar_tipos()
    hoy = hoy or date.today()
    venc, regla, avisos = calcular_vencimiento(entrega, registro, conformidad)
    hasta = pago or hoy
    base = total
    if base_sin_iva:
        if base_imponible is None:
            avisos.append("Se pidió base sin IVA pero no hay base imponible: se usa el total.")
        else:
            base = base_imponible
    res = Resultado(
        vencimiento=venc,
        regla=regla,
        hasta=hasta,
        pagada=pago is not None,
        dias=max(0, (hasta - venc).days),
        base_calculo=base,
        avisos=avisos,
    )
    if res.dias == 0:
        return res

    # Los intereses corren desde el día siguiente al vencimiento hasta el día
    # del pago (incluido). Se reparten por semestres.
    cursor = venc + timedelta(days=1)
    while cursor <= hasta:
        fin_sem = siguiente_semestre(cursor) - timedelta(days=1)
        fin = min(fin_sem, hasta)
        dias = (fin - cursor).days + 1
        t = tipo_para(cursor, tipos)
        interes = base * (t.porcentaje / 100) * dias / 365
        if "verificar" in t.fuente.lower() or "confirmar" in t.fuente.lower():
            aviso = f"Tipo del semestre {fes(t.inicio)} pendiente de confirmar en el BOE."
            if aviso not in res.avisos:
                res.avisos.append(aviso)
        res.tramos.append(Tramo(cursor, fin, dias, t, interes))
        cursor = fin + timedelta(days=1)
    res.intereses = round(sum(t.interes for t in res.tramos), 2)
    res.costes_cobro = COSTES_COBRO
    return res


# --------------------------------------------------------------------------- #
# Salida
# --------------------------------------------------------------------------- #
def informe_factura(etiqueta: str, total: float, entrega: date, registro: date | None,
                    conformidad: date | None, r: Resultado) -> str:
    lineas = [
        f"### {etiqueta}",
        "",
        f"- Importe de la factura (IVA incluido): **{euros(total)}**",
        f"- Base de cálculo de intereses: {euros(r.base_calculo)}",
        f"- Entrega: {fes(entrega)} · Registro factura: {fes(registro)} · "
        f"Conformidad: {fes(conformidad)}",
        f"- **Vencimiento del plazo de pago: {fes(r.vencimiento)}**",
        f"  - {r.regla}",
        f"- {'Pagada el' if r.pagada else 'Calculado hasta (sin pagar)'}: {fes(r.hasta)}",
        f"- Días de retraso: **{r.dias}**",
    ]
    if r.tramos:
        lineas += [
            "",
            "| Desde | Hasta | Días | Tipo | Interés |",
            "|---|---|---:|---:|---:|",
        ]
        for t in r.tramos:
            lineas.append(
                f"| {fes(t.desde)} | {fes(t.hasta)} | {t.dias} | "
                f"{t.tipo.porcentaje:.2f} % | {euros(t.interes)} |".replace(".", ",", 1)
            )
        lineas += [
            "",
            f"- Intereses de demora (art. 7 Ley 3/2004): **{euros(r.intereses)}**",
            f"- Compensación costes de cobro (art. 8 Ley 3/2004): **{euros(r.costes_cobro)}**",
            f"- **Total reclamable además del principal: {euros(r.total_reclamable)}**",
        ]
    else:
        lineas.append("- Sin retraso: no hay intereses.")
    for a in r.avisos:
        lineas.append(f"- ⚠️ {a}")
    lineas.append("")
    return "\n".join(lineas)


def procesar_csv(ruta: Path, base_sin_iva: bool, hoy: date) -> tuple[str, float, float, float]:
    tipos = cargar_tipos()
    partes: list[str] = []
    suma_principal_pendiente = 0.0
    suma_intereses = 0.0
    suma_costes = 0.0
    with ruta.open(encoding="utf-8") as f:
        filas = list(csv.DictReader(f))
    if not filas:
        return "_El registro de facturas está vacío._\n", 0.0, 0.0, 0.0
    for fila in filas:
        total = numero(fila.get("total"))
        entrega = fecha(fila.get("fecha_entrega")) or fecha(fila.get("fecha_factura"))
        if total is None or entrega is None:
            partes.append(f"### Factura {fila.get('factura', '?')}\n\n- ⚠️ Faltan total o fechas: no se calcula.\n")
            continue
        registro = fecha(fila.get("fecha_registro_face"))
        conformidad = fecha(fila.get("fecha_conformidad"))
        pago = fecha(fila.get("fecha_pago"))
        r = calcular(
            total=total,
            entrega=entrega,
            registro=registro,
            conformidad=conformidad,
            pago=pago,
            base_imponible=numero(fila.get("base_imponible")),
            base_sin_iva=base_sin_iva,
            tipos=tipos,
            hoy=hoy,
        )
        if not fila.get("fecha_entrega"):
            r.avisos.append("Sin fecha de entrega: se ha usado la fecha de la factura.")
        etiqueta = f"Factura {fila.get('factura', '?')} — {fila.get('entidad', '')} ({fila.get('expediente', '')})"
        partes.append(informe_factura(etiqueta, total, entrega, registro, conformidad, r))
        if not r.pagada:
            suma_principal_pendiente += total
        suma_intereses += r.intereses
        suma_costes += r.costes_cobro
    return "\n".join(partes), suma_principal_pendiente, suma_intereses, suma_costes


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Intereses de demora de facturas a administraciones (LCSP + Ley 3/2004).")
    p.add_argument("--total", type=str, help="Total de la factura con IVA (1234.56 o 1.234,56)")
    p.add_argument("--base-imponible", type=str, help="Base imponible (sin IVA)")
    p.add_argument("--entrega", type=str, help="Fecha de entrega o prestación (aaaa-mm-dd o dd/mm/aaaa)")
    p.add_argument("--registro", type=str, help="Fecha de registro de la factura (FACe o registro)")
    p.add_argument("--conformidad", type=str, help="Fecha de conformidad/aprobación, si se conoce")
    p.add_argument("--pago", type=str, help="Fecha de pago; si se omite, se calcula hasta hoy")
    p.add_argument("--hoy", type=str, help="Fecha de cálculo (por defecto, hoy)")
    p.add_argument("--base-sin-iva", action="store_true", help="Calcular intereses sobre la base imponible")
    p.add_argument("--csv", type=str, help="Registro de facturas (CSV) para calcular todas")
    p.add_argument("--informe", type=str, help="Guardar el resultado en un fichero Markdown")
    a = p.parse_args(argv)

    hoy = fecha(a.hoy) or date.today()
    try:
        if a.csv:
            cuerpo, pend, inte, cost = procesar_csv(Path(a.csv), a.base_sin_iva, hoy)
            salida = (
                f"# Informe de intereses de demora\n\nFecha de cálculo: {fes(hoy)}\n\n"
                f"Base legal: arts. 198.4, 199 y 210.4 LCSP; arts. 7 y 8 Ley 3/2004.\n\n"
                f"{cuerpo}\n## Resumen\n\n"
                f"- Principal pendiente de cobro: **{euros(pend)}**\n"
                f"- Intereses de demora: **{euros(inte)}**\n"
                f"- Costes de cobro (40 €/factura con retraso): **{euros(cost)}**\n"
                f"- **Total reclamable (intereses + costes): {euros(inte + cost)}**\n"
            )
        else:
            if not (a.total and a.entrega):
                p.error("indica --total y --entrega, o bien --csv")
            total = numero(a.total)
            entrega = fecha(a.entrega)
            registro = fecha(a.registro)
            conformidad = fecha(a.conformidad)
            r = calcular(
                total=total,
                entrega=entrega,
                registro=registro,
                conformidad=conformidad,
                pago=fecha(a.pago),
                base_imponible=numero(a.base_imponible),
                base_sin_iva=a.base_sin_iva,
                hoy=hoy,
            )
            salida = f"# Cálculo de intereses de demora\n\nFecha de cálculo: {fes(hoy)}\n\n" + informe_factura(
                "Factura", total, entrega, registro, conformidad, r
            )
    except (LookupError, ValueError) as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1

    if a.informe:
        Path(a.informe).write_text(salida, encoding="utf-8")
        print(f"Informe guardado en {a.informe}")
    print(salida)
    return 0


if __name__ == "__main__":
    sys.exit(main())
