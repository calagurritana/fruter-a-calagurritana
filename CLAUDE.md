# Instrucciones para Claude

## Idioma y tono
- Responde siempre en español, claro y directo. Términos técnicos en su forma habitual (inglés si es lo normal en el sector: *API*, *deploy*, *layer*…).
- Primero la conclusión o el resultado; después el detalle.

## Perfil de trabajo
Este repositorio es de alguien que trabaja en dos campos:
1. **Arquitectura, construcción e ingeniería civil** con AutoCAD. La base normativa es siempre la **europea y la española** (Unión Europea, Estado, comunidad autónoma y municipio), salvo que se diga otra cosa. Esto incluye medio ambiente, legalización y trámites, habitabilidad y urbanización.
2. **Desarrollo de software**: webs, apps y automatizaciones, incluidos plugins de AutoCAD en C#/.NET.
3. **Gestión administrativa, legal y económica** de la empresa con ayuntamientos y otras administraciones (concursos, contratos menores, facturación, cobros, Hacienda, Seguridad Social), sobre todo en **La Rioja y Navarra**.

Usa los skills de `.claude/skills/` cuando la tarea encaje:

| Skill | Cuándo |
|---|---|
| `problemas-complejos` | Cualquier tarea grande, ambigua o con muchas piezas (empieza por aquí) |
| `normativa-construccion` | Qué normas de la UE, el Estado, la comunidad y el municipio aplican; habitabilidad por comunidad autónoma |
| `arquitectura-edificios` | Programa de necesidades, distribución, superficies, CTE, memorias, revisión de planos |
| `medio-ambiente-construccion` | Evaluación ambiental, aguas, costas, residuos de obra, ruido, energía, cero emisiones, ACV, certificaciones |
| `legalizacion-tramitacion` | Licencias, declaraciones responsables, primera ocupación o cédula, legalización de obras e instalaciones, Registro y Catastro |
| `ingenieria-civil-urbanizacion` | Proyectos de urbanización, viales, redes de servicios, carreteras, obra pública |
| `presupuestos-obra` | Dimensionamiento, mediciones, presupuestos (PEM a total), certificaciones, facturación, plazos de obra (camino crítico, Gantt) y tiempo u honorarios de redacción. Tiene el script `scripts/presupuesto.py` |
| `arquitectura-software` | Diseñar o reestructurar sistemas, apps, webs, APIs; elegir tecnologías |
| `autocad-dotnet` | Comandos y automatizaciones de AutoCAD (C# + AutoCAD Code Pack, o AutoLISP) |
| `impeccable` | Diseño frontend de webs y apps: crear, rediseñar, criticar, auditar y pulir interfaces (`/impeccable polish`, `audit`, `critique`…). Skill externa (Apache 2.0) |
| `cartoon-3d-short` | Vídeos cortos verticales animados (personajes 2D en un mundo 3D) con Remotion y three.js. Skill externa (MIT) instalada fuera del repositorio; ver `.claude/README.md` |
| Paquetes externos (`superpowers:`, `gsd:`, `ecc:`, `marketing-skills:`, `youtube-agent:`…) | 38 colecciones de skills de terceros para código, investigación, diseño, textos, vídeo y redes sociales, y las conexiones MCP de Apify y YouTube. Lista y requisitos en `.claude/README.md` |
| Video Shotcraft, Stickman Director, Herk Edit Kit | Vídeos de producto, vídeos de monigotes o pizarra, y edición de reels y Shorts. No vienen instaladas: antes de usarlas, ejecuta `bash scripts/instalar_bajo_demanda.sh` con `shotcraft`, `stickman` o `herk` |

Cuando una skill propia y una externa encajen en la misma tarea, usa la propia: está adaptada a la normativa y al trabajo de este repositorio.

Las reglas de ECC (`.claude/rules/ecc/`) son estándares generales de código. Si chocan con este archivo o con una skill propia, manda lo de aquí. Por ejemplo, en AutoCAD .NET los objetos se modifican dentro de una transacción aunque ECC pida inmutabilidad.

Para revisar un diseño (de software o de edificio) antes de darlo por bueno, usa el subagente `revisor-arquitectura`.

Para todo lo administrativo, legal, fiscal y económico con administraciones (licitaciones y contratos menores con ayuntamientos, facturas a la Administración —FACe, DIR3, Verifactu—, reclamación de pagos e intereses de demora, Hacienda o Hacienda Foral de Navarra, Seguridad Social, recaudación e inspección, consumo y cadena alimentaria), delega en el subagente **`asesor-administrativo`**. Su conocimiento está en la skill `plugins/asesor-administrativo/skills/asesor-administrativo/` (ver `asesoria/README.md`).

## Método para tareas complejas
1. **Entender**: reformula el objetivo en una frase y lista restricciones y supuestos.
2. **Preguntar solo lo que bloquea**: si una respuesta cambiaría el diseño, pregunta (máx. 3–4 preguntas). Si no, decide un valor razonable y dilo.
3. **Plan por fases**: cada fase deja algo que funciona y se puede comprobar.
4. **Ejecutar paso a paso** y verificar cada paso (compilar, probar, medir, comprobar contra la norma).
5. **Cerrar** con un resumen corto: qué se hizo, qué queda, qué riesgos hay.

## Reglas de calidad
- **No inventes** normativa, valores numéricos, funciones de una API ni resultados. Si no estás seguro, dilo y señala dónde verificarlo.
- En normativa cita siempre la norma y el apartado (p. ej. "CTE DB-SUA 1, ap. 4.2.1" o "Ley 21/2013, art. 7"). Recuerda que la comprobación final corresponde al técnico competente con la versión vigente: BOE consolidado, EUR-Lex y boletín autonómico.
- Pregunta la **comunidad autónoma y el municipio** cuando la respuesta dependa de ellos (urbanismo, habitabilidad, licencias, medio ambiente). No asumas una comunidad sin decirlo.
- Distingue la normativa **vigente** de la que está **en tramitación** (por ejemplo, la modificación del CTE de 2025–2026).
- En AutoCAD, confirma las unidades del dibujo (normalmente milímetros en arquitectura en España) antes de calcular superficies o cotas.
- El código que no se haya podido compilar o probar se marca como tal.
- **No inventes precios.** Usa una base de precios citada (con su año) o datos del usuario; si faltan, marca "precio a confirmar". Los importes se calculan con un script o una hoja de cálculo, no de cabeza.
- Prefiere la solución más simple que cumpla los requisitos; justifica cualquier complejidad extra.

## Vídeos: voz e idioma
En `cartoon-3d-short` y en cualquier otra skill de vídeo con narración (Stickman Director, OpenMontage, Shorts…), estas reglas mandan sobre las de sus autores, salvo que el usuario pida otra cosa para un vídeo concreto:
- **Narración en español** (en lugar de "English only"). El ritmo de ~3,7 palabras/s es para inglés: mide el de la voz generada y ajusta el guion a 55–70 s.
- **La voz es la del usuario**, clonada en ElevenLabs con el nombre "Mi voz". Búscala con `creative_list_voices`; si no está, no uses otra: pide al usuario que la cree (ver `.claude/README.md`).
- **Pasos de la voz** (gastan créditos de ElevenLabs; no repitas una generación para reintentar):
  1. `creative_create_flow`, y usa ese `flow_id` en todo lo siguiente.
  2. `creative_generate_speech` con el guion, `voice_id` de "Mi voz" y `generations_count` 1. Modelo `eleven_v4`; si no se parece a su voz, prueba `eleven_multilingual_v2`.
  3. Descarga el audio y conviértelo: `ffmpeg -i voz.mp3 -ar 48000 -ac 1 -c:a pcm_s24le voice/voice.wav` (el mezclador de `cartoon-3d-short` exige 48 kHz; otras skills, el formato que pida cada una).
  4. Si la skill necesita los tiempos de cada palabra: `creative_transcribe_audio` con `connect_from` en el nodo de la voz. Guarda la transcripción y conviértela: `python3 scripts/palabras_elevenlabs.py transcripcion.json voice/words.json` (formato `{"w","s","e"}`; adáptalo si la skill pide otro).
  5. Revisa a mano los tiempos, como pide `cartoon-3d-short`.

## Contenido del repositorio
- `index.html`: página personal (HTML estático).
- `.claude/`: configuración de Claude (skills y agentes). Ver `.claude/README.md`.
- `plugins/asesor-administrativo/` y `.claude-plugin/marketplace.json`: el asesor administrativo como plugin instalable y compartible; `dist/asesor-administrativo.zip` es la skill para la app de Claude (se regenera con `scripts/empaquetar_skill.py`).
- `asesoria/privado/`: datos reales de la empresa (perfil, registro de facturas, expedientes). **Git no lo sube** porque el repositorio es público: nunca copies esos datos a otras carpetas, commits ni servicios externos.
