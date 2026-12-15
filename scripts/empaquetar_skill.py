#!/usr/bin/env python3
"""Crea los ZIP de las skills para subirlas a la app de Claude.

Uso:
    python3 scripts/empaquetar_skill.py            # todas las skills de SKILLS
    python3 scripts/empaquetar_skill.py gestion-correo

Cada ZIP (dist/<nombre>.zip) contiene la carpeta <nombre>/ con SKILL.md en su
raíz.
"""
import sys
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SKILLS = {
    "asesor-administrativo": RAIZ / "plugins" / "asesor-administrativo" / "skills" / "asesor-administrativo",
    "gestion-correo": RAIZ / ".claude" / "skills" / "gestion-correo",
}


def empaquetar(nombre: str) -> None:
    skill = SKILLS[nombre]
    destino = RAIZ / "dist" / f"{nombre}.zip"
    destino.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(skill.rglob("*")):
            if f.is_file() and "__pycache__" not in f.parts and f.suffix != ".pyc":
                z.write(f, Path(skill.name) / f.relative_to(skill))
    print(f"Creado {destino.relative_to(RAIZ)} ({destino.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    nombres = sys.argv[1:] or list(SKILLS)
    desconocidas = [n for n in nombres if n not in SKILLS]
    if desconocidas:
        sys.exit(f"Skill desconocida: {', '.join(desconocidas)}. Disponibles: {', '.join(SKILLS)}")
    for n in nombres:
        empaquetar(n)
