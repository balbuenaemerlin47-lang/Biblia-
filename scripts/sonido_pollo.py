# Banda sonora original de «El pollo sin cabeza»: música y efectos sintetizados con las plantillas de audio de la skill,
# anclados a las palabras de palabras.json. Escribe public/pollo/musica.wav y efectos.wav.
# Sin voces sintéticas ni murmullos (regla de la receta).
# uso: python3 scripts/sonido_jinete.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/pollo/palabras.json")))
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
r = rng(45)
BEAT = 60 / 124


F = lambda fr: fr / 30
# ---- the farm theme: a bouncy country two-step in G (tuba on 1 and 3, plucked chords on 2 and 4, a glock hook) ----
BASS = [43, 38, 43, 38, 48, 43, 50, 45]
CHORD = [[67, 71, 74], [67, 71, 74], [67, 72, 76], [66, 69, 74]]
TUNE = [79, 81, 83, None, 86, None, 83, 81, 79, None, 76, 79, 81, None, None, None]
def theme(a, b, db=0.0, tune=True, tr=0, minor=False, drums=True, inst=None):
    t, k = a, 0
    while t < b - 0.05:
        if k % 2 == 0: put(mus, I.brass(m2f(BASS[(k // 2) % 8] - 12 + tr - (1 if minor and BASS[(k // 2) % 8] % 12 == 11 else 0)), BEAT * 0.45, 0.7, r, "tuba"), t, -9 + db)
        else:
            for nt in CHORD[(k // 4) % 4]: put(mus, I.pluck(m2f(nt + tr - (1 if minor and nt % 12 == 11 else 0)), 0.5, r, 0.6, 0.55), t, -15 + db, pan=0.25)
        if drums: put(mus, I.brush(0.4 + 0.2 * (k % 2), r), t, -18 + db, pan=-0.2)
        if tune and TUNE[k % 16] is not None:
            nt = TUNE[k % 16] + tr - (1 if minor and TUNE[k % 16] % 12 == 11 else 0)
            put(mus, (inst or (I.vibes if minor else I.glock))(m2f(nt), 0.55, r), t, -16 + db, pan=-0.25)
        t += BEAT; k += 1
def hit(t0, db=-4, low=31):
    put(mus, I.timpani(m2f(low), 1.0, r, 1.8), t0 - 0.01, db); put(mus, I.cymbal(0.6, r, 1.6), t0 - 0.01, db - 9)
def sting(t0, notes, db=-7, kind="stab", fall=0.0):
    for nt in notes: put(mus, I.brass(m2f(nt), 0.7, 0.85, r, kind, fall=fall), t0 - 0.01, db)
def fanfare(t0, db=-7, tr=0):
    seq = [(67, .14), (71, .14), (74, .14), (79, .42), (74, .14), (79, .6)]
    t = t0
    for nt, d in seq: put(mus, I.brass(m2f(nt + tr), d, 0.8, r, "horn"), t, db); t += d * 0.9

tChop = T("hachazo") + 0.05
# hook: the theme, a stop-time hit on «cabeza», a quizzical vibes rise on «siguió vivo»
theme(0.0, T("perdió") - 0.05, -3)
hit(T("cabeza"), -3, 31); sting(T("cabeza"), [43, 49], -8, "tuba", fall=-3)
for k, nt in enumerate([67, 71, 74, 78, 79]): put(mus, I.vibes(m2f(nt), 0.6, r), T("siguió") + k * 0.12, -12)
hit(T("meses"), -5, 35)
# the farm: theme bright and light
theme(T("Colorado"), T("Le") - 0.05, -4)
sting(T("cena"), [79, 78], -14, "horn", fall=-3)
# the blow: silence, the swing, a big hit; the head drops (a falling pluck), the body gets up (stab)
put(mus, I.pad([m2f(55), m2f(61), m2f(64)], tChop - T("Le"), 0.4, r, att=0.1), T("Le"), -13)
hit(tChop, -1, 29); sting(tChop, [31, 38, 43], -5, "stab")
for k, nt in enumerate([79, 76, 72, 67]): put(mus, I.pluck(m2f(nt), 0.7, r, 0.6), T("cae") + k * 0.1, -10)
for (st, v) in I.snare_roll(T("Pero") + 0.1, T("levanta") + 0.05, 0.1, 0.7, r): put(mus, I.snare(v, r, 0.2), st, -14)
sting(T("levanta") + 0.05, [55, 62, 67, 71], -4, "stab"); put(mus, I.cymbal(0.6, r, 1.4), T("levanta") + 0.05, -12)
theme(T("y", 4), T("Al", 2) - 0.05, -3, tr=0)
# next morning: music box, soft; the explanation: tick-tock plucks, a «discovery» chime on «tronco»
for k, nt in enumerate([79, 83, 86, 83, 79, 76, 74, 76, 79, 83]): put(mus, I.musicbox(m2f(nt), 0.55, r), T("Al", 2) + k * 0.28, -12)
put(mus, I.pad([m2f(55), m2f(59), m2f(62)], T("El", 5) - T("Al", 2), 0.35, r, att=0.3), T("Al", 2), -15)
for k in range(int((T("y", 5) - T("El", 5)) / (BEAT / 2))): put(mus, I.pluck(m2f([55, 62][k % 2]), 0.45, r, 0.4), T("El", 5) + k * BEAT / 2, -14)
for k, nt in enumerate([74, 79, 83]): put(mus, I.glock(m2f(nt), 0.6, r), T("tronco") + k * 0.08, -11)
# alive and fed: theme again, glock hook; «Mike!» stab
theme(T("y", 5), T("Y", 6) - 0.05, -4)
sting(T("Mike"), [67, 71, 74], -6, "stab"); put(mus, I.triangle(0.5, r), T("Mike"), -14)
# fame and money: the theme a step up with drums, a fanfare on «famoso», cash-register glocks on «miles»
theme(T("Y", 6), T("Pero", 2) - 0.05, -1, tr=2, inst=I.glock)
fanfare(T("famoso") - 0.05, -6, 2)
for k, nt in enumerate([86, 91, 95]): put(mus, I.glock(m2f(nt), 0.7, r), T("miles") + k * 0.07, -9)
hit(T("Pero", 2), -4, 33)
# the motel night: a slow minor pad, ticking; panic: a fast tremolo; the syringe: one music-box note, then silence
put(mus, I.pad([m2f(50), m2f(53), m2f(57)], T("Mike", 3) - T("Pero", 2), 0.4, r, att=0.4), T("Pero", 2), -11)
for k in range(int((T("Mike", 3) - T("una")) / 0.5)): put(mus, I.pluck(m2f(45), 0.4, r, 0.3), T("una") + k * 0.5, -16)
t = T("Mike", 3)
while t < T("La", 5):
    put(mus, I.pluck(m2f([62, 63][int(t * 8) % 2]), 0.5, r, 0.7), t, -13); t += 0.0625
hit(T("ahogar"), -4, 30)
put(mus, I.pad([m2f(50), m2f(56), m2f(59)], T("La", 8) - T("La", 5), 0.45, r, att=0.05, trem=lambda t: 1 - 0.3 * (0.5 + 0.5 * np.sin(2 * np.pi * 6 * t))), T("La", 5), -11)
for (st, v) in I.snare_roll(T("La", 5), T("La", 8), 0.15, 0.6, r): put(mus, I.snare(v, r, 0.18), st, -18)
hit(T("olvidado"), -3, 29); sting(T("olvidado"), [38, 44, 50], -6, "stab", fall=-2)
for k, nt in enumerate([74, 70, 67]): put(mus, I.musicbox(m2f(nt), 0.5, r), T("último") + k * 0.35, -12)
# the moral: dusk pad, hits on «hachazo» and «olvido»
put(mus, I.pad([m2f(48), m2f(52), m2f(55), m2f(59)], T("Y", 8) - T("Sobrevivió"), 0.45, r, att=0.3), T("Sobrevivió"), -10)
hit(T("hachazo", 2), -5, 33); hit(T("olvido"), -2, 28); sting(T("olvido"), [36, 43, 48], -5, "stab", fall=-2)
# the festival: the theme big in brass with the march, fanfare, final button on «cabeza»
theme(T("Y", 8), T("cabeza", 3) - 0.05, 0, tr=0, inst=I.glock)
for k in range(int((T("cabeza", 3) - T("Y", 8)) / BEAT)): put(mus, I.snare(0.45, r, 0.2), T("Y", 8) + k * BEAT + BEAT / 2, -17)
fanfare(T("festival") - 0.05, -5)
fanfare(T("honor") - 0.05, -6, 5)
sting(T("cabeza", 3), [55, 59, 62, 67], -3, "stab"); hit(T("cabeza", 3), -2, 31)
put(mus, I.glock(m2f(91), 0.7, r), T("cabeza", 3) + 0.35, -10)

# ---------------- effects ----------------
STARTS = [69, 123, 183, 235, 289, 325, 392, 434, 473, 532, 580, 653, 695, 768, 796, 840, 889, 932, 992, 1033, 1082, 1143, 1196, 1273, 1344]
for k, s in enumerate(STARTS): put(fx, G.whoosh(0.45, r, peak=0.28), s / 30 - 0.22, -17 - (k % 3), pan=(k % 3 - 1) * 0.3)
def steps(a, b, rate, db, pan=0.0, scuff=0.3):
    t = a
    while t < b: put(fx, G.stroll_step(r, scuff), t, db, pan); t += 1 / rate
def flash(t0, db=-12):  # a flashbulb pop: a bright noise click
    n = int(0.08 * SR); tt = np.arange(n) / SR
    put(fx, hp(r.standard_normal(n), 2500) * np.exp(-tt * 70), t0, db)
farm = [(0, T("y", 2)), (T("Colorado"), T("Al", 2)), (T("y", 5), T("Y", 6))]
for a, b in farm: put(fx, G.bird_chirps(b - a, r, 0.5), a, -23, pan=0.3); put(fx, G.breeze(b - a, r, 0.5), a, -27)
steps(0, T("y", 2), 5.5, -19, scuff=0.2)                                     # little chicken steps in the hook
# calendar pages
for k in range(18): put(fx, G.whoosh(0.09, r, peak=0.03, f_lo=1500, f_hi=6000), F(127) + k * 3.1 / 30, -17)
steps(T("El"), T("un", 2), 2.0, -14)                                           # Lloyd's boots
put(fx, G.whoosh(0.35, r, peak=0.25, f_lo=250, f_hi=1500), tChop - 0.25, -6)
put(fx, G.wood_crack(r), tChop, -3); put(fx, G.push_thump(r), tChop, -5)
put(fx, G.push_thump(r), T("suelo") - 0.03, -13)
put(fx, G.rattle(0.5, r, 50), T("levanta"), -12); put(fx, G.flag_flutter(0.6, r), T("levanta"), -12)
put(fx, G.clink(r, 700, 0.4, 0.6), T("sigue") + 0.25, -9); put(fx, G.push_thump(r), T("sigue") + 0.27, -11)
steps(T("y", 4) + 0.35, T("Al", 2), 5.5, -16, scuff=0.2)
put(fx, G.bird_chirps(T("El", 5) - T("Al", 2), r, 0.8), T("Al", 2), -20, pan=-0.3)
steps(T("Al", 2), T("encuentra") + 0.1, 2.0, -15)
put(fx, G.rattle(0.4, r, 30), T("hacha") - 0.05, -18)                       # the marker on the poster
for k in range(6): put(fx, G.clink(r, 2600, 0.15, 0.9), T("gotero") - 0.27 + k * 0.3, -18)
put(fx, G.push_thump(r), T("Mike") - 0.03, -10)
# fame: flashbulbs, the newspaper slap; the truck; coins; the money rain
for k in range(4):
    for j in range(2): flash(F(796 + 4 + k * 11 + j * 5), -12)
put(fx, G.whoosh(0.3, r, peak=0.2, f_lo=500, f_hi=3000), T("famoso") - 0.2, -9); put(fx, G.push_thump(r), T("famoso") - 0.02, -14)
t = T("lo", 4)
while t < T("y", 7):
    n = int(0.05 * SR); tt = np.arange(n) / SR
    put(fx, lp(r.standard_normal(n), 300) * np.exp(-tt * 60) * 1.4, t, -10); t += 0.085
put(fx, G.rattle(T("y", 7) - T("lo", 4), r, 25), T("lo", 4), -20)
put(fx, G.applause(T("llega") - T("y", 7), r, people=20), T("y", 7), -24)
for k in range(4): put(fx, G.clink(r, 1800 + 200 * k, 0.25, 0.8), F(896 + k * 9 + 8), -12)
for k in range(30): put(fx, G.clink(r, 1500 + (k * 337) % 1500, 0.2, 0.7), T("llega") + 0.1 + k * 0.06, -16 - (k % 3) * 2, pan=(k % 5 - 2) * 0.2)
put(fx, G.applause(1.0, r, people=30), T("miles"), -18)
# the night: crickets, the neon buzz; choking: frantic flapping; the suitcase; the syringe alone
put(fx, G.crickets(T("Mike", 3) - T("Pero", 2), r), T("Pero", 2), -20)
n = int((T("Mike", 3) - T("Pero", 2)) * SR); tt = np.arange(n) / SR
put(fx, (np.sin(2 * np.pi * 120 * tt) + 0.4 * np.sin(2 * np.pi * 240 * tt)) * 0.15 * (1 + 0.3 * (r.random(n) > 0.995)), T("Pero", 2), -22)
put(fx, G.flag_flutter(T("La", 8) - T("empieza") + 0.1, r), T("empieza") - 0.1, -9)
put(fx, G.rattle(T("La", 5) - T("empieza"), r, 60, heavy=True), T("empieza"), -16)
for k in range(10): put(fx, G.whoosh(0.25, r, peak=0.1, f_lo=500, f_hi=2500), T("La", 5) + k * 0.2, -15, pan=(k % 2 * 2 - 1) * 0.3)
put(fx, G.push_thump(r), T("La", 5), -12)
put(fx, G.crickets(T("Sobrevivió") - T("La", 8), r), T("La", 8), -23)
put(fx, G.clink(r, 2200, 0.6, 0.8), T("olvidado") + 0.05, -10)
# dusk on the farm, then the festival
put(fx, G.crickets(T("Y", 8) - T("Sobrevivió"), r), T("Sobrevivió"), -22); put(fx, G.breeze(T("Y", 8) - T("Sobrevivió"), r, 0.6), T("Sobrevivió"), -24)
put(fx, G.applause(DUR - T("Y", 8), r, people=70), T("Y", 8), -17)
put(fx, G.applause(1.4, r, people=80), T("cabeza", 3), -13)
def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/pollo/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/pollo/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
