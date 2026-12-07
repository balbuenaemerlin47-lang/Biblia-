// Acting beats (same system as the David short): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  lustig: [
    [0, { expr: "grin", headTilt: -4, look: 0.2, tilt: 0 }],
    [at("vendió"), { expr: "smile_closed", headTilt: 5, hop: 0.06 }],
    [at("Torre"), { expr: "grin", headTilt: -3 }],
    [at("comprador"), { expr: "smile", headTilt: 4, look: 0.5 }],
    [at("nunca"), { expr: "smile_closed", headTilt: -6, look: 0, tilt: -2 }],
    [at("París"), { expr: "neutral", headTilt: 4, look: -0.3, tilt: 0 }],
    [at("lee"), { expr: "neutral", headTilt: 6, look: -0.2 }],
    [at("oxidada"), { expr: "shock", headTilt: -3, look: 0 }],
    [at("mantenerla"), { expr: "stern", headTilt: 4, look: 0.5 }],
    [at("fortuna"), { expr: "grin", headTilt: -6, look: 0, hop: 0.08 }],
    [at("Imprime"), { expr: "stern", headTilt: 6, look: -0.4 }],
    [at("falsos"), { expr: "grin", headTilt: -4 }],
    [at("gobierno"), { expr: "stern", headTilt: 5 }],
    [at("pasar"), { expr: "smile_closed", headTilt: -5, look: 0, tilt: 2 }],
    [at("funcionario"), { expr: "stern", headTilt: 2, tilt: 0 }],
    [at("cita"), { expr: "grin", headTilt: -4, hop: 0.06 }],
    [at("hotel"), { expr: "neutral", headTilt: 0, look: -0.6 }],
    [at("cuenta"), { expr: "whistle", headTilt: 6, tilt: -4, look: -0.8 }],
    [at("secreto"), { expr: "grin", headTilt: -3, look: -0.8 }],
    [at("desmontar"), { expr: "stern", headTilt: 4, tilt: 0 }],
    [at("chatarra"), { expr: "smile", headTilt: -4 }],
    [at("nota"), { expr: "neutral", headTilt: 0, look: -0.6 }],
    [at("nervioso"), { expr: "nervous", headTilt: 5, look: 0.4 }],
    [at("confiesa"), { expr: "nervous", headTilt: -4, tilt: -5, look: -0.8 }],
    [at("poco"), { expr: "pained", headTilt: 6, tilt: -3 }],
    [at("pide"), { expr: "smile", headTilt: -3, look: -0.8, tilt: -6 }],
    [at("soborno"), { expr: "grin", headTilt: 5, hop: 0.05 }],
    [at("relaja"), { expr: "smile", headTilt: 0, tilt: 0 }],
    [at("Paga"), { expr: "grin", headTilt: -4, look: -0.7 }],
    [at("torre", 4), { expr: "laugh", headTilt: 6, hop: 0.1 }],
    [at("huye"), { expr: "laugh", headTilt: -5, look: 0.3 }],
    [at("Viena"), { expr: "grin", headTilt: 4 }],
    [at("maleta"), { expr: "smile_closed", headTilt: -6, look: -0.7 }],
    [at("dinero"), { expr: "laugh", headTilt: 5, hop: 0.06 }],
    [at("volvió"), { expr: "grin", headTilt: -4, look: 0.3 }],
    [at("venderla"), { expr: "smile_closed", headTilt: 6 }],
    [at("otra"), { expr: "grin", headTilt: -5, hop: 0.08 }],
    [at("denunció", 2), { expr: "shock", headTilt: 4 }],
    [at("escapó"), { expr: "shock", headTilt: -6, look: 0.6 }],
    [at("estafó"), { expr: "grin", headTilt: 4, look: -0.6 }],
    [at("Capone"), { expr: "smile", headTilt: -4 }],
    [at("Cuando"), { expr: "neutral", headTilt: 4, look: 0.3, tilt: 0 }],
    [at("prisión"), { expr: "pained", headTilt: -3 }],
    [at("escribieron"), { expr: "neutral", headTilt: 0 }],
    [at("vendedor"), { expr: "smile_closed", headTilt: 6 }],
  ],
  poisson: [
    [0, { expr: "neutral", headTilt: 0, look: 0.6 }],
    [at("secreto"), { expr: "neutral", headTilt: 5, look: 0.8 }],
    [at("desmontar"), { expr: "shock", headTilt: -4, hop: 0.06 }],
    [at("chatarra"), { expr: "grin", headTilt: 4 }],
    [at("André"), { expr: "grin", headTilt: -4, look: 0.5 }],
    [at("quiere"), { expr: "relief_open", headTilt: 5, hop: 0.07 }],
    [at("costa"), { expr: "laugh", headTilt: -6, hop: 0.08 }],
    [at("Pero"), { expr: "stern", headTilt: 0, look: 0.8 }],
    [at("raro"), { expr: "stern", headTilt: 7, look: 0.9, tilt: 3 }],
    [at("Entonces"), { expr: "stern", headTilt: 3, tilt: 0 }],
    [at("confiesa"), { expr: "neutral", headTilt: 5, look: 0.9 }],
    [at("soborno"), { expr: "shock", headTilt: -4, hop: 0.05 }],
    [at("relaja"), { expr: "relief", headTilt: 6, tilt: -2 }],
    [at("si"), { expr: "neutral", headTilt: -6, look: 0.3, tilt: 0 }],
    [at("tiene"), { expr: "smile", headTilt: 4 }],
    [at("verdad"), { expr: "grin", headTilt: -5, hop: 0.08 }],
    [at("Paga"), { expr: "smile", headTilt: 3, look: 0.8 }],
    [at("torre", 4), { expr: "grin", headTilt: -4 }],
    [at("Lo", 2), { expr: "neutral", headTilt: 0, look: 0.5 }],
    [at("nunca", 2), { expr: "nervous", headTilt: 5, look: 0.6 }],
    [at("policía"), { expr: "pained", headTilt: -6, look: -0.5 }],
    [at("vergüenza"), { expr: "pained", headTilt: 9, tilt: 4, look: -0.8 }],
  ],
  dealers: [
    [0, { expr: "neutral", headTilt: 0, look: 0.6 }],
    [at("cuenta"), { headTilt: 5, look: 0.9, tilt: 3 }],
    [at("desmontar"), { expr: "shock", headTilt: -5, hop: 0.07, tilt: 0 }],
    [at("vender"), { expr: "grin", headTilt: 4 }],
    [at("chatarra"), { expr: "laugh", headTilt: -4, hop: 0.05 }],
    [at("Uno"), { expr: "neutral", headTilt: 0, look: 0.7 }],
  ],
  cop: [
    [0, { expr: "stern", headTilt: 0, look: 0 }],
    [at("Poisson", 3), { expr: "stern", headTilt: 4, look: -0.5 }],
    [at("comprador", 2), { expr: "stern", headTilt: -3, look: -0.7 }],
    [at("denunció", 2, 4), { expr: "whistle", headTilt: 5, look: -0.6, hop: 0.05 }],
  ],
  buyer: [
    [0, { expr: "shout", headTilt: -4, look: 0.6 }],
    [at("sí", 2), { expr: "shout", headTilt: 5, hop: 0.06 }],
    [at("escapó"), { expr: "shock", headTilt: -5, look: -0.6 }],
  ],
  capone: [
    [0, { expr: "stern", headTilt: 0, look: 0.5 }],
    [at("estafó"), { expr: "stern", headTilt: 5, look: 0.7 }],
    [at("Al"), { expr: "grin", headTilt: -4, look: 0.3 }],
    [at("Capone", 1, 4), { expr: "laugh", headTilt: 5, hop: 0.05 }],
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
