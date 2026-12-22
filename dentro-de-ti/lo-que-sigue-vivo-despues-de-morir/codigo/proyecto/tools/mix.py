#!/usr/bin/env python3
"""Voice + music by act + sound effects from cues.json -> public/audio/mix.wav
usage: mix.py out.wav [end_seconds]"""
import json, sys, re, subprocess, unicodedata, numpy as np
from scipy.signal import lfilter, butter, sosfilt

ROOT = '/home/user/muerte/src/'
D = json.load(open(ROOT + 'data.json'))
CUES = json.load(open(ROOT + 'cues.json'))
LINES, WORDS = D['lines'], D['words']
V = '/mnt/project-files/dentro-de-ti-guiones/video-despues-de-morir/voces/muerte_%d.wav'
out_p = sys.argv[1]
END = float(sys.argv[2]) if len(sys.argv) > 2 else D['total']
sr = 48000
n = int(END * sr) + sr
t = np.arange(n) / sr
rng = np.random.default_rng(11)

def nz(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in s if unicodedata.category(c) != 'Mn'))
def sstart(i): return 0.0 if i == 0 else LINES[i]['t0'] - 0.12
def wtime(si, needle):
    if needle == 'start': return sstart(si)
    if needle == 'end': return LINES[si]['tEndVoice']
    nd, _, occ = needle.partition('#'); k = int(occ) if occ else 1; c = 0
    L = LINES[si]
    for i in range(L['w0'], L['w1'] + 1):
        if nz(WORDS[i]['w']).startswith(nz(nd)):
            c += 1
            if c == k: return WORDS[i]['t0']
    raise SystemExit(f'word {needle} not in scene {si+1}')
for q in CUES:
    q['t'] = (wtime(q['s'] - 1, q['w']) if q.get('w') else sstart(q['s'] - 1)) + q.get('dt', 0)

# ---------------- voice
voice = np.zeros(n)
for i, b in enumerate(D['blocks']):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', V % (i + 1), '-t', str(b['cut']), '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float64) / 32768
    i0 = int(b['off'] * sr); i1 = min(n, i0 + len(x))
    if i1 > i0: voice[i0:i1] += x[:i1 - i0]
voice /= np.max(np.abs(voice)) + 1e-9
voice *= 0.9

def lp(x, fc, order=2): return sosfilt(butter(order, fc, 'low', fs=sr, output='sos'), x)
def hp(x, fc, order=2): return sosfilt(butter(order, fc, 'high', fs=sr, output='sos'), x)
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=sr, output='sos'), x)
def midi(m): return 440 * 2 ** ((m - 69) / 12)

# ---------------- music
mus = np.zeros((2, n))
acts = []
prev = None
for i, L in enumerate(LINES):
    if L['act'] != prev: acts.append((sstart(i) - 0.5, L['act'])); prev = L['act']
acts[0] = (LINES[2]['t0'] - 0.62, acts[0][1])  # music enters with scene 3 (J-cut)
acts.append((END + 3, None))
MOOD = {'GANCHO': 'dark', 'LA MUERTE': 'dark2', 'MINUTO 0': 'tension', 'HORA 0': 'race', 'LOS ÓRGANOS': 'race2', 'DÍA 1': 'mystery', 'MITO': 'light', 'EL FINAL': 'wonder', 'CIERRE': 'piano'}
def mood_of(a): return next(v for k, v in MOOD.items() if a.startswith(k))
CH = {
    'dark': [[33, 40, 45, 48], [33, 40, 45, 48], [29, 36, 41, 45], [31, 38, 43, 46]],
    'dark2': [[38, 45, 50, 53], [34, 41, 46, 50], [36, 43, 48, 51], [33, 40, 45, 49]],
    'tension': [[40, 47, 52, 55], [40, 47, 52, 56], [41, 48, 53, 56], [38, 45, 50, 53]],
    'race': [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]],
    'race2': [[45, 52, 57, 60, 64], [41, 48, 53, 57, 64], [48, 55, 60, 64], [43, 50, 55, 59, 62]],
    'mystery': [[38, 45, 50, 53], [38, 45, 50, 55], [36, 43, 48, 51], [34, 41, 46, 50]],
    'light': [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
    'wonder': [[41, 48, 55, 57, 64], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [48, 55, 59, 64, 67]],
    'piano': [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]],
}
def pad(f0, dur, amp, bright=1.0):
    m = int(dur * sr); tt = np.arange(m) / sr; x = np.zeros(m)
    for det in (-0.1, 0.0, 0.11):
        ff = f0 * 2 ** (det / 12)
        for h, w in ((1, 1), (2, 0.3 * bright), (3, 0.12 * bright), (4, 0.05 * bright)):
            x += w * np.sin(2 * np.pi * ff * h * tt + rng.uniform(0, 6.28))
    a = np.clip(tt / 2.0, 0, 1); r = np.clip((dur - tt) / 2.0, 0, 1)
    return x * a * r * amp
def put2(buf, x, at, pan=0.5, g=1.0):
    i0 = int(at * sr); i1 = min(n, i0 + len(x))
    if i0 < 0: x = x[-i0:]; i0 = 0
    if i1 <= i0: return
    buf[0, i0:i1] += x[:i1 - i0] * (1 - pan) * 2 * g; buf[1, i0:i1] += x[:i1 - i0] * pan * 2 * g
def thump(amp, f0=42):
    m = int(0.4 * sr); tt = np.arange(m) / sr
    f = f0 + 38 * np.exp(-tt / 0.035); ph = 2 * np.pi * np.cumsum(f) / sr
    return (np.sin(ph) * np.exp(-tt / 0.09) + 0.25 * np.sin(2 * ph) * np.exp(-tt / 0.04)) * amp
def pluck(f, amp, decay=0.5):
    m = int(2.0 * sr); tt = np.arange(m) / sr
    return (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) + 0.12 * np.sin(6 * np.pi * f * tt)) * np.exp(-tt / decay) * np.clip(tt / 0.004, 0, 1) * amp
def piano(f, amp):
    m = int(3.5 * sr); tt = np.arange(m) / sr
    x = sum(w * np.sin(2 * np.pi * f * h * (1 + 0.0004 * h * h) * tt) * np.exp(-tt / (1.6 / h ** 0.7)) for h, w in ((1, 1), (2, 0.45), (3, 0.2), (4, 0.1), (5, 0.05)))
    return x * np.clip(tt / 0.003, 0, 1) * amp
def tom(amp, f0=90):
    m = int(0.5 * sr); tt = np.arange(m) / sr
    f = f0 * (1 + 0.6 * np.exp(-tt / 0.03)); ph = 2 * np.pi * np.cumsum(f) / sr
    return (np.sin(ph) * np.exp(-tt / 0.16) + lp(rng.standard_normal(m), 1500) * np.exp(-tt / 0.02) * 0.3) * amp
def tick(amp, f=2400):
    m = int(0.08 * sr); tt = np.arange(m) / sr
    return np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.008) * amp

CL = 8.0
for ai in range(len(acts) - 1):
    s0, a = acts[ai]; s1 = acts[ai + 1][0]
    md = mood_of(a)
    k = 0; ts = s0
    bpm = {'dark': 54, 'dark2': 58, 'tension': 60, 'race': 92, 'race2': 96, 'mystery': 70, 'light': 84, 'wonder': 72, 'piano': 66}[md]
    beat = 60 / bpm
    while ts < s1 - 0.5:
        dur = min(CL + 2.0, s1 - ts + 2.0)
        ch = CH[md][k % 4]
        bright = {'dark': 0.5, 'dark2': 0.6, 'tension': 0.8, 'piano': 0.6}.get(md, 1.0)
        for j, m_ in enumerate(ch):
            put2(mus, pad(midi(m_), dur, 0.05 if m_ < 50 else 0.032, bright), ts, 0.3 + 0.4 * (j % 3) / 2)
        if md in ('dark', 'dark2'):
            for q in np.arange(0, CL, beat):
                if ts + q < s1: put2(mus, thump(0.16) , ts + q); put2(mus, thump(0.09), ts + q + 0.27)
        if md == 'tension':
            for q in np.arange(0, CL, beat):
                if ts + q < s1: put2(mus, tick(0.05, 2600), ts + q, 0.35); put2(mus, tick(0.035, 1900), ts + q + beat / 2, 0.65)
            for q in np.arange(0, CL, beat * 2):
                if ts + q < s1: put2(mus, thump(0.1, 50), ts + q)
        if md in ('race', 'race2'):
            for qi, q in enumerate(np.arange(0, CL, beat / 2)):
                if ts + q >= s1: break
                if qi % 4 == 0: put2(mus, tom(0.16, 70), ts + q)
                elif qi % 4 == 2: put2(mus, tom(0.1, 110), ts + q, 0.6)
                if qi % 2 == 1: put2(mus, tick(0.025, 3200), ts + q, 0.4)
        if md in ('mystery', 'light', 'wonder', 'race2'):
            step = {'mystery': beat / 2, 'light': beat / 2, 'wonder': beat / 2, 'race2': beat}[md]
            notes = [m_ + 12 for m_ in ch[1:]] + [ch[-1] + 19]
            for qi, q in enumerate(np.arange(0, CL, step)):
                if ts + q >= s1 - 0.3: break
                if md == 'light' and rng.random() < 0.3: continue
                f = midi(notes[qi % len(notes)] + (12 if md == 'mystery' and qi % 8 > 5 else 0))
                put2(mus, pluck(f, 0.022 if md != 'light' else 0.03, 0.35 if md == 'light' else 0.6), ts + q, rng.uniform(0.25, 0.75))
        if md == 'piano':
            seq = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[3] + 24, ch[2] + 12]
            for qi, q in enumerate(np.arange(0, CL, beat)):
                if ts + q >= s1 - 0.3: break
                put2(mus, piano(midi(seq[qi % 8]), 0.05), ts + q, 0.4 + 0.2 * (qi % 2))
            put2(mus, piano(midi(ch[0]), 0.05), ts, 0.5)
        ts += CL; k += 1
air = hp(lp(rng.standard_normal(n), 2200), 180) * 0.01
mus += air
# ducking under the voice + pauses from 'duck' cues
env = np.sqrt(np.convolve(voice ** 2, np.ones(int(0.2 * sr)) / int(0.2 * sr), 'same'))
env /= np.percentile(env, 97) + 1e-9
duck = 1 - 0.5 * np.clip(env, 0, 1)
for q in CUES:
    if q['k'] == 'duck':
        a0, d = q['t'], q.get('d', 0.8)
        m = (t >= a0 - 0.1) & (t < a0 + d + 0.3)
        duck[m] *= 1 - np.clip(np.minimum((t[m] - a0 + 0.1) / 0.1, (a0 + d + 0.3 - t[m]) / 0.3), 0, 1) * 0.9
duck = np.convolve(duck, np.ones(int(0.25 * sr)) / int(0.25 * sr), 'same')
mstart = acts[0][0]
mfade = np.clip((t - mstart) / 1.5, 0, 1) * np.clip((END + 0.5 - t) / 3.0, 0, 1)
mus *= duck * mfade

# ---------------- sound effects
fx = np.zeros((2, n))
def whoosh(dur, f0, f1, amp):
    m = int(dur * sr); tt = np.arange(m) / sr; x = rng.standard_normal(m)
    y = np.zeros(m); seg = int(0.02 * sr)
    for i0 in range(0, m, seg):
        fc = f0 * (f1 / f0) ** (i0 / m)
        y[i0:i0 + seg] = bp(x[max(0, i0 - 400):i0 + seg], max(60, fc * 0.5), min(18000, fc * 1.6))[-len(y[i0:i0 + seg]):]
    e = np.sin(np.pi * np.clip(tt / dur, 0, 1)) ** 2
    return y * e * amp * 2.5
def boom(amp):
    m = int(2.0 * sr); tt = np.arange(m) / sr
    return (np.sin(2 * np.pi * (36 + 30 * np.exp(-tt / 0.06)) * tt) * np.exp(-tt / 0.5) * np.clip(tt / 0.012, 0, 1) + lp(rng.standard_normal(m), 700) * np.exp(-tt / 0.06) * 0.2) * amp
def hit(amp):
    m = int(1.0 * sr); tt = np.arange(m) / sr
    return (np.sin(2 * np.pi * (55 + 50 * np.exp(-tt / 0.03)) * tt) * np.exp(-tt / 0.25) * np.clip(tt / 0.01, 0, 1) + lp(rng.standard_normal(m), 1500) * np.exp(-tt / 0.03) * 0.2) * amp
def shimmer(amp):
    m = int(2.2 * sr); tt = np.arange(m) / sr; x = np.zeros(m)
    for i, f in enumerate([1760, 2217, 2637, 3520, 4186]):
        d0 = i * 0.045
        x += np.sin(2 * np.pi * f * tt) * np.exp(-np.clip(tt - d0, 0, None) / 0.6) * (tt >= d0) * (0.6 if i else 1)
    return x * amp * 0.15
def riser(dur, amp):
    m = int(dur * sr); tt = np.arange(m) / sr
    f = 180 * (8 ** (tt / dur)); tone = np.sin(2 * np.pi * np.cumsum(f) / sr) * 0.35
    nzs = hp(rng.standard_normal(m), 1500) * (tt / dur) ** 2 * 0.5
    return (tone + nzs) * (tt / dur) ** 2 * amp
def click(amp):
    m = int(0.12 * sr); tt = np.arange(m) / sr
    return (lp(rng.standard_normal(m), 3000) * np.exp(-tt / 0.004) * 0.4 + np.sin(2 * np.pi * 900 * tt) * np.exp(-tt / 0.012) * 0.4 + np.sin(2 * np.pi * 120 * tt) * np.exp(-tt / 0.03)) * amp
def soft_tick(amp):
    m = int(0.35 * sr); tt = np.arange(m) / sr
    return (np.sin(2 * np.pi * 1046 * tt) + 0.4 * np.sin(2 * np.pi * 2093 * tt)) * np.exp(-tt / 0.09) * np.clip(tt / 0.002, 0, 1) * amp * 0.5
def off(amp):
    m = int(0.5 * sr); tt = np.arange(m) / sr
    f = 520 * np.exp(-tt / 0.18) + 60
    return np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-tt / 0.2) * amp * 0.5
def flat(dur, amp):
    m = int(dur * sr); tt = np.arange(m) / sr
    return np.sin(2 * np.pi * 988 * tt) * np.clip(tt / 0.05, 0, 1) * np.clip((dur - tt) / 0.01, 0, 1) * amp
for q in CUES:
    k, a, at = q['k'], q.get('a', 0.5), q['t']
    if k == 'beat': put2(fx, thump(0.55 * a, 40), at); put2(fx, thump(0.3 * a, 44), at + 0.26)
    elif k == 'whoosh': put2(fx, whoosh(1.1, 300, 3500, a * 0.6), at - 0.55, 0.45)
    elif k == 'impact': put2(fx, boom(a * 0.7), at - 0.01)
    elif k == 'hit': put2(fx, hit(a * 0.8), at - 0.01)
    elif k == 'shimmer': put2(fx, shimmer(a), at - 0.02, rng.uniform(0.35, 0.65))
    elif k == 'riser': d = q.get('d', 2.0); put2(fx, riser(d, a * 0.6), at)
    elif k == 'click': put2(fx, click(a * 0.6), at - 0.01)
    elif k == 'tick': put2(fx, soft_tick(a), at - 0.01, rng.uniform(0.4, 0.6))
    elif k == 'off': put2(fx, off(a), at - 0.01)
    elif k == 'flat': put2(fx, flat(q.get('d', 3.0), a), at)
# light reverb on effects
for dl, g in [(0.029, .3), (0.051, .22), (0.083, .16), (0.127, .11), (0.19, .07)]:
    s = int(dl * sr); fx[0, s:] += fx[1, :-s] * g; fx[1, s:] += fx[0, :-s] * g * 0.9

fx[0] = lp(fx[0], 5000); fx[1] = lp(fx[1], 5000)
mix = np.vstack([voice, voice]) + mus * 0.5 + fx * 0.32
mix = mix[:, :int(END * sr)]
mix *= 0.9 / np.max(np.abs(mix))
pcm = (np.clip(mix.T, -1, 1) * 32767).astype(np.int16)
import wave
tmp = out_p + '.raw.wav'
with wave.open(tmp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', out_p], check=True)
print('ok', END, [(round(a, 1), m) for a, m in acts[:-1]])
