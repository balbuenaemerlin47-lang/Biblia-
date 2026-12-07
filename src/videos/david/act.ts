// Acting beats: every character changes pose/expression on words (0-3 frames before the word, instant 1-frame swaps,
// as measured on the reference), with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W, EV } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  goliat: [
    [0, { expr: "stern", headTilt: 0, look: 0 }],
    [at("temido"), { expr: "grin", headTilt: -5 }],
    [at("perdió"), { expr: "nervous", headTilt: 6, look: -0.6 }],
    [at("muchacho"), { expr: "stern", headTilt: 0, look: -0.7 }],
    [at("quesos"), { expr: "shock", headTilt: 4, look: -0.8 }],
    [at("Valle"), { expr: "stern", headTilt: 0, look: 0 }],
    [at("Goliat"), { expr: "grin", headTilt: -4, raise: 0.7 }],
    [at("gigante"), { expr: "stern", headTilt: 3, raise: 0.3 }],
    [at("armadura"), { expr: "grin", headTilt: -3, raise: 0 }],
    [at("kilos"), { expr: "stern", headTilt: 2, tilt: 3 }],
    [at("Durante"), { expr: "neutral", headTilt: 0, tilt: 0 }],
    [at("grita"), { expr: "stern", raise: 1, headTilt: -4 }],
    [at("uno"), { headTilt: 5 }],
    [at("gana"), { expr: "grin", headTilt: -3 }],
    [at("esclavos"), { expr: "laugh", headTilt: -7, tilt: -3 }],
    [at("Nadie"), { expr: "stern", headTilt: 0, tilt: 0, raise: 0 }],
    [at("Goliat", 2), { expr: "stern", headTilt: 2 }],
    [at("burla"), { expr: "grin", headTilt: -5 }],
    [at("perro"), { headTilt: 7, tilt: 2 }],
    [at("vienes"), { headTilt: -3, tilt: -2, look: -0.5 }],
    [at("palos"), { expr: "laugh", headTilt: -8, raise: 1, tilt: 0 }],
    [at("David", 3), { expr: "grin", headTilt: 0, raise: 0, look: -0.5 }],
    [at("piedra", 2), { expr: "shock", headTilt: 3 }],
    [at("Goliat", 4), { expr: "stern", headTilt: 0, look: 0, raise: 0.4 }],
    [at("cerca"), { expr: "grin", headTilt: -4, raise: 1 }],
    [at("David", 4), { expr: "stern", headTilt: 3, look: -0.7 }],
  ],
  david: [
    [0, { expr: "neutral", look: 0.6, headTilt: -4 }],
    [at("muchacho"), { expr: "neutral", look: -0.3, headTilt: 0 }],
    [at("quesos"), { expr: "smile", look: 0, headTilt: 5, hop: 0.08 }],
    [at("Entonces"), { expr: "smile", look: 0, headTilt: 0 }],
    [at("menor"), { expr: "smile_closed", headTilt: 4 }],
    [at("quesos", 2), { expr: "smile", headTilt: -3 }],
    [at("Oye"), { expr: "neutral", look: -0.7, headTilt: 3 }],
    [at("reto"), { expr: "stern", look: 0, headTilt: 0 }],
    [at("Yo"), { wave: 0.6, hop: 0.12, headTilt: -4 }],
    [at("voy", 1, 8), { wave: undefined, headTilt: 0, expr: "smile" }],
    [at("Saúl", 2), { expr: "nervous", headTilt: 4 }],
    [at("pasos"), { expr: "pained", headTilt: -6 }],
    [at("quita"), { expr: "relief", headTilt: 3, hop: 0.1 }],
    [at("Baja"), { expr: "neutral", look: -0.6, headTilt: 0 }],
    [at("piedras"), { expr: "smile", look: -0.7, headTilt: 5 }],
    [at("lisas"), { expr: "smile_closed", headTilt: -3 }],
    [at("saca"), { expr: "stern", look: 0, headTilt: 0 }],
    [at("Goliat", 4), { expr: "stern", look: 0.3, headTilt: 0 }],
    [at("nunca"), { expr: "smile", headTilt: -5, look: 0 }],
    [at("acercarse"), { expr: "stern", headTilt: 2 }],
    [at("muchacho", 2), { expr: "smile", look: 0, headTilt: -3 }],
    [at("termina"), { expr: "smile", headTilt: 3 }],
    [EV.crown, { expr: "smile_closed", headTilt: -4, hop: 0.14, wave: 0.8 }],
    [at("rey"), { headTilt: 5 }],
  ],
  saul: [
    [0, { expr: "nervous", headTilt: 0, look: 0 }],
    [at("Ni"), { expr: "nervous", headTilt: 5, look: 0.7 }],
    [at("rey"), { expr: "shock", headTilt: -3, look: 0 }],
    [at("hombre"), { expr: "nervous", headTilt: 6, look: -0.6, tilt: -3 }],
    [at("alto"), { headTilt: -4, look: 0.6, tilt: 2 }],
    [at("Entonces"), { expr: "nervous", headTilt: 0, tilt: 0, look: 0.8 }],
    [at("Yo", 1, 2), { expr: "shock", headTilt: -5, look: 0.8 }],
    [at("Saúl", 2), { expr: "grin", headTilt: 4, look: 0.8 }],
    [at("pasos"), { expr: "nervous", headTilt: -3 }],
    [at("quita"), { expr: "shock", headTilt: 5 }],
  ],
  rank: [ // Israel's front rank (shots 2, 5-7): flinch together on beats
    [0, { headTilt: 0, tilt: 0 }],
    [at("Goliat"), { headTilt: -4 }],
    [at("Nadie"), { headTilt: 0 }],
    [at("mueve"), { headTilt: 5, tilt: -2 }],
    [at("rey"), { headTilt: -3, tilt: 0, look: 0.5 }],
    [at("Yo", 1, 2), { headTilt: 6, look: 0.8, hop: 0.05 }],
    [at("Saúl", 2), { headTilt: -2, look: 0.6 }],
  ],
  phil: [
    [0, { expr: "grin", raise: 1, headTilt: 0 }],
    [at("filisteos"), { expr: "laugh", raise: 1, headTilt: -5, hop: 0.06 }],
    [at("otra"), { expr: "grin", raise: 0.4, headTilt: 3 }],
    [at("Goliat"), { expr: "laugh", raise: 1, headTilt: -4, hop: 0.06 }],
  ],
  foot: [
    [0, { expr: "stern", headTilt: 0 }],
    [at("ciento"), { expr: "grin", headTilt: -4 }],
    [at("futbolista"), { expr: "stern", headTilt: 3 }],
    [EV.kick + 2, { expr: "grin", headTilt: -3, wave: 0.5 }],
    [at("imagina"), { expr: "shock", headTilt: 5, wave: undefined }],
    [EV.toStone, { expr: "shock", headTilt: -5, hop: 0.1 }],
  ],
};

/** the beat in force at frame f (merged), and the hop height */
export const act = (who: string, f: number, phase = 0): Beat & { dy: number } => {
  const out: Beat = {}; let dy = 0;
  for (const [bf, b] of ACT[who]) {
    if (bf > f) break;
    Object.assign(out, b);
    if (b.hop) { const u = (f - bf) / 10; dy = u < 1 ? b.hop * Math.sin(Math.PI * u) : 0; }
  }
  // a member of a group answers the beat with its own lean, so the rank doesn't move as one card
  if (phase && out.headTilt !== undefined) out.headTilt *= phase;
  delete out.hop;
  return { ...out, dy };
};
