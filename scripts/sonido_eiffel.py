# Banda sonora original de «El hombre que vendió la Torre Eiffel»: música y efectos sintetizados con las plantillas
# de audio de la skill, anclados a las palabras de palabras.json. Escribe public/eiffel/musica.wav y efectos.wav.
# uso: python3 scripts/sonido_eiffel.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/eiffel/palabras.json")))
DUR = 1772 / 30
N = int(DUR * SR)
norm = lambda w: re.sub(r"[^a-z0-9ñ]", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode())
def T(word, n=1, end=False):
    k, c = norm(word), 0
    for x in W:
        if norm(x["w"]) == k:
            c += 1
            if c == n: return x["e"] if end else x["s"]
    raise SystemExit(f"no encontrada {word} #{n}")

mus, fx = np.zeros((2, N)), np.zeros((2, N))
def put(buf, x, t, db=0.0, pan=0.0):
    x = np.asarray(x, float)
    if x.ndim == 1: x = np.stack([x * np.sqrt(0.5 - pan / 2) * 1.414, x * np.sqrt(0.5 + pan / 2) * 1.414])
    i = int(t * SR)
    if i >= N: return
    if i < 0: x, i = x[:, -i:], 0
    m = min(x.shape[1], N - i)
    buf[:, i:i + m] += x[:, :m] * 10 ** (db / 20)
m2f = I.m2f
r = rng(11)
BEAT = 60 / 112

tParis, tImp, tHotel, tSecr, tDesm, tMas, tUno, tPero, tRaro, tNerv, tEnt = T("París"), T("Imprime"), T("en", 2), T("secreto"), T("desmontar"), T("Más", 2), T("Uno"), T("Pero"), T("raro"), T("nervioso"), T("Entonces")
tSob, tPois2, tVerd, tPaga, tCash, tHuye, tY6, tLo, tVerg, tAsi, tEsta, tDen2, tEsc, tAnos, tCap, tCuando, tVend, tApr = T("soborno"), T("Poisson", 2), T("verdad"), T("Paga"), T("torre", 4) + 0.07, T("huye"), T("y", 6), T("Lo", 2), T("vergüenza"), T("Así"), T("Esta", 3), T("denunció", 2), T("escapó"), T("Años"), T("Capone"), T("Cuando"), T("vendedor"), T("aprendiz")

# the sneaky theme: pizzicato walk in A minor with a music-box hook
WALK = [45, 52, 57, 52, 48, 55, 60, 55, 50, 57, 62, 57, 52, 56, 59, 64]
HOOK = [76, None, 72, 74, 76, None, 79, 77, 76, 74, 72, None, 71, 72, 74, None]
def sneaky(a, b, db=0.0, hook=True, transpose=0):
    t, k = a, 0
    while t < b - 0.05:
        put(mus, I.pluck(m2f(WALK[k % 16] + transpose), 0.7 if k % 2 == 0 else 0.5, r, 0.5), t, -5 + db, pan=-0.2)
        if hook and HOOK[k % 16] is not None:
            put(mus, I.musicbox(m2f(HOOK[k % 16] + transpose), 0.55, r), t, -9 + db, pan=0.25)
        if k % 2 == 1: put(mus, I.brush(0.45, r), t, -15 + db, pan=0.1)
        t += BEAT / 2; k += 1

# 1 hook: a timpani hit, the theme, cymbal on «Eiffel»
put(mus, I.timpani(m2f(33), 1.0, r, 2.0), 0.0, -3)
put(mus, I.cymbal(0.7, r, 2.0), T("Eiffel") - 0.02, -9)
sneaky(0.25, tParis - 0.1, 0)
put(mus, I.brass(m2f(57), 0.8, 0.8, r, "stab"), T("nunca") - 0.03, -8)
# 2 Paris and the office: the theme carries on, snare stabs on the stamps
sneaky(tParis, tHotel - 0.05, 0)
put(mus, I.pad([m2f(57), m2f(60), m2f(64)], tImp - tParis, 0.3, r), tParis, -14)
put(mus, I.triangle(0.6, r), T("oxidada"), -9)
for t0 in [T("falsos") + 0.07, T("gobierno") + 0.13]:
    put(mus, I.snare(0.9, r, 0.3), t0, -6); put(mus, I.timpani(m2f(40), 0.7, r, 1.0), t0, -8)
# 3 the hotel: warm pad, vibes; a hush before «secreto», a hit on «desmontar»
t, k = tHotel, 0
while t < tSecr - 0.35:
    put(mus, I.vibes(m2f([69, 72, 76, 79, 76, 72][k % 6]), 0.5, r), t, -9, pan=0.3 * ((k % 2) * 2 - 1)); t += BEAT / 2; k += 1
put(mus, I.pad([m2f(57), m2f(60), m2f(64), m2f(67)], tSecr - tHotel, 0.4, r), tHotel, -11)
put(mus, I.pad([m2f(56), m2f(59), m2f(62)], tDesm - tSecr, 0.35, r, att=0.2), tSecr, -12)
put(mus, I.timpani(m2f(33), 1.0, r, 2.0), tDesm - 0.02, -2); put(mus, I.cymbal(0.8, r, 2.0), tDesm - 0.02, -8)
for nt in [45, 52, 57, 60]: put(mus, I.brass(m2f(nt), 0.9, 0.85, r, "stab" if nt > 50 else "tuba"), tDesm - 0.02, -6)
sneaky(tDesm + 0.5, tMas - 0.05, -2, hook=False)
# 4 seven thousand tonnes: a horn swell and rolling timpani under the tower
put(mus, I.brass(m2f(45), tUno - tMas, 0.8, r, "horn"), tMas, -7); put(mus, I.brass(m2f(52), tUno - tMas, 0.75, r, "horn"), tMas + 0.3, -8)
for (st, v) in I.snare_roll(tMas, tUno - 0.1, 0.1, 0.8, r): put(mus, I.snare(v, r, 0.2), st, -12)
put(mus, I.timpani(m2f(33), 1.0, r, 2.0), T("toneladas"), -3)
# 5 Poisson's greed (theme, brighter), then suspicion: the music drops to a heartbeat
sneaky(tUno, tPero - 0.05, -1, transpose=0)
put(mus, I.pad([m2f(57), m2f(60), m2f(63)], tEnt - tPero, 0.4, r, att=0.3), tPero, -10)
t = tPero
while t < tEnt:
    put(mus, I.timpani(m2f(33), 0.55, r, 0.6), t, -6); put(mus, I.timpani(m2f(33), 0.35, r, 0.5), t + 0.22, -9)
    t += 0.75 if t < tNerv else 0.55
put(mus, I.triangle(0.5, r), tRaro, -10)
# 6 the confession and the bribe: sly pizzicato, a wink stab on «soborno»
sneaky(tEnt, tPois2 - 0.05, -3, hook=False)
put(mus, I.brass(m2f(64), 0.5, 0.8, r, "stab"), tSob - 0.02, -7); put(mus, I.glock(m2f(88), 0.6, r), tSob + 0.05, -10)
# 7 relief and payment: major lift, cymbal + timpani on the cash
t, k = tPois2, 0
while t < tY6 - 0.05:
    put(mus, I.pluck(m2f([48, 55, 60, 64, 53, 60, 65, 69][k % 8]), 0.6, r, 0.6), t, -6, pan=-0.15)
    if k % 2 == 0: put(mus, I.musicbox(m2f([72, 76, 79, 77, 76, 74, 72, 79][(k // 2) % 8]), 0.5, r), t, -10, pan=0.2)
    t += BEAT / 2; k += 1
put(mus, I.pad([m2f(60), m2f(64), m2f(67)], tY6 - tPois2, 0.35, r), tPois2, -12)
put(mus, I.cymbal(0.9, r, 2.2), tCash, -6); put(mus, I.timpani(m2f(36), 1.0, r, 1.8), tCash, -3)
for nt in [48, 55, 60, 64, 67]: put(mus, I.brass(m2f(nt), 0.8, 0.85, r, "stab" if nt > 52 else "tuba"), tCash, -6)
# 8 the night train: driving pizzicato + brushes like wheels
t, k = tY6, 0
while t < tLo - 0.1:
    put(mus, I.pluck(m2f([45, 45, 52, 45, 48, 48, 55, 48][k % 8]), 0.6, r, 0.45), t, -6)
    put(mus, I.brush(0.5 if k % 2 else 0.3, r), t, -12)
    if k % 4 == 0: put(mus, I.vibes(m2f([76, 79, 81, 84][(k // 4) % 4]), 0.45, r), t, -12, pan=0.3)
    t += BEAT / 2; k += 1
put(mus, I.cymbal(0.5, r, 1.6), T("dinero"), -12)
# 9 the shame: a slow, sad music box over a soft pad
t, k = tLo, 0
while t < tAsi - 0.2:
    put(mus, I.musicbox(m2f([76, 72, 69, 71, 72, 69, 64, 65][k % 8]), 0.45, r), t, -9); t += BEAT; k += 1
put(mus, I.pad([m2f(53), m2f(57), m2f(60)], tAsi - tLo, 0.4, r, att=0.4), tLo, -11)
put(mus, I.brass(m2f(52), 1.2, 0.5, r, "soft", fall=-3), tVerg, -10)
# 10 he comes back: the theme again, then a snare roll into the police whistle and the chase
sneaky(tAsi, tEsta - 0.05, -1)
for (st, v) in I.snare_roll(tEsta, tDen2, 0.15, 0.9, r): put(mus, I.snare(v, r, 0.2), st, -11)
t = tDen2 + 0.25
while t < tAnos - 0.05:
    put(mus, I.timpani(m2f(40), 0.8, r, 0.5), t, -6); put(mus, I.snare(0.6, r, 0.2), t + BEAT / 4, -10); t += BEAT / 2
put(mus, I.cymbal(0.7, r, 1.5), tEsc, -9)
# 11 Capone: low tuba and a dark pad
t, k = tAnos, 0
while t < tCuando - 0.1:
    put(mus, I.brass(m2f([33, 36, 40, 39][k % 4]), BEAT * 0.9, 0.7, r, "tuba"), t, -6); t += BEAT; k += 1
put(mus, I.pad([m2f(45), m2f(48), m2f(51)], tCuando - tAnos, 0.4, r), tAnos, -10)
put(mus, I.brass(m2f(57), 0.7, 0.85, r, "stab"), tCap - 0.02, -6); put(mus, I.cymbal(0.6, r, 1.6), tCap - 0.02, -10)
# 12 the cell and the twist: near silence, a music box, then the final chord on «vendedor aprendiz»
put(mus, I.pad([m2f(57), m2f(60), m2f(64)], tVend - tCuando, 0.3, r, att=0.6), tCuando, -13)
t, k = tCuando + 0.3, 0
while t < tVend - 0.4:
    put(mus, I.musicbox(m2f([76, 72, 69, 72][k % 4]), 0.4, r), t, -11); t += BEAT * 1.5; k += 1
put(mus, I.timpani(m2f(33), 1.0, r, 2.5), tVend - 0.03, -2)
for nt in [45, 52, 57, 60, 64, 69]: put(mus, I.brass(m2f(nt), 1.6, 0.9, r, "stab" if nt > 52 else "tuba"), tApr - 0.03, -5)
put(mus, I.cymbal(0.9, r, 3.0), tApr - 0.03, -6)
put(mus, I.glock(m2f(81), 0.6, r, 2.0), tApr + 0.6, -10)

# ---------------- effects ----------------
# street ambience: breeze, birds, distant crowd murmur on the avenue shots
for (a, b) in [(0, tImp), (tMas, tUno), (tLo, tAsi), (tAsi, tAnos)]:
    put(fx, G.breeze(b - a, r, 0.6), a, -14)
    put(fx, G.bird_chirps(b - a, r, 0.25), a, -20, pan=0.4)
    for k in range(5):
        put(fx, G.babble(b - a, r, 120 * r.uniform(0.85, 1.25), r.uniform(0.95, 1.15), r.uniform(3.6, 4.8), r.uniform(0.4, 0.7)), a, -30, pan=r.uniform(-0.8, 0.8))
# hotel murmur
for k in range(6):
    put(fx, G.babble(tUno - tHotel, r, 115 * r.uniform(0.85, 1.25), r.uniform(0.95, 1.15), r.uniform(3.6, 4.8), r.uniform(0.4, 0.7)), tHotel, -30, pan=r.uniform(-0.8, 0.8))
# camera whooshes on every cut
for w0 in [tParis, tImp, tHotel, tMas, tUno, T("el", 4), tPois2, tPaga, tY6, tLo, tAsi, tEsta, tAnos, tCuando]:
    put(fx, G.whoosh(0.7, r, peak=0.35), w0 - 0.35, -13)
# the newspaper rustle, the stamps, the letters
put(fx, G.whoosh(0.4, r, peak=0.1, f_lo=1500, f_hi=6000, tail=0.1), T("periódico") - 0.2, -14)
for t0 in [T("falsos") + 0.07, T("gobierno") + 0.13]:
    put(fx, G.hammer_hit(r, 1.0), t0, -3); put(fx, G.push_thump(r), t0, -6)
for k in range(6): put(fx, G.whoosh(0.18, r, peak=0.05, f_lo=1800, f_hi=6000, tail=0.05), T("cita") - 0.07 + k * 0.067, -16)
# gasps on «desmontar»
for k in range(5): put(fx, G.oof(r, "oof", base=r.uniform(100, 160), scale=r.uniform(0.9, 1.1)), tDesm + r.uniform(0, 0.12), -16, pan=r.uniform(-0.6, 0.6))
# Poisson's laugh, the nervous gulp
put(fx, G.whoa(r, base=110), T("costa") + 0.05, -14)
put(fx, G.oof(r, "oof", base=130), tNerv + 0.3, -16)
# the envelope passing, the cash landing
put(fx, G.whoosh(0.5, r, peak=0.2, f_lo=900, f_hi=4000, tail=0.1), tPaga + 0.13, -12)
put(fx, G.push_thump(r), tCash, -2); put(fx, G.rattle(0.4, r), tCash + 0.02, -12)
# the train: wheels clacking, wind
for k in range(int((tLo - tY6) / 0.25)):
    put(fx, G.clink(r, 180, 0.08, 0.4), tY6 + k * 0.25, -14 if k % 2 else -11)
put(fx, G.breeze(tLo - tY6, r, 0.9), tY6, -16)
# Poisson's footsteps toward the station, then he stops
for k in range(int((T("policía") - T("Poisson", 3)) / 0.45)):
    put(fx, G.stroll_step(r), T("Poisson", 3) - 0.1 + k * 0.45, -14)
# police whistle, Lustig running
put(fx, I.fife(m2f(98), 0.35, 0.9, r), tDen2 + 0.2, -10); put(fx, I.fife(m2f(98), 0.7, 0.9, r), tDen2 + 0.65, -10)
for k in range(int((tAnos - tEsc + 0.3) / 0.16)):
    put(fx, G.stroll_step(r, 0.2), tEsc - 0.3 + k * 0.16, -10)
put(fx, G.whoosh(0.5, r, peak=0.3, f_lo=200, f_hi=1500), tAnos - 0.35, -8)
# the cell: a cold draft, a door clang, the pen scratching the circle
put(fx, G.breeze(DUR - tCuando, r, 0.5, bright=500), tCuando, -18)
put(fx, G.hammer_hit(r, 0.6), tCuando + 0.15, -12)
put(fx, hp(G.whoosh(0.6, r, peak=0.3, f_lo=2500, f_hi=7000, tail=0.1), 1500), tVend - 0.03, -16)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/eiffel/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/eiffel/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
