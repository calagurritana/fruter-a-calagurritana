---
name: arquitectura-edificios
description: Asistente de proyecto arquitectónico de edificios, por defecto en España. Cubre programa de necesidades, predimensionado y cuadros de superficies, zonificación y circulaciones, comprobaciones orientativas del CTE (DB-SUA, DB-SI, DB-HE, DB-HS, DB-HR y DB-SE) y de accesibilidad, estructura de memorias según el CTE, listas de chequeo de planos y organización de capas de AutoCAD. Úsalo cuando el usuario diseñe o documente una vivienda, un edificio, un local o una reforma, revise planos o pregunte por normativa de edificación.
---

# Arquitectura de edificios

## Principios
- **Orientativo, no sustituye al técnico.** La responsabilidad del proyecto es del arquitecto o técnico competente (LOE, Ley 38/1999). Cualquier comprobación normativa se verifica contra la **versión vigente** del documento.
- **Cita siempre la fuente**: documento, sección y apartado, p. ej. "DB-SUA 1, ap. 4.2.1". Si no recuerdas un valor con seguridad, **no lo inventes**: indica dónde consultarlo.
- **Cuatro niveles de normativa**:
  1. la **Unión Europea**: productos de construcción y marcado CE (Reglamento (UE) 2024/3110), Eurocódigos, eficiencia energética (EPBD 2024/1275) y medio ambiente;
  2. el **Estado**: LOE, CTE, Código Estructural y reglamentos de instalaciones;
  3. la **comunidad autónoma**: urbanismo, **habitabilidad**, accesibilidad, medio ambiente y patrimonio;
  4. el **municipio**: PGOU y ordenanzas (edificabilidad, ocupación, alturas, retranqueos, usos, aparcamiento).
  
  El mapa completo está en el skill `normativa-construccion`; la habitabilidad por comunidad, en su archivo `habitabilidad-ccaa.md`.
- **El CTE está en revisión**: hay un proyecto de modificación de noviembre de 2025, con edificio de cero emisiones, el nuevo DB-HSA, cambios en el DB-SI y alarmas de humo en viviendas. Comprueba si ya se ha publicado antes de justificar un proyecto.
- **Skills relacionados**: medio ambiente y residuos (`medio-ambiente-construccion`), licencias y legalización (`legalizacion-tramitacion`) urbanización (`ingenieria-civil-urbanizacion`) y diseño interior de una estancia con plano amueblado, 3D y presupuesto (`diseno-interior`).
- Si el proyecto no está en España, pregunta el país y adapta el marco normativo.

## Flujo de trabajo

### 1. Datos de partida
Pide o identifica lo siguiente:
- uso del edificio;
- tipo de intervención: obra nueva, reforma, cambio de uso o ampliación;
- ubicación (municipio), que determina la zona climática y el planeamiento;
- parcela: superficie, linderos, orientación y topografía;
- parámetros urbanísticos;
- presupuesto aproximado;
- usuarios y sus necesidades especiales.

### 2. Programa de necesidades
Tabla de espacios:

| Espacio | Uso / actividad | Nº | Sup. útil objetivo (m²) | Relaciones (junto a…) | Orientación / luz | Notas |
|---|---|---|---|---|---|---|

Suma la superficie útil y estima la construida. Como orden de magnitud en residencial, la construida suele ser **≈ 1,15–1,30 × la útil**. Ajústalo según el espesor de los muros y las zonas comunes, y dilo como estimación.

### 3. Zonificación y relaciones
- Agrupa los espacios por zonas: día y noche, pública y privada, servida y servidora, húmeda y seca.
- Haz un esquema de relaciones (diagrama de burbujas) en Mermaid:
```mermaid
flowchart LR
  Acceso --> Vestibulo --> Salon --- Cocina
  Vestibulo --> Distribuidor --> Dorm1 & Dorm2 & Bano
```
- Criterios: agrupar los cuartos húmedos (bajantes y ventilación), cocina cerca del acceso, orientación de las estancias principales (sur en España para ganancia solar en invierno, con protección en verano), ventilación cruzada y circulaciones mínimas.

### 4. Distribución y predimensionado
- Comprueba dimensiones mínimas, circulaciones y accesibilidad con `referencia-cte.md`.
- Revisa la **eficiencia**: el porcentaje de superficie que se va en circulación respecto a la útil. Si es muy alto, replantea la distribución.
- Si hay estructura, predimensiona las luces y la posición de los pilares para que no entren en conflicto con la distribución, y deja la comprobación al cálculo estructural (DB-SE).

### 5. Comprobaciones normativas
Haz una **lista de chequeo** por documento básico aplicable. Cada fila tiene estas columnas:

| Exigencia | Referencia | Valor exigido | Valor en proyecto | ¿Cumple? | Observaciones |
|---|---|---|---|---|---|

Usa `referencia-cte.md` para los valores frecuentes, marcados como orientativos.

### 6. Cuadro de superficies
| Planta | Recinto | Uso | Sup. útil (m²) | Sup. construida (m²) |
|---|---|---|---|---|

- Redondea a 2 decimales y da subtotales por planta y por unidad (vivienda o local) y el total.
- El criterio de cómputo (terrazas, porches, espacios con altura reducida, huecos…) **depende de para qué sirve el cuadro**: urbanístico, catastral, de vivienda protegida o de tasación. Pregunta cuál aplica.
- Si los recintos están dibujados en AutoCAD como polilíneas cerradas, se pueden medir automáticamente (ver el skill `autocad-dotnet`).

### 7. Documentación
Estructura del proyecto según el CTE (Parte I, Anejo I):
1. **Memoria**: descriptiva, constructiva, de cumplimiento del CTE y de cumplimiento de otros reglamentos, más sus anejos (geotecnia, cálculo de estructura, protección contra incendios, instalaciones, eficiencia energética, control de calidad, estudio de seguridad y salud o estudio básico, y gestión de residuos).
2. **Planos**.
3. **Pliego de condiciones**.
4. **Mediciones**.
5. **Presupuesto**.

En la fase de proyecto básico no se exige todo el contenido. Indica qué partes se pueden dejar para el proyecto de ejecución.

## Lista de chequeo de planos
- [ ] Cajetín completo: proyecto, plano, escala, fecha, número y autor.
- [ ] Escala gráfica, norte y leyenda.
- [ ] Plantas: cotas totales y parciales, cotas de nivel, nombre y superficie de cada recinto.
- [ ] Carpinterías numeradas, con referencia a la memoria o al cuadro de carpinterías.
- [ ] Secciones por los puntos significativos (escalera, dobles alturas) con alturas libres.
- [ ] Alzados con materiales y cotas de altura (cornisa, cumbrera).
- [ ] Planos de cumplimiento del DB-SI: recorridos de evacuación, sectores, ocupación y salidas.
- [ ] Itinerarios accesibles y espacios de giro dibujados, si aplica.
- [ ] Coherencia entre planos: una misma cota debe valer lo mismo en todos.

## Capas de AutoCAD (propuesta)
Usa un esquema simple y coherente; las normas de referencia son ISO 13567 y AIA CAD Layer Guidelines.

| Capa | Contenido |
|---|---|
| `A-MURO` | Muros y cerramientos |
| `A-TABIQUE` | Tabiquería |
| `A-PUERTA` / `A-VENTANA` | Carpinterías |
| `A-ESCALERA` | Escaleras y rampas |
| `A-MOBIL` | Mobiliario y aparatos sanitarios |
| `A-RECINTO` | Polilíneas **cerradas** de cada recinto, para medir superficie útil |
| `A-RECINTO-TXT` | Texto con el nombre del recinto, dentro de su polilínea |
| `A-COTA` / `A-TEXTO` | Cotas y textos |
| `A-EJE` | Ejes de replanteo y estructura |

Mantener los recintos como polilíneas cerradas en una capa propia permite automatizar cuadros de superficies, comprobaciones de superficie mínima y mediciones.
