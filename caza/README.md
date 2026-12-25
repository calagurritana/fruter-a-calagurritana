# Coto Miralbueno · aviso de límites

Web app para el móvil con el mapa del coto **LR-10222 (Aldeanueva de Ebro, S.D.C.
Miralbueno)**, para ti y tus amigos. Sigue tu posición GPS y avisa con **pitidos,
voz y vibración** (en iPhone, pitidos y voz). Con **Grupo** os veis en el mapa y os
mandáis avisos (ver más abajo).

Dirección: **https://calagurritana.github.io/fruter-a-calagurritana/caza/**

Avisos del límite:

| Situación | Aviso |
|---|---|
| A menos de 100 m del límite (ajustable) | «Cerca del límite» · 2 pitidos |
| A menos de 50 m (ajustable) | «Muy cerca del límite» · 3 pitidos, se repite cada 30 s |
| Fuera del coto | «FUERA DEL COTO» parpadeando · alarma cada 15 s y te dice hacia dónde volver |
| Dentro de una mancha de caza mayor (Barranco Hondo, Plana Moya) | Franja amarilla: la caza menor no está autorizada |

La barra de arriba muestra siempre a cuántos metros está el límite y una flecha
hacia él. En el mapa están también los 43 aparcamientos (con enlace «Cómo llegar»)
y los puestos de zorzal.

## ¿Hoy se caza? (veda)

Arriba a la derecha del mapa hay un botón que dice si **ahora** se puede cazar en el
coto elegido: «Hoy se caza» (verde), «Hoy: solo algunas zonas» (ámbar), «Hoy solo
zorzal en puesto», «Hoy no se caza», «Jornada acabada (15:00)» o «Veda cerrada»
(rojo). Cuando no se puede cazar, **el coto entero se pinta de rojo** en el mapa
(de ámbar los días en que solo se puede en algunas zonas, que no están dibujadas).

Al tocarlo se abre la veda del día: dónde, qué especies, horario (con la hora de
salida y puesta del sol), zorzal en puesto fijo, cupos, los próximos 7 días y un
calendario para consultar cualquier día de la temporada. Con el GPS en marcha avisa
15 minutos antes del final de la jornada y al acabar.

Las reglas son las de la **veda 2026-2027 de la S.D.C. Miralbueno**
(`datos/veda-lr10222-2026-2027.json`). Los festivos que cuentan son los de ámbito
estatal o autonómico: 12-oct, 8-dic, 25-dic, 1-ene y 6-ene. Ante la duda, la junta
manda.

## Elegir coto

Arriba a la derecha del mapa sale el coto en uso (por ejemplo «Miralbueno ▾»).
Tócalo para elegir en qué coto cazas: los avisos usan el límite de ese coto. Los
demás cotos salen con línea blanca de puntos y, si te sales del tuyo, la app te
dice en cuál estás («Estás en el coto de …»).

Cotos incluidos: **Miralbueno (LR-10222)**. Para añadir otro:

- **Para todos (recomendado):** pásale a Claude el plano del coto (PDF o foto
  derecha del plano de la sociedad) o su límite en KML/GPX. Se georreferencia
  igual que el de Miralbueno y se añade a `datos/cotos.json`.
- **Solo en tu móvil:** en «Elegir coto» › «Añadir un coto», ponle nombre y elige
  el archivo KML, KMZ, GPX o GeoJSON.

## Grupo: amigos en el mapa y avisos

Pulsa **Grupo**:

1. Uno escribe su nombre y pulsa **Crear grupo nuevo**. Sale un código como
   `ABCD-EFGH-JK23`.
2. **Invitar amigos** abre WhatsApp (o lo que elijas) con el enlace y el código.
3. Cada amigo abre el enlace, pone su nombre y pulsa **Unirme**. Si usa la app
   desde el icono de la pantalla de inicio, escribe el código a mano en «Código».
4. Con el seguimiento en marcha, cada uno aparece en el mapa de los demás con su
   nombre y color. La lista del grupo dice a qué distancia y hacia dónde está cada
   uno, hace cuánto se actualizó y si está **fuera del coto**. Tocando un nombre,
   el mapa va hasta él.
5. **Hablar (walkie-talkie):** mantén pulsado el botón verde «Hablar» del mapa
   (o el de la hoja del grupo), habla y suelta: hasta 10 segundos. A los demás les
   suena solo («Oír los audios al llegar»), y se puede volver a oír desde el
   historial. La primera vez el móvil pide permiso para el micrófono.
6. **Avisar a todos:** «Pieza abatida», «Perro suelto», «Venid aquí», «¿Todo bien?»,
   «Me voy» o un mensaje escrito. Les suena, se lo dice la voz («Aviso de Juan:
   pieza abatida, a 300 metros al noreste») y aparece arriba con «Ver en el mapa» y
   **respuestas rápidas** («Recibido», «Voy», «Todo bien», «Espera»…). Quien mandó el
   aviso oye las respuestas y ve **quién lo ha recibido**.
7. **Mensajes:** el historial del grupo (avisos, audios y respuestas) queda en la
   hoja del grupo, y el botón «Grupo» muestra cuántos no has leído.
8. **Necesito ayuda** (hay que pulsarlo dos veces): alarma fuerte a todos, que se
   repite cada 15 s durante 5 minutos o hasta pulsar «Vale», con tu posición
   marcada en rojo y un botón para **llamar al 112**. Si es grave, llama tú al 112.

**Privacidad:** posiciones, nombres y avisos van **cifrados** (AES-256) con una
clave que sale del código del grupo; los servidores solo ven datos ilegibles.
Quien tenga el código puede entrar, así que pásalo solo a los tuyos. «Compartir
mi posición» se puede apagar, y **Salir del grupo** borra tu posición.

**Servidores:** los mensajes van por dos servidores MQTT públicos y gratuitos a la
vez (EMQX y HiveMQ), sin cuentas ni cuotas. No tienen garantía de servicio: si un
día fallan los dos, la app sigue avisando del límite pero no del grupo. Si
queréis algo más serio, se puede cambiar a un servidor propio sin tocar el resto.
Con la app en segundo plano o el móvil bloqueado no llegan avisos; al volver a
abrirla llegan los pendientes con «hace X min».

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

## App para Android

Para Android hay además una **app (APK)** que avisa del límite **también con el móvil
bloqueado**: [descargar coto-miralbueno.apk](https://github.com/calagurritana/fruter-a-calagurritana/releases/download/android/coto-miralbueno.apk).
Ábrela en el móvil y permite «Instalar apps de esta fuente» si te lo pide. Detalles
en [`movil/README.md`](../movil/README.md). En iPhone, la web desde el icono de la
pantalla de inicio (publicar en la App Store requiere la cuenta de pago de Apple).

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
GeoJSON, añádelo como coto en **Elegir coto › Añadir un coto** (se reconocen por el
nombre las manchas, los aparcamientos y los puestos).

## Archivos

- `index.html`, `app.js`, `app.css`: la app (sin compilar; Leaflet 1.9.4 en `vendor/`).
- `veda.js`: veda del día, filtro rojo/ámbar sobre el coto y avisos de fin de jornada.
- `datos/veda-lr10222-2026-2027.json`: reglas de la veda de Miralbueno.
- `grupo.js`: grupos (cifrado con Web Crypto, mensajería MQTT con mqtt.js 5.16.1 en
  `vendor/`, walkie-talkie a 8 kHz µ-law con Web Audio, historial y respuestas).
  Para probar con otro servidor: `…/caza/?broker=wss://servidor:puerto/ruta`.
- `sw.js`, `manifest.webmanifest`: funcionamiento sin conexión e instalación.
- `version.json`: última versión publicada (la app Android avisa si hay una más nueva).
- `datos/cotos.json`: lista de cotos incluidos (nombre y archivo de cada uno).
- `datos/coto-lr10222.geojson`: datos del coto de Miralbueno que usa la app.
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
