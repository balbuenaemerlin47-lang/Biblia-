// «El pollo sin cabeza» (~47 s, Mike, Fruita, Colorado, 1945). Same grammar as «Ganó estando muerto»: one idea = one
// continuous take of ~1.2-2.4 s, the camera never stops (every last key is linear), punches and roll on the beats.
// Tracking shots follow Mike himself: `trk` samples the subject every 3 frames with linear keys.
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
/** the video holds one second after the last word, so the twist lands */
export const TOTAL = Math.round(WORDS[WORDS.length - 1].e * FPS) + 30;

type Ease = "s" | "in" | "out" | "lin";
type Key = { t?: number; f?: number; pos: V3; look: V3; fov: number; roll?: number; e?: Ease; ins?: boolean };
export type Place = "granja" | "feria" | "camino" | "motel" | "cuarto" | "pueblo";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number; wf: number };

// ---------------- the farm (x 0): the chopping block at the origin, the house behind-left, the red barn behind-right ----------------
export const BLOCK: V3 = [0, 0, 0];
export const BLOCK_H = 0.55;
export const LL: V3 = [-0.78, 0, 0.12];                 // Lloyd at the block
export const CB: V3 = [0.06, BLOCK_H, 0.02];            // the chicken on the block
export const CHOP = W("hachazo") + 2;                    // the axe lands
export const HEAD_LAND = W("suelo");                     // the head hits the ground
export const HEAD_AT: V3 = [-0.32, 0.05, 0.92];
export const UP = W("levanta");                          // the body stands up
export const HOPF = W("y", 4) + 2;                       // hops down from the block
export const AXE_DROP = W("sigue") + 1;                  // Lloyd drops the axe
const MDIR: [number, number] = [0.94, 0.34];
const M0: V3 = [0.48, 0, 0.5];
export const CS = 0.34;                                  // chicken card scale
export type MikeAt = { x: number; y: number; z: number; pose: "stand" | "sit" | "walk"; rise: number; ph: number | null; head: boolean; hx: number; hz: number };
/** Mike in the yard on the day of the axe (world frames) */
export const mikeYard = (f: number): MikeAt => {
  const head = f < CHOP;
  if (f < HOPF) {
    const rise = f < CHOP ? 1 : smooth((f - UP) / 8);
    return { x: CB[0], y: CB[1], z: CB[2], pose: rise >= 1 ? "stand" : "sit", rise, ph: null, head, hx: 1, hz: 0 };
  }
  const u = clamp01((f - HOPF) / 8);
  if (u < 1) {
    return { x: lerp(CB[0], M0[0], u), y: lerp(CB[1], 0, u) + 0.22 * Math.sin(Math.PI * u), z: lerp(CB[2], M0[2], u), pose: "stand", rise: 1, ph: null, head, hx: MDIR[0], hz: MDIR[1] };
  }
  const d = 0.55 * (f - HOPF - 8) / FPS;
  return { x: M0[0] + MDIR[0] * d, y: 0, z: M0[2] + MDIR[1] * d, pose: "walk", rise: 1, ph: ((d / 0.15) % 1 + 1) % 1, head, hx: MDIR[0], hz: MDIR[1] };
};
export const mikeP = (f: number): V3 => { const m = mikeYard(f); return [m.x, m.y, m.z]; };
// Lloyd walks out to the block (shot 5)
export const LW0 = W("el") - 2, LW1 = W("matar") + 4;
export const lloydWalk = (f: number): V3 => {
  const u = smooth(clamp01((f - LW0) / (LW1 - LW0)) * 1.0);
  return [lerp(-3.1, LL[0], u), 0, lerp(-1.9, LL[2], u)];
};
// the next morning: he comes out of the house to the coop, Mike asleep by it
export const SLEEP_AT: V3 = [-3.5, 0, -3.25];
export const LM0 = W("al", 2) - 2, LM1 = W("encuentra") + 2;
export const lloydMorning = (f: number): V3 => {
  const u = smooth(clamp01((f - LM0) / (LM1 - LM0)));
  return [lerp(-5.3, -4.4, u), 0, lerp(-5.0, -3.25, u)];
};
export const PECK: V3 = [2.6, 0, 1.8];
export const CAL: V3 = [5.0, 1.75, -6.86];               // the calendar on the barn wall
export const DIAG: V3 = [8.7, 1.8, -6.86];               // the diagram poster on the barn wall

// ---------------- the sideshow (x 200), the road (x 500), the motel (x 700) and its room (x 720), the town (x 400) ----------------
export const TABLE: V3 = [200, 0.9, 0];
export const LF: V3 = [200.62, 0, -0.75];                // Lloyd behind the table
export const ROADX = 500;
export const T0 = W("lo", 4) - 6;
export const truckX = (f: number) => ROADX - 4 + 4.2 * ((f - T0) / FPS);
export const SIGN: V3 = [703.6, 3.9, -1.4];
export const DOOR: V3 = [702.4, 0, -4.9];
export const BEDM: V3 = [720.75, 0.56, -0.95];
export const LR: V3 = [719.85, 0, -0.45];
export const SUIT: V3 = [718.85, 0, 0.35];
export const STATUE: V3 = [400, 0, -10];
export const PED_H = 1.3;

const v = (a: V3, dx = 0, dy = 0, dz = 0): V3 => [a[0] + dx, a[1] + dy, a[2] + dz];
/** a tracking take: keys every 3 frames from fn(f, u) (u = 0..1 over the shot), all linear */
const trk = (a: number, b: number, fn: (f: number, u: number) => { pos: V3; look: V3; fov: number; roll?: number }, ins = false): Key[] => {
  const out: Key[] = [];
  for (let f = a; ; f = Math.min(b, f + 3)) { out.push({ f, ...fn(f, (f - a) / (b - a)), e: "lin", ins }); if (f >= b) break; }
  return out;
};
const ROLL = (u: number, r0: number, r1: number) => lerp(r0, r1, smoother(u));
const PERP: [number, number] = [-MDIR[1], MDIR[0]];

type Raw = { start: number; place: Place; enter?: Enter; dir?: number; wf?: number; keys: Key[] | ((a: number, b: number) => Key[]) };
const RAW: Raw[] = [
  // 1 · En 1945…: the hook. Low in front of the headless chicken strutting at us (the yard, world time after the hop)
  { start: 0, place: "granja", wf: 448, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const M = mikeP(f + 448), d = lerp(1.35, 1.05, u), a = lerp(0.95, 0.75, u), cx = MDIR[0] * Math.cos(a) + PERP[0] * Math.sin(a), cz = MDIR[1] * Math.cos(a) + PERP[1] * Math.sin(a);
    return { pos: [M[0] + cx * d, lerp(0.22, 0.3, u), M[2] + cz * d], look: v(M, 0, 0.22), fov: lerp(44, 38, u), roll: ROLL(u, -5, 4) };
  }, true) },
  // 2 · …un pollo perdió la cabeza: the camera circles him; the head lies by the block, Lloyd frozen behind
  { start: W("un"), place: "granja", enter: "whip", dir: 1, wf: 382, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const M = mikeP(f + 382), an = lerp(0.25, -0.45, smooth(u)), r = lerp(1.6, 1.35, u);
    return { pos: [M[0] + Math.sin(an) * r, lerp(0.7, 0.5, u), M[2] + Math.cos(an) * r], look: v(M, -0.08, 0.22), fov: lerp(44, 40, u), roll: ROLL(u, 4, -4) };
  }, true) },
  // 3 · …y siguió vivo dieciocho meses: the calendar on the barn wall, the pages fly
  { start: W("y", 2), place: "granja", enter: "flash", keys: [
    { f: W("y", 2), pos: v(CAL, 0.45, -0.15, 1.9), look: v(CAL, 0, -0.02), fov: 42, roll: -4, ins: true },
    { f: W("meses") + 4, pos: v(CAL, 0.12, -0.05, 1.45), look: v(CAL, 0, 0), fov: 40, roll: 3, ins: true },
    { f: W("colorado") - 1, pos: v(CAL, 0.08, -0.04, 1.38), look: v(CAL, 0, 0), fov: 39, roll: 4, e: "lin", ins: true },
  ] },
  // 4 · Colorado, Estados Unidos: crane up over the farm, red mesas behind
  { start: W("colorado"), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("colorado"), pos: [-5, 1.8, 13], look: [0.5, 1.8, -6], fov: 48, roll: 4 },
    { f: W("el") - 1, pos: [1.5, 8.5, 18], look: [1, 3.5, -22], fov: 46, roll: -3, e: "lin" },
  ] },
  // 5 · El granjero Lloyd Olsen sale a matar un pollo: he walks out to the block with the axe on his shoulder, tracked
  { start: W("el"), place: "granja", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const P = lloydWalk(f);
    return { pos: [P[0] + lerp(2.2, 1.7, u), lerp(1.45, 1.35, u), P[2] + lerp(2.9, 2.5, u)], look: [P[0] + 0.35, 1.05, P[2] - 0.1], fov: lerp(46, 42, u), roll: ROLL(u, 3, -4) };
  }) },
  // 6 · …un pollo para la cena: the chicken on the block, Lloyd behind it licks his lips
  { start: W("un", 2), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("un", 2), pos: [1.3, 1.1, 3.6], look: [-0.36, 0.95, 0.06], fov: 44, roll: -4 },
    { f: W("cena") + 4, pos: [0.85, 1.1, 3.15], look: [-0.36, 1.0, 0.06], fov: 42, roll: 3 },
    { f: W("le") - 1, pos: [0.8, 1.1, 3.08], look: [-0.36, 1.0, 0.06], fov: 41, roll: 4, e: "lin" },
  ] },
  // 7 · Le da un hachazo y la cabeza cae al suelo: one take, the swing, the head flies and lands
  { start: W("le"), place: "granja", enter: "flash", keys: [
    { f: W("le"), pos: [1.8, 1.3, 3.9], look: [-0.32, 1.0, 0.1], fov: 44, roll: 4 },
    { f: CHOP, pos: [1.3, 1.15, 3.4], look: [-0.3, 0.9, 0.15], fov: 43, roll: -4 },
    { f: HEAD_LAND + 2, pos: [1.0, 0.95, 3.4], look: [-0.3, 0.6, 0.45], fov: 44, roll: 3 },
    { f: W("pero") - 1, pos: [0.95, 0.93, 3.3], look: [-0.3, 0.58, 0.47], fov: 43, roll: 4, e: "lin" },
  ] },
  // 8 · Pero el pollo se levanta: low in front, the body stands up on the block; Lloyd jumps back
  { start: W("pero"), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("pero"), pos: [0.9, 0.95, 3.8], look: [-0.42, 0.9, 0.05], fov: 44, roll: -4 },
    { f: UP + 6, pos: [0.55, 0.98, 3.3], look: [-0.42, 0.92, 0.05], fov: 43, roll: 4 },
    { f: W("y", 4) - 1, pos: [0.5, 0.99, 3.22], look: [-0.42, 0.93, 0.05], fov: 42, roll: 5, e: "lin" },
  ] },
  // 9 · …y sigue caminando: he hops down and struts off, tracked from the side; Lloyd drops the axe behind
  { start: W("y", 4), place: "granja", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const M = mikeP(f);
    return { pos: [M[0] + lerp(0.6, 1.0, u), lerp(0.75, 0.62, u), M[2] + lerp(2.1, 1.8, u)], look: [M[0] - 0.08, 0.3, M[2]], fov: lerp(44, 40, u), roll: ROLL(u, -4, 4) };
  }) },
  // 10 · Al otro día Lloyd lo encuentra dormido: morning, he comes out of the house and finds him by the coop
  { start: W("al", 2), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("al", 2), pos: [-1.6, 1.5, 0.9], look: [-4.5, 1.0, -3.9], fov: 46, roll: 4 },
    { f: W("encuentra") + 4, pos: [-2.0, 1.35, 0.1], look: [-4.0, 0.8, -3.3], fov: 42, roll: -3 },
    { f: W("con") - 1, pos: [-2.05, 1.33, 0.0], look: [-3.98, 0.78, -3.3], fov: 41, roll: -4, e: "lin" },
  ] },
  // 11 · …con el cuello escondido bajo el ala: close on him asleep, the neck tucked under the wing, zzz
  { start: W("con"), place: "granja", enter: "flash", keys: [
    { f: W("con"), pos: v(SLEEP_AT, 0.75, 0.42, 1.05), look: v(SLEEP_AT, 0, 0.17), fov: 42, roll: 4, ins: true },
    { f: W("ala") + 3, pos: v(SLEEP_AT, 0.38, 0.32, 0.78), look: v(SLEEP_AT, 0, 0.16), fov: 40, roll: -3, ins: true },
    { f: W("el", 5) - 1, pos: v(SLEEP_AT, 0.34, 0.31, 0.74), look: v(SLEEP_AT, 0, 0.16), fov: 39, roll: -4, e: "lin", ins: true },
  ] },
  // 12 · El hacha no le había cortado el tronco del cerebro: the diagram on the barn wall, the axe line misses the stem
  { start: W("el", 5), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("el", 5), pos: v(DIAG, -0.6, -0.1, 4.4), look: v(DIAG, 0, -0.1), fov: 44, roll: -4, ins: true },
    { f: W("tronco") + 4, pos: v(DIAG, -0.15, 0, 3.75), look: v(DIAG, 0, -0.1), fov: 42, roll: 3, ins: true },
    { f: W("y", 5) - 1, pos: v(DIAG, -0.1, 0, 3.65), look: v(DIAG, 0, -0.1), fov: 41, roll: 4, e: "lin", ins: true },
  ] },
  // 13 · …y eso lo mantenía vivo: he pecks around the yard with the hens; low orbit
  { start: W("y", 5), place: "granja", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const an = lerp(-0.55, 0.0, smooth(u)), r = lerp(1.75, 1.45, u);
    return { pos: [PECK[0] + Math.sin(an) * r, lerp(0.55, 0.45, u), PECK[2] + Math.cos(an) * r], look: v(PECK, 0.05, 0.25), fov: lerp(44, 40, u), roll: ROLL(u, 4, -4) };
  }, true) },
  // 14 · Lo alimentan con un gotero directo por el cuello: on the block, the dropper over the neck, drops fall in
  { start: W("lo", 3), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("lo", 3), pos: [0.75, 1.15, 1.95], look: [-0.12, 0.92, 0.0], fov: 44, roll: -4, ins: true },
    { f: W("directo") + 4, pos: [0.42, 1.08, 1.45], look: [-0.06, 0.9, 0.0], fov: 41, roll: 3, ins: true },
    { f: W("le", 3) - 1, pos: [0.38, 1.07, 1.38], look: [-0.05, 0.9, 0.0], fov: 40, roll: 4, e: "lin", ins: true },
  ] },
  // 15 · Le ponen Mike: the name board lands on the block, Lloyd presents him
  { start: W("le", 3), place: "granja", enter: "flash", keys: [
    { f: W("le", 3), pos: [-0.9, 0.95, 3.0], look: [-0.05, 0.62, 0.15], fov: 44, roll: 4, ins: true },
    { f: W("mike") + 6, pos: [-0.6, 0.92, 2.55], look: [0.0, 0.6, 0.15], fov: 42, roll: -4, ins: true },
    { f: W("y", 6) - 1, pos: [-0.57, 0.92, 2.5], look: [0.0, 0.6, 0.15], fov: 41, roll: -5, e: "lin", ins: true },
  ] },
  // 16 · Y Mike se vuelve famoso: the sideshow table, flashbulbs, the newspaper slams into frame
  { start: W("y", 6), place: "feria", enter: "whip", dir: -1, keys: [
    { f: W("y", 6), pos: [198.2, 1.35, 3.6], look: [200.1, 1.2, 0.0], fov: 46, roll: -4 },
    { f: W("famoso") + 4, pos: [198.9, 1.3, 2.9], look: [200.1, 1.15, 0.0], fov: 43, roll: 3 },
    { f: W("lo", 4) - 1, pos: [199.0, 1.3, 2.8], look: [200.1, 1.15, 0.0], fov: 42, roll: 4, e: "lin" },
  ] },
  // 17 · …lo llevan de gira por todo el país: the pickup with his cage and banner on the desert road, tracked
  { start: W("lo", 4), place: "camino", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const X = truckX(f);
    return { pos: [X + lerp(-1.6, 1.0, u), lerp(1.4, 1.8, u), lerp(7.4, 6.6, u)], look: [X + 0.4, 1.15, 0], fov: lerp(46, 42, u), roll: ROLL(u, -4, 4) };
  }) },
  // 18 · …y la gente paga por verlo: the queue at the table, a coin flies to Lloyd
  { start: W("y", 7), place: "feria", enter: "whip", dir: 1, keys: [
    { f: W("y", 7), pos: [199.0, 1.55, 5.0], look: [201.0, 1.15, 0.25], fov: 46, roll: 4 },
    { f: W("verlo") + 4, pos: [199.4, 1.48, 4.4], look: [201.0, 1.15, 0.25], fov: 44, roll: -3 },
    { f: W("llega") - 1, pos: [199.45, 1.47, 4.3], look: [201.0, 1.15, 0.25], fov: 43, roll: -4, e: "lin" },
  ] },
  // 19 · Llega a ganar miles de dólares al mes: Lloyd laughing under a rain of bills
  { start: W("llega"), place: "feria", enter: "flash", keys: [
    { f: W("llega"), pos: [201.4, 1.3, 2.6], look: [200.5, 1.3, -0.5], fov: 46, roll: -4 },
    { f: W("dolares") + 4, pos: [201.0, 1.45, 1.9], look: [200.55, 1.4, -0.6], fov: 43, roll: 4 },
    { f: W("pero", 2) - 1, pos: [200.97, 1.47, 1.82], look: [200.56, 1.41, -0.6], fov: 42, roll: 5, e: "lin" },
  ] },
  // 20 · Pero una noche, en un motel: night, the neon sign, the camera comes down to a lit door
  { start: W("pero", 2), place: "motel", enter: "whip", dir: -1, keys: [
    { f: W("pero", 2), pos: [707.5, 4.8, 9.5], look: v(SIGN, 0, -0.3), fov: 46, roll: 4 },
    { f: W("motel") + 3, pos: [705.6, 2.8, 7.6], look: [703.2, 2.4, -2.2], fov: 46, roll: -3 },
    { f: W("mike", 3) - 1, pos: [705.4, 2.7, 7.3], look: [703.1, 2.3, -2.4], fov: 45, roll: -4, e: "lin" },
  ] },
  // 21 · Mike se empieza a ahogar: in the room, he flaps and gasps on the bed, Lloyd panics
  { start: W("mike", 3), place: "cuarto", enter: "flash", keys: [
    { f: W("mike", 3), pos: [720.7, 1.4, 3.7], look: [720.3, 0.95, -0.7], fov: 46, roll: -4 },
    { f: W("ahogar") + 3, pos: [720.45, 1.28, 3.05], look: [720.3, 0.93, -0.7], fov: 44, roll: 4 },
    { f: W("la", 5) - 1, pos: [720.43, 1.27, 3.0], look: [720.3, 0.93, -0.7], fov: 43, roll: 5, e: "lin" },
  ] },
  // 22 · La jeringa con la que le limpiaban la garganta…: Lloyd turns the suitcase inside out, clothes fly
  { start: W("la", 5), place: "cuarto", enter: "whip", dir: 1, keys: [
    { f: W("la", 5), pos: [719.9, 1.45, 3.6], look: [718.6, 0.8, 0.1], fov: 46, roll: 4 },
    { f: W("garganta") + 4, pos: [719.55, 1.3, 3.0], look: [718.6, 0.78, 0.15], fov: 44, roll: -3 },
    { f: W("la", 8) - 1, pos: [719.52, 1.29, 2.95], look: [718.6, 0.78, 0.15], fov: 43, roll: -4, e: "lin" },
  ] },
  // 23 · …la habían olvidado en el último show: the empty sideshow table at night, the syringe alone under the light
  { start: W("la", 8), place: "feria", enter: "flash", keys: [
    { f: W("la", 8), pos: [201.2, 1.45, 1.9], look: v(TABLE, 0.05, 0.05, 0.05), fov: 44, roll: -4, ins: true },
    { f: W("show") + 4, pos: [200.5, 1.15, 0.95], look: v(TABLE, 0.05, 0.04, 0.05), fov: 40, roll: 3, ins: true },
    { f: W("sobrevivio") - 1, pos: [200.46, 1.13, 0.9], look: v(TABLE, 0.05, 0.04, 0.05), fov: 39, roll: 4, e: "lin", ins: true },
  ] },
  // 24 · Sobrevivió a un hachazo, pero no a un olvido: dusk at the farm, the axe in the block, one white feather falls
  { start: W("sobrevivio"), place: "granja", enter: "whip", dir: -1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const an = lerp(0.85, -0.25, smooth(u)), r = lerp(2.6, 1.9, smooth(u));
    return { pos: [Math.sin(an) * r, lerp(1.0, 0.8, u), Math.cos(an) * r], look: [0, lerp(0.75, 0.6, u), 0], fov: lerp(44, 40, u), roll: ROLL(u, -4, 4) };
  }) },
  // 25 · Y hoy su pueblo le hace un festival cada año: golden light, the street with bunting, crane up to the banner
  { start: W("y", 8), place: "pueblo", enter: "flash", keys: [
    { f: W("y", 8), pos: [400.6, 1.3, 12.5], look: [400, 2.2, -4], fov: 48, roll: -4 },
    { f: W("festival") + 4, pos: [400.3, 2.4, 9.0], look: [400, 3.8, -4], fov: 46, roll: 3 },
    { f: W("en", 4) - 1, pos: [400.25, 2.55, 8.6], look: [400, 3.9, -4], fov: 45, roll: 4, e: "lin" },
  ] },
  // 26 · …en honor al pollo sin cabeza: his statue, push in and arc to the end
  { start: W("en", 4), place: "pueblo", enter: "whip", dir: 1, keys: [
    { f: W("en", 4), pos: [402.6, 2.4, -2.4], look: v(STATUE, 0, 1.75), fov: 46, roll: 4 },
    { f: W("cabeza", 3) + 4, pos: [401.0, 2.75, -4.0], look: v(STATUE, 0, 1.85), fov: 45, roll: -3 },
    { t: 1, pos: [400.8, 2.8, -4.3], look: v(STATUE, 0, 1.87), fov: 44, roll: -6, e: "lin" },
  ] },
];
// ---- framing guard: no key frames narrower than MINW metres at its look point (props/inserts exempt) ----
const MINW = 1.05, ASPECT = 9 / 16;
const guard = (k: Key): Key => {
  if (k.ins) return k;
  const d = Math.hypot(k.pos[0] - k.look[0], k.pos[1] - k.look[1], k.pos[2] - k.look[2]);
  const need = MINW / (2 * Math.tan((k.fov * Math.PI) / 360) * ASPECT);
  if (d >= need) return k;
  const q = need / d;
  return { ...k, pos: [k.look[0] + (k.pos[0] - k.look[0]) * q, k.look[1] + (k.pos[1] - k.look[1]) * q, k.look[2] + (k.pos[2] - k.look[2]) * q] };
};
export const XFADE = 6;
export const SHOTS: ShotDef[] = RAW.map((r, i) => {
  const nx = RAW[i + 1];
  const a = r.start, b = nx ? nx.start + (nx.enter === "glide" ? XFADE : 0) : TOTAL;
  const keys = typeof r.keys === "function" ? r.keys(a, b) : r.keys;
  return { id: i + 1, a, b, place: r.place, keys: keys.map(guard), enter: r.enter ?? "flash", dir: r.dir ?? 1, wf: r.wf ?? 0 };
});
const EASE: Record<Ease, (u: number) => number> = { s: smoother, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), lin: (u) => u };
const EASE_D: Record<Ease, (u: number) => number> = { s: (u) => 30 * u * u * (1 - u) * (1 - u), in: (u) => 2 * u, out: (u) => 2 * (1 - u), lin: () => 1 };
const WHIP = 6, WHIP_A = 0.55;
const yawAbout = (pos: V3, look: V3, a: number): V3 => {
  const x = look[0] - pos[0], z = look[2] - pos[2], c = Math.cos(a), s = Math.sin(a);
  return [pos[0] + x * c - z * s, look[1], pos[2] + x * s + z * c];
};
const whipYaw = (id: number, f: number) => {
  const S = SHOTS[id - 1], N = SHOTS[id];
  let a = 0;
  if (N && N.enter === "whip" && f > N.a - WHIP) a += N.dir * WHIP_A * clamp01((f - (N.a - WHIP)) / WHIP) ** 3;
  if (S.enter === "whip" && f < S.a + WHIP) a -= S.dir * WHIP_A * (1 - clamp01((f - S.a) / WHIP)) ** 3;
  return a;
};
const baseCam = (id: number, f: number): { pos: V3; look: V3; fov: number; roll: number } => {
  const S = SHOTS[id - 1], k = S.keys, len = S.b - S.a - (SHOTS[id]?.enter === "glide" ? XFADE : 0);
  const at = (q: Key) => q.f ?? S.a + (q.t ?? 0) * len, R = (q: Key) => q.roll ?? 0;
  if (f <= at(k[0])) return { pos: k[0].pos, look: k[0].look, fov: k[0].fov, roll: R(k[0]) };
  for (let i = 1; i < k.length; i++) if (f <= at(k[i])) {
    const u = (f - at(k[i - 1])) / (at(k[i]) - at(k[i - 1])), t = EASE[k[i].e ?? "s"](u);
    return { pos: lerp3(k[i - 1].pos, k[i].pos, t), look: lerp3(k[i - 1].look, k[i].look, t), fov: lerp(k[i - 1].fov, k[i].fov, t), roll: lerp(R(k[i - 1]), R(k[i]), t) };
  }
  const l = k[k.length - 1], p = k[k.length - 2], e = l.e ?? "s";
  if (!p || e === "s" || e === "out") return { pos: l.pos, look: l.look, fov: l.fov, roll: R(l) };
  const vv = EASE_D[e](1) * (f - at(l)) / (at(l) - at(p));
  return { pos: lerp3(l.pos, lerp3(p.pos, l.pos, 1 + vv), 1), look: lerp3(l.look, lerp3(p.look, l.look, 1 + vv), 1), fov: l.fov + (l.fov - p.fov) * vv, roll: R(l) + (R(l) - R(p)) * vv };
};
export const camAt = (id: number, f: number) => {
  const c = baseCam(id, f), w = whipYaw(id, f);
  return w ? { ...c, look: yawAbout(c.pos, c.look, w) } : c;
};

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
export const transFx = (f: number) => {
  let flash = 0, blur = 0;
  for (let i = 1; i < SHOTS.length; i++) {
    const S = SHOTS[i], d = f - S.a;
    if (S.enter === "flash") flash = Math.max(flash, [0, 0.55, 1, 0.75, 0.45, 0.2][d + 2] ?? 0);
    if (S.enter === "whip" && d >= -WHIP && d < WHIP) blur = Math.max(blur, 70 * (d < 0 ? ((d + WHIP) / WHIP) ** 2 : (1 - d / WHIP) ** 2));
  }
  return { flash, blur };
};

/** world time of the shot (the hook replays the yard) */
export const worldF = (id: number, f: number) => f + SHOTS[id - 1].wf;

export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  const wf = worldF(id, f);
  switch (id) {
    case 4: case 17: case 20: case 25: return { cInf: 0.5 };
    case 1: case 2: case 9: return { cInf: 3, focus: v(mikeP(wf), 0, 0.25) };
    case 3: return { cInf: 3, focus: CAL };
    case 12: return { cInf: 3, focus: DIAG };
    case 11: return { cInf: 3, focus: v(SLEEP_AT, 0, 0.17) };
    case 13: return { cInf: 3, focus: v(PECK, 0, 0.25) };
    case 23: return { cInf: 3, focus: TABLE };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: 4, b: W("un") - 3, label: "1945", sub: "", col: "#ffffff" },
  { a: W("dieciocho") - 1, b: W("colorado") - 3, label: "18 meses", sub: "sin cabeza", col: "#ffd23f" },
  { a: W("colorado") + 3, b: W("el") - 3, label: "Fruita, Colorado", sub: "Estados Unidos", col: "#ffffff" },
  { a: W("lloyd") - 1, b: W("un", 2) - 3, label: "Lloyd Olsen", sub: "granjero", col: "#ffd23f" },
  { a: W("al", 2) + 2, b: W("con") - 3, label: "Al otro día", sub: "", col: "#ffffff" },
  { a: W("tronco") - 1, b: W("y", 5) - 3, label: "Tronco cerebral", sub: "intacto", col: "#7dff9a" },
  { a: W("mike") - 1, b: W("y", 6) - 3, label: "Mike", sub: "«el pollo milagro»", col: "#ffd23f" },
  { a: W("miles") - 2, b: W("pero", 2) - 3, label: "$4.500 al mes", sub: "en plena gira", col: "#7dff9a" },
  { a: W("motel") - 1, b: W("mike", 3) - 3, label: "Phoenix, 1947", sub: "Arizona", col: "#ffffff" },
  { a: W("honor") - 1, b: TOTAL, label: "Mike", sub: "el pollo sin cabeza", col: "#ffd23f" },
];

// ---- impact shake ----
const HITS = [{ f: CHOP, a: 11, n: 9 }, { f: HEAD_LAND + 1, a: 4, n: 5 }, { f: UP + 1, a: 6, n: 7 }, { f: W("famoso") + 1, a: 6, n: 7 },
  { f: W("ahogar") + 1, a: 5, n: 7 }, { f: W("olvidado") + 1, a: 4, n: 6 }, { f: W("olvido") + 1, a: 8, n: 8 }, { f: W("cabeza", 3) + 1, a: 6, n: 8 }];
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

// ---- light arc: a bright farm day, morning for the discovery, the road at noon, night at the motel, dusk and gold to close ----
export type Time = "morning" | "day" | "lab" | "golden" | "night";
const TIMES: Time[] = ["day", "day", "day", "day", "day", "day", "day", "day", "day", "morning", "morning", "day", "day", "day", "day",
  "day", "day", "day", "day", "night", "lab", "lab", "night", "golden", "golden", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
