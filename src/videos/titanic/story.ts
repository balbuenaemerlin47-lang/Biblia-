// «El panadero del Titanic» (~49 s). Same grammar as the approved David short (RECETA_BIBLIA.md): every
// shot, key, gesture and label is anchored to a WORD of palabras.json, the camera never stops (~7 moves / 10 s, zoom
// punches and roll on the beats), shots chain by glides, whip pans or 4-frame flashes, impacts shake the frame.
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
export type Place = "mar" | "cocina" | "cubierta" | "cabina" | "consultorio";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number };

// ---- the sets (world.ts builds them at these spots) ----
// the open sea (x 0, water at y 0): the ship far off (hook), sailing at the iceberg, breaking, the stern going down
export const SHIP = { x: 0, z: 140 };                 // the ship's centre when it sails and breaks (bow toward +x)
export const SHIP_FAR = { x: 30, z: 300 };            // sinking far off behind the swimmer
export const BERG = { x: 60, z: 128 };
export const JW = { x: -6, z: 10 };                   // Joughin treading water; the lifeboat picks him up here
export const TIP = { x: 0, z: 60 };                   // the end of the stern, Joughin riding it down
export const KITCHEN = { x: 200 }, JK = { x: 200.2, z: 0.3 };
export const DECK = { x: 400 }, JD = { x: 401.7, z: -2.3 }, JC = { x: 405.2, z: -2.2 }, BOAT_D = { x: 399, z: -4.7 };
export const CABIN = { x: 600 }, JB = { x: 600.2, z: 0.3 };
export const CLINIC = { x: 800 }, DOC = { x: 799.3, z: 0.4 }, CHART = { x: 800.75, y: 1.55, z: 1.85 };

/** where each set really is: the boat deck 18 m over the sea at x 400, the rooms past the edge of the ocean */
export const PLACE_OFF: Record<Place, V3> = { mar: [0, 0, 0], cubierta: [0, 18, 0], cocina: [3000, 0, 0], cabina: [3000, 0, 0], consultorio: [3000, 0, 0] };
const shift = (k: Key, o: V3): Key => ({ ...k, pos: [k.pos[0] + o[0], k.pos[1] + o[1], k.pos[2] + o[2]], look: [k.look[0] + o[0], k.look[1] + o[1], k.look[2] + o[2]] });
/** height of the stern's end above the water while Joughin rides it down "like a lift" (shot 10) */
export const tipY = (f: number) => {
  const a = W("queda") - 4, b = W("mojó") + 2;
  return 0.35 + 27 * (1 - smooth((f - a) / (b - a)));
};
const RAW: { start: number; place: Place; enter?: Enter; dir?: number; keys: Key[] }[] = [
  // 1 · Esta noche, mil quinientas personas murieron en el agua helada: low over the black water, the lit ship sinking
  // far off; punch on «mil quinientas», tilt down to the floating chairs on «agua helada»
  { start: 0, place: "mar", keys: [
    { f: 0, pos: [-3, 1.4, -10], look: [22, 6, 300], fov: 30, roll: -4 },
    { f: W("mil") - 2, pos: [-2.6, 1.3, -8], look: [22, 6, 300], fov: 26, roll: -2, e: "lin" },
    { f: W("quinientas") + 8, pos: [-2.4, 1.25, -7.4], look: [24, 7, 300], fov: 17, roll: 4 },
    { f: W("murieron") + 4, pos: [-2.2, 1.2, -7], look: [24, 7, 300], fov: 15, roll: 5, e: "lin" },
    { f: W("agua") + 2, pos: [-1.5, 2.8, -4.5], look: [-2, 0, 6], fov: 44, roll: -5 },
    { f: W("pero") - 1, pos: [-1.6, 2.6, -4.0], look: [-2, 0, 6], fov: 40, roll: -6, e: "lin" },
  ] },
  // 2 · Pero un hombre sobrevivió… gracias a unos tragos: the baker treading water, grinning; he lifts the bottle
  { start: W("pero"), place: "mar", enter: "flash", keys: [
    { f: W("pero"), pos: [-8.6, 1.3, 4.6], look: [-6, 0.6, 10], fov: 34, roll: 4 },
    { f: W("sobrevivió") + 4, pos: [-8.2, 1.15, 5.6], look: [-6, 0.6, 10], fov: 26, roll: -4 },
    { f: W("gracias") - 2, pos: [-8.1, 1.1, 5.8], look: [-6, 0.6, 10], fov: 25, roll: -5, e: "lin" },
    { f: W("tragos") + 4, pos: [-7.7, 1.0, 6.3], look: [-6, 0.65, 10], fov: 22, roll: 6 },
    { f: W("abril") - 1, pos: [-7.65, 1.0, 6.4], look: [-6, 0.65, 10], fov: 21, roll: 7, e: "lin" },
  ] },
  // 3 · Abril de 1912. El Titanic choca con un iceberg: the liner sails through the night; punch on «Titanic»,
  // swing to the iceberg on «choca»
  { start: W("abril"), place: "mar", enter: "whip", dir: 1, keys: [
    { f: W("abril"), pos: [-80, 7, 30], look: [-10, 14, 140], fov: 44, roll: -3 },
    { f: W("1912") + 6, pos: [-72, 6.5, 36], look: [-6, 15, 140], fov: 40, roll: 2, e: "lin" },
    { f: W("titanic") + 4, pos: [-64, 6, 40], look: [0, 16, 140], fov: 28, roll: 5 },
    { f: W("choca") + 2, pos: [-44, 7, 46], look: [28, 11, 138], fov: 44, roll: -4 },
    { f: W("iceberg") + 4, pos: [-40, 6.5, 50], look: [32, 11, 136], fov: 38, roll: -6 },
    { f: W("charles") - 1, pos: [-39, 6.5, 51], look: [32, 11, 136], fov: 37, roll: -7, e: "lin" },
  ] },
  // 4 · Charles Joughin, el jefe de panaderos, no entra en pánico: the warm bakery deep in the ship
  { start: W("charles"), place: "cocina", enter: "flash", keys: [
    { f: W("charles"), pos: [198.6, 1.4, -3.4], look: [200.2, 1.3, 0.3], fov: 44, roll: 3 },
    { f: W("joughin") + 4, pos: [199.4, 1.6, -2.6], look: [200.2, 1.55, 0.3], fov: 32, roll: -3 },
    { f: W("panaderos") + 4, pos: [199.5, 1.6, -2.5], look: [200.2, 1.55, 0.3], fov: 30, roll: -4, e: "lin" },
    { f: W("pánico") + 2, pos: [200.9, 1.65, -2.4], look: [200.2, 1.6, 0.3], fov: 24, roll: 5 },
    { f: W("manda") - 1, pos: [200.95, 1.65, -2.35], look: [200.2, 1.6, 0.3], fov: 23, roll: 6, e: "lin" },
  ] },
  // 5 · Manda a sus trece panaderos a llevar pan a los botes salvavidas: the bakers file out with armfuls of bread
  { start: W("manda"), place: "cocina", enter: "whip", dir: 1, keys: [
    { f: W("manda"), pos: [197.4, 1.5, -3.6], look: [198.8, 1.3, -0.4], fov: 46, roll: -3 },
    { f: W("trece") + 4, pos: [198.2, 1.6, -3.4], look: [199.8, 1.35, -0.4], fov: 34, roll: 4 },
    { f: W("pan") + 2, pos: [199.6, 1.4, -3.6], look: [201.4, 1.25, -0.4], fov: 40, roll: -2 },
    { f: W("salvavidas") + 4, pos: [201.2, 1.5, -3.6], look: [203.2, 1.3, -0.4], fov: 44, roll: -5 },
    { f: W("ayuda") - 1, pos: [201.5, 1.5, -3.6], look: [203.6, 1.3, -0.4], fov: 45, roll: -6, e: "lin" },
  ] },
  // 6 · Ayuda a subir a mujeres y niños… pero él no se sube: the boat deck, a lifeboat on its davits; push in on
  // the baker staying behind
  { start: W("ayuda"), place: "cubierta", enter: "whip", dir: -1, keys: [
    { f: W("ayuda"), pos: [403.4, 2.0, 2.6], look: [399.8, 1.3, -4.0], fov: 46, roll: 4 },
    { f: W("mujeres") + 2, pos: [402.6, 1.9, 2.0], look: [399.4, 1.3, -4.2], fov: 38, roll: -2 },
    { f: W("niños") + 4, pos: [402.3, 1.85, 1.8], look: [399.2, 1.3, -4.3], fov: 36, roll: -3, e: "lin" },
    { f: W("pero", 2) + 2, pos: [403.2, 1.75, 0.8], look: [401.7, 1.6, -2.3], fov: 30, roll: 5 },
    { f: W("sube") + 6, pos: [403.0, 1.7, 0.6], look: [401.7, 1.62, -2.3], fov: 24, roll: -5 },
    { f: W("baja") - 1, pos: [402.95, 1.7, 0.55], look: [401.7, 1.62, -2.3], fov: 23, roll: -6, e: "lin" },
  ] },
  // 7 · Baja a su cabina… y se toma unos tragos de licor: the little cabin, the bottle; punch on «licor»
  { start: W("baja"), place: "cabina", enter: "flash", keys: [
    { f: W("baja"), pos: [601.3, 1.7, -2.6], look: [600.2, 1.4, 0.4], fov: 46, roll: -4 },
    { f: W("cabina") + 4, pos: [601.0, 1.65, -2.4], look: [600.2, 1.45, 0.4], fov: 38, roll: 2, e: "lin" },
    { f: W("toma") + 2, pos: [600.6, 1.6, -2.4], look: [600.2, 1.55, 0.3], fov: 30, roll: 4 },
    { f: W("licor") + 3, pos: [600.5, 1.62, -2.3], look: [600.2, 1.6, 0.3], fov: 22, roll: -5 },
    { f: W("luego") - 1, pos: [600.48, 1.62, -2.28], look: [600.2, 1.6, 0.3], fov: 21, roll: -6, e: "lin" },
  ] },
  // 8 · Luego sube a cubierta y tira al mar decenas de sillas…: chairs over the rail, the camera follows them down to
  // the sea where people cling to them
  { start: W("luego"), place: "cubierta", enter: "whip", dir: 1, keys: [
    { f: W("luego"), pos: [407.6, 1.8, 1.8], look: [405.2, 1.5, -2.2], fov: 44, roll: -3 },
    { f: W("tira") + 2, pos: [407.0, 1.7, 1.2], look: [405.2, 1.7, -2.2], fov: 36, roll: 3 },
    { f: W("tira") + 11, pos: [406.7, 2.0, 0.6], look: [405.2, 1.6, -2.2], fov: 40, roll: 0 },
    { f: W("decenas") + 2, pos: [406.4, 3.0, -5.0], look: [405.4, -12, -12], fov: 46, roll: -4 },
    { f: W("gente") + 2, pos: [405.8, -13.5, -6.5], look: [405.6, -17.4, -13], fov: 40, roll: 4 },
    { f: W("algo") + 4, pos: [405.8, -13.6, -6.8], look: [405.6, -17.4, -13], fov: 36, roll: 6, e: "lin" },
  ] },
  // 9 · El barco se parte: the whole liner, the stern rearing up; shake on «parte»
  { start: W("barco") - 4, place: "mar", enter: "flash", keys: [
    { f: W("barco") - 4, pos: [-40, 3, 20], look: [0, 12, 140], fov: 48, roll: 3 },
    { f: W("parte") + 2, pos: [-36, 3.2, 26], look: [-6, 16, 140], fov: 40, roll: -5 },
    { f: W("joughin", 2) - 1, pos: [-35, 3.3, 28], look: [-8, 18, 140], fov: 38, roll: -7, e: "lin" },
  ] },
  // 10 · Joughin se queda en la popa… baja con ella como en un ascensor… casi ni se mojó la cabeza: riding the
  // stern's end straight down to the water, the camera dropping with him; seen from beside the hull, so its black
  // side falls sheer to the sea under his feet
  { start: W("joughin", 2), place: "mar", enter: "whip", dir: -1, keys: [
    { f: W("joughin", 2), pos: [-9, tipY(W("joughin", 2)) - 3, 40], look: [0, tipY(W("joughin", 2)) - 1, 55.2], fov: 46, roll: 5 },
    { f: W("popa") + 2, pos: [-1.8, tipY(W("popa")) + 1.4, 48.6], look: [0, tipY(W("popa")) + 1.0, 55.2], fov: 36, roll: -4 },
    { f: W("baranda") + 4, pos: [-1.6, tipY(W("baranda")) + 1.3, 48.8], look: [0, tipY(W("baranda")) + 1.1, 55.2], fov: 33, roll: 4 },
    { f: W("ascensor") + 2, pos: [-4.5, tipY(W("ascensor")) - 1.5, 44], look: [0, tipY(W("ascensor")) - 2.5, 55.2], fov: 48, roll: -6 },
    { f: W("según"), pos: [-1.8, tipY(W("según")) + 1.2, 48.6], look: [0, tipY(W("según")) + 1.0, 55.2], fov: 36, roll: 3 },
    { f: W("cabeza") + 4, pos: [-1.2, 1.0, 49.8], look: [0, 0.6, 55.2], fov: 30, roll: -4 },
    { f: W("el", 7) + 3, pos: [-1.1, 0.98, 50.0], look: [0, 0.6, 55.2], fov: 29, roll: -5, e: "lin" },
  ] },
  // 11 · El agua estaba bajo cero. La mayoría no aguantó ni media hora: the icy sea, people in life jackets shivering
  { start: W("el", 7) + 3, place: "mar", enter: "flash", keys: [
    { f: W("el", 7) + 3, pos: [-2.6, 1.4, 4.5], look: [-3.5, 0.5, 14], fov: 46, roll: -3 },
    { f: W("cero") + 2, pos: [-3.0, 1.15, 6.5], look: [-3.4, 0.5, 14], fov: 36, roll: 4 },
    { f: W("mayoría") + 2, pos: [-5.2, 1.9, 6.0], look: [-2.5, 0.4, 15.5], fov: 44, roll: -4 },
    { f: W("hora") + 4, pos: [-5.0, 1.8, 6.6], look: [-2.5, 0.4, 15.5], fov: 39, roll: -6, e: "lin" },
  ] },
  // 12 · Él nadó… unas dos horas. Hasta que lo rescató un bote: treading water, then the lifeboat glides in
  { start: W("nadó") - 4, place: "mar", enter: "whip", dir: 1, keys: [
    { f: W("nadó") - 4, pos: [-8.4, 1.2, 5.6], look: [-6, 0.6, 10], fov: 34, roll: 4 },
    { f: W("dos") + 2, pos: [-8.0, 1.1, 6.2], look: [-6, 0.6, 10], fov: 25, roll: -5 },
    { f: W("hasta") + 2, pos: [-11, 2.6, 2.6], look: [-5, 0.6, 11], fov: 44, roll: 3 },
    { f: W("bote") + 4, pos: [-10.6, 2.4, 3.2], look: [-5.4, 0.7, 11], fov: 38, roll: -4 },
    { f: W("licor", 2) - 6, pos: [-10.5, 2.4, 3.3], look: [-5.4, 0.7, 11], fov: 37, roll: -5, e: "lin" },
  ] },
  // 13 · ¿Y el licor? Hoy los médicos dicen que el alcohol hace perder calor más rápido: a modern clinic, a doctor
  // and the chart (bottle → body heat escaping)
  { start: W("licor", 2) - 6, place: "consultorio", enter: "flash", keys: [
    { f: W("licor", 2) - 6, pos: [800.2, 1.6, -3.0], look: [800.0, 1.4, 1.0], fov: 46, roll: 3 },
    { f: W("médicos") + 2, pos: [799.6, 1.6, -2.4], look: [799.3, 1.55, 0.4], fov: 32, roll: -3 },
    { f: W("alcohol") + 2, pos: [800.7, 1.55, -0.6], look: [800.75, 1.55, 1.85], fov: 46, roll: 4, ins: true },
    { f: W("calor") + 2, pos: [800.72, 1.5, -0.3], look: [800.75, 1.45, 1.85], fov: 42, roll: -3, ins: true },
    { f: W("nadie") - 1, pos: [800.72, 1.5, -0.25], look: [800.75, 1.45, 1.85], fov: 40, roll: -4, e: "lin", ins: true },
  ] },
  // 14 · Nadie sabe cómo sobrevivió: dawn, the baker in the lifeboat under a blanket, shrugging; punch on the last word
  { start: W("nadie"), place: "mar", enter: "whip", dir: -1, keys: [
    { f: W("nadie"), pos: [-9.4, 3.2, 6.0], look: [-6.5, 1.2, 11.5], fov: 40, roll: 4 },
    { f: W("cómo", 2) - 2, pos: [-8.9, 3.0, 6.6], look: [-6.5, 1.3, 11.5], fov: 34, roll: -3, e: "lin" },
    { f: W("sobrevivió", 2) + 4, pos: [-8.4, 2.7, 7.4], look: [-6.5, 1.35, 11.5], fov: 27, roll: 5 },
    { t: 1, pos: [-8.35, 2.7, 7.5], look: [-6.5, 1.35, 11.5], fov: 26, roll: 6, e: "lin" },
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
  crash: W("choca") + 2, chairs: W("tira") - 2, split: W("parte"), boat: W("hasta") - 4, drink: W("toma") - 2, drink1: W("tragos") - 4,
};
export const worldF = (f: number) => f;

export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  const S = SHOTS[id - 1], u = (f - S.a) / (S.b - S.a);
  switch (id) {
    case 1: return u < 0.65 ? { cInf: 0 } : { cInf: 2 };
    case 3: case 9: return { cInf: 0 };
    case 11: return { cInf: 1 };
    case 13: return u > 0.35 ? { cInf: 2, focus: [CHART.x + 3000, CHART.y, CHART.z] } : { cInf: 3 };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: W("abril") + 4, b: W("charles") - 4, label: "Abril de 1912", sub: "Océano Atlántico, de noche", col: "#ffffff" },
  { a: W("joughin") + 2, b: W("manda") - 2, label: "Charles Joughin", sub: "jefe de panaderos del Titanic", col: "#ffd23f" },
  { a: W("trece") - 2, b: W("ayuda") - 3, label: "13 panaderos", sub: "con pan para los botes", col: "#ffffff" },
  { a: W("bajo") - 2, b: W("nadó") - 6, label: "−2 °C", sub: "el agua del Atlántico", col: "#9fd8ff" },
  { a: W("dos") - 1, b: W("bote") + 6, label: "2 horas", sub: "en el agua helada", col: "#ffd23f" },
];

// ---- no on-screen dialogue in this short ----
export const QUOTES = {} as const;
export const mouthOpen = (f: number, q: readonly [number, number]) => {
  if (f < q[0] || f > q[1]) return false;
  for (const w of WORDS) { const s = w.s * FPS - 2, e = w.e * FPS - 2; if (f >= s && f < s + 0.7 * (e - s)) return true; }
  return false;
};

// ---- impact shake: the iceberg, the hull breaking, the last word ----
const HITS = [{ f: EV.crash, a: 10, n: 9 }, { f: EV.split, a: 11, n: 9 }, { f: W("licor") + 1, a: 4, n: 6 }, { f: W("cero") + 1, a: 4, n: 6 }, { f: W("sobrevivió", 2) + 1, a: 6, n: 7 }];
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

// ---- light arc: the night of the sinking, warm lamp-lit rooms inside the ship, a bright modern clinic, then dawn
// over the sea for the twist ----
export type Time = "morning" | "day" | "duel" | "night" | "golden";
const TIMES: Time[] = ["night", "night", "night", "morning", "morning", "night", "morning", "night", "night", "night", "night", "night", "day", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
