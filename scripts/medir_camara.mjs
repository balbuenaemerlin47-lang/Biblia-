// Mide la cámara de un short desde su story.ts, sin renderizar (mismo criterio que reportes_en/motion.md):
// proyecta una rejilla de puntos sobre el plano de lo que mira la cámara y mide cuántos píxeles (a 720x1280)
// se desplaza de un cuadro al siguiente. uso: node scripts/medir_camara.mjs src/videos/david/story.ts
import { build } from "esbuild";
import path from "node:path";
const entry = path.resolve(process.argv[2]);
const out = "/tmp/_story_bundle.mjs";
await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
const S = await import(out + "?" + Date.now());
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const W = 720, H = 1280;
const basis = (c) => { const fw = nrm(sub(c.look, c.pos)), rt = nrm(cross(fw, [0, 1, 0])), up = cross(rt, fw); return { fw, rt, up }; };
const proj = (c, B, p) => { const d = sub(p, c.pos), z = dot(d, B.fw), k = (H / 2) / Math.tan((c.fov * Math.PI) / 360); return [W / 2 + (dot(d, B.rt) / z) * k, H / 2 - (dot(d, B.up) / z) * k, z]; };
const cam = (f) => { const L = S.layersAt(f), id = L[L.length - 1].id; return { id, c: S.camAt(id, f) }; };
const rows = [];
for (let f = 0; f < S.TOTAL - 1; f++) {
  const A = cam(f), Bn = cam(f + 1);
  if (A.id !== Bn.id) { rows.push({ f, id: Bn.id, sp: null }); continue; }
  const whip = S.SHOTS.some((s) => s.enter === "whip" && Math.abs(f + 0.5 - s.a) < 6.5); // a blurred whip pan, fast on purpose
  if (whip) { rows.push({ f, id: A.id, sp: null, whip: true }); continue; }
  const ba = basis(A.c), bb = basis(Bn.c), dist = Math.hypot(...sub(A.c.look, A.c.pos));
  let s = 0, n = 0;
  // the subject's plane (the look point) and a background plane 3x as far: an orbit keeps the first still, not the second
  for (const m of [1, 3]) for (const gx of [-0.4, -0.2, 0, 0.2, 0.4]) for (const gy of [-0.4, -0.2, 0, 0.2, 0.4]) {
    const k = Math.tan((A.c.fov * Math.PI) / 360) * dist * m;
    const p = [0, 1, 2].map((i) => A.c.pos[i] + (A.c.look[i] - A.c.pos[i]) * m + ba.rt[i] * gx * 2 * k * (W / H) + ba.up[i] * gy * 2 * k);
    const a = proj(A.c, ba, p), b = proj(Bn.c, bb, p);
    if (a[2] > 0.1 && b[2] > 0.1) { s += Math.hypot(b[0] - a[0], b[1] - a[1]); n++; }
  }
  rows.push({ f, id: A.id, sp: n ? s / n : null });
}
const v = rows.filter((r) => r.sp !== null).map((r) => r.sp).sort((a, b) => a - b), q = (p) => v[Math.floor(p * (v.length - 1))];
const pct = (fn) => ((100 * v.filter(fn).length) / v.length).toFixed(0);
console.log(`quieta ${pct((x) => x < 0.3)}%  deriva ${pct((x) => x >= 0.3 && x < 2)}%  mueve ${pct((x) => x >= 2)}%  mediana ${q(0.5).toFixed(1)}  p90 ${q(0.9).toFixed(1)}  max ${v[v.length - 1].toFixed(0)} px/f  cambios de toma ${S.SHOTS.length - 1} (látigo ${S.SHOTS.filter((s) => s.enter === "whip").length}, destello ${S.SHOTS.filter((s) => s.enter === "flash").length}, deslizamiento ${S.SHOTS.filter((s) => s.enter === "glide").length})`);
console.log("referencia: quieta 10%  deriva 24%  mueve 65%  mediana 3.6  p90 16.9  picos ~14 (p75 25)");
const ids = [...new Set(rows.map((r) => r.id))];
for (const id of ids) {
  const s = rows.filter((r) => r.id === id && r.sp !== null).map((r) => r.sp);
  const mx = Math.max(...s), at = rows.find((r) => r.id === id && r.sp === mx)?.f;
  let peaks = 0; for (let i = 1; i < s.length - 1; i++) if (s[i] >= 4 && s[i] >= s[i - 1] && s[i] > s[i + 1]) peaks++;
  console.log(`toma ${String(id).padStart(2)}  mediana ${(s.sort((a, b) => a - b)[s.length >> 1] ?? 0).toFixed(1).padStart(5)}  pico ${mx.toFixed(0).padStart(4)} (cuadro ${at})  movimientos ${peaks}  quieta ${((100 * s.filter((x) => x < 0.3).length) / s.length).toFixed(0)}%`);
}
