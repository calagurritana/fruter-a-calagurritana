# Asesoría administrativa, legal y económica

Un asesor para Claude especializado en:

- contratación pública con ayuntamientos y otras administraciones (Ley 9/2017
  y, en Navarra, Ley Foral 2/2018);
- facturación a la Administración (FACe, DIR3, Facturae), Verifactu y factura
  electrónica;
- cobro de facturas e intereses de demora (Ley 3/2004);
- Hacienda (AEAT y Hacienda Foral de Navarra), Seguridad Social, recaudación,
  embargos, aplazamientos e inspecciones;
- economía y financiación de la empresa (precios de oferta, baja temeraria,
  tesorería, factoring);
- derecho del consumidor, comercio y cadena alimentaria;
- normativa europea, estatal y autonómica, en especial **La Rioja** y
  **Navarra**.

Para instalarlo o compartirlo, mira el [README principal](../README.md).

## Dónde está cada cosa

| Ruta | Qué es |
|---|---|
| `plugins/asesor-administrativo/skills/asesor-administrativo/SKILL.md` | **El cerebro**: rol, método de trabajo, formato y límites. Es la única fuente: el agente y el ZIP salen de aquí |
| `…/normativa/` | Resúmenes por materia con normas y artículos; `datos-vigentes.md` con las cifras que cambian |
| `…/plantillas/` | Checklist de licitación, declaración responsable, comprobación de facturas, reclamación de pago, recurso especial, dossier de prueba, perfil de empresa y registro de facturas |
| `…/herramientas/intereses_demora.py` | Calculadora de intereses de demora y costes de cobro |
| `plugins/asesor-administrativo/agents/` | Subagente del plugin (Claude Code) |
| `.claude/agents/asesor-administrativo.md` | Subagente para trabajar en este repositorio |
| `.claude-plugin/marketplace.json` | Catálogo para instalarlo con `/plugin` |
| `dist/asesor-administrativo.zip` | Skill empaquetada para subirla a la app de Claude |
| `asesoria/privado/` | **Tus datos reales**. No se sube a GitHub. Lee `privado/README.md` |

## Calculadora de intereses

```bash
S=plugins/asesor-administrativo/skills/asesor-administrativo
# Una factura (sin --pago calcula hasta hoy)
python3 $S/herramientas/intereses_demora.py \
  --total "2.450,80" --entrega 31/03/2026 --registro 05/04/2026 --pago 15/09/2026

# Todas las facturas del registro, con informe para adjuntar a la reclamación
python3 $S/herramientas/intereses_demora.py \
  --csv asesoria/privado/registro-facturas.csv \
  --informe asesoria/privado/informe-intereses.md
```

Los tipos por semestre están en `herramientas/tipos_demora.csv`. Los marcados
"verificar" deben confirmarse en el BOE antes de presentar una reclamación.

## Al cambiar algo (mantenimiento)

1. Edita los ficheros de `plugins/asesor-administrativo/skills/asesor-administrativo/`.
2. Sube la versión en `plugins/asesor-administrativo/.claude-plugin/plugin.json`
   y en `.claude-plugin/marketplace.json` (p. ej. 1.0.0 → 1.1.0) para que
   `/plugin update` la detecte.
3. Regenera el ZIP: `python3 scripts/empaquetar_skill.py`.
4. Comprueba: `claude plugin validate .`
