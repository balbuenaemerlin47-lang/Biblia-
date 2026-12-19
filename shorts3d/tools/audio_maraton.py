# Sonido de "La maratón de 1904" hecho con código: música de ragtime, aplausos (sin voces), cigarras de
# verano, pasos de carrera, pistola de salida, auto viejo con bocina, vapor, flash de magnesio, tijeras,
# mordisco, ladridos, tragos y golpes en los textos. Sin voces sintéticas: la única voz es la narración.
# uso: python3 -I tools/audio_maraton.py out/cues_m.json public/maraton/voz.wav public/maraton/palabras.json out/maraton_audio.wav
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



# ---------------- sonidos nuevos ----------------
def piano(n_, d=0.35, g=1.0):
    f = mid(n_); n = int(d * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * tt) + 0.45 * np.sin(4 * np.pi * f * tt) + 0.2 * np.sin(6 * np.pi * f * tt + 0.3) + 0.08 * np.sin(8 * np.pi * f * tt)
    return x * env(n, 0.002, d * 0.35) * g


def brass(n_, d=0.5, g=1.0, bend=0.0):
    f0 = mid(n_); n = int(d * SR); tt = np.arange(n) / SR
    f = f0 * 2 ** (bend * tt / d / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * k) / k ** 0.9 for k in range(1, 7))
    e = np.minimum(1, tt / 0.04) * np.minimum(1, (d - tt) / 0.08)
    return lpf(x * e, 3) * g * 0.35


def clap():
    n = int(0.05 * SR); return lpf(noise(n), 2) * env(n, 0.0005, 0.008)


def applause(dur, dens=60, g=1.0):
    n = int(dur * SR); x = np.zeros(n)
    for k in range(int(dur * dens)):
        c = clap() * (0.4 + rng.random() * 0.6); i = int(rng.random() * (n - len(c))); x[i:i + len(c)] += c
    x *= np.minimum(1, np.arange(n) / SR / 0.3) * np.minimum(1, (dur - np.arange(n) / SR) / 0.5)
    return reverb(x, 0.3) * g


def engine(dur, rpm=11.0, g=1.0):
    n = int(dur * SR); tt = np.arange(n) / SR
    pulse = (np.sin(2 * np.pi * rpm * tt) > 0.55).astype(float)
    x = lpf(pulse * (lpf(noise(n), 6) * 0.6 + 0.6), 25) + 0.25 * np.sin(2 * np.pi * rpm * 4 * tt) * 0.3
    return x * g


def honk(d=0.45):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 340 + 60 * np.minimum(1, tt / 0.08)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.5 + np.sin(ph * 1.5) * 0.3
    return lpf(x, 4) * np.minimum(1, tt / 0.02) * np.minimum(1, (d - tt) / 0.06) * 0.6


def hiss(d=1.2):
    n = int(d * SR); x = noise(n) - lpf(noise(n), 4)
    return x * env(n, 0.01, d * 0.45) * 0.6


def snip():
    x = np.zeros(int(0.15 * SR))
    for f, g in [(3800, 1), (5200, 0.6), (7100, 0.4)]:
        x += tone(f, 0.15) * env(len(x), 0.0005, 0.02) * g
    x[:int(0.004 * SR)] += noise(int(0.004 * SR)) * 0.8
    return x * 0.4


def crunch():
    n = int(0.25 * SR); x = np.zeros(n)
    for k in range(14):
        m = int(0.008 * SR); i = int(rng.random() * (n - m)); x[i:i + m] += noise(m) * env(m, 0.0003, 0.002)
    return lpf(x, 3) * 1.4


def bark(f0=480):
    d = 0.16; n = int(d * SR); tt = np.arange(n) / SR
    f = f0 * (1.25 - 0.5 * tt / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.4 * np.sin(3 * ph)) * (0.6 + 0.4 * lpf(noise(n), 3))
    return lpf(x, 3) * env(n, 0.006, 0.05) * 0.7


def gulp():
    n = int(0.18 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (180 + 300 * tt / 0.18) * tt) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.5


def boing(d=0.6, down=True):
    n = int(d * SR); tt = np.arange(n) / SR
    f = (520 * np.exp(-tt * 2.5) if down else 180 + 500 * tt / d) * (1 + 0.04 * np.sin(2 * np.pi * 18 * tt))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(n, 0.003, d * 0.6) * 0.4


def shutter():
    x = np.zeros(int(0.2 * SR)); a = thud(0.5)[:len(x)]; x[:len(a)] += a * 0.5
    c = clink(); x[:int(0.05 * SR)] += noise(int(0.05 * SR)) * env(int(0.05 * SR), 0.0005, 0.01) * 0.6
    return x


def cicadas(dur):
    n = int(dur * SR); tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * 5200 * tt) * (0.5 + 0.5 * np.sin(2 * np.pi * 48 * tt)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.21 * tt))
    return x * 0.05


# ---------------- música: ragtime de 1904 ----------------
bpm = 132; beat = 60 / bpm
def rag(t0, t1, key=0, g=1.0, mel=True):
    # bajo de paseo (oom-pah) y melodía sincopada
    bass = [36, 43, 41, 43, 36, 43, 38, 43]
    chords = [[52, 55, 60], [52, 55, 60], [53, 57, 60], [53, 57, 62], [52, 55, 60], [50, 55, 59], [52, 55, 60], [50, 53, 59]]
    melody = [72, 0, 74, 76, 0, 79, 76, 0, 74, 72, 0, 69, 72, 0, 0, 67, 72, 0, 74, 76, 0, 81, 79, 76, 77, 76, 74, 72, 74, 0, 72, 0]
    k = 0
    while t0 + k * beat / 2 < t1 - 0.05:
        tt0 = t0 + k * beat / 2; bar = (k // 8) % 8
        if k % 2 == 0:
            if (k // 2) % 2 == 0:
                add(piano(bass[(k // 2 // 2) % 8] + key, 0.35, 0.9 * g), tt0, bus=MUS)
            else:
                for c in chords[bar]:
                    add(piano(c + key, 0.22, 0.32 * g), tt0, bus=MUS)
        if mel:
            m = melody[k % 32]
            if m:
                add(piano(m + key, 0.3, 0.42 * g), tt0, bus=MUS)
        k += 1


# 0 - 3: redoble de tensión antes del disparo
for k in range(int(2.9 / 0.06)):
    add(snare(0.15 + 0.35 * k * 0.06 / 2.9), k * 0.06, bus=MUS)
add(boom(1.4) * 0.6, 1.0, bus=MUS)
rag(3.0, 25.3, 0, 1.0)
# 25.3 - 30.4: fanfarria del "ganador"
for i, (n_, d) in enumerate([(60, 0.18), (64, 0.18), (67, 0.18), (72, 0.7), (67, 0.25), (72, 1.1)]):
    add(brass(n_, d, 0.9), 25.95 + sum(x[1] for x in [(60, 0.18), (64, 0.18), (67, 0.18), (72, 0.7), (67, 0.25), (72, 1.1)][:i]), bus=MUS)
rag(26.6, 30.4, 0, 0.7)
# 30.55: trombón triste (wah wah wah waaah)
for i, n_ in enumerate([55, 54, 53]):
    add(brass(n_, 0.32, 1.0), 30.55 + i * 0.36, bus=MUS)
add(brass(52, 0.9, 1.0, -1.0), 31.63, bus=MUS)
rag(31.8, 39.8, 5, 0.8)
# 39.8 - 41.3: caja de música para la siesta
for i, n_ in enumerate([84, 79, 76, 79, 84, 0, 81, 79]):
    if n_:
        add(tone(mid(n_), 0.6) * env(int(0.6 * SR), 0.002, 0.25) * 0.18, 39.85 + i * 0.18, bus=MUS)
rag(41.3, 43.4, 5, 1.0)
add(brass(65, 0.25, 0.8), 42.4, bus=MUS); add(brass(69, 0.25, 0.8), 42.62, bus=MUS); add(brass(72, 0.6, 0.9), 42.84, bus=MUS)
# 43.4 - 46.6: persecución (más rápido)
k = 0
while 43.4 + k * 0.14 < 46.5:
    add(piano([48, 55, 52, 55][k % 4], 0.14, 0.6), 43.4 + k * 0.14, bus=MUS)
    if k % 2 == 0:
        add(snare(0.3), 43.4 + k * 0.14, bus=MUS)
    k += 1
# 46.6 - 54.9: vals mareado y desafinado (Hicks)
for k in range(int((54.8 - 46.6) / 0.42)):
    tt0 = 46.6 + k * 0.42
    n_ = [36, 0, 0, 43, 0, 0][k % 6]
    if n_:
        add(piano(n_, 0.4, 0.7), tt0, bus=MUS)
    else:
        for c in [55, 59, 62]:
            s = piano(c, 0.3, 0.22); s = np.interp(np.arange(len(s)) * (1 + 0.03 * np.sin(k)), np.arange(len(s)), s); add(s, tt0, bus=MUS)
# 54.9 - 59: acorde final
fin = np.zeros(int(3.6 * SR))
for n_, g in [(48, 0.4), (55, 0.3), (60, 0.3), (64, 0.25), (67, 0.2)]:
    b = brass(n_, 3.5, g); fin[:len(b)] += b
add(fin * 1.2, 55.0, bus=MUS)
add(boom(1.6) * 0.6, 55.0, bus=MUS)

# ---------------- ambiente ----------------
add(cicadas(DUR), 0, 1.0)
add(lpf(noise(N), 90) * 0.12, 0)
crowd_spans = [(0, 6.2, 0.6), (25.3, 30.4, 1.0), (31.8, 36.9, 0.35), (41.3, 43.4, 0.9), (52.8, 59, 1.0)]
for a, b, g in crowd_spans:
    add(applause(b - a, 70 if g > 0.5 else 30, g * 0.6), a, pan=0)

# ---------------- efectos ----------------
add(musket(True, 1.0) * 0.9, 2.95)
def run_steps(a, b, period=0.396, g=0.4, n=1):
    for tt0 in np.arange(a, b, period / n):
        add(step(1.0) * g, tt0 + rng.uniform(-0.02, 0.02), pan=rng.uniform(-0.5, 0.5))
run_steps(3.1, 9.1, 0.396, 0.32, 5)
run_steps(9.1, 11.0, 0.396, 0.45, 3)
run_steps(11.0, 12.0, 0.396, 0.35, 2)
run_steps(13.0, 15.0, 0.396, 0.45, 1)
for tt0 in [15.1, 15.5, 15.85]: add(step(0.7) * 0.4, tt0)
run_steps(17.8, 21.2, 0.396, 0.25, 2)
run_steps(23.3, 26.3, 0.37, 0.45, 1)
run_steps(41.3, 43.2, 0.37, 0.45, 1)
run_steps(43.4, 46.6, 0.33, 0.45, 1)
for tt0 in np.arange(46.6, 54.9, 0.6):
    add(step(0.6) * 0.35, tt0); add(step(0.5) * 0.2, tt0 + 0.3, pan=0.3)
# el auto: motor, bocina, freno, vapor
for a, b, g in [(8.6, 11.8, 0.5), (16.0, 17.1, 0.6), (17.1, 17.8, 0.3), (17.8, 21.2, 0.7), (21.2, 22.0, 0.6)]:
    add(engine(b - a, 11 if g > 0.4 else 7, g), a)
add(honk() * 0.7, 9.9); add(honk() * 0.8, 16.55); add(honk() * 0.6, 16.95)
add(honk() * 0.8, 19.0); add(honk() * 0.7, 19.55)
add(thud(0.9) * 0.8, 21.95); add(clink() * 0.6, 22.0)
add(hiss(1.6) * 0.8, 21.97)
add(whoosh(0.4) * 0.3, 22.75); add(thud(0.6) * 0.6, 23.12)
# cinta de meta
for tt0 in [26.0, 42.95, 54.4]:
    add(whoosh(0.3) * 0.25, tt0 - 0.15)
# foto
add(shutter() * 0.8, 28.28); add(musket(True, 0.6) * 0.35, 28.3)
# tijeras y ¡zas!
for tt0 in [34.8, 35.05, 35.3]:
    add(snip() * 0.9, tt0)
add(boing(0.4, False) * 0.6, 35.45)
# conversación (sin voces): risitas no, solo un golpe de ritmo
add(crunch() * 0.9, 38.72); add(crunch() * 0.7, 38.9)
add(boing(0.7, True) * 0.6, 39.1)
add(thud(0.8) * 0.6, 40.35)  # cae a dormir
# perros
for k in range(14):
    add(bark(420 + 120 * (k % 3)) * (0.6 + 0.4 * rng.random()), 43.6 + k * 0.21 + rng.uniform(0, 0.08), pan=rng.uniform(-0.6, 0.2))
# tragos de Hicks
for tt0 in [50.3, 50.6, 50.9]:
    add(gulp() * 0.7, tt0)
add(boing(0.9, True) * 0.5, 51.35)
# barridos en algunos cortes y golpes en los textos grandes
for tt0 in [6.2, 13.0, 17.8, 25.3, 31.8, 43.4, 46.6]:
    add(whoosh(0.5) * 0.3, tt0 - 0.35)
for bg in cues['bigs']:
    if bg['kind'] == 'shout' and bg['text'] != 'Zzz…':
        add(boom(1.6) * 0.8, bg['t'])
    elif bg['kind'] == 'count':
        for j in range(10):
            add(clink() * 0.15, bg['t'] + j * 0.08)
    elif bg['kind'] == 'card':
        add(whoosh(0.6, False) * 0.25, bg['t'] - 0.1)
    elif bg['kind'] == 'year':
        add(thud(1.0) * 0.6, bg['t'])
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
