#!/usr/bin/env python3
"""Convierte una transcripción de ElevenLabs (Scribe) al words.json de la skill cartoon-3d-short.

Uso:
  python3 scripts/palabras_elevenlabs.py transcripcion.json voice/words.json

Entrada: el JSON de palabras que da la transcripción de ElevenLabs. Vale la lista
de palabras o cualquier objeto que la contenga (por ejemplo {"words": [...]} o
{"transcripts": [{"words": [...]}]}), con los campos text/start/end en segundos.
Se saltan los espacios y los eventos de audio (type "spacing" o "audio_event").

Salida: [{"w": "palabra", "s": inicio, "e": fin}, ...] en segundos, ordenada,
que es lo que leen story.ts y audio/mix.py de la skill.
"""

import json
import sys
from typing import Any

CLAVES_TEXTO = ("text", "word", "w")
CLAVES_INICIO = ("start", "s")
CLAVES_FIN = ("end", "e")


def _valor(d: dict, claves: tuple[str, ...]) -> Any:
    for k in claves:
        if k in d:
            return d[k]
    return None


def _es_palabra(d: Any) -> bool:
    return (
        isinstance(d, dict)
        and _valor(d, CLAVES_INICIO) is not None
        and _valor(d, CLAVES_FIN) is not None
    )


def buscar_lista(datos: Any) -> list[dict] | None:
    """Devuelve la primera lista de palabras con tiempos que encuentre."""
    if isinstance(datos, list):
        if datos and all(_es_palabra(x) for x in datos):
            return datos
        for x in datos:
            r = buscar_lista(x)
            if r:
                return r
    elif isinstance(datos, dict):
        for k in ("words", "transcripts", "transcript", "result"):
            if k in datos:
                r = buscar_lista(datos[k])
                if r:
                    return r
        for v in datos.values():
            r = buscar_lista(v)
            if r:
                return r
    return None


def convertir(datos: Any) -> list[dict]:
    lista = buscar_lista(datos)
    if not lista:
        raise ValueError(
            "No encuentro una lista de palabras con start/end en la transcripción"
        )
    salida = []
    for d in lista:
        if d.get("type") in ("spacing", "audio_event"):
            continue
        texto = str(_valor(d, CLAVES_TEXTO) or "").strip()
        if not texto:
            continue
        s, e = float(_valor(d, CLAVES_INICIO)), float(_valor(d, CLAVES_FIN))
        if e < s:
            raise ValueError(
                f"La palabra {texto!r} termina ({e}) antes de empezar ({s})"
            )
        salida.append({"w": texto, "s": round(s, 3), "e": round(e, 3)})
    if not salida:
        raise ValueError("La transcripción no tiene ninguna palabra")
    salida.sort(key=lambda x: x["s"])
    return salida


def main() -> None:
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    with open(sys.argv[1], encoding="utf-8") as f:
        palabras = convertir(json.load(f))
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        json.dump(palabras, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(
        f"{len(palabras)} palabras, de {palabras[0]['s']:.2f} s a {palabras[-1]['e']:.2f} s -> {sys.argv[2]}"
    )


if __name__ == "__main__":
    main()
