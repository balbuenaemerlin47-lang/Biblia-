// «Ganó estando muerto» (~47 s, Frank Hayes, Belmont Park 1923). Same grammar as «Llovió carne»: one idea = one
// continuous take of ~1.2-2.4 s, the camera never stops (every last key is linear), punches and roll on the beats.
// Tracking shots are built from the race itself: `trk` samples the subject every 3 frames with linear keys.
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
export type Place = "pista" | "establo" | "camino" | "cuesta";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number; wf: number };

// ---------------- the race (world frames) ----------------
// The straight runs along +x; Sweet Kiss in the lane nearest the infield (z = SKZ), the rivals further out. The grandstand
// faces the track from z < -12. Start at x = 0, two brush hurdles, the finish post at FIN.
export const SKZ = 1.2, RIVZ = [-0.5, -2.1, -3.7];
export const F0 = W("arranca");                 // the start
export const FINF = W("meta") + 3;              // Sweet Kiss on the line
export const SLUMP = 650;                       // his heart stops (he folds over the saddle)
const g = (u: number) => (u <= 0 ? 0 : u - 8 * (1 - Math.exp(-u / 8)));
const baseX = (wf: number) => 0.5 * g(wf - F0);
const s0 = (wf: number) => smooth((wf - F0) / 30);
const rawSK = (wf: number) => baseX(wf) - 2.5 * s0(wf) + 6.5 * smooth((wf - 648) / 36);
export const FIN = rawSK(FINF);
const RIVO = [0.9, 0.2, -0.6];
const rawRiv = (i: number, wf: number) => baseX(wf) + RIVO[i] * s0(wf) + 0.25 * Math.sin(wf * 0.07 + i * 2) * s0(wf);
/** Sweet Kiss: after the line he slows and stops by himself ~11 m on */
export const skX = (wf: number) => (wf <= FINF ? rawSK(wf) : FIN + 0.5 * 22 * (1 - Math.exp(-(wf - FINF) / 22)));
export const rivX = (i: number, wf: number) => (wf <= FINF ? rawRiv(i, wf) : rawRiv(i, FINF) + 0.5 * 70 * (1 - Math.exp(-(wf - FINF) / 70)));
export const HUR = [rawSK(W("valla")), rawSK(W("segunda"))];
/** height of a horse over the hurdles at track position x, and its pitch (deg, nose up +) */
export const jumpAt = (x: number) => {
  for (const h of HUR) { const d = (x - h) / 2.3; if (Math.abs(d) < 1) return { y: 1.0 * (1 - d * d), pitch: -13 * d }; }
  return { y: 0, pitch: 0 };
};
export const SKSTOP = skX(FINF + 200);
export const HS = 1.3; // horse card scale
/** Frank's head on the galloping horse (world, approx.) */
export const frankHead = (wf: number): V3 => [skX(wf), 2.43 + jumpAt(skX(wf)).y, SKZ];
const SKF = (wf: number): V3 => [skX(wf), 0, SKZ];

// the people who run to him, the fall
export const RUN0 = W("corren") - 3;
export const TOUCH = W("tocan") - 1;
export const FALL0 = W("y", 3) + 3, FALL1 = W("caballo", 2) - 3;
export const OWNER_AT: V3 = [SKSTOP - 0.62, 0, 2.15];
export const FRANK_DOWN: V3 = [SKSTOP + 0.75, 0.32, 2.45];

// ---------------- the other sets ----------------
// The stable at x 300 (an aisle along z, stalls on both sides, Sweet Kiss's stall on the right at STALL). The scale is
// at SCALE. The country road for the sweat run at x 500. The hill road for the car at x 700 (descends toward +x).
export const STALL = { x: 301.15, z: -1.0 };
export const SCALE = { x: 296.0, z: 1.2 };
export const BOARD = { x: 44, y: 2.6, z: -9.2 };
export const BELL = { x: -2.2, y: 3.05, z: 3.9 };
export const ROAD = { x: 500, z: 0 };
export const HILL = { x0: 668, x1: 742, h: 7.4 };
export const hillY = (x: number) => (x <= HILL.x0 ? HILL.h : x >= HILL.x1 ? 0 : (HILL.h * (HILL.x1 - x)) / (HILL.x1 - HILL.x0));
export const SLOPE = Math.atan(HILL.h / (HILL.x1 - HILL.x0));
export const CAR0 = W("como") - 2;
export const OFF = W("apague") + 2;
export const carX = (f: number) => { const t = Math.max(0, (f - CAR0) / FPS); return 676 + 3.2 * t + 0.55 * t * t; };
export const carAt = (f: number): V3 => [carX(f), hillY(carX(f)), 0.6];

// Frank in the stable: walks down the aisle toward the camera with the bucket, puts it down at the stall
export const WALK0 = W("frank") - 2, WALK1 = W("cuidaba") + 2, DROP = W("caballos") - 6;
export const frankStable = (f: number): V3 => {
  // ~1.9 m/s with a short ease at both ends (no slow-motion drift)
  const n = WALK1 - WALK0, e = 6, q = clamp01((f - WALK0) / n), k = e / n;
  const u = q < k ? (q * q) / (2 * k * (1 - k)) : q > 1 - k ? 1 - ((1 - q) * (1 - q)) / (2 * k * (1 - k)) : (q - k / 2) / (1 - k);
  return [lerp(297.85, 300.85, u), 0, 0.15];
};
export const OPP = W("oportunidad") + 2; // the puff: he is in silks
export const STEP = W("peso") - 4;       // he steps on the scale
export const RUNR = (f: number): V3 => [ROAD.x - 6 + 3.6 * ((f - W("corriendo") + 6) / FPS), 0, ROAD.z];

const v = (a: V3, dx = 0, dy = 0, dz = 0): V3 => [a[0] + dx, a[1] + dy, a[2] + dz];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** a tracking take: keys every 3 frames from fn(f, u) (u = 0..1 over the shot), all linear */
const trk = (a: number, b: number, fn: (f: number, u: number) => { pos: V3; look: V3; fov: number; roll?: number }, ins = false): Key[] => {
  const out: Key[] = [];
  for (let f = a; ; f = Math.min(b, f + 3)) { out.push({ f, ...fn(f, (f - a) / (b - a)), e: "lin", ins }); if (f >= b) break; }
  return out;
};
const ROLL = (u: number, r0: number, r1: number) => lerp(r0, r1, smoother(u));

type Raw = { start: number; place: Place; enter?: Enter; dir?: number; wf?: number; keys: Key[] | ((a: number, b: number) => Key[]) };
const RAW: Raw[] = [
  // 1 · En 1923…: the hook. Low by the second hurdle, the pack jumps toward us (world time of the race)
  { start: 0, place: "pista", wf: 600, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f + 600);
    return { pos: [x + lerp(8.5, 5.0, u), lerp(0.6, 1.2, u), lerp(5.8, 5.2, u)], look: [x - 0.3, 1.9 + jumpAt(x).y * 0.5, SKZ - 0.8], fov: lerp(46, 42, u), roll: ROLL(u, -5, 4) };
  }) },
  // 2 · …un hombre ganó la primera carrera de su vida: alongside him, he passes them all and crosses the line
  { start: W("un"), place: "pista", enter: "whip", dir: 1, wf: 600, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f + 600);
    return { pos: [x + lerp(2.4, 0.6, u), lerp(2.6, 2.4, u), SKZ + lerp(6.4, 4.6, u)], look: [x + 0.3, lerp(2.0, 2.2, u) + jumpAt(x).y * 0.6, SKZ], fov: lerp(44, 38, u), roll: ROLL(u, 4, -4) };
  }) },
  // 3 · …y nunca se enteró: close on his face, eyes shut, the horse slowing
  { start: W("y"), place: "pista", enter: "flash", wf: 600, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const H = frankHead(f + 600);
    return { pos: v(H, lerp(2.0, 1.4, u), lerp(0.3, 0.15, u), lerp(4.0, 3.1, u)), look: v(H, 0.15, -0.25), fov: lerp(40, 34, u), roll: ROLL(u, -4, 5) };
  }) },
  // 4 · Nueva York, hipódromo de Belmont: crane over the grandstand and the straight
  { start: W("nueva"), place: "pista", enter: "whip", dir: -1, keys: [
    { f: W("nueva"), pos: [8, 18, 42], look: [52, 3, -12], fov: 50, roll: 4 },
    { f: W("frank") - 1, pos: [26, 11, 30], look: [58, 3, -14], fov: 44, roll: -3, e: "lin" },
  ] },
  // 5 · Frank Hayes no era jinete, cuidaba caballos: the shed row, he walks to us with a bucket and puts it down
  { start: W("frank"), place: "establo", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const P = frankStable(f);
    return { pos: [P[0] + lerp(3.6, 2.5, u), lerp(1.7, 1.55, u), P[2] + lerp(2.6, 2.3, u)], look: [P[0] + 0.3, 1.3, P[2] - 0.25], fov: lerp(44, 40, u), roll: ROLL(u, 3, -4) };
  }) },
  // 6 · Pero esa tarde le dieron su oportunidad: the owner points at him, puff, he is in silks, he jumps
  { start: W("pero"), place: "establo", enter: "whip", dir: 1, keys: [
    { f: W("pero"), pos: [299.8, 1.6, 5.8], look: [300.45, 1.4, 0.4], fov: 46, roll: -4 },
    { f: OPP + 4, pos: [300.15, 1.6, 5.1], look: [300.45, 1.45, 0.4], fov: 44, roll: 4 },
    { f: W("montar") - 1, pos: [300.2, 1.62, 4.95], look: [300.47, 1.47, 0.4], fov: 43, roll: 5, e: "lin" },
  ] },
  // 7 · montar a Sweet Kiss: on the horse at the start, the camera arcs from his front to his side
  { start: W("montar"), place: "pista", enter: "flash", keys: [
    { f: W("montar"), pos: [5.2, 1.6, 4.8], look: [0.2, 2.0, SKZ], fov: 44, roll: 4 },
    { f: W("kiss") + 4, pos: [1.6, 2.0, 6.0], look: [-0.1, 2.15, SKZ], fov: 40, roll: -3 },
    { f: W("un", 2) - 1, pos: [0.9, 2.05, 6.1], look: [-0.15, 2.17, SKZ], fov: 39, roll: -4, e: "lin" },
  ] },
  // 8 · …un caballo por el que nadie apostaba: the betting board, «20 a 1», punch
  { start: W("un", 2), place: "pista", enter: "whip", dir: -1, keys: [
    { f: W("un", 2), pos: [BOARD.x - 1.2, 1.8, BOARD.z + 7.4], look: [BOARD.x, BOARD.y - 0.3, BOARD.z], fov: 48, roll: -4, ins: true },
    { f: W("nadie") + 2, pos: [BOARD.x + 0.2, 2.0, BOARD.z + 6.0], look: [BOARD.x + 0.1, BOARD.y - 0.35, BOARD.z], fov: 44, roll: 3, ins: true },
    { f: W("para") - 1, pos: [BOARD.x + 0.25, 2.05, BOARD.z + 5.7], look: [BOARD.x + 0.12, BOARD.y - 0.35, BOARD.z], fov: 43, roll: 4, e: "lin", ins: true },
  ] },
  // 9 · Para dar el peso, Frank pasó días casi sin comer: he steps on the scale, the needle, his stomach growls
  { start: W("para"), place: "establo", enter: "flash", keys: [
    { f: W("para"), pos: [SCALE.x + 2.2, 1.7, SCALE.z + 4.0], look: [SCALE.x + 0.1, 1.6, SCALE.z], fov: 46, roll: 4 },
    { f: W("dias") + 4, pos: [SCALE.x + 1.1, 1.75, SCALE.z + 3.1], look: [SCALE.x + 0.15, 1.65, SCALE.z], fov: 40, roll: -3 },
    { f: W("corriendo") - 1, pos: [SCALE.x + 0.5, 1.6, SCALE.z + 2.9], look: [SCALE.x + 0.15, 1.45, SCALE.z], fov: 38, roll: -5, e: "lin" },
  ] },
  // 10 · …corriendo envuelto en ropa para sudar: the road at dawn, tracked from the side, sweat flying
  { start: W("corriendo"), place: "camino", enter: "whip", dir: 1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const P = RUNR(f);
    return { pos: [P[0] + lerp(-1.6, 1.0, u), lerp(1.2, 1.5, u), lerp(4.4, 3.7, u)], look: [P[0] + 0.25, 1.35, 0], fov: lerp(42, 38, u), roll: ROLL(u, -4, 4) };
  }) },
  // 11 · Suena la campana: under the bell, it swings and rings
  { start: W("suena"), place: "pista", enter: "flash", keys: [
    { f: W("suena"), pos: [BELL.x + 1.6, 2.2, BELL.z + 2.4], look: [BELL.x, BELL.y, BELL.z], fov: 46, roll: -5, ins: true },
    { f: W("campana") + 4, pos: [BELL.x + 0.7, 2.5, BELL.z + 1.6], look: [BELL.x, BELL.y - 0.05, BELL.z], fov: 40, roll: 4, ins: true },
    { f: W("sweet", 2) - 1, pos: [BELL.x + 0.6, 2.55, BELL.z + 1.5], look: [BELL.x, BELL.y - 0.05, BELL.z], fov: 39, roll: 5, e: "lin", ins: true },
  ] },
  // 12 · Sweet Kiss arranca: low, the pack bursts out of the start at us
  { start: W("sweet", 2), place: "pista", enter: "whip", dir: -1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f);
    return { pos: [x + lerp(9, 6.5, u), lerp(0.5, 0.9, u), lerp(4.6, 4.0, u)], look: [x - 0.4, 1.6, -0.6], fov: lerp(44, 42, u), roll: ROLL(u, 5, -3) };
  }) },
  // 13 · salta la primera valla, la segunda: one take alongside the pack over both hurdles
  { start: W("salta"), place: "pista", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f);
    return { pos: [x + lerp(2.5, 3.5, u), lerp(2.8, 2.5, u), lerp(9.2, 8.6, u)], look: [x + 1.2, 1.5, -1.0], fov: lerp(46, 44, u), roll: ROLL(u, -4, 4) };
  }) },
  // 14 · …y los pasa a todos: high beside the pack, he comes through from the back to the front
  { start: W("y", 2), place: "pista", enter: "whip", dir: 1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = baseX(f);
    return { pos: [x + lerp(5, 3.5, u), lerp(2.8, 2.2, u), lerp(9.0, 7.6, u)], look: [x + 0.6, 1.5, -1.0], fov: lerp(46, 42, u), roll: ROLL(u, 4, -4) };
  }) },
  // 15 · Cruza la meta primero: low by the finish post, the camera swings with him as he crosses first
  { start: W("cruza"), place: "pista", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f);
    return { pos: [FIN + lerp(1.4, 2.4, u), lerp(0.8, 1.0, u), lerp(7.6, 6.4, u)], look: [x + 0.4, 1.9, SKZ - 0.3], fov: lerp(46, 42, u), roll: ROLL(u, -4, 4) };
  }) },
  // 16 · ¡Ganó!: the grandstand explodes, hats in the air
  { start: W("gano", 2), place: "pista", enter: "flash", keys: [
    { f: W("gano", 2), pos: [FIN + 2, 1.6, -4.5], look: [FIN + 2, 3.2, -16], fov: 50, roll: 5 },
    { f: W("corren") - 1, pos: [FIN + 2.6, 1.55, -5.8], look: [FIN + 2.4, 3.1, -16], fov: 44, roll: -4, e: "lin" },
  ] },
  // 17 · Corren a felicitarlo: from the track behind the horse, the owner and two stewards run in toward us
  { start: W("corren"), place: "pista", enter: "whip", dir: -1, keys: [
    { f: W("corren"), pos: [SKSTOP + 3.4, 1.95, -2.0], look: [SKSTOP - 2.2, 1.4, 6.4], fov: 48, roll: 4 },
    { f: W("felicitarlo") + 8, pos: [SKSTOP + 2.8, 1.9, -1.4], look: [SKSTOP - 1.2, 1.45, 3.6], fov: 46, roll: -3 },
    { f: W("lo") - 1, pos: [SKSTOP + 2.6, 1.88, -1.2], look: [SKSTOP - 1.0, 1.47, 3.1], fov: 45, roll: -4, e: "lin" },
  ] },
  // 18 · Lo tocan, y Frank se cae del caballo: one take, she touches his boot, he slides off and hits the ground
  { start: W("lo"), place: "pista", enter: "flash", keys: [
    { f: W("lo"), pos: [SKSTOP - 1.6, 1.9, 7.6], look: [SKSTOP - 0.3, 1.75, 1.6], fov: 46, roll: -3 },
    { f: FALL0, pos: [SKSTOP - 1.2, 1.8, 6.8], look: [SKSTOP - 0.25, 1.6, 1.8], fov: 44, roll: 3 },
    { f: FALL1 + 3, pos: [SKSTOP - 0.3, 1.5, 6.6], look: [SKSTOP + 0.7, 0.85, 2.2], fov: 44, roll: -4 },
    { f: W("estaba") - 1, pos: [SKSTOP - 0.25, 1.45, 6.4], look: [SKSTOP + 0.72, 0.8, 2.2], fov: 43, roll: -5, e: "lin" },
  ] },
  // 19 · Estaba muerto: from above, on him lying there; punch
  { start: W("estaba"), place: "pista", enter: "flash", keys: [
    { f: W("estaba"), pos: v(FRANK_DOWN, 0.5, 4.6, 2.6), look: v(FRANK_DOWN, 0.0, 0.1), fov: 46, roll: 6 },
    { f: W("muerto") + 3, pos: v(FRANK_DOWN, 0.35, 3.7, 2.0), look: v(FRANK_DOWN, 0.0, 0.1), fov: 42, roll: -3 },
    { f: W("fijate") - 1, pos: v(FRANK_DOWN, 0.33, 3.6, 1.95), look: v(FRANK_DOWN, 0.0, 0.1), fov: 41, roll: -4, e: "lin" },
  ] },
  // 20 · Fíjate, el corazón le falló a mitad de la carrera: back in the race, close on his chest, the heart stops
  { start: W("fijate"), place: "pista", enter: "whip", dir: 1, wf: -235, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const H = frankHead(f - 235);
    return { pos: v(H, lerp(1.6, 0.8, u), lerp(-0.2, -0.35, u), lerp(4.2, 3.2, u)), look: v(H, 0.15, -0.45), fov: lerp(42, 36, u), roll: ROLL(u, -4, 4) };
  }) },
  // 21 · …pero se quedó doblado sobre la silla: the camera circles him, folded over the saddle
  { start: W("pero", 2), place: "pista", enter: "flash", wf: -260, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const H = frankHead(f - 260), an = lerp(0.95, -0.35, smooth(u));
    return { pos: v(H, Math.sin(an) * 4.2, lerp(0.6, 0.2, u), Math.cos(an) * 4.2), look: v(H, 0.2, -0.45), fov: lerp(42, 38, u), roll: ROLL(u, 4, -4) };
  }) },
  // 22 · Y el caballo, sin nadie que lo frenara: low in front, he gallops at us with Frank folded over him
  { start: W("y", 4), place: "pista", enter: "whip", dir: -1, wf: -330, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f - 330);
    return { pos: [x + lerp(9, 6.4, u), lerp(0.6, 0.9, u), SKZ + lerp(2.6, 1.6, u)], look: [x, 1.9, SKZ - 0.2], fov: lerp(40, 38, u), roll: ROLL(u, -5, 3) };
  }) },
  // 23 · …siguió corriendo solo: high, tracking along the straight
  { start: W("siguio"), place: "pista", enter: "flash", wf: -350, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f - 350);
    return { pos: [x + lerp(-3, 1, u), lerp(7.5, 6.0, u), lerp(12, 10, u)], look: [x + 1.5, 1.4, SKZ - 0.5], fov: lerp(44, 40, u), roll: ROLL(u, 4, -3) };
  }) },
  // 24 · …como un carro que sigue bajando la cuesta: a 1920s car rolling down a hill road, tracked
  { start: W("como"), place: "cuesta", enter: "whip", dir: 1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const C = carAt(f);
    return { pos: [C[0] + lerp(-2.5, 1.2, u), C[1] + lerp(2.4, 1.6, u), lerp(7.6, 6.2, u)], look: [C[0] + 0.6, C[1] + 1.0, 0.4], fov: lerp(44, 40, u), roll: ROLL(u, -4, 4) };
  }) },
  // 25 · …aunque se le apague el motor: ahead of the car, looking back, the last puff, it keeps rolling
  { start: W("cuesta"), place: "cuesta", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const C = carAt(f);
    return { pos: [C[0] + lerp(4.2, 3.0, u), C[1] + lerp(0.6, 0.9, u), lerp(4.4, 3.6, u)], look: [C[0] - 0.2, C[1] + 1.0, 0.5], fov: lerp(42, 36, u), roll: ROLL(u, 4, -4) };
  }) },
  // 26 · Es el único jinete de la historia: golden light, crane over the line as he crosses
  { start: W("es"), place: "pista", enter: "whip", dir: -1, wf: -470, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const x = skX(f - 470);
    return { pos: [FIN + lerp(-6, 2, u), lerp(2.0, 6.5, u), lerp(9.5, 12, u)], look: [x + 0.5, 1.8, SKZ - 0.5], fov: lerp(44, 46, u), roll: ROLL(u, 4, -3) };
  }) },
  // 27 · …que ganó una carrera estando muerto: close beside him, the push in to his face
  { start: W("que", 4), place: "pista", enter: "flash", wf: -560, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const H = frankHead(f - 560);
    return { pos: v(H, lerp(2.6, 1.2, smooth(u)), lerp(0.1, 0.05, u), lerp(5.0, 2.6, smooth(u))), look: v(H, 0.15, -0.2), fov: lerp(42, 34, u), roll: ROLL(u, -4, 5) };
  }) },
  // 28 · Y a ese caballo nunca más lo montó nadie: dusk, alone in the paddock, the saddle on the fence; orbit
  { start: W("y", 5), place: "pista", enter: "whip", dir: 1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const an = lerp(-0.9, 0.5, smooth(u)), c: V3 = [130, 1.4, 14];
    return { pos: v(c, Math.sin(an) * lerp(7.5, 6.0, u), lerp(0.6, 0.9, u), Math.cos(an) * lerp(7.5, 6.0, u)), look: v(c, -0.4, 0.4, -0.3), fov: lerp(44, 40, u), roll: ROLL(u, -4, 4) };
  }) },
  // 29 · Le pusieron el dulce beso…: the stable at dusk, his stall, the head pops out under the name plate
  { start: W("le", 4), place: "establo", enter: "flash", keys: [
    { f: W("le", 4), pos: [STALL.x - 1.8, 1.9, STALL.z + 6.0], look: [STALL.x + 0.1, 2.2, STALL.z], fov: 46, roll: -4 },
    { f: W("beso") + 2, pos: [STALL.x - 1.0, 2.05, STALL.z + 5.0], look: [STALL.x + 0.1, 2.3, STALL.z], fov: 44, roll: 3 },
    { f: W("de", 5) - 1, pos: [STALL.x - 0.9, 2.08, STALL.z + 4.85], look: [STALL.x + 0.1, 2.32, STALL.z], fov: 43, roll: 4, e: "lin" },
  ] },
  // 30 · …de la muerte: «OF DEATH» lands on the plate, slow push and roll to the end
  { start: W("de", 5), place: "establo", enter: "whip", dir: -1, keys: [
    { f: W("de", 5), pos: [STALL.x + 1.5, 2.2, STALL.z + 6.2], look: [STALL.x + 0.1, 2.35, STALL.z], fov: 46, roll: 4 },
    { f: W("muerte", 1) + 4, pos: [STALL.x + 0.8, 2.25, STALL.z + 5.3], look: [STALL.x + 0.05, 2.4, STALL.z], fov: 44, roll: -3 },
    { t: 1, pos: [STALL.x + 0.6, 2.3, STALL.z + 4.8], look: [STALL.x + 0.05, 2.42, STALL.z], fov: 42, roll: -7, e: "lin" },
  ] },
];
void add; void SKF;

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

/** world time of the race in each shot (the hook and the explanation replay the race) */
export const worldF = (id: number, f: number) => f + SHOTS[id - 1].wf;

export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  const wf = worldF(id, f);
  switch (id) {
    case 4: case 13: case 14: case 23: case 26: return { cInf: 0.5 };
    case 1: case 12: case 22: return { cInf: 2, focus: [skX(wf), 1.9, SKZ] };
    case 2: case 3: case 20: case 21: case 27: return { cInf: 3, focus: frankHead(wf) };
    case 8: return { cInf: 3, focus: [BOARD.x, BOARD.y, BOARD.z] };
    case 11: return { cInf: 3, focus: [BELL.x, BELL.y, BELL.z] };
    case 24: case 25: return { cInf: 2, focus: v(carAt(f), 0, 1) };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: 4, b: W("un") - 3, label: "1923", sub: "", col: "#ffffff" },
  { a: W("nueva") + 2, b: W("frank") - 3, label: "Nueva York", sub: "Hipódromo de Belmont", col: "#ffffff" },
  { a: W("frank") + 3, b: W("pero") - 3, label: "Frank Hayes", sub: "cuidador de caballos", col: "#ffd23f" },
  { a: W("sweet") + 1, b: W("un", 2) - 3, label: "Sweet Kiss", sub: "«Dulce beso»", col: "#ffffff" },
  { a: W("nadie") - 2, b: W("para") - 3, label: "20 a 1", sub: "nadie apostaba por él", col: "#ffd23f" },
  { a: W("fallo") - 1, b: W("pero", 2) - 3, label: "Infarto", sub: "a mitad de la carrera", col: "#ff6b6b" },
  { a: W("unico") - 1, b: W("estando") - 3, label: "Único en la historia", sub: "", col: "#ffd23f" },
  { a: W("dulce") - 1, b: TOTAL, label: "Sweet Kiss of Death", sub: "«El dulce beso de la muerte»", col: "#ff6b6b" },
];

// ---- impact shake ----
const HITS = [{ f: 24, a: 5, n: 6 }, { f: 40, a: 5, n: 6 }, { f: W("gano", 2) + 1, a: 10, n: 9 }, { f: FALL1 + 1, a: 9, n: 8 }, { f: W("muerto") + 1, a: 6, n: 7 }, { f: W("fallo") + 1, a: 6, n: 7 },
  { f: W("apague") + 2, a: 3, n: 5 }, { f: W("muerto", 2) + 1, a: 5, n: 7 }, { f: W("muerte") + 1, a: 6, n: 8 }];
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

// ---- light arc: a bright race day, the warm stable, dawn on the road, gold for the legend and the ending ----
export type Time = "morning" | "day" | "lab" | "golden";
const TIMES: Time[] = ["day", "day", "day", "day", "lab", "lab", "day", "day", "lab", "morning", "day", "day", "day", "day", "day",
  "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "golden", "golden", "golden", "golden", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
