# Skills de Claude para arquitectura, construcción, urbanización y software

**Versión 1.0 · normativa revisada a diciembre de 2026**

Estos skills enseñan a Claude a trabajar como un asistente técnico en España: normativa europea, estatal, autonómica y municipal, CTE, medio ambiente, licencias y legalización, habitabilidad, urbanización e ingeniería civil, mediciones y presupuestos, plazos de obra, AutoCAD y arquitectura de software. Claude los usa solo cuando la tarea encaja con alguno.

## 1. Qué contiene el paquete

| Carpeta o archivo | Para qué |
|---|---|
| `1-claude-ai/` | Un `.zip` por skill, para subirlos a claude.ai (web, escritorio y móvil) |
| `2-claude-code/.claude/skills/` | Los mismos skills para Claude Code |
| `2-claude-code/.claude/agents/revisor-arquitectura.md` | Subagente que revisa diseños y devuelve los problemas por gravedad (solo Claude Code) |
| `2-claude-code/CLAUDE.md` | Plantilla de instrucciones generales: idioma, método y reglas de calidad |
| `LEEME-INSTALACION.md` | Esta guía |

| Skill | Qué hace |
|---|---|
| `problemas-complejos` | Método para tareas grandes o ambiguas: supuestos, alternativas, plan por fases y verificación |
| `normativa-construccion` | Qué normas aplican (UE, Estado, comunidad autónoma, municipio), con habitabilidad por comunidad |
| `arquitectura-edificios` | Programa de necesidades, superficies, CTE, accesibilidad, memorias, revisión de planos, capas de AutoCAD |
| `medio-ambiente-construccion` | Evaluación ambiental, aguas, costas, ruido, residuos y amianto, energía, cero emisiones, ACV, certificaciones |
| `legalizacion-tramitacion` | Licencias, declaración responsable, primera ocupación o cédula, obra nueva, Registro y Catastro, obras sin licencia |
| `ingenieria-civil-urbanizacion` | Viario, accesibilidad del espacio público, firmes, redes de servicios, drenaje, alumbrado, carreteras, obra pública |
| `presupuestos-obra` | Mediciones, presupuestos, certificaciones, facturación e IVA, plazos de obra (camino crítico, Gantt) y honorarios. Incluye un script que calcula y exporta a Excel |
| `diseno-interior` | Plano amueblado en DXF, vistas 3D y presupuesto en Excel con precio, tienda y enlace de cada elemento, a partir de las medidas de una estancia |
| `arquitectura-software` | Diseño de sistemas, apps, webs y APIs, con diagramas y registros de decisión |
| `autocad-dotnet` | Plugins de AutoCAD en C#/.NET (AutoCAD Code Pack) y AutoLISP |

Puedes instalar todos o solo los que te interesen. Los skills `presupuestos-obra` y `diseno-interior` traen scripts de Python que Claude ejecuta por ti.

## 2. Instalación en claude.ai

Los skills están disponibles en los planes Free, Pro, Max, Ultra, Team y Enterprise. La interfaz puede aparecer en inglés; abajo van los nombres en los dos idiomas.

1. **Activa la ejecución de código.** En *Configuración → Capacidades* (*Settings → Capabilities*), activa **Ejecución de código y creación de archivos** (*Code execution and file creation*; en la configuración nueva se llama *Create and edit files*). Sin esto los skills no funcionan.
2. **Sube cada skill.** Ve a [claude.ai/customize/skills](https://claude.ai/customize/skills). Pulsa **Añadir → Subir skill** (*Add → Upload skill*); si no aparece, usa **Subir plugin** (*Upload plugin*). Otra ruta: *Personalizar → Skills → "+" → Crear skill → Subir un skill*.
3. **Elige el `.zip`** de la carpeta `1-claude-ai/` y confirma. Repite con cada skill. **No descomprimas ni renombres los zips**: claude.ai exige que la carpeta del skill vaya dentro con su nombre exacto.
4. **Comprueba que el interruptor** de cada skill está activado.
5. **Opcional: preferencias personales.** En la configuración de tu perfil, pega este texto en las preferencias personales. Hace en claude.ai lo mismo que el `CLAUDE.md` en Claude Code:

   > Respóndeme en español, con la conclusión primero. Trabajo en arquitectura, construcción, urbanización e ingeniería civil en España con AutoCAD, siempre con base en la normativa europea y española: CTE, medio ambiente, legalización y licencias, habitabilidad autonómica, urbanismo. Pregúntame la comunidad autónoma y el municipio cuando la normativa dependa de ellos. Para tareas complejas: aclara el objetivo y los supuestos, pregunta solo lo que cambie la solución, compara 2–3 alternativas con una recomendación, planifica por fases comprobables y verifica cada paso. No inventes normativa, valores, precios ni funciones de APIs; si no estás seguro, dilo y dime dónde comprobarlo, citando el documento y el apartado.

**Planes Team y Enterprise.** El propietario o administrador de la organización tiene que activarlo antes, en *Configuración de la organización → Plugins y skills* (*Organization settings → Plugins & skills*). En la pestaña de políticas activa la ejecución de código y creación de archivos y los *Skills*. Para que los miembros puedan subir los suyos, activa también *User-created skills* o *Members can create plugins*. Después, un skill subido se puede compartir con compañeros desde el menú **⋯ → Compartir** del propio skill.

## 3. Instalación en Claude Code

Necesitas Claude Code y, para el script de presupuestos, Python 3. Para exportar a Excel instala también `openpyxl` con `pip install openpyxl`.

**Opción A: solo para un proyecto.** Copia el contenido de `2-claude-code/` (la carpeta `.claude` y el `CLAUDE.md`) en la raíz del proyecto. Si el proyecto ya tiene `CLAUDE.md`, añade el texto de la plantilla al final en vez de sustituirlo.

**Opción B: para todos tus proyectos.** Copia los skills y el agente en tu carpeta personal de Claude.

macOS o Linux:
```bash
mkdir -p ~/.claude/skills ~/.claude/agents
cp -R 2-claude-code/.claude/skills/* ~/.claude/skills/
cp 2-claude-code/.claude/agents/*.md ~/.claude/agents/
```

Windows (PowerShell):
```powershell
New-Item -ItemType Directory -Force "$HOME\.claude\skills", "$HOME\.claude\agents" | Out-Null
Copy-Item -Recurse -Force "2-claude-code\.claude\skills\*" "$HOME\.claude\skills\"
Copy-Item -Force "2-claude-code\.claude\agents\*.md" "$HOME\.claude\agents\"
```

Para las instrucciones generales, copia el texto de `2-claude-code/CLAUDE.md` en `~/.claude/CLAUDE.md`, que se aplica a todos los proyectos. Si ya tienes ese archivo, añade el texto al final.

Cierra y vuelve a abrir Claude Code. Para comprobar que están cargados, pregunta: "¿Qué skills tienes disponibles?"

## 4. Cómo usarlos

No hace falta nombrarlos: Claude elige el skill cuando la tarea encaja. Si quieres forzar uno, nómbralo. Ejemplos:

- "¿Qué normativa aplica a la rehabilitación de un edificio de 6 viviendas en Logroño?"
- "Revisa este programa de necesidades de una vivienda unifamiliar contra el CTE DB-SUA y DB-SI."
- "Tengo una ampliación hecha sin licencia hace 8 años en Valencia. ¿Cómo la legalizo?"
- "Con este CSV de partidas, calcula el presupuesto con GG 13 %, BI 6 % e IVA 10 %, el plazo y el camino crítico, y expórtalo a Excel."
- "Prepara la certificación n.º 3 a partir de estas mediciones a origen."
- "Mi dormitorio mide 3 x 3 m, puerta de 90 cm en el centro de la pared izquierda y ventana enfrente: diseña la distribución con cama doble y armario, con plano, vista 3D y presupuesto."
- "Predimensiona la red de pluviales de esta urbanización con drenaje sostenible."
- "Escribe un comando de AutoCAD en C# que haga un cuadro de superficies de las polilíneas de la capa A-RECINTO."
- "Usa el skill problemas-complejos para planificar la app de gestión de mi estudio."

En Claude Code también puedes pedir: "Pásale el revisor-arquitectura a este diseño."

**Script de presupuestos.** En claude.ai, adjunta tu CSV de partidas y pide el cálculo: Claude ejecuta el script por ti. En Claude Code también puedes lanzarlo a mano:
```bash
python3 ~/.claude/skills/presupuestos-obra/scripts/presupuesto.py partidas.csv --gg 13 --bi 6 --iva 10 --xlsx presupuesto.xlsx --gantt
```
Hay un ejemplo de formato en `presupuestos-obra/scripts/ejemplo_partidas.csv`.

## 5. Fiabilidad y responsabilidad

- **Contenido orientativo.** Los skills ayudan a preparar y revisar trabajo técnico, pero no sustituyen al técnico competente. La comprobación final corresponde a quien firma, con la versión vigente de cada norma: BOE consolidado, EUR-Lex, boletín autonómico y ordenanzas municipales.
- **Normativa revisada a diciembre de 2026.** En los archivos de referencia, ✔ marca lo comprobado en fuente oficial y ⚠ lo que hay que verificar.
- **Cambios pendientes de seguir:**
  - la modificación del CTE (proyecto de noviembre de 2025);
  - la transposición de la Directiva (UE) 2024/1275 de eficiencia energética de los edificios;
  - los anejos nacionales de los Eurocódigos de segunda generación;
  - las fechas de la factura electrónica obligatoria y de Verifactu.
- **Precios.** Los skills no traen precios. Claude usa una base de precios que tú indiques (con su año) o tus propios datos; si faltan, marca "precio a confirmar". Los importes se calculan con el script o una hoja de cálculo.
- **Código.** Los ejemplos de AutoCAD en C# y AutoLISP no se han compilado ni probado en AutoCAD; pruébalos antes de usarlos en producción.
- **Privacidad.** Los skills no contienen datos personales, claves ni contraseñas. No añadas credenciales a un skill: quien lo reciba tendrá sus archivos.

## 6. Actualizaciones

Cuando recibas una versión nueva:
- **En claude.ai**, borra el skill antiguo y sube el `.zip` nuevo.
- **En Claude Code**, sustituye las carpetas de los skills por las nuevas.

## 7. Problemas frecuentes

| Problema | Solución |
|---|---|
| No aparece la opción de subir skills | Activa la ejecución de código (paso 2.1). En Team o Enterprise, pide al administrador que active los skills. |
| Error "Skill folder name doesn't match the skill name" | Sube el `.zip` tal como viene, sin descomprimirlo ni renombrarlo. |
| Claude no usa el skill | Comprueba que el interruptor está activado y nómbralo en la petición: "usa el skill presupuestos-obra…". |
| El Excel no se genera en Claude Code | Instala `openpyxl` con `pip install openpyxl`. |
| La respuesta depende de tu comunidad o municipio | Indícalos al principio de la conversación. |

## 8. Autoría y condiciones de uso

Preparado por: **[nombre del estudio o del profesional]** · Contacto: **[correo o teléfono]**

[Condiciones de uso: por ejemplo, "uso interno del cliente; no redistribuir sin autorización".]
