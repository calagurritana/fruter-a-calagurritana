#!/usr/bin/env python3
"""Crea dist/asesor-administrativo.zip para subir la skill a la app de Claude.

Uso: python3 scripts/empaquetar_skill.py
El ZIP contiene la carpeta asesor-administrativo/ con SKILL.md en su raíz.
"""
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SKILL = RAIZ / "plugins" / "asesor-administrativo" / "skills" / "asesor-administrativo"
DESTINO = RAIZ / "dist" / "asesor-administrativo.zip"

DESTINO.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(DESTINO, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(SKILL.rglob("*")):
        if f.is_file() and "__pycache__" not in f.parts and f.suffix != ".pyc":
            z.write(f, Path(SKILL.name) / f.relative_to(SKILL))
print(f"Creado {DESTINO.relative_to(RAIZ)} ({DESTINO.stat().st_size // 1024} KB)")
