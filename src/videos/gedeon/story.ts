// «Gedeón y los 300» (~65 s). Same grammar as the approved David short (RECETA_BIBLIA.md): every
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
export type Place = "valle" | "parada" | "casa";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number };

// ---- the sets (world.ts builds them) ----
// The valley of Jezreel as the David short's valley: the spring of Harod runs along z = 0; Israel's camp on the ridge at
// z <= -55 (y 20), the Midianites on the ridge at z >= 55 with their tents around MCAMP; the parade for the explanation at
// x 420 (flat), the modern house with the police cars at x 600.
export const RY = 20;                                   // ridge top height
export const GID = { x: 0, z: -58.6 };                  // Gideon in front of his army
export const LAP = { x: 1.5, z: -2.6 };                 // the soldier lapping water from his hand
export const GID_B = { x: -3.4, z: -5.2 };              // Gideon at the spring
export const G300 = { x: 0, z: -5 };                    // Gideon in front of the 300
export const INS = { x: -6, y: 1.3, z: -6 };            // the jar insert (a card)
export const MCAMP = { x: 0, z: 112 }, RING_R = 50;     // the Midianite camp and the ring of the 300 around it
export const RING_G = { x: 0, z: MCAMP.z - RING_R };    // Gideon's spot on the ring (its south point)
export const TRUMP = { x: 420, z: 0 };                  // the trumpeter in front of his troop
export const HOUSE = { x: 600, z: 0 }, MAN = { x: 600, z: 4.2 };
export const PLACE_OFF: Record<Place, V3> = { valle: [0, 0, 0], parada: [0, 0, 0], casa: [0, 0, 0] };
const shift = (k: Key, o: V3): Key => ({ ...k, pos: [k.pos[0] + o[0], k.pos[1] + o[1], k.pos[2] + o[2]], look: [k.look[0] + o[0], k.look[1] + o[1], k.look[2] + o[2]] });
const Y = RY, GZ = GID.z, RZ = RING_G.z;

const RAW: { start: number; place: Place; enter?: Enter; dir?: number; keys: Key[] }[] = [
  // 1 · Dios le dijo a un general que tenía demasiados soldados para ganar: Gideon looks up into a shaft of light;
  // the crane pulls back to reveal the army on «soldados»
  { start: 0, place: "valle", keys: [
    { f: 0, pos: [1.2, Y + 1.5, GZ + 4.4], look: [0, Y + 1.6, GZ], fov: 36, roll: -4 },
    { f: W("general") + 4, pos: [0.9, Y + 1.45, GZ + 3.9], look: [0, Y + 1.65, GZ], fov: 28, roll: 4 },
    { f: W("demasiados") - 2, pos: [0.8, Y + 1.4, GZ + 3.7], look: [0, Y + 1.65, GZ], fov: 27, roll: 5, e: "lin" },
    { f: W("soldados") + 6, pos: [6, Y + 7, GZ + 14], look: [0, Y + 1, GZ - 14], fov: 52, roll: -5 },
    { f: W("ganar") + 4, pos: [5.2, Y + 6.4, GZ + 13], look: [0, Y + 1, GZ - 14], fov: 45, roll: -3 },
    { f: W("israel") - 1, pos: [5.0, Y + 6.3, GZ + 12.8], look: [0, Y + 1, GZ - 14], fov: 44, roll: -2, e: "lin" },
  ] },
  // 2 · Israel, hace unos tres mil doscientos años: the whole valley, both camps, the spring
  { start: W("israel"), place: "valle", enter: "whip", dir: 1, keys: [
    { f: W("israel"), pos: [-72, 44, -34], look: [0, 14, 50], fov: 52, roll: 3 },
    { f: W("tres") + 4, pos: [-66, 41, -27], look: [0, 15, 55], fov: 42, roll: -4 },
    { f: W("años") + 4, pos: [-60, 39, -21], look: [2, 16, 60], fov: 38, roll: -6 },
    { f: W("los") - 1, pos: [-59, 38.6, -20], look: [2, 16, 60], fov: 37, roll: -7, e: "lin" },
  ] },
  // 3 · Los madianitas invaden con un ejército tan grande que parecen langostas: ciento treinta y cinco mil hombres
  { start: W("los"), place: "valle", enter: "flash", keys: [
    { f: W("los"), pos: [3, Y + 1.0, 52], look: [0, Y + 1.5, 61], fov: 42, roll: -4 },
    { f: W("invaden") + 4, pos: [2.6, Y + 1.1, 53.2], look: [0, Y + 1.6, 61], fov: 34, roll: 4 },
    { f: W("ejército") + 2, pos: [-6, 30, 44], look: [0, Y + 1, 80], fov: 50, roll: -3 },
    { f: W("langostas") + 4, pos: [-12, 44, 36], look: [0, Y, 88], fov: 56, roll: 5 },
    { f: W("ciento") + 4, pos: [-11, 42, 38], look: [0, Y, 88], fov: 44, roll: -5 },
    { f: W("gedeón") - 1, pos: [-10.5, 41, 39], look: [0, Y, 88], fov: 40, roll: -6, e: "lin" },
  ] },
  // 4 · Gedeón junta treinta y dos mil: Gideon in front of his army, punch on the number
  { start: W("gedeón"), place: "valle", enter: "whip", dir: -1, keys: [
    { f: W("gedeón"), pos: [4, Y + 1.4, GZ + 7], look: [0, Y + 1.4, GZ - 1.4], fov: 46, roll: 4 },
    { f: W("treinta", 2) + 4, pos: [3.2, Y + 1.6, GZ + 5.6], look: [0, Y + 1.6, GZ - 1.4], fov: 36, roll: -4 },
    { f: W("mil", 3) + 4, pos: [2.6, Y + 3, GZ + 8.6], look: [0, Y + 1, GZ - 7.4], fov: 44, roll: 5 },
    { f: W("y", 3) - 1, pos: [2.5, Y + 3, GZ + 8.4], look: [0, Y + 1, GZ - 7.4], fov: 43, roll: 6, e: "lin" },
  ] },
  // 5 · Y Dios le dice: «Son demasiados»: Gideon, stunned, in the light
  { start: W("y", 3), place: "valle", enter: "flash", keys: [
    { f: W("y", 3), pos: [-1.2, Y + 1.2, GZ + 3.6], look: [0, Y + 1.7, GZ], fov: 38, roll: -3 },
    { f: W("dice") + 2, pos: [-1.0, Y + 1.1, GZ + 3.2], look: [0, Y + 1.75, GZ], fov: 32, roll: 3 },
    { f: W("demasiados", 2) + 3, pos: [-0.8, Y + 1.0, GZ + 3.0], look: [0, Y + 1.8, GZ], fov: 25, roll: -6 },
    { f: W("manda") - 1, pos: [-0.78, Y + 1.0, GZ + 2.95], look: [0, Y + 1.8, GZ], fov: 24, roll: -7, e: "lin" },
  ] },
  // 6 · Manda a casa a los que tienen miedo… y se van veintidós mil. Quedan diez mil: the army thins out
  { start: W("manda"), place: "valle", enter: "whip", dir: 1, keys: [
    { f: W("manda"), pos: [18, Y + 14, GZ + 15], look: [0, Y + 1, GZ - 21], fov: 50, roll: 4 },
    { f: W("miedo") + 4, pos: [16, Y + 12, GZ + 13], look: [0, Y + 1, GZ - 19], fov: 42, roll: -3 },
    { f: W("veintidós") + 4, pos: [14, Y + 18, GZ + 17], look: [0, Y, GZ - 23], fov: 52, roll: 5 },
    { f: W("quedan") + 4, pos: [12, Y + 16, GZ + 15], look: [0, Y, GZ - 23], fov: 44, roll: -5 },
    { f: W("diez") + 4, pos: [11.6, Y + 15.6, GZ + 14.6], look: [0, Y, GZ - 23], fov: 37, roll: 6 },
    { f: W("todavía") - 1, pos: [11.5, Y + 15.5, GZ + 14.5], look: [0, Y, GZ - 23], fov: 36, roll: 7, e: "lin" },
  ] },
  // 7 · «Todavía son muchos»: Gideon, worried, back in the light
  { start: W("todavía"), place: "valle", enter: "flash", keys: [
    { f: W("todavía"), pos: [1.2, Y + 1.3, GZ + 3.6], look: [0, Y + 1.7, GZ], fov: 34, roll: 4 },
    { f: W("muchos") + 4, pos: [1.0, Y + 1.2, GZ + 3.2], look: [0, Y + 1.75, GZ], fov: 25, roll: -5 },
    { f: W("los", 3) - 1, pos: [0.98, Y + 1.2, GZ + 3.15], look: [0, Y + 1.75, GZ], fov: 24, roll: -6, e: "lin" },
  ] },
  // 8 · Los lleva al río a beber. Casi todos se arrodillan y beben directo del agua: low along the bank
  { start: W("los", 3), place: "valle", enter: "whip", dir: -1, keys: [
    { f: W("los", 3), pos: [-10, 2.2, -6.5], look: [-2, 0.8, -1.6], fov: 48, roll: -3 },
    { f: W("río") + 4, pos: [-9, 1.8, -6], look: [-1, 0.7, -1.6], fov: 42, roll: 3 },
    { f: W("arrodillan") + 4, pos: [-4.8, 1.1, -4.6], look: [-1.5, 0.5, -1.6], fov: 40, roll: -5 },
    { f: W("agua") + 4, pos: [-3.9, 1.0, -4.3], look: [-1.2, 0.45, -1.6], fov: 34, roll: 5 },
    { f: W("solo") - 1, pos: [-3.85, 1.0, -4.28], look: [-1.2, 0.45, -1.6], fov: 33, roll: 6, e: "lin" },
  ] },
  // 9 · Solo trescientos se llevan el agua a la boca con la mano, sin dejar de vigilar
  { start: W("solo"), place: "valle", enter: "flash", keys: [
    { f: W("solo"), pos: [4.4, 1.5, -6.0], look: [LAP.x, 1.2, LAP.z], fov: 44, roll: 4 },
    { f: W("trescientos") + 4, pos: [3.8, 1.6, -5.4], look: [LAP.x, 1.3, LAP.z], fov: 34, roll: -4 },
    { f: W("boca") + 2, pos: [3.2, 1.7, -4.8], look: [LAP.x, 1.35, LAP.z], fov: 28, roll: 5 },
    { f: W("vigilar") + 4, pos: [3.1, 1.7, -4.7], look: [LAP.x, 1.35, LAP.z], fov: 26, roll: -6 },
    { f: W("con", 3) - 1, pos: [3.08, 1.7, -4.68], look: [LAP.x, 1.35, LAP.z], fov: 25, roll: -7, e: "lin" },
  ] },
  // 10 · Con esos trescientos se queda: Gideon in front of his little band
  { start: W("con", 3), place: "valle", enter: "whip", dir: 1, keys: [
    { f: W("con", 3), pos: [2.6, 2.6, 2.6], look: [0, 1.3, -9], fov: 50, roll: -4 },
    { f: W("trescientos", 2) + 4, pos: [1.9, 2.2, 0.6], look: [0, 1.4, -7], fov: 40, roll: 4 },
    { f: W("queda") + 4, pos: [1.2, 1.9, -1.0], look: [0, 1.6, -5], fov: 30, roll: -5 },
    { f: W("a", 6) - 1, pos: [1.18, 1.9, -1.05], look: [0, 1.6, -5], fov: 29, roll: -6, e: "lin" },
  ] },
  // 11 · A cada uno le da una trompeta: dusk, Gideon lifts a ram's horn
  { start: W("a", 6), place: "valle", enter: "flash", keys: [
    { f: W("a", 6), pos: [-2.2, 1.7, -1.4], look: [0, 1.5, -5.4], fov: 46, roll: 4 },
    { f: W("uno") + 2, pos: [-1.6, 1.7, -1.8], look: [0, 1.55, -5.2], fov: 38, roll: -3 },
    { f: W("trompeta") + 3, pos: [-1.0, 1.75, -2.0], look: [0, 1.65, -5], fov: 30, roll: 5 },
    { f: W("un", 3) - 1, pos: [-0.98, 1.75, -2.02], look: [0, 1.65, -5], fov: 29, roll: 6, e: "lin" },
  ] },
  // 12 · un cántaro vacío y una antorcha escondida adentro: the insert, the torch goes down into the jar
  { start: W("un", 3), place: "valle", enter: "whip", dir: -1, keys: [
    { f: W("un", 3), pos: [INS.x + 0.5, INS.y + 0.1, INS.z + 2.9], look: [INS.x, INS.y, INS.z], fov: 44, roll: -4, ins: true },
    { f: W("vacío") + 3, pos: [INS.x + 0.3, INS.y + 0.05, INS.z + 2.5], look: [INS.x, INS.y, INS.z], fov: 38, roll: 3, ins: true },
    { f: W("antorcha") + 3, pos: [INS.x - 0.2, INS.y + 0.1, INS.z + 2.6], look: [INS.x, INS.y + 0.1, INS.z], fov: 40, roll: -3, ins: true },
    { f: W("adentro") + 4, pos: [INS.x - 0.1, INS.y, INS.z + 2.2], look: [INS.x, INS.y - 0.1, INS.z], fov: 32, roll: 5, ins: true },
    { f: W("a", 7) - 1, pos: [INS.x - 0.1, INS.y, INS.z + 2.15], look: [INS.x, INS.y - 0.1, INS.z], fov: 31, roll: 6, e: "lin", ins: true },
  ] },
  // 13 · A medianoche rodean el campamento enemigo: behind the 300 on the hill, the camp below, the jars glowing faintly
  { start: W("a", 7), place: "valle", enter: "flash", keys: [
    { f: W("a", 7), pos: [-3.4, Y + 1.9, RZ - 6.4], look: [0, Y + 1.0, RZ + 30], fov: 46, roll: -3 },
    { f: W("rodean") + 4, pos: [-10, Y + 14, RZ - 12], look: [0, Y, MCAMP.z], fov: 54, roll: 4 },
    { f: W("campamento") + 4, pos: [-9.2, Y + 13, RZ - 10.5], look: [0, Y, MCAMP.z], fov: 44, roll: -4 },
    { f: W("rompen") - 1, pos: [-9.1, Y + 12.9, RZ - 10.3], look: [0, Y, MCAMP.z], fov: 43, roll: -5, e: "lin" },
  ] },
  // 14 · Rompen los cántaros, trescientas luces aparecen de golpe: smash, torches up, the ring lights all at once
  { start: W("rompen"), place: "valle", enter: "flash", keys: [
    { f: W("rompen"), pos: [-3.2, Y + 1.6, RZ - 4.8], look: [0, Y + 1.5, RZ], fov: 46, roll: 4 },
    { f: W("cántaros") + 4, pos: [-2.6, Y + 1.6, RZ - 4.2], look: [0, Y + 1.6, RZ], fov: 38, roll: -5 },
    { f: W("trescientas") + 6, pos: [-8, Y + 16, RZ - 18], look: [0, Y, MCAMP.z - 4], fov: 56, roll: 3 },
    { f: W("golpe") + 3, pos: [-7.5, Y + 15, RZ - 17], look: [0, Y, MCAMP.z - 4], fov: 44, roll: -5 },
    { f: W("suenan") - 1, pos: [-7.4, Y + 14.9, RZ - 16.8], look: [0, Y, MCAMP.z - 4], fov: 43, roll: -6, e: "lin" },
  ] },
  // 15 · suenan las trompetas y gritan: «¡Por el Señor y por Gedeón!»: horns and torches, Gideon shouting
  { start: W("suenan"), place: "valle", enter: "whip", dir: 1, keys: [
    { f: W("suenan"), pos: [2.8, Y + 1.5, RZ - 4.6], look: [0, Y + 1.6, RZ], fov: 46, roll: -4 },
    { f: W("trompetas") + 4, pos: [2.2, Y + 1.6, RZ - 3.8], look: [0, Y + 1.7, RZ], fov: 36, roll: 5 },
    { f: W("gritan") + 2, pos: [1.2, Y + 1.7, RZ - 3.6], look: [0, Y + 1.75, RZ], fov: 31, roll: -5 },
    { f: W("señor") + 2, pos: [1.0, Y + 1.75, RZ - 3.4], look: [0, Y + 1.8, RZ], fov: 25, roll: 6 },
    { f: W("gedeón", 2) + 4, pos: [0.9, Y + 1.75, RZ - 3.3], look: [0, Y + 1.8, RZ], fov: 23, roll: -6 },
    { f: W("fíjate") - 1, pos: [0.88, Y + 1.75, RZ - 3.28], look: [0, Y + 1.8, RZ], fov: 22, roll: -7, e: "lin" },
  ] },
  // 16 · Fíjate: en esa época, cada trompeta guiaba a una tropa de cientos de soldados
  { start: W("fíjate"), place: "parada", enter: "flash", keys: [
    { f: W("fíjate"), pos: [TRUMP.x + 1.4, 1.6, 3.6], look: [TRUMP.x, 1.55, TRUMP.z], fov: 38, roll: 4 },
    { f: W("trompeta", 2) + 4, pos: [TRUMP.x + 1.1, 1.65, 3.2], look: [TRUMP.x, 1.65, TRUMP.z], fov: 29, roll: -4 },
    { f: W("tropa") + 4, pos: [TRUMP.x + 3, 7, 10], look: [TRUMP.x, 0.5, -6], fov: 52, roll: 5 },
    { f: W("cientos") + 4, pos: [TRUMP.x + 2.8, 6.6, 9.4], look: [TRUMP.x, 0.5, -6], fov: 44, roll: -4 },
    { f: W("es") - 1, pos: [TRUMP.x + 2.75, 6.5, 9.3], look: [TRUMP.x, 0.5, -6], fov: 43, roll: -5, e: "lin" },
  ] },
  // 17 · Es como oír trescientas sirenas de policía alrededor de tu casa: a man at his door at night, police lights
  { start: W("es"), place: "casa", enter: "whip", dir: -1, keys: [
    { f: W("es"), pos: [MAN.x + 1.4, 1.7, MAN.z + 3.8], look: [MAN.x, 1.55, MAN.z], fov: 42, roll: 3 },
    { f: W("oír") + 2, pos: [MAN.x + 1.0, 1.7, MAN.z + 3.3], look: [MAN.x, 1.6, MAN.z], fov: 32, roll: -4 },
    { f: W("sirenas") + 4, pos: [HOUSE.x + 6, 3.5, 12], look: [HOUSE.x, 1.4, 4], fov: 50, roll: 5 },
    { f: W("alrededor") + 4, pos: [HOUSE.x + 12, 16, 18], look: [HOUSE.x, 0, 0], fov: 56, roll: -4 },
    { f: W("casa", 2) + 4, pos: [HOUSE.x + 11.6, 15.6, 17.6], look: [HOUSE.x, 0, 0], fov: 50, roll: -6 },
    { f: W("no") - 1, pos: [HOUSE.x + 11.5, 15.5, 17.5], look: [HOUSE.x, 0, 0], fov: 49, roll: -7, e: "lin" },
  ] },
  // 18 · no piensas que son trescientos policías, piensas que es una ciudad entera
  { start: W("no"), place: "casa", enter: "flash", keys: [
    { f: W("no"), pos: [MAN.x + 0.9, 1.7, MAN.z + 3.2], look: [MAN.x, 1.65, MAN.z], fov: 36, roll: -4 },
    { f: W("trescientos", 3) + 4, pos: [MAN.x + 0.8, 1.7, MAN.z + 3.0], look: [MAN.x, 1.7, MAN.z], fov: 28, roll: 4 },
    { f: W("policías") + 6, pos: [MAN.x + 0.78, 1.7, MAN.z + 2.95], look: [MAN.x, 1.7, MAN.z], fov: 26, roll: 5, e: "lin" },
    { f: W("ciudad") + 4, pos: [HOUSE.x + 16, 30, 30], look: [HOUSE.x, 0, 0], fov: 58, roll: -5 },
    { f: W("entera") + 6, pos: [HOUSE.x + 15.4, 29, 29], look: [HOUSE.x, 0, 0], fov: 50, roll: 4 },
    { f: W("los", 5) - 1, pos: [HOUSE.x + 15.3, 28.8, 28.8], look: [HOUSE.x, 0, 0], fov: 49, roll: 5, e: "lin" },
  ] },
  // 19 · Los madianitas, a oscuras, se atacan entre ellos y huyen: chaos among the tents
  { start: W("los", 5), place: "valle", enter: "whip", dir: 1, keys: [
    { f: W("los", 5), pos: [-4.5, Y + 1.8, MCAMP.z - 13], look: [0, Y + 1.4, MCAMP.z - 5], fov: 48, roll: -4 },
    { f: W("oscuras") + 4, pos: [-3.8, Y + 1.7, MCAMP.z - 12], look: [0, Y + 1.5, MCAMP.z - 5], fov: 38, roll: 4 },
    { f: W("atacan") + 3, pos: [-2, Y + 1.6, MCAMP.z - 10.5], look: [0.5, Y + 1.5, MCAMP.z - 5], fov: 34, roll: -6 },
    { f: W("huyen") + 4, pos: [2, Y + 2.6, MCAMP.z - 14], look: [0, Y + 1.2, MCAMP.z - 2], fov: 50, roll: 5 },
    { f: W("trescientos", 4) - 1, pos: [1.9, Y + 2.55, MCAMP.z - 13.8], look: [0, Y + 1.2, MCAMP.z - 2], fov: 49, roll: 6, e: "lin" },
  ] },
  // 20 · Trescientos contra ciento treinta y cinco mil… y ganaron sin sacar la espada: dawn, the 300 cheering
  { start: W("trescientos", 4), place: "valle", enter: "flash", keys: [
    { f: W("trescientos", 4), pos: [3.5, 2.8, 3.5], look: [0, 1.4, -8], fov: 52, roll: 4 },
    { f: W("contra") + 4, pos: [3.0, 2.6, 2.5], look: [0, 1.4, -8], fov: 44, roll: -4 },
    { f: W("mil", 6) + 4, pos: [1.4, 2.0, -0.6], look: [0, 1.6, -5], fov: 36, roll: 5 },
    { f: W("ganaron") + 4, pos: [1.0, 1.85, -1.4], look: [0, 1.65, -5], fov: 28, roll: -5 },
    { f: W("espada") + 4, pos: [0.9, 1.8, -1.6], look: [0, 1.65, -5], fov: 22, roll: 6 },
    { t: 1, pos: [0.88, 1.8, -1.62], look: [0, 1.65, -5], fov: 21, roll: 7, e: "lin" },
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
  leave0: W("van") - 6, leave1: W("quedan") + 12, smash: W("cántaros") + 1, ring: W("aparecen"), horns: W("suenan") - 2,
  torchIn0: W("antorcha"), torchIn1: W("escondida") + 8, flee: W("huyen") - 4,
};
export const worldF = (f: number) => f;

export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  const S = SHOTS[id - 1], u = (f - S.a) / (S.b - S.a);
  switch (id) {
    case 2: case 3: case 6: case 13: return { cInf: 0 };
    case 1: return u < 0.5 ? { cInf: 3 } : { cInf: 0 };
    case 14: case 17: case 18: return u < 0.4 ? { cInf: 2 } : { cInf: 0 };
    case 12: return { cInf: 2, focus: [INS.x, INS.y, INS.z] };
    case 16: return u < 0.4 ? { cInf: 3 } : { cInf: 0 };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: W("israel") + 4, b: W("los") - 4, label: "Israel, hace 3.200 años", sub: "valle de Jezreel", col: "#ffffff" },
  { a: W("ciento") - 2, b: W("gedeón") - 3, label: "135.000", sub: "madianitas", col: "#ff9a7a" },
  { a: W("treinta", 2) - 2, b: W("y", 3) - 3, label: "32.000", sub: "soldados de Gedeón", col: "#ffffff" },
  { a: W("veintidós") - 2, b: W("quedan") - 3, label: "−22.000", sub: "se van a casa", col: "#ff9a7a" },
  { a: W("quedan"), b: W("todavía") - 3, label: "Quedan 10.000", sub: "", col: "#ffffff" },
  { a: W("trescientos") - 1, b: W("a", 6) - 3, label: "Solo 300", sub: "beben vigilando", col: "#ffd23f" },
  { a: W("a", 7) + 4, b: W("rompen") - 3, label: "Medianoche", sub: "alrededor del campamento", col: "#ffffff" },
  { a: W("trompeta", 2) - 1, b: W("es") - 3, label: "1 trompeta", sub: "= cientos de soldados", col: "#ffd23f" },
  { a: W("sirenas") - 1, b: W("no") - 3, label: "300 sirenas", sub: "alrededor de tu casa", col: "#9fd8ff" },
  { a: W("contra") - 2, b: TOTAL, label: "300 contra 135.000", sub: "sin sacar la espada", col: "#ffd23f" },
];

// ---- the battle cry: the 300 and Gideon shout word by word ----
export const QUOTES = { grito: [W("por") - 2, W("gedeón", 2, true)] as [number, number] } as const;
export const mouthOpen = (f: number, q: readonly [number, number]) => {
  if (f < q[0] || f > q[1]) return false;
  for (const w of WORDS) { const s = w.s * FPS - 2, e = w.e * FPS - 2; if (f >= s && f < s + 0.7 * (e - s)) return true; }
  return false;
};


// ---- impact shake: the jars smashing, the lights, the camp turning on itself, the last word ----
const HITS = [{ f: EV.smash, a: 9, n: 9 }, { f: W("golpe") + 1, a: 6, n: 7 }, { f: W("atacan") + 1, a: 8, n: 8 },
  { f: W("demasiados", 2) + 1, a: 4, n: 6 }, { f: W("ciento") + 1, a: 4, n: 6 }, { f: W("espada") + 1, a: 6, n: 7 }];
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

// ---- light arc: morning on the ridge, hard noon for God's «too many», the spring by day, dusk for the jars, the
// midnight attack, a day parade and a modern night for the explanation, golden dawn for the victory ----
export type Time = "morning" | "day" | "duel" | "night" | "golden";
const TIMES: Time[] = ["morning", "morning", "day", "day", "duel", "day", "duel", "day", "day", "day", "golden", "golden", "night", "night", "night", "day", "night", "night", "night", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
