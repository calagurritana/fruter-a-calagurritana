# Aymane Isfi

Repositorio personal de Aymane Isfi.

- `index.html` — página personal.
- `caza/` — **app del coto de caza LR-10222 (Miralbueno)** para el móvil: sigue
  el GPS y avisa con pitidos, voz y vibración al acercarte al límite o salir del
  coto; el coto se pinta de rojo los días y horas en que no se puede cazar (veda);
  grupos para veros en el mapa, hablar como con un walkie-talkie y mandaros avisos
  (todo cifrado).
  Abrir: https://calagurritana.github.io/fruter-a-calagurritana/caza/ ·
  instrucciones en [`caza/README.md`](caza/README.md).
- `movil/` — la misma app como **APK para Android** (avisa con el móvil bloqueado),
  compilada por GitHub Actions: [descargar](https://github.com/calagurritana/fruter-a-calagurritana/releases/download/android/coto-miralbueno.apk).
- `plugins/asesor-administrativo/` — **asesor administrativo, legal y
  económico** para Claude: contratación pública con ayuntamientos, facturas a
  la Administración, cobros e intereses de demora, Hacienda, Seguridad Social,
  consumo y cadena alimentaria (normativa UE, estatal, La Rioja y Navarra).
  Más detalles en [`asesoria/README.md`](asesoria/README.md).
- `.claude/skills/gestion-correo/` y `.claude/agents/gestor-correo.md` —
  **gestor del correo** (Gmail): resumen cada mañana, avisos cuando llega algo
  importante, pendientes de respuesta y borradores. Para la app de Claude:
  [`dist/gestion-correo.zip`](dist/gestion-correo.zip).
- `.claude/` — configuración de Claude para arquitectura, construcción,
  urbanización, ingeniería civil, software y AutoCAD (ver abajo).

## Cómo instalar el asesor (para cualquier persona)

### Opción A · Claude Code (terminal, escritorio o web)

Dentro de Claude Code, escribe estos dos comandos:

```
/plugin marketplace add calagurritana/fruter-a-calagurritana
/plugin install asesor-administrativo@calagurritana
```

O en un solo paso (Claude Code 2.1.275 o posterior):

```
/plugin install asesor-administrativo --marketplace calagurritana/fruter-a-calagurritana
```

Después reinicia Claude Code si te lo pide y pide, por ejemplo: «Usa el
asesor-administrativo: el ayuntamiento me debe tres facturas de marzo, ¿cuánto
puedo reclamar?». Para recibir las mejoras: `/plugin update`.

### Opción B · App de Claude (claude.ai, escritorio o móvil)

1. Descarga [`dist/asesor-administrativo.zip`](dist/asesor-administrativo.zip)
   (botón «Download raw file» en GitHub). No lo descomprimas.
2. En Claude, activa la **ejecución de código** en *Configuración →
   Capacidades*.
3. Ve a **Personalizar → Skills** (o *Plugins* según la cuenta), pulsa **+ /
   Añadir** → **Subir skill** y elige el ZIP.
4. Pide, por ejemplo: «Revisa este pliego y dime si me puedo presentar».

En la app funciona como *skill* (no como subagente) y los documentos que
prepare te los dará como archivos para descargar.

### Opción C · Copiar el repositorio

`git clone https://github.com/calagurritana/fruter-a-calagurritana` y abrir
Claude Code en esa carpeta: el agente se carga solo desde `.claude/agents/`.

> ⚠️ Cada persona guarda sus datos reales (clientes, facturas, expedientes) en
> `asesoria/privado/` de su propia carpeta de trabajo, nunca en un repositorio
> público. El asesor orienta con normas y artículos, pero no sustituye a un
> abogado, asesor fiscal o graduado social en asuntos de riesgo.

## Configuración de Claude

Este repositorio incluye una configuración de Claude para arquitectura, construcción, urbanización e ingeniería civil según la normativa europea y española (CTE, medio ambiente, legalización, habitabilidad), arquitectura de software, AutoCAD y resolución de tareas complejas: ver [`CLAUDE.md`](CLAUDE.md) y [`.claude/README.md`](.claude/README.md).
