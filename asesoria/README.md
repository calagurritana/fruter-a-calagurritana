# Asesoría administrativa, legal y económica

Un **agente de Claude Code** (`asesor-administrativo`) especializado en:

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

## Cómo usarlo

Abre Claude Code en este repositorio y pide lo que necesites. Puedes nombrar
el agente o dejar que Claude lo elija:

- «Usa el asesor-administrativo: el Ayuntamiento de X me debe 3 facturas de
  marzo, ¿cuánto puedo reclamar y cómo?»
- «Revisa este pliego (adjunto) y dime si me puedo presentar al lote de fruta.»
- «Prepara la declaración responsable para el contrato nº …»
- «Me ha llegado un requerimiento de Hacienda, ¿qué hago?»
- «¿Me afecta Verifactu y desde cuándo?»
- «Calcula el precio de oferta para suministrar fruta a 3 colegios 2 veces por
  semana.»

**Primera vez**: pide «rellena conmigo el perfil de la empresa». El agente
creará `privado/perfil-empresa.md` y te hará las preguntas necesarias.

## Contenido

| Carpeta / fichero | Qué es |
|---|---|
| `../.claude/agents/asesor-administrativo.md` | Definición del agente (rol, método, límites) |
| `normativa/` | Resúmenes por materia con normas y artículos, y `datos-vigentes.md` con las cifras que cambian (umbrales, tipos, fechas) |
| `plantillas/` | Checklist de licitación, declaración responsable, comprobación de facturas, reclamación de pago, recurso especial, dossier de prueba, perfil de empresa y registro de facturas |
| `herramientas/intereses_demora.py` | Calculadora de intereses de demora y costes de cobro |
| `privado/` | **Tus datos reales**. No se sube a GitHub (el repositorio es público). Lee `privado/README.md` |

## Calculadora de intereses

```bash
# Una factura (sin --pago calcula hasta hoy)
python3 asesoria/herramientas/intereses_demora.py \
  --total "2.450,80" --entrega 31/03/2026 --registro 05/04/2026 --pago 15/09/2026

# Todas las facturas del registro, con informe para adjuntar a la reclamación
python3 asesoria/herramientas/intereses_demora.py \
  --csv asesoria/privado/registro-facturas.csv \
  --informe asesoria/privado/informe-intereses.md
```

Los tipos por semestre están en `herramientas/tipos_demora.csv`. Los marcados
"verificar" deben confirmarse en el BOE antes de presentar una reclamación.

## Aviso

El agente da orientación jurídica, fiscal y económica fundamentada en normas
y artículos, y avisa cuando algo debe verificarse. No sustituye a un abogado,
asesor fiscal o graduado social en asuntos con riesgo alto (inspecciones,
sanciones, pleitos, recursos con plazo corto o importes importantes).
