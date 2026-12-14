# Banda sonora original de «La inundación de melaza»: música y efectos sintetizados con las plantillas de audio de la
# skill, anclados a las palabras de palabras.json. Escribe public/melaza/musica.wav y efectos.wav.
# Sin voces sintéticas ni murmullos (regla de la receta).
# uso: python3 scripts/sonido_melaza.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/melaza/palabras.json")))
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
r = rng(1919)
BEAT = 60 / 116
F = lambda fr: fr / 30


# ---- the theme: a jaunty 1919 ragtime stride in F (tuba bass on 1 and 3, plucked chords on 2 and 4, a vibes tune) ----
BASS = [41, 48, 41, 48, 46, 53, 43, 48]
CHORD = [[65, 69, 72], [65, 69, 72], [70, 74, 77], [67, 72, 76]]
TUNE = [77, None, 76, 77, 81, None, 77, None, 79, 77, 74, None, 72, None, 69, None]
def rag(a, b, db=0.0, tune=True, tr=0, minor=False, drums=True, inst=None, half=False):
    t, k = a, 0
    step = BEAT * (2 if half else 1)
    while t < b - 0.05:
        fl = lambda nt: nt + tr - (1 if minor and nt % 12 in (9, 4) else 0)
        if k % 2 == 0: put(mus, I.brass(m2f(fl(BASS[(k // 2) % 8]) - 12), step * 0.45, 0.7, r, "tuba"), t, -9 + db)
        else:
            for nt in CHORD[(k // 4) % 4]: put(mus, I.pluck(m2f(fl(nt)), 0.55, r, 0.35), t, -16 + db, pan=0.2)
        if drums:
            put(mus, I.brush(0.5 if k % 2 else 0.3, r, 0.25), t, -17 + db, pan=-0.15)
        if tune and TUNE[k % 16] is not None:
            put(mus, (inst or I.vibes)(m2f(fl(TUNE[k % 16]) + 12), 0.45, r), t, -16 + db, pan=-0.25)
        t += step; k += 1
def hit(t0, db=-4, low=29):
    put(mus, I.timpani(m2f(low), 1.0, r, 1.8), t0 - 0.01, db); put(mus, I.cymbal(0.6, r, 1.6), t0 - 0.01, db - 9)
def sting(t0, notes, db=-7, kind="stab", fall=0.0):
    for nt in notes: put(mus, I.brass(m2f(nt), 0.7, 0.85, r, kind, fall=fall), t0 - 0.01, db)
def wahwah(t0, db=-6):
    for k, nt in enumerate([53, 52, 51, 50]): put(mus, I.brass(m2f(nt), 0.42 if k < 3 else 1.0, 0.8, r, "horn", fall=-1 if k == 3 else 0), t0 + k * 0.36, db)

# hook: the danger music right away (low brass + timpani rumble), a big hit on «arrasó»; the reveal: a sweet vibes run
for (st, v) in I.snare_roll(0.0, T("arraso") - 0.02, 0.15, 0.9, r): put(mus, I.snare(v, r, 0.2), st, -15)
put(mus, I.pad([m2f(41), m2f(47), m2f(53)], T("y") - 0.1, 0.45, r, att=0.1), 0, -9)
for k in range(int(T("arraso") / BEAT)): put(mus, I.brass(m2f([41, 41, 44, 41][k % 4] - 12), BEAT * 0.5, 0.8, r, "tuba"), k * BEAT, -7)
hit(T("arraso"), -2, 29); sting(T("arraso"), [41, 47, 53], -4)
for k, nt in enumerate([79, 76, 72]): put(mus, I.pluck(m2f(nt), 0.6, r, 0.6), T("agua") + k * 0.1, -10)
for k, nt in enumerate([77, 81, 84, 89, 93]): put(mus, I.vibes(m2f(nt), 0.6, r), T("melaza") - 0.05 + k * 0.06, -9)
put(mus, I.glock(m2f(96), 0.7, r), T("melaza") + 0.3, -10)
# the city and the tank: the ragtime; the leaks: plinks; the paint: a sly descending figure
rag(T("en", 2), T("el") - 0.05, -2)
for k in range(10): put(mus, I.glock(m2f([84, 81, 84, 79][k % 4]), 0.35, r), T("goteaba") + k * 0.24, -15)
for k, nt in enumerate([77, 76, 74, 72, 70, 69]): put(mus, I.brass(m2f(nt - 12), 0.22, 0.7, r, "horn"), T("pinto") + k * 0.18, -11)
# the ordinary noon: the rag again, lighter, then the creak, the hush and the burst
rag(T("el"), T("el", 2) - 0.05, -6, drums=False, half=True)
put(mus, I.pad([m2f(53), m2f(59)], T("revento") - T("el", 2), 0.4, r, att=0.05), T("el", 2), -12)
hit(T("revento"), -1, 28); sting(T("revento"), [41, 47, 53, 56], -3, fall=-2)
# the wave: driving minor rag, louder; big stabs on the height and the speed
rag(T("salio"), T("y", 5) - 0.05, -1, minor=True, tune=False)
for (st, v) in I.snare_roll(T("salio"), T("metros"), 0.2, 0.9, r): put(mus, I.snare(v, r, 0.2), st, -14)
sting(T("metros"), [53, 57, 60], -6); sting(T("hora"), [41, 48, 53], -5)
hit(T("arranco"), -4, 30); hit(T("tumbo"), -3, 29); sting(T("atrapo"), [40, 46, 52], -7, fall=-1)
# the cold and the glue: slow sticky tuba and the sad trombone
put(mus, I.pad([m2f(45), m2f(52), m2f(57)], T("murieron") - T("y", 5), 0.4, r, att=0.3), T("y", 5), -11)
for k in range(int((T("murieron") - T("asi")) / (BEAT * 2))): put(mus, I.brass(m2f([41, 40, 38, 36][k % 4] - 12), BEAT * 1.6, 0.7, r, "tuba", scoop=-40), T("asi") + k * BEAT * 2, -8)
for k in range(8): put(mus, I.vibes(m2f([72, 70, 69, 67][k % 4]), 0.45, r), T("frio") + k * 0.4, -17)
wahwah(T("pegados") - 0.1, -8)
# the toll: a quiet low pad, a single bell; the brown bay: the pad, gulls in the fx
put(mus, I.pad([m2f(38), m2f(45), m2f(50)], T("la", 5) - T("murieron"), 0.45, r, att=0.5), T("murieron"), -9)
put(mus, I.glock(m2f(74), 0.5, r, 2.6), T("murieron") + 0.1, -14)
# the court: pompous rag with a sneaky bassoon-ish tuba, the gavel hit and «CULPABLE»
rag(T("la", 5), T("pero") - 0.05, -5, half=True, drums=False, inst=I.pluck)
hit(T("juicio"), -2, 31); sting(T("juicio"), [43, 50, 55], -4)
# the twist: a sweet music-box waltz in F, warm pad, and a sparkling button on «caramelo»
put(mus, I.pad([m2f(65), m2f(69), m2f(72)], DUR - T("dicen"), 0.4, r, att=0.4), T("dicen"), -12)
for k in range(int((DUR - 0.6 - T("dicen")) / (BEAT * 0.75))): put(mus, I.musicbox(m2f([77, 81, 84, 81, 79, 76][k % 6]), 0.5, r), T("dicen") + k * BEAT * 0.75, -12)
for k, nt in enumerate([77, 81, 84, 89, 93, 96]): put(mus, I.glock(m2f(nt), 0.6, r), T("caramelo") + k * 0.07, -9)
sting(T("caramelo") + 0.3, [65, 69, 72, 77], -9, "horn")

# ---------------- effects ----------------
STARTS = [50, 118, 154, 188, 248, 322, 402, 475, 527, 568, 653, 715, 782, 837, 885, 958, 1069, 1119, 1189, 1256, 1289, 1334, 1368]
for k, s in enumerate(STARTS): put(fx, G.whoosh(0.45, r, peak=0.28), s / 30 - 0.22, -17 - (k % 3), pan=(k % 3 - 1) * 0.3)
def rush(a, b, db=-10):  # the wave: a deep surging roar (low-passed noise swells) and a glugging top
    n = int((b - a) * SR); tt = np.arange(n) / SR
    x = lp(r.standard_normal(n), 220) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * tt)) * 2.2
    env = np.minimum(1, tt / 0.3) * np.minimum(1, (b - a - tt) / 0.5)
    put(fx, x * env, a, db); put(fx, G.bubbles(b - a, r, 22, f_lo=120, f_hi=600), a, db - 6)
def squelch(t0, db=-12):
    put(fx, G.bubbles(0.35, r, 30, f_lo=150, f_hi=700), t0, db)
def clop(t0, db=-16):
    n = int(0.07 * SR); tt = np.arange(n) / SR
    put(fx, hp(r.standard_normal(n), 900) * np.exp(-tt * 70) * 0.8 + np.sin(2 * np.pi * 380 * tt) * np.exp(-tt * 60) * 0.5, t0, db)
def flash(t0, db=-12):
    n = int(0.08 * SR); tt = np.arange(n) / SR
    put(fx, hp(r.standard_normal(n), 2500) * np.exp(-tt * 70), t0, db)
# the city bed: a breeze, distant gulls by the harbour
put(fx, G.breeze(DUR, r, 0.6), 0, -26); put(fx, G.bird_chirps(T("revento"), r, 0.15), 0, -30, pan=0.4)
# hook: the wave roaring behind the runner, his steps
rush(0, T("y") - 0.1, -8)
for k in range(int(T("y") / 0.21)): put(fx, G.stroll_step(r, 0.2), k * 0.21, -16)
put(fx, G.splash_big(r), T("arraso") - 0.05, -9)
# the splash in the face, the lick
put(fx, G.splash_big(r), T("no") - 0.12, -14); squelch(T("era", 2) + 0.2, -15)
# the tank: metal groans; the pump; the drips; the paint rollers
put(fx, G.creak(1.4, r, 60, 90), T("tanque") - 0.1, -16)
put(fx, G.water_bed(T("goteaba") - T("con"), r, 0.6, 0.5), T("con"), -20)
for k in range(12): put(fx, G.clink(r, 520 + 80 * (k % 3), 0.09, 0.4), T("goteaba") + k * 0.22, -20, pan=(k % 3 - 1) * 0.3)
for k in range(int((T("el") - T("pinto")) / 0.32)): put(fx, G.bubbles(0.18, r, 40, f_lo=600, f_hi=1600), T("pinto") + k * 0.32, -24)
# noon: hooves, the train rattling overhead
for k in range(int((T("el", 2) - T("el")) / 0.27)): clop(T("el") + k * 0.27)
put(fx, G.rattle(T("el", 2) - T("el"), r, 26, heavy=True), T("el"), -20)
# the burst: rivets crack like shots, steel tears, the mass slams out
for k in range(9): put(fx, G.bolt_snap(r), T("tanque", 2) + 0.05 + k * 0.07, -11, pan=(k % 3 - 1) * 0.4)
put(fx, G.timber_tear(r, 0.9), T("revento") - 0.05, -8); put(fx, G.splash_big(r), T("revento") + 0.1, -5)
rush(T("revento") + 0.2, T("y", 5) - 0.1, -9)
for k in range(int((T("arranco") - T("cincuenta")) / 0.19)): put(fx, G.stroll_step(r, 0.2), T("cincuenta") + k * 0.19, -15)
put(fx, G.wood_crack(r), T("arranco"), -7); put(fx, G.wood_crack(r), T("casas") + 0.05, -9)
put(fx, G.hammer_hit(r, 1.2), T("tumbo"), -8); put(fx, G.rattle(1.0, r, 50, heavy=True), T("tumbo") + 0.05, -10); put(fx, G.chain_whip(r), T("vias"), -12)
for k in range(5): squelch(T("atrapo") + k * 0.35, -14)
# the cold: wind; the glue: long squelches, the boot sucking out; the tug
put(fx, G.breeze(T("murieron") - T("y", 5), r, 1.4), T("y", 5), -16)
for k in range(4): squelch(T("asi") + k * 0.55, -12)
put(fx, G.creak(1.4, r, 40, 70, rough=0.3), T("pegamento") - 0.2, -18)
for k in range(int((T("murieron") - T("rescatistas")) / 0.55)): squelch(T("rescatistas") + k * 0.55, -12)
# the toll: silence but the wind; the bay: gulls and slow slosh
put(fx, G.water_bed(T("la", 5) - T("y", 7), r, 0.5, 0.3), T("y", 7), -18); put(fx, G.bird_chirps(T("la", 5) - T("y", 7), r, 0.5), T("y", 7), -22, pan=0.3)
# the court: murmur-free; the gavel
for k in range(3): put(fx, G.hammer_hit(r, 0.8), T("juicio") - 0.25 + k * 0.12, -9 - k * 2)
# decades later: summer crickets, pages flutter, the sniff (a soft breath of air)
put(fx, G.crickets(DUR - T("dicen"), r), T("dicen"), -24)
for k in range(6): put(fx, G.flag_flutter(0.25, r), T("dicen") + 0.1 + k * 0.17, -18)
put(fx, G.whoosh(0.7, r, peak=0.3, f_lo=600, f_hi=3000), T("olia") - 0.2, -14)

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/melaza/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/melaza/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
