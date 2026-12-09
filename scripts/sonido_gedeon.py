# Banda sonora original de «Gedeón y los 300»: música y efectos sintetizados con las plantillas de audio de la skill,
# anclados a las palabras de palabras.json. Escribe public/gedeon/musica.wav y efectos.wav.
# Sin voces sintéticas ni murmullos (regla de la receta): el grito de guerra lo lleva la voz del narrador.
# uso: python3 scripts/sonido_gedeon.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/gedeon/palabras.json")))
DUR = (round(W[-1]["e"] * 30) + 30) / 30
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
r = rng(31)
BEAT = 60 / 100
f2s = lambda fr: fr / 30

tIsr, tLos, tGed, tY3, tManda, tTod, tLos3, tSolo, tCon3, tA6, tUn3, tA7, tRomp, tSuen, tFij, tEs, tNo, tLos5, tTres4 = (
    T("Israel"), T("Los"), T("Gedeón"), T("Y", 3), T("Manda"), T("Todavía"), T("Los", 3), T("Solo"), T("Con", 3), T("A", 6),
    T("un", 3), T("A", 7), T("Rompen"), T("suenan"), T("Fíjate"), T("Es"), T("no"), T("Los", 5), T("Trescientos", 4))

# the theme: D Phrygian-ish desert ostinato (pluck + frame drum), a horn melody
OST = [38, 45, 50, 51, 50, 45, 43, 45]
MEL = [62, None, 63, 62, 60, None, 58, 57, 58, None, 60, 62, 63, None, 62, None]
def drums(a, b, db=0.0, busy=1):
    t, k = a, 0
    while t < b - 0.05:
        put(mus, I.timpani(m2f(38), 0.75 if k % 4 == 0 else 0.45, r, 0.5), t, -8 + db)
        if busy and k % 2 == 1: put(mus, I.brush(0.5, r), t, -14 + db, pan=0.2)
        if busy > 1: put(mus, I.snare(0.35, r, 0.15), t + BEAT / 4, -17 + db, pan=-0.2)
        t += BEAT / 2; k += 1
def theme(a, b, db=0.0, mel=True, tr=0, pad=True):
    t, k = a, 0
    while t < b - 0.05:
        put(mus, I.pluck(m2f(OST[k % 8] + tr), 0.65, r, 0.8, 0.4), t, -7 + db, pan=-0.2)
        if mel and MEL[k % 16] is not None: put(mus, I.brass(m2f(MEL[k % 16] + tr), BEAT * 0.48, 0.6, r, "horn"), t, -13 + db, pan=0.2)
        t += BEAT / 2; k += 1
    if pad: put(mus, I.pad([m2f(50 + tr), m2f(53 + tr), m2f(57 + tr)], b - a, 0.35, r, att=0.4), a, -14 + db)
def shofar(t0, dur, db=-6, pan=0.0, note=57):
    put(mus, I.brass(m2f(note), dur, 0.9, r, "horn", scoop=-180, fall=-1.5), t0, db, pan=pan)
    put(mus, I.brass(m2f(note + 7), dur * 0.6, 0.7, r, "horn", scoop=-220), t0 + dur * 0.45, db - 4, pan=pan)

# 1 hook: a low drone, a shofar call, a hit on «demasiados»
put(mus, I.pad([m2f(38), m2f(45), m2f(50)], tIsr, 0.4, r, att=0.8), 0, -12)
shofar(0.15, 1.3, -9)
put(mus, I.timpani(m2f(38), 1.0, r, 2.2), T("demasiados") - 0.02, -3); put(mus, I.cymbal(0.6, r, 2.0), T("demasiados") - 0.02, -11)
drums(T("soldados"), tIsr - 0.05, -2, busy=0)
# 2-3 Israel, then the Midianite horde: the theme, a swell and hits on the numbers
theme(tIsr, tLos - 0.05, -2, mel=True)
drums(tLos, tGed - 0.05, 0, busy=2); theme(tLos, tGed - 0.05, 0, mel=False)
for (st, v) in I.snare_roll(T("langostas") - 0.8, T("ciento"), 0.1, 0.8, r): put(mus, I.snare(v, r, 0.2), st, -12)
put(mus, I.timpani(m2f(33), 1.0, r, 2.5), T("ciento") - 0.02, -1); put(mus, I.cymbal(0.9, r, 2.6), T("ciento") - 0.02, -7)
for nt in [38, 45, 50, 51]: put(mus, I.brass(m2f(nt), 1.4, 0.85, r, "stab" if nt > 44 else "tuba", fall=-2), T("ciento") - 0.02, -6)
# 4 Gideon's 32,000: heroic lift
theme(tGed, tY3 - 0.05, -1, mel=True, tr=2)
put(mus, I.brass(m2f(52), 0.6, 0.85, r, "stab"), T("treinta", 2) - 0.02, -7); put(mus, I.cymbal(0.6, r, 1.6), T("mil", 3), -11)
# 5 «Son demasiados»: the music stops dead, a hit
put(mus, I.pad([m2f(50), m2f(51), m2f(56)], tManda - tY3, 0.35, r, att=0.2), tY3, -13)
put(mus, I.timpani(m2f(38), 1.0, r, 2.4), T("demasiados", 2) - 0.02, -2)
for nt in [38, 44, 50]: put(mus, I.brass(m2f(nt), 1.2, 0.85, r, "stab" if nt > 40 else "tuba", fall=-3), T("demasiados", 2) - 0.02, -6)
# 6 the army thins out: theme walks down; a falling horn on «se van»
theme(tManda, tTod - 0.05, -2, mel=False)
drums(tManda, tTod - 0.05, -3, busy=1)
put(mus, I.brass(m2f(57), 1.4, 0.7, r, "soft", fall=-7), T("van"), -8)
put(mus, I.triangle(0.5, r), T("diez"), -11)
# 7 «Todavía son muchos»: a comic deflated stab
put(mus, I.pad([m2f(50), m2f(53), m2f(56)], tLos3 - tTod, 0.3, r, att=0.2), tTod, -14)
put(mus, I.brass(m2f(45), 0.9, 0.8, r, "tuba", fall=-4), T("muchos"), -6)
# 8-10 the spring: light pluck and vibes, a bright chord on «trescientos»
t, k = tLos3, 0
while t < tA6 - 0.05:
    put(mus, I.pluck(m2f([50, 57, 62, 57, 48, 55, 60, 55][k % 8]), 0.55, r, 0.6, 0.5), t, -8, pan=-0.15)
    if k % 2 == 0: put(mus, I.vibes(m2f([74, 72, 69, 67, 69, 72, 74, 76][(k // 2) % 8]), 0.45, r), t, -12, pan=0.25)
    t += BEAT / 2; k += 1
put(mus, I.pad([m2f(50), m2f(54), m2f(57)], tA6 - tLos3, 0.3, r), tLos3, -15)
put(mus, I.glock(m2f(86), 0.6, r), T("trescientos") + 0.05, -9)
for nt in [50, 57, 62, 66]: put(mus, I.brass(m2f(nt), 0.9, 0.75, r, "soft"), T("trescientos", 2), -9)
# 11-12 dusk, the trumpets and jars: a quiet secretive pulse; a shimmer as the torch goes in
put(mus, I.pad([m2f(45), m2f(48), m2f(52)], tA7 - tA6, 0.35, r, att=0.5), tA6, -12)
t = tA6
while t < tA7 - 0.05:
    put(mus, I.pluck(m2f(45), 0.5, r, 0.5, 0.4), t, -9); put(mus, I.pluck(m2f(52), 0.4, r, 0.4, 0.4), t + BEAT / 2, -11); t += BEAT
shofar(T("trompeta") + 0.1, 0.8, -10, pan=0.3)
put(mus, I.vibes(m2f(81), 0.5, r), T("antorcha"), -10); put(mus, I.glock(m2f(88), 0.5, r), T("escondida") + 0.2, -12)
# 13 midnight: heartbeat drums, a tense pad
put(mus, I.pad([m2f(38), m2f(44), m2f(50)], tRomp - tA7, 0.4, r, att=0.5, warm=500), tA7, -11)
t = tA7 + 0.1
while t < tRomp - 0.25:
    put(mus, I.timpani(m2f(33), 0.5, r, 0.6), t, -7); put(mus, I.timpani(m2f(33), 0.32, r, 0.5), t + 0.24, -10); t += 0.8
# 14-15 the smash, the lights, the horns, the cry: full drums, shofars everywhere, a big chord on «Gedeón»
put(mus, I.timpani(m2f(33), 1.0, r, 2.6), T("cántaros") - 0.02, 0); put(mus, I.cymbal(1.0, r, 2.8), T("cántaros") - 0.02, -5)
for (st, v) in I.snare_roll(T("trescientas"), T("golpe"), 0.2, 0.9, r): put(mus, I.snare(v, r, 0.2), st, -12)
put(mus, I.cymbal(0.9, r, 2.4), T("golpe"), -7)
for nt in [38, 45, 50, 53, 57]: put(mus, I.brass(m2f(nt), 1.0, 0.85, r, "stab" if nt > 44 else "tuba"), T("golpe"), -6)
drums(tSuen, tFij - 0.1, 0, busy=2); theme(tSuen, tFij - 0.1, -1, mel=False)
for k in range(7): shofar(tSuen + 0.05 + k * 0.33, 0.7, -9 - (k % 3), pan=[-0.6, 0.5, -0.2, 0.7, -0.5, 0.2, 0.0][k], note=[57, 55, 57, 59, 55, 57, 60][k])
put(mus, I.timpani(m2f(38), 1.0, r, 2.0), T("Señor") - 0.02, -3)
for nt in [38, 45, 50, 54, 57, 62]: put(mus, I.brass(m2f(nt), 1.4, 0.9, r, "stab" if nt > 46 else "tuba"), T("Gedeón", 2) - 0.02, -5)
put(mus, I.cymbal(0.9, r, 2.6), T("Gedeón", 2) - 0.02, -7)
# 16 the explanation: a light march, one shofar call then the troop's drums
t, k = tFij, 0
while t < tEs - 0.05:
    put(mus, I.pluck(m2f([50, 57, 54, 57][k % 4]), 0.5, r, 0.45, 0.5), t, -9); put(mus, I.snare(0.4 if k % 2 else 0.25, r, 0.15), t, -15)
    t += BEAT / 2; k += 1
shofar(T("trompeta", 2) + 0.05, 0.9, -8)
put(mus, I.timpani(m2f(38), 0.9, r, 1.2), T("cientos"), -5)
# 17-18 the modern house: a tense modern pulse, a hit on «ciudad entera»
put(mus, I.pad([m2f(50), m2f(53), m2f(57)], tLos5 - tEs, 0.3, r, att=0.3, warm=1400), tEs, -15)
t, k = tEs, 0
while t < tLos5 - 0.05:
    put(mus, I.pluck(m2f(38), 0.6, r, 0.35, 0.6), t, -8); put(mus, I.brush(0.5, r), t + BEAT / 2, -14); t += BEAT; k += 1
put(mus, I.timpani(m2f(33), 1.0, r, 2.2), T("ciudad") - 0.02, -3); put(mus, I.cymbal(0.7, r, 2.0), T("ciudad") - 0.02, -9)
# 19 chaos in the camp: driving drums, stabs on «atacan»
drums(tLos5, tTres4 - 0.1, 0, busy=2); theme(tLos5, tTres4 - 0.1, -2, mel=False)
for nt in [38, 44, 51]: put(mus, I.brass(m2f(nt), 0.7, 0.85, r, "stab" if nt > 40 else "tuba", fall=-2), T("atacan"), -6)
put(mus, I.cymbal(0.8, r, 2.0), T("huyen"), -9)
# 20 the victory at dawn: the theme in major, final chord on «espada»
t, k = tTres4, 0
while t < T("espada") - 0.1:
    put(mus, I.pluck(m2f([50, 57, 62, 57][k % 4]), 0.6, r, 0.7, 0.5), t, -7)
    if k % 2 == 0: put(mus, I.brass(m2f([62, 66, 69, 66][(k // 2) % 4]), BEAT * 0.9, 0.65, r, "horn"), t, -12, pan=0.2)
    t += BEAT / 2; k += 1
put(mus, I.pad([m2f(50), m2f(54), m2f(57), m2f(62)], DUR - tTres4, 0.4, r, att=0.4), tTres4, -11)
put(mus, I.timpani(m2f(38), 1.0, r, 2.5), T("espada") - 0.03, -2)
for nt in [38, 45, 50, 54, 57, 62]: put(mus, I.brass(m2f(nt), 1.6, 0.9, r, "stab" if nt > 46 else "tuba"), T("espada") - 0.03, -5)
put(mus, I.cymbal(0.9, r, 3.0), T("espada") - 0.03, -7)
shofar(T("espada") + 0.5, 1.0, -11)

# ---------------- effects ----------------
put(fx, G.breeze(tA7, r, 0.6), 0, -18)
put(fx, G.bird_chirps(tA6, r, 0.2), 0, -24, pan=0.4)
for w0 in [tIsr, tLos, tGed, tY3, tManda, tTod, tLos3, tSolo, tCon3, tA6, tUn3, tA7, tRomp, tSuen, tFij, tEs, tNo, tLos5, tTres4]:
    put(fx, G.whoosh(0.7, r, peak=0.35), w0 - 0.35, -13)
# the horde: distant stomping
for k in range(int((tGed - T("invaden")) / 0.3)): put(fx, G.boot(r, 0.6), T("invaden") + k * 0.3, -20, pan=(k % 3 - 1) * 0.4)
# 22,000 walking away: footsteps fading
for k in range(int((tTod - T("van") + 0.4) / 0.18)): put(fx, G.stroll_step(r, 0.4), T("van") - 0.2 + k * 0.18, -14 - k * 0.12, pan=(k % 5 - 2) * 0.2)
# the spring: running water, slurps (water sloshing, no voices), the cupped hand
put(fx, G.water_bed(tA6 - tLos3, r, 0.7, 0.8), tLos3, -18)
for k in range(5): put(fx, G.bubbles(0.35, r, 90, 300, 1400), T("beben") + k * 0.4, -16, pan=(k - 2) * 0.3)
put(fx, G.bubbles(0.5, r, 60, 500, 1800), T("boca"), -14)
# the torch going into the jar: a whoosh of flame and a muffled clunk
put(fx, G.whoosh(0.6, r, peak=0.3, f_lo=200, f_hi=1200), T("antorcha") + 0.2, -12); put(fx, G.push_thump(r), T("adentro"), -14)
# midnight: crickets, a fire crackle
put(fx, G.crickets(tFij - tA7, r), tA7, -20)
put(fx, G.rattle(tRomp - tA7, r, 6), tA7, -26)
# the jars shattering: a volley of clay cracks along the ring
for k in range(14):
    t0 = T("cántaros") + 0.02 + k * 0.045 + (k % 3) * 0.02
    put(fx, G.clink(r, 700 + 300 * (k % 4), 0.14, 0.7), t0, -7 - k * 0.5, pan=(k % 7 - 3) * 0.25); put(fx, G.rattle(0.25, r, 40), t0, -14 - k * 0.4)
put(fx, G.wood_crack(r), T("cántaros"), -8)
# the torches flaring
put(fx, G.whoosh(1.0, r, peak=0.4, f_lo=150, f_hi=900, tail=0.4), T("aparecen"), -8)
# sirens around the house (real two-tone wail, no voices)
def siren(dur, f0=700, f1=1400, rate=0.35):
    t = np.arange(int(dur * SR)) / SR
    f = f0 + (f1 - f0) * (0.5 - 0.5 * np.cos(2 * np.pi * rate * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return lp(x, 3500) * np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.4) * 0.5
for k, pan in enumerate([-0.7, 0.6, -0.2, 0.3]):
    put(fx, siren(tLos5 - tEs, 650 + k * 60, 1350 + k * 70, 0.3 + k * 0.07), tEs + k * 0.25, -16 - k, pan=pan)
# the camp in chaos: sword clashes, running feet
for k in range(8): put(fx, G.clink(r, 2600 + 400 * (k % 3), 0.2, 1.0), T("atacan") + k * 0.28, -10, pan=(k % 4 - 1.5) * 0.4)
for k in range(int((tTres4 - T("huyen")) / 0.14)): put(fx, G.stroll_step(r, 0.2), T("huyen") + k * 0.14, -12, pan=(k % 5 - 2) * 0.25)
# dawn: birds again
put(fx, G.bird_chirps(DUR - tTres4, r, 0.3), tTres4, -22, pan=-0.3)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/gedeon/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/gedeon/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
