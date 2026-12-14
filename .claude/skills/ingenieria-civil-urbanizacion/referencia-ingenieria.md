# Referencia de ingeniería civil y urbanización

> **ORIENTATIVO**, revisado en diciembre de 2026. Valores de uso frecuente, resumidos. Las **ordenanzas municipales** y las **normas técnicas de la gestora o la compañía** prevalecen y suelen ser más exigentes. Verifica siempre la versión vigente.

## Normativa técnica principal
| Ámbito | Norma |
|---|---|
| Carreteras (red estatal) | Ley 37/2015, de Carreteras, y su Reglamento General (verificar el vigente) |
| Trazado | Norma 3.1-IC (Orden FOM/273/2016) |
| Drenaje superficial | Norma 5.2-IC (Orden FOM/298/2016) |
| Secciones de firme | Norma 6.1-IC (Orden FOM/3460/2003) |
| Rehabilitación de firmes | Norma 6.3-IC (Orden FOM/3459/2003) |
| Señalización | 8.1-IC vertical (Orden FOM/534/2014); 8.2-IC marcas viales; 8.3-IC señalización de obras |
| Pliego general de carreteras | PG-3 (Pliego de prescripciones técnicas generales para obras de carreteras y puentes) |
| Puentes | IAP-11 (acciones); NCSP-07 (sismo); Código Estructural (RD 470/2021) |
| Accesibilidad en el espacio público | **Orden TMA/851/2021** |
| Abastecimiento | RD 3/2023 (calidad del agua de consumo) |
| Saneamiento y depuración | RDL 11/1995 y RD 509/1996; RDPH modificado por el **RD 665/2023** |
| Reutilización del agua | **RD 1085/2024** |
| Electricidad | REBT (ITC-BT-07, 09 y 10); RD 223/2008; RD 337/2014; RD 1955/2000 |
| Alumbrado exterior | RD 1890/2008 (ITC-EA-01 a 07); UNE-EN 13201 |
| Telecomunicaciones | Ley 11/2022; UNE 133100 (canalizaciones) |
| Gas | RD 919/2006 |
| Incendios (hidrantes) | CTE DB-SI; RD 513/2017 (RIPCI) |
| Seguridad y salud | RD 1627/1997 |
| Residuos | RD 105/2008; Ley 7/2022 |
| Contratación pública | Ley 9/2017 (LCSP), arts. 233–236; RD 1098/2001 (RGLCAP) |

## Carreteras del Estado: zonas de protección (Ley 37/2015, verificar)
Distancias medidas desde la arista exterior de la explanación. La línea límite de edificación se mide desde la arista exterior de la calzada.

| Zona | Autopistas, autovías y multicarril | Resto de carreteras |
|---|---|---|
| Dominio público | 8 m | 3 m |
| Servidumbre | 25 m | 8 m |
| Afección | 100 m | 50 m |
| Línea límite de edificación | 50 m | 25 m |

Las carreteras autonómicas, provinciales y locales tienen sus propias leyes y distancias.

## Accesibilidad en el espacio público (Orden TMA/851/2021, verificar)
| Elemento | Valor |
|---|---|
| Itinerario peatonal accesible: ancho libre de paso | ≥ 1,80 m |
| Altura libre de paso | ≥ 2,20 m |
| Pendiente transversal | ≤ 2 % |
| Pendiente longitudinal (sin considerarse rampa) | ≤ 6 % |
| Rampas: pendiente longitudinal | ≤ 10 % en tramos de hasta 3 m; ≤ 8 % en tramos de hasta 10 m |
| Plazas de aparcamiento reservadas | Al menos 1 de cada 40 o fracción |

## Previsión de cargas eléctricas (REBT, ITC-BT-10)
| Concepto | Valor mínimo |
|---|---|
| Vivienda con electrificación básica | 5.750 W a 230 V |
| Vivienda con electrificación elevada | 9.200 W |
| Locales comerciales y oficinas | 100 W/m², con un mínimo de 3.450 W por local |
| Garajes | 10 W/m² con ventilación natural; 20 W/m² con ventilación forzada; mínimo 3.450 W |
| Simultaneidad en edificios de viviendas | Según la tabla 1 de la ITC-BT-10, en función del número de viviendas |

## Hidráulica: fórmulas
**Método racional** (Norma 5.2-IC):

Q = I(T, tc) · C · A · Kt / 3,6

- Q: caudal punta (m³/s)
- I: intensidad de lluvia para el periodo de retorno T y el tiempo de concentración tc (mm/h)
- C: coeficiente de escorrentía
- A: área de la cuenca (km²)
- Kt: coeficiente de uniformidad

En redes urbanas, la gestora o la ordenanza puede fijar otro método y otros periodos de retorno.

**Manning** (lámina libre):

V = (1/n) · R^(2/3) · S^(1/2)

Q = V · A

- n: coeficiente de rugosidad del material
- R: radio hidráulico (m)
- S: pendiente (m/m)

Datos de lluvia: "Máximas lluvias diarias en la España peninsular" (Ministerio, 1999) y las curvas IDF de la 5.2-IC.

## Valores de diseño orientativos (sustitúyelos por los de la gestora)
| Red | Parámetro | Orden de magnitud habitual |
|---|---|---|
| Saneamiento | Diámetro mínimo de la red general | 300 mm |
| Saneamiento | Velocidad | Mínima de 0,5–0,6 m/s (autolimpieza); máxima de unos 3–5 m/s según el material |
| Saneamiento | Distancia entre pozos | 40–50 m, y en cada cambio de alineación o de pendiente y en cada acometida |
| Abastecimiento | Diámetro mínimo de la red de distribución | 100–150 mm (mayor donde haya hidrantes) |
| Abastecimiento | Presión en servicio | Unos 25–60 m.c.a. |
| Abastecimiento | Velocidad | 0,5–2 m/s |
| Dotación | Litros por habitante y día | La fija el plan hidrológico de la demarcación y la gestora |

## Firmes (Norma 6.1-IC)
- Categorías de **tráfico pesado**: T00 a T42, según la intensidad media diaria de vehículos pesados (IMDp).
- **Explanadas**: E1, E2 y E3, según el módulo de compresibilidad del segundo ciclo de carga (Ev2).
- Las secciones se eligen del catálogo de la norma o del catálogo municipal en vías urbanas.

## Suelos (PG-3, art. 330)
- Clasificación: **seleccionado, adecuado, tolerable, marginal e inadecuado**.
- Compactación de referencia: **Proctor modificado**.
