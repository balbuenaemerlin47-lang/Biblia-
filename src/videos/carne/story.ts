// «Llovió carne» (~48 s, Kentucky 1876). Same grammar as the approved shorts, faster: every shot lasts ~1.3-1.8 s,
// the camera never stops (every last key is linear, so it keeps drifting into the cut), punches and roll on the beats.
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
type Key = { t?: number; f?: number; pos: V3; look: V3; fov: number; roll?: number; e?: Ease; ins?: boolean }; // ins = insert of a prop (no framing guard)
export type Place = "granja" | "pueblo" | "lab" | "arbol";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number };

// ---- the sets (world.ts builds them) ----
// The Crouch farm at the origin: Mrs. Crouch at CR stirring the soap kettle KET, the farmhouse behind her (z < -6);
// the meat lands around her. The town street at x 300, the doctor's lab at x 500, the dead tree with the vultures at x 700.
export const CR = { x: 0, z: 0 };
export const KET = { x: -0.95, z: 0.15 };
export const S1 = { x: 0.85, z: 0.55 }, S2 = { x: -0.75, z: 1.5 }, S3 = { x: 1.7, z: -0.6 };
export const M1 = { x: 2.73, z: 1.45 }, M2 = { x: 3.37, z: 1.35 }, MC = { x: 3.05, z: 1.4 };
export const NB = { x: 300, z: 0 };
export const NP = { x: 300, y: 1.45, z: 3.2 };          // the newspaper insert
export const DOC = { x: 500, z: 0 };
export const JARS = { x: 502.4, y: 1.3, z: -0.6 };      // the three jars insert
export const HAND = { x: 1.2, y: 1.0, z: 2.0 };          // the hand-size insert
export const TREE = { x: 700, z: -0.4 }, VUL = { x: 700.6, y: 3.0, z: 0 };
export const PLACE_OFF: Record<Place, V3> = { granja: [0, 0, 0], pueblo: [0, 0, 0], lab: [0, 0, 0], arbol: [0, 0, 0] };
const shift = (k: Key, o: V3): Key => ({ ...k, pos: [k.pos[0] + o[0], k.pos[1] + o[1], k.pos[2] + o[2]], look: [k.look[0] + o[0], k.look[1] + o[1], k.look[2] + o[2]] });
const MH: V3 = [MC.x, 1.45, MC.z];
const v = (a: V3, dx = 0, dy = 0, dz = 0): V3 => [a[0] + dx, a[1] + dy, a[2] + dz];
const NPV: V3 = [NP.x, NP.y, NP.z], DV: V3 = [DOC.x, 1.5, DOC.z], JV: V3 = [JARS.x, JARS.y, JARS.z], VV: V3 = [VUL.x, VUL.y, VUL.z];

/** the main vulture after the takeoff: a straight climb (the chase shot follows it exactly) */
export const TAKEOFF = W("volando") - 3;
export function vulAt(f: number): V3 { const l = Math.max(0, (f - TAKEOFF) / FPS); return [VUL.x + l * 6, VUL.y + 0.36 + l * 5, VUL.z]; }

const RAW: { start: number; place: Place; enter?: Enter; dir?: number; keys: Key[] }[] = [
  // 1 · Imagínate que estás en tu casa…: the farmhouse, low push and drift
  { start: 0, place: "granja", keys: [
    { f: 0, pos: [7, 1.5, 15], look: [-1, 2.6, -8], fov: 46, roll: -4 },
    { f: W("tu") + 2, pos: [5.2, 1.7, 11.5], look: [-1, 2.8, -8], fov: 38, roll: 3 },
    { f: W("y") - 1, pos: [4.6, 1.8, 10.4], look: [-1, 2.9, -8], fov: 35, roll: 5, e: "lin" },
  ] },
  // 2 · y del cielo empieza a llover carne: looking up into the falling meat
  { start: W("y"), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("y"), pos: [2.2, 1.0, 5], look: [-0.5, 7, -5], fov: 62, roll: 6 },
    { f: W("carne") + 2, pos: [1.6, 0.9, 4.2], look: [0.2, 5.5, -6], fov: 52, roll: -5 },
    { f: W("kentucky") - 1, pos: [1.5, 0.9, 4.0], look: [0.3, 5.2, -6], fov: 50, roll: -6, e: "lin" },
  ] },
  // 3 · Kentucky, mil ochocientos…: wide crane over the farm
  { start: W("kentucky"), place: "granja", enter: "flash", keys: [
    { f: W("kentucky"), pos: [-26, 17, 30], look: [0, 1, -3], fov: 50, roll: 4 },
    { f: W("setenta") - 1, pos: [-17, 10.5, 22], look: [0, 1.2, -3], fov: 44, roll: -3, e: "lin" },
  ] },
  // 4 · …setenta y seis. La señora Crouch está…: low glide in to her
  { start: W("setenta"), place: "granja", enter: "glide", keys: [
    { f: W("setenta"), pos: [8, 1.0, 10], look: [0, 1.2, 0], fov: 42, roll: 2 },
    { f: W("crouch") + 3, pos: [3.4, 1.4, 4.6], look: [0, 1.35, 0], fov: 34, roll: -4 },
    { f: W("está") - 1, pos: [3.0, 1.45, 4.1], look: [0, 1.37, 0], fov: 32, roll: -5, e: "lin" },
  ] },
  // 5 · haciendo jabón en su patio: orbit over the kettle
  { start: W("está"), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("está"), pos: [-3.2, 2.2, 2.6], look: [-0.5, 0.95, 0], fov: 40, roll: -4 },
    { f: W("patio") + 2, pos: [-1.1, 2.1, 3.5], look: [-0.45, 1.0, 0], fov: 34, roll: 3 },
    { f: W("cielo", 2) - 1, pos: [-0.6, 2.05, 3.6], look: [-0.4, 1.02, 0], fov: 33, roll: 4, e: "lin" },
  ] },
  // 6 · Cielo despejado, ni una nube: tilt up into a clean blue sky
  { start: W("cielo", 2), place: "granja", enter: "flash", keys: [
    { f: W("cielo", 2), pos: [0.9, 1.35, -3.4], look: [0, 1.5, 0], fov: 40, roll: 3 },
    { f: W("nube") + 2, pos: [1.0, 1.2, -3.6], look: [2, 7, 6], fov: 50, roll: -4 },
    { f: W("y", 3) - 1, pos: [1.0, 1.15, -3.65], look: [2.2, 7.4, 6.3], fov: 51, roll: -5, e: "lin" },
  ] },
  // 7 · Y de repente… ¡plaf!: the first chunk lands next to her, punch + shake
  { start: W("y", 3), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("y", 3), pos: [2.8, 1.5, 4.8], look: [0.3, 1.1, 0], fov: 42, roll: -3 },
    { f: W("plaf") + 2, pos: [2.0, 1.3, 3.6], look: [0.5, 0.9, 0.3], fov: 33, roll: 5 },
    { f: W("pedazo") - 1, pos: [1.85, 1.25, 3.35], look: [0.55, 0.86, 0.35], fov: 31, roll: 6, e: "lin" },
  ] },
  // 8 · Un pedazo de carne cruda: insert on the ground
  { start: W("pedazo"), place: "granja", enter: "flash", keys: [
    { f: W("pedazo"), pos: [1.75, 0.5, 1.6], look: [0.85, 0.1, 0.55], fov: 38, roll: -4, ins: true },
    { f: W("cruda") + 2, pos: [1.3, 0.36, 1.55], look: [0.85, 0.12, 0.55], fov: 31, roll: 3, ins: true },
    { f: W("a", 2) - 1, pos: [1.15, 0.33, 1.5], look: [0.85, 0.12, 0.55], fov: 29, roll: 4, e: "lin", ins: true },
  ] },
  // 9 · …a su lado. Luego otro.: Mrs. Crouch and the chunk, second hit
  { start: W("a", 2), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("a", 2), pos: [-3.3, 1.6, 4.3], look: [0.3, 1.0, 0.3], fov: 40, roll: 4 },
    { f: W("otro") + 2, pos: [-1.6, 1.35, 4.6], look: [0.2, 0.95, 0.4], fov: 35, roll: -5 },
    { f: W("y", 4) - 1, pos: [-1.35, 1.3, 4.6], look: [0.2, 0.95, 0.4], fov: 34, roll: -6, e: "lin" },
  ] },
  // 10 · Y otro. Durante varios…: third hit right behind her, she jumps
  { start: W("y", 4), place: "granja", enter: "flash", keys: [
    { f: W("y", 4), pos: [3.8, 0.8, 3.2], look: [0.6, 1.25, -0.2], fov: 44, roll: 5 },
    { f: W("varios") + 2, pos: [2.9, 1.0, 3.7], look: [0.5, 1.2, 0], fov: 37, roll: -3 },
    { f: W("minutos") - 1, pos: [2.75, 1.02, 3.75], look: [0.5, 1.2, 0], fov: 36, roll: -4, e: "lin" },
  ] },
  // 11 · …minutos llueve carne, en pedazos…: high wide, the yard under the meat rain
  { start: W("minutos"), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("minutos"), pos: [11, 7, 17], look: [0, 1, -2], fov: 48, roll: -4 },
    { f: W("del", 2) - 1, pos: [6.5, 9.5, 13], look: [0, 0.8, -2], fov: 52, roll: 4, e: "lin" },
  ] },
  // 12 · …del tamaño de una mano: insert, a chunk next to an open hand
  { start: W("del", 2), place: "granja", enter: "flash", keys: [
    { f: W("del", 2), pos: [HAND.x + 0.45, HAND.y + 0.2, HAND.z + 1.1], look: [HAND.x, HAND.y, HAND.z], fov: 40, roll: -4, ins: true },
    { f: W("mano") + 2, pos: [HAND.x + 0.1, HAND.y + 0.08, HAND.z + 0.9], look: [HAND.x, HAND.y, HAND.z], fov: 35, roll: 3, ins: true },
    { f: W("no") - 1, pos: [HAND.x, HAND.y + 0.06, HAND.z + 0.86], look: [HAND.x, HAND.y, HAND.z], fov: 34, roll: 4, e: "lin", ins: true },
  ] },
  // 13 · Ella no entiende nada: orbit around her, dazed
  { start: W("no"), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("no"), pos: [-2.4, 1.65, 2.6], look: [0, 1.45, 0], fov: 38, roll: 5 },
    { f: W("nada") + 2, pos: [0.4, 1.55, 3.3], look: [0, 1.45, 0], fov: 33, roll: -2 },
    { f: W("llegan") - 1, pos: [1.5, 1.55, 3.0], look: [0, 1.45, 0], fov: 32, roll: -5, e: "lin" },
  ] },
  // 14 · …llegan corriendo. Y dos hombres…: the neighbours running in, tracked
  { start: W("llegan"), place: "granja", enter: "flash", keys: [
    { f: W("llegan"), pos: [14, 1.3, 9], look: [16, 1.1, 2.5], fov: 44, roll: -3 },
    { f: W("hacen") - 1, pos: [8.5, 1.5, 8.6], look: [8.5, 1.1, 2.5], fov: 41, roll: 4, e: "lin" },
  ] },
  // 15 · …hacen lo que haría cualquiera…: the two men and the chunk
  { start: W("hacen"), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("hacen"), pos: [5.4, 1.5, 4.9], look: MH, fov: 50, roll: -4 },
    { f: W("cualquiera") + 2, pos: [3.9, 1.6, 5.0], look: MH, fov: 42, roll: 3 },
    { f: W("comen") - 1, pos: [3.4, 1.6, 4.85], look: MH, fov: 40, roll: 5, e: "lin" },
  ] },
  // 16 · …se la comen. Y dicen: «Sabe a…: they eat it, punch on «comen»
  { start: W("comen"), place: "granja", enter: "flash", keys: [
    { f: W("comen"), pos: [1.7, 1.65, 3.6], look: MH, fov: 48, roll: 4 },
    { f: W("sabe") + 2, pos: [2.3, 1.55, 3.2], look: MH, fov: 38, roll: -4 },
    { f: W("cordero") - 1, pos: [2.4, 1.55, 3.1], look: MH, fov: 36, roll: -5, e: "lin" },
  ] },
  // 17 · …cordero. O a venado»: the other side, happy
  { start: W("cordero"), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("cordero"), pos: [4.8, 1.45, 3.6], look: MH, fov: 44, roll: -4 },
    { f: W("los", 2) - 1, pos: [4.0, 1.55, 3.9], look: MH, fov: 38, roll: 4, e: "lin" },
  ] },
  // 18 · Los periódicos se vuelven locos: the newsboy in town
  { start: W("los", 2), place: "pueblo", enter: "flash", keys: [
    { f: W("los", 2), pos: [303, 0.8, 4.8], look: [NB.x, 1.4, NB.z], fov: 46, roll: 5 },
    { f: W("locos") + 2, pos: [301.4, 1.1, 3.7], look: [NB.x, 1.45, NB.z], fov: 36, roll: -4 },
    { f: W("unos") - 1, pos: [301.1, 1.15, 3.55], look: [NB.x, 1.45, NB.z], fov: 35, roll: -5, e: "lin" },
  ] },
  // 19 · Unos dicen que cayó de un meteorito: headline insert
  { start: W("unos"), place: "pueblo", enter: "whip", dir: 1, keys: [
    { f: W("unos"), pos: v(NPV, 0.6, 0.2, 2.3), look: NPV, fov: 50, roll: 5, ins: true },
    { f: W("meteorito") + 2, pos: v(NPV, 0.15, 0.05, 1.95), look: NPV, fov: 46, roll: -3, ins: true },
    { f: W("otros") - 1, pos: v(NPV, 0.08, 0.04, 1.88), look: NPV, fov: 45, roll: -4, e: "lin", ins: true },
  ] },
  // 20 · Otros, que es un milagro: the second paper
  { start: W("otros"), place: "pueblo", enter: "whip", dir: -1, keys: [
    { f: W("otros"), pos: v(NPV, -0.6, -0.1, 2.3), look: NPV, fov: 50, roll: -5, ins: true },
    { f: W("milagro") + 2, pos: v(NPV, -0.15, 0.02, 1.95), look: NPV, fov: 46, roll: 4, ins: true },
    { f: W("un", 4) - 1, pos: v(NPV, -0.1, 0.03, 1.88), look: NPV, fov: 45, roll: 5, e: "lin", ins: true },
  ] },
  // 21 · Pero un médico analiza los pedazos…: the lab, the doctor with his lens
  { start: W("un", 4), place: "lab", enter: "flash", keys: [
    { f: W("un", 4), pos: [502.3, 1.5, 3.3], look: DV, fov: 40, roll: -4 },
    { f: W("pedazos", 2) + 2, pos: [501.0, 1.6, 2.5], look: DV, fov: 34, roll: 3 },
    { f: W("y", 7) - 1, pos: [500.8, 1.6, 2.4], look: DV, fov: 33, roll: 4, e: "lin" },
  ] },
  // 22 · …y descubre que es pulmón: shock, punch
  { start: W("y", 7), place: "lab", enter: "whip", dir: -1, keys: [
    { f: W("y", 7), pos: [498.9, 1.65, 2.7], look: DV, fov: 38, roll: -4 },
    { f: W("pulmon") + 2, pos: [499.6, 1.55, 2.1], look: DV, fov: 29, roll: 5 },
    { f: W("cartilago") - 1, pos: [499.7, 1.55, 2.0], look: DV, fov: 28, roll: 6, e: "lin" },
  ] },
  // 23 · …cartílago y músculo: pan along the three jars
  { start: W("cartilago"), place: "lab", enter: "flash", keys: [
    { f: W("cartilago"), pos: v(JV, -0.25, 0.15, 1.55), look: v(JV, -0.12), fov: 40, roll: 3, ins: true },
    { f: W("musculo") + 2, pos: v(JV, 0.5, 0.12, 1.5), look: v(JV, 0.42), fov: 38, roll: -3, ins: true },
    { f: W("fijate") - 1, pos: v(JV, 0.58, 0.12, 1.47), look: v(JV, 0.48), fov: 37, roll: -4, e: "lin", ins: true },
  ] },
  // 24 · Fíjate: los zopilotes…: dusk, the dead tree full of vultures
  { start: W("fijate"), place: "arbol", enter: "whip", dir: 1, keys: [
    { f: W("fijate"), pos: [705, 1.2, 7], look: v(VV, -0.4, 0.2), fov: 46, roll: 4 },
    { f: W("zopilotes") + 4, pos: [703.2, 2.2, 5.0], look: v(VV, -0.2, 0.1), fov: 40, roll: -3 },
    { f: W("cuando") - 1, pos: [702.8, 2.4, 4.6], look: VV, fov: 38, roll: -4, e: "lin" },
  ] },
  // 25 · …cuando se asustan, vomitan lo que…: the scare and the vomit
  { start: W("cuando"), place: "arbol", enter: "flash", keys: [
    { f: W("cuando"), pos: [702.4, 3.4, 2.6], look: VV, fov: 42, roll: -4 },
    { f: W("vomitan") + 2, pos: [701.7, 3.0, 2.0], look: v(VV, 0, -0.3), fov: 34, roll: 5 },
    { f: W("comieron") - 1, pos: [701.55, 2.95, 1.9], look: v(VV, 0, -0.35), fov: 33, roll: 6, e: "lin" },
  ] },
  // 26 · …comieron para pesar menos y salir…: lighter, it crouches to jump
  { start: W("comieron"), place: "arbol", enter: "whip", dir: -1, keys: [
    { f: W("comieron"), pos: [698.2, 2.3, 3.4], look: v(VV, 0, 0.1), fov: 42, roll: 4 },
    { f: W("volando") - 1, pos: [699.4, 2.8, 2.6], look: v(VV, 0, 0.2), fov: 36, roll: -4, e: "lin" },
  ] },
  // 27 · …volando más rápido. Si una…: it takes off fast, the camera chases it
  { start: W("volando"), place: "arbol", enter: "flash", keys: [
    { f: W("volando"), pos: [702.8, 3.3, 4.6], look: vulAt(W("volando")), fov: 46, roll: -4 },
    { f: W("una", 3) - 1, pos: [710.6, 9.8, 5.2], look: vulAt(W("una", 3) - 1), fov: 50, roll: 5, e: "lin" },
  ] },
  // 28 · …bandada pasa sobre tu casa…: the flock circling over the farmhouse at dusk
  { start: W("una", 3), place: "granja", enter: "whip", dir: 1, keys: [
    { f: W("una", 3), pos: [9, 1.4, 15], look: [-1, 10, -8], fov: 54, roll: -4 },
    { f: W("y", 10) - 1, pos: [6, 1.7, 12], look: [-1, 12, -9], fov: 49, roll: 4, e: "lin" },
  ] },
  // 29 · …y algo la asusta… lo que cae…: looking up, the meat comes down
  { start: W("y", 10), place: "granja", enter: "flash", keys: [
    { f: W("y", 10), pos: [2.2, 1.2, 4.4], look: [0, 7, -5], fov: 58, roll: 5 },
    { f: W("asusta") + 3, pos: [1.9, 1.1, 3.9], look: [0, 6, -5], fov: 52, roll: -3 },
    { f: W("no", 2) - 1, pos: [1.7, 1.05, 3.6], look: [0.2, 5, -5], fov: 50, roll: -5, e: "lin" },
  ] },
  // 30 · …no es lluvia. O sea que esos…: the yard full of it
  { start: W("no", 2), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("no", 2), pos: [-7, 2.8, 9.5], look: [0.5, 0.5, 0], fov: 46, roll: 4 },
    { f: W("dos", 2) - 1, pos: [-3.5, 2.0, 7.2], look: [0.8, 0.6, 0], fov: 40, roll: -4, e: "lin" },
  ] },
  // 31 · …dos hombres… se comieron el vómito…: the two men, smiling, then green
  { start: W("dos", 2), place: "granja", enter: "flash", keys: [
    { f: W("dos", 2), pos: [5.0, 1.55, 5.3], look: MH, fov: 50, roll: -3 },
    { f: W("vomito") + 2, pos: [3.9, 1.5, 4.4], look: MH, fov: 39, roll: 5 },
    { f: W("de", 5) - 1, pos: [3.75, 1.5, 4.3], look: MH, fov: 38, roll: 6, e: "lin" },
  ] },
  // 32 · …de un zopilote. Y dijeron que…: disgusted, the other side
  { start: W("de", 5), place: "granja", enter: "whip", dir: -1, keys: [
    { f: W("de", 5), pos: [1.5, 1.5, 4.1], look: MH, fov: 45, roll: -4 },
    { f: W("sabia") - 1, pos: [2.2, 1.6, 3.7], look: MH, fov: 39, roll: 4, e: "lin" },
  ] },
  // 33 · …sabía a cordero.: the punchline, slow push and roll to the end
  { start: W("sabia"), place: "granja", enter: "flash", keys: [
    { f: W("sabia"), pos: [3.05, 1.5, 4.5], look: MH, fov: 50, roll: 3 },
    { f: W("cordero", 2) + 2, pos: [3.05, 1.5, 3.7], look: MH, fov: 41, roll: -3 },
    { t: 1, pos: [3.05, 1.5, 3.0], look: MH, fov: 35, roll: -7, e: "lin" },
  ] },
];
// ---- framing guard (measured on the reference sheets): a character's head never takes more than ~half the frame
// width, so no key may frame narrower than MINW metres at its look point (heads are ~0.5 m wide); the camera is pulled
// back along its line of sight instead (punch-ins then become telephoto). Props (ins) are exempt.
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
  return { id: i + 1, a: r.start, b: nx ? nx.start + (nx.enter === "glide" ? XFADE : 0) : TOTAL, place: r.place,
    keys: r.keys.map((k) => guard(shift(k, PLACE_OFF[r.place]))), enter: r.enter ?? "flash", dir: r.dir ?? 1 };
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
  const v = EASE_D[e](1) * (f - at(l)) / (at(l) - at(p));
  return { pos: lerp3(l.pos, lerp3(p.pos, l.pos, 1 + v), 1), look: lerp3(l.look, lerp3(p.look, l.look, 1 + v), 1), fov: l.fov + (l.fov - p.fov) * v, roll: R(l) + (R(l) - R(p)) * v };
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

// ---- events ----
export const EV = {
  plaf1: W("plaf"), plaf2: W("otro"), plaf3: W("otro", 2), rain0: W("durante"), rain1: W("nada") + 10,
  run0: W("los") - 6, pick: W("cualquiera") + 6, bite: W("comen") - 3, scare: W("asustan") - 2, vomit: W("vomitan"),
  takeoff: TAKEOFF, flockScare: W("asusta") - 2, green: W("vomito"), ungreen: W("sabia") - 2,
};
/** world time: shot 2 (the hook) shows the rain at its peak */
export const worldF = (id: number, f: number) => (id === 2 ? f + 420 : f);

export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  void f;
  switch (id) {
    case 1: case 2: case 3: case 6: case 11: case 28: case 29: case 30: return { cInf: 0 };
    case 8: return { cInf: 3, focus: [S1.x, 0.1, S1.z] };
    case 12: return { cInf: 3, focus: [HAND.x, HAND.y, HAND.z] };
    case 19: case 20: return { cInf: 3, focus: NPV };
    case 23: return { cInf: 3, focus: JV };
    case 14: return { cInf: 1 };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: W("kentucky") + 3, b: W("la") - 3, label: "Kentucky, 1876", sub: "Estados Unidos", col: "#ffffff" },
  { a: W("tamano") - 2, b: W("ella") - 3, label: "Del tamaño de una mano", sub: "", col: "#ffd23f" },
  { a: W("zopilotes") - 1, b: W("asustan") - 3, label: "Zopilotes", sub: "buitres americanos", col: "#ffffff" },
  { a: W("pesar") - 1, b: W("volando") - 3, label: "−peso = +velocidad", sub: "", col: "#ffd23f" },
  { a: W("vomito") - 1, b: W("y", 11) - 3, label: "Vómito de zopilote", sub: "", col: "#9fe07a" },
  { a: W("sabia") - 1, b: TOTAL, label: "«Sabe a cordero»", sub: "", col: "#ffd23f" },
];

// ---- spoken lines: the men's «sabe a cordero», and the newsboy shouting ----
export const QUOTES = { sabe: [W("sabe") - 2, W("venado", 1, true)] as [number, number], news: [W("los", 2) - 2, W("locos", 1, true)] as [number, number],
  dijeron: [W("sabia") - 2, W("cordero", 2, true)] as [number, number] } as const;
export const mouthOpen = (f: number, q: readonly [number, number]) => {
  if (f < q[0] || f > q[1]) return false;
  for (const w of WORDS) { const s = w.s * FPS - 2, e = w.e * FPS - 2; if (f >= s && f < s + 0.7 * (e - s)) return true; }
  return false;
};

// ---- impact shake: each chunk that lands, the bite, the discovery, the vomit, the last word ----
const HITS = [{ f: EV.plaf1, a: 10, n: 9 }, { f: EV.plaf2, a: 6, n: 7 }, { f: EV.plaf3, a: 7, n: 7 }, { f: W("comen") + 1, a: 4, n: 6 },
  { f: W("descubre") + 1, a: 5, n: 6 }, { f: W("asustan") + 1, a: 5, n: 6 }, { f: EV.vomit + 2, a: 6, n: 7 }, { f: W("lluvia") + 1, a: 6, n: 7 },
  { f: W("vomito") + 1, a: 7, n: 8 }, { f: W("cordero", 2) + 1, a: 5, n: 7 }];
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

// ---- light arc: a clear spring day at the farm and in town, the warm lab, dusk for the vultures and the ending ----
export type Time = "morning" | "day" | "lab" | "golden";
const TIMES: Time[] = ["morning", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day",
  "day", "day", "day", "lab", "lab", "lab", "golden", "golden", "golden", "golden", "golden", "golden", "golden", "golden", "golden", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
