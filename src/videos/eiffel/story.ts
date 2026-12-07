// «El hombre que vendió la Torre Eiffel» (~59 s). Same grammar as the approved David short (RECETA_BIBLIA.md): every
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
export type Place = "calle" | "oficina" | "hotel" | "tren" | "capone" | "celda";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number };

// ---- the sets (world.ts builds them at these spots) ----
export const LUSTIG_ST = { x: 1.2, z: 4 };          // on the avenue, the tower behind him
export const TOWER = { x: 0, z: 200 };
export const KIOSK = { x: -8, z: -20 };               // reading the newspaper by the café
export const DESK = { x: 200, z: 0.5 };               // the office: desk front edge at z = 0.05, Lustig behind it
export const HOTEL = { x: 400 };                      // the table runs along x (397..403) at z = 0
export const POISSON = { x: 402.9, z: -0.9 }, LUSTIG_H = { x: 404.1, z: 0.1 };
export const DEALERS = [397.4, 398.6, 399.8, 401.0, 402.2].map((x, i) => ({ x, z: 0.95, i }));
export const TRAIN = { x: 600 };
export const POLICE = { x: 11.9, z: -40 };            // police station door on the avenue (east side)
export const COP = { x: 10.9, z: -38.4 }, BUYER2 = { x: 9.7, z: -39.6 };
export const CAPONE = { x: 800 };
export const CELL = { x: 1000 };

const RAW: { start: number; place: Place; enter?: Enter; dir?: number; keys: Key[] }[] = [
  // 1 · Un hombre vendió la Torre Eiffel, y el comprador nunca lo denunció: low on the swindler, tilt up the tower on
  // «Torre», snap back to his smug face on «nunca»
  { start: 0, place: "calle", keys: [
    { f: 0, pos: [0.55, 1.05, 1.5], look: [1.2, 1.55, 4], fov: 40, roll: -5 },
    { f: W("vendió") + 2, pos: [0.7, 0.98, 1.8], look: [1.2, 1.6, 4], fov: 35, roll: -3, e: "lin" },
    { f: W("Eiffel") + 10, pos: [0.4, 0.6, 1.2], look: [0.8, 110, 200], fov: 52, roll: 4 },
    { f: W("y") + 6, pos: [0.35, 0.55, 1.35], look: [0.8, 125, 200], fov: 48, roll: 6, e: "lin" },
    { f: W("denunció") + 4, pos: [1.15, 1.6, 1.6], look: [1.2, 1.68, 4], fov: 30, roll: -3 },
    { f: W("París") - 1, pos: [1.15, 1.6, 1.75], look: [1.2, 1.68, 4], fov: 27, roll: -5, e: "lin" },
  ] },
  // 2 · París, 1925. Victor Lustig lee ... cuesta una fortuna: crane down the avenue to him at the kiosk, punch into the
  // headline on «oxidada», tilt up to the idea on his face
  { start: W("París"), place: "calle", enter: "flash", keys: [
    { f: W("París"), pos: [-3, 7.5, -62], look: [-4, 5, 40], fov: 50, roll: 3 },
    { f: W("Victor") - 4, pos: [-4.5, 4.2, -44], look: [-6.5, 2.4, -10], fov: 48, roll: 0, e: "lin" },
    { f: W("Lustig") + 8, pos: [-7.35, 1.55, -23.0], look: [-8, 1.5, -20], fov: 40, roll: -3, e: "out" },
    { f: W("periódico") + 4, pos: [-7.75, 1.35, -21.9], look: [-8, 1.3, -20.3], fov: 44, roll: 2 , ins: true },
    { f: W("oxidada") + 4, pos: [-7.92, 1.2, -21.25], look: [-8, 1.16, -20.3], fov: 22, roll: -2 , ins: true },
    { f: W("mantenerla") + 2, pos: [-7.95, 1.2, -21.3], look: [-8, 1.15, -20.3], fov: 20, roll: -3, e: "lin" , ins: true },
    { f: W("fortuna") + 2, pos: [-7.6, 1.62, -22.6], look: [-8, 1.68, -20], fov: 30, roll: 4 },
    { f: W("Imprime"), pos: [-7.55, 1.62, -22.7], look: [-8, 1.68, -20], fov: 27, roll: 5, e: "in" },
  ] },
  // 3 · Imprime papeles falsos ... cita a seis chatarreros: the office, the stamp slams twice (shake + punch), crane up
  // to the new "official", pull back over the six letters
  { start: W("Imprime"), place: "oficina", enter: "whip", dir: 1, keys: [
    { f: W("Imprime"), pos: [199.1, 1.45, -0.7], look: [199.7, 0.82, 0.45], fov: 42, roll: 6 , ins: true },
    { f: W("falsos") - 2, pos: [199.35, 1.3, -0.35], look: [199.7, 0.82, 0.45], fov: 36, roll: 3, e: "lin" , ins: true },
    { f: W("falsos") + 6, pos: [199.4, 1.28, -0.3], look: [199.7, 0.82, 0.45], fov: 28, roll: -3 , ins: true },
    { f: W("gobierno") + 2, pos: [199.5, 1.26, -0.22], look: [199.7, 0.82, 0.45], fov: 26, roll: -4, e: "lin" , ins: true },
    { f: W("gobierno") + 8, pos: [199.55, 1.24, -0.2], look: [199.7, 0.82, 0.45], fov: 20, roll: 3 , ins: true },
    { f: W("pasar") + 8, pos: [199.3, 1.6, -1.8], look: [200.1, 1.68, 1.25], fov: 36, roll: -2 },
    { f: W("funcionario") + 4, pos: [199.55, 1.7, -1.4], look: [200.1, 1.7, 1.25], fov: 28, roll: 4 },
    { f: W("cita") + 2, pos: [199.0, 2.0, -2.2], look: [199.9, 1.0, 0.6], fov: 44, roll: -3 },
    { f: W("en", 2), pos: [198.7, 2.15, -2.7], look: [199.9, 1.0, 0.6], fov: 47, roll: -5, e: "in" },
  ] },
  // 4 · en el hotel más elegante ... vender como chatarra: down from the chandelier to the table, push to the whisper,
  // swing to the dealers' shock on «desmontar»
  { start: W("en", 2), place: "hotel", enter: "whip", dir: -1, keys: [
    { f: W("en", 2), pos: [399.2, 3.7, -3.6], look: [400, 3.3, 0.4], fov: 42, roll: -4 },
    { f: W("elegante") + 6, pos: [399.0, 2.5, -4.6], look: [400.4, 1.2, 0.4], fov: 50, roll: 0 },
    { f: W("Les") - 2, pos: [399.6, 2.2, -4.2], look: [401.0, 1.2, 0.4], fov: 50, roll: 2, e: "lin" },
    { f: W("secreto") + 2, pos: [405.0, 1.7, -2.5], look: [404.1, 1.7, 0.1], fov: 30, roll: 5 },
    { f: W("desmontar") - 3, pos: [405.0, 1.7, -2.5], look: [404.1, 1.7, 0.1], fov: 30, roll: 5 },
    { f: W("desmontar") + 4, pos: [400.6, 1.6, -3.0], look: [399.8, 1.5, 0.95], fov: 36, roll: -5 },
    { f: W("vender") + 2, pos: [400.2, 1.58, -2.8], look: [399.4, 1.5, 0.95], fov: 32, roll: -3, e: "lin" },
    { f: W("chatarra") + 6, pos: [398.8, 1.55, -2.7], look: [398.4, 1.5, 0.95], fov: 30, roll: 4 },
    { f: W("Más", 2), pos: [398.5, 1.55, -2.7], look: [398.1, 1.5, 0.95], fov: 28, roll: 5, e: "in" },
  ] },
  // 5 · Más de siete mil toneladas de hierro: under the tower, the camera rises along the iron and rolls
  { start: W("Más", 2), place: "calle", enter: "flash", keys: [
    { f: W("Más", 2), pos: [34, 2.5, 128], look: [0, 90, 200], fov: 56, roll: -8 },
    { f: W("siete") - 2, pos: [31, 6, 132], look: [0, 110, 200], fov: 52, roll: -3, e: "lin" },
    { f: W("toneladas") + 4, pos: [26, 16, 140], look: [0, 150, 200], fov: 44, roll: 5 },
    { f: W("Uno"), pos: [24, 19, 142], look: [0, 170, 200], fov: 40, roll: 8, e: "in" },
  ] },
  // 6 · Uno de ellos, André Poisson ... nota algo raro: find him at the table, punch in on his greed, then his suspicion
  { start: W("Uno"), place: "hotel", enter: "whip", dir: 1, keys: [
    { f: W("Uno"), pos: [400.8, 1.55, -4.0], look: [401.6, 1.5, 0.2], fov: 44, roll: 4 },
    { f: W("André") + 4, pos: [402.0, 1.62, -3.4], look: [402.9, 1.62, -0.9], fov: 30, roll: -3 },
    { f: W("quiere") + 2, pos: [402.05, 1.62, -3.35], look: [402.9, 1.62, -0.9], fov: 28, roll: -4, e: "lin" },
    { f: W("costa") + 6, pos: [402.2, 1.62, -3.2], look: [402.9, 1.62, -0.9], fov: 21, roll: 5 },
    { f: W("Pero") + 2, pos: [401.7, 1.55, -3.8], look: [402.9, 1.6, -0.9], fov: 34, roll: 0 },
    { f: W("raro") + 4, pos: [402.1, 1.62, -3.3], look: [402.9, 1.62, -0.9], fov: 24, roll: -6 },
    { f: W("el", 4), pos: [402.12, 1.62, -3.28], look: [402.9, 1.62, -0.9], fov: 22, roll: -7, e: "lin" },
  ] },
  // 7 · el funcionario está nervioso ... le pide un soborno: tight on the sweating swindler, the two-shot while he
  // confesses, snap zoom on «soborno»
  { start: W("el", 4), place: "hotel", enter: "whip", dir: -1, keys: [
    { f: W("el", 4), pos: [404.9, 1.72, -2.4], look: [404.1, 1.72, 0.1], fov: 28, roll: 5 },
    { f: W("nervioso") + 4, pos: [404.8, 1.72, -2.1], look: [404.1, 1.72, 0.1], fov: 21, roll: -4 },
    { f: W("Entonces") + 2, pos: [404.78, 1.72, -2.05], look: [404.1, 1.72, 0.1], fov: 20, roll: -5, e: "lin" },
    { f: W("confiesa") + 2, pos: [403.2, 1.55, -4.6], look: [403.5, 1.5, -0.4], fov: 36, roll: 0 },
    { f: W("poco") + 2, pos: [404.0, 1.55, -4.4], look: [403.6, 1.55, -0.4], fov: 33, roll: 3 },
    { f: W("pide") + 2, pos: [404.2, 1.6, -4.0], look: [403.8, 1.6, -0.3], fov: 31, roll: 2, e: "lin" },
    { f: W("soborno") + 6, pos: [404.85, 1.72, -2.2], look: [404.1, 1.72, 0.1], fov: 22, roll: 6 },
    { f: W("Poisson", 2), pos: [404.83, 1.72, -2.15], look: [404.1, 1.72, 0.1], fov: 21, roll: 6, e: "in" },
  ] },
  // 8 · Poisson se relaja ... un funcionario de verdad: glide over to him, the penny drops, punch on «verdad»
  { start: W("Poisson", 2), place: "hotel", enter: "glide", keys: [
    { f: W("Poisson", 2), pos: [404.83, 1.72, -2.15], look: [404.1, 1.72, 0.1], fov: 21, roll: 6 },
    { f: W("relaja") + 6, pos: [402.0, 1.6, -3.5], look: [402.9, 1.6, -0.9], fov: 32, roll: -3, e: "out" },
    { f: W("si") - 2, pos: [402.0, 1.6, -3.45], look: [402.9, 1.6, -0.9], fov: 31, roll: -2, e: "lin" },
    { f: W("tiene") + 2, pos: [402.1, 1.62, -3.3], look: [402.9, 1.62, -0.9], fov: 26, roll: 4 },
    { f: W("verdad") + 4, pos: [402.15, 1.62, -3.2], look: [402.9, 1.62, -0.9], fov: 20, roll: -4 },
    { f: W("Paga"), pos: [402.15, 1.62, -3.18], look: [402.9, 1.62, -0.9], fov: 19, roll: -5, e: "lin" },
  ] },
  // 9 · Paga el soborno, paga la torre: the envelope crosses, the cash lands on the table (shake)
  { start: W("Paga"), place: "hotel", enter: "flash", keys: [
    { f: W("Paga"), pos: [403.1, 1.5, -5.4], look: [403.5, 1.35, -0.4], fov: 38, roll: -4 },
    { f: W("soborno", 3) + 6, pos: [403.4, 1.5, -5.0], look: [403.5, 1.3, -0.4], fov: 35, roll: 2 },
    { f: W("paga", 2) - 2, pos: [403.45, 1.5, -4.9], look: [403.5, 1.3, -0.4], fov: 34, roll: 3, e: "lin" },
    { f: W("torre", 4) + 6, pos: [403.45, 2.1, -4.3], look: [403.5, 1.1, -0.2], fov: 52, roll: -5 },
    { f: W("y", 6), pos: [403.45, 2.15, -4.4], look: [403.5, 1.1, -0.2], fov: 54, roll: -6, e: "in" },
  ] },
  // 10 · y Lustig huye a Viena con una maleta llena de dinero: night train, push in, down to the money
  { start: W("y", 6), place: "tren", enter: "whip", dir: 1, keys: [
    { f: W("y", 6), pos: [600.9, 1.25, -1.9], look: [600.1, 1.0, 0.6], fov: 44, roll: 5 },
    { f: W("Viena") + 4, pos: [600.6, 1.2, -1.2], look: [600.25, 1.1, 0.5], fov: 34, roll: 0 },
    { f: W("maleta") + 4, pos: [599.9, 1.05, -0.8], look: [599.45, 0.6, 0.5], fov: 34, roll: -4 , ins: true },
    { f: W("dinero") - 2, pos: [599.8, 1.0, -0.6], look: [599.45, 0.58, 0.5], fov: 30, roll: -3, e: "lin" , ins: true },
    { f: W("dinero") + 6, pos: [599.7, 0.95, -0.4], look: [599.45, 0.58, 0.5], fov: 21, roll: 5 , ins: true },
    { f: W("Lo", 2), pos: [599.7, 0.95, -0.38], look: [599.45, 0.58, 0.5], fov: 20, roll: 6, e: "lin" , ins: true },
  ] },
  // 11 · Lo increíble: Poisson nunca fue a la policía. Le daba demasiada vergüenza: the station, he walks up, stops,
  // turns away; punch on «vergüenza»
  { start: W("Lo", 2), place: "calle", enter: "flash", keys: [
    { f: W("Lo", 2), pos: [3.5, 2.6, -52], look: [10, 2.3, -40], fov: 48, roll: -4 },
    { f: W("Poisson", 3) - 2, pos: [4.5, 2.1, -50], look: [10, 2.0, -40], fov: 46, roll: -1, e: "lin" },
    { f: W("policía") + 4, pos: [7.4, 1.55, -45.8], look: [9.9, 1.55, -41.8], fov: 34, roll: 3 },
    { f: W("Le", 3) + 2, pos: [8.0, 1.58, -44.8], look: [9.9, 1.6, -41.8], fov: 30, roll: 4, e: "lin" },
    { f: W("vergüenza") + 6, pos: [8.5, 1.6, -44.3], look: [9.9, 1.6, -41.8], fov: 22, roll: -5 },
    { f: W("Así"), pos: [8.52, 1.6, -44.25], look: [9.9, 1.6, -41.8], fov: 21, roll: -6, e: "lin" },
  ] },
  // 12 · Así que Lustig volvió a París a venderla otra vez: back on the avenue, tower behind, orbit and punch on «otra vez»
  { start: W("Así"), place: "calle", enter: "whip", dir: -1, keys: [
    { f: W("Así"), pos: [3.2, 1.3, 0.4], look: [1.4, 2.6, 4.5], fov: 46, roll: 5 },
    { f: W("París", 2) + 2, pos: [1.9, 1.1, 1.4], look: [1.3, 2.2, 4.5], fov: 40, roll: 0 },
    { f: W("venderla") + 2, pos: [1.0, 1.0, 1.6], look: [1.2, 3.5, 30], fov: 44, roll: -4 },
    { f: W("otra") + 6, pos: [1.15, 1.6, 1.6], look: [1.2, 1.68, 4], fov: 27, roll: 5 },
    { f: W("Esta", 3), pos: [1.15, 1.6, 1.7], look: [1.2, 1.68, 4], fov: 25, roll: 6, e: "in" },
  ] },
  // 13 · Esta vez, el comprador sí lo denunció, y él escapó: at the station the buyer points, the cop whistles,
  // Lustig bolts past the lens
  { start: W("Esta", 3), place: "calle", enter: "whip", dir: 1, keys: [
    { f: W("Esta", 3), pos: [6.2, 1.5, -44.5], look: [10.3, 1.6, -39.2], fov: 40, roll: -4 },
    { f: W("comprador", 2) + 4, pos: [8.6, 1.55, -44.4], look: [10.2, 1.62, -39.0], fov: 34, roll: 0 },
    { f: W("denunció", 2) + 2, pos: [9.0, 1.6, -43.4], look: [10.2, 1.66, -39.0], fov: 30, roll: 6 },
    { f: W("escapó") + 4, pos: [6.6, 1.5, -40.5], look: [5.2, 1.4, -33], fov: 40, roll: -3 },
    { f: W("Años"), pos: [6.5, 1.4, -41.0], look: [5.4, 1.3, -35], fov: 46, roll: -8, e: "in" },
  ] },
  // 14 · Años después estafó hasta a Al Capone: night office, the gangster across the desk, punch on «Capone»
  { start: W("Años"), place: "capone", enter: "flash", keys: [
    { f: W("Años"), pos: [802.4, 1.6, -4.0], look: [800.9, 1.4, 0.4], fov: 46, roll: 4 },
    { f: W("estafó") + 4, pos: [802.1, 1.55, -3.6], look: [800.8, 1.45, 0.4], fov: 42, roll: -2 },
    { f: W("Al") - 2, pos: [801.7, 1.55, -2.8], look: [800.45, 1.6, 1.3], fov: 32, roll: -3, e: "lin" },
    { f: W("Capone") + 6, pos: [799.3, 1.65, -1.7], look: [800.05, 1.65, 1.3], fov: 26, roll: 5 },
    { f: W("Cuando"), pos: [799.32, 1.65, -1.65], look: [800.05, 1.65, 1.3], fov: 24, roll: 6, e: "in" },
  ] },
  // 15 · Cuando murió en prisión ... «vendedor aprendiz»: the cell, then into the death certificate, punch on the word
  { start: W("Cuando"), place: "celda", enter: "whip", dir: -1, keys: [
    { f: W("Cuando"), pos: [1002.2, 1.6, -3.6], look: [1000.2, 1.25, 0.6], fov: 44, roll: -4 },
    { f: W("prisión") + 6, pos: [1001.9, 1.4, -2.7], look: [999.7, 1.2, 0.5], fov: 38, roll: 2 },
    { f: W("certificado") - 2, pos: [1001.1, 1.4, -2.6], look: [1001.3, 1.25, 0.9], fov: 40, roll: -2, e: "lin" , ins: true },
    { f: W("defunción") + 4, pos: [1001.3, 1.25, -1.9], look: [1001.3, 1.2, 0.93], fov: 36, roll: 3 , ins: true },
    { f: W("profesión") + 4, pos: [1001.3, 1.17, -1.4], look: [1001.3, 1.13, 0.93], fov: 30, roll: -3 , ins: true },
    { f: W("vendedor") - 2, pos: [1001.3, 1.16, -1.25], look: [1001.3, 1.13, 0.93], fov: 30, roll: -3, e: "lin" , ins: true },
    { f: W("aprendiz") + 4, pos: [1001.3, 1.14, -1.0], look: [1001.3, 1.13, 0.93], fov: 30, roll: 3 , ins: true },
    { t: 1, pos: [1001.3, 1.14, -0.92], look: [1001.3, 1.13, 0.93], fov: 29, roll: 4, e: "lin", ins: true },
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
    keys: r.keys.map(guard), enter: r.enter ?? "flash", dir: r.dir ?? 1 };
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
  slam1: W("falsos") + 2, slam2: W("gobierno") + 4, letters: W("cita") - 2, envelope: W("Paga") + 4, cash: W("torre", 4) + 2,
  run: W("y", 7) - 4, whistle: W("denunció", 2) + 6, give: W("estafó") - 2, circle: W("vendedor") - 1, news: W("periódico") - 6,
};
export const worldF = (f: number) => f;

export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  const S = SHOTS[id - 1], u = (f - S.a) / (S.b - S.a);
  switch (id) {
    case 1: return u > 0.3 && u < 0.7 ? { cInf: 0 } : { cInf: 3 };
    case 2: return u < 0.3 ? { cInf: 0 } : { cInf: 3 };
    case 5: return { cInf: 0 };
    case 15: return u < 0.3 ? { cInf: 2 } : { cInf: 3, focus: [1001.3, 1.2, 0.93] };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: W("París") + 6, b: W("Victor") + 6, label: "París, 1925", sub: "Victor Lustig, estafador", col: "#ffffff" },
  { a: W("hotel") + 2, b: W("Les") - 2, label: "Hôtel de Crillon", sub: "el más elegante de París", col: "#ffd23f" },
  { a: W("siete") - 3, b: W("Uno") - 2, label: "7.300 toneladas", sub: "de hierro", col: "#ffd23f" },
  { a: W("Viena") - 2, b: W("Lo", 2) - 2, label: "Rumbo a Viena", sub: "con el dinero de la torre", col: "#ffffff" },
  { a: W("Al") - 2, b: W("Cuando") - 2, label: "Al Capone", sub: "el gánster más temido", col: "#ffd23f" },
];

// ---- lip flap while a quoted line is said on screen (the buyer shouting at the station) ----
export const QUOTES = { buyer: [W("comprador", 2) - 2, W("denunció", 2, true)] } as const;
export const mouthOpen = (f: number, q: readonly [number, number]) => {
  if (f < q[0] || f > q[1]) return false;
  for (const w of WORDS) { const s = w.s * FPS - 2, e = w.e * FPS - 2; if (f >= s && f < s + 0.7 * (e - s)) return true; }
  return false;
};

// ---- impact shake: the stamp slams, the cash lands, the last word ----
const HITS = [{ f: EV.slam1, a: 7, n: 7 }, { f: EV.slam2, a: 8, n: 7 }, { f: EV.cash, a: 9, n: 8 }, { f: W("desmontar") + 1, a: 5, n: 6 }, { f: W("aprendiz") + 1, a: 6, n: 7 }];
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

// ---- light arc: golden hook, Paris morning, warm interiors, the tower at sunset, night train, cool day at the
// station, night for Capone and the cell ----
export type Time = "morning" | "day" | "duel" | "night" | "golden";
const TIMES: Time[] = ["golden", "morning", "morning", "morning", "golden", "morning", "morning", "morning", "morning", "night", "day", "golden", "day", "night", "night"];
export const timeOf = (id: number): Time => TIMES[id - 1];
