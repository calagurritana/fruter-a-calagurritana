# Coto Miralbueno · aviso de límites

Web app para el móvil con el mapa del coto **LR-10222 (Aldeanueva de Ebro, S.D.C.
Miralbueno)**. Sigue tu posición GPS y avisa con **pitidos, voz y vibración**:

| Situación | Aviso |
|---|---|
| A menos de 100 m del límite (ajustable) | «Cerca del límite» · 2 pitidos |
| A menos de 50 m (ajustable) | «Muy cerca del límite» · 3 pitidos, se repite cada 30 s |
| Fuera del coto | «FUERA DEL COTO» parpadeando · alarma cada 15 s y te dice hacia dónde volver |
| Dentro de una mancha de caza mayor (Barranco Hondo, Plana Moya) | Franja amarilla: la caza menor no está autorizada |

La barra de arriba muestra siempre a cuántos metros está el límite y una flecha
hacia él. En el mapa están también los 43 aparcamientos (con enlace «Cómo llegar»)
y los puestos de zorzal.

## Cómo usa el GPS

- **GPS de alta precisión** (no la ubicación aproximada por antenas o wifi), con
  una lectura nueva cada segundo aproximadamente.
- **Lecturas malas fuera:** si el error del GPS pasa de 100 m («GPS impreciso») no
  se usa para avisar, y los saltos imposibles (más de 60 m/s) se ignoran.
- **Vigila la señal:** si pasan 15 s sin lectura pide una posición nueva; si pasan
  30 s, avisa por voz «se ha perdido la señal GPS» (para que sepas que en ese
  momento no estás protegido) y vuelve a avisar cuando se recupera.
- **Rumbo de marcha:** con tu dirección y velocidad calcula cuándo cruzarías el
  límite. Si vas deprisa (en coche, por ejemplo) avisa antes de llegar a los 100 m:
  «lo cruzarás en unos 20 segundos». Fuera del coto te dice si vas bien o te
  alejas: «date la vuelta», «gira a la derecha», «sigue recto».
- **Brújula:** si el móvil tiene brújula, la flecha de arriba apunta al límite
  según hacia dónde miras con el móvil (pone «brújula»); si no, va con el norte
  arriba, como el mapa (pone «norte ↑»).
- **Modo prudente** (activado): resta el error del GPS a la distancia para avisar antes.

## Cómo usarla

1. Abre la dirección de la app en el móvil (ver «Publicarla» abajo).
2. Añádela a la pantalla de inicio: en Android, menú ⋮ › «Añadir a pantalla de
   inicio»; en iPhone, botón Compartir › «Añadir a pantalla de inicio».
3. Con cobertura, entra en **Ajustes › Guardar el mapa del coto** (unas 1.400
   teselas de la ortofoto; tarda un minuto). Así funciona en el monte sin datos.
4. En el coto, pulsa **Empezar** y da permiso de ubicación **precisa** (en Android,
   activa también «Ubicación de Google: precisión» en los ajustes del móvil). Pulsa
   **Probar aviso** para comprobar el volumen.

**Importante:** con la pantalla bloqueada el navegador deja de leer el GPS y no
avisa. La app mantiene la pantalla encendida mientras sigue tu posición. Para
llevar el móvil en el bolsillo pulsa **Bolsillo**: la pantalla se pone negra (gasta
mucho menos en móviles con pantalla OLED), ignora los toques sin querer y sigue
avisando; para salir, mantén pulsado 2 segundos. Si la app pasa a segundo plano,
te deja una notificación avisando de que los avisos están en pausa. Lleva batería
de sobra (o una batería externa). En iPhone no hay vibración desde la web: quedan
los pitidos y la voz.

### En iPhone

1. Abre la dirección en **Safari** y pulsa Compartir › **Añadir a pantalla de
   inicio**. Usa siempre ese icono: la app instalada guarda sus datos (mapa sin
   cobertura, ajustes) aparte de Safari.
2. Ajustes del iPhone › Pantalla y brillo › Bloqueo automático › **Nunca** mientras
   cazas (vuelve a ponerlo después). Es lo que de verdad evita que se apague.
3. Ajustes › Privacidad y seguridad › Localización: activada, y en «Sitios web de
   Safari» elige «Mientras se usa» con **Ubicación exacta**.
4. No uses el **modo de bajo consumo**: fuerza el bloqueo a los 30 s.
5. Desde el icono, con cobertura: Ajustes › **Guardar el mapa del coto**. Si pasas
   días sin abrirla, repítelo antes de salir (solo baja lo que falte).
6. Al pulsar Empezar acepta la **ubicación** y el **movimiento** (brújula).
7. No hay vibración: avisa con pitidos y voz, así que sube el volumen. La app pide
   que suenen aunque el interruptor de silencio esté puesto (iOS 16.4 o posterior);
   si no los oyes, quita el silencio.
8. Además del bloqueo de pantalla de la web, en iPhone reproduce un vídeo negro
   mudo en bucle (invisible) que también ayuda a que la pantalla no se apague.

**Probar en casa:** Ajustes › Modo prueba, pulsa Empezar y toca el mapa para
simular que estás en ese punto.

## De dónde salen los límites y qué precisión tienen

- Límite, aparcamientos y puestos: plano «Aparcamientos y puestos malviz» de la
  sociedad (veda 2026-2027, correo del 28-09-2026).
- Manchas de caza mayor y tramo noroeste del límite: plano «Manchas de caza mayor»
  1:15.000 (correo del 13-11-2026).
- Los planos se han encajado sobre la ortofoto **PNOA del IGN** (más de 4.000
  puntos comunes, error del encaje ≈ 2–3 m) y se ha sacado el eje de cada línea.

Precisión estimada del límite: **±5 m** en el sector noroeste y **±10–20 m** en el
resto; algún quiebro pequeño puede estar suavizado (hasta unos 80 m en el plano
general). Por eso el primer aviso está a 100 m. El **modo prudente** (activado)
resta además el error del GPS a la distancia, para avisar antes.

Es una ayuda: **no sustituye a la señalización del coto** ni a tu criterio. No
están marcadas las zonas de seguridad (carreteras, caminos, pueblo, etc.).

Si la sociedad o la IDE de La Rioja te dan el límite oficial en KML, KMZ, GPX o
GeoJSON, cárgalo en **Ajustes › Cargar otro límite**: la app lo usará en lugar del
incluido (se reconocen por el nombre las manchas, los aparcamientos y los puestos).

## Archivos

- `index.html`, `app.js`, `app.css`: la app (sin compilar; Leaflet 1.9.4 en `vendor/`).
- `sw.js`, `manifest.webmanifest`: funcionamiento sin conexión e instalación.
- `datos/coto-lr10222.geojson`: datos que usa la app.
- `datos/coto-lr10222.kml` y `.gpx`: lo mismo para Google Earth, OruxMaps, Wikiloc,
  etc.
- Mapas de fondo: ortofoto PNOA y mapa del IGN (© Instituto Geográfico Nacional,
  CC BY 4.0) y OpenStreetMap.

## Publicarla

El repositorio es público y GitHub Pages la sirve gratis por HTTPS (el GPS del
navegador solo funciona en HTTPS):

1. GitHub › repositorio › **Settings › Pages**.
2. «Source: Deploy from a branch», rama `main`, carpeta `/ (root)`, **Save**.
3. A los pocos minutos: `https://calagurritana.github.io/fruter-a-calagurritana/caza/`

Ten en cuenta que entonces cualquiera con el enlace verá el mapa (límite,
aparcamientos y puestos).

## Actualizar con un plano nuevo

Los scripts de `scripts/caza/` repiten el proceso (extraer la línea azul y los
símbolos del plano, encajarlo con la ortofoto del IGN y exportar GeoJSON, KML y
GPX). Ver `scripts/caza/README.md`.
