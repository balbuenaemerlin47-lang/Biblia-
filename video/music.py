# Ambient bed synthesized with code (no samples, no AI): drone + soft hits on key words + final swell.
import json, numpy as np, wave, sys
SR, DUR = 48000, 39.24
n = int(SR * DUR); t = np.arange(n) / SR
words = json.load(open('assets/words.json'))
def T(w, k=0): return [x[0] for x in words if x[2].lower().strip('.,') == w][k]
rng = np.random.default_rng(3)
def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y
env = np.clip(t / 2.5, 0, 1) ** 2 * np.clip((DUR - t) / 0.8, 0, 1)
drone = (np.sin(2*np.pi*55*t) * 0.5 + np.sin(2*np.pi*82.4*t + 1) * 0.28 + np.sin(2*np.pi*110.3*t) * 0.12)
drone *= 0.75 + 0.25 * np.sin(2*np.pi*0.07*t)
room = lowpass(rng.standard_normal(n), 300) * 0.9
L = (drone * 0.10 + room * 0.05) * env
def hit(at, gain=1.0, f=52):
    out = np.zeros(n); i0 = int(at * SR); m = min(n - i0, int(SR * 2.2)); tt = np.arange(m) / SR
    body = np.sin(2*np.pi*f*tt*(1 + 0.4*np.exp(-tt*18))) * np.exp(-tt * 2.6)
    click = lowpass(rng.standard_normal(m), 900) * np.exp(-tt * 40) * 2.5
    out[i0:i0+m] = (body + click) * np.minimum(tt / 0.004, 1)
    return out * gain
L += 0.22 * (hit(T('rasguño'), 0.8) + hit(T('bacterias'), 0.8) + hit(T('infección'), 1.0))
# final swell on the name: A major voicing, slow attack
s0 = T('se', 3) if len([x for x in words if x[2].lower()=='se'])>3 else 37.06
sw = np.clip((t - 36.9) / 2.0, 0, 1) ** 1.5 * np.clip((DUR - t) / 0.6, 0, 1)
chord = sum(a * np.sin(2*np.pi*f*t + p) for f, a, p in [(110, .5, 0), (138.6, .3, 1), (164.8, .3, 2), (220, .18, 3), (329.6, .08, 4)])
L += chord * sw * 0.085
L += 0.24 * hit(T('alexander'), 0.9, 46)
# subtle stereo width via short delay
R = np.roll(L, int(0.011 * SR))
st = np.stack([L, R], 1)
st /= np.max(np.abs(st)) / 0.5
with wave.open('out/music.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok', [T('rasguño'), T('bacterias'), T('infección'), T('alexander')])
