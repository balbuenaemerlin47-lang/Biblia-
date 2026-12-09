# Banda sonora original de «El panadero del Titanic»: música y efectos sintetizados con las plantillas de audio
# de la skill, anclados a las palabras de palabras.json. Escribe public/titanic/musica.wav y efectos.wav.
# Sin voces sintéticas ni murmullos (regla de la receta).
# uso: python3 scripts/sonido_titanic.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp, bp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/titanic/palabras.json")))
DUR = 1468 / 30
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
r = rng(23)
BEAT = 60 / 96

tPero, tAbril, tChoca, tCharles, tManda, tAyuda, tPero2, tBaja, tToma, tLicor = T("Pero"), T("Abril"), T("choca"), T("Charles"), T("Manda"), T("Ayuda"), T("pero", 2), T("Baja"), T("toma"), T("licor")
tLuego, tTira, tBarco, tParte, tJ2, tAsc, tMojo, tEl7, tCero, tNado, tHasta, tBote = T("Luego"), T("tira"), T("barco"), T("parte"), T("Joughin", 2), T("ascensor"), T("mojó"), T("él", 7), T("cero"), T("nadó"), T("Hasta"), T("bote")
tLicor2, tAlc, tPerder, tNadie, tSob2 = T("licor", 2), T("alcohol"), T("perder"), T("Nadie"), T("sobrevivió", 2)
tFlash = lambda f: f / 30  # frame -> s

# the night theme: a low D-minor arpeggio (pluck), a music-box melody, a cold pad
ARP = [38, 45, 50, 53, 46, 53, 58, 53, 43, 50, 55, 58, 45, 52, 57, 61]
MEL = [74, None, 72, 69, None, 65, 67, 69, 70, None, 69, 67, 69, None, None, None]
CH = [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]]
def night(a, b, db=0.0, mel=True, tr=0, step=BEAT / 2):
    t, k = a, 0
    while t < b - 0.05:
        put(mus, I.pluck(m2f(ARP[k % 16] + tr), 0.65, r, 0.9, 0.35), t, -7 + db, pan=-0.2)
        if mel and MEL[k % 16] is not None: put(mus, I.musicbox(m2f(MEL[k % 16] + tr), 0.5, r), t, -11 + db, pan=0.25)
        if k % 4 == 0:
            ch = CH[(k // 4) % 4]
            put(mus, I.pad([m2f(n + tr) for n in ch], min(step * 4 + 0.6, b - t + 0.3), 0.35, r, att=0.3), t, -14 + db)
        t += step; k += 1

# 1 hook: cold pad, slow music box; a hit on «Pero», a glock wink on «tragos»
put(mus, I.pad([m2f(38), m2f(50), m2f(53), m2f(57)], tPero, 0.4, r, att=0.8), 0, -11)
put(mus, I.timpani(m2f(38), 0.9, r, 2.2), 0.0, -5)
t, k = 0.4, 0
while t < tPero - 0.3:
    put(mus, I.musicbox(m2f([74, 69, 65, 62, 70, 69, 65, 64][k % 8]), 0.45, r), t, -11); t += BEAT; k += 1
put(mus, I.timpani(m2f(38), 1.0, r, 2.0), tPero - 0.02, -3); put(mus, I.cymbal(0.6, r, 2.0), tPero - 0.02, -11)
night(tPero, tAbril - 0.05, -2, mel=False)
put(mus, I.glock(m2f(86), 0.6, r), T("tragos") + 0.05, -9)
# 2 April 1912: the theme; a dissonant brass hit on «choca», tremolo pad under the iceberg
night(tAbril, tChoca - 0.05, 0)
put(mus, I.timpani(m2f(38), 1.0, r, 2.5), tChoca - 0.02, -1); put(mus, I.cymbal(0.9, r, 2.6), tChoca - 0.02, -6)
for nt in [38, 44, 50, 56]: put(mus, I.brass(m2f(nt), 1.4, 0.9, r, "stab" if nt > 45 else "tuba", fall=-2), tChoca - 0.02, -5)
put(mus, I.pad([m2f(50), m2f(51), m2f(56)], tCharles - tChoca, 0.4, r, att=0.2, trem=lambda t: 1 - 0.3 * (0.5 + 0.5 * np.sin(2 * np.pi * 7.0 * t))), tChoca + 0.3, -12)
# 3 the bakery: warmer, F major, a bouncy pluck march for the thirteen bakers
put(mus, I.brass(m2f(53), 0.6, 0.8, r, "stab"), tCharles - 0.02, -8)
t, k = tCharles, 0
while t < tAyuda - 0.05:
    put(mus, I.pluck(m2f([41, 48, 53, 48, 46, 53, 58, 53][k % 8]), 0.6, r, 0.7, 0.5), t, -6, pan=-0.15)
    if k % 2 == 0 and t >= tManda: put(mus, I.vibes(m2f([72, 77, 76, 74, 72, 69, 70, 72][(k // 2) % 8]), 0.5, r), t, -11, pan=0.25)
    if t >= tManda and k % 2 == 1: put(mus, I.snare(0.35, r, 0.15), t, -16)
    t += BEAT / 2; k += 1
put(mus, I.pad([m2f(53), m2f(57), m2f(60)], tAyuda - tCharles, 0.3, r), tCharles, -14)
# 4 helping women and children: a tender line; a hush on «pero él no se sube»
night(tAyuda, tPero2 - 0.05, -2, mel=True, tr=5)
put(mus, I.pad([m2f(50), m2f(53), m2f(57)], tBaja - tPero2, 0.35, r, att=0.4), tPero2, -11)
put(mus, I.brass(m2f(50), 1.0, 0.5, r, "soft", fall=-2), tPero2 + 0.2, -11)
# 5 the cabin: a sly, warm lounge pluck; a glock clink on the drink
t, k = tBaja, 0
while t < tLuego - 0.05:
    put(mus, I.pluck(m2f([38, 45, 41, 45][k % 4]), 0.55, r, 0.6, 0.4), t, -8)
    if k % 2 == 1: put(mus, I.brush(0.4, r), t, -16)
    t += BEAT / 2; k += 1
put(mus, I.vibes(m2f(69), 0.5, r), tToma, -10); put(mus, I.vibes(m2f(74), 0.5, r), tLicor, -10)
# 6 chairs into the sea: driving theme, timpani pulses
night(tLuego, tBarco - 0.2, 0, mel=True, tr=0, step=BEAT / 2)
t = tTira
while t < tBarco - 0.3:
    put(mus, I.timpani(m2f(38), 0.6, r, 0.6), t, -9); t += BEAT
# 7 the split: a big hit, then a rising snare roll and horns as the stern goes down
for (st, v) in I.snare_roll(tBarco - 0.6, tParte, 0.15, 0.9, r): put(mus, I.snare(v, r, 0.2), st, -11)
put(mus, I.timpani(m2f(33), 1.0, r, 3.0), tParte - 0.02, 0); put(mus, I.cymbal(1.0, r, 3.0), tParte - 0.02, -5)
for nt in [33, 45, 51, 57]: put(mus, I.brass(m2f(nt), 1.6, 0.9, r, "stab" if nt > 40 else "tuba", fall=-3), tParte - 0.02, -4)
put(mus, I.brass(m2f(45), tAsc - tJ2, 0.75, r, "horn", fall=-5), tJ2, -9); put(mus, I.brass(m2f(50), tAsc - tJ2, 0.7, r, "horn", fall=-5), tJ2 + 0.4, -10)
put(mus, I.pad([m2f(38), m2f(44), m2f(50)], tEl7 - tJ2, 0.4, r, att=0.5, trem=lambda t: 1 - 0.25 * (0.5 + 0.5 * np.sin(2 * np.pi * 5.0 * t))), tJ2, -12)
put(mus, I.glock(m2f(81), 0.5, r), tMojo + 0.3, -11)
# 8 icy water: near silence, a high cold pad, slow heartbeat
put(mus, I.pad([m2f(74), m2f(77), m2f(81)], tNado - tEl7, 0.3, r, att=0.6, warm=2500), tEl7, -16)
t = tEl7 + 0.2
while t < tNado - 0.3:
    put(mus, I.timpani(m2f(33), 0.5, r, 0.6), t, -8); put(mus, I.timpani(m2f(33), 0.3, r, 0.5), t + 0.24, -11); t += 0.9
put(mus, I.triangle(0.5, r), tCero, -11)
# 9 two hours, then the boat: the theme in a hopeful major, cymbal swell into the rescue
night(tNado, tLicor2 - 0.25, -2, mel=True, tr=3)
put(mus, I.cymbal(0.6, r, 2.0), tHasta - 0.1, -12)
for nt in [50, 57, 62, 66]: put(mus, I.brass(m2f(nt), 1.2, 0.8, r, "soft"), T("rescató"), -8)
# 10 the doctors: a clean, bright modern cue (vibes + brushes)
put(mus, I.brass(m2f(57), 0.5, 0.8, r, "stab"), tLicor2 - 0.02, -8)
t, k = tLicor2 - 0.15, 0
while t < tNadie - 0.05:
    put(mus, I.vibes(m2f([69, 72, 76, 72, 67, 71, 74, 71][k % 8]), 0.5, r), t, -10, pan=0.25 * ((k % 2) * 2 - 1))
    put(mus, I.pluck(m2f([45, 45, 43, 43][(k // 2) % 4]), 0.5, r, 0.4, 0.5), t, -9)
    if k % 2 == 1: put(mus, I.brush(0.45, r), t, -14)
    t += BEAT / 2; k += 1
put(mus, I.triangle(0.5, r), tPerder, -11)
# 11 dawn and the twist: the theme slowed, final chord on «sobrevivió»
put(mus, I.pad([m2f(50), m2f(53), m2f(57), m2f(62)], DUR - tNadie, 0.4, r, att=0.4), tNadie, -10)
t, k = tNadie, 0
while t < tSob2 - 0.3:
    put(mus, I.musicbox(m2f([74, 72, 69, 65][k % 4]), 0.45, r), t, -10); t += BEAT * 0.75; k += 1
put(mus, I.timpani(m2f(38), 1.0, r, 2.5), tSob2 - 0.03, -2)
for nt in [38, 45, 50, 53, 57, 62]: put(mus, I.brass(m2f(nt), 1.5, 0.9, r, "stab" if nt > 46 else "tuba"), tSob2 - 0.03, -5)
put(mus, I.cymbal(0.9, r, 3.0), tSob2 - 0.03, -7)
put(mus, I.glock(m2f(86), 0.6, r, 2.0), tSob2 + 0.5, -10)

# ---------------- effects ----------------
SEA = [(0, tCharles), (tBarco - 0.15, tLicor2 - 0.2), (tNadie, DUR)]
for (a, b) in SEA:
    put(fx, G.water_bed(b - a, r, 0.6, 0.5), a, -20)
    put(fx, G.breeze(b - a, r, 0.6, bright=600), a, -19)
put(fx, G.breeze(tBarco - tAyuda, r, 0.7, bright=700), tAyuda, -18)       # deck wind
put(fx, G.breeze(tLuego - tBaja, r, 0.3, bright=400), tBaja, -24)          # cabin hum
# whooshes on every cut
for w0 in [tPero, tAbril, tCharles, tManda, tAyuda, tBaja, tLuego, tBarco - 4 / 30, tJ2, tEl7 + 0.1, tNado - 4 / 30, tLicor2 - 0.2, tNadie]:
    put(fx, G.whoosh(0.7, r, peak=0.35), w0 - 0.35, -13)
# the hook: water around Joughin, a bottle slosh
put(fx, G.bubbles(0.8, r, 60), T("tragos") - 0.1, -18)
# the iceberg: a long scrape of ice on steel, a deep boom
scr = G.creak(1.6, r, 60, 40, rough=0.3, noise=0.25, scale=0.6)
put(fx, scr, tChoca - 0.05, -8); put(fx, G.wood_crack(r), tChoca, -8); put(fx, G.push_thump(r), tChoca, -4)
# the bakery: ovens, bread trays
put(fx, G.breeze(tAyuda - tCharles, r, 0.3, bright=300), tCharles, -24)
for k in range(int((tAyuda - tManda) / 0.4)): put(fx, G.stroll_step(r, 0.3), tManda + 0.1 + k * 0.4, -17)
put(fx, G.push_thump(r), T("pan") + 0.05, -12)
# the lifeboat lowered: rope creak
put(fx, G.creak(1.2, r, 90, 150), tAyuda + 0.5, -15)
# the cabin: cork pop, pour, glass clink
put(fx, G.clink(r, 1800, 0.12, 0.8), tToma - 0.2, -10)
put(fx, G.bubbles(0.9, r, 70, 400, 1800), tToma + 0.1, -16)
put(fx, G.clink(r, 2400, 0.15, 1.0), tLicor + 0.15, -10)
# the chairs: wooden thunks over the rail and splashes far below
for k in range(5):
    tc = tTira - 2 / 30 + k * 0.32
    put(fx, G.hammer_hit(r, 0.5), tc, -14, pan=0.3 * ((k % 2) * 2 - 1))
    put(fx, G.splash_big(r), tc + 0.9, -18, pan=0.2)
# the split: steel tearing, a crack, a huge boom
put(fx, G.timber_tear(r, 1.2), tParte - 0.4, -7); put(fx, G.wood_crack(r), tParte, -4); put(fx, G.push_thump(r), tParte, -2)
put(fx, G.chain_groan(2.5, r, 0.3, 1.0), tJ2, -12)
put(fx, G.creak(1.4, r, 70, 50, scale=0.7), T("baranda"), -14)
put(fx, G.bubbles(1.5, r, 120), tAsc + 0.6, -14)
put(fx, G.splash_big(r), tMojo - 0.3, -14)
# icy water: close sloshes, a few splashes from swimmers
put(fx, G.water_bed(tNado - tEl7, r, 1.0, 1.2), tEl7, -16)
# the boat: oars dipping in rhythm
for k in range(int((tLicor2 - 0.3 - tHasta) / 0.9)):
    put(fx, G.bubbles(0.35, r, 140, 300, 1600), tHasta + k * 0.9, -16)
    put(fx, G.creak(0.25, r, 140, 180, scale=0.5), tHasta + k * 0.9 - 0.1, -20)
# the clinic: a marker squeak on the chart lines
put(fx, hp(G.whoosh(0.5, r, peak=0.25, f_lo=2500, f_hi=7000, tail=0.1), 1500), tPerder, -18)
# dawn: gulls far off, gentle water
put(fx, G.bird_chirps(DUR - tNadie, r, 0.15), tNadie, -24, pan=0.4)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/titanic/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/titanic/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
