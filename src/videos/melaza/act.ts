// Acting beats (same system as the approved shorts): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  man: [ // the splashed man (3-4) and the sniffer decades later (22-24)
    [0, { expr: "neutral", headTilt: -4, look: 0.3 }],
    [at("no"), { expr: "shock", headTilt: 8, look: 0.2, hop: 0.08 }],
    [at("agua"), { expr: "dazed", headTilt: -7, look: 0.4 }],
    [at("era", 2), { expr: "lick", headTilt: 6, look: 0.3 }],
    [at("melaza"), { expr: "laugh", headTilt: -6, look: 0.2, hop: 0.14 }],
    [at("dicen"), { expr: "smile_closed", headTilt: 5, look: 0.4 }],
    [at("calor"), { expr: "pained", headTilt: -7, look: 0.3, hop: 0.04 }],
    [at("barrio"), { expr: "relief", headTilt: 6, look: 0.2 }],
    [at("olia"), { expr: "relief_open", headTilt: -8, look: 0.1, hop: 0.06 }],
    [at("caramelo"), { expr: "laugh", headTilt: 8, look: 0.2, hop: 0.12 }],
  ],
  boss: [ // the molasses company man: shrugs at the leaks, winks at the paint, blames, loses
    [0, { expr: "smile_closed", headTilt: -5, look: -0.4 }],
    [at("empresa"), { expr: "grin", headTilt: 6, look: -0.3, hop: 0.05 }],
    [at("arreglarlo"), { expr: "smile", headTilt: -8, look: -0.5 }],
    [at("pinto"), { expr: "grin", headTilt: 7, look: -0.2, hop: 0.06 }],
    [at("fugas"), { expr: "smile_closed", headTilt: -6, look: -0.4 }],
    [at("la", 5), { expr: "stern", headTilt: 5, look: -0.6 }],
    [at("culpa"), { expr: "shout", headTilt: -7, look: -0.8, hop: 0.08 }],
    [at("anarquistas"), { expr: "grin", headTilt: 7, look: -0.7 }],
    [at("pero"), { expr: "nervous", headTilt: -6, look: 0.4 }],
    [at("perdio"), { expr: "shock", headTilt: 8, look: 0.5, hop: 0.12 }],
    [at("juicio"), { expr: "pained", headTilt: -9, look: 0.3 }],
  ],
  folk: [ // street people: strolling, the wave, stuck, cold
    [0, { expr: "smile", headTilt: -5 }],
    [at("revento"), { expr: "shock", headTilt: 7, hop: 0.1 }],
    [at("salio"), { expr: "shout", headTilt: -7, wave: 1 }],
    [at("atrapo"), { expr: "pained", headTilt: 7, wave: 1 }],
    [at("personas"), { expr: "shout", headTilt: -6, wave: 1, hop: 0.04 }],
    [at("frio"), { expr: "nervous", headTilt: 6 }],
    [at("murieron"), { expr: "pained", headTilt: -5 }],
    [at("dicen"), { expr: "smile", headTilt: 5 }],
  ],
  rescue: [ // the sailors
    [0, { expr: "stern", headTilt: -4 }],
    [at("rescatistas"), { expr: "shout", headTilt: 7, hop: 0.04 }],
    [at("quedaban"), { expr: "pained", headTilt: -8 }],
    [at("pegados"), { expr: "shock", headTilt: 8, hop: 0.05 }],
    [at("intentando"), { expr: "shout", headTilt: -7 }],
    [at("gente"), { expr: "pained", headTilt: 6 }],
  ],
  judge: [
    [0, { expr: "stern", headTilt: -3 }],
    [at("anarquistas"), { expr: "dazed", headTilt: 6 }],
    [at("perdio"), { expr: "shout", headTilt: -6, hop: 0.05 }],
    [at("juicio"), { expr: "stern", headTilt: 5 }],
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
