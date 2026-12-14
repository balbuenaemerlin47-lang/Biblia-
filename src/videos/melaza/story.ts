// «La inundación de melaza» (~48 s, Boston, 15 de enero de 1919). Same grammar as the approved shorts: one idea = one
// continuous take of ~1.5-2.5 s, the camera never stops (every last key is linear), punches and roll on the beats.
// One street set: the North End street along x (z 0), brick fronts on the north side, the giant tank in its yard behind
// them, the elevated railway along the south kerb (z 7) and the wharf and the harbour beyond (z 12+). The court at x 500.
// The flood is a pure function of the WORLD frame (wt = f + wf): the hook and the reveal replay moments of the flood.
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
export type Place = "calle" | "corte";
export type Enter = "glide" | "whip" | "flash";
export type ShotDef = { id: number; a: number; b: number; place: Place; keys: Key[]; enter: Enter; dir: number; wf: number };

// ---------------- the street set ----------------
export const TANK: V3 = [24, 0, -26];
export const TANK_R = 13.5, TANK_H = 15;
export const ELZ = 7, ELY = 5.6;                       // the elevated railway deck
export const WHARF = 12;                               // the quay edge; the harbour beyond
export const HOUSE: V3 = [44.6, 0, 14];                // the wooden house on the pier (shot 13)
export const BENT = { x0: 50, x1: 66 };                // the elevated section the wave knocks over (shot 13)
export const SHIP: V3 = [6, 0, 24];                    // the tanker at the pier pumping into the tank (shot 6)
export const LEAK: V3 = [TANK[0] + 2.5, 0, TANK[2] + TANK_R + 0.05]; // the leak seam facing the street (shot 7)
export const KID: V3 = [LEAK[0] + 0.6, 0, LEAK[2] + 1.3];
export const SPLASH: V3 = [-6, 0, 1.2];                // the man who gets splashed (shots 3-4)
export const TRAP: V3 = [36, 0, 1.6];                  // the trapped horse and people (shot 14)
export const PULL: V3 = [-14, 0, 0.6];                 // the rescuers tugging (shots 16-17)
export const SNIFF: V3 = [-4, 0, 1.0];                 // the sniffer, decades later (shots 22-24)

// ---------------- the flood (world frames) ----------------
export const TB = W("revento") + 2;                    // the tank bursts
const dtOf = (wt: number) => (wt - TB) / FPS;
/** radius of the wave front from the tank axis (m) */
export const waveR = (wt: number) => TANK_R + 5 * Math.max(0, dtOf(wt));
/** crest height of the wave (m): up to 8 m, then it spreads out */
export const waveH = (wt: number) => {
  const d = dtOf(wt);
  if (d <= 0) return 0;
  if (d < 1.6) return 8 * smooth(d / 1.6);
  if (d < 3.4) return 8;
  return Math.max(1.4, 8 - 5.2 * smooth((d - 3.4) / 3.2) - 1.4 * smooth((d - 6.6) / 3));
};
/** the level the flood settles to behind the front (m) */
export const floodL = (wt: number) => { const d = dtOf(wt); return d <= 0 ? 0 : 0.95 + 2.4 * Math.exp(-d / 1.6) * smooth(d / 0.6); };
/** the chase: the runner along the street, just ahead of the wave */
export const S12 = W("cincuenta") - 3;
export const runX = (wt: number) => 50 + 4.6 * (dtOf(wt) - 3.5);

const v = (a: V3, dx = 0, dy = 0, dz = 0): V3 => [a[0] + dx, a[1] + dy, a[2] + dz];
/** a tracking take: keys every 3 frames from fn(f, u) (u = 0..1 over the shot), all linear */
const trk = (a: number, b: number, fn: (f: number, u: number) => { pos: V3; look: V3; fov: number; roll?: number }, ins = false): Key[] => {
  const out: Key[] = [];
  for (let f = a; ; f = Math.min(b, f + 3)) { out.push({ f, ...fn(f, (f - a) / (b - a)), e: "lin", ins }); if (f >= b) break; }
  return out;
};
const ROLL = (u: number, r0: number, r1: number) => lerp(r0, r1, smoother(u));

// world-frame offsets of the replayed moments
const WF1 = S12 - 40;                                   // the hook replays the chase
const WF2 = W("arranco") - W("una") - 8;               // the aerial: the wave crossing the street
const WF3 = 690;                                       // the splashed man: after the flood
type Raw = { start: number; place: Place; enter?: Enter; dir?: number; wf?: number; keys: Key[] | ((a: number, b: number) => Key[]) };
const RAW: Raw[] = [
  // 1 · En 1919: the hook. Running backwards ahead of a man fleeing down the street, the brown wave towering behind him
  { start: 0, place: "calle", wf: WF1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const X = runX(f + WF1);
    return { pos: [X + lerp(10.5, 9.0, u), lerp(2.2, 2.6, u), lerp(4.6, 4.2, u)], look: [X - 4, lerp(3.8, 4.3, u), -1.2], fov: lerp(60, 57, u), roll: ROLL(u, -5, 4) };
  }, true) },
  // 2 · …una ola gigante arrasó una ciudad: from high above, the wave rolls across the street and over the elevated
  { start: W("una"), place: "calle", enter: "whip", dir: 1, wf: WF2, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const an = lerp(-0.25, 0.2, smooth(u)), r = lerp(46, 40, u);
    return { pos: [52 + Math.sin(an) * r, lerp(32, 28, u), 4 + Math.cos(an) * r], look: [42, 0, -6], fov: lerp(46, 44, u), roll: ROLL(u, -4, 3) };
  }) },
  // 3 · …y no era de agua: a man in a bowler takes a brown splash in the face and blinks
  { start: W("y"), place: "calle", enter: "flash", wf: WF3, keys: [
    { f: W("y"), pos: v(SPLASH, 1.6, 1.35, 3.6), look: v(SPLASH, 0.1, 1.45), fov: 44, roll: -4 },
    { f: W("agua") + 4, pos: v(SPLASH, 0.9, 1.5, 2.7), look: v(SPLASH, 0.05, 1.55), fov: 42, roll: 3 },
    { f: W("era", 2) - 1, pos: v(SPLASH, 0.85, 1.51, 2.62), look: v(SPLASH, 0.05, 1.56), fov: 41, roll: 4, e: "lin" },
  ] },
  // 4 · Era de melaza: he licks his finger and beams; «¡MELAZA!» slams in
  { start: W("era", 2), place: "calle", enter: "whip", dir: -1, wf: WF3, keys: [
    { f: W("era", 2), pos: v(SPLASH, -1.0, 1.5, 2.9), look: v(SPLASH, 0, 1.6), fov: 43, roll: 4 },
    { f: W("melaza") + 4, pos: v(SPLASH, -0.55, 1.58, 2.35), look: v(SPLASH, 0, 1.65), fov: 41, roll: -3 },
    { f: W("en", 2) - 1, pos: v(SPLASH, -0.5, 1.59, 2.28), look: v(SPLASH, 0, 1.66), fov: 40, roll: -4, e: "lin" },
  ] },
  // 5 · En Boston había un tanque enorme: from the street, crane up the tank over the rooftops, people tiny at its foot
  { start: W("en", 2), place: "calle", enter: "flash", keys: [
    { f: W("en", 2), pos: [33, 1.4, 3.8], look: [26, 4, -14], fov: 54, roll: -3 },
    { f: W("enorme") + 4, pos: [32, 1.2, 4.5], look: [25.5, 9.5, -18], fov: 56, roll: 3 },
    { f: W("con") - 1, pos: [31.95, 1.2, 4.55], look: [25.5, 9.7, -18.1], fov: 56, roll: 4, e: "lin" },
  ] },
  // 6 · …con más de ocho millones de litros: the tanker at the pier pumps through the pipe, the tank fills; the counter
  { start: W("con"), place: "calle", enter: "whip", dir: 1, keys: [
    { f: W("con"), pos: [-10, 15, 40], look: [12, 4, 0], fov: 50, roll: 4 },
    { f: W("litros") + 4, pos: [-8, 19, 36], look: [16, 8, -12], fov: 50, roll: -3 },
    { f: W("goteaba") - 1, pos: [-7.95, 19.1, 35.9], look: [16.1, 8.1, -12.1], fov: 50, roll: -4, e: "lin" },
  ] },
  // 7 · Goteaba tanto que la empresa, en vez de arreglarlo: brown drips run down the seams, a kid fills a cup; the boss shrugs
  { start: W("goteaba"), place: "calle", enter: "flash", keys: [
    { f: W("goteaba"), pos: v(LEAK, -1.6, 2.2, 5.0), look: v(LEAK, 1.0, 2.0, 0.8), fov: 54, roll: -4 },
    { f: W("empresa") + 4, pos: v(LEAK, -1.0, 1.5, 4.7), look: v(LEAK, 1.3, 1.3, 1.0), fov: 54, roll: 3 },
    { f: W("lo") - 1, pos: v(LEAK, -0.97, 1.5, 4.68), look: v(LEAK, 1.32, 1.3, 1.0), fov: 53, roll: 4, e: "lin" },
  ] },
  // 8 · …lo pintó de marrón para que no se vieran las fugas: workers roll brown paint over the drips, the boss winks
  { start: W("lo"), place: "calle", enter: "whip", dir: -1, keys: [
    { f: W("lo"), pos: v(LEAK, 3.6, 1.8, 5.0), look: v(LEAK, -0.2, 2.2, 0.6), fov: 58, roll: 4 },
    { f: W("fugas") + 2, pos: v(LEAK, 3.0, 2.0, 4.7), look: v(LEAK, -0.3, 2.5, 0.7), fov: 56, roll: -3 },
    { f: W("el") - 1, pos: v(LEAK, 2.97, 2.01, 4.68), look: v(LEAK, -0.3, 2.52, 0.7), fov: 55, roll: -4, e: "lin" },
  ] },
  // 9 · El quince de enero, al mediodía: an ordinary street, people stroll, a cart, the train rattles past overhead
  { start: W("el"), place: "calle", enter: "flash", keys: [
    { f: W("el"), pos: [2, 1.6, 3.6], look: [16, 3.4, 3.0], fov: 52, roll: -3 },
    { f: W("mediodia") + 4, pos: [5, 1.8, 3.4], look: [19, 3.8, 1.5], fov: 52, roll: 3 },
    { f: W("el", 2) - 1, pos: [5.1, 1.81, 3.39], look: [19.1, 3.82, 1.45], fov: 52, roll: 4, e: "lin" },
  ] },
  // 10 · …el tanque reventó: the rivets pop, the steel walls peel open, the brown mass bursts out
  { start: W("el", 2), place: "calle", enter: "whip", dir: 1, keys: [
    { f: W("el", 2), pos: [33, 1.8, 4.2], look: [24, 8, -22], fov: 58, roll: 4 },
    { f: W("revento") + 6, pos: [34, 1.5, 4.6], look: [24, 6.5, -22], fov: 60, roll: -4 },
    { f: W("salio") - 1, pos: [34.05, 1.5, 4.62], look: [24, 6.45, -22], fov: 60, roll: -5, e: "lin" },
  ] },
  // 11 · Salió una ola dulce de casi ocho metros de alto: low on the street, the wave rears over a tiny man; the 8 m ruler
  { start: W("salio"), place: "calle", enter: "flash", keys: [
    { f: W("salio"), pos: [42, 1.0, 3.6], look: [30, 5.0, -8], fov: 58, roll: -4 },
    { f: W("metros") + 4, pos: [45, 0.9, 4.2], look: [32, 5.5, -6], fov: 60, roll: 3 },
    { f: S12 - 1, pos: [45.1, 0.9, 4.22], look: [32.1, 5.5, -6], fov: 60, roll: 4, e: "lin" },
  ] },
  // 12 · …a cincuenta y seis kilómetros por hora: alongside the runner, the wave right on his heels
  { start: S12, place: "calle", enter: "whip", dir: -1, keys: (a, b) => trk(a, b - 1, (f, u) => {
    const X = runX(f);
    return { pos: [X + lerp(4.0, 5.5, u), lerp(10.5, 9.5, u), lerp(4.6, 4.4, u)], look: [X - 5.5, 2.4, -2.5], fov: lerp(58, 56, u), roll: ROLL(u, 4, -4) };
  }, true) },
  // 13 · Arrancó casas, tumbó las vías del tren: the pier house lifts off, the elevated buckles and falls
  { start: W("arranco"), place: "calle", enter: "flash", keys: [
    { f: W("arranco"), pos: [45, 10, 35], look: [47, 2.5, 12], fov: 58, roll: -4 },
    { f: W("tumbo") + 2, pos: [50, 11, 35], look: [51.2, 3, 9], fov: 62, roll: 3 },
    { f: W("atrapo") - 4, pos: [50.2, 11.05, 35.1], look: [51.3, 3, 9], fov: 62, roll: 4, e: "lin" },
  ] },
  // 14 · …y atrapó a caballos y personas: a horse and people stuck chest-deep in the brown street
  { start: W("atrapo") - 3, place: "calle", enter: "whip", dir: 1, keys: [
    { f: W("atrapo") - 3, pos: v(TRAP, -0.8, 1.9, 4.6), look: v(TRAP, 0.4, 1.3), fov: 54, roll: 4 },
    { f: W("personas") + 4, pos: v(TRAP, 0.4, 1.8, 4.2), look: v(TRAP, 0.6, 1.3), fov: 52, roll: -3 },
    { f: W("lo", 2) - 3, pos: v(TRAP, 0.45, 1.8, 4.15), look: v(TRAP, 0.62, 1.3), fov: 51, roll: -4, e: "lin" },
  ] },
  // 15 · Y lo peor: hacía frío: blue cold, breath puffs, the thermometer drops, people shiver in the goo
  { start: W("lo", 2) - 2, place: "calle", enter: "flash", keys: [
    { f: W("lo", 2) - 2, pos: v(PULL, 1.6, 2.0, 5.6), look: v(PULL, 0.2, 1.3), fov: 48, roll: -4 },
    { f: W("frio") + 4, pos: v(PULL, 1.0, 1.9, 4.8), look: v(PULL, 0.2, 1.3), fov: 46, roll: 3 },
    { f: W("asi") - 1, pos: v(PULL, 0.98, 1.9, 4.75), look: v(PULL, 0.2, 1.3), fov: 45, roll: 4, e: "lin" },
  ] },
  // 16 · …así que la melaza se fue poniendo espesa como pegamento: a boot pulls up out of the goo on long stretching strands
  { start: W("asi"), place: "calle", enter: "whip", dir: -1, keys: [
    { f: W("asi"), pos: v(PULL, 0.4, 1.4, 2.4), look: v(PULL, -0.6, 1.0), fov: 44, roll: 4, ins: true },
    { f: W("pegamento") + 4, pos: v(PULL, 0.1, 1.3, 1.9), look: v(PULL, -0.6, 1.1), fov: 42, roll: -3, ins: true },
    { f: W("rescatistas") - 9, pos: v(PULL, 0.08, 1.3, 1.85), look: v(PULL, -0.6, 1.1), fov: 41, roll: -4, e: "lin", ins: true },
  ] },
  // 17 · …y los rescatistas se quedaban pegados intentando sacar a la gente: two sailors tug a man, all of them stuck
  { start: W("rescatistas") - 8, place: "calle", enter: "flash", keys: [
    { f: W("rescatistas") - 8, pos: v(PULL, 1.6, 1.9, 5.8), look: v(PULL, 0.15, 1.15), fov: 48, roll: -4 },
    { f: W("pegados") + 4, pos: v(PULL, 0.8, 1.8, 4.9), look: v(PULL, 0.15, 1.15), fov: 46, roll: 3 },
    { f: W("gente") + 2, pos: v(PULL, -0.4, 1.8, 4.8), look: v(PULL, 0.1, 1.15), fov: 46, roll: -3 },
    { f: W("murieron") - 1, pos: v(PULL, -0.45, 1.81, 4.79), look: v(PULL, 0.1, 1.15), fov: 46, roll: -4, e: "lin" },
  ] },
  // 18 · Murieron veintiuna personas: grey and still, the brown street from above, hats left on the surface
  { start: W("murieron"), place: "calle", enter: "whip", dir: 1, keys: [
    { f: W("murieron"), pos: [46, 26, 24], look: [26, 0, -8], fov: 52, roll: -3 },
    { f: W("y", 7) - 1, pos: [40, 23, 21], look: [25, 0, -8.4], fov: 51, roll: 2, e: "lin" },
  ] },
  // 19 · …y la bahía quedó marrón durante meses: the harbour water brown, boats stuck, gulls
  { start: W("y", 7), place: "calle", enter: "flash", keys: [
    { f: W("y", 7), pos: [-8, 4.2, 13.2], look: [8, 0.5, 38], fov: 52, roll: 4 },
    { f: W("meses") + 4, pos: [-5, 4.8, 13.4], look: [11, 0.3, 40], fov: 52, roll: -3 },
    { f: W("la", 5) - 1, pos: [-4.95, 4.82, 13.41], look: [11.05, 0.3, 40.1], fov: 52, roll: -4, e: "lin" },
  ] },
  // 20 · La empresa le echó la culpa a unos anarquistas: in court, the boss points at a poster of a cartoon anarchist
  { start: W("la", 5), place: "corte", enter: "whip", dir: -1, keys: [
    { f: W("la", 5), pos: [501.2, 1.5, 6.4], look: [500.4, 1.55, 0], fov: 46, roll: 4 },
    { f: W("anarquistas") + 4, pos: [501.6, 1.5, 5.2], look: [500.8, 1.6, 0], fov: 44, roll: -3 },
    { f: W("pero") - 1, pos: [501.62, 1.5, 5.15], look: [500.82, 1.6, 0], fov: 43, roll: -4, e: "lin" },
  ] },
  // 21 · …pero perdió el juicio: the judge brings the gavel down, «CULPABLE»; the boss sags
  { start: W("pero"), place: "corte", enter: "flash", keys: [
    { f: W("pero"), pos: [498.6, 1.7, 5.6], look: [499.5, 1.8, -1.0], fov: 46, roll: -4 },
    { f: W("juicio") + 4, pos: [499.0, 1.7, 4.6], look: [499.6, 1.8, -1.0], fov: 44, roll: 3 },
    { f: W("dicen") - 3, pos: [499.02, 1.7, 4.56], look: [499.6, 1.8, -1.0], fov: 43, roll: 4, e: "lin" },
  ] },
  // 22 · Y dicen que, durante décadas: decades on, the street rebuilt, calendar pages fly past
  { start: W("dicen") - 2, place: "calle", enter: "whip", dir: 1, keys: [
    { f: W("dicen") - 2, pos: [2.2, 1.9, 4.8], look: [-4, 1.4, 0.4], fov: 50, roll: 4 },
    { f: W("decadas") + 4, pos: [0.8, 1.7, 4.3], look: [-4, 1.4, 0.6], fov: 48, roll: -3 },
    { f: W("dias") - 9, pos: [0.75, 1.7, 4.28], look: [-4, 1.4, 0.6], fov: 47, roll: -4, e: "lin" },
  ] },
  // 23 · …en los días de calor: a blazing sun, a man fans himself with his newspaper
  { start: W("dias") - 8, place: "calle", enter: "flash", keys: [
    { f: W("dias") - 8, pos: v(SNIFF, 1.6, 1.0, 4.4), look: v(SNIFF, 0.2, 2.0), fov: 46, roll: -4 },
    { f: W("calor") + 2, pos: v(SNIFF, 1.0, 1.2, 3.6), look: v(SNIFF, 0.15, 1.8), fov: 44, roll: 3 },
    { f: W("barrio") - 5, pos: v(SNIFF, 0.95, 1.21, 3.55), look: v(SNIFF, 0.15, 1.8), fov: 43, roll: 4, e: "lin" },
  ] },
  // 24 · …el barrio todavía olía a caramelo: sweet wavy smell rises from the cobbles, he sniffs it in bliss
  { start: W("barrio") - 4, place: "calle", enter: "whip", dir: -1, keys: [
    { f: W("barrio") - 4, pos: v(SNIFF, -1.2, 1.4, 4.2), look: v(SNIFF, 0.1, 1.5), fov: 46, roll: 4 },
    { f: W("caramelo") + 6, pos: v(SNIFF, -0.6, 1.5, 3.2), look: v(SNIFF, 0.1, 1.6), fov: 44, roll: -3 },
    { t: 1, pos: v(SNIFF, -0.3, 1.6, 2.9), look: v(SNIFF, 0.1, 1.65), fov: 43, roll: -6, e: "lin" },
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

/** world time of the shot (the hook and the reveal replay the flood) */
export const worldF = (id: number, f: number) => f + SHOTS[id - 1].wf;

export const dofAt = (id: number, f: number): { cInf: number; focus?: V3 } => {
  switch (id) {
    case 2: case 5: case 6: case 10: case 13: case 18: case 19: return { cInf: 0.5 };
    case 1: return { cInf: 3, focus: [runX(f + WF1), 1.2, 0.4] };
    case 12: return { cInf: 3, focus: [runX(f), 1.2, 0.4] };
    case 3: case 4: return { cInf: 3, focus: v(SPLASH, 0, 1.6) };
    case 16: return { cInf: 3, focus: v(PULL, -0.6, 1.1) };
    default: return { cInf: 3 };
  }
};
export const gait = (t: number, hz: number) => Math.floor(((((t * hz) % 1) + 1) % 1) * 8) / 8;

export const MARKS = [
  { a: 4, b: W("una") - 3, label: "1919", sub: "Boston", col: "#ffffff" },
  { a: W("ocho") - 2, b: W("goteaba") - 3, label: "8.700.000 litros", sub: "de melaza", col: "#ffd23f" },
  { a: W("quince") - 1, b: W("el", 2) - 3, label: "15 de enero", sub: "12:40 del mediodía", col: "#ffffff" },
  { a: W("ocho", 2) - 2, b: S12 - 3, label: "8 metros", sub: "de alto", col: "#ffd23f" },
  { a: W("cincuenta") - 1, b: W("arranco") - 3, label: "56 km/h", sub: "", col: "#7dff9a" },
  { a: W("murieron") + 2, b: W("y", 7) - 3, label: "21 víctimas", sub: "y 150 heridos", col: "#ffffff" },
  { a: W("decadas") - 2, b: W("dias") - 10, label: "Décadas después", sub: "", col: "#ffffff" },
  { a: W("caramelo") - 2, b: TOTAL, label: "La gran inundación", sub: "de melaza · Boston 1919", col: "#ffd23f" },
];

// ---- impact shake ----
const HITS = [{ f: W("arraso") + 1, a: 8, n: 8 }, { f: W("agua") + 1, a: 4, n: 6 }, { f: W("melaza") + 1, a: 6, n: 7 }, { f: W("enorme") + 1, a: 5, n: 6 },
  { f: W("revento") + 1, a: 11, n: 10 }, { f: W("ola", 2) + 1, a: 6, n: 7 }, { f: W("metros") + 1, a: 5, n: 6 }, { f: W("hora") + 1, a: 5, n: 6 },
  { f: W("arranco") + 1, a: 7, n: 8 }, { f: W("tumbo") + 1, a: 8, n: 8 }, { f: W("atrapo") + 1, a: 4, n: 6 }, { f: W("frio") + 1, a: 4, n: 6 },
  { f: W("pegamento") + 1, a: 4, n: 6 }, { f: W("juicio") + 1, a: 9, n: 9 }, { f: W("caramelo") + 1, a: 5, n: 7 }];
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

// ---- light arc: a crisp winter day, the cold blue of the evening rescue, grey for the toll, gold for the summers after ----
export type Time = "morning" | "day" | "cold" | "grey" | "golden" | "indoor";
const TIMES: Time[] = ["day", "day", "day", "day", "day", "day", "day", "day", "morning", "day", "day", "day", "day", "day",
  "cold", "cold", "cold", "grey", "grey", "indoor", "indoor", "golden", "golden", "golden"];
export const timeOf = (id: number): Time => TIMES[id - 1];
/** decades later: the tank is gone, the street rebuilt */
export const later = (id: number) => id >= 22;
