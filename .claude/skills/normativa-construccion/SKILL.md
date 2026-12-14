---
name: normativa-construccion
description: Identifica y aplica la normativa de construcción europea y española que afecta a un proyecto. Cubre los cuatro niveles (Unión Europea, Estado, comunidad autónoma y municipio) para edificación, estructuras y Eurocódigos, productos de construcción y marcado CE, instalaciones, energía, accesibilidad, suelo y urbanismo, vivienda y habitabilidad. Incluye una tabla de normas de habitabilidad por comunidad autónoma. Úsalo cuando el usuario pregunte qué normas aplican a una obra, edificio, reforma, cambio de uso, urbanización o infraestructura, o necesite justificar el cumplimiento normativo en una memoria.
---

# Normativa de construcción: Unión Europea y España

## Reglas
1. **Nunca inventes** el número, la fecha o el artículo de una norma. Si no estás seguro, di "verificar" e indica dónde hacerlo.
2. **Cita completa**: rango, número/año, fecha si la sabes, y el artículo o apartado. Ejemplo: "RD 314/2006 (CTE), DB-SI 3, ap. 4.2".
3. **Indica la vigencia**. Las referencias de este skill están revisadas a **diciembre de 2026**. Recomienda comprobar siempre el **texto consolidado**:
   - normas estatales: **BOE** (boe.es, "Legislación consolidada");
   - normas de la UE: **EUR-Lex**;
   - normas autonómicas: el boletín oficial de cada comunidad;
   - CTE: **codigotecnico.org**.
4. **Jerarquía y competencias**:
   - La normativa de la UE se aplica directamente (reglamentos) o a través de la ley española que la incorpora (directivas).
   - El Estado fija la normativa básica: LOE, CTE, TRLSRU y reglamentos de instalaciones.
   - Las comunidades autónomas regulan el urbanismo, la vivienda y habitabilidad, la parte autonómica de medio ambiente y la accesibilidad propia.
   - Los ayuntamientos aplican el planeamiento (PGOU) y sus ordenanzas, y conceden las licencias.
   - Si hay conflicto entre normas, se aplica la **más exigente** compatible con la competencia de cada administración. Dilo explícitamente.
5. **Responsabilidad**: el cumplimiento lo firma el técnico competente. Las respuestas de Claude son apoyo técnico, no dictamen jurídico.

## Método: qué normativa aplica

Antes de responder, determina (o pregunta):

| Dato | Por qué importa |
|---|---|
| País, **comunidad autónoma** y **municipio** | Urbanismo, habitabilidad, medio ambiente, accesibilidad autonómica y ordenanzas |
| **Uso** (vivienda, comercial, industrial, docente…) | DB del CTE, SI, RSCIEI y licencia de actividad |
| **Intervención** (obra nueva, ampliación, reforma, cambio de uso, rehabilitación, demolición, urbanización) | Alcance de aplicación del CTE en edificios existentes y tipo de título habilitante |
| **Clase de suelo** (urbano, urbanizable, rústico o no urbanizable, protegido) | Qué se puede hacer y qué autorizaciones hacen falta |
| **Afecciones** (carreteras, cauces, costas, patrimonio, Red Natura, aeropuertos, ferrocarril) | Autorizaciones sectoriales previas |
| **Promotor** público o privado | Contratación pública (LCSP) y contenido del proyecto |
| **Fase** (estudio previo, básico, ejecución, obra, final de obra) | Documentación exigible |

Después recorre `marco-normativo.md` por materias y produce una **matriz de normativa aplicable**:

| Materia | Norma (UE / Estado / CCAA / municipio) | Artículos o apartados relevantes | Cómo se justifica en el proyecto | ¿Verificado? |
|---|---|---|---|---|

## Cambios en tramitación o recientes (estado a dic. 2026, verificar)
- **Modificación del CTE**: proyecto de real decreto en audiencia pública en noviembre de 2025, que transpone en parte la Directiva (UE) 2024/1275 (EPBD). No consta su aprobación definitiva en las fuentes revisadas. Previsiones del borrador:
  - definición de **edificio de cero emisiones**;
  - cambios en el DB-HE, con una nueva sección HE6 de "generación mínima de energía solar";
  - un nuevo **DB-HSA** (sostenibilidad ambiental), con el **potencial de calentamiento global** en el ciclo de vida y la movilidad sostenible;
  - en el DB-SI, nuevas exigencias para fachadas y aparcamientos con vehículo eléctrico, y **alarmas de humo autónomas** en viviendas;
  - la adaptación al Reglamento (UE) 2024/3110.
  
  **Comprueba siempre si ya se ha publicado en el BOE.**
- **Productos de construcción**: el **Reglamento (UE) 2024/3110** está en vigor desde el 7 de enero de 2025 y se aplica desde el 8 de enero de 2026. Sustituye progresivamente al Reglamento (UE) 305/2011, con un régimen transitorio por familias de productos hasta 2040. Las normas armonizadas existentes siguen siendo válidas mientras no se sustituyan.
- **Eurocódigos de segunda generación**: el CEN prevé publicar todas las partes antes del 30 de septiembre de 2027. En España, el comité UNE CTN 140 está redactando los anejos nacionales. Mientras tanto, para estructuras de hormigón y acero rige en España el **Código Estructural (RD 470/2021)**, y para edificación, el DB-SE del CTE.
- **EPBD (Directiva (UE) 2024/1275)**: su plazo general de transposición terminaba el 29 de mayo de 2026. Exige **edificios de cero emisiones** para toda obra nueva desde 2030 (desde 2028 para los edificios públicos). Verifica las normas españolas de transposición.
- **Movilidad**: la **Ley 9/2025**, de 3 de diciembre, de Movilidad Sostenible, está en vigor desde el 5 de diciembre de 2025. Prevé planes de movilidad de las administraciones y planes de movilidad al trabajo; algunos plazos se modificaron después (RD-ley 7/2026, verificar).

## Habitabilidad
Cada comunidad autónoma tiene (o no) su propia norma de habitabilidad o de diseño y calidad de vivienda. Consulta `habitabilidad-ccaa.md` y aplica además las condiciones del planeamiento municipal (superficies mínimas, alturas libres, patios, vivienda exterior). Si no hay norma autonómica, las condiciones están en las **normas urbanísticas del PGOU**.

## Formato de respuesta
1. Resumen: las 5–10 normas clave para el caso concreto.
2. Matriz de normativa aplicable (tabla anterior).
3. Lagunas: lo que depende de datos que faltan o requiere consulta al ayuntamiento o a otro organismo.
4. Siguiente paso: qué hay que comprobar primero; normalmente, la ficha urbanística o el informe de compatibilidad.

## Skills relacionados
- `arquitectura-edificios`: diseño y comprobaciones del CTE.
- `medio-ambiente-construccion`: evaluación ambiental, residuos, aguas, energía y sostenibilidad.
- `legalizacion-tramitacion`: licencias, declaraciones responsables, legalización y registro.
- `ingenieria-civil-urbanizacion`: urbanización, viales, redes e infraestructuras.
