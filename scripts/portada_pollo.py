# Portada de «El pollo sin cabeza»: un cuadro del gancho a escala 1 + 4 líneas en Inter Display Black con borde negro.
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB").resize((1080, 1920))
d = ImageDraw.Draw(im)
F = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
lines = [("VIVIÓ", "#ffffff", 150), ("18 MESES", "#ffd23f", 170), ("SIN", "#ffffff", 150), ("CABEZA", "#ff4a3d", 200)]
y = 150
for txt, col, sz in lines:
    f = ImageFont.truetype(F, sz)
    w = d.textlength(txt, font=f)
    d.text(((1080 - w) / 2, y), txt, font=f, fill=col, stroke_width=14, stroke_fill="#120a0c")
    y += sz + 18
im.save(out, quality=92)
