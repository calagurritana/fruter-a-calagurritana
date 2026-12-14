# Carpeta privada (no se sube a GitHub)

Todo lo que pongas aquí está excluido por `.gitignore`, porque el repositorio
es **público**. Aquí van los datos reales:

```
privado/
  perfil-empresa.md            ← copia de ../plantillas/perfil-empresa.md, rellenada
  registro-facturas.csv        ← copia de ../plantillas/registro-facturas.csv
  expedientes/
    ayto-<municipio>/
      <año>-<nº-expediente>-<objeto-corto>/
        checklist-licitacion.md
        dossier-prueba.md
        calculo-intereses.md   ← generado con la calculadora
        reclamacion-pago.md
        documentos/            ← pliegos, oferta, albaranes, facturas, justificantes
```

Nombra los documentos `AAAA-MM-DD_tipo_descripcion.pdf`
(p. ej. `2026-03-31_albaran_0123_colegio.pdf`).

## ⚠️ Importante: dónde se conservan estos datos

Como no se suben a GitHub, **solo existen en el ordenador o en la sesión donde
se crearon**. En una sesión de Claude Code en la nube el contenedor se borra
al cabo de un tiempo, y con él esta carpeta. Opciones:

1. **Recomendado**: hacer el repositorio **privado** en GitHub (Settings →
   General → Danger Zone → Change visibility) y después borrar las dos líneas
   de `asesoria/privado` en `.gitignore`. Así los datos se guardan en GitHub
   sin ser públicos.
2. Trabajar con Claude Code en tu propio ordenador (la carpeta se queda en tu
   disco) y hacer copias de seguridad.
3. Descargar los ficheros al terminar cada sesión.
