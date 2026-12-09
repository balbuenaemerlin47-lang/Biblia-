// Acting beats (same system as the David short): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  gedeon: [
    [0, { expr: "shock", headTilt: -8, look: 0.2, tilt: 0 }],
    [at("general"), { expr: "relief_open", headTilt: 6, look: 0 }],
    [at("demasiados"), { expr: "shock", headTilt: -6, hop: 0.06 }],
    [at("soldados"), { expr: "nervous", headTilt: 5, look: -0.6 }],
    [at("ganar"), { expr: "dazed", headTilt: -5, look: 0, tilt: 3 }],
    [at("gedeón"), { expr: "stern", headTilt: 4, tilt: 0, look: 0.5 }],
    [at("junta"), { expr: "grin", headTilt: -4, wave: 1, hop: 0.06 }],
    [at("treinta", 2), { expr: "laugh", headTilt: 5 }],
    [at("dios", 2), { expr: "relief_open", headTilt: -7, look: 0.2, wave: undefined }],
    [at("dice"), { expr: "smile", headTilt: 6 }],
    [at("son"), { expr: "shock", headTilt: -5, hop: 0.07 }],
    [at("demasiados", 2), { expr: "dazed", headTilt: 7, tilt: -3 }],
    [at("manda"), { expr: "stern", headTilt: -3, tilt: 0, look: -0.7 }],
    [at("todavía"), { expr: "nervous", headTilt: -6, look: 0.3 }],
    [at("muchos"), { expr: "pained", headTilt: 7, tilt: 3, hop: 0.05 }],
    [at("lleva"), { expr: "stern", headTilt: 3, tilt: 0, look: 0.6 }],
    [at("arrodillan"), { expr: "nervous", headTilt: -4, look: 0.8 }],
    [at("con", 3), { expr: "smile_closed", headTilt: 5, look: 0 }],
    [at("trescientos", 2), { expr: "grin", headTilt: -5, hop: 0.05 }],
    [at("queda"), { expr: "stern", headTilt: 6 }],
    [at("cada"), { expr: "smile", headTilt: -4, look: 0.5 }],
    [at("trompeta"), { expr: "grin", headTilt: 5, hop: 0.05 }],
    [at("medianoche"), { expr: "stern", headTilt: -3, look: 0.3 }],
    [at("rompen"), { expr: "shout", headTilt: 4, hop: 0.06 }],
    [at("suenan"), { expr: "stern", headTilt: -5 }],
    [at("gritan"), { expr: "shout", headTilt: 6, hop: 0.05 }],
    [at("señor"), { expr: "shout", headTilt: -6, hop: 0.06 }],
    [at("gedeón", 2), { expr: "shout", headTilt: 7, hop: 0.07 }],
    [at("trescientos", 4), { expr: "smile_closed", headTilt: -4, look: 0 }],
    [at("contra"), { expr: "grin", headTilt: 5, hop: 0.05 }],
    [at("ganaron"), { expr: "laugh", headTilt: -6, hop: 0.07 }],
    [at("sacar"), { expr: "smile_closed", headTilt: 6, look: 0.3 }],
    [at("espada"), { expr: "laugh", headTilt: -7, hop: 0.08 }],
  ],
  rank: [ // Israel's front rank on the ridge
    [0, { expr: "neutral", headTilt: 0, look: 0.3 }],
    [at("junta"), { expr: "grin", headTilt: -4, hop: 0.05, raise: 1 }],
    [at("treinta", 2), { expr: "stern", headTilt: 4, raise: 0 }],
    [at("dios", 2), { expr: "shock", headTilt: -5, look: 0 }],
    [at("demasiados", 2), { expr: "nervous", headTilt: 5, look: -0.5 }],
    [at("miedo"), { expr: "shock", headTilt: -5, hop: 0.05 }],
    [at("van"), { expr: "nervous", headTilt: 6, look: 0.6 }],
  ],
  midian: [ // the Midianite front rank
    [0, { expr: "stern", headTilt: 0, look: 0.2 }],
    [at("invaden"), { expr: "shout", headTilt: -5, raise: 1, hop: 0.06 }],
    [at("ejército"), { expr: "laugh", headTilt: 5 }],
    [at("langostas"), { expr: "shout", headTilt: -4, raise: 1, hop: 0.05 }],
    [at("ciento"), { expr: "grin", headTilt: 5, raise: 0 }],
  ],
  drinkers: [
    [0, { expr: "smile_closed", headTilt: 8 }],
    [at("beben"), { expr: "lick", headTilt: 10 }],
  ],
  lapper: [
    [0, { expr: "stern", headTilt: 0, look: 0.7 }],
    [at("boca"), { expr: "stern", headTilt: -4, look: -0.8 }],
    [at("mano"), { expr: "stern", headTilt: 4, look: 0.8 }],
    [at("vigilar"), { expr: "stern", headTilt: -3, look: -0.9 }],
  ],
  band: [ // the 300 next to Gideon (spring, dusk, the ring)
    [0, { expr: "stern", headTilt: 0, look: 0.3 }],
    [at("queda"), { expr: "grin", headTilt: -4, hop: 0.05 }],
    [at("medianoche"), { expr: "nervous", headTilt: 3, look: 0.6 }],
    [at("rompen"), { expr: "shout", headTilt: -5, hop: 0.06 }],
    [at("luces"), { expr: "grin", headTilt: 5 }],
    [at("suenan"), { expr: "stern", headTilt: -4 }],
    [at("gritan"), { expr: "shout", headTilt: 6, hop: 0.05 }],
    [at("trescientos", 4), { expr: "laugh", headTilt: -5, hop: 0.06 }],
    [at("ganaron"), { expr: "shout", headTilt: 5, hop: 0.07 }],
    [at("espada"), { expr: "laugh", headTilt: -6, hop: 0.06 }],
  ],
  trumpeter: [
    [0, { expr: "stern", headTilt: 0, look: 0.2 }],
    [at("trompeta", 2), { expr: "stern", headTilt: -6, hop: 0.05 }],
    [at("tropa"), { expr: "stern", headTilt: 5 }],
  ],
  troop: [
    [0, { expr: "stern", headTilt: 0 }],
    [at("cientos"), { expr: "shout", headTilt: -4, raise: 1, hop: 0.05 }],
  ],
  man: [ // the man in pyjamas at his door
    [0, { expr: "dazed", headTilt: -4, look: 0.3 }],
    [at("oír"), { expr: "shock", headTilt: 6, hop: 0.07 }],
    [at("sirenas"), { expr: "nervous", headTilt: -5, look: 0.8 }],
    [at("policía"), { expr: "shock", headTilt: 5, look: -0.8, hop: 0.05 }],
    [at("no"), { expr: "nervous", headTilt: -6, look: 0.4 }],
    [at("piensas"), { expr: "pained", headTilt: 6, look: 0 }],
    [at("policías"), { expr: "shock", headTilt: -6, hop: 0.06 }],
    [at("ciudad"), { expr: "shock", headTilt: 7, hop: 0.07 }],
  ],
  chaos: [
    [0, { expr: "shock", headTilt: 0 }],
    [at("oscuras"), { expr: "nervous", headTilt: -6 }],
    [at("atacan"), { expr: "shout", headTilt: 6, hop: 0.06 }],
    [at("huyen"), { expr: "shock", headTilt: -6, hop: 0.07 }],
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
