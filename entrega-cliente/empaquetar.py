#!/usr/bin/env python3
"""Genera el paquete de skills para entregar a un cliente.

Uso (desde la raíz del repositorio):
    python3 entrega-cliente/empaquetar.py [--version 1.0] [--salida dist]

Resultado: dist/paquete-skills-v<version>.zip con
    LEEME-INSTALACION.md
    1-claude-ai/<skill>.zip       un zip por skill, con descripción corta (≤ 200 caracteres)
    2-claude-code/CLAUDE.md       plantilla de instrucciones
    2-claude-code/.claude/skills/ skills completos
    2-claude-code/.claude/agents/ subagente revisor

Por qué hay dos descripciones: la especificación de Agent Skills admite hasta
1024 caracteres, pero el artículo de ayuda de claude.ai sobre skills
personalizados indica 200. Los zips para claude.ai usan la corta, que vale
para los dos límites. Si cambias o añades un skill, actualiza DESCRIPCION_CORTA.
"""

from __future__ import annotations

import argparse
import re
import shutil
import sys
import tempfile
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SKILLS = RAIZ / ".claude" / "skills"
AGENTES = RAIZ / ".claude" / "agents"
AQUI = Path(__file__).resolve().parent

MAX_CORTA = 200
MAX_LARGA = 1024
MAX_LINEAS_SKILL = 500
NOMBRE_VALIDO = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")

DESCRIPCION_CORTA = {
    "arquitectura-edificios": (
        "Proyecto de edificios en España: programa, superficies, CTE, accesibilidad, "
        "memorias, revisión de planos y capas de AutoCAD. Úsalo al diseñar, documentar "
        "o revisar un edificio."
    ),
    "arquitectura-software": (
        "Arquitectura de software: requisitos, alternativas, diagramas C4 y ER en Mermaid, "
        "APIs, datos, riesgos, plan por fases y ADR. Úsalo al diseñar o reestructurar un "
        "sistema, app o web."
    ),
    "diseno-interior": (
        "Diseño interior de una estancia: plano amueblado DXF, vistas 3D y presupuesto en Excel con "
        "precio, tienda y enlace de cada elemento. Úsalo cuando den medidas de una habitación."
    ),
    "autocad-dotnet": (
        "Plugins de AutoCAD en C#/.NET con AutoCAD Code Pack, y AutoLISP: comandos, capas, "
        "bloques, cuadros de superficies y DWG por lotes. Úsalo para programar o depurar "
        "en AutoCAD."
    ),
    "ingenieria-civil-urbanizacion": (
        "Urbanización y obra civil en España: viario y accesibilidad, firmes, redes de "
        "servicios, drenaje sostenible, alumbrado, carreteras y LCSP. Úsalo para diseñar "
        "o revisar urbanización."
    ),
    "legalizacion-tramitacion": (
        "Licencias y legalización en España: declaración responsable, actividad, primera "
        "ocupación, cédula, obra nueva, Registro, Catastro y obras sin licencia. Úsalo "
        "para saber qué tramitar."
    ),
    "medio-ambiente-construccion": (
        "Medio ambiente en obras (UE y España): evaluación ambiental, aguas, costas, ruido, "
        "residuos y amianto, energía, cero emisiones, ACV y certificaciones. Úsalo ante "
        "permisos ambientales."
    ),
    "normativa-construccion": (
        "Normativa de construcción de la UE, el Estado, la comunidad autónoma y el "
        "municipio, con habitabilidad por comunidad. Úsalo para saber qué normas aplican "
        "a una obra y justificarlas."
    ),
    "presupuestos-obra": (
        "Mediciones, presupuestos (PEM a total), certificaciones, facturación, IVA, plazos "
        "de obra (camino crítico, Gantt) y honorarios, con script a Excel. Úsalo para "
        "medir, presupuestar o planificar."
    ),
    "problemas-complejos": (
        "Método para tareas grandes o ambiguas: supuestos, descomposición, matriz de "
        "decisión, plan por fases y verificación. Úsalo cuando pidan algo complejo, un "
        "plan o una estrategia."
    ),
}

IGNORAR = {"__pycache__", ".DS_Store"}


def error(msg: str) -> None:
    sys.exit(f"ERROR: {msg}")


def leer_frontmatter(skill_md: Path) -> tuple[dict[str, str], list[str]]:
    lineas = skill_md.read_text(encoding="utf-8").splitlines(keepends=True)
    if not lineas or lineas[0].strip() != "---":
        error(f"{skill_md}: falta el bloque inicial '---'")
    try:
        fin = next(i for i in range(1, len(lineas)) if lineas[i].strip() == "---")
    except StopIteration:
        error(f"{skill_md}: el frontmatter no se cierra con '---'")
    campos = {}
    for linea in lineas[1:fin]:
        clave, sep, valor = linea.partition(":")
        if not sep or linea[:1].isspace():
            error(f"{skill_md}: línea de frontmatter no admitida: {linea.strip()!r}")
        campos[clave.strip()] = valor.strip()
    return campos, lineas


def validar(skill: Path) -> dict[str, str]:
    skill_md = skill / "SKILL.md"
    if not skill_md.is_file():
        error(f"{skill}: no tiene SKILL.md")
    campos, lineas = leer_frontmatter(skill_md)
    nombre, desc = campos.get("name", ""), campos.get("description", "")
    if nombre != skill.name:
        error(f"{skill_md}: name '{nombre}' no coincide con la carpeta '{skill.name}'")
    if len(nombre) > 64 or not NOMBRE_VALIDO.match(nombre):
        error(f"{skill_md}: name solo admite minúsculas, números y guiones (máx. 64)")
    if not desc or len(desc) > MAX_LARGA:
        error(f"{skill_md}: description vacía o de más de {MAX_LARGA} caracteres")
    if len(lineas) > MAX_LINEAS_SKILL:
        error(f"{skill_md}: tiene {len(lineas)} líneas (recomendado < {MAX_LINEAS_SKILL})")
    corta = DESCRIPCION_CORTA.get(nombre)
    if corta is None:
        error(f"falta la descripción corta de '{nombre}' en DESCRIPCION_CORTA")
    for texto, etiqueta in ((desc, "description"), (corta, "descripción corta")):
        if "<" in texto or ">" in texto:
            error(f"{nombre}: la {etiqueta} no puede contener '<' ni '>'")
    if len(corta) > MAX_CORTA:
        error(f"{nombre}: la descripción corta tiene {len(corta)} caracteres (máx. {MAX_CORTA})")
    return campos


def copiar_skill(origen: Path, destino: Path, descripcion: str | None = None) -> None:
    shutil.copytree(origen, destino, ignore=shutil.ignore_patterns(*IGNORAR))
    if descripcion is None:
        return
    skill_md = destino / "SKILL.md"
    _, lineas = leer_frontmatter(skill_md)
    for i, linea in enumerate(lineas):
        if linea.startswith("description:"):
            lineas[i] = f"description: {descripcion}\n"
            break
    skill_md.write_text("".join(lineas), encoding="utf-8")


def zip_carpeta(carpeta: Path, zip_path: Path) -> None:
    """Comprime la carpeta dejándola en el nivel superior del zip."""
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(carpeta.rglob("*")):
            if f.is_file() and not (IGNORAR & set(f.parts)):
                zf.write(f, f.relative_to(carpeta.parent).as_posix())


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--version", default="1.0")
    ap.add_argument("--salida", type=Path, default=RAIZ / "dist")
    args = ap.parse_args()

    skills = sorted(p for p in SKILLS.iterdir() if p.is_dir())
    sobrantes = set(DESCRIPCION_CORTA) - {s.name for s in skills}
    if sobrantes:
        error(f"descripciones cortas sin skill: {', '.join(sorted(sobrantes))}")
    for s in skills:
        validar(s)

    nombre_paquete = f"paquete-skills-v{args.version}"
    args.salida.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp) / nombre_paquete
        web = base / "1-claude-ai"
        code = base / "2-claude-code"
        web.mkdir(parents=True)

        for s in skills:
            corta_dir = Path(tmp) / "cortas" / s.name
            copiar_skill(s, corta_dir, DESCRIPCION_CORTA[s.name])
            zip_carpeta(corta_dir, web / f"{s.name}.zip")
            copiar_skill(s, code / ".claude" / "skills" / s.name)

        shutil.copytree(AGENTES, code / ".claude" / "agents",
                        ignore=shutil.ignore_patterns(*IGNORAR))
        shutil.copy(AQUI / "CLAUDE.plantilla.md", code / "CLAUDE.md")
        shutil.copy(AQUI / "LEEME-INSTALACION.md", base / "LEEME-INSTALACION.md")

        destino = args.salida / f"{nombre_paquete}.zip"
        zip_carpeta(base, destino)

    print(f"Paquete: {destino}")
    for s in skills:
        print(f"  {s.name:32} descripción corta: {len(DESCRIPCION_CORTA[s.name])} caracteres")


if __name__ == "__main__":
    main()
