# Banda sonora original de «La guerra de los emús»: música y efectos sintetizados con las plantillas de audio de la
# skill, anclados a las palabras de palabras.json. Escribe public/emus/musica.wav y efectos.wav.
# Sin voces sintéticas ni murmullos (regla de la receta).
# uso: python3 scripts/sonido_emus.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/emus/palabras.json")))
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
r = rng(1932)
BEAT = 60 / 132
F = lambda fr: fr / 30

# ---- the theme: a pompous comic military march in D (tuba on the beat, snare rudiments, a piccolo-ish glock tune) ----
BASS = [38, 45, 38, 45, 43, 45, 38, 33]
CHORD = [[62, 66, 69], [62, 66, 69], [67, 71, 74], [64, 69, 73]]
TUNE = [74, None, 74, 76, 78, None, 74, None, 79, 78, 76, None, 73, None, 69, None]
def march(a, b, db=0.0, tune=True, tr=0, minor=False, drums=True, inst=None, half=False):
    t, k = a, 0
    step = BEAT * (2 if half else 1)
    while t < b - 0.05:
        fl = lambda nt: nt + tr - (1 if minor and nt % 12 in (6, 11) else 0)
        if k % 2 == 0: put(mus, I.brass(m2f(fl(BASS[(k // 2) % 8]) - 12), step * 0.45, 0.75, r, "tuba"), t, -8 + db)
        else:
            for nt in CHORD[(k // 4) % 4]: put(mus, I.brass(m2f(fl(nt)), step * 0.3, 0.6, r, "horn"), t, -18 + db, pan=0.25)
        if drums:
            put(mus, I.snare(0.55 if k % 2 else 0.35, r, 0.16), t, -15 + db, pan=-0.15)
            if k % 4 == 3: put(mus, I.snare(0.3, r, 0.1), t + step / 2, -19 + db, pan=-0.15)
        if tune and TUNE[k % 16] is not None:
            put(mus, (inst or I.glock)(m2f(fl(TUNE[k % 16]) + 12), 0.45, r), t, -17 + db, pan=-0.25)
        t += step; k += 1
def hit(t0, db=-4, low=31):
    put(mus, I.timpani(m2f(low), 1.0, r, 1.8), t0 - 0.01, db); put(mus, I.cymbal(0.6, r, 1.6), t0 - 0.01, db - 9)
def sting(t0, notes, db=-7, kind="stab", fall=0.0):
    for nt in notes: put(mus, I.brass(m2f(nt), 0.7, 0.85, r, kind, fall=fall), t0 - 0.01, db)
def fanfare(t0, db=-7, tr=0):
    t = t0
    for nt, d in [(62, .12), (66, .12), (69, .12), (74, .4), (69, .12), (74, .55)]: put(mus, I.brass(m2f(nt + tr), d, 0.8, r, "horn"), t, db); t += d * 0.9
def wahwah(t0, db=-6):  # the sad trombone
    for k, nt in enumerate([53, 52, 51, 50]): put(mus, I.brass(m2f(nt), 0.42 if k < 3 else 1.0, 0.8, r, "horn", fall=-1 if k == 3 else 0), t0 + k * 0.36, db)

# hook: the march straight away, a hit on «guerra», a quizzical vibes rise on «pájaros», the sad trombone on «perdió»
march(0.0, T("guerra") - 0.05, -2)
hit(T("guerra"), -2, 30); sting(T("guerra"), [38, 45, 50], -4, "stab")
for k, nt in enumerate([74, 78, 81, 85]): put(mus, I.vibes(m2f(nt), 0.5, r), T("unos") + k * 0.1, -11)
wahwah(T("perdió") - 0.05, -5)
# the homecoming and the land: warm, a bright fanfare at the dock; the wheat grows to music-box sparkles
march(T("Después"), T("Pero") - 0.05, -6, tune=True, drums=False, inst=I.vibes)
fanfare(T("Mundial") - 0.05, -9)
for k, nt in enumerate([86, 90, 93, 98]): put(mus, I.glock(m2f(nt), 0.6, r), T("tierras") + k * 0.06, -11)
for k in range(9): put(mus, I.musicbox(m2f([74, 78, 81, 86, 81, 78, 86, 90, 93][k]), 0.5, r), T("sembrar") + k * 0.09, -12)
# the emus arrive: a low drone, the timpani rumble, a stinger on «emús»; «no vuelan»: a pluck that flops
put(mus, I.pad([m2f(38), m2f(44), m2f(50)], T("unas") - T("Pero") + 0.2, 0.45, r, att=0.2), T("Pero"), -9)
for (st, v) in I.snare_roll(T("Pero") + 0.05, T("emús") - 0.02, 0.1, 0.8, r): put(mus, I.snare(v, r, 0.2), st, -14)
hit(T("emús"), -2, 29); sting(T("emús"), [38, 44, 50, 56], -4, "stab", fall=-2)
march(T("unas"), T("Los") - 0.05, -6, tr=0, minor=True, half=True, inst=I.pluck if False else I.vibes)
for k, nt in enumerate([79, 76, 72, 67]): put(mus, I.pluck(m2f(nt), 0.6, r, 0.6), T("vuelan") + k * 0.09, -10)
hit(T("comieron"), -4, 31)
# help and the army: snare rudiments build, fanfare for the major, two stabs, two stabs
for (st, v) in I.snare_roll(T("Los"), T("y", 4), 0.12, 0.6, r): put(mus, I.snare(v, r, 0.16), st, -16)
march(T("y", 4), T("Pero", 2) - 0.05, -2, tr=2)
fanfare(T("mayor") - 0.08, -5, 2)
sting(T("soldados", 2), [64, 68, 71], -7, "stab"); sting(T("ametralladoras"), [40, 47, 52], -4, "stab")
# the chase: the march double-time and minor, a xylophone-ish glock run on «cincuenta»
march(T("Pero", 2), T("Una", 2) - 0.05, -3, tr=0, minor=True)
for k, nt in enumerate([86, 88, 90, 91, 93, 95, 97, 98]): put(mus, I.glock(m2f(nt), 0.35, r), T("cincuenta") + k * 0.05, -12)
hit(T("saltaba"), -5, 33); hit(T("tanto"), -6, 35)
for k, nt in enumerate([74, 75, 74, 73]): put(mus, I.vibes(m2f(nt), 0.4, r), T("nadie") + k * 0.15, -12)
sting(T("paraban"), [50, 56], -8, "tuba", fall=-2)
# the retreat: sad trombone and a slow pad; the comeback: the march again, louder
put(mus, I.pad([m2f(50), m2f(53), m2f(57)], T("Volvieron") - T("Una", 2), 0.4, r, att=0.3), T("Una", 2), -11)
wahwah(T("retiró") - 0.05, -6)
march(T("Volvieron"), T("El", 5) - 0.05, -1, tr=2)
for k, nt in enumerate([88, 93, 97]): put(mus, I.glock(m2f(nt), 0.6, r), T("diez") + k * 0.06, -9)
hit(T("diez"), -5, 33)
# the major's boast: pompous brass; the dream: a dreamy music box over a slow march; the world map: fanfares
march(T("El", 5), T("que", 4) - 0.05, -5, drums=False, half=True, inst=I.vibes)
put(mus, I.pad([m2f(62), m2f(66), m2f(69), m2f(73)], T("podría") - T("que", 4), 0.4, r, att=0.2), T("que", 4), -11)
for k in range(int((T("podría") - T("que", 4)) / BEAT)): put(mus, I.musicbox(m2f([86, 81, 78, 81][k % 4]), 0.5, r), T("que", 4) + k * BEAT, -13)
for k in range(int((T("podría") - T("que", 4)) / BEAT)): put(mus, I.snare(0.4, r, 0.12), T("que", 4) + k * BEAT, -19)
march(T("podría"), T("Y", 9) - 0.05, -1, tr=5)
fanfare(T("cualquier") - 0.05, -6, 5); hit(T("mundo"), -2, 30); sting(T("mundo"), [41, 48, 53, 57], -4, "stab")
# the birds eat on: a lazy plucked waltz-ish loop; the moral: low pad, hits; the twist: march + big button
for k in range(int((T("Es") - T("Y", 9)) / (BEAT * 0.75))): put(mus, I.pluck(m2f([62, 69, 74, 69][k % 4]), 0.5, r, 0.5), T("Y", 9) + k * BEAT * 0.75, -12)
put(mus, I.pad([m2f(38), m2f(45), m2f(50), m2f(53)], T("y", 10) - T("Es"), 0.45, r, att=0.3), T("Es"), -9)
hit(T("absurda"), -4, 31)
for (st, v) in I.snare_roll(T("contra"), T("y", 10), 0.12, 0.8, r): put(mus, I.snare(v, r, 0.2), st, -13)
march(T("y", 10), DUR - 0.3, 0, tr=0)
fanfare(T("ganaron") - 0.05, -4); hit(T("pájaros", 4), -1, 30); sting(T("pájaros", 4), [50, 54, 57, 62], -3, "stab")
put(mus, I.glock(m2f(98), 0.7, r), T("pájaros", 4) + 0.4, -10)

# ---------------- effects ----------------
STARTS = [52, 93, 134, 175, 226, 253, 292, 333, 364, 398, 437, 483, 527, 589, 652, 725, 772, 837, 892, 918, 987, 1033, 1085, 1143, 1197, 1242, 1286]
for k, s in enumerate(STARTS): put(fx, G.whoosh(0.45, r, peak=0.28), s / 30 - 0.22, -17 - (k % 3), pan=(k % 3 - 1) * 0.3)
def gun(a, b, rate=10, db=-10, pan=0.0):  # a Lewis gun burst: sharp cracks over a low thump
    t = a
    while t < b:
        n = int(0.09 * SR); tt = np.arange(n) / SR
        x = hp(r.standard_normal(n), 1200) * np.exp(-tt * 55) * 0.9 + np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 40) * 0.8
        put(fx, x, t + r.uniform(-0.01, 0.01), db + r.uniform(-1.5, 1), pan); t += 1 / rate
def zing(t0, db=-16, pan=0.0):  # a bullet whizzing past
    n = int(0.28 * SR); tt = np.arange(n) / SR
    f = 2600 - 1800 * tt / 0.28
    put(fx, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((tt - 0.12) / 0.07) ** 2) * 0.7, t0, db, pan)
def feet(a, b, rate, db, pan=0.0):  # emu feet: quick soft thumps
    t = a
    while t < b:
        n = int(0.06 * SR); tt = np.arange(n) / SR
        put(fx, lp(r.standard_normal(n), 400) * np.exp(-tt * 70) * 1.3, t, db + r.uniform(-2, 1), pan + r.uniform(-0.2, 0.2)); t += 1 / rate * r.uniform(0.7, 1.3)
def engine(a, b, db=-14, rate=11.0):
    t = a
    while t < b:
        n = int(0.05 * SR); tt = np.arange(n) / SR
        put(fx, lp(r.standard_normal(n), 260) * np.exp(-tt * 55) * 1.4, t, db); t += 1 / rate
def clunk(t0, db=-10): put(fx, G.push_thump(r), t0, db); put(fx, G.rattle(0.25, r, 40, heavy=True), t0, db - 6)
def flash(t0, db=-12):
    n = int(0.08 * SR); tt = np.arange(n) / SR
    put(fx, hp(r.standard_normal(n), 2500) * np.exp(-tt * 70), t0, db)
# the outback bed: wind, a few birds (no voices)
for a, b in [(0, T("Después")), (T("el"), T("y", 4)), (T("Pero", 2), T("El", 5)), (T("Y", 9), DUR)]:
    put(fx, G.breeze(b - a, r, 0.7), a, -24); put(fx, G.bird_chirps(b - a, r, 0.25), a, -27, pan=0.3)
# hook: thundering feet, the gun far back
feet(0, T("australia"), 18, -15); gun(0.3, T("australia") - 0.1, 9, -17, pan=0.3)
put(fx, G.push_thump(r), T("guerra") - 0.02, -9)
put(fx, G.flag_flutter(1.0, r), T("perdió"), -15)
put(fx, G.applause(T("el") - T("Después"), r, people=50), T("Después"), -19)
put(fx, G.whoosh(0.3, r, peak=0.2, f_lo=500, f_hi=3000), T("tierras") - 0.2, -10)
for k in range(10): put(fx, G.rattle(0.08, r, 60), T("sembrar") + k * 0.1, -22)
feet(T("Pero") + 0.3, T("unas"), 22, -18)
put(fx, G.flag_flutter(0.5, r), T("no"), -12)
for k in range(14): put(fx, G.rattle(0.1, r, 80), T("comieron") - 0.3 + k * 0.08, -18, pan=(k % 3 - 1) * 0.3)
engine(T("y", 4), T("mayor") - 0.15, -14); put(fx, G.push_thump(r), T("mayor") - 0.02, -11)
for t0 in [T("soldados", 2), T("soldados", 2) + 0.2]: put(fx, G.boot(r), t0, -10)
for t0 in [T("ametralladoras"), T("ametralladoras") + 0.2]: put(fx, G.clink(r, 900, 0.3, 0.6), t0, -10); clunk(t0, -13)
# the chase
feet(T("Pero", 2), T("Montaron"), 20, -17)
feet(T("y", 6), T("Montaron"), 26, -14)
engine(T("Montaron"), T("Y", 7), -12)
for k in range(int((T("Y", 7) - T("saltaba")) / 0.27)): clunk(T("saltaba") + k * 0.27, -12)
gun(T("Montaron") + 0.3, T("Y", 7) - 0.1, 10, -13)
for k in range(8): zing(T("Y", 7) + k * 0.17, -14, pan=(k % 3 - 1) * 0.5)
gun(T("Y", 7), T("algunos"), 8, -22, pan=-0.6)
feet(T("Y", 7), T("Una", 2), 20, -16)
put(fx, G.flag_flutter(0.4, r), T("paraban"), -14)
# retreat and return; the gun and the casings
for k in range(int((T("Volvieron") - T("Una", 2)) * 1.8)): put(fx, G.stroll_step(r, 0.5), T("Una", 2) + k / 1.8, -17)
engine(T("Volvieron"), T("y", 8), -11, 13)
gun(T("y", 8), T("El", 5) - 0.1, 11, -12)
for k in range(int((T("El", 5) - T("y", 8)) / 0.09)): put(fx, G.clink(r, 2400 + 300 * (k % 4), 0.12, 0.9), T("y", 8) + k * 0.09 + 0.05, -19, pan=0.3)
put(fx, G.whoosh(0.3, r, peak=0.2, f_lo=500, f_hi=3000), T("diez") - 0.2, -9)
# the interview, the dream, the map
for t0 in [T("dijo"), T("soldados", 3) - 0.07]: flash(t0, -11)
for k in range(int((T("podría") - T("que", 4)) / BEAT)): put(fx, G.boot(r, 0.7), T("que", 4) + k * BEAT, -14)
for k in range(8): put(fx, G.clink(r, 3000 + 400 * (k % 3), 0.2, 1.0), T("que", 4) + 0.3 + k * 0.19, -14, pan=(k % 3 - 1) * 0.4)
for w, n in [("podría", 1), ("enfrentarse", 1), ("cualquier", 1), ("ejército", 3), ("del", 1), ("mundo", 1)]: put(fx, G.push_thump(r), T(w, n), -13)
# the end: pecking, the wind; the victory: flutter and a cheer of birds (chirps)
for k in range(int((T("Es") - T("Y", 9)) / 0.23)): put(fx, G.rattle(0.05, r, 80), T("Y", 9) + k * 0.23, -21, pan=(k % 3 - 1) * 0.3)
put(fx, G.breeze(T("y", 10) - T("Es"), r, 1.2), T("Es"), -18)
put(fx, G.flag_flutter(1.4, r), T("ganaron"), -11)
put(fx, G.bird_chirps(DUR - T("ganaron"), r, 1.2), T("ganaron"), -16)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/emus/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/emus/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
