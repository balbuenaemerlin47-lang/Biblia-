// Acting beats (same system as the David short): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  crouch: [
    [0, { expr: "smile_closed", headTilt: -4, look: -0.5, tilt: 2 }],
    [at("crouch"), { expr: "smile", headTilt: 5, look: 0.2, hop: 0.04 }],
    [at("jabon"), { expr: "whistle", headTilt: -5, look: -0.6 }],
    [at("cielo", 2), { expr: "smile_closed", headTilt: 6, look: 0 }],
    [at("nube"), { expr: "smile", headTilt: -4, look: 0.3 }],
    [at("plaf"), { expr: "shock", headTilt: -8, look: 0.8, hop: 0.12, tilt: -4 }],
    [at("cruda"), { expr: "dazed", headTilt: 6, look: 0.7, tilt: 0 }],
    [at("lado"), { expr: "nervous", headTilt: -5, look: 0.8 }],
    [at("otro"), { expr: "shock", headTilt: 7, look: -0.7, hop: 0.1 }],
    [at("otro", 2), { expr: "shock", headTilt: -8, look: 0.4, hop: 0.14, tilt: 4 }],
    [at("varios"), { expr: "pained", headTilt: 5, look: 0, tilt: 0 }],
    [at("llueve"), { expr: "shock", headTilt: -6, hop: 0.08 }],
    [at("mano"), { expr: "nervous", headTilt: 6, look: 0.5 }],
    [at("ella"), { expr: "dazed", headTilt: -7, look: -0.4, tilt: -3 }],
    [at("entiende"), { expr: "dazed", headTilt: 8, look: 0.4, tilt: 3 }],
    [at("nada"), { expr: "nervous", headTilt: -6, look: 0, tilt: 0, hop: 0.05 }],
  ],
  men: [ // the two neighbours who tasted it
    [0, { expr: "nervous", headTilt: 0, look: 0.5 }],
    [at("hacen"), { expr: "stern", headTilt: -5, look: 0.6 }],
    [at("haria"), { expr: "grin", headTilt: 5, look: -0.4 }],
    [at("cualquiera"), { expr: "grin", headTilt: -6, look: 0, hop: 0.05 }],
    [at("comen"), { expr: "lick", headTilt: 6, hop: 0.06 }],
    [at("dicen"), { expr: "smile_closed", headTilt: -5 }],
    [at("sabe"), { expr: "laugh", headTilt: 6, hop: 0.05 }],
    [at("venado"), { expr: "grin", headTilt: -6, look: 0.3 }],
    [at("dos", 2), { expr: "smile", headTilt: 4, look: 0 }],
    [at("comieron", 2), { expr: "grin", headTilt: -5 }],
    [at("vomito"), { expr: "shock", headTilt: 8, hop: 0.1 }],
    [at("zopilote"), { expr: "pained", headTilt: -7, tilt: 3 }],
    [at("dijeron"), { expr: "nervous", headTilt: 5, tilt: 0 }],
    [at("sabia"), { expr: "smile_closed", headTilt: -5, look: 0.3 }],
    [at("cordero", 2), { expr: "laugh", headTilt: 7, hop: 0.07 }],
  ],
  runners: [
    [0, { expr: "shock", headTilt: 0 }],
    [at("corriendo"), { expr: "shout", headTilt: -5, hop: 0.04 }],
  ],
  news: [ // the newsboy
    [0, { expr: "shout", headTilt: -6, look: 0 }],
    [at("periodicos"), { expr: "shout", headTilt: 6, hop: 0.07 }],
    [at("vuelven"), { expr: "laugh", headTilt: -6, hop: 0.06 }],
    [at("locos"), { expr: "shout", headTilt: 7, hop: 0.08 }],
  ],
  town: [
    [0, { expr: "neutral", headTilt: 0, look: 0.5 }],
    [at("locos"), { expr: "shock", headTilt: -5, hop: 0.05 }],
  ],
  doc: [ // the doctor
    [0, { expr: "stern", headTilt: -5, look: 0.6 }],
    [at("analiza"), { expr: "nervous", headTilt: 5, look: 0.8 }],
    [at("pedazos", 2), { expr: "stern", headTilt: -6, look: 0.4 }],
    [at("descubre"), { expr: "shock", headTilt: 7, look: 0, hop: 0.1 }],
    [at("pulmon"), { expr: "shock", headTilt: -7, hop: 0.06 }],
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
