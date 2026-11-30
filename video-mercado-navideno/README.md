# Vídeo · Mercado Navideño de Calahorra 2026

Vídeo de 3 minutos (1920×1080, 30 fps) hecho con [Remotion](https://www.remotion.dev),
con animaciones en código y banda sonora sintetizada.

## Estructura

| Tiempo | Escena |
|---|---|
| 0:00 | Intro: luces, bolas y título animado |
| 0:16 | Collage de polaroids «Un fin de semana para recordar» |
| 0:28 | Cap. 1 · La huerta sale a la calle (personajes de verdura) |
| 0:48 | Cap. 2 · Taller de coronas navideñas (familia, díptico, paso a paso, galería) |
| 1:52 | Cap. 3 · Cata y show cooking en la Peña Philips |
| 2:28 | Mosaico «¡Gracias, Calahorra!» |
| 2:44 | Cierre «¡Feliz Navidad!» |

La línea de tiempo está en `src/MercadoNavideno.tsx` (`TIMELINE`) y cuadra con los
cambios de la música.

## Música

`scripts/musica.py` genera `public/musica.wav` (180 s): intro original y arreglos propios
de villancicos de dominio público (*Jingle Bells*, *Deck the Halls*,
*We Wish You a Merry Christmas*). Sin problemas de derechos.

```bash
pip install numpy scipy
python3 scripts/musica.py
```

## Fotos

Las fotos no están en el repositorio (aparecen personas y menores). Para volver a
renderizar, colócalas en `public/fotos/` con estos nombres:

```
01-personajes-huerta.jpg  02-corona-madre-hija.jpg  03-corona-nino.jpg
04-mesa-taller.jpg        05-corona-rubia.jpg       06-taller-fila.jpg
07-cata-vino.jpg          08-sala-pena.jpg          09-sala-panoramica.jpg
10-chef.jpg               11-mesa-asistentes.jpg
```

(con la orientación ya corregida; lado largo de ~2200 px es suficiente).

## Previsualizar y renderizar

```bash
npm i
npm run dev                     # Remotion Studio
npx remotion render MercadoNavideno out/mercado-navideno-calahorra-2026.mp4
```

Si no quieres que Remotion descargue Chrome, indica uno ya instalado con
`REMOTION_CHROME=/ruta/a/chrome-headless-shell`.

`scripts/stills.mjs` renderiza fotogramas sueltos para revisar el montaje:

```bash
node scripts/stills.mjs out/stills 10 45 120
```
