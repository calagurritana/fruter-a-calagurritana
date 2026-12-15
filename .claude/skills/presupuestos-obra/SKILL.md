---
name: presupuestos-obra
description: Dimensionamiento, mediciones y presupuestos de obra en España, con certificaciones y facturación y estimación de tiempos. Cubre predimensionado y dimensionamiento de recursos y cuadrillas, mediciones por capítulos y criterios de medición, precios descompuestos y bases de precios (BEDEC, CYPE, BCCA, IVE, formato BC3), presupuesto (PEM, gastos generales, beneficio industrial, IVA, ICIO), certificaciones mensuales, revisión de precios, precios contradictorios, liquidación, facturas, IVA reducido, inversión del sujeto pasivo y factura electrónica, plazo de obra (rendimientos, camino crítico, Gantt, PERT, curva S) y tiempo y honorarios de redacción de proyectos. Incluye un script que calcula presupuesto, certificación y plazo desde un CSV y exporta a Excel. Úsalo cuando el usuario pida medir, presupuestar, certificar, facturar, planificar o estimar plazos o costes.
---

# Mediciones, presupuestos, facturación y plazos

Sigue las reglas de `normativa-construccion`: cita la norma y el artículo, no inventes precios ni porcentajes y marca lo que hay que verificar. Las referencias legales y fiscales están en `referencia-presupuestos.md`.

## 0. Antes de empezar
Pregunta o identifica:
- si la obra es **pública** (LCSP y RGLCAP) o **privada** (contrato libre; gastos generales y beneficio pactados);
- el **tipo de obra** y el **destinatario**, que determinan el IVA;
- la **ubicación** (ICIO y tasas municipales; base de precios regional);
- la **fase**: estimación inicial (€/m²), proyecto (precios descompuestos) u obra (certificaciones);
- la **base de precios** o las tarifas propias que hay que usar.

**Nunca inventes precios unitarios.** Usa una base de precios citada, como BEDEC (ITeC), el Generador de precios de CYPE, la BCCA de Andalucía, la base del IVE, la base "Precio Centro" de Guadalajara u otra autonómica; o bien ofertas o históricos del usuario. Si no hay datos, deja el precio en blanco o márcalo como **"precio a confirmar"**.

> Para el presupuesto de compra y contratación directa de una estancia (precio de tienda, enlace y mano de obra de mercado, junto con el plano y el 3D), usa el skill `diseno-interior`. Este skill es para el presupuesto de obra: PEM, GG, BI, certificaciones y plazo.

## 1. Dimensionamiento
Hay dos sentidos y conviene distinguirlos:
- **Predimensionado técnico**, para poder medir antes del cálculo definitivo:
  - estructura: cantos y secciones con reglas prácticas (ver la referencia, marcadas como orientativas);
  - instalaciones: previsión de cargas eléctricas (ITC-BT-10), redes (skill `ingenieria-civil-urbanizacion`).
  
  El cálculo definitivo lo hace el técnico conforme al Código Estructural, el CTE y los reglamentos.
- **Dimensionamiento de recursos**:
  - cuadrillas: número de operarios = horas de trabajo ÷ (días disponibles × horas al día);
  - maquinaria: rendimiento en m³/h o t/h del equipo crítico;
  - acopios y medios auxiliares: andamios en m² de fachada y tiempo, grúa en meses.
  
  Sirve para ajustar el plazo y los costes indirectos.

## 2. Mediciones
- Organízalas por **capítulos en orden de ejecución**: actuaciones previas y demoliciones; movimiento de tierras; cimentación; saneamiento; estructura; cerramientos y albañilería; cubierta; aislamientos e impermeabilizaciones; revestimientos y falsos techos; solados y alicatados; carpintería exterior, interior y cerrajería; vidrios; pinturas; instalaciones (electricidad, fontanería, saneamiento, climatización, ventilación, telecomunicaciones, protección contra incendios, ascensor, renovables); equipamiento; urbanización exterior; **gestión de residuos**; **control de calidad**; **seguridad y salud**.
- **Hoja de medición**: Comentario | Uds | Largo | Ancho | Alto | Parcial | Total. Deja la medición trazable: cada línea tiene que poder localizarse en un plano.
- **Criterio de medición**: aplica el de la **base de precios** o del pliego que se cite. Por ejemplo, la deducción de huecos en fábricas y revestimientos, la medición de la excavación en perfil natural frente al transporte con esponjamiento, o el hormigón en volumen teórico. Indica el criterio en la descripción de cada partida.
- **Desde AutoCAD**: el comando `MEDCAPAS` del skill `autocad-dotnet` exporta longitudes, superficies y número de bloques por capa a CSV. Asocia después cada capa a su partida.

## 3. Precios y presupuesto
- **Precio descompuesto** = mano de obra (h × €/h) + materiales + maquinaria + medios auxiliares (%) → coste directo; más costes indirectos (%). En obra pública, el porcentaje de costes indirectos está limitado (RGLCAP, art. 130).
- **Estructura del presupuesto**:
  - **PEM** (presupuesto de ejecución material) = Σ (medición × precio).
  - **PEC** (presupuesto de ejecución por contrata) = PEM + gastos generales + beneficio industrial.
  - Obra pública: gastos generales del 13 al 17 % y beneficio industrial del 6 % (RGLCAP, art. 131). Obra privada: pactados.
  - Presupuesto base de licitación o total = PEC + IVA.
  - Si hay adjudicación con baja: importe = PEC × (1 − baja).
- **IVA**: 21 % general; **10 %** en la construcción de viviendas contratada entre promotor y contratista, y en la renovación o reparación de viviendas particulares si se cumplen los requisitos (materiales ≤ 40 % de la base, entre otros); **inversión del sujeto pasivo** en las subcontratas de obra. En Canarias se aplica el IGIC y en Ceuta y Melilla el IPSI. Ver la referencia y **verificar cada caso**.
- **ICIO** e impuestos y tasas municipales: la base es el coste real y efectivo de la obra, que en la práctica se aproxima al PEM. El tipo lo fija la ordenanza fiscal, con un máximo del 4 %.
- **Estimación paramétrica** en las fases iniciales: €/m² construido por uso y calidad, a partir del histórico propio o de módulos publicados (colegios y ayuntamientos, para el ICIO). Da siempre un **rango**, no una cifra única.

## 4. Certificaciones y facturación
- **Certificación mensual a origen**:
  1. importe a origen = medición ejecutada a origen × precio;
  2. se resta lo certificado anteriormente;
  3. se aplican gastos generales, beneficio industrial y baja;
  4. se suma el IVA;
  5. se resta la retención de garantía (5 % habitual en obra privada; en obra pública la garantía definitiva es del 5 %, LCSP art. 107).
- **Obra pública**: certificaciones mensuales (LCSP, art. 240) y pago en 30 días (art. 198). **Revisión de precios** solo si está prevista en el pliego, con al menos el 20 % ejecutado y 2 años desde la formalización (art. 103, fórmulas del RD 1359/2011). **Precios contradictorios** y modificados según los arts. 203–207 y 242. Recepción y **certificación final** en los 3 meses siguientes a la recepción (art. 243).
- **Obra privada**: lo que fije el contrato. Pago máximo entre empresas de 60 días (Ley 3/2004).
- **Factura**:
  - requisitos del Reglamento de facturación (RD 1619/2012); se emite sobre la certificación aprobada;
  - a las administraciones públicas, **electrónica a través de FACe** (Ley 25/2013);
  - **factura electrónica entre empresas** (Ley 18/2022 y RD 238/2026) y **Verifactu** (RD 1007/2023): están en calendario de implantación y sus fechas han cambiado varias veces. Comprueba siempre las vigentes (ver la referencia).
- **Script**: `scripts/presupuesto.py` calcula el presupuesto, la certificación (columnas `origen` y `anterior`) y el plazo, y exporta a Excel. Ejemplo: `scripts/ejemplo_partidas.csv`.
  ```bash
  python3 scripts/presupuesto.py partidas.csv --gg 13 --bi 6 --iva 10 --baja 0 --retencion 5 \
      --inicio 2027-01-11 --gantt --xlsx presupuesto.xlsx
  ```

## 5. Plazo de obra
1. **Duración de cada partida** = medición × rendimiento (h/ud) ÷ (operarios × horas al día). Los rendimientos salen de la base de precios o del histórico.
2. **Dependencias**: indica las predecesoras de cada partida (por ejemplo, el solado después del recrecido y las instalaciones antes de la pintura). Hay tiempos técnicos que añadir: curado y desencofrado, secado de soleras y yesos, plazos de suministro de carpinterías y ascensor.
3. **Camino crítico** con el método CPM: el script calcula los inicios, los finales, las holguras y la cadena crítica, y genera un **Gantt en Mermaid**.
4. **Incertidumbre** con el método PERT: te = (a + 4m + b) / 6 y σ = (b − a) / 6. Da el plazo con una **reserva** según el riesgo: clima, festivos, licencias e inspecciones, suministros, subcontratas.
5. **Curva S**: reparte el PEM según el Gantt para obtener la previsión de certificaciones mensuales (flujo de caja).
6. En obra pública, el proyecto incluye un **programa de desarrollo de los trabajos** (LCSP, art. 233) y el contratista presenta su **programa de trabajo**.

## 6. Tiempo y honorarios de redacción (proyecto y dirección)
- Descompón el trabajo en **entregables**:
  - toma de datos y levantamiento;
  - estudio previo y anteproyecto;
  - proyecto básico;
  - proyecto de ejecución (memoria, planos, mediciones, pliego, cálculos, estudio de seguridad y salud, estudio de gestión de residuos, certificado energético);
  - tramitación;
  - dirección de obra y dirección de ejecución.
- **Horas** = Σ (entregable × horas unitarias). Por ejemplo, horas por plano según su complejidad, o por anejo de cálculo. Añade coordinación, revisiones y respuesta a requerimientos.
- **Plazos externos**: espera de la licencia y de los informes sectoriales. El plazo legal depende de la ley autonómica; el real depende del ayuntamiento. Inclúyelos en el calendario, pero **no** en las horas.
- **Honorarios**: son **libres**, porque los colegios no pueden publicar baremos orientativos (Ley 2/1974, art. 14). Calcula horas × tarifa + gastos, más IVA del 21 %, menos la retención del IRPF del 15 % (7 % en los primeros años de actividad) si el cliente es empresa o profesional. Recomienda un contrato o una hoja de encargo con el alcance, las fases, los plazos, la forma de pago y el seguro de responsabilidad civil.

## 7. Formato de entrega
1. Supuestos: obra pública o privada, IVA, base de precios y fecha de los precios.
2. Presupuesto por capítulos y resumen (PEM → total).
3. Plazo con el camino crítico y el Gantt; reserva de riesgo.
4. Calendario de certificaciones o de pagos.
5. Qué está **pendiente de confirmar** (precios a confirmar, tipo de IVA, normas de facturación vigentes).
