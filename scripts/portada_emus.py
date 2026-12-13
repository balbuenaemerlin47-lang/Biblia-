# Portada de «La guerra de los emús»: un cuadro del gancho a escala 1 + 4 líneas en Inter Display Black con borde negro.
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB").resize((1080, 1920))
d = ImageDraw.Draw(im)
for y in range(150, 345):  # tapa la marca «1932» con el cielo de la misma altura
    d.line([(360, y), (720, y)], fill=im.getpixel((300, y)))
F = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
lines = [("AUSTRALIA", "#ffffff", 170, 50), ("PERDIÓ", "#ffd23f", 210, 215), ("UNA GUERRA CONTRA", "#ffffff", 92, 1480), ("PÁJAROS", "#ff4a3d", 220, 1600)]
for txt, col, sz, y in lines:
    f = ImageFont.truetype(F, sz)
    w = d.textlength(txt, font=f)
    d.text(((1080 - w) / 2, y), txt, font=f, fill=col, stroke_width=14, stroke_fill="#120a0c")
im.save(out, quality=92)
