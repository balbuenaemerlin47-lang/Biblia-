# Tiempos por palabra ESTIMADOS (antes de tener la voz): 3.5 palabras/s, pausas cortas en comas y puntos.
import json, sys
txt = open(sys.argv[1]).read().split()
t, out = 0.05, []
for w in txt:
    d = 0.105 + 0.036 * len(w.strip('.,:«»¿?'))
    out.append({"w": w, "s": round(t, 3), "e": round(t + d, 3)})
    t += d + (0.16 if w[-1] in '.?»' else 0.06 if w[-1] in ',:' else 0.0)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print(len(out), "palabras,", round(t, 2), "s")
