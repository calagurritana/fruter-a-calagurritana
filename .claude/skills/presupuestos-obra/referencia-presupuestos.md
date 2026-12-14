# Referencia: presupuestos, facturación y plazos

> Revisión de diciembre de 2026. ✔ = comprobado en fuentes coincidentes en esa fecha. ⚠ = cambia a menudo o no se ha podido confirmar en el BOE: **verifícalo**. El resto procede de memoria técnica; verifícalo también en el texto consolidado antes de usarlo en un documento firmado.

## Contratación pública de obras
| Tema | Norma | Contenido |
|---|---|---|
| Presupuesto base de licitación y valor estimado | Ley 9/2017 (LCSP), arts. 100–102 | El presupuesto base incluye el IVA; el valor estimado no |
| Revisión de precios | LCSP, art. 103; RD 1359/2011 (fórmulas); RD 55/2017 | Solo si la prevé el pliego, con al menos el 20 % ejecutado y 2 años desde la formalización |
| Garantía definitiva | LCSP, art. 107 | 5 % del precio final ofertado, sin IVA |
| Plazo de pago | LCSP, art. 198 | 30 días |
| Contenido del proyecto | LCSP, art. 233 | Memoria, planos, pliego, presupuesto, programa de trabajos, estudio de seguridad y salud, estudio geotécnico… |
| Supervisión | LCSP, art. 235 | Obligatoria a partir de 500.000 € (sin IVA) o si afecta a la estabilidad |
| Certificaciones | LCSP, art. 240 | Mensuales, a buena cuenta |
| Modificaciones y precios contradictorios | LCSP, arts. 203–207 y 242 | |
| Recepción y liquidación | LCSP, art. 243 | Certificación final en 3 meses; plazo de garantía de al menos 1 año |
| Costes indirectos | RD 1098/2001 (RGLCAP), art. 130 | Porcentaje limitado (en obra terrestre, verificar el máximo vigente) |
| Gastos generales y beneficio industrial | RGLCAP, art. 131 | GG del **13–17 %** del PEM; BI del **6 %** |

## IVA en obras (Ley 37/1992, verificar cada caso)
| Caso | Tipo | Referencia |
|---|---|---|
| General | 21 % | art. 90 |
| Construcción o rehabilitación de edificaciones destinadas principalmente a vivienda, contratada directamente entre promotor y contratista | 10 % | art. 91.Uno.3.1º |
| Renovación y reparación de viviendas particulares (destinatario persona física sin actividad, vivienda terminada hace al menos 2 años, materiales ≤ 40 % de la base imponible) | 10 % | art. 91.Uno.2.10º |
| Viviendas de protección oficial de régimen especial o de promoción pública (entre promotor y contratista) | 4 % | art. 91.Dos (verificar) |
| Subcontratas de urbanización, construcción o rehabilitación | **Inversión del sujeto pasivo** (la factura va sin IVA y lo autorrepercute el destinatario) | art. 84.Uno.2º.f |
| Canarias / Ceuta y Melilla | IGIC / IPSI | Normativa propia |

## Impuestos y tasas municipales
- **ICIO** (RDL 2/2004, TRLRHL, arts. 100–103): la base es el coste real y efectivo de la construcción, sin IVA, tasas, honorarios ni beneficio del contratista. El tipo máximo es del 4 % y lo fija la ordenanza.
- **Tasa por licencia** o por actuación urbanística: según la ordenanza fiscal.
- **Fianza de gestión de residuos**: según la ordenanza o la normativa autonómica.

## Facturación
| Tema | Norma | Estado |
|---|---|---|
| Requisitos de la factura | RD 1619/2012 | Vigente |
| Factura a las administraciones públicas | Ley 25/2013 (FACe) | Vigente: electrónica |
| Factura electrónica entre empresas | Ley 18/2022 (Crea y Crece) y **RD 238/2026** ✔ | Reglamento aprobado. Calendario según la Orden HAC/1028/2026: empresas de más de 8 M€ desde el **6-10-2027** y el resto desde el **6-10-2028** ⚠ |
| Verifactu (sistemas informáticos de facturación) | RD 1007/2023 | El RDL 15/2025 fijó el 1-1-2027 para sociedades y el 1-7-2027 para el resto ✔. A finales de 2026 se informó de un nuevo cambio (RDL 43/2026, que lo vincularía al calendario de la factura electrónica) ⚠ **verificar en el BOE** |
| Morosidad entre empresas | Ley 3/2004 | Máximo de 60 días |
| Retención del IRPF a profesionales | Ley 35/2006 y su Reglamento | 15 % (7 % al inicio de la actividad) |

## Garantías en edificación (LOE, art. 17)
| Daños | Plazo | Responsable principal |
|---|---|---|
| Acabados | 1 año | Constructor |
| Habitabilidad (instalaciones, humedades…) | 3 años | Agentes |
| Estructura | 10 años | Agentes; seguro decenal obligatorio en vivienda |

## Bases de precios y formatos
- **Bases**:
  - BEDEC (ITeC);
  - Generador de precios (CYPE);
  - BCCA (Junta de Andalucía);
  - base del IVE (Comunitat Valenciana);
  - "Precio Centro" (Guadalajara);
  - bases autonómicas y municipales para la obra pública local.
- **Intercambio**: **FIEBDC-3** (archivos `.bc3`), que leen Presto, Arquímedes, TCQ, Menfis…
- Indica siempre la **base y el año** de los precios. Para actualizarlos, usa los índices de costes publicados (los índices de revisión de precios del INE o del Ministerio) solo como aproximación.

## Predimensionado estructural: reglas prácticas (orientativas ⚠)
Sirven solo para medir y presupuestar en las fases iniciales. **No sustituyen al cálculo** conforme al Código Estructural y al CTE DB-SE.

| Elemento | Regla práctica de canto o sección |
|---|---|
| Forjado unidireccional continuo | h ≈ L/22 – L/28 |
| Losa maciza | h ≈ L/25 – L/35, según los apoyos y la continuidad |
| Forjado reticular | h ≈ L/20 – L/24 |
| Viga de canto | h ≈ L/10 – L/12 |

L = luz entre apoyos.

## Plazos: fórmulas
- Duración (días) = medición × rendimiento (h/ud) ÷ (operarios × horas al día).
- PERT: te = (a + 4m + b) / 6 y σ = (b − a) / 6, donde a es el plazo optimista, m el más probable y b el pesimista.
- Mes laborable de unos 21 días (para convertir). Descuenta los festivos nacionales, autonómicos y locales.
