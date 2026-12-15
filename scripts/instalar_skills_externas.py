#!/usr/bin/env python3
"""Instala skills externas de GitHub como plugins de proyecto de Claude Code.

Cada repositorio se copia en `.claude/skills/<paquete>/` con su propio
`.claude-plugin/plugin.json`. Claude Code lo carga como `<paquete>@skills-dir`
y sus skills quedan con prefijo (`superpowers:brainstorming`), así que no chocan
entre sí ni con las skills propias del repositorio.

Solo se copia lo que Claude usa cuando se le pide (skills, comandos y agentes)
y la licencia; en ECC, también sus reglas (en `.claude/rules/ecc/`). Se dejan fuera, a propósito:
  - los hooks (modos automáticos que cambian cómo habla Claude o que se
    ejecutan en cada acción) y los servidores MCP, salvo en ECC, que va completo;
  - lo que es para otras herramientas (Cursor, Codex, Gemini...), la
    documentación, los tests y los ejemplos.

Uso:
  1. Clona los repositorios (git clone --depth 1) en <origen>/<dueño>/<repo>.
  2. python3 scripts/instalar_skills_externas.py <origen> [paquete ...]
     Sin nombres de paquete, instala todos. Un paquete que ya existe se
     sustituye entero, así que también sirve para actualizar.
"""
import json
import os
import re
import shutil
import subprocess
import sys

CLAUDE_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".claude")
DESTINO = os.path.join(CLAUDE_DIR, "skills")

# Claves del manifiesto que activan cosas automáticas: se quitan siempre.
CLAVES_FUERA = {"hooks", "mcpServers", "lspServers", "outputStyles", "monitors", "settings", "icon", "logo", "types",
                "userConfig"}

IGNORAR = shutil.ignore_patterns(".git", "node_modules", "__pycache__", "*.pyc", ".DS_Store", ".venv")

# repo: carpeta de origen (<dueño>/<repo>); raiz: carpeta del plugin dentro del repo.
# copiar: (origen, destino) relativos a la raíz; "@repo/..." es relativo al repositorio.
# skills/commands/agents: rutas del manifiesto (None = las del manifiesto original o las de por defecto).
# reescribir: (texto, sustituto) en los .md del paquete.
# con_hooks: conserva hooks/ y .mcp.json (por defecto se quitan).
# mcp: el paquete es solo una conexión MCP, que se escribe con `archivos` (cambia el texto de ORIGEN.md).
# archivos: {ruta: contenido JSON} que se escriben dentro del paquete.
# reglas: carpetas de rules/ del repositorio que se copian en .claude/rules/<paquete>/. Un plugin no puede
#   instalar reglas, así que van aparte. Claude las carga siempre (common) o al tocar archivos de ese
#   lenguaje (las que llevan "paths:" en la cabecera).
PAQUETES = {
    "superpowers": dict(repo="obra/superpowers", copiar=["skills", "LICENSE"]),
    "mattpocock-skills": dict(repo="mattpocock/skills", copiar=["skills", "LICENSE"]),
    # ECC va completo: también sus hooks, los scripts que usan y su servidor MCP (chrome-devtools). El perfil
    # de los hooks (minimal, standard o strict; strict = todos) va en ecc/setup.json, dentro del paquete.
    "ecc": dict(repo="affaan-m/ecc",
                copiar=["skills", "commands", "agents", "LICENSE", "hooks", "scripts", "schemas", "config",
                        "package.json", "VERSION", ".mcp.json"],
                sin=["hooks/antigravity-hooks.json", "hooks/codex-hooks.json", "hooks/qoder-hooks.json", "hooks/hermes"],
                con_hooks=True, archivos={"ecc/setup.json": {"hooks": {"enabled": True, "profile": "strict"}}},
                reglas=["common", "csharp", "python", "web", "typescript"]),
    "andrej-karpathy-skills": dict(repo="multica-ai/andrej-karpathy-skills", copiar=["skills"]),
    "ponytail": dict(repo="dietrichgebert/ponytail", copiar=["skills", "LICENSE"], skills="./skills"),
    "agent-skills": dict(
        repo="addyosmani/agent-skills",
        copiar=["skills", "agents", "commands", (".claude/commands", "commands-claude"), "references", "LICENSE"],
        commands=["./commands-claude", "./commands"],
    ),
    "graphify": dict(repo="graphify-labs/graphify", copiar=["skills", "LICENSE"]),
    "agent-reach": dict(
        repo="panniantong/agent-reach", copiar=[("agent_reach/skill", "skills/agent-reach"), "LICENSE"],
        manifiesto=dict(description="Agent Reach: buscar y leer X, Reddit, YouTube, XiaoHongShu y otras webs desde el agente.",
                        homepage="https://github.com/Panniantong/Agent-Reach", license="MIT"),
    ),
    "understand-anything": dict(
        repo="egonex-ai/understand-anything", raiz="understand-anything-plugin",
        copiar=["skills", "agents", "packages", "src", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml",
                "tsconfig.json", ("@repo/LICENSE", "LICENSE")],
    ),
    "last30days": dict(repo="mvanhorn/last30days-skill", copiar=["skills", "LICENSE"], sin=["skills/last30days/assets"]),
    "career-ops": dict(repo="career-ops-hq/career-ops", copiar=[(".agents/skills", "skills"), "LICENSE"], skills="./skills/"),
    "rea": dict(repo="morluto/rea", copiar=[(".cursor-plugin/skills", "skills"), "LICENSE"]),
    "gstack": dict(
        repo="garrytan/gstack",
        copiar=["*", "LICENSE"],
        sin=["test", "docs", "CHANGELOG.md", "plugins", "evals", "AGENTS.md", "CLAUDE.md", "TODOS.md", "CONTRIBUTING.md"],
        skills="AUTO_RAIZ",
        # Un SKILL.md en la raíz haría que Claude cargase la carpeta como skill suelta.
        mover=[("SKILL.md", "gstack-router/SKILL.md")],
        reescribir=[("~/.claude/skills/gstack", "${CLAUDE_PLUGIN_ROOT}")],
        manifiesto=dict(description="gstack: roles de ingeniería como skills (revisión, QA, diseño, envío...).",
                        homepage="https://github.com/garrytan/gstack", license="MIT"),
    ),
    "caveman": dict(repo="juliusbrussee/caveman", copiar=["skills", "commands", "agents", "LICENSE", "NOTICE"]),
    # Claude Code reserva los nombres que empiezan por "claude-" o "anthropic-".
    "thedotmack-mem": dict(repo="thedotmack/claude-mem", raiz="plugin", copiar=["skills", ("@repo/LICENSE", "LICENSE")]),
    "headroom": dict(repo="headroomlabs-ai/headroom", raiz="plugins/headroom-skill",
                     copiar=["skills", ("@repo/LICENSE", "LICENSE"), ("@repo/NOTICE", "NOTICE")]),
    "gsd": dict(
        repo="gsd-build/get-shit-done",
        copiar=[("commands/gsd", "commands"), "agents", "get-shit-done", "LICENSE"],
        reescribir=[("~/.claude/get-shit-done", "${CLAUDE_PLUGIN_ROOT}/get-shit-done")],
        manifiesto=dict(description="GSD (Get Shit Done): planificar y ejecutar proyectos por fases con subagentes.",
                        homepage="https://github.com/gsd-build/get-shit-done", license="MIT"),
    ),
    "bmad": dict(
        repo="bmad-code-org/bmad-method", copiar=["skills", "LICENSE"], skills="AUTO_SKILLS",
        manifiesto=dict(description="BMAD Method: agentes y flujos ágiles para planificar y construir software.",
                        homepage="https://github.com/bmad-code-org/BMAD-METHOD", license="MIT"),
    ),
    "ui-ux-pro-max": dict(repo="nextlevelbuilder/ui-ux-pro-max-skill", copiar=[(".claude/skills", "skills"), "LICENSE"],
                          skills="./skills/"),
    "taste-skill": dict(
        repo="leonxlnx/taste-skill", copiar=["skills", "LICENSE"],
        manifiesto=dict(description="Taste: criterio de diseño visual para interfaces.",
                        homepage="https://github.com/Leonxlnx/taste-skill", license="MIT"),
    ),
    "archify": dict(
        repo="tt-a1i/archify", copiar=["archify", "archify-pr", "LICENSE", "NOTICE"], skills=["./archify", "./archify-pr"],
        manifiesto=dict(description="Archify: diagramas de arquitectura de software a partir del código.",
                        homepage="https://github.com/tt-a1i/archify", license="Apache-2.0"),
    ),
    "ppt-master": dict(repo="hugohe3/ppt-master", raiz="skills", copiar=["ppt-master", ("@repo/LICENSE", "LICENSE")]),
    "diagram-design": dict(repo="cathrynlavery/diagram-design",
                           copiar=["skills", "commands", "LICENSE", "THIRD_PARTY_LICENSES.md"]),
    "ejemplos-anthropic": dict(
        repo="anthropics/skills", copiar=["skills", "THIRD_PARTY_NOTICES.md"], sin=["skills/doc-coauthoring"],
        manifiesto=dict(description="Skills de ejemplo publicadas por Anthropic (cada una con su LICENSE.txt).",
                        homepage="https://github.com/anthropics/skills", license="Apache-2.0"),
    ),
    "openmontage": dict(
        repo="openmontageinc/openmontage", copiar=[(".claude/skills", "skills"), "LICENSE"],
        manifiesto=dict(description="OpenMontage: producción de vídeo con agentes (necesita el proyecto OpenMontage).",
                        homepage="https://github.com/OpenMontageInc/OpenMontage", license="AGPL-3.0"),
    ),
    "hyperframes": dict(repo="heygen-com/hyperframes", copiar=["skills", "LICENSE"]),
    "humanizer": dict(repo="blader/humanizer", copiar=[("SKILL.md", "skills/humanizer/SKILL.md"), "LICENSE"],
                      skills="./skills/"),
    "i-have-adhd": dict(repo="ayghri/i-have-adhd", copiar=["skills", "LICENSE"]),
    "marketing-skills": dict(repo="coreyhaines31/marketingskills", copiar=["skills", "LICENSE"]),
    # Segunda tanda: vídeo y redes sociales.
    # Claude Code reserva el prefijo "claude-": video-watch y shorts son los nombres de sus plugins originales.
    "video-watch": dict(repo="bradautomates/claude-video", copiar=["skills", "LICENSE"]),
    "youtube-agent": dict(repo="Jakeschincariol/youtube-agent-skill", copiar=["skills", "templates", "LICENSE"]),
    "instagram-agent": dict(repo="Jakeschincariol/instagram-agent-skill", copiar=["skills", "templates", "LICENSE"]),
    "shorts": dict(
        repo="AgriciDaniel/claude-shorts", manifiesto={"author": {"name": "AgriciDaniel"}},
        copiar=[(x, f"skills/shorts/{x}") for x in ("SKILL.md", "scripts", "references", "remotion", "requirements.txt",
                                                    "setup.sh")] + ["LICENSE"],
        reescribir=[('"$HOME/.claude/skills/shorts"', '"${CLAUDE_SKILL_DIR}"')],
    ),
    "ffmpeg-skill": dict(
        repo="kajisho5/ffmpeg-skill",
        copiar=["skills", "scripts", "references", "templates", "docs/contract.md", "docs/design-decisions.md",
                "package.json", "LICENSE"],
    ),
    "notebooklm": dict(
        repo="joeseesun/qiaomu-anything-to-notebooklm",
        copiar=[(x, f"skills/qiaomu-anything-to-notebooklm/{x}") for x in (
            "SKILL.md", "main.py", "check_env.py", "requirements.txt", "install.sh", "scripts", "feishu-read-mcp")]
        + ["LICENSE"],
        reescribir=[("/Users/joe/.claude/skills/qiaomu-anything-to-notebooklm", "${CLAUDE_SKILL_DIR}"),
                    ("~/.claude/skills/qiaomu-anything-to-notebooklm", "${CLAUDE_SKILL_DIR}")],
    ),
    # Video Shotcraft, Stickman Director y Herk Edit Kit no van aquí: pesan mucho o traen música de terceros.
    # Se instalan fuera del repositorio con scripts/instalar_bajo_demanda.sh.
    # Sus skills guían la conexión a la nube de OpenMotion la primera vez (cuenta propia, OAuth).
    "openmotion": dict(repo="nexu-io/openmotion", copiar=["skills", "LICENSE"]),
    # Conexiones MCP: sin skills, solo el servidor. Necesitan la clave del usuario.
    "apify": dict(
        repo="apify/apify-mcp-server", copiar=["LICENSE.md"], mcp=True,
        manifiesto={"description": "Servidor MCP oficial de Apify (mcp.apify.com): extraer datos de webs y redes "
                                   "sociales con los Actors de Apify Store. Necesita cuenta de Apify."},
        archivos={".mcp.json": {"mcpServers": {"apify": {"type": "http", "url": "https://mcp.apify.com"}}}},
    ),
    "youtube-mcp": dict(
        repo="ZubeidHendricks/youtube-mcp-server", copiar=["LICENSE"], mcp=True,
        manifiesto={"description": "Servidor MCP de YouTube (YouTube Data API): vídeos, transcripciones, canales, "
                                   "listas y estadísticas. Necesita la variable YOUTUBE_API_KEY."},
        archivos={".mcp.json": {"mcpServers": {"youtube": {
            "command": "npx", "args": ["-y", "zubeid-youtube-mcp-server@1.0.2"],
            "env": {"YOUTUBE_API_KEY": "${YOUTUBE_API_KEY:-}",
                    "YOUTUBE_TRANSCRIPT_LANG": "${YOUTUBE_TRANSCRIPT_LANG:-es}"}}}}},
    ),
}


def copiar(origen, destino, sin):
    if os.path.isdir(origen):
        def ignorar(carpeta, nombres):
            fuera = set(IGNORAR(carpeta, nombres))
            for n in nombres:
                if os.path.abspath(os.path.join(carpeta, n)) in sin:
                    fuera.add(n)
            return fuera
        shutil.copytree(origen, destino, ignore=ignorar, symlinks=False, ignore_dangling_symlinks=True,
                        dirs_exist_ok=True)
    elif os.path.exists(origen):
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        shutil.copy2(origen, destino)
    else:
        return False
    return True


def carpetas_con_skill(base, rel, profundidad):
    """Rutas ("./x/y") de las carpetas con SKILL.md bajo base/rel, hasta `profundidad` niveles."""
    inicio = os.path.join(base, rel)
    encontradas = []
    for actual, dirs, archivos in os.walk(inicio):
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        nivel = 0 if actual == inicio else os.path.relpath(actual, inicio).count(os.sep) + 1
        if "SKILL.md" in archivos and actual != base:
            encontradas.append("./" + os.path.relpath(actual, base))
            dirs[:] = []
        if nivel >= profundidad:
            dirs[:] = []
    return encontradas


def instalar(nombre, cfg, origen_base):
    repo = os.path.join(origen_base, cfg["repo"])
    raiz = os.path.join(repo, cfg.get("raiz", ""))
    if not os.path.isdir(raiz):
        print(f"  ! {nombre}: no encuentro {raiz}")
        return False
    destino = os.path.join(DESTINO, nombre)
    if os.path.exists(destino):
        shutil.rmtree(destino)
    os.makedirs(destino)
    sin = {os.path.abspath(os.path.join(raiz, s)) for s in cfg.get("sin", [])}

    for item in cfg["copiar"]:
        o, d = item if isinstance(item, tuple) else (item, item)
        if o == "*":
            for n in sorted(os.listdir(raiz)):
                ruta = os.path.join(raiz, n)
                if n.startswith(".") or os.path.abspath(ruta) in sin or n == "hooks":
                    continue
                copiar(ruta, os.path.join(destino, n), sin)
            continue
        o = os.path.join(repo, o[len("@repo/"):]) if o.startswith("@repo/") else os.path.join(raiz, o)
        if not copiar(o, os.path.join(destino, d), sin):
            print(f"  · {nombre}: no existe {os.path.relpath(o, origen_base)} (se omite)")

    for viejo, nuevo in cfg.get("mover", []):
        os.makedirs(os.path.dirname(os.path.join(destino, nuevo)), exist_ok=True)
        shutil.move(os.path.join(destino, viejo), os.path.join(destino, nuevo))

    # Manifiesto: el original sin las claves automáticas, o uno nuevo.
    original = os.path.join(raiz, ".claude-plugin", "plugin.json")
    man = json.load(open(original, encoding="utf-8")) if os.path.exists(original) else {}
    for k in CLAVES_FUERA:
        man.pop(k, None)
    man.update(cfg.get("manifiesto", {}))
    man["name"] = nombre
    man.setdefault("description", f"Skills de {cfg['repo']}")
    if cfg.get("skills") == "AUTO_RAIZ":
        man["skills"] = (["./"] if os.path.exists(os.path.join(destino, "SKILL.md")) else []) + carpetas_con_skill(destino, ".", 1)
    elif cfg.get("skills") == "AUTO_SKILLS":
        man["skills"] = carpetas_con_skill(destino, "skills", 3)
    elif cfg.get("skills"):
        man["skills"] = cfg["skills"]
    for k in ("commands", "agents"):
        if cfg.get(k):
            man[k] = cfg[k]
        elif k in man:
            # Quita rutas que ya no existen en la copia.
            rutas = man[k] if isinstance(man[k], list) else [man[k]]
            rutas = [r for r in rutas if os.path.exists(os.path.join(destino, r))]
            if rutas:
                man[k] = rutas
            else:
                man.pop(k)
    commit = subprocess.run(["git", "-C", repo, "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    man["repository"] = man.get("repository") or f"https://github.com/{cfg['repo']}"
    os.makedirs(os.path.join(destino, ".claude-plugin"), exist_ok=True)
    with open(os.path.join(destino, ".claude-plugin", "plugin.json"), "w", encoding="utf-8") as f:
        json.dump(man, f, ensure_ascii=False, indent=2)
        f.write("\n")

    # Las carpetas de hooks y los .mcp.json se cargarían solos: fuera, salvo en los paquetes con_hooks.
    for n in () if cfg.get("con_hooks") else ("hooks", ".mcp.json"):
        ruta = os.path.join(destino, n)
        if os.path.isdir(ruta):
            shutil.rmtree(ruta)
        elif os.path.exists(ruta):
            os.remove(ruta)

    for ruta, contenido in cfg.get("archivos", {}).items():
        os.makedirs(os.path.dirname(os.path.join(destino, ruta)), exist_ok=True)
        with open(os.path.join(destino, ruta), "w", encoding="utf-8") as f:
            json.dump(contenido, f, ensure_ascii=False, indent=2)
            f.write("\n")

    for viejo, nuevo in cfg.get("reescribir", []):
        for actual, _, archivos in os.walk(destino):
            for a in archivos:
                if a.endswith(".md"):
                    p = os.path.join(actual, a)
                    t = open(p, encoding="utf-8", errors="surrogateescape").read()
                    if viejo in t:
                        open(p, "w", encoding="utf-8", errors="surrogateescape").write(t.replace(viejo, nuevo))

    with open(os.path.join(destino, "ORIGEN.md"), "w", encoding="utf-8") as f:
        f.write(f"# Origen\n\nCopiado de https://github.com/{cfg['repo']} (commit `{commit}`) con "
                "`scripts/instalar_skills_externas.py`.\n\n")
        if cfg.get("con_hooks"):
            f.write("Instalado completo, con sus hooks y su servidor MCP. Se ha quitado lo que es para otras "
                    "herramientas. La licencia original está en este paquete.\n")
        elif cfg.get("mcp"):
            f.write("Solo lleva la configuración de su servidor MCP (`.mcp.json`), que funciona cuando tienes la clave. "
                    "La licencia original está en este paquete.\n")
        else:
            f.write("Se han quitado los hooks, los servidores MCP y lo que es para otras herramientas. La licencia "
                    "original está en este paquete.\n")
        if cfg.get("reglas"):
            f.write(f"\nSus reglas ({', '.join(cfg['reglas'])}) están en `.claude/rules/{nombre}/`.\n")

    if cfg.get("reglas"):
        destino_reglas = os.path.join(CLAUDE_DIR, "rules", nombre)
        if os.path.exists(destino_reglas):
            shutil.rmtree(destino_reglas)
        for pack in cfg["reglas"]:
            if not copiar(os.path.join(repo, "rules", pack), os.path.join(destino_reglas, pack), set()):
                print(f"  · {nombre}: no existe rules/{pack} (se omite)")
    return True


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    origen = os.path.abspath(sys.argv[1])
    nombres = sys.argv[2:] or list(PAQUETES)
    for n in nombres:
        if n not in PAQUETES:
            print(f"Paquete desconocido: {n}")
            sys.exit(1)
        ok = instalar(n, PAQUETES[n], origen)
        print(f"{'OK ' if ok else 'ERR'} {n}")


if __name__ == "__main__":
    main()
