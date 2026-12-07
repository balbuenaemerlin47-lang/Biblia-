# Banda sonora original de «David y Goliat»: música y efectos sintetizados con plantillas/audio de la skill,
# anclados a las palabras de palabras.json. Escribe public/david/musica.wav y public/david/efectos.wav (48 kHz estéreo).
# uso: python3 scripts/sonido_david.py
import json, os, re, sys, unicodedata, wave
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, ".claude/skills/shorts-animados-3d/plantillas/audio"))
from dsp import SR, rng, lp, hp  # noqa: E402
import instruments as I  # noqa: E402
import sfx_gen as G  # noqa: E402

W = json.load(open(os.path.join(ROOT, "src/videos/david/palabras.json")))
DUR = W[-1]["e"] + 0.1 + 1.0
N = int(DUR * SR)
norm = lambda w: unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode()
def T(word, n=1, end=False):
    k, c = re.sub(r"[^a-z0-9]", "", norm(word)), 0
    for x in W:
        if re.sub(r"[^a-z0-9]", "", norm(x["w"])) == k:
            c += 1
            if c == n: return x["e"] if end else x["s"]
    raise SystemExit(f"no encontrada {word}")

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
r = rng(7)

# ---------------- music (D minor; ~96 bpm) ----------------
BEAT = 60 / 96
def chord(root, minor=True): return [m2f(root), m2f(root + (3 if minor else 4)), m2f(root + 7)]
tValle, tMedio, tDur, tNadie, tEnt, tSaul2, tBaja, tBurla, tCorre = T("Valle"), T("medio"), T("Durante"), T("Nadie"), T("Entonces"), T("Saúl", 2), T("Baja"), T("burla"), T("corre")
tHonda2, tFrente, tCae, tPor, tCasi, tFij, tTiro, tPied3, tGol4, tLos, tRey = T("honda", 2), T("frente"), T("cae"), T("Por"), T("casi", 2), T("Fíjate"), T("tiro"), T("piedra", 3), T("Goliat", 4), T("Los", 2), T("rey", 2)

# 1 hook + valley + giant: plucked ostinato over a dark pad, tuba on the downbeats
t = 0.0
prog = [(50, True), (46, False), (48, False), (45, False)]  # Dm Bb C A
while t < tNadie - 0.2:
    bar = int(t / (4 * BEAT)); root, mi = prog[bar % 4]
    for k, iv in enumerate([0, 7, 12, 7, 3 if mi else 4, 7, 12, 7]):
        put(mus, I.pluck(m2f(root + 12 + iv), 0.5 if k % 2 else 0.65, r, 0.5), t + k * BEAT / 2, -6, pan=0.3 * (k % 2 * 2 - 1))
    put(mus, I.pad(chord(root + 12, mi), 4 * BEAT, 0.4, r), t, -8)
    put(mus, I.brass(m2f(root - 12), BEAT * 1.6, 0.6, r, "tuba"), t, -6)
    t += 4 * BEAT
for tt_, db in [(T("Goliat"), -2), (T("sesenta"), -4), (T("cuarenta"), -5), (T("esclavos.»") if False else T("esclavos"), -3)]:
    put(mus, I.timpani(m2f(38), 0.9, r), tt_ - 0.02, db)
put(mus, I.brass(m2f(50), 1.8, 0.85, r, "horn"), T("Goliat") - 0.05, -6)
put(mus, I.brass(m2f(57), 1.8, 0.85, r, "horn"), T("Goliat") - 0.05, -7)
# 2 nobody moves: held tension
put(mus, I.pad([m2f(50), m2f(53), m2f(56)], tEnt - tNadie, 0.45, r, att=0.4), tNadie, -7)
put(mus, I.brass(m2f(38), tEnt - tNadie - 0.4, 0.4, r, "soft"), tNadie, -10)
# 3 David: light, hopeful (D major), music box and pizzicato
t = tEnt
mel = [74, 76, 78, 81, 78, 76, 74, 69]
while t < tBaja - 0.1:
    k = int(round((t - tEnt) / (BEAT / 2)))
    put(mus, I.musicbox(m2f(mel[k % 8]), 0.55, r), t, -7, pan=-0.2)
    if k % 2 == 0: put(mus, I.pluck(m2f([50, 57, 54, 57][(k // 2) % 4]), 0.6, r, 0.6), t, -6)
    t += BEAT / 2
put(mus, I.pad(chord(62, False), tBaja - tEnt, 0.35, r), tEnt, -11)
# 4 brook + mockery: low pulse, snare roll building to the run
t = tBaja
while t < tCorre:
    put(mus, I.timpani(m2f(38), 0.45 + 0.4 * (t - tBaja) / (tCorre - tBaja), r, 1.2), t, -6)
    t += BEAT * 2
put(mus, I.pad([m2f(50), m2f(53), m2f(57)], tCorre - tBaja, 0.4, r), tBaja, -9)
for (st, v) in I.snare_roll(tBurla, tCorre, 0.1, 0.8, r):
    put(mus, I.snare(v, r, 0.25), st, -9)
# 5 the run and the throw: driving drums, then everything stops on the hit
t = tCorre
while t < tFrente - 0.05:
    put(mus, I.timpani(m2f(38 + (5 if int((t - tCorre) / (BEAT / 2)) % 4 == 3 else 0)), 0.8, r, 0.7), t, -5)
    put(mus, I.snare(0.55, r, 0.2), t + BEAT / 4, -11)
    t += BEAT / 2
put(mus, I.brass(m2f(50), tFrente - tCorre, 0.75, r, "horn"), tCorre, -9)
put(mus, I.brass(m2f(57), tFrente - tCorre, 0.75, r, "horn"), tCorre, -10)
put(mus, I.cymbal(1.0, r, 3.0), tFrente, -4)
put(mus, I.timpani(m2f(26), 1.0, r, 3.0), tFrente, 0)
# 6 «Por suerte ... casi»: silence, then one dry ting on «casi»
put(mus, I.triangle(0.6, r), tCasi + 0.1, -8)
# 7 the explanation at night: soft vibes arpeggio
t = tFij
while t < tGol4 - 0.1:
    k = int(round((t - tFij) / (BEAT / 2)))
    put(mus, I.vibes(m2f([62, 65, 69, 72, 69, 65][k % 6]), 0.5, r), t, -8, pan=0.25 * ((k % 2) * 2 - 1))
    t += BEAT / 2
put(mus, I.pad([m2f(50), m2f(53), m2f(57), m2f(60)], tGol4 - tFij, 0.3, r), tFij, -12)
# 8 back to the gap between them: tense pad
put(mus, I.pad([m2f(50), m2f(55), m2f(57)], tLos - tGol4, 0.35, r), tGol4, -10)
# 9 victory: D major brass fanfare, timpani, cymbal, final chord on «rey»
fan = [(0, 62, 1), (0.5, 66, 1), (1.0, 69, 1), (1.5, 74, 2)]
for (bt, nt, ln) in fan:
    put(mus, I.brass(m2f(nt), BEAT * ln, 0.8, r, "horn"), tLos + bt * BEAT, -6)
t = tLos
while t < tRey:
    put(mus, I.timpani(m2f(38 if int((t - tLos) / BEAT) % 2 == 0 else 45), 0.8, r, 1.0), t, -6)
    t += BEAT
put(mus, I.pad(chord(62, False) + [m2f(74)], tRey - tLos + 1.0, 0.5, r, att=0.3), tLos, -7)
for nt in [50, 57, 62, 66, 69]:
    put(mus, I.brass(m2f(nt), 1.0, 0.9, r, "stab" if nt > 60 else "tuba"), tRey - 0.03, -4)
put(mus, I.cymbal(0.9, r, 2.5), tRey - 0.03, -6)
put(mus, I.timpani(m2f(38), 1.0, r, 2.0), tRey - 0.03, -2)

# ---------------- effects ----------------
put(fx, G.breeze(tFij, r, 0.8), 0, -10)
put(fx, G.bird_chirps(tFij, r, 0.3), 0, -16, pan=0.4)
put(fx, G.crickets(tGol4 - tFij, r), tFij, -14)
put(fx, G.breeze(DUR - tGol4, r, 0.8), tGol4, -10)
# camera whooshes at each change of shot (sentence starts), the armies murmuring
for w0 in [tValle, tMedio - 0.27, tDur, tNadie, tEnt, tSaul2, tBaja, T("Goliat", 2), tCorre, tPor, tFij, tGol4, tLos, T("muchacho", 2) - 0.2]:
    put(fx, G.whoosh(0.7, r, peak=0.35), w0 - 0.35, -14)
for (a, b, base) in [(tValle, tMedio, 120), (tNadie, tBaja, 110)]:
    for k in range(10):
        put(fx, G.babble(b - a, r, base * r.uniform(0.85, 1.25), r.uniform(0.95, 1.15), r.uniform(3.6, 4.8), r.uniform(0.5, 0.8)), a, -27, pan=r.uniform(-0.8, 0.8))
# David's footsteps arriving, the armour clanking
tY = T("Yo")
for k in range(int((tY - tEnt) / 0.42)):
    put(fx, G.stroll_step(r), tEnt + 0.15 + k * 0.42, -14, pan=0.2)
for k in range(6):
    put(fx, G.clink(r), T("pasos") - 0.4 + k * 0.17, -12)
put(fx, G.rattle(0.6, r, heavy=True), T("quita") - 0.05, -10)
# the brook
put(fx, G.water_bed(T("Goliat", 2) - tBaja + 0.3, r, close=0.8), tBaja - 0.15, -12)
# the sling: whirls, release, the stone's slow-motion whoosh, the hit, the fall
for k in range(int((tHonda2 - tCorre) / 0.3) + 1):
    put(fx, G.whoosh(0.28, r, peak=0.12, f_lo=600, f_hi=2600, tail=0.08), tCorre + k * 0.3, -11)
for k in range(int((tHonda2 - tCorre) / 0.36)):
    put(fx, G.stroll_step(r, 0.2), tCorre + k * 0.36, -10)
put(fx, G.whoosh(max(0.6, tFrente - tHonda2), r, peak=max(0.6, tFrente - tHonda2) * 0.8, f_lo=150, f_hi=900, width=1.0, tail=0.15), tHonda2, -6)
put(fx, G.hammer_hit(r, 1.4), tFrente - 0.01, -2)
put(fx, G.wood_crack(r), tFrente, -10)
put(fx, G.push_thump(r), tCae + 0.35, 0)
put(fx, lp(G.rattle(0.7, r, heavy=True), 3000), tCae + 0.38, -6)
put(fx, G.oof(r, "oof", base=80, scale=0.9), tCae - 0.1, -10)
# the kick, the ball flying, the stone
put(fx, G.push_thump(r), tTiro - 0.13, -4)
put(fx, G.whoosh(1.0, r, peak=0.2, f_lo=500, f_hi=2400), tTiro - 0.1, -10)
put(fx, G.whoosh(0.8, r, peak=0.15, f_lo=200, f_hi=1100), tPied3 - 0.07, -8)
# the rout and the cheering
for k in range(26):
    put(fx, G.hurrah(r, r.uniform(110, 230), r.uniform(1.0, 1.18)), tLos + 0.6 + r.uniform(0, 2.0), -18, pan=r.uniform(-0.8, 0.8))
put(fx, G.applause(tRey - tLos + 1.0, r, 40), tLos + 0.6, -20)
for k in range(int((T("muchacho", 2) - tLos) / 0.2)):
    put(fx, G.stroll_step(r, 0.8), tLos + k * 0.2, -16, pan=r.uniform(-0.5, 0.5))

def write(path, x):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((x.T * 32767).astype(np.int16).tobytes())
pk = max(np.abs(mus).max(), np.abs(fx).max())
write(os.path.join(ROOT, "public/david/musica.wav"), mus / pk * 0.9)
write(os.path.join(ROOT, "public/david/efectos.wav"), fx / pk * 0.9)
print("ok", round(DUR, 2), "s")
