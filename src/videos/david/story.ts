// «David y Goliat» (~60 s). Every shot, action and label is anchored to a WORD of palabras.json (word timings of
// public/david/voz.wav), so a new voice take re-times the whole short by itself.
// Camera grammar from the 30 fps study: the camera never stops (slow creep on holds), glides are smootherstep,
// a change of place is a 6-frame crossfade; reactions land 0-3 frames before their word.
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
export const TOTAL = Math.round(WORDS[WORDS.length - 1].e * FPS) + 8;

// ---- shots: [first word, place]; camera keys at fractions t of the shot ----
type Key = { t: number; pos: V3; look: V3; fov: number; glide?: boolean };
export type Place = "valle" | "noche";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[] };
const G = { x: 0, z: 9 }; // Goliath's spot in the valley (the brook runs along z = 0)
export const GOLIATH = G;
export const GOL_SCALE = 1.7;
const RAW: { start: number; place?: Place; keys: Key[] }[] = [
  // 1 · El guerrero más temido ... entregar quesos: on the giant's face, pull back and down to the boy with the cheeses
  { start: 0, keys: [
    { t: 0, pos: [0.2, 2.45, 12.6], look: [0, 2.4, 9], fov: 38 },
    { t: 0.14, pos: [0.25, 2.42, 12.9], look: [0, 2.38, 9], fov: 38 },
    { t: 0.66, pos: [1.9, 1.1, -0.4], look: [0.4, 1.75, 9], fov: 44, glide: true },
    { t: 1, pos: [2.0, 1.05, -0.9], look: [0.45, 1.7, 9], fov: 44 },
  ] },
  // 2 · Valle de Elá ... los filisteos en la otra: high behind Israel, across the valley
  { start: W("Valle"), keys: [
    { t: 0, pos: [-30, 40, -122], look: [0, 6, 30], fov: 50 },
    { t: 1, pos: [-22, 36, -112], look: [0, 6, 36], fov: 48, glide: true },
  ] },
  // 3 · Y en medio, Goliat ... sesenta kilos: down from the ridge to the giant in the middle
  { start: W("medio") - 8, keys: [
    { t: 0, pos: [-6, 22, -30], look: [0, 3, 9], fov: 46 },
    { t: 0.55, pos: [3.4, 1.0, 1.0], look: [0, 2.1, 9], fov: 40, glide: true },
    { t: 1, pos: [3.1, 0.95, 1.9], look: [0, 2.2, 9], fov: 40 },
  ] },
  // 4 · Durante cuarenta días grita ... seremos sus esclavos: the giant shouting, low angle push-in
  { start: W("Durante"), keys: [
    { t: 0, pos: [-1.1, 0.95, 3.0], look: [0, 2.35, 9], fov: 42 },
    { t: 1, pos: [-0.7, 1.15, 4.7], look: [0, 2.45, 9], fov: 40, glide: true },
  ] },
  // 5 · Nadie se mueve ... el hombre más alto de Israel: along Israel's front rank to Saul
  { start: W("Nadie"), keys: [
    { t: 0, pos: [-9, 21.50, -55.5], look: [-9, 21.30, -60], fov: 40 },
    { t: 0.45, pos: [-4.5, 21.50, -55.8], look: [-4.5, 21.30, -60], fov: 40, glide: true },
    { t: 0.62, pos: [0.3, 21.75, -56.6], look: [0, 21.65, -60.5], fov: 40, glide: true },
    { t: 1, pos: [0.25, 21.75, -57.0], look: [0, 21.65, -60.5], fov: 40 },
  ] },
  // 6 · Entonces llega David ... «Yo voy»: the boy walks in with his basket, then says it to the camera
  { start: W("Entonces"), keys: [
    { t: 0, pos: [11, 21.40, -53], look: [8, 20.90, -58.5], fov: 42 },
    { t: 0.55, pos: [5.0, 21.20, -53.6], look: [3.6, 20.90, -58.5], fov: 42, glide: true },
    { t: 0.8, pos: [3.4, 21.05, -56.0], look: [3, 21.00, -58.5], fov: 40, glide: true },
    { t: 1, pos: [3.35, 21.05, -56.3], look: [3, 21.00, -58.5], fov: 40 },
  ] },
  // 7 · Saúl le presta su armadura ... y se la quita
  { start: W("Saúl", 2), keys: [
    { t: 0, pos: [1.3, 21.30, -54.0], look: [1.1, 21.00, -58.6], fov: 44 },
    { t: 1, pos: [1.6, 21.20, -54.9], look: [1.4, 20.95, -58.6], fov: 42, glide: true },
  ] },
  // 8 · Baja al arroyo ... saca su honda: low over the brook, five smooth stones
  { start: W("Baja"), keys: [
    { t: 0, pos: [-9.5, 0.55, 4.2], look: [-6.4, 0.2, 0.2], fov: 40 },
    { t: 0.5, pos: [-8.8, 0.9, 3.6], look: [-6.5, 0.6, -0.8], fov: 40, glide: true },
    { t: 1, pos: [-8.3, 1.25, 2.4], look: [-6.5, 1.2, -1.6], fov: 40, glide: true },
  ] },
  // 9 · Goliat se burla ... con palos: the giant laughs, low angle
  { start: W("Goliat", 2), keys: [
    { t: 0, pos: [1.1, 0.95, 3.2], look: [0, 2.4, 9], fov: 40 },
    { t: 1, pos: [0.8, 1.15, 4.8], look: [0, 2.5, 9], fov: 38, glide: true },
  ] },
  // 10 · David corre, gira la honda ... cae de cara: side-on run, follow the stone (slow motion), the fall
  { start: W("David", 3), keys: [
    { t: 0, pos: [5.5, 1.1, -8.5], look: [-0.3, 0.8, -6.2], fov: 44 },
    { t: 0.36, pos: [5.6, 1.3, -6.0], look: [-0.3, 1.1, -3.0], fov: 44, glide: true },
    { t: 0.6, pos: [4.2, 2.2, 4.6], look: [0, 2.5, 9], fov: 40, glide: true },
    { t: 0.8, pos: [8.5, 2.4, 3.0], look: [0, 1.2, 7.5], fov: 46, glide: true },
    { t: 1, pos: [9.5, 2.8, 3.0], look: [0, 0.8, 7.0], fov: 46 },
  ] },
  // 11 · Por suerte ... Por desgracia, casi: over the fallen giant, push in to the stone in his forehead
  { start: W("Por"), keys: [
    { t: 0, pos: [2.4, 5.0, 4.4], look: [0, 0.3, 7.4], fov: 44 },
    { t: 0.55, pos: [1.5, 4.0, 5.2], look: [0, 0.3, 7.0], fov: 42, glide: true },
    { t: 0.8, pos: [1.0, 4.2, 5.4], look: [0, 0.3, 6.9], fov: 42, glide: true },
    { t: 1, pos: [0.95, 4.0, 5.5], look: [0, 0.3, 6.9], fov: 42 },
  ] },
  // 12 · Fíjate ... ese balón hecho de piedra: night, a footballer, the ball (then the stone) flies past
  { start: W("Fíjate"), place: "noche", keys: [
    { t: 0, pos: [402.6, 1.3, 5.6], look: [400.6, 1.0, 0], fov: 42 },
    { t: 1, pos: [402.2, 1.2, 4.6], look: [400.9, 0.95, 0], fov: 42, glide: true },
  ] },
  // 13 · Goliat iba vestido para pelear de cerca. David nunca pensó acercarse: the gap between them, side on, high
  { start: W("Goliat", 4), keys: [
    { t: 0, pos: [2.2, 3.6, -19.5], look: [0, 1.2, -1], fov: 46 },
    { t: 1, pos: [1.8, 3.9, -18.6], look: [0, 1.2, -1], fov: 46, glide: true },
  ] },
  // 14 · Los filisteos huyen, Israel gana: they run toward us, Israel pours down behind them
  { start: W("Los", 2), keys: [
    { t: 0, pos: [2, 3.6, 30], look: [0, 1.8, 6], fov: 48 },
    { t: 1, pos: [2.4, 4.4, 34], look: [0, 2.2, 6], fov: 50, glide: true },
  ] },
  // 15 · y el muchacho de los quesos termina coronado rey: the boy, a crown, the basket
  { start: W("muchacho", 2) - 6, keys: [
    { t: 0, pos: [0.5, 1.5, -4.4], look: [0, 1.25, -8], fov: 42 },
    { t: 1, pos: [0.25, 1.45, -5.6], look: [0, 1.32, -8], fov: 36, glide: true },
  ] },
];
export const SHOTS: ShotDef[] = RAW.map((r, i) => ({
  id: i + 1, a: r.start, b: i + 1 < RAW.length ? RAW[i + 1].start + XF() : TOTAL, place: r.place ?? "valle", keys: r.keys,
}));
function XF() { return 6; }
export const XFADE = 6;

export const camAt = (id: number, f: number) => {
  const S = SHOTS[id - 1], k = S.keys, at = (t: number) => S.a + t * (S.b - S.a);
  if (f <= at(k[0].t)) return { pos: k[0].pos, look: k[0].look, fov: k[0].fov };
  for (let i = 1; i < k.length; i++) if (f <= at(k[i].t)) {
    const u = (f - at(k[i - 1].t)) / (at(k[i].t) - at(k[i - 1].t)), t = k[i].glide ? smoother(u) : u;
    return { pos: lerp3(k[i - 1].pos, k[i].pos, t), look: lerp3(k[i - 1].look, k[i].look, t), fov: lerp(k[i - 1].fov, k[i].fov, t) };
  }
  const l = k[k.length - 1];
  return { pos: l.pos, look: l.look, fov: l.fov };
};

/** one or two layers: each next shot fades in over the previous one for XFADE frames */
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (let i = SHOTS.length - 1; i > 0; i--) {
    const a = SHOTS[i].a;
    if (f >= a + XFADE) return [{ id: i + 1, alpha: 1 }];
    if (f >= a) return [{ id: i, alpha: 1 }, { id: i + 1, alpha: (f - a + 1) / (XFADE + 1) }];
  }
  return [{ id: 1, alpha: 1 }];
};
export const shotOf = (f: number) => layersAt(f).slice(-1)[0].id;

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
