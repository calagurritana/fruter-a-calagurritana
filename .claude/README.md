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
| `skills/diseno-interior/` | Diseño interior de una estancia: plano amueblado DXF (mm, capas de AutoCAD), vistas 3D y presupuesto en Excel con precios, tiendas y enlaces, generados desde un único JSON con `scripts/estancia.py`. Ejemplo en `ejemplos/dormitorio-3x3.json` |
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

   > Respóndeme en español, con la conclusión primero. Trabajo en arquitectura, construcción, urbanización e ingeniería civil en España con AutoCAD, siempre con base en la normativa europea y española: CTE, medio ambiente, legalización y licencias, habitabilidad autonómica, urbanismo. También trabajo en desarrollo de software (webs, apps y plugins de AutoCAD en C#). Pregúntame la comunidad autónoma y el municipio cuando la normativa dependa de ellos. Para tareas complejas: aclara el objetivo y los supuestos, pregunta solo lo que cambie la solución, compara 2–3 alternativas con una recomendación, planifica por fases comprobables y verifica cada paso. No inventes normativa, valores ni funciones de APIs; si no estás seguro, dilo y dime dónde comprobarlo, citando el documento y el apartado.

## Compartir con un cliente
La carpeta `../entrega-cliente/` genera un paquete listo para entregar:
```bash
python3 entrega-cliente/empaquetar.py --version 1.0
```
Crea `dist/paquete-skills-v1.0.zip` con:
- un `.zip` por skill para claude.ai, con la descripción corta (≤ 200 caracteres, el límite que indica la ayuda de claude.ai);
- la versión completa para Claude Code: skills, agente y la plantilla `CLAUDE.md`;
- la guía `LEEME-INSTALACION.md`.

El script valida los nombres, las descripciones y la estructura de los zips antes de generar el paquete. Si cambias o añades un skill, actualiza su descripción corta en `DESCRIPCION_CORTA`, dentro de `empaquetar.py`. Antes de enviarlo, rellena la sección "Autoría y condiciones de uso" de la guía.

## AutoCAD Code Pack
La librería se instala en Windows: clona `https://github.com/luanshixia/AutoCADCodePack`, abre `AutoCADCommands.sln` en Visual Studio, restaura los paquetes NuGet y compila. El montaje del proyecto y las versiones de AutoCAD compatibles están explicados en `skills/autocad-dotnet/SKILL.md`.

## Mantenimiento
- La normativa está revisada a **diciembre de 2026**. En los archivos de referencia, ✔ marca lo comprobado en fuente oficial y ⚠ lo que hay que verificar.
- **Pendiente de seguir**:
  - la aprobación definitiva de la modificación del CTE (proyecto de noviembre de 2025: cero emisiones, DB-HSA, DB-SI);
  - la transposición de la EPBD 2024/1275;
  - los anejos nacionales de los Eurocódigos de segunda generación (publicación prevista hasta 2027).
- Los valores del CTE de `skills/arquitectura-edificios/referencia-cte.md` y los de `skills/ingenieria-civil-urbanizacion/referencia-ingenieria.md` son **orientativos**.
- Si repites a menudo un tipo de trabajo, como memorias o mediciones, conviene crear un skill nuevo para él con el mismo formato (`SKILL.md` con `name` y `description`).
