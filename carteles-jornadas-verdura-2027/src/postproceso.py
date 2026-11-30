"""Convierte la salida de build.js en los archivos de entrega.

- *_300ppp.png  -> *_300ppp.jpg (calidad 94, 300 ppp, 5492 x 7677 px)
- PDF de los carteles 3 y 4 (con texturas de papel/grano que Chrome rasteriza y
  dejan el PDF en 40-60 MB) -> PDF a 300 ppp generado desde el JPG.
- vista previa .png -> .jpg ligero
- hoja de contactos con los 4 carteles

Uso: python3 src/postproceso.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "output"
Image.MAX_IMAGE_PIXELS = None

NOMBRES = [
    ("cartel-1-deco-calagurris", "1 · Calagurris (Art Déco)"),
    ("cartel-2-suizo-coliflor", "2 · Coliflor (Escuela Suiza)"),
    ("cartel-3-recortes-huerta", "3 · Huerta recortada (Matisse)"),
    ("cartel-4-riso-capas", "4 · Capas de huerta (Risografía)"),
]
RASTER_PDF = {"cartel-3-recortes-huerta", "cartel-4-riso-capas"}

for base, _ in NOMBRES:
    hi = OUT / f"{base}_300ppp.png"
    if hi.exists():
        im = Image.open(hi).convert("RGB")
        jpg = OUT / f"{base}_300ppp.jpg"
        im.save(jpg, "JPEG", quality=94, dpi=(300, 300), subsampling=0, optimize=True)
        if base in RASTER_PDF:
            im.save(OUT / f"{base}_46,5x65cm.pdf", "PDF", resolution=300.0, quality=94)
        hi.unlink()
    prev = OUT / f"{base}.png"
    if prev.exists():
        Image.open(prev).convert("RGB").save(OUT / f"{base}.jpg", "JPEG", quality=90, optimize=True)
        prev.unlink()

# Hoja de contactos
thumbs = [Image.open(OUT / f"{b}.jpg") for b, _ in NOMBRES]
tw = 600
th = int(thumbs[0].height * tw / thumbs[0].width)
pad, top = 50, 40
sheet = Image.new("RGB", (pad + 4 * (tw + pad), top + th + 110), "#EDEAE3")
d = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-SemiBold.otf", 26)
except OSError:
    font = ImageFont.load_default()
for i, ((_, label), im) in enumerate(zip(NOMBRES, thumbs)):
    x = pad + i * (tw + pad)
    sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, top))
    d.text((x, top + th + 30), label, fill="#1A1A1A", font=font)
sheet.save(OUT / "hoja-de-contactos.jpg", "JPEG", quality=90, optimize=True)
print("ok")
