# Banda sonora original de «Ganó estando muerto»: música y efectos sintetizados con las plantillas de audio de la skill,
# anclados a las palabras de palabras.json. Escribe public/jinete/musica.wav y efectos.wav.
# Sin voces sintéticas ni murmullos (regla de la receta).
# uso: python3 scripts/sonido_jinete.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/jinete/palabras.json")))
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
r = rng(23)
BEAT = 60 / 138

# ---- the race theme: a galloping 6/8-ish pulse in D (tuba, plucks, snare), an original bugle call on the horn ----
BASS = [38, 45, 38, 45, 43, 50, 45, 52]
CHORD = [[62, 66, 69], [62, 66, 69], [62, 67, 71], [61, 64, 69]]
TUNE = [74, None, 78, 76, 74, None, 69, None, 71, 74, 76, None, 78, None, None, None]
def theme(a, b, db=0.0, tune=True, tr=0, minor=False, drums=True):
    t, k = a, 0
    while t < b - 0.05:
        if k % 2 == 0: put(mus, I.brass(m2f(BASS[(k // 2) % 8] - 12 + tr), BEAT * 0.45, 0.7, r, "tuba"), t, -9 + db)
        else:
            for nt in CHORD[(k // 4) % 4]: put(mus, I.pluck(m2f(nt + tr - (1 if minor and nt % 12 == 6 else 0)), 0.5, r, 0.5, 0.6), t, -15 + db, pan=0.25)
        if drums: put(mus, I.snare(0.25 + 0.2 * (k % 2), r, 0.15), t, -19 + db, pan=-0.2)
        if tune and TUNE[k % 16] is not None:
            nt = TUNE[k % 16] + tr - (1 if minor and TUNE[k % 16] % 12 == 6 else 0)
            put(mus, (I.vibes if minor else I.glock)(m2f(nt), 0.55, r), t, -15 + db, pan=-0.25)
        t += BEAT; k += 1
def hit(t0, db=-4, low=33):
    put(mus, I.timpani(m2f(low), 1.0, r, 1.8), t0 - 0.01, db); put(mus, I.cymbal(0.6, r, 1.6), t0 - 0.01, db - 9)
def sting(t0, notes, db=-7, kind="stab", fall=0.0):
    for nt in notes: put(mus, I.brass(m2f(nt), 0.7, 0.85, r, kind, fall=fall), t0 - 0.01, db)
def bugle(t0, db=-8):  # a short original call on the horn
    for k, (nt, d) in enumerate([(62, 0.14), (67, 0.14), (71, 0.14), (74, 0.4), (71, 0.14), (74, 0.5)]):
        put(mus, I.brass(m2f(nt), d, 0.8, r, "horn"), t0 + sum(x[1] for x in [(62, .14), (67, .14), (71, .14), (74, .4), (71, .14), (74, .5)][:k]) * 0.9, db)

tNY, tFr, tPero, tPara, tSue, tArr, tGano2, tCorr, tEst, tFij, tComo, tEs, tY5, tLe = (T("Nueva"), T("Frank"), T("Pero"), T("Para"),
    T("Suena"), T("arranca"), T("Ganó", 2), T("Corren"), T("Estaba"), T("Fíjate"), T("como"), T("Es"), T("Y", 5), T("Le", 4))

# hook: the race already running, the theme under it, a dark chord on «nunca se enteró»
theme(0.0, T("y") - 0.05, -2)
hit(T("ganó"), -6, 38)
put(mus, I.pad([m2f(50), m2f(53), m2f(57)], tNY - T("y"), 0.4, r, att=0.05), T("y"), -11)
hit(T("enteró"), -3, 31); sting(T("enteró"), [38, 45, 50], -8, "tuba", fall=-3)
# Belmont, Frank in the stable: the theme light, no drums
bugle(tNY + 0.05, -9)
theme(tFr, tPara - 0.05, -4, tune=True, drums=False)
put(mus, I.glock(m2f(86), 0.6, r), T("oportunidad") + 0.05, -10); put(mus, I.triangle(0.5, r), T("oportunidad") + 0.05, -14)
sting(T("apostaba"), [50, 49], -10, "horn", fall=-4)
# the diet: a hungry minor plod
theme(tPara, tSue - 0.05, -4, tune=False, minor=True, drums=False)
# the race: the bell, a roll into the gallop, hits on the hurdles, ¡Ganó!
for (st, v) in I.snare_roll(tSue + 0.6, tArr, 0.15, 0.8, r): put(mus, I.snare(v, r, 0.2), st, -12)
theme(tArr, tGano2 - 0.05, 0, tune=True, tr=2)
for w in ["valla", "segunda"]: hit(T(w) + 0.05, -8, 36)
sting(tGano2, [50, 57, 62, 66], -3, "stab"); hit(tGano2, -2, 38)
theme(tGano2 + 0.3, T("tocan") - 0.05, -3, tune=True, tr=2)
# the touch: the music drops out, a dissonant hit on «cae», the low boom on «muerto»
put(mus, I.pad([m2f(57), m2f(58), m2f(64)], tEst - T("tocan"), 0.35, r, att=0.1), T("tocan"), -13)
hit(T("cae"), -2, 30); put(mus, I.brass(m2f(38), 1.2, 0.9, r, "tuba", fall=-7), T("cae"), -6)
hit(T("muerto"), -1, 29); sting(T("muerto"), [38, 39, 45], -5, "stab")
# the explanation: heartbeat in the timpani that stops on «falló», then the theme in minor, slower pulse
t, k = tFij, 0
while t < T("falló") - 0.05:
    put(mus, I.timpani(m2f(31), 0.7, r, 0.5), t, -9); put(mus, I.timpani(m2f(31), 0.5, r, 0.5), t + 0.18, -12)
    t += 0.5 - min(0.18, k * 0.04); k += 1
hit(T("falló"), -3, 28)
theme(T("pero", 2), tComo - 0.05, -4, tune=True, minor=True)
# the car: a cheeky pluck line, the engine stops, the music stops with it (one bar of nothing but the car)
for k in range(int((T("apague") - tComo) / (BEAT / 2))): put(mus, I.pluck(m2f([50, 54, 57, 54][k % 4] - 12), 0.6, r, 0.5, 0.4), tComo + k * BEAT / 2, -11)
sting(T("apague") + 0.05, [45, 44], -10, "tuba", fall=-5)
# the legend: golden, the bugle slow and big, the theme in major
put(mus, I.pad([m2f(50), m2f(54), m2f(57), m2f(62)], tY5 - tEs, 0.5, r, att=0.4), tEs, -10)
bugle(tEs + 0.1, -6)
put(mus, I.cymbal(0.5, r, 2.2), T("único"), -14)
hit(T("muerto", 2), -4, 33)
# the ending: music-box melancholy, then the twist sting on «muerte»
for k, nt in enumerate([74, 71, 69, 66, 69, 71, 74, 78, 76, 74]): put(mus, I.musicbox(m2f(nt), 0.55, r), tY5 + k * 0.3, -13)
put(mus, I.pad([m2f(47), m2f(50), m2f(54)], DUR - tY5, 0.35, r, att=0.6), tY5, -13)
for k, nt in enumerate([62, 65, 69]): put(mus, I.vibes(m2f(nt), 0.6, r), T("dulce") + k * 0.15, -11)
hit(T("muerte"), -2, 29); sting(T("muerte"), [38, 44, 50], -4, "stab", fall=-2)

# ---------------- effects ----------------
STARTS = [50, 109, 143, 194, 265, 321, 353, 411, 483, 542, 573, 601, 655, 686, 720, 737, 773, 833, 855, 926, 979, 1035, 1069, 1114, 1162, 1209, 1263, 1334, 1379]
for k, s in enumerate(STARTS): put(fx, G.whoosh(0.5, r, peak=0.3), s / 30 - 0.25, -16 - (k % 3), pan=(k % 3 - 1) * 0.3)
def gallop(a, b, db=-10, rate=2.3, pan=0.0):  # three-beat hoof pattern on dirt
    t = a
    while t < b:
        for d, g in [(0, 0), (0.07, -2), (0.15, -1)]: put(fx, G.push_thump(r), t + d, db + g, pan)
        put(fx, G.stroll_step(r, 0.6), t + 0.05, db - 4, pan)
        t += 1 / rate
def crowd(a, b, db):  # applause only, no voices
    put(fx, G.applause(b - a, r, people=60), a, db)
# hook: hooves + crowd
gallop(0, T("y") + 0.6, -10); crowd(0, tNY, -20)
for w in ["ganó"]: crowd(T(w), T(w) + 1.6, -14)
put(fx, G.breeze(tPara - tNY, r, 0.6), tNY, -24); crowd(tNY, tFr, -22)
# the stable: steps, the bucket clank, the puff
put(fx, G.bird_chirps(tPara - tFr, r, 0.4), tFr, -24, pan=0.3)
for k in range(9): put(fx, G.stroll_step(r, 0.4), tFr + k * 0.26, -14, pan=0.1)
put(fx, G.clink(r, 900, 0.3, 0.6), T("caballos") - 0.2, -10); put(fx, G.push_thump(r), T("caballos") - 0.2, -14)
put(fx, G.whoosh(0.4, r, peak=0.2, f_lo=600, f_hi=4000), T("oportunidad") - 0.1, -10); put(fx, I.triangle(0.5, r), T("oportunidad"), -16)
# the scale: the clunk, the needle rattle; the stomach growl (a low wobble, not a voice)
put(fx, G.push_thump(r), T("peso") - 0.1, -9); put(fx, G.rattle(0.5, r, 40), T("peso"), -14)
n = int(0.6 * SR); tt = np.arange(n) / SR
growl = lp(r.standard_normal(n), 220) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * tt)) * np.sin(np.pi * tt / 0.6)
put(fx, growl * 2.5, T("comer"), -6)
# the run: fast steps, breath-free; birds at dawn
for k in range(int((tSue - T("corriendo")) / 0.17)): put(fx, G.stroll_step(r, 0.7), T("corriendo") + k * 0.17, -12, pan=0.15 * (k % 2 * 2 - 1))
# the bell: three strikes of a struck metal partial stack
def bell(t0, db=-6):
    for f0, g in [(880, 0), (1320 * 1.01, -5), (2210, -9), (440, -6)]: put(fx, G.clink(r, f0, 1.2, 0.9), t0, db + g)
for k in range(3): bell(tSue + 0.05 + k * 0.32, -6 - k)
# the race: hooves all the way, the jumps, the crowd swelling, ¡Ganó!
gallop(tArr - 0.1, tCorr, -8, 2.4); gallop(tArr, tCorr, -14, 2.25, pan=0.4)
crowd(tArr, tGano2, -20); crowd(tGano2, T("tocan"), -10)
for w in ["valla", "segunda"]: put(fx, G.whoosh(0.35, r, peak=0.15), T(w) - 0.15, -12); put(fx, G.rattle(0.3, r, 50, heavy=True), T(w) + 0.15, -12)
# running people, the touch, the fall: a heavy thud and dust
for k in range(10): put(fx, G.stroll_step(r, 0.8), tCorr + k * 0.15, -13, pan=-0.2)
put(fx, G.whoosh(0.5, r, peak=0.4, f_lo=200, f_hi=1200), T("cae") - 0.2, -9)
put(fx, G.push_thump(r), T("caballo", 2) - 0.12, -3); put(fx, G.boot(r, 1.2), T("caballo", 2) - 0.1, -6); put(fx, G.rattle(0.3, r, 80), T("caballo", 2) - 0.05, -14)
put(fx, G.breeze(tFij - tEst, r, 0.4), tEst, -22)
# the replay of the race: hooves again
gallop(tFij, tComo, -13, 2.4)
# the car: putt-putt of the engine until «apague», then the backfire «pof» and only the rolling wheels
t = tComo
while t < T("apague"):
    n = int(0.05 * SR); tt = np.arange(n) / SR
    put(fx, lp(r.standard_normal(n), 400) * np.exp(-tt * 60) * 1.4, t, -8); t += 0.11
n = int(0.3 * SR); tt = np.arange(n) / SR
put(fx, lp(r.standard_normal(n), 700) * np.exp(-tt * 18) * 1.8, T("apague") + 0.07, -3)
put(fx, G.rattle(tEs - tComo, r, 18), tComo, -20)
# the legend: a far crowd, slow hooves; the ending: crickets and a single hoof stamp, a creak of the stall door
crowd(tEs, tY5, -24); gallop(tEs, tY5, -18, 1.6)
put(fx, G.crickets(DUR - tY5, r), tY5, -24)
put(fx, G.push_thump(r), T("nunca", 2), -14)
put(fx, G.creak(0.6, r), T("pusieron"), -14)
put(fx, G.wood_crack(r), T("muerte") - 0.05, -10)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/jinete/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/jinete/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
