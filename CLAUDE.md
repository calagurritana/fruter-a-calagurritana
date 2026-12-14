# Instrucciones del proyecto

Repositorio personal de Aymane Isfi. Contiene la página personal (`index.html`)
y la **asesoría administrativa, legal y económica** de la empresa (`asesoria/`).

## Cuándo usar el agente `asesor-administrativo`

Delega en el subagente `asesor-administrativo` (`.claude/agents/`) cualquier
tarea sobre:

- licitaciones, concursos y contratos menores con ayuntamientos u otras
  administraciones (La Rioja, Navarra o el resto de España);
- facturas a administraciones (FACe, DIR3, Facturae), Verifactu y factura
  electrónica;
- reclamación de pagos e intereses de demora;
- Hacienda (AEAT o Hacienda Foral de Navarra), Seguridad Social, recaudación,
  embargos, aplazamientos, requerimientos e inspecciones;
- economía de la empresa: costes, precios de oferta, financiación;
- derecho del consumidor, cadena alimentaria y normas de venta de fruta.

## Reglas

- Responde en español.
- Cita norma y artículo; no inventes referencias. Verifica en fuentes oficiales
  las cifras que cambian (`plugins/asesor-administrativo/skills/asesor-administrativo/normativa/datos-vigentes.md`).
- No envíes datos de la empresa, de clientes ni de personas a servicios
  externos.
- Los datos reales (perfil, registro de facturas, expedientes) van en
  `asesoria/privado/`, que git **no** sube: el repositorio es público.
