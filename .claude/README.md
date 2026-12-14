# Configuración de Claude

Esta carpeta adapta Claude para trabajar en **arquitectura de edificios con AutoCAD** y en **arquitectura de software**, y para resolver tareas complejas con método.

## Contenido

| Ruta | Qué es |
|---|---|
| `../CLAUDE.md` | Instrucciones generales: idioma, método de trabajo y reglas de calidad. Claude Code lo lee siempre en este repositorio. |
| `skills/problemas-complejos/` | Método para descomponer, decidir, planificar y verificar tareas grandes |
| `skills/arquitectura-software/` | Diseño de sistemas: requisitos, alternativas, diagramas C4 y de datos, ADRs, riesgos, plan por fases |
| `skills/arquitectura-edificios/` | Programa de necesidades, superficies, CTE, accesibilidad, memorias, revisión de planos y capas de AutoCAD |
| `skills/autocad-dotnet/` | Plugins de AutoCAD en C# (AutoCAD Code Pack) y AutoLISP, con ejemplos de cuadro de superficies |
| `agents/revisor-arquitectura.md` | Subagente que revisa un diseño y devuelve los problemas por orden de gravedad |

## Uso en Claude Code
No hay que hacer nada: al abrir Claude Code en este repositorio se cargan `CLAUDE.md`, los skills y el agente.

- Los skills se activan solos cuando la tarea encaja. También puedes pedirlos por su nombre, por ejemplo: "usa el skill arquitectura-edificios para revisar este programa de necesidades".
- Para usar el revisor, pide: "pásale el revisor-arquitectura a este diseño".

## Uso en claude.ai (chat)
1. Comprime cada carpeta de `skills/` en su propio `.zip`, con la carpeta dentro. Por ejemplo, `arquitectura-edificios.zip` debe contener `arquitectura-edificios/SKILL.md`. Desde esta carpeta:
   ```bash
   cd .claude/skills && for d in */; do zip -r "${d%/}.zip" "$d"; done
   ```
2. En claude.ai, ve a la sección de **Skills** de la configuración (Capacidades o Personalizar; el nombre del menú puede cambiar) y sube cada `.zip`. Los skills necesitan que esté activada la ejecución de código.
3. Opcional: pega este texto en tus **preferencias personales** de claude.ai, que es el equivalente al `CLAUDE.md`:

   > Respóndeme en español, con la conclusión primero. Trabajo en arquitectura de edificios en España (AutoCAD, CTE) y en desarrollo de software (webs, apps y plugins de AutoCAD en C#). Para tareas complejas: aclara el objetivo y los supuestos, pregunta solo lo que cambie la solución, compara 2–3 alternativas con una recomendación, planifica por fases comprobables y verifica cada paso. No inventes normativa, valores ni funciones de APIs; si no estás seguro, dilo y dime dónde comprobarlo, citando el documento y el apartado.

## AutoCAD Code Pack
La librería se instala en Windows: clona `https://github.com/luanshixia/AutoCADCodePack`, abre `AutoCADCommands.sln` en Visual Studio, restaura los paquetes NuGet y compila. El montaje del proyecto y las versiones de AutoCAD compatibles están explicados en `skills/autocad-dotnet/SKILL.md`.

## Mantenimiento
- Los valores del CTE de `skills/arquitectura-edificios/referencia-cte.md` son **orientativos**. Revísalos cuando se publique una actualización del CTE.
- Si repites a menudo un tipo de trabajo, como memorias o mediciones, conviene crear un skill nuevo para él con el mismo formato (`SKILL.md` con `name` y `description`).
