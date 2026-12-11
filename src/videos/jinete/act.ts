// Acting beats (same system as the approved shorts): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  frank: [ // in the stable and on the scale
    [0, { expr: "whistle", headTilt: -4, look: 0.3 }],
    [at("no"), { expr: "smile_closed", headTilt: 5, look: 0.5 }],
    [at("cuidaba"), { expr: "smile", headTilt: -5, look: 0.8, tilt: 0 }],
    [at("caballos") - 4, { expr: "smile_closed", headTilt: 6, look: 0.9 }],
    [at("pero"), { expr: "neutral", headTilt: -3, look: -0.7 }],
    [at("tarde"), { expr: "nervous", headTilt: 5, look: -0.8 }],
    [at("dieron"), { expr: "shock", headTilt: -6, look: -0.6, hop: 0.06 }],
    [at("oportunidad") + 4, { expr: "laugh", headTilt: 7, look: 0, hop: 0.22 }],
    [at("para"), { expr: "nervous", headTilt: -4, look: 0.4 }],
    [at("peso"), { expr: "stern", headTilt: 5, look: 0.8, hop: 0.05 }],
    [at("dias"), { expr: "pained", headTilt: -6, look: 0.6 }],
    [at("sin"), { expr: "dazed", headTilt: 7, look: 0, tilt: 3 }],
    [at("comer"), { expr: "pained", headTilt: -7, tilt: -3, hop: 0.04 }],
  ],
  owner: [
    [0, { expr: "smile", headTilt: -4, look: 0.6 }],
    [at("tarde"), { expr: "grin", headTilt: 6, look: 0.8 }],
    [at("oportunidad"), { expr: "laugh", headTilt: -6, look: 0.8, hop: 0.05 }],
  ],
  run: [ // the owner and the stewards at the horse
    [0, { expr: "laugh", headTilt: -5, look: 0.6 }],
    [at("felicitarlo"), { expr: "grin", headTilt: 6, look: 0.8, hop: 0.05 }],
    [at("lo"), { expr: "smile", headTilt: -4, look: 0.9 }],
    [at("tocan"), { expr: "smile_closed", headTilt: 5, look: 0.9 }],
    [at("y", 3) + 4, { expr: "nervous", headTilt: -6, look: 0.6 }],
    [at("cae"), { expr: "shock", headTilt: 8, look: 0.3, hop: 0.1 }],
    [at("estaba"), { expr: "shock", headTilt: -7, look: 0.2 }],
    [at("muerto"), { expr: "pained", headTilt: 6, look: 0.1, hop: 0.05 }],
  ],
  crowd: [ // the front rows at the finish
    [0, { expr: "shout", headTilt: -6, wave: 1 }],
    [at("gano", 2), { expr: "laugh", headTilt: 7, wave: 1, hop: 0.2 }],
    [at("gano", 2) + 9, { expr: "shout", headTilt: -6, hop: 0.16 }],
  ],
  bettors: [
    [0, { expr: "grin", headTilt: -5, look: -0.5 }],
    [at("nadie"), { expr: "laugh", headTilt: 7, look: -0.4, hop: 0.06 }],
    [at("apostaba"), { expr: "laugh", headTilt: -6, hop: 0.05 }],
  ],
  driver: [
    [0, { expr: "whistle", headTilt: -4 }],
    [at("apague") + 2, { expr: "shock", headTilt: 6, hop: 0.02 }],
    [at("motor"), { expr: "nervous", headTilt: -5 }],
  ],
};

export const act = (who: string, f: number, phase = 0): Beat & { dy: number } => {
  const out: Beat = {}; let dy = 0;
  for (const [bf, b] of ACT[who]) {
    if (bf > f) break;
    Object.assign(out, b);
    if (b.hop) { const u = (f - bf) / 10; dy = u < 1 ? b.hop * Math.sin(Math.PI * u) : 0; }
  }
  if (phase && out.headTilt !== undefined) out.headTilt *= phase;
  delete out.hop;
  return { ...out, dy };
};
