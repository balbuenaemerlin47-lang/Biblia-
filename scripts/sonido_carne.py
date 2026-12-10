# Banda sonora original de «Llovió carne»: música y efectos sintetizados con las plantillas de audio de la skill,
# anclados a las palabras de palabras.json. Escribe public/carne/musica.wav y efectos.wav.
# Sin voces sintéticas ni murmullos (regla de la receta).
# uso: python3 scripts/sonido_carne.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/carne/palabras.json")))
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
r = rng(47)
BEAT = 60 / 124

# ---- the theme: a bouncy country pizzicato in G (tuba on 1 and 3, pluck chords, a glockenspiel tune) ----
BASS = [43, 50, 47, 50, 48, 55, 50, 55]          # G D B D | C G D G
CHORD = [[55, 59, 62], [55, 59, 62], [55, 60, 64], [54, 57, 62]]
TUNE = [67, 71, 74, 71, 72, None, 69, None, 67, 71, 74, 76, 74, None, None, None]
def theme(a, b, db=0.0, tune=True, tr=0, dark=False):
    t, k = a, 0
    while t < b - 0.05:
        if k % 2 == 0: put(mus, I.brass(m2f(BASS[(k // 2) % 8] - 12 + tr), BEAT * 0.45, 0.7, r, "tuba"), t, -9 + db)
        else:
            for nt in CHORD[(k // 4) % 4]: put(mus, I.pluck(m2f(nt + tr - (1 if dark and nt % 12 == 11 else 0)), 0.5, r, 0.5, 0.6), t, -15 + db, pan=0.25)
        if k % 2 == 1: put(mus, I.brush(0.4, r), t, -18 + db, pan=-0.2)
        if tune and TUNE[k % 16] is not None:
            put(mus, (I.vibes if dark else I.glock)(m2f(TUNE[k % 16] + tr - (1 if dark and TUNE[k % 16] % 12 == 11 else 0)), 0.55, r), t, -15 + db, pan=-0.25)
        t += BEAT; k += 1
def hit(t0, db=-4, low=31):
    put(mus, I.timpani(m2f(low), 1.0, r, 1.8), t0 - 0.01, db); put(mus, I.cymbal(0.6, r, 1.6), t0 - 0.01, db - 9)
def sting(t0, notes, db=-7, kind="stab", fall=0.0):
    for nt in notes: put(mus, I.brass(m2f(nt), 0.7, 0.85, r, kind, fall=fall), t0 - 0.01, db)

tY, tKen, tSet, tY3, tPlaf, tDur, tLos, tLos2, tPero, tFij, tSi, tO, tY11 = (T("y"), T("Kentucky"), T("setenta"), T("Y", 3), T("plaf"),
    T("Durante"), T("Los"), T("Los", 2), T("Pero"), T("Fíjate"), T("Si"), T("O", 2), T("Y", 11))

# hook: a whistle-like vibes rise, a hit on «carne»
for k, nt in enumerate([67, 71, 74, 79]): put(mus, I.vibes(m2f(nt), 0.5, r), 0.1 + k * 0.28, -14)
put(mus, I.pad([m2f(55), m2f(59), m2f(62)], tY, 0.3, r, att=0.5), 0, -16)
for (st, v) in I.snare_roll(T("llover") - 0.5, T("carne"), 0.1, 0.7, r): put(mus, I.snare(v, r, 0.2), st, -14)
hit(T("carne"), -3); sting(T("carne"), [43, 50, 55], -6, "tuba")
# Kentucky: the happy theme, cut dead on «de repente»
theme(tKen, T("de") - 0.05, -1)
put(mus, I.pad([m2f(55), m2f(56), m2f(62)], tPlaf - T("de"), 0.3, r, att=0.1), T("de"), -15)
put(mus, I.triangle(0.4, r), T("repente"), -16)
# ¡plaf! and the two more
hit(tPlaf, -2); sting(tPlaf, [44, 51, 56], -8, "tuba", fall=-3)
for w, n in [("otro", 1), ("otro", 2)]: hit(T(w, n), -6, 33); sting(T(w, n), [56, 63], -12, "stab")
# the meat rain: the theme comes back nervous, minor-ish, faster pulse
theme(tDur, tLos - 0.05, 0, tune=True, dark=True)
# the neighbours: back to the bouncy theme, the bite gets a hit
theme(tLos, tLos2 - 0.05, -1, tune=True, tr=2)
hit(T("comen"), -7, 38)
put(mus, I.glock(m2f(84), 0.5, r), T("cordero"), -12); put(mus, I.glock(m2f(88), 0.5, r), T("venado"), -12)
# the papers: a quick snare march; meteorito / milagro stings
t = tLos2
while t < tPero - 0.05: put(mus, I.snare(0.4, r, 0.15), t, -16); put(mus, I.brass(m2f(43 if int((t - tLos2) / (BEAT / 2)) % 2 else 50), BEAT * 0.4, 0.6, r, "tuba"), t, -12); t += BEAT / 2
sting(T("meteorito"), [50, 57, 62], -8, "stab", fall=-4); put(mus, I.cymbal(0.5, r, 1.6), T("meteorito"), -14)
sting(T("milagro"), [67, 71, 74], -10, "horn"); put(mus, I.pad([m2f(67), m2f(71), m2f(74)], 1.0, 0.35, r, att=0.05), T("milagro"), -14)
# the doctor: suspense pad, hit on «descubre»
put(mus, I.pad([m2f(50), m2f(53), m2f(56)], tFij - tPero, 0.4, r, att=0.3), tPero, -12)
for k in range(int((T("descubre") - tPero) / (BEAT / 2))): put(mus, I.pluck(m2f(38 + (k % 2) * 3), 0.5, r, 0.6, 0.3), tPero + k * BEAT / 2, -12)
hit(T("descubre"), -3); for_ = [T("pulmón"), T("cartílago"), T("músculo")]
for k, tt in enumerate(for_): put(mus, I.glock(m2f(76 + k * 3), 0.6, r), tt, -11)
# the explanation at dusk: the theme, quieter and darker, with a flap-flap rhythm
theme(tFij, tSi - 0.05, -3, tune=True, dark=True, tr=-2)
hit(T("vomitan"), -5, 29); sting(T("vomitan"), [41, 42], -9, "tuba", fall=-5)
put(mus, I.vibes(m2f(79), 0.6, r), T("rápido"), -12)
# the flock over the house: tension roll, hit on «lluvia»
put(mus, I.pad([m2f(48), m2f(51), m2f(54)], tO - tSi, 0.45, r, att=0.3), tSi, -11)
for (st, v) in I.snare_roll(T("asusta") - 0.2, T("lluvia"), 0.15, 0.8, r): put(mus, I.snare(v, r, 0.2), st, -13)
hit(T("lluvia"), -2, 31)
# the punchline: a sour slide on «vómito», then a cheeky last cadence on «cordero»
put(mus, I.pad([m2f(55), m2f(59), m2f(62)], T("vómito") - tO, 0.3, r, att=0.2), tO, -14)
hit(T("vómito"), -4, 30)
put(mus, I.brass(m2f(40), 1.3, 0.9, r, "tuba", fall=-7), T("vómito"), -5)
for k, nt in enumerate([52, 51, 50, 49]): put(mus, I.brass(m2f(nt), 0.25, 0.7, r, "horn"), T("zopilote") + k * 0.12, -10)
theme(tY11, T("cordero", 2) - 0.05, -5, tune=False)
for k, nt in enumerate([67, 71, 74]): put(mus, I.glock(m2f(nt), 0.6, r), T("sabía") + k * 0.12, -11)
sting(T("cordero", 2), [43, 50, 55, 59], -5, "stab"); hit(T("cordero", 2), -6, 31)

# ---------------- effects ----------------
STARTS = [49, 100, 142, 191, 240, 288, 327, 371, 412, 449, 499, 543, 585, 628, 675, 717, 752, 798, 852, 892, 938, 978, 1015, 1052, 1100,
          1145, 1185, 1229, 1272, 1314, 1361, 1404]
for k, s in enumerate(STARTS): put(fx, G.whoosh(0.5, r, peak=0.3), s / 30 - 0.25, -16 - (k % 3), pan=(k % 3 - 1) * 0.3)
# the farm: birds, breeze, the fire under the kettle
put(fx, G.bird_chirps(tPlaf, r, 0.5), 0, -22, pan=0.3)
put(fx, G.breeze(tLos2, r, 0.5), 0, -22)
put(fx, G.rattle(tPlaf - T("señora"), r, 8), T("señora"), -26)
def splat(t0, db=-4, pan=0.0):
    n = int(0.25 * SR); tt = np.arange(n) / SR
    wet = lp(r.standard_normal(n), 1600) * np.exp(-tt * 22) * 1.2
    put(fx, wet, t0, db, pan); put(fx, G.push_thump(r), t0, db - 2, pan)
    put(fx, G.bubbles(0.18, r, 120, 300, 1200), t0 + 0.02, db - 8, pan)
for w, n, d in [("plaf", 1, 0), ("otro", 1, -3), ("otro", 2, -3)]: splat(T(w, n) - 0.03, -2 + d)
# the rain: splats everywhere
for k in range(34):
    t0 = T("otro", 2) + 0.3 + k * (T("nada") + 0.3 - T("otro", 2)) / 34 + (r.random() - 0.5) * 0.08
    splat(t0, -12 - (k % 4) * 2, pan=(r.random() - 0.5) * 1.4)
# the hook rain (shot 2)
for k in range(8): splat(T("del") + 0.2 + k * 0.17, -14 - (k % 3) * 2, pan=(k % 5 - 2) * 0.3)
# running feet
for k in range(int((T("hacen") - T("llegan")) / 0.13)): put(fx, G.stroll_step(r, 0.3), T("llegan") + k * 0.13, -13, pan=(k % 5 - 2) * 0.25)
# the bite: a wet chomp
put(fx, G.bubbles(0.3, r, 80, 200, 900), T("comen") + 0.05, -10); put(fx, G.push_thump(r), T("comen") + 0.05, -12)
# the town: breeze, a cart's wood creak; paper rustle on the headlines
for w in ["unos", "otros"]: put(fx, G.rattle(0.35, r, 60), T(w) - 0.05, -16)
# the lab: a clink of jars
for k, w in enumerate(["pulmón", "cartílago", "músculo"]): put(fx, G.clink(r, 1800 + 300 * k, 0.18, 0.8), T(w), -14)
# dusk: crickets; the scare; wing flaps; the vomit
put(fx, G.crickets(DUR - tFij, r), tFij, -24)
def flap(t0, db=-10, pan=0.0):
    n = int(0.12 * SR); tt = np.arange(n) / SR
    put(fx, lp(hp(r.standard_normal(n), 300), 2500) * np.sin(np.pi * tt / 0.12) ** 2, t0, db, pan)
put(fx, G.wood_crack(r), T("asustan") - 0.08, -8)
for k in range(10): flap(T("asustan") + 0.05 + k * 0.13, -11, pan=(k % 3 - 1) * 0.4)
put(fx, G.bubbles(0.6, r, 60, 150, 700), T("vomitan"), -6); splat(T("vomitan") + 0.5, -10)
for k in range(14): flap(T("volando") - 0.1 + k * 0.1, -8 - k * 0.4, pan=0.2 + k * 0.04)
# the flock: distant flaps, then the scare and the meat coming down
for k in range(20): flap(T("bandada") + k * 0.22, -19, pan=(k % 5 - 2) * 0.35)
for k in range(16): flap(T("asusta") + k * 0.08, -12, pan=(k % 5 - 2) * 0.35)
for k in range(10): splat(T("cae", 2) + k * 0.12, -11 - (k % 3) * 2, pan=(k % 5 - 2) * 0.3)
# the disgust: a gulp (no voices)
put(fx, G.bubbles(0.35, r, 70, 120, 500), T("vómito") + 0.25, -9)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/carne/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/carne/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
