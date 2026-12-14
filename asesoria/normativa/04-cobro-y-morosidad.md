# Cobro de facturas a administraciones y morosidad

Normas: **arts. 198, 199, 200 y 210 LCSP**, **Ley 3/2004** (morosidad),
**art. 29 y 46.2 LJCA**, **Ley 25/2013** (registro contable de facturas). En
Navarra, la LFCP fija también un plazo de pago de 30 días y remite a la Ley
3/2004 ⚠️ comprobar artículo. Calculadora:
`../herramientas/intereses_demora.py`.

---

## 1. ¿Cuándo tiene que pagar el ayuntamiento?

```
Entrega / prestación ──(≤30 días)──> Conformidad ──(≤30 días)──> PAGO
        │                                                    
        └─ Tú: presentar factura en registro/FACe en ≤30 días desde la entrega
```

- **30 días** para aprobar la conformidad de lo entregado (art. 210.4 LCSP).
- **30 días** desde la conformidad para pagar (art. 198.4 LCSP).
- Si la conformidad **se retrasa**, la doctrina del Tribunal Supremo y el
  propio art. 198.4 no dejan que ese retraso perjudique al contratista: el
  plazo de pago se cuenta desde que la conformidad **debió** producirse. En la
  práctica: **vencimiento = entrega + 60 días** (o conformidad + 30 si fue
  antes).
- **Condición**: haber presentado la factura en el registro **en 30 días
  desde la entrega**. Si la presentaste tarde, los intereses empiezan a correr
  **30 días después de la correcta presentación** de la factura (art. 198.4,
  último párrafo).
- Los pliegos **no pueden** alargar estos plazos: las cláusulas que lo hagan
  son nulas (art. 9 Ley 3/2004).

## 2. ¿Qué se puede reclamar?

1. **Principal**: importe de la factura (IVA incluido).
2. **Intereses de demora** (art. 7 Ley 3/2004): tipo del BCE de su última
   operación principal de financiación antes del 1 de enero o del 1 de julio,
   **+ 8 puntos**, aplicado por semestres. El Tesoro publica el tipo en el BOE
   cada semestre (tabla en `datos-vigentes.md`).
   - Base de cálculo: el criterio mayoritario de los tribunales es calcularlos
     sobre el **importe total con IVA** ⚠️ (la calculadora permite elegir).
   - Fórmula: `principal × tipo × días / 365`, sumando cada tramo semestral.
3. **Indemnización por costes de cobro** (art. 8 Ley 3/2004): **40 € por
   factura**, automáticamente, sin necesidad de reclamarlos antes, **más** los
   costes de cobro acreditados que superen esa cantidad (abogado, procurador,
   gestoría), si se justifican.
4. **Anatocismo**: los intereses vencidos y reclamados judicialmente pueden
   generar a su vez interés legal (art. 1109 Código Civil) ⚠️ solo en vía
   judicial.

## 3. Procedimiento para cobrar (LCSP y aplicable en Navarra vía LJCA)

| Paso | Cuándo | Qué hacer | Norma |
|---|---|---|---|
| 0 | Siempre | Guardar albaranes, factura, registro FACe y estados | Prueba |
| 1 | Al vencer (entrega + 60 días) | Llamada/correo informal al departamento y a Intervención/Tesorería. Pide la fecha prevista de pago **por escrito** | — |
| 2 | Si no pagan en unos días | **Reclamación por escrito** del principal, intereses y 40 €/factura, por registro electrónico (plantilla `../plantillas/reclamacion-pago.md`) | art. 199 LCSP |
| 3 | 1 mes sin pagar ni contestar | Se entiende **reconocido el vencimiento**. Puedes interponer **recurso contencioso-administrativo contra la inactividad**, pidiendo como **medida cautelar el pago inmediato** | art. 199 LCSP; art. 29 LJCA |
| 4 | Plazo para el recurso | **2 meses** desde que termina el plazo anterior | art. 46.2 LJCA |
| — | Retraso > 4 meses | Puedes **suspender** la ejecución del contrato, comunicándolo con **1 mes** de antelación, y pedir el resarcimiento de perjuicios | art. 198.5 LCSP |
| — | Retraso > 6 meses | Puedes pedir la **resolución** del contrato y el resarcimiento de perjuicios | art. 198.6 LCSP |

Notas:
- Juzgados competentes: Juzgado de lo Contencioso-Administrativo de **Logroño**
  (La Rioja) o de **Pamplona** (Navarra). Para cuantías hasta 30.000 €,
  procedimiento abreviado (art. 78 LJCA). Ante juzgado es obligatorio
  **abogado**; procurador opcional (art. 23 LJCA).
- **Prescripción**: en general 4 años para reclamar a la Administración ⚠️
  (Ley General Presupuestaria y normativa de haciendas locales). Toda
  reclamación escrita la interrumpe: reclama siempre por escrito.
- **Registro contable de facturas** (Ley 25/2013, arts. 9–10): si pasan 3
  meses desde el registro de la factura sin reconocer la obligación, la
  intervención debe requerir explicaciones al órgano gestor. Menciónalo en la
  reclamación.
- **Periodo medio de pago (PMP)**: los ayuntamientos publican su PMP
  mensualmente (LO 2/2012). Es un dato útil para negociar o para decidir si
  presentarse a un concurso.

## 4. Financiar las facturas públicas

- **Cesión del crédito / factoring** (art. 200 LCSP): puedes ceder el derecho
  de cobro a un banco o factor. Es obligatorio **notificar fehacientemente** la
  cesión al ayuntamiento; desde entonces solo paga válidamente al cesionario.
- **Confirming** (si la entidad lo ofrece).
- Líneas **ICO** y préstamos/avales de **ADER** (La Rioja) o **SODENA /
  Sonagar** (Navarra) para circulante ⚠️ comprobar convocatorias vigentes.

## 5. Clientes privados (empresas, residencias privadas, hostelería)

- Plazo máximo de pago: **60 días** desde la entrega, no ampliable por pacto
  (art. 4 Ley 3/2004); para **productos alimentarios frescos y perecederos,
  30 días** (Ley 12/2013 y Ley 3/2004 ⚠️ precepto exacto).
- Mismos intereses (BCE + 8) y 40 € por factura.
- Vías de cobro: requerimiento por burofax → **proceso monitorio** (arts.
  812 y ss. LEC; la petición inicial no requiere abogado ni procurador, art.
  814.2 LEC). ⚠️ Revisar los requisitos de intento previo de negociación
  (MASC) introducidos por la Ley Orgánica 1/2025 y sus excepciones.

## 6. Si la Administración te retiene o compensa

- **Compensación**: si debes tributos municipales (IBI, IAE, tasas), el
  ayuntamiento puede compensarlos con lo que te debe (arts. 71–73 LGT; RGR).
  Pide la liquidación detallada.
- **Embargo de créditos**: si la AEAT, la Hacienda Foral o la TGSS embargan
  lo que te debe el ayuntamiento, este pagará a ellas. Pide copia de la
  diligencia de embargo y regulariza la deuda (aplazamiento) cuanto antes.
