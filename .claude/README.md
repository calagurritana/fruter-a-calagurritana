# Configuración de Claude

Esta carpeta adapta Claude para trabajar en **arquitectura de edificios con AutoCAD** y en **arquitectura de software**, y para resolver tareas complejas con método.

## Contenido

| Ruta | Qué es |
|---|---|
| `../CLAUDE.md` | Instrucciones generales: idioma, método de trabajo y reglas de calidad. Claude Code lo lee siempre en este repositorio. |
| `skills/problemas-complejos/` | Método para descomponer, decidir, planificar y verificar tareas grandes |
| `skills/arquitectura-software/` | Diseño de sistemas: requisitos, alternativas, diagramas C4 y de datos, ADRs, riesgos, plan por fases |
| `skills/normativa-construccion/` | Mapa de normativa de la UE, el Estado, las comunidades y los municipios; habitabilidad y urbanismo por comunidad autónoma |
| `skills/arquitectura-edificios/` | Programa de necesidades, superficies, CTE, accesibilidad, memorias, revisión de planos y capas de AutoCAD |
| `skills/medio-ambiente-construccion/` | Evaluación ambiental, aguas y drenaje sostenible, costas, residuos de obra y amianto, ruido, energía, cero emisiones, ACV y certificaciones |
| `skills/legalizacion-tramitacion/` | Licencias, declaraciones responsables, primera ocupación o cédula, legalización de obras e instalaciones, obra nueva, Registro y Catastro |
| `skills/ingenieria-civil-urbanizacion/` | Proyectos de urbanización y obra civil: viario, accesibilidad, firmes, redes, carreteras, estructuras, LCSP |
| `skills/presupuestos-obra/` | Dimensionamiento, mediciones, presupuestos, certificaciones, facturación (IVA, factura electrónica, Verifactu), plazos de obra y honorarios de redacción. Incluye `scripts/presupuesto.py`, que calcula presupuesto, certificación y plazo (camino crítico y Gantt) y exporta a Excel |
| `skills/autocad-dotnet/` | Plugins de AutoCAD en C# (AutoCAD Code Pack) y AutoLISP, con ejemplos de cuadro de superficies |
| `skills/impeccable/` | Skill externa de diseño frontend ([Impeccable](https://github.com/pbakaus/impeccable), de Paul Bakaus, Apache 2.0). Un comando `/impeccable` con subcomandos: `init`, `shape`, `critique`, `audit`, `polish`, `layout`, `typeset`, `colorize`, `animate`… Su motor (un binario) se descarga solo la primera vez en `~/.impeccable/bin/` desde GitHub |
| `agents/impeccable-*.md` | Subagentes de Impeccable (revisión final, movimiento, documentación, recursos gráficos, ediciones manuales) |
| `skills/<paquete>/` (38 carpetas) | Skills externas de terceros instaladas como plugins de proyecto. Ver [Skills externas](#skills-externas) |
| `rules/ecc/` | Reglas de código de ECC (en inglés). Las de `common/` se cargan en cada sesión; las de `csharp/`, `python/`, `web/` y `typescript/`, solo al tocar archivos de ese tipo. Ver [Skills externas](#skills-externas) |
| `settings.json` | Hooks de Impeccable: revisan el diseño de los archivos de interfaz que se editan (tras cada edición y al terminar). En los archivos que no son de interfaz no hacen nada |
| `agents/revisor-arquitectura.md` | Subagente que revisa un diseño y devuelve los problemas por orden de gravedad |
| `agents/asesor-administrativo.md` | Subagente asesor administrativo, legal y económico (contratación con ayuntamientos, facturación, cobros, Hacienda, Seguridad Social). Lee la skill de `../plugins/asesor-administrativo/`; ver `../asesoria/README.md` |

## Uso en Claude Code
No hay que hacer nada: al abrir Claude Code en este repositorio se cargan `CLAUDE.md`, los skills y el agente.

- Los skills se activan solos cuando la tarea encaja. También puedes pedirlos por su nombre, por ejemplo: "usa el skill arquitectura-edificios para revisar este programa de necesidades".
- Para usar el revisor, pide: "pásale el revisor-arquitectura a este diseño".

## Skills externas

38 colecciones de skills de GitHub (diciembre de 2026): las 29 de la tabla y las 9 de [vídeo y redes sociales](#vídeo-y-redes-sociales). Cada una está en `skills/<paquete>/` con su `.claude-plugin/plugin.json`, y Claude Code la carga como plugin `<paquete>@skills-dir`. Sus skills llevan el nombre del paquete delante (`superpowers:brainstorming`, `gsd:help`…), así que no chocan entre sí ni con las skills propias.

**Instaladas sin "modos" automáticos, salvo ECC.** A las demás se les han quitado los hooks y servidores MCP (menos a `apify` y `youtube-mcp`, que son solo eso, una conexión MCP): ninguna se activa sola ni se ejecuta en cada acción. Claude las usa cuando la tarea encaja o cuando las pides por su nombre. Por eso caveman, ponytail e i-have-adhd no cambian cómo habla Claude salvo que las invoques (`/caveman`, `/ponytail`…).

**Coste.** Las descripciones de todas ocupan unos 102.000 tokens en cada sesión (solo `ecc`, unos 50.000), más unos 5.000 de las reglas generales de ECC. Si notas a Claude más lento o que elige mal las skills, desactiva los paquetes que no uses, por ejemplo:
```bash
claude plugin disable ecc@skills-dir --scope project      # se guarda en .claude/settings.json
claude plugin enable ecc@skills-dir --scope project       # para volver a activarlo
```

**ECC completo.** ECC sí lleva sus 28 hooks, con el perfil `strict` (todos activos), y su servidor MCP `chrome-devtools`. Lo más visible:
- **Fact-Forcing Gate**: antes del primer comando o de crear o editar un archivo, frena a Claude y le pide datos (qué hay ya, dónde se usa, por qué hace falta). Después le deja seguir.
- Avisos y comprobaciones: revisar antes de un `git push`, calidad de los mensajes de commit, protección de archivos de configuración, formato y comprobación de tipos al terminar, `console.log` olvidados.
- Registro de la sesión: comandos, coste, métricas y un resumen al cerrar. Se guarda en `~/.claude/` (no en el repositorio).

Necesitan Node, y el servidor MCP necesita Chrome para usar sus herramientas. Para cambiar el perfil, edita `skills/ecc/ecc/setup.json`: `"profile"` puede ser `minimal`, `standard` o `strict`, y `"enabled": false` apaga todos los hooks de ECC.

**Dónde cargan.** En Claude Code en tu ordenador (terminal, app de escritorio, VS Code), las 38 cargan al aceptar que confías en la carpeta del proyecto. En las sesiones en la nube (claude.ai/code y la app del móvil), Claude Code no carga los plugins del proyecto. Por eso el entorno de la nube tiene este script de preparación, que los copia a `~/.claude/skills/` al arrancar cada sesión:
```bash
if [ -d fruter-a-calagurritana/.claude/skills ]; then
  mkdir -p "${HOME:-/root}/.claude/skills"
  for d in fruter-a-calagurritana/.claude/skills/*/; do
    if [ -f "${d}.claude-plugin/plugin.json" ]; then cp -r "${d%/}" "${HOME:-/root}/.claude/skills/"; fi
  done
fi
```
El script del entorno sigue con la instalación de la skill de vídeo (ver [más abajo](#skill-de-vídeos-animados-cartoon-3d-short)). `CLAUDE.md`, las reglas, las skills propias y los agentes cargan en los dos sitios sin hacer nada.

**Reglas de ECC.** Un plugin no puede instalar reglas, así que las de ECC están aparte, en `rules/ecc/`: `common/` (revisión de código, seguridad, pruebas, git, estilo) se carga en cada sesión, y `csharp/`, `python/`, `web/` y `typescript/` solo cuando se trabaja con archivos de ese tipo. Si chocan con `CLAUDE.md` o con una skill propia, manda lo propio (lo dice `CLAUDE.md`). Desactivar el plugin `ecc` no las quita: para eso, borra `rules/ecc/` o la carpeta del lenguaje que sobre. Para añadir otro lenguaje (hay `rules/java`, `rules/react`, `rules/php`…), añádelo a `reglas` de `ecc` en `scripts/instalar_skills_externas.py` y vuelve a instalar `ecc`.

| Paquete (prefijo) | Origen | Para qué | Para que funcione del todo |
|---|---|---|---|
| `superpowers` | obra/superpowers | Método de desarrollo: lluvia de ideas, planes, TDD, depuración, revisión de código | Sin su hook de arranque: pídelas por su nombre |
| `mattpocock-skills` | mattpocock/skills | Ingeniería de software: diagnóstico de errores, triage, arquitectura del código | — |
| `ecc` | affaan-m/ECC | Everything Claude Code: 427 skills y comandos, 72 agentes de desarrollo, sus reglas de código (`rules/ecc/`), 28 hooks y un servidor MCP | Completo, con perfil `strict`. Node para los hooks y Chrome para el MCP. Es el más pesado |
| `andrej-karpathy-skills` | multica-ai/andrej-karpathy-skills | Pautas de Karpathy para programar con IA: simplicidad y cambios mínimos | Licencia MIT según su `plugin.json` (el repo no trae archivo LICENSE) |
| `ponytail` | DietrichGebert/ponytail | Modo "senior perezoso": el código mínimo que funciona | No se activa solo: `/ponytail` |
| `agent-skills` | addyosmani/agent-skills | Ingeniería web (rendimiento, accesibilidad, pruebas…) y 5 agentes | — |
| `graphify` | Graphify-Labs/graphify | Grafo de conocimiento de un código o una carpeta de documentos | Python: instala `graphifyy` con pip la primera vez |
| `agent-reach` | Panniantong/Agent-Reach | Buscar y leer X, Reddit, YouTube, XiaoHongShu… (skill en chino) | Su CLI `agent-reach` instalada en tu equipo |
| `understand-anything` | Egonex-AI/Understand-Anything | Grafo interactivo de un código o documentación, con panel web y 12 agentes | El panel necesita Node y pnpm |
| `last30days` | mvanhorn/last30days-skill | Qué se ha dicho de un tema en los últimos 30 días (Reddit, X, YouTube…) | Python; algunas fuentes piden claves de API (OpenAI, xAI, ScrapeCreators…) |
| `career-ops` | career-ops-hq/career-ops | Búsqueda de empleo: evaluar ofertas, adaptar el CV, seguir candidaturas | Pensada para usarse dentro de su propio repositorio |
| `rea` | morluto/rea | Ingeniería inversa de apps, webs y binarios | `npx rea-agents setup` (sin su servidor MCP) |
| `gstack` | garrytan/gstack | Roles de ingeniería: revisión, QA, diseño, envío de PR… (67 skills) | Bun para sus scripts; las funciones de navegador piden el `./setup` de gstack |
| `caveman` | JuliusBrussee/caveman | Respuestas ultracortas para ahorrar tokens | No se activa solo: `/caveman` |
| `thedotmack-mem` | thedotmack/claude-mem | Memoria entre sesiones | Sin hooks no guarda nada: hace falta instalar claude-mem completo (`npx claude-mem`) en tu equipo. Renombrado porque Claude Code reserva los nombres `claude-…` |
| `headroom` | headroomlabs-ai/headroom | Compresión de contexto para gastar menos tokens | `pip install headroom-ai` y su proxy |
| `gsd` | gsd-build/get-shit-done | Planificar y ejecutar proyectos por fases con 33 subagentes (`/gsd:help`) | El proyecto se ha trasladado a open-gsd/gsd-core; esta es la última versión del repositorio original |
| `bmad` | bmad-code-org/BMAD-METHOD | Método ágil con agentes: analista, producto, arquitecto, desarrollo… | Configuración completa: `npx bmad-method install` |
| `ui-ux-pro-max` | nextlevelbuilder/ui-ux-pro-max-skill | Base de estilos, paletas, tipografías y patrones de interfaz | Python 3 |
| `taste-skill` | Leonxlnx/taste-skill | Criterio de diseño visual para interfaces | — |
| `archify` | tt-a1i/archify | Diagramas de arquitectura de software a partir del código | Node |
| `ppt-master` | hugohe3/ppt-master | Presentaciones PowerPoint editables a partir de documentos | Python |
| `diagram-design` | cathrynlavery/diagram-design | Diagramas bien diseñados: flujos, arquitectura, organigramas… | — |
| `ejemplos-anthropic` | anthropics/skills | Skills de ejemplo de Anthropic: docx, pdf, pptx, xlsx, frontend-design, mcp-builder… | Sin `doc-coauthoring`, que no trae licencia. Renombrado (nombre reservado) |
| `openmontage` | OpenMontageInc/OpenMontage | Producción de vídeo con agentes | Licencia AGPL-3.0. Necesita el proyecto OpenMontage completo |
| `hyperframes` | heygen-com/hyperframes | Vídeos hechos con HTML | `npx hyperframes` |
| `humanizer` | blader/humanizer | Quitar a un texto los rasgos típicos de "escrito por IA" | — |
| `i-have-adhd` | ayghri/i-have-adhd | Respuestas en formato apto para TDAH | No se activa solo: pídela por su nombre |
| `marketing-skills` | coreyhaines31/marketingskills | 53 skills de marketing: SEO, textos, emails, precios, lanzamientos… | — |

### Vídeo y redes sociales

9 paquetes más, instalados igual. Añaden unos 5.000 tokens. A `video-watch` se le ha quitado un aviso que se ejecutaba al arrancar cada sesión.

| Paquete (prefijo) | Origen | Para qué | Para que funcione del todo |
|---|---|---|---|
| `video-watch` | bradautomates/claude-video | Que Claude "vea" un vídeo (YouTube, TikTok, un archivo…): fotogramas con su minuto y subtítulos o transcripción (`/watch`) | Python 3.10+, yt-dlp y FFmpeg. Para transcribir, WhisperX en tu equipo o una clave de Groq u OpenAI. Renombrado (Claude Code reserva `claude-…`) |
| `youtube-agent` | Jakeschincariol/youtube-agent-skill | 11 skills para un canal de YouTube: guion con gancho puntuado, título y miniatura, retención, Shorts, capítulos, SEO, comentarios, plan semanal y auditoría | Python 3 para sus scripts |
| `instagram-agent` | Jakeschincariol/instagram-agent-skill | 13 skills para Instagram: reels, carruseles, stories, textos, comentarios y DMs, perfil y auditoría | Python 3 para sus scripts |
| `shorts` | AgriciDaniel/claude-shorts | Sacar clips verticales de un vídeo largo, con subtítulos animados hechos en Remotion | Python con faster-whisper, mediapipe y OpenCV (su `setup.sh`), Node y FFmpeg. Renombrado |
| `ffmpeg-skill` | kajisho5/ffmpeg-skill | Editar vídeo y audio en local con FFmpeg: cortes, subtítulos, reencuadre, volumen, exportar para cada red (41 herramientas) | Python 3 y FFmpeg. Sin su servidor MCP |
| `notebooklm` | joeseesun/qiaomu-anything-to-notebooklm | Llevar webs, vídeos de YouTube, PDF, EPUB… a NotebookLM de Google y sacar pódcast, presentaciones, mapas mentales o cuestionarios (skill en chino) | Python (`requirements.txt`) y `notebooklm login` con tu cuenta de Google, en tu ordenador |
| `openmotion` | nexu-io/openmotion | Vídeos editables a partir de un vídeo de referencia o una plantilla, y juegos, en la nube de OpenMotion (9 skills) | Cuenta de OpenMotion. La primera vez, la skill guía la conexión (se inicia sesión en el navegador) |
| `apify` | apify/apify-mcp-server | Conexión MCP a Apify: extraer datos de webs y redes sociales con sus Actors | Cuenta de Apify. En tu ordenador: `/mcp`, `apify`, iniciar sesión. En la nube: su token, guardado con el formulario seguro de credenciales (pídeselo a Claude) |
| `youtube-mcp` | ZubeidHendricks/youtube-mcp-server | Conexión MCP a la API de datos de YouTube: vídeos, transcripciones, canales y estadísticas | Variable `YOUTUBE_API_KEY` con una clave de YouTube Data API v3 (Google Cloud). Solo en tu ordenador: en la nube, la clave tendría que guardarse en texto plano |

De la lista de 14 herramientas que se pidió, otras dos ya estaban: OpenMontage (`openmontage`, arriba) y Remotion Skills, que llega con el plugin de Remotion de tu cuenta (`remotion:`).

### Vídeo, bajo demanda

Video Shotcraft, Stickman Director y Herk Edit Kit no están en el repositorio. Pesan mucho (unos 60, 720 y 410 MB), y Shotcraft trae música de Mixkit que su autor pide revisar antes de un uso comercial: este repositorio es público y no conviene redistribuirla. Claude las instala cuando las pides, fijadas al commit revisado, y Claude Code las ve en el momento:
```bash
bash scripts/instalar_bajo_demanda.sh shotcraft   # -> ~/.claude/skills/video-shotcraft
bash scripts/instalar_bajo_demanda.sh stickman    # -> ~/.claude/skills/directing-stickman-videos
bash scripts/instalar_bajo_demanda.sh herk        # -> ~/herk-edit-kit, con npm ci
```
En la nube hay que repetirlo en cada sesión nueva (tarda menos de un minuto). En tu ordenador basta una vez; en Windows, desde Git Bash.

| Herramienta | Origen | Para qué | Notas |
|---|---|---|---|
| Video Shotcraft | Vincentwei1021/video-shotcraft (Apache 2.0) | Vídeos promocionales de producto con aire de cine a partir de una web real, con Remotion | Node. Revisa la licencia de la música antes de un uso comercial |
| Stickman Director | doorlessai/stickman-video-director (MIT) | Vídeos de monigotes y de pizarra, en 20 estilos, a partir de un tema o un guion | Python, Node y FFmpeg. Sus voces por defecto son edge-tts y en inglés: aquí manda la regla de voz de `CLAUDE.md` |
| Herk Edit Kit | nateherkai/herk-edit-kit (MIT) | Editar vídeos, reels y Shorts con HyperFrames: quitar silencios y fallos, montaje, subtítulos, animaciones | Es una carpeta de trabajo: Claude trabaja dentro de `~/herk-edit-kit` con las skills de su `.claude/skills/`. Algunas funciones piden claves (ElevenLabs, OpenAI, Groq, Gemini…) en su `.env` |

**Actualizar o reinstalar.** Clona los repositorios (`git clone --depth 1`) en `<carpeta>/<dueño>/<repo>` y ejecuta `python3 scripts/instalar_skills_externas.py <carpeta> [paquete …]`. Sin nombres de paquete, los reinstala todos. Cada paquete lleva un `ORIGEN.md` con el commit del que se copió y la licencia original.

## Skill de vídeos animados (`cartoon-3d-short`)

Skill externa de [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT), en la versión revisada `e3b817b`. Hace cortos verticales de 55–70 s: personajes 2D en un mundo 3D con contornos de tinta, cámaras que se deslizan, voz, música y efectos de sonido sintetizados. Se renderiza con three.js dentro de Remotion, sin generadores de vídeo con IA. Pídela por su nombre: "usa la skill cartoon-3d-short y haz un corto sobre …".

**No está en este repositorio, a propósito.** Trae fotogramas de los vídeos de otro canal, su propio `SKILL.md` pide no publicarlos y este repositorio es público. Se instala donde indica su autor, `~/.claude/skills/cartoon-3d-short/`:
- **En la nube:** el script de preparación del entorno la descarga en cada sesión, fijada al commit revisado, e instala scipy:
  ```bash
  S="${HOME:-/root}/.claude/skills/cartoon-3d-short"
  REPO=https://github.com/mromidev/claude-animated-shorts.git
  COMMIT=e3b817b6afc6cd413466d43f11ba31209e034bbf
  if [ ! -f "$S/SKILL.md" ]; then
    ( mkdir -p "$S" && cd "$S" && git init -q && git fetch -q --depth 1 "$REPO" "$COMMIT" \
      && git checkout -q FETCH_HEAD ) || echo "Aviso: no se pudo instalar cartoon-3d-short"
  fi
  pip3 install --quiet --break-system-packages scipy || echo "Aviso: no se pudo instalar scipy"
  ```
- **En tu ordenador:** `git clone https://github.com/mromidev/claude-animated-shorts.git ~/.claude/skills/cartoon-3d-short` (en Windows, la carpeta es `%USERPROFILE%\.claude\skills\cartoon-3d-short`). Después pide a Claude: "comprueba que tengo Node, Python 3 con numpy, scipy y Pillow, y FFmpeg, e instala lo que falte".

**Requisitos.** Node.js, Python 3 con numpy, scipy y Pillow, y FFmpeg. En la nube ya están: Node 22, Python 3.13 y FFmpeg 6.1. Además:
- Cada vídeo es un proyecto de Remotion con `@remotion/three`, three.js y postprocessing. Claude lo monta con `npm` al hacer el primer vídeo.
- Los modelos 3D de Kenney (CC0) van en `public/bridge/kenney/`. Si faltan, la plantilla los salta.
- Remotion copia `public/` (unos 1,3 GB) en la carpeta temporal en cada render y no lo borra. Usa una carpeta temporal en un disco grande (`REMOTION_TMP`).
- En la nube no hay tarjeta gráfica: el 3D se dibuja por software y va mucho más lento. En el PC del autor, el render final en 2K va a unos 4 fotogramas por segundo. Para el render final, mejor tu ordenador.
- Remotion necesita un Chrome. En la nube ya hay un Chromium en `/opt/pw-browsers/`, que se le puede indicar con `--browser-executable` si no puede descargar el suyo (sin probar todavía).
- La skill trae las reglas de su autor: vídeo solo en inglés, sin subtítulos, voz en un tono y exportación en 2K vertical. En este repositorio, `CLAUDE.md` cambia dos: la narración va en español y con tu voz.

**Tu voz en los vídeos.** Claude narra con un clon de tu voz en ElevenLabs. El clon se crea una sola vez, desde la web o la app de ElevenLabs (Claude no puede grabarte ni crear el clon con su conector):
1. Graba 1–2 minutos hablando tú solo, sin música ni ruido, con el tono que quieras en los vídeos.
2. En ElevenLabs: *Voices* → *Add a new voice* → *Instant Voice Clone*. Sube la grabación o grábala ahí si te lo ofrece.
3. Llámala **Mi voz**: Claude la busca por ese nombre.

La clonación necesita un plan de pago que la incluya; compruébalo en tu cuenta. Cada vídeo gasta créditos en la voz y en la transcripción. Después Claude genera `voice/voice.wav` con tu clon, saca los tiempos de cada palabra con la transcripción de ElevenLabs y los pasa al formato de la skill con `scripts/palabras_elevenlabs.py`. Los pasos exactos están en `CLAUDE.md`.

## Uso en claude.ai (chat)
1. Comprime cada carpeta de `skills/` que tenga un `SKILL.md` directamente dentro en su propio `.zip`, con la carpeta dentro. Por ejemplo, `arquitectura-edificios.zip` debe contener `arquitectura-edificios/SKILL.md`. Los paquetes externos (carpetas con `.claude-plugin/`) son plugins de Claude Code y no se suben así. Desde la raíz del repositorio:
   ```bash
   cd .claude/skills && for d in */; do [ -f "$d/SKILL.md" ] && zip -r "${d%/}.zip" "$d"; done
   ```
2. En claude.ai, ve a la sección de **Skills** de la configuración (Capacidades o Personalizar; el nombre del menú puede cambiar) y sube cada `.zip`. Los skills necesitan que esté activada la ejecución de código.
3. Opcional: pega este texto en tus **preferencias personales** de claude.ai, que es el equivalente al `CLAUDE.md`:

   > Respóndeme en español, con la conclusión primero. Trabajo en arquitectura, construcción, urbanización e ingeniería civil en España con AutoCAD, siempre con base en la normativa europea y española: CTE, medio ambiente, legalización y licencias, habitabilidad autonómica, urbanismo. También trabajo en desarrollo de software (webs, apps y plugins de AutoCAD en C#). Pregúntame la comunidad autónoma y el municipio cuando la normativa dependa de ellos. Para tareas complejas: aclara el objetivo y los supuestos, pregunta solo lo que cambie la solución, compara 2–3 alternativas con una recomendación, planifica por fases comprobables y verifica cada paso. No inventes normativa, valores ni funciones de APIs; si no estás seguro, dilo y dime dónde comprobarlo, citando el documento y el apartado.

## AutoCAD Code Pack
La librería se instala en Windows: clona `https://github.com/luanshixia/AutoCADCodePack`, abre `AutoCADCommands.sln` en Visual Studio, restaura los paquetes NuGet y compila. El montaje del proyecto y las versiones de AutoCAD compatibles están explicados en `skills/autocad-dotnet/SKILL.md`.

## Mantenimiento
- **Impeccable** está en la versión 4.13.8 (motor 0.1.42), copiada del repositorio `pbakaus/impeccable` en diciembre de 2026. Para actualizarla: `npx impeccable update` en el proyecto, o vuelve a copiar `.claude/skills/impeccable/`, `.claude/agents/impeccable-*.md` y `.claude/settings.json` desde ese repositorio. La primera vez en cada proyecto conviene ejecutar `/impeccable init`, que crea `PRODUCT.md` y `DESIGN.md`.
- La normativa está revisada a **diciembre de 2026**. En los archivos de referencia, ✔ marca lo comprobado en fuente oficial y ⚠ lo que hay que verificar.
- **Pendiente de seguir**:
  - la aprobación definitiva de la modificación del CTE (proyecto de noviembre de 2025: cero emisiones, DB-HSA, DB-SI);
  - la transposición de la EPBD 2024/1275;
  - los anejos nacionales de los Eurocódigos de segunda generación (publicación prevista hasta 2027).
- Los valores del CTE de `skills/arquitectura-edificios/referencia-cte.md` y los de `skills/ingenieria-civil-urbanizacion/referencia-ingenieria.md` son **orientativos**.
- Si repites a menudo un tipo de trabajo, como memorias o mediciones, conviene crear un skill nuevo para él con el mismo formato (`SKILL.md` con `name` y `description`).
