# App Android del coto (Capacitor)

La web de `caza/` dentro de una app Android nativa. Lo que añade la app:

- **GPS en segundo plano** (servicio con notificación fija): los avisos del límite
  siguen **con la pantalla apagada o el móvil en el bolsillo**.
- Voz y notificaciones nativas de Android para los avisos.
- Se instala como cualquier app (icono, pantalla completa), sin tienda.

Descarga: **https://github.com/calagurritana/fruter-a-calagurritana/releases/download/android/coto-miralbueno.apk**
(en el móvil, permite «Instalar apps de esta fuente» si lo pide).

## Cómo se compila

No hace falta Android Studio: GitHub Actions (`.github/workflows/android.yml`) la
compila en cada cambio de `caza/` o `movil/` y publica el APK en la release
`android`. A mano: `npm ci && npm run sync` y luego `cd android && ./gradlew assembleDebug`
(necesita Java 21 y el SDK de Android).

## Firma (para que las actualizaciones se instalen encima)

Android solo actualiza una app si la versión nueva está firmada con la misma clave.
Para eso hay que crear **una vez** el secreto del repositorio `ANDROID_CLAVE`:

1. En GitHub: repositorio › **Settings › Secrets and variables › Actions › New repository secret**.
2. Nombre: `ANDROID_CLAVE`. Valor: una frase larga que solo sepas tú (por ejemplo
   seis palabras al azar). **Guárdala**: sin ella no se pueden firmar más versiones.
3. Vuelve a lanzar la compilación (pestaña **Actions › App Android › Run workflow**).

La primera compilación con el secreto genera la clave, la guarda **cifrada** con esa
frase en `movil/firma.p12.enc` y firma el APK. Sin el secreto se publica una versión
de prueba con una clave temporal: funciona, pero para actualizarla hay que
desinstalar la anterior.

## Versiones

- Capacitor 8.7.1, `@capacitor-community/background-geolocation` 1.3.2,
  `@capacitor/local-notifications` 8.3.1, `@capacitor-community/text-to-speech` 8.0.2.
- La versión de la app es `VERSION_NUM` de `caza/app.js` más el número de compilación.
  Al subir `VERSION_NUM` (y `caza/version.json`), la app avisa de que hay versión nueva.

**Sin probar en un móvil real**: el comportamiento con la pantalla apagada depende del
fabricante (algunos cierran apps en segundo plano para ahorrar batería; si pasa, en
Ajustes › Batería › Coto Miralbueno elige «Sin restricciones»).
