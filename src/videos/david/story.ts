// «David y Goliat» (~60 s). Every shot, action and label is anchored to a WORD of palabras.json (word timings of
// public/david/voz.wav), so a new voice take re-times the whole short by itself.
// Camera grammar from the 30 fps study: the camera never stops, ~6 moves per 10 s peaking at 14-25 px/f (720p),
// shots chain by glides, whip pans or 4-frame flashes (no plain crossfades); impacts shake the frame.
import PAL from "./palabras.json";

export const FPS = 30;
export type V3 = [number, number, number];
type Word = { w: string; s: number; e: number };
const WORDS = PAL as Word[];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const norm = (w: string) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zñ0-9]/g, "");
/** frame where the n-th (1-based) occurrence of a word starts */
export const W = (word: string, n = 1, end = false) => {
  const k = norm(word);
  let c = 0;
  for (const x of WORDS) if (norm(x.w) === k && ++c === n) return Math.round((end ? x.e : x.s) * FPS);
  throw new Error(`palabra no encontrada: ${word} #${n}`);
};
/** the video ends on the last word */
export const TOTAL = Math.round(WORDS[WORDS.length - 1].e * FPS) + 3;

// ---- shots: [first word, place]; camera keys at fractions t of the shot ----
// e = easing of the segment that ENDS at this key: s (smootherstep, default), in (accelerates into the next shot),
// out (leaves at speed, after a glide), lin. enter = how the shot comes in: glide (the camera carries on from the
// previous shot's last pose, 6-frame dissolve), whip (fast pan with directional blur), flash (4-frame white flash).
type Ease = "s" | "in" | "out" | "lin";
type Key = { t: number; pos: V3; look: V3; fov: number; e?: Ease };
export type Place = "valle" | "noche";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number };
const G = { x: 0, z: 9 }; // Goliath's spot in the valley (the brook runs along z = 0)
export const GOLIATH = G;
export const GOL_SCALE = 1.7;
const RAW: { start: number; place?: Place; enter?: Enter; dir?: number; keys: Key[] }[] = [
  // 1 · El guerrero más temido ... entregar quesos: push in on the giant's face, pull back and down to the boy with the cheeses
  { start: 0, keys: [
    { t: 0, pos: [0.3, 2.5, 4.6], look: [0, 2.42, 9], fov: 30 },
    { t: 0.2, pos: [0.32, 2.48, 5.1], look: [0, 2.42, 9], fov: 27, e: "lin" },
    { t: 0.8, pos: [1.25, 1.15, -1.2], look: [0.5, 1.55, 9], fov: 44 },
    { t: 1, pos: [1.35, 1.12, -1.75], look: [0.5, 1.5, 9], fov: 43, e: "out" },
  ] },
  // 2 · Valle de Elá ... los filisteos en la otra: over the shoulders of Israel's army, craning up over the valley
  { start: W("Valle"), enter: "flash", keys: [
    { t: 0, pos: [-6, 23.0, -80], look: [-6, 19, -30], fov: 46 },
    { t: 0.45, pos: [-4.6, 25.6, -68], look: [-1, 11, 16], fov: 48, e: "lin" },
    { t: 1, pos: [-2.2, 31, -50], look: [0, 6, 30], fov: 48, e: "in" },
  ] },
  // 3 · Y en medio, Goliat ... sesenta kilos: the crane carries on down from the ridge to the giant in the middle
  { start: W("medio") - 8, enter: "glide", keys: [
    { t: 0, pos: [-2.2, 31, -50], look: [0, 6, 30], fov: 48 },
    { t: 0.6, pos: [3.3, 1.05, 0.6], look: [0, 2.1, 9], fov: 40, e: "out" },
    { t: 1, pos: [3.0, 0.95, 1.9], look: [0, 2.25, 9], fov: 39, e: "in" },
  ] },
  // 4 · Durante cuarenta días grita ... seremos sus esclavos: low arc around the shouting giant, then a push-in
  { start: W("Durante"), enter: "glide", keys: [
    { t: 0, pos: [3.0, 0.95, 1.9], look: [0, 2.25, 9], fov: 39 },
    { t: 0.45, pos: [-1.3, 0.95, 2.9], look: [0, 2.35, 9], fov: 42, e: "out" },
    { t: 1, pos: [-0.6, 1.15, 4.9], look: [0, 2.5, 9], fov: 38, e: "in" },
  ] },
  // 5 · Nadie se mueve ... el hombre más alto de Israel: along Israel's front rank to Saul
  { start: W("Nadie"), enter: "whip", dir: 1, keys: [
    { t: 0, pos: [-5.0, 21.6, -53.8], look: [-4.2, 21.2, -60], fov: 42 },
    { t: 0.7, pos: [-1.2, 21.7, -54.6], look: [-0.3, 21.5, -60.3], fov: 40, e: "lin" },
    { t: 1, pos: [0.2, 21.75, -56.2], look: [0, 21.7, -60.3], fov: 40, e: "in" },
  ] },
  // 6 · Entonces llega David ... «Yo voy»: the camera leaves Saul, finds the boy with his basket, says it to the camera
  { start: W("Entonces"), enter: "glide", keys: [
    { t: 0, pos: [0.2, 21.75, -56.2], look: [0, 21.7, -60.3], fov: 40 },
    { t: 0.3, pos: [1.6, 21.6, -55.2], look: [1.9, 21.2, -60], fov: 41, e: "out" },
    { t: 0.62, pos: [2.3, 21.3, -53.8], look: [2.1, 20.95, -58.6], fov: 42 },
    { t: 0.88, pos: [1.75, 21.05, -55.9], look: [1.5, 21.0, -58.6], fov: 40 },
    { t: 1, pos: [1.7, 21.05, -56.1], look: [1.5, 21.0, -58.6], fov: 40, e: "in" },
  ] },
  // 7 · Saúl le presta su armadura ... y se la quita: pull back to the two of them
  { start: W("Saúl", 2), enter: "glide", keys: [
    { t: 0, pos: [1.7, 21.05, -56.1], look: [1.5, 21.0, -58.6], fov: 40 },
    { t: 0.55, pos: [0.8, 21.3, -53.8], look: [0.75, 21.0, -59], fov: 46, e: "out" },
    { t: 1, pos: [1.1, 21.15, -54.8], look: [1.0, 20.95, -58.8], fov: 42 },
  ] },
  // 8 · Baja al arroyo ... saca su honda: low over the brook, five smooth stones, up to the boy
  { start: W("Baja"), enter: "flash", keys: [
    { t: 0, pos: [-9.8, 0.5, 4.4], look: [-6.4, 0.15, 0.2], fov: 42 },
    { t: 0.45, pos: [-8.9, 0.85, 3.7], look: [-6.5, 0.55, -0.6], fov: 40 },
    { t: 1, pos: [-8.0, 1.25, 2.2], look: [-6.5, 1.2, -1.6], fov: 38 },
  ] },
  // 9 · Goliat se burla ... con palos: the giant laughs, low angle arc
  { start: W("Goliat", 2), enter: "whip", dir: -1, keys: [
    { t: 0, pos: [2.4, 0.9, 3.0], look: [0, 2.35, 9], fov: 42 },
    { t: 1, pos: [-0.5, 1.2, 4.9], look: [0, 2.5, 9], fov: 37 },
  ] },
  // 10 · David corre, gira la honda ... cae de cara: run beside him, turn with the stone (slow motion), rise for the fall
  { start: W("David", 3), enter: "flash", keys: [
    { t: 0, pos: [4.2, 1.1, -9.6], look: [-0.3, 1.0, -5.6], fov: 44 },
    { t: 0.22, pos: [3.5, 1.22, -7.0], look: [-0.2, 1.25, -3.0], fov: 44, e: "lin" },
    { t: 0.62, pos: [2.5, 1.5, -4.6], look: [0, 2.4, 9], fov: 34, e: "lin" },
    { t: 0.88, pos: [7.4, 2.3, -1.5], look: [0, 1.3, 7.5], fov: 44 },
    { t: 1, pos: [8.3, 2.7, -1.1], look: [0, 0.9, 7.2], fov: 46, e: "in" },
  ] },
  // 11 · Por suerte ... Por desgracia, casi: over the fallen giant, push in to the stone in his forehead
  { start: W("Por"), enter: "glide", keys: [
    { t: 0, pos: [8.3, 2.7, -1.1], look: [0, 0.9, 7.2], fov: 46 },
    { t: 0.4, pos: [2.4, 4.8, 4.4], look: [0, 0.3, 7.3], fov: 44, e: "out" },
    { t: 1, pos: [0.95, 4.0, 5.5], look: [0, 0.3, 6.9], fov: 40 },
  ] },
  // 12 · Fíjate ... ese balón hecho de piedra: night, a footballer, the ball (then the stone) flies past
  { start: W("Fíjate"), place: "noche", enter: "whip", dir: 1, keys: [
    { t: 0, pos: [404.2, 1.2, 6.6], look: [400.4, 1.0, 0], fov: 46 },
    { t: 0.45, pos: [401.9, 1.35, 4.4], look: [400.7, 1.0, 0], fov: 39, e: "lin" },
    { t: 1, pos: [401.6, 1.5, 4.9], look: [401.0, 0.95, 0], fov: 42 },
  ] },
  // 13 · Goliat iba vestido para pelear de cerca. David nunca pensó acercarse: over the boy's shoulder, the whole gap to the giant
  { start: W("Goliat", 4), enter: "whip", dir: -1, keys: [
    { t: 0, pos: [0.95, 1.15, -18.2], look: [0.1, 2.3, 6], fov: 34 },
    { t: 1, pos: [0.6, 1.5, -16.2], look: [0, 2.0, 6], fov: 38 },
  ] },
  // 14 · Los filisteos huyen, Israel gana: they run at us, the camera backs away in front of them
  { start: W("Los", 2), enter: "flash", keys: [
    { t: 0, pos: [0.6, 1.25, 18.6], look: [0, 1.05, 2], fov: 50 },
    { t: 1, pos: [3.0, 1.7, 22.8], look: [0, 1.2, 4], fov: 54, e: "lin" },
  ] },
  // 15 · y el muchacho de los quesos termina coronado rey: the boy, a crown, the basket
  { start: W("muchacho", 2) - 6, enter: "flash", keys: [
    { t: 0, pos: [1.1, 1.6, -3.6], look: [0, 1.25, -8], fov: 44 },
    { t: 1, pos: [0.25, 1.45, -5.6], look: [0, 1.32, -8], fov: 36 },
  ] },
];
export const XFADE = 6;
export const SHOTS: ShotDef[] = RAW.map((r, i) => {
  const nx = RAW[i + 1];
  return { id: i + 1, a: r.start, b: nx ? nx.start + (nx.enter === "glide" ? XFADE : 0) : TOTAL, place: r.place ?? "valle",
    keys: r.keys, enter: r.enter ?? "flash", dir: r.dir ?? 1 };
});
const EASE: Record<Ease, (u: number) => number> = { s: smoother, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), lin: (u) => u };
const EASE_D: Record<Ease, (u: number) => number> = { s: (u) => 30 * u * u * (1 - u) * (1 - u), in: (u) => 2 * u, out: (u) => 2 * (1 - u), lin: () => 1 };
const WHIP = 6, WHIP_A = 0.55; // frames each side of the cut, radians of pan at the cut
const yawAbout = (pos: V3, look: V3, a: number): V3 => {
  const x = look[0] - pos[0], z = look[2] - pos[2], c = Math.cos(a), s = Math.sin(a);
  return [pos[0] + x * c - z * s, look[1], pos[2] + x * s + z * c];
};
/** whip pan angle of a shot at frame f (out of the shot at its end, into the next one at its start) */
const whipYaw = (id: number, f: number) => {
  const S = SHOTS[id - 1], N = SHOTS[id];
  let a = 0;
  if (N && N.enter === "whip" && f > N.a - WHIP) a += N.dir * WHIP_A * clamp01((f - (N.a - WHIP)) / WHIP) ** 3;
  if (S.enter === "whip" && f < S.a + WHIP) a -= S.dir * WHIP_A * (1 - clamp01((f - S.a) / WHIP)) ** 3;
  return a;
};
const baseCam = (id: number, f: number) => {
  const S = SHOTS[id - 1], k = S.keys, at = (t: number) => S.a + t * (S.b - S.a - (SHOTS[id]?.enter === "glide" ? XFADE : 0));
  if (f <= at(k[0].t)) return { pos: k[0].pos, look: k[0].look, fov: k[0].fov };
  for (let i = 1; i < k.length; i++) if (f <= at(k[i].t)) {
    const u = (f - at(k[i - 1].t)) / (at(k[i].t) - at(k[i - 1].t)), t = EASE[k[i].e ?? "s"](u);
    return { pos: lerp3(k[i - 1].pos, k[i].pos, t), look: lerp3(k[i - 1].look, k[i].look, t), fov: lerp(k[i - 1].fov, k[i].fov, t) };
  }
  // past the last key (the dissolve into a glide): keep going at the last segment's end speed
  const l = k[k.length - 1], p = k[k.length - 2], e = l.e ?? "s";
  if (!p || e === "s" || e === "out") return { pos: l.pos, look: l.look, fov: l.fov };
  const v = EASE_D[e](1) * (f - at(l.t)) / (at(l.t) - at(p.t));
  return { pos: lerp3(l.pos, lerp3(p.pos, l.pos, 1 + v), 1), look: lerp3(l.look, lerp3(p.look, l.look, 1 + v), 1), fov: l.fov + (l.fov - p.fov) * v };
};
export const camAt = (id: number, f: number) => {
  const c = baseCam(id, f), w = whipYaw(id, f);
  return w ? { ...c, look: yawAbout(c.pos, c.look, w) } : c;
};

/** one layer, or two during the 6-frame dissolve of a glide */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (let i = SHOTS.length - 1; i > 0; i--) {
    const a = SHOTS[i].a;
    if (f < a) continue;
    if (SHOTS[i].enter === "glide" && f < a + XFADE) return [{ id: i, alpha: 1 }, { id: i + 1, alpha: (f - a + 1) / (XFADE + 1) }];
    return [{ id: i + 1, alpha: 1 }];
  }
  return [{ id: 1, alpha: 1 }];
};
export const shotOf = (f: number) => layersAt(f).slice(-1)[0].id;
/** screen effects of the transitions: white flash (0..1) and horizontal motion blur (px at 1080 wide) */
export const transFx = (f: number) => {
  let flash = 0, blur = 0;
  for (let i = 1; i < SHOTS.length; i++) {
    const S = SHOTS[i], d = f - S.a;
    if (S.enter === "flash") flash = Math.max(flash, [0, 0.55, 1, 0.75, 0.45, 0.2][d + 2] ?? 0);
    if (S.enter === "whip" && d >= -WHIP && d < WHIP) blur = Math.max(blur, 70 * (d < 0 ? ((d + WHIP) / WHIP) ** 2 : (1 - d / WHIP) ** 2));
  }
  return { flash, blur };
};
// ---- the throw: stone leaves the sling on «gira»..«honda», hits on «frente»; the giant falls on «cae» ----
export const EV = {
  run: W("corre"), release: W("honda", 2) + 4, hit: W("frente") + 2, fall: W("cae") - 2, laughAt: W("burla"),
  armorOff: W("quita") - 2, slingOut: W("honda", 2) - 4, yoVoy: W("Yo") - 3, kick: W("tiro") - 4, toStone: W("piedra", 3) - 2,
  flee: W("huyen") - 3, crown: W("coronado") - 3,
};
// slow motion while the stone flies: the world clock runs at 25 %
const SLOW = { in0: EV.release - 4, in1: EV.release + 2, out0: EV.hit + 4, out1: EV.hit + 14, rate: 0.25 };
const rateAt = (f: number) => 1 - (1 - SLOW.rate) * (smooth((f - SLOW.in0) / (SLOW.in1 - SLOW.in0)) - smooth((f - SLOW.out0) / (SLOW.out1 - SLOW.out0)));
const WF = (() => { const a = [0]; for (let f = 1; f <= TOTAL + 2; f++) a.push(a[f - 1] + rateAt(f - 0.5)); return a; })();
export const worldF = (f: number) => { const i = Math.max(0, Math.min(TOTAL + 1, Math.floor(f))); return WF[i] + (WF[i + 1] - WF[i]) * (f - i); };
/** stone flight 0..1 (output frames: the slow motion is in the camera timing, the flight itself in world frames) */
export const stoneU = (f: number) => clamp01((worldF(f) - worldF(EV.release)) / (worldF(EV.hit) - worldF(EV.release)));

/** thin-lens depth of field: cInf = blur at infinity (px at 1080p); focus point (default = camera look) */
export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  const S = SHOTS[id - 1], u = (f - S.a) / (S.b - S.a);
  switch (id) {
    case 1: return u < 0.25 ? { cInf: 12, focus: [0, 2.4, 9] } : { cInf: 12, focus: lerp3([0, 2.4, 9], [0.8, 1.0, 3.2], smooth((u - 0.3) / 0.35)) };
    case 2: return { cInf: 0 };
    case 3: return { cInf: lerp(0, 10, smooth((u - 0.3) / 0.3)), focus: [0, 2.3, 9] };
    case 4: case 9: return { cInf: 12, focus: [0, 2.4, 9] };
    case 5: return { cInf: 11 };
    case 6: case 7: return { cInf: 12 };
    case 8: return { cInf: 10 };
    case 10: return { cInf: 8 };
    case 11: return { cInf: 9, focus: [0, 0.3, 6.75] };
    case 12: return { cInf: 9 };
    case 13: return { cInf: 0 };
    case 14: return { cInf: 6 };
    default: return { cInf: 13, focus: [0, 1.3, -8] };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

// ---- discreet numbers at the top of the frame ----
export const MARKS = [
  { a: W("Valle") + 6, b: W("Y") , label: "Valle de Elá", sub: "hacia el año 1000 a. C.", col: "#ffffff" },
  { a: W("sesenta") - 3, b: W("Durante"), label: "57 kg", sub: "de armadura de bronce", col: "#ffd23f" },
  { a: W("cuarenta") - 3, b: W("Nadie"), label: "40 días", sub: "mañana y tarde", col: "#ffffff" },
  { a: W("ciento") - 3, b: W("Ahora"), label: "≈ 120 km/h", sub: "piedra de honda", col: "#ffd23f" },
];

// ---- lip flap for the quoted lines: the mouth is open on the first 70 % of each spoken word ----
export const QUOTES = {
  gol1: [W("Mándenme") - 2, W("esclavos", 1, true)], gol2: [W("Soy") - 2, W("palos", 1, true)], david: [W("Yo") - 2, W("voy", 1, true)],
} as const;
export const mouthOpen = (f: number, q: readonly [number, number]) => {
  if (f < q[0] || f > q[1]) return false;
  for (const w of WORDS) { const s = w.s * FPS - 2, e = w.e * FPS - 2; if (f >= s && f < s + 0.7 * (e - s)) return true; }
  return false;
};
export const SPEAR_UP = W("grita") - 3;

// ---- impact shake (whole frame): sign flips every frame, ~5 px at 1080 wide, dies out over 7-8 frames ----
const HITS = [{ f: EV.hit, a: 7, n: 7 }, { f: EV.fall + 12, a: 11, n: 9 }];
export const shakeAt = (f: number) => {
  let x = 0, y = 0, r = 0;
  for (const h of HITS) {
    const d = Math.floor(f) - h.f;
    if (d < 0 || d >= h.n) continue;
    const k = h.a * (1 - d / h.n) ** 1.3, s = d % 2 ? -1 : 1;
    x += s * k; y += -s * k * 0.55 * (d % 3 ? 1 : -0.6); r += s * 0.35 * (1 - d / h.n);
  }
  return { x, y, r };
};

// ---- the day across the story: warm morning, high day, harsh noon for the duel, night (the explanation), sunset win ----
export type Time = "morning" | "day" | "duel" | "night" | "golden";
const TIMES: Time[] = ["morning", "morning", "morning", "morning", "day", "day", "day", "duel", "duel", "duel", "duel", "night", "duel", "golden", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
