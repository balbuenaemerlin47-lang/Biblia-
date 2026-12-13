// «La guerra de los emús» (~45 s, Australia Occidental, 1932). Same grammar as the approved shorts: one idea = one
// continuous take of ~1.2-2.4 s, the camera never stops (every last key is linear), punches and roll on the beats.
// Tracking shots follow the subject itself: `trk` samples it every 3 frames with linear keys.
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
export type Place = "granja" | "llano" | "campo" | "puerto";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number; wf: number };

// ---------------- the wheat farm (x 0): the field to the right, the shack to the left, the dirt road along z 10 ----------------
export const FIELD = { x0: -3, x1: 21, z0: -20, z1: 5 };
export const ROADZ = 10.6;
export const GATE: V3 = [-6, 0, 7.4];
export const SOW: V3 = [4, 0, 0.6];                       // the farmer sowing (shot 6)
export const FT: V3 = [-6.9, 0, 2.4], ET: V3 = [-5.75, 0, 2.05]; // the farmer and the tall emu (shot 8)
export const E3: V3 = [10, 0, -7.5];                      // the close-up emu (shot 3)
export const FLAG3: V3 = [8.2, 0, -9.2];                  // the soldier with the white flag behind it
export const PECKC: V3 = [9, 0, -6];                      // the herd eating (shot 9)
export const TRUCK_STOP = -1.2;
export const T11 = W("el", 2) - 2, T11B = W("mayor") - 6;
/** the army truck driving in along the farm road and stopping at the gate (shot 11) */
export const truckIn = (f: number) => lerp(-26, TRUCK_STOP, 1 - (1 - clamp01((f - T11) / (T11B - T11))) ** 2);
export const MAJ_AT: V3 = [0.9, 0, ROADZ + 1.55];

// ---------------- the plain (x 1000): red dirt, scrub; the herd runs toward +x ----------------
export const PX = 1000;
export const VE = 3.0;                                      // emu run speed on screen (m/s)
/** the hook's lead emu */
export const lead1 = (f: number): V3 => [PX - 6 + VE * f / FPS, 0, 0];
export const GUN1: V3 = [PX + 5.5, 0, -13];               // the gun line in the hook
export const S14 = W("y", 6);
export const lead14 = (f: number): V3 => [PX + 40 + VE * (f - S14) / FPS, 0, -1.2];
export const S15 = W("montaron"), VT = 2.8;
export const truckX15 = (f: number) => PX + 70 + VT * (f - S15) / FPS;
export const TZ = 3.2;                                    // the truck's lane
export const S17 = W("y", 7);
export const lead17 = (f: number): V3 => [PX + 140 + VE * (f - S17) / FPS, 0, 0];
export const S18 = W("algunos");
export const lead18 = (f: number): V3 => [PX + 180 + VE * (f - S18) / FPS, 0, 0.5];
export const RETREAT: V3 = [PX + 260, 0, 0];             // the retreat (shot 19)
export const S20 = W("volvieron");
export const truckX20 = (f: number) => PX + 286 + 4.0 * (f - S20) / FPS;
export const GUN2: V3 = [PX + 330, 0, 0];                 // the casings pile (shot 21)
export const SPLIT: V3 = [PX + 400, 0, -10];             // the herd splits (shot 13)

// ---------------- the army camp (x 200) and the dock (x 600) ----------------
export const CRATE: V3 = [200, 0, 0];
export const CRATE_H = 0.48;
export const MAP: V3 = [206.2, 1.75, -5.2];
export const PARADE: V3 = [200, 0, 14];
export const DOCK: V3 = [600, 0, 0];
export const DOCK0 = W("despues");
export const walkDock = (f: number, k: number): V3 => [600 + [-0.75, 0.75, 0][k], 0, -4.2 - k * 1.3 + 1.05 * (f - DOCK0) / FPS];

const v = (a: V3, dx = 0, dy = 0, dz = 0): V3 => [a[0] + dx, a[1] + dy, a[2] + dz];
/** a tracking take: keys every 3 frames from fn(f, u) (u = 0..1 over the shot), all linear */
const trk = (a: number, b: number, fn: (f: number, u: number) => { pos: V3; look: V3; fov: number; roll?: number }, ins = false): Key[] => {
  const out: Key[] = [];
  for (let f = a; ; f = Math.min(b, f + 3)) { out.push({ f, ...fn(f, (f - a) / (b - a)), e: "lin", ins }); if (f >= b) break; }
  return out;
};
const ROLL = (u: number, r0: number, r1: number) => lerp(r0, r1, smoother(u));

type Raw = { start: number; place: Place; enter?: Enter; dir?: number; wf?: number; keys: Key[] | ((a: number, b: number) => Key[]) };
const RAW: Raw[] = [
  // 1 · En 1932…: the hook. Low beside a sprinting emu, the herd behind it, the machine gun flashing at the back
  { start: 0, place: "llano", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const E = lead1(f);
    return { pos: [E[0] + lerp(1.6, 0.6, u), lerp(0.55, 0.75, u), E[2] + lerp(2.9, 2.5, u)], look: [E[0] - 0.1, lerp(1.05, 1.0, u), E[2] - 0.8], fov: lerp(46, 42, u), roll: ROLL(u, -5, 4) };
  }, true) },
  // 2 · …Australia le declaró la guerra…: the major on a crate shouts the order, «¡GUERRA!» slams in
  { start: W("australia"), place: "campo", enter: "whip", dir: 1, keys: [
    { f: W("australia"), pos: [201.4, 0.7, 4.6], look: [200.1, 1.75, 0], fov: 46, roll: 4 },
    { f: W("guerra") + 2, pos: [200.7, 0.75, 3.7], look: [200.05, 1.8, 0], fov: 43, roll: -4 },
    { f: W("a") - 1, pos: [200.62, 0.76, 3.6], look: [200.04, 1.81, 0], fov: 42, roll: -5, e: "lin" },
  ] },
  // 3 · …a unos pájaros. Y perdió: an emu chewing wheat stares at us; pull back to the soldier waving a white flag
  { start: W("a"), place: "granja", enter: "flash", keys: [
    { f: W("a"), pos: v(E3, 0.05, 1.6, 2.4), look: v(E3, -0.42, 1.5), fov: 42, roll: -4, ins: true },
    { f: W("y", 2) + 1, pos: v(E3, -0.1, 1.62, 2.05), look: v(E3, -0.42, 1.55), fov: 40, roll: 3, ins: true },
    { f: W("perdio") + 8, pos: v(E3, 1.9, 1.7, 4.1), look: v(E3, -0.7, 1.2, -0.8), fov: 44, roll: -3 },
    { f: W("despues") - 1, pos: v(E3, 2.0, 1.72, 4.3), look: v(E3, -0.72, 1.2, -0.8), fov: 44, roll: -4, e: "lin" },
  ] },
  // 4 · Después de la Primera Guerra Mundial: the soldiers come home down the dock, the crowd waves, the troopship behind
  { start: W("despues"), place: "puerto", enter: "whip", dir: -1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const P = walkDock(f, 2);
    return { pos: [600 + lerp(1.4, 0.6, u), lerp(1.0, 1.25, u), P[2] + lerp(4.6, 4.0, u)], look: [600, 1.35, P[2] - 1.2], fov: lerp(46, 42, u), roll: ROLL(u, 4, -4) };
  }) },
  // 5 · …el gobierno les dio tierras a sus soldados: at the gate the official hands the deed over, it fills the frame
  { start: W("el"), place: "granja", enter: "flash", keys: [
    { f: W("el"), pos: v(GATE, 2.6, 1.4, 4.6), look: v(GATE, 0.2, 1.2, 0.6), fov: 46, roll: -4 },
    { f: W("tierras") + 3, pos: v(GATE, 1.3, 1.35, 3.6), look: v(GATE, 0.2, 1.25, 0.6), fov: 43, roll: 4 },
    { f: W("para") - 1, pos: v(GATE, 1.15, 1.35, 3.45), look: v(GATE, 0.2, 1.25, 0.6), fov: 42, roll: 5, e: "lin" },
  ] },
  // 6 · …para sembrar trigo: he throws the seed and the wheat shoots up around him; crane up
  { start: W("para"), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("para"), pos: v(SOW, 1.6, 0.8, 3.2), look: v(SOW, 0, 1.0), fov: 46, roll: 4 },
    { f: W("pero") - 1, pos: v(SOW, 2.2, 2.4, 3.8), look: v(SOW, 0.2, 0.8, -0.5), fov: 46, roll: -4, e: "lin" },
  ] },
  // 7 · Pero llegaron veinte mil emús: behind the farmer at the field, the horizon fills with running birds
  { start: W("pero"), place: "granja", enter: "flash", keys: [
    { f: W("pero"), pos: [3.2, 1.35, 6.2], look: [6, 1.6, -20], fov: 44, roll: -3 },
    { f: W("emus") + 4, pos: [3.9, 2.4, 6.6], look: [6.5, 1.2, -24], fov: 40, roll: 3 },
    { f: W("unas") - 1, pos: [3.95, 2.5, 6.65], look: [6.5, 1.15, -24.5], fov: 39, roll: 4, e: "lin" },
  ] },
  // 8 · …unas aves gigantes que no vuelan: low beside the farmer, the emu towers over him, flaps its tiny wings and flops
  { start: W("unas"), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("unas"), pos: v(FT, 0.3, 0.5, 4.3), look: v(FT, 0.55, 1.35, 0), fov: 46, roll: 4 },
    { f: W("vuelan") + 2, pos: v(FT, 0.5, 0.55, 3.8), look: v(FT, 0.6, 1.4, 0), fov: 44, roll: -3 },
    { f: W("y", 3) - 1, pos: v(FT, 0.52, 0.55, 3.72), look: v(FT, 0.6, 1.4, 0), fov: 43, roll: -4, e: "lin" },
  ] },
  // 9 · …y se lo comieron todo: the herd in the field, the wheat vanishes under the beaks, the farmer in shock
  { start: W("y", 3), place: "granja", enter: "flash", keys: [
    { f: W("y", 3), pos: v(PECKC, -7, 3.8, 9.5), look: v(PECKC, -2.5, 0.4, 0), fov: 46, roll: -4 },
    { f: W("todo") + 4, pos: v(PECKC, -6.2, 3.0, 8.2), look: v(PECKC, -2.6, 0.5, 0), fov: 44, roll: 3 },
    { f: W("los") - 1, pos: v(PECKC, -6.1, 2.95, 8.05), look: v(PECKC, -2.62, 0.5, 0), fov: 43, roll: 4, e: "lin" },
  ] },
  // 10 · Los granjeros pidieron ayuda: at the gate, the farmers with the «¡AYUDA!» sign
  { start: W("los"), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("los"), pos: v(GATE, 2.4, 1.3, 7.0), look: v(GATE, 1.3, 1.6, 1.4), fov: 46, roll: 4 },
    { f: W("ayuda") + 4, pos: v(GATE, 1.7, 1.35, 6.1), look: v(GATE, 1.3, 1.6, 1.4), fov: 44, roll: -3 },
    { f: W("y", 4) - 1, pos: v(GATE, 1.66, 1.36, 6.0), look: v(GATE, 1.3, 1.6, 1.4), fov: 43, roll: -4, e: "lin" },
  ] },
  // 11 · …y el ejército mandó a un mayor: the army truck pulls in, the major jumps down
  { start: W("y", 4), place: "granja", enter: "flash", keys: [
    { f: W("y", 4), pos: [-6, 1.2, ROADZ + 7.5], look: [-4, 1.3, ROADZ], fov: 46, roll: -4 },
    { f: W("mayor") + 4, pos: [-0.8, 1.35, ROADZ + 6.2], look: [0.4, 1.3, ROADZ + 0.8], fov: 44, roll: 3 },
    { f: W("dos", 2) - 1, pos: [-0.6, 1.36, ROADZ + 6.0], look: [0.45, 1.3, ROADZ + 0.85], fov: 43, roll: 4, e: "lin" },
  ] },
  // 12 · …dos soldados y dos ametralladoras: dolly along the line-up, each one pops in on its word
  { start: W("dos", 2), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("dos", 2), pos: [1.4, 1.3, ROADZ + 8.6], look: [2.3, 1.15, ROADZ + 1.5], fov: 46, roll: 4 },
    { f: W("ametralladoras") + 6, pos: [3.5, 1.2, ROADZ + 8.0], look: [3.8, 1.0, ROADZ + 1.5], fov: 44, roll: -4 },
    { f: W("pero", 2) - 1, pos: [3.75, 1.19, ROADZ + 7.9], look: [3.95, 1.0, ROADZ + 1.5], fov: 43, roll: -5, e: "lin" },
  ] },
  // 13 · Pero los emús se separaban en grupitos: from high above, the herd splits into little groups
  { start: W("pero", 2), place: "llano", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const an = lerp(-0.35, 0.15, smooth(u)), r = lerp(26, 22, u);
    return { pos: [SPLIT[0] + Math.sin(an) * r, lerp(19, 16, u), SPLIT[2] + Math.cos(an) * r], look: v(SPLIT, 3 + 6 * u, 0, -1), fov: lerp(46, 44, u), roll: ROLL(u, -4, 3) };
  }) },
  // 14 · …y salían corriendo a 50 km/h: alongside the running birds, dust flying
  { start: W("y", 6), place: "llano", enter: "whip", dir: 1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const E = lead14(f);
    return { pos: [E[0] + lerp(2.6, 1.0, u), lerp(0.9, 1.1, u), E[2] + lerp(5.2, 4.6, u)], look: [E[0] - 0.4, 1.0, E[2] - 1], fov: lerp(46, 42, u), roll: ROLL(u, 4, -4) };
  }, true) },
  // 15 · Montaron una ametralladora en un camión para perseguirlos: the truck with the gun chases the herd
  { start: W("montaron"), place: "llano", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const X = truckX15(f);
    return { pos: [X + lerp(-1.6, 1.4, u), lerp(1.7, 2.1, u), TZ + lerp(11.5, 10.6, u)], look: [X + lerp(-0.4, 0.4, u), 1.35, TZ - 1], fov: lerp(46, 43, u), roll: ROLL(u, -4, 4) };
  }) },
  // 16 · …pero el camión saltaba tanto que nadie podía apuntar: riding alongside the bed, the gunner bounces, shots go to the sky
  { start: W("pero", 3), place: "llano", enter: "whip", dir: -1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const X = truckX15(f);
    return { pos: [X - lerp(0.6, 1.2, u), lerp(2.45, 2.3, u), TZ + lerp(5.2, 4.7, u)], look: [X - 1.45, 1.9, TZ], fov: lerp(46, 43, u), roll: ROLL(u, 5, -5) };
  }, true) },
  // 17 · Y las balas casi no los paraban: tracers whizz around a sprinting emu, it does not care
  { start: W("y", 7), place: "llano", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const E = lead17(f);
    return { pos: [E[0] + lerp(3.2, 2.4, u), lerp(1.0, 1.15, u), E[2] + lerp(2.6, 2.1, u)], look: [E[0] - 0.2, 1.05, E[2] - 0.3], fov: lerp(46, 42, u), roll: ROLL(u, -4, 4) };
  }, true) },
  // 18 · …algunos seguían corriendo con varios disparos encima: the bandaged emu runs on, proud
  { start: W("algunos"), place: "llano", enter: "whip", dir: 1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const E = lead18(f), an = lerp(1.0, 0.72, smooth(u)), r = lerp(2.8, 2.4, u);
    return { pos: [E[0] + Math.sin(an) * r, lerp(0.75, 0.95, u), E[2] + Math.cos(an) * r], look: [E[0] + 0.05, 1.1, E[2]], fov: lerp(44, 41, u), roll: ROLL(u, 4, -4) };
  }, true) },
  // 19 · Una semana después, el ejército se retiró: dusk, the three trudge off with the gun, the birds watch from the rise
  { start: W("una", 2), place: "llano", enter: "flash", keys: [
    { f: W("una", 2), pos: v(RETREAT, -1.2, 1.2, 6.4), look: v(RETREAT, 0.3, 1.3, -2), fov: 46, roll: -4 },
    { f: W("retiro") + 4, pos: v(RETREAT, -0.5, 1.35, 6.9), look: v(RETREAT, 0.3, 1.35, -2.5), fov: 44, roll: 3 },
    { f: W("volvieron") - 1, pos: v(RETREAT, -0.45, 1.36, 6.95), look: v(RETREAT, 0.3, 1.35, -2.55), fov: 43, roll: 4, e: "lin" },
  ] },
  // 20 · Volvieron a intentarlo: the truck charges back past us, the soldiers raise their fists
  { start: W("volvieron"), place: "llano", enter: "whip", dir: -1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const X = truckX20(f);
    return { pos: [X + lerp(4.0, 0.2, u), lerp(0.7, 1.0, u), TZ + 6.2], look: [X + lerp(0.6, 0.2, u), 1.5, TZ], fov: lerp(46, 44, u), roll: ROLL(u, 4, -4) };
  }) },
  // 21 · …y al final gastaron casi diez balas por cada emú: the casings pile up by the gun; «10 balas = 1 emú»
  { start: W("y", 8), place: "llano", enter: "flash", keys: [
    { f: W("y", 8), pos: v(GUN2, 3.2, 1.8, 4.2), look: v(GUN2, -0.4, 0.75, 0.2), fov: 46, roll: -4 },
    { f: W("diez") + 3, pos: v(GUN2, 2.3, 1.45, 3.2), look: v(GUN2, -0.3, 0.7, 0.2), fov: 44, roll: 4 },
    { f: W("el", 5) - 1, pos: v(GUN2, 2.1, 1.4, 2.95), look: v(GUN2, -0.3, 0.7, 0.2), fov: 43, roll: 5, e: "lin" },
  ] },
  // 22 · El mayor dijo que si tuviera soldados: the major tells the press, a flashbulb
  { start: W("el", 5), place: "campo", enter: "whip", dir: 1, keys: [
    { f: W("el", 5), pos: [201.4, 1.45, 6.2], look: [202.6, 1.5, -0.2], fov: 46, roll: 4 },
    { f: W("soldados", 3) + 4, pos: [202.0, 1.5, 5.1], look: [202.7, 1.55, -0.2], fov: 44, roll: -3 },
    { f: W("que", 4) - 1, pos: [202.05, 1.5, 5.0], look: [202.7, 1.55, -0.2], fov: 43, roll: -4, e: "lin" },
  ] },
  // 23 · …que aguantaran las balas como esos pájaros: his dream, helmeted emus on parade, bullets bounce off
  { start: W("que", 4), place: "campo", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const an = lerp(0.7, 0.2, smooth(u)), r = lerp(5.6, 4.6, u);
    return { pos: [PARADE[0] + Math.sin(an) * r, lerp(0.55, 0.7, u), PARADE[2] + Math.cos(an) * r], look: v(PARADE, 0.2, 1.35), fov: lerp(46, 42, u), roll: ROLL(u, -4, 4) };
  }) },
  // 24 · …podría enfrentarse a cualquier ejército del mundo: the map board, emu stamps spread over the continents
  { start: W("podria"), place: "campo", enter: "whip", dir: -1, keys: [
    { f: W("podria"), pos: v(MAP, -0.4, -0.3, 6.6), look: v(MAP, -0.2, -0.3), fov: 46, roll: -4 },
    { f: W("mundo") + 3, pos: v(MAP, 0.05, -0.1, 5.4), look: v(MAP, 0.05, -0.1), fov: 44, roll: 3 },
    { f: W("y", 9) - 1, pos: v(MAP, 0.06, -0.1, 5.3), look: v(MAP, 0.06, -0.1), fov: 43, roll: 4, e: "lin" },
  ] },
  // 25 · Y los emús siguieron comiéndose el trigo: golden light, the birds eat on in peace, one chews at us
  { start: W("y", 9), place: "granja", enter: "flash", keys: (a, b) => trk(a, b - 1, (f, u) => {
    const an = lerp(-0.6, 0.1, smooth(u)), r = lerp(3.6, 2.6, u);
    return { pos: [E3[0] + Math.sin(an) * r, lerp(1.0, 1.25, u), E3[2] + Math.cos(an) * r], look: v(E3, 0, 1.15), fov: lerp(44, 41, u), roll: ROLL(u, 4, -4) };
  }) },
  // 26 · Es la guerra más absurda de la historia: the standoff, three soldiers and a gun against the field of birds
  { start: W("es"), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("es"), pos: [1.2, 2.1, 5.6], look: [8, 1.0, -6], fov: 44, roll: -3 },
    { f: W("historia") + 4, pos: [1.9, 2.0, 4.9], look: [8, 1.0, -6], fov: 42, roll: 3 },
    { f: W("un", 3) - 1, pos: [1.95, 1.99, 4.84], look: [8.02, 1.0, -6], fov: 41, roll: 4, e: "lin" },
  ] },
  // 27 · …un ejército contra unos pájaros: the lens swings from the soldiers to the endless birds
  { start: W("un", 3), place: "granja", enter: "flash", keys: [
    { f: W("un", 3), pos: [1.0, 1.9, 4.4], look: [3.8, 1.2, -0.9], fov: 44, roll: -4 },
    { f: W("contra") + 2, pos: [2.2, 2.0, 4.9], look: [7.5, 1.1, -4.5], fov: 42, roll: 3 },
    { f: W("pajaros", 3) + 6, pos: [5.0, 1.6, 5.4], look: [13, 1.0, -10], fov: 40, roll: -3 },
    { f: W("y", 10) - 1, pos: [5.1, 1.62, 5.45], look: [13.1, 1.0, -10.1], fov: 40, roll: -4, e: "lin" },
  ] },
  // 28 · Y ganaron los pájaros: the emu in the major's cap on the truck, wings up; the major sits under a white flag
  { start: W("y", 10), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("y", 10), pos: [TRUCK_STOP + 6.2, 1.2, ROADZ + 9.0], look: [TRUCK_STOP + 1.4, 1.6, ROADZ], fov: 46, roll: 4 },
    { f: W("pajaros", 4) + 6, pos: [TRUCK_STOP + 4.6, 1.3, ROADZ + 7.4], look: [TRUCK_STOP + 1.4, 1.75, ROADZ], fov: 44, roll: -3 },
    { t: 1, pos: [TRUCK_STOP + 4.0, 1.35, ROADZ + 6.8], look: [TRUCK_STOP + 1.4, 1.8, ROADZ], fov: 43, roll: -6, e: "lin" },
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
  switch (id) {
    case 7: case 13: case 26: case 27: return { cInf: 0.5 };
    case 1: return { cInf: 3, focus: v(lead1(f), 0, 1.1) };
    case 3: return { cInf: 3, focus: f < W("perdio") + 2 ? v(E3, 0, 1.45) : undefined };
    case 14: return { cInf: 3, focus: v(lead14(f), 0, 1.0) };
    case 17: return { cInf: 3, focus: v(lead17(f), 0, 1.0) };
    case 18: return { cInf: 3, focus: v(lead18(f), 0, 1.1) };
    case 24: return { cInf: 3, focus: MAP };
    case 25: return { cInf: 3, focus: v(E3, 0, 1.15) };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: 4, b: W("australia") - 3, label: "1932", sub: "Australia", col: "#ffffff" },
  { a: W("despues") + 3, b: W("el") - 3, label: "1918", sub: "vuelven de la guerra", col: "#ffffff" },
  { a: W("veinte") - 1, b: W("unas") - 3, label: "20.000 emús", sub: "", col: "#ffd23f" },
  { a: W("mayor") - 1, b: W("dos", 2) - 3, label: "Mayor Meredith", sub: "artillería australiana", col: "#ffd23f" },
  { a: W("cincuenta") - 2, b: W("montaron") - 3, label: "50 km/h", sub: "", col: "#7dff9a" },
  { a: W("una", 2) + 2, b: W("volvieron") - 3, label: "1 semana después", sub: "", col: "#ffffff" },
  { a: W("pajaros", 4) - 2, b: TOTAL, label: "La Gran Guerra", sub: "de los Emús · 1932", col: "#ffd23f" },
];

// ---- impact shake ----
const HITS = [{ f: W("guerra") + 1, a: 10, n: 9 }, { f: W("perdio") + 1, a: 5, n: 6 }, { f: W("emus") + 1, a: 6, n: 7 }, { f: W("comieron") + 1, a: 5, n: 6 },
  { f: W("mayor") + 1, a: 6, n: 7 }, { f: W("ametralladoras") + 1, a: 6, n: 7 }, { f: W("saltaba") + 1, a: 7, n: 8 }, { f: W("tanto") + 1, a: 6, n: 7 },
  { f: W("retiro") + 1, a: 4, n: 6 }, { f: W("diez") + 1, a: 6, n: 7 }, { f: W("mundo") + 1, a: 6, n: 8 }, { f: W("absurda") + 1, a: 5, n: 7 }, { f: W("ganaron") + 1, a: 9, n: 9 }];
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

// ---- light arc: a hard bright day, a warm morning for the homecoming, dusk for the retreat, the dream, gold to close ----
export type Time = "morning" | "day" | "lab" | "golden" | "night";
const TIMES: Time[] = ["day", "day", "day", "morning", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day",
  "day", "day", "day", "day", "golden", "day", "day", "day", "lab", "day", "golden", "golden", "golden", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
