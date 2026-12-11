# Portada de «Ganó estando muerto»: un cuadro del gancho a escala 1 + 4 líneas en Inter Display Black con borde negro.
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB").resize((1080, 1920))
d = ImageDraw.Draw(im)
F = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
lines = [("GANÓ LA", "#ffffff", 130), ("CARRERA", "#ffffff", 150), ("ESTANDO", "#ffd23f", 150), ("MUERTO", "#ff4a3d", 190)]
y = 150
for txt, col, sz in lines:
    f = ImageFont.truetype(F, sz)
    w = d.textlength(txt, font=f)
    d.text(((1080 - w) / 2, y), txt, font=f, fill=col, stroke_width=14, stroke_fill="#120a0c")
    y += sz + 18
im.save(out, quality=92)
