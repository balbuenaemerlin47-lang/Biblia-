# Sonido de "Karánsebes" hecho con código: tambor de marcha, colchón de noche, grillos, fuego,
# disparos de mosquete en cada fogonazo, empujones, carreras, golpes en los textos y un motivo
# cómico para el final. Sin voces sintéticas: la única voz es la narración.
# uso: python3 -I tools/audio_karansebes.py out/cues.json public/karansebes/voz.wav public/karansebes/palabras.json out/karansebes_audio.wav
import json, sys, wave
import numpy as np

cues = json.load(open(sys.argv[1]))
SR = 48000
DUR = cues['dur']
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
MUS = np.zeros(N)  # música (se agacha bajo la voz)


def add(sig, start, gain=1.0, pan=0.0, bus=None):
    i = int(start * SR)
    if i >= N:
        return
    if i < 0:
        sig = sig[-i:]; i = 0
    sig = sig[:N - i]
    if bus is not None:
        bus[i:i + len(sig)] += sig * gain
        return
    L[i:i + len(sig)] += sig * gain * (1 - max(0, pan))
    R[i:i + len(sig)] += sig * gain * (1 + min(0, pan))


def lp(x, a):  # filtro de un polo (a cerca de 1 = más grave)
    y = np.empty_like(x); acc = 0.0
    b = 1 - a
    for i in range(len(x)):
        acc = a * acc + b * x[i]; y[i] = acc
    return y


def lpf(x, k):  # media móvil (rápida)
    if k <= 1:
        return x
    c = np.cumsum(np.insert(x, 0, 0)); y = (c[k:] - c[:-k]) / k
    return np.concatenate([y, np.zeros(k - 1)])


def env(n, a, d):
    e = np.exp(-np.arange(n) / SR / d)
    na = int(a * SR)
    if na > 0:
        e[:na] *= np.linspace(0, 1, na)
    return e


def noise(n):
    return rng.standard_normal(n)


def tone(f, dur, shape='sin'):
    tt = np.arange(int(dur * SR)) / SR
    ph = 2 * np.pi * f * tt
    if shape == 'saw':
        return 2 * ((f * tt) % 1) - 1
    if shape == 'tri':
        return 2 * np.abs(2 * ((f * tt) % 1) - 1) - 1
    return np.sin(ph)


def mid(n):
    return 440 * 2 ** ((n - 69) / 12)


def reverb(x, amt=0.3):
    y = x.copy()
    for d, g in [(0.031, 0.5), (0.047, 0.4), (0.071, 0.33), (0.113, 0.25), (0.157, 0.18), (0.229, 0.12)]:
        k = int(d * SR); y[k:] += x[:-k] * g * amt * 2
    return y


def light_at(tt):
    for s in cues['shots']:
        if s['t0'] <= tt < s['t1']:
            return s['light']
    return cues['shots'][-1]['light']


# ---------------- sonidos sueltos ----------------
def snare(g=1.0):
    n = int(0.25 * SR); x = noise(n) * env(n, 0.001, 0.05) * 0.7 + tone(190, 0.25) * env(n, 0.001, 0.04) * 0.5
    return x * g


def drum_low(f=70, d=0.35):
    n = int(d * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (f + 60 * np.exp(-tt * 30)) * tt) * env(n, 0.002, d * 0.4)


def step(hard=1.0):
    n = int(0.12 * SR); x = lpf(noise(n), 6) * env(n, 0.002, 0.025) * 0.9
    x += lpf(noise(n), 30) * env(n, 0.001, 0.04) * 0.6
    return x * hard


def musket(near=True, big=1.0):
    n = int(1.6 * SR); tt = np.arange(n) / SR
    crack = noise(n) * env(n, 0.0005, 0.018)
    body = lpf(noise(n), 12) * env(n, 0.001, 0.12) * 0.9
    thump = np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 25)) * tt) * env(n, 0.001, 0.18) * 0.9
    tail = lpf(noise(n), 60) * env(n, 0.02, 0.55) * 0.35
    x = crack * (1.0 if near else 0.25) + body + thump + tail
    if not near:
        x = lpf(x, 18) * 0.35
    return reverb(x, 0.35) * big


def whoosh(d=0.45, up=True):
    n = int(d * SR); x = noise(n)
    k = np.linspace(40, 4, n) if up else np.linspace(4, 40, n)
    y = np.zeros(n); acc = 0.0
    for i in range(n):
        a = 1 - 1 / k[i]; acc = a * acc + (1 - a) * x[i]; y[i] = acc
    return y * np.sin(np.linspace(0, np.pi, n)) ** 2 * 3.0


def boom(d=1.4):
    n = int(d * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * (38 + 70 * np.exp(-tt * 9)) * tt) * env(n, 0.003, 0.5) + lpf(noise(n), 40) * env(n, 0.002, 0.25) * 0.5)


def clink():
    x = np.zeros(int(0.6 * SR))
    for f, g in [(2350, 1), (3120, 0.6), (4710, 0.35)]:
        x += tone(f, 0.6) * env(len(x), 0.001, 0.18) * g
    return x * 0.25


def coins():
    x = np.zeros(int(0.9 * SR))
    for k in range(7):
        c = clink() * (0.5 + rng.random() * 0.5)
        i = int(rng.random() * 0.45 * SR); x[i:i + len(c)] += c[:len(x) - i]
    return x


def thud(g=1.0):
    n = int(0.3 * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * (80 + 50 * np.exp(-tt * 40)) * tt) * env(n, 0.001, 0.07) + lpf(noise(n), 10) * env(n, 0.001, 0.03) * 0.6) * g


def chirp_cricket():
    n = int(0.05 * SR); return tone(4400, 0.05) * np.sin(np.linspace(0, np.pi, n)) ** 2


def bird():
    d = 0.18 + rng.random() * 0.15; n = int(d * SR); tt = np.arange(n) / SR
    f0 = 2600 + rng.random() * 1500
    f = f0 + 900 * np.sin(2 * np.pi * (8 + rng.random() * 6) * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.25


# ---------------- música ----------------
# 0 – 6.6  marcha: redoble de tambor + bajo y quinta (re menor) que crece
bpm = 112; beat = 60 / bpm
k = 0
while k * beat / 2 < 6.6:
    tt0 = k * beat / 2
    patt = [1, 0, 0.6, 0.5, 1, 0, 0.6, 0.9]
    g = patt[k % 8]
    if g:
        add(snare(0.5 * g), tt0, bus=MUS)
    if k % 4 == 0:
        add(drum_low(60, 0.5) * 0.9, tt0, bus=MUS)
    k += 1
pad = np.zeros(int(6.8 * SR))
for n_, g in [(38, 0.5), (45, 0.35), (50, 0.25), (57, 0.12)]:
    s = tone(mid(n_), 6.8, 'saw'); s = lpf(s, 25)
    pad += s * g
pad *= np.minimum(1, np.arange(len(pad)) / SR / 1.5) * np.minimum(1, (len(pad) / SR - np.arange(len(pad)) / SR) / 0.25)
add(pad * 0.35, 0, bus=MUS)
# metal de bronce en "1788"
add(boom(1.6) * 0.8, 0.3, bus=MUS)


# 6.6 – 31.6 noche: colchón grave que respira; latido desde los empujones
def drone(t0, t1, notes, g=0.3, bright=25):
    d = t1 - t0; n = int(d * SR); x = np.zeros(n); tt = np.arange(n) / SR
    for i, nn in enumerate(notes):
        f = mid(nn)
        x += (np.sin(2 * np.pi * f * tt) + 0.5 * np.sin(2 * np.pi * f * 1.003 * tt + i) + 0.3 * lpf(tone(f * 0.998, d, 'saw'), bright)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * tt + i))
    x *= np.minimum(1, tt / 0.8) * np.minimum(1, (d - tt) / 0.4)
    add(x * g / len(notes), t0, bus=MUS)


drone(6.6, 23.6, [38, 45, 53], 0.55)
drone(23.6, 31.5, [38, 44, 50, 53], 0.6, 18)
for b in np.arange(23.7, 31.3, 0.62):
    add(drum_low(55, 0.4) * 0.55, b, bus=MUS); add(drum_low(55, 0.3) * 0.35, b + 0.2, bus=MUS)
# 33.65 – 48.45 tensión y caos
drone(33.65, 44.5, [37, 44, 49, 52], 0.6, 15)
for b in np.arange(37.75, 44.4, 0.45):
    add(drum_low(65, 0.35) * 0.45, b, bus=MUS)
for k in range(int((48.4 - 44.5) / (beat / 2))):
    tt0 = 44.5 + k * beat / 2
    add(drum_low(70 + 20 * (k % 3), 0.3) * 0.7, tt0, bus=MUS)
    if k % 2:
        add(snare(0.45), tt0, bus=MUS)
drone(44.5, 48.4, [38, 45, 50, 57], 0.55, 12)
# 48.45 – 58 de día: pizzicato cómico (los turcos encuentran el campo vacío) y acorde final
pz = [62, 65, 69, 65, 62, 60, 62, 0, 64, 67, 70, 67, 64, 62, 64, 0]
for k in range(int((57.5 - 49.0) / (beat / 2))):
    nn = pz[k % 16]
    if nn:
        s = tone(mid(nn), 0.3) * env(int(0.3 * SR), 0.002, 0.08) + 0.3 * tone(mid(nn) * 2, 0.3) * env(int(0.3 * SR), 0.002, 0.05)
        add(s * 0.22, 49.0 + k * beat / 2, bus=MUS)
    if k % 4 == 0:
        add(tone(mid(38 + (2 if (k // 8) % 2 else 0)), 0.5) * env(int(0.5 * SR), 0.003, 0.2) * 0.3, 49.0 + k * beat / 2, bus=MUS)
fin = np.zeros(int(2.6 * SR))
for nn, g in [(50, 0.4), (57, 0.3), (62, 0.3), (66, 0.2), (69, 0.18)]:
    fin += lpf(tone(mid(nn), 2.6, 'saw'), 10) * g
fin *= env(len(fin), 0.02, 1.2)
add(fin * 0.5, 55.66, bus=MUS)
add(boom(1.5) * 0.5, 55.66, bus=MUS)

# ---------------- ambiente ----------------
wind = lpf(noise(N), 80)
wind *= 0.25 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t))
amb_l = np.zeros(N)
for i0 in range(0, N, SR // 10):
    lt = light_at(i0 / SR)
    amb_l[i0:i0 + SR // 10] = {'dusk': 0.8, 'night': 0.55, 'day': 0.9}[lt]
amb_l = lpf(amb_l, 4800)
add(wind * amb_l, 0, 0.9)
# grillos de noche
for tt0 in np.arange(6.6, 48.4, 0.31):
    if light_at(tt0) != 'night' or rng.random() < 0.25:
        continue
    for j in range(3):
        add(chirp_cricket() * 0.05, tt0 + j * 0.07, pan=rng.uniform(-0.7, 0.7))
# fuego: chisporroteo cerca de las fogatas
fire_spans = [(6.6, 27.2), (33.65, 44.5)]
for a, b in fire_spans:
    roar = lpf(noise(int((b - a) * SR)), 25) * 0.12
    add(roar, a)
    for tt0 in np.arange(a, b, 0.05):
        if rng.random() < 0.18:
            n = int(0.02 * SR); add(noise(n) * env(n, 0.0005, 0.004) * (0.15 + rng.random() * 0.25), tt0 + rng.random() * 0.05, pan=rng.uniform(-0.4, 0.4))
# pájaros de día
for tt0 in np.arange(48.6, 58, 0.7):
    if rng.random() < 0.55:
        add(bird(), tt0 + rng.random() * 0.5, 0.35, pan=rng.uniform(-0.8, 0.8))

# ---------------- efectos ----------------
# marcha: pasos al unísono y algo desordenados detrás
for tt0 in np.arange(0.12, 6.6, 0.6665):
    add(step(1.0) * 0.55, tt0)
    for j in range(5):
        add(step(0.6) * 0.18, tt0 + rng.uniform(-0.05, 0.08), pan=rng.uniform(-0.6, 0.6))
# los húsares caminan (4a)
for tt0 in np.arange(11.3, 13.4, 0.66):
    add(step(0.8) * 0.3, tt0); add(step(0.6) * 0.2, tt0 + 0.21, pan=0.3); add(step(0.6) * 0.2, tt0 + 0.43, pan=-0.3)
# carrera del que grita (8a/8b)
for tt0 in np.arange(27.25, 31.6, 0.396):
    add(step(1.2) * 0.5, tt0)
# caos: muchos corriendo
for tt0 in np.arange(44.5, 48.4, 0.09):
    if rng.random() < 0.6:
        add(step(0.8) * 0.22, tt0, pan=rng.uniform(-0.8, 0.8))
# turcos caminando
for tt0 in np.arange(48.6, 54.6, 0.66):
    add(step(0.7) * 0.25, tt0); add(step(0.6) * 0.18, tt0 + 0.3, pan=0.3)
# brindis y monedas
add(clink() * 0.9, 16.75); add(clink() * 0.7, 16.95, pan=0.3)
add(coins() * 0.9, 17.62)
add(clink() * 0.8, 18.65); add(clink() * 0.6, 18.75, pan=-0.3)
# empujones (golpes de cuerpo)
for tt0, g in [(23.75, 1.0), (23.92, 0.8), (24.3, 0.6), (24.58, 1.0), (24.77, 0.8), (25.2, 0.6), (25.5, 0.5)]:
    add(thud(g) * 0.8, tt0, pan=rng.uniform(-0.3, 0.3))
# sobresaltos
add(thud(0.7) * 0.5, 27.95); add(thud(0.6) * 0.5, 43.62); add(thud(0.6) * 0.5, 37.25)
# disparos en cada fogonazo
for b in cues['bangs']:
    add(musket(b['near'], b['big']) * (0.9 if b['near'] else 0.45), b['t'], pan=0 if b['near'] else rng.uniform(-0.8, 0.8))
# barridos en algunos cortes y golpes en los textos grandes
for tt0 in [6.6, 13.25, 29.05, 43.55, 44.5]:
    add(whoosh(0.5) * 0.35, tt0 - 0.35)
for bg in cues['bigs']:
    if bg['kind'] == 'shout':
        add(boom(1.6) * 0.9, bg['t'])
    elif bg['kind'] == 'count':
        for j in range(10):
            add(clink() * 0.18, bg['t'] + j * 0.08)
    elif bg['kind'] == 'card':
        add(whoosh(0.6, False) * 0.3, bg['t'] - 0.1)
# paso a negro de "dos días después": silencio breve con campana grave
add(boom(2.0) * 0.4, 48.3)

# ---------------- voz y mezcla ----------------
with wave.open(sys.argv[2]) as w:
    vr = w.getframerate(); vb = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    if w.getnchannels() == 2:
        vb = vb.reshape(-1, 2).mean(axis=1)
assert vr == SR
voice = np.zeros(N); i0 = int(cues['voiceAt'] * SR); vv = vb[:N - i0]; voice[i0:i0 + len(vv)] = vv
voice /= np.max(np.abs(voice)) + 1e-9
# la música se agacha mientras habla la voz
words = json.load(open(sys.argv[3]))
duck = np.ones(N)
for w_, a, b in words:
    a += cues['voiceAt'] - 0.08; b += cues['voiceAt'] + 0.12
    duck[int(a * SR):int(b * SR)] = 0.45
duck = lpf(duck, 2400)
MUS *= duck
L += MUS * 0.55; R += MUS * 0.55
fx = np.stack([L, R], 1)
fx /= np.max(np.abs(fx)) + 1e-9
mix = fx * 0.42 + np.stack([voice, voice], 1) * 0.92
mix *= np.minimum(1, (DUR - t) / 0.6)[:, None]
mix /= max(1.0, np.max(np.abs(mix)) / 0.97)
out = (mix * 32767).astype(np.int16)
with wave.open(sys.argv[4], 'w') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('ok', sys.argv[4], DUR)
