# Acorta las pausas de la voz de ElevenLabs y escribe palabras.json con los tiempos nuevos.
# Con un 5.º argumento X acelera la voz con atempo=X y divide los tiempos entre X (las dos cosas, siempre juntas).
# uso: python3 -I scripts/voz_corrida.py voz_el.mp3 alineacion.json voz.wav palabras.json
import json, subprocess, sys, wave
import numpy as np
src, ali, out_wav, out_json = sys.argv[1:5]
TEMPO = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
# pause kept after a sentence / inside one (s); VOZ_APRETADA=1 = no pauses at all (only a breath between sentences)
import os as _os
KEEP_END, KEEP_MID = (0.09, 0.035) if _os.environ.get("VOZ_APRETADA") else (0.17, 0.07)
SR = 44100
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
a = np.frombuffer(pcm, np.int16).astype(np.float32)
A = json.load(open(ali))
ch, st, en = A["characters"], A["character_start_times_seconds"], A["character_end_times_seconds"]
words, cur = [], None
for c, s, e in zip(ch, st, en):
    if c.isspace():
        if cur: words.append(cur); cur = None
    elif cur is None: cur = {"w": c, "s": s, "e": e}
    else: cur["w"] += c; cur["e"] = e
if cur: words.append(cur)
# energy envelope (10 ms) to find the real silence inside each gap
hop = SR // 100
env = np.sqrt(np.convolve(a ** 2, np.ones(hop) / hop, "same"))[::hop]
# VOZ_MARGEN=x (s): never cut closer than x to a word's aligned start/end, quieter threshold, and 10 ms crossfades at
# every cut (the owner heard word tails bitten off with the plain hard cuts)
MARGIN = float(_os.environ.get("VOZ_MARGEN", "0"))
thr = 10 ** ((-44 if MARGIN else -38) / 20) * 32768
cuts = []  # (start_s, end_s) to remove
for i in range(len(words) - 1):
    g0, g1 = words[i]["e"], words[i + 1]["s"]
    keep = (KEEP_END if words[i]["w"][-1] in ".?»:!" else KEEP_MID)
    # extend the gap to the actual quiet region around it
    lo, hi = int(max(0, g0 - 0.3) * 100), int(min(len(env) - 1, g1 + 0.3) * 100)
    quiet = env[lo:hi] < thr
    best, run, bs = (0, 0), 0, 0
    for k, q in enumerate(quiet):
        if q:
            if run == 0: bs = k
            run += 1
            if run > best[1]: best = (bs, run)
        else: run = 0
    qs, ql = (lo + best[0]) / 100, best[1] / 100
    if ql > keep + 0.04:
        cs, ce = qs + keep / 2, qs + ql - keep / 2
        if MARGIN: cs, ce = max(cs, g0 + MARGIN), min(ce, g1 - MARGIN)
        if ce - cs > 0.03: cuts.append((cs, ce))
cuts.sort(); merged = []
for c in cuts:
    if merged and c[0] <= merged[-1][1]: merged[-1] = (merged[-1][0], max(merged[-1][1], c[1]))
    else: merged.append(c)
cuts = merged
keepmask = np.ones(len(a), bool)
for s, e in cuts: keepmask[int(s * SR):int(e * SR)] = False
if MARGIN:  # splice segment by segment with a 10 ms equal-power crossfade
    X = int(0.01 * SR); segs, p0 = [], 0
    for s, e in cuts: segs.append(a[p0:int(s * SR) + X]); p0 = int(e * SR)
    segs.append(a[p0:])
    b = segs[0]
    for sg in segs[1:]:
        n = min(X, len(b), len(sg)); t = np.linspace(0, np.pi / 2, n)
        b = np.concatenate([b[:-n], b[-n:] * np.cos(t) + sg[:n] * np.sin(t), sg[n:]])
else:
    b = a[keepmask]
shift = lambda t: t - sum(max(0, min(t, e) - s) for s, e in cuts)
for w in words: w["s"], w["e"] = round(shift(w["s"]) / TEMPO, 3), round(shift(w["e"]) / TEMPO, 3)
with wave.open(out_wav, "wb") as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes(np.clip(b, -32768, 32767).astype(np.int16).tobytes())
if TEMPO != 1.0:  # the word times were divided by TEMPO: the audio MUST be sped up the same, or it drifts and gets cut
    tmp = out_wav + ".tmp.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_wav, "-af", f"atempo={TEMPO}", "-ar", str(SR), tmp], check=True)
    import os; os.replace(tmp, out_wav)
json.dump(words, open(out_json, "w"), ensure_ascii=False, indent=0)
print(len(words), "palabras;", len(cuts), "pausas recortadas;", round(len(a) / SR, 2), "->", round(len(b) / SR, 2), "s;", round(len(words) / (len(b) / SR), 2), "palabras/s")
