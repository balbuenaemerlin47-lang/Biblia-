# Portada de «La gran inundación de melaza»: el cuadro aéreo del gancho (la casa sobre la ola) + 4 líneas en Inter Display Black.
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB").resize((1080, 1920))
d = ImageDraw.Draw(im)
F = "/usr/share/fonts/opentype/inter/InterDisplay-Black.otf"
lines = [("UNA OLA DE", "#ffffff", 150, 40), ("MELAZA", "#ffb03a", 230, 190), ("ARRASÓ", "#ffffff", 170, 1490), ("BOSTON", "#ff4a3d", 200, 1660)]
for txt, col, sz, y in lines:
    f = ImageFont.truetype(F, sz)
    w = d.textlength(txt, font=f)
    d.text(((1080 - w) / 2, y), txt, font=f, fill=col, stroke_width=14, stroke_fill="#120a0c")
im.save(out, quality=92)
