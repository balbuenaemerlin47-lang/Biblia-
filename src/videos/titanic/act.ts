// Acting beats (same system as the David short): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  joughin: [
    [0, { expr: "dazed", headTilt: -4, look: 0.2, tilt: 0 }],
    [at("hombre"), { expr: "smile_closed", headTilt: 5, look: 0 }],
    [at("sobrevivió"), { expr: "grin", headTilt: -5, hop: 0.06 }],
    [at("gracias"), { expr: "smile", headTilt: 4, look: 0.4 }],
    [at("tragos"), { expr: "dazed", headTilt: -7, tilt: 3, hop: 0.05 }],
    [at("charles"), { expr: "smile_closed", headTilt: 4, look: 0, tilt: 0 }],
    [at("joughin"), { expr: "grin", headTilt: -4, hop: 0.06 }],
    [at("jefe"), { expr: "smile", headTilt: 5, look: 0.3 }],
    [at("no"), { expr: "neutral", headTilt: -3, look: -0.4 }],
    [at("pánico"), { expr: "smile_closed", headTilt: 6, look: 0, tilt: -2 }],
    [at("manda"), { expr: "stern", headTilt: -4, tilt: 0, look: 0.6 }],
    [at("ayuda"), { expr: "smile", headTilt: 4, look: -0.7 }],
    [at("mujeres"), { expr: "grin", headTilt: -5, look: -0.8, hop: 0.05 }],
    [at("niños"), { expr: "smile_closed", headTilt: 5, look: -0.7 }],
    [at("pero", 2), { expr: "neutral", headTilt: 0, look: 0 }],
    [at("no", 2), { expr: "smile_closed", headTilt: -7, look: 0.4 }],
    [at("sube"), { expr: "smile_closed", headTilt: 7, look: -0.4 }],
    [at("baja"), { expr: "whistle", headTilt: -3, look: 0.3 }],
    [at("cabina"), { expr: "smile", headTilt: 5, look: 0 }],
    [at("toma"), { expr: "neutral", headTilt: -6, tilt: -3 }],
    [at("licor"), { expr: "dazed", headTilt: 8, tilt: 3, hop: 0.06 }],
    [at("luego"), { expr: "grin", headTilt: -4, tilt: 0, look: 0 }],
    [at("tira"), { expr: "stern", headTilt: 4, look: -0.5 }],
    [at("decenas"), { expr: "grin", headTilt: -5, hop: 0.06 }],
    [at("sillas"), { expr: "stern", headTilt: 5 }],
    [at("gente"), { expr: "shout", headTilt: -4, look: -0.6 }],
    [at("joughin", 2), { expr: "nervous", headTilt: 5, look: 0.3 }],
    [at("popa"), { expr: "shock", headTilt: -4, look: 0 }],
    [at("agarrado"), { expr: "nervous", headTilt: 6, tilt: -3 }],
    [at("baja", 2), { expr: "dazed", headTilt: -5, tilt: 2 }],
    [at("ascensor"), { expr: "whistle", headTilt: 6, tilt: 0, look: -0.4 }],
    [at("según"), { expr: "smile_closed", headTilt: -4, look: 0 }],
    [at("mojó"), { expr: "grin", headTilt: 6, hop: 0.05 }],
    [at("nadó"), { expr: "smile", headTilt: -5, look: 0.3 }],
    [at("dos"), { expr: "whistle", headTilt: 5, look: -0.2 }],
    [at("hasta"), { expr: "relief_open", headTilt: -4, look: -0.7 }],
    [at("rescató"), { expr: "laugh", headTilt: 6, hop: 0.05 }],
    [at("nadie"), { expr: "dazed", headTilt: -6, look: 0.2, tilt: 2 }],
    [at("sabe"), { expr: "smile_closed", headTilt: 6, tilt: -2 }],
    [at("cómo", 2), { expr: "grin", headTilt: -5, look: 0 }],
    [at("sobrevivió", 2), { expr: "laugh", headTilt: 7, hop: 0.07 }],
  ],
  bakers: [
    [0, { expr: "neutral", headTilt: 0, look: 0.5 }],
    [at("manda"), { expr: "shock", headTilt: -4, hop: 0.05 }],
    [at("trece"), { expr: "stern", headTilt: 4, look: 0.8 }],
    [at("pan"), { expr: "grin", headTilt: -4, hop: 0.05 }],
    [at("salvavidas"), { expr: "stern", headTilt: 3, look: 0.9 }],
  ],
  deck: [ // the officer and the women and children in the lifeboat
    [0, { expr: "nervous", headTilt: 0, look: 0.4 }],
    [at("mujeres"), { expr: "shock", headTilt: -4, hop: 0.04 }],
    [at("niños"), { expr: "nervous", headTilt: 5, look: 0.7 }],
    [at("no", 2), { expr: "shock", headTilt: -5, look: 0.8 }],
    [at("sube"), { expr: "pained", headTilt: 5 }],
  ],
  swimmers: [
    [0, { expr: "pained", headTilt: 0 }],
    [at("cero"), { expr: "shock", headTilt: -5, hop: 0.04 }],
    [at("mayoría"), { expr: "pained", headTilt: 6, tilt: 3 }],
    [at("media"), { expr: "dazed", headTilt: -6, tilt: -2 }],
  ],
  rowers: [
    [0, { expr: "stern", headTilt: 0, look: 0.6 }],
    [at("rescató"), { expr: "shout", headTilt: -4, look: 0.8, hop: 0.04 }],
    [at("bote"), { expr: "relief_open", headTilt: 4 }],
    [at("nadie"), { expr: "smile", headTilt: -3, look: -0.4 }],
    [at("sobrevivió", 2), { expr: "shock", headTilt: 5, hop: 0.05 }],
  ],
  doctor: [
    [0, { expr: "neutral", headTilt: 0, look: 0.4 }],
    [at("licor", 2), { expr: "stern", headTilt: -4, look: 0.6 }],
    [at("médicos"), { expr: "smile", headTilt: 5, look: 0 }],
    [at("dicen"), { expr: "stern", headTilt: -5, look: 0.7 }],
    [at("rápido"), { expr: "shock", headTilt: 5, hop: 0.05 }],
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
