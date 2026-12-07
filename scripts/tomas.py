# Imprime inicio/fin (cuadros) de cada toma de story.ts según palabras.json: python3 -I scripts/tomas.py src/videos/david
import json, re, sys, unicodedata
d = sys.argv[1]
W = json.load(open(f"{d}/palabras.json"))
norm = lambda w: re.sub(r"[^a-zñ0-9]", "", unicodedata.normalize("NFD", w.lower()).encode("ascii", "ignore").decode() if "ñ" not in w.lower() else w.lower())
def wf(word, n=1):
    c = 0
    for x in W:
        if norm(x["w"]) == norm(word):
            c += 1
            if c == n: return round(x["s"] * 30)
    raise SystemExit(f"no encontrada {word} {n}")
src = open(f"{d}/story.ts").read()
starts = []
for m in re.finditer(r"\{ start: (0|W\(\"([^\"]+)\"(?:, (\d))?\)(?: - (\d+))?)", src):
    starts.append(0 if m.group(1) == "0" else wf(m.group(2), int(m.group(3) or 1)) - int(m.group(4) or 0))
total = round(W[-1]["e"] * 30) + 8
for i, a in enumerate(starts):
    b = starts[i + 1] if i + 1 < len(starts) else total
    print(i + 1, a, b, "mid", (a + b) // 2)
print("TOTAL", total)
