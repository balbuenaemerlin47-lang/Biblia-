// Acting beats (same system as the approved shorts): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  lloyd: [ // the farm
    [0, { expr: "shock", headTilt: -6, look: 0.6 }],             // the hook: frozen behind the walking chicken
    [at("el") - 6, { expr: "whistle", headTilt: -4, look: 0.5 }],
    [at("lloyd"), { expr: "smile_closed", headTilt: 5, look: 0.7 }],
    [at("matar"), { expr: "grin", headTilt: -5, look: 0.8 }],
    [at("cena"), { expr: "lick", headTilt: 6, look: 0.8, hop: 0.04 }],
    [at("le"), { expr: "stern", headTilt: -5, look: 0.9 }],
    [at("hachazo") + 3, { expr: "grin", headTilt: 4, look: 0.7 }],
    [at("pero"), { expr: "smile", headTilt: -3, look: 0.6 }],
    [at("levanta"), { expr: "shock", headTilt: 8, look: 0.7, hop: 0.16 }],
    [at("caminando"), { expr: "shock", headTilt: -7, look: 0.9 }],
    [at("al", 2), { expr: "whistle", headTilt: -4, look: 0.3 }],
    [at("encuentra"), { expr: "shock", headTilt: 6, look: 0.6, hop: 0.06 }],
    [at("dormido"), { expr: "smile", headTilt: -6, look: 0.7 }],
    [at("lo", 3), { expr: "nervous", headTilt: 5, look: 0.9 }],
    [at("gotero"), { expr: "stern", headTilt: -4, look: 0.9 }],
    [at("cuello", 2), { expr: "smile_closed", headTilt: 6, look: 0.8 }],
    [at("le", 3), { expr: "grin", headTilt: -6, look: 0.8 }],
    [at("mike"), { expr: "laugh", headTilt: 7, look: 0.6, hop: 0.1 }],
  ],
  show: [ // the sideshow: Lloyd behind the table
    [0, { expr: "grin", headTilt: -5, look: -0.6 }],
    [at("famoso"), { expr: "laugh", headTilt: 6, look: -0.5, hop: 0.06 }],
    [at("gente"), { expr: "smile", headTilt: -5, look: 0.6 }],
    [at("paga"), { expr: "grin", headTilt: 6, look: 0.7, hop: 0.04 }],
    [at("llega"), { expr: "smile_closed", headTilt: -6, look: 0 }],
    [at("ganar"), { expr: "laugh", headTilt: 7, look: 0, hop: 0.12 }],
    [at("miles"), { expr: "laugh", headTilt: -7, look: 0, hop: 0.1 }],
    [at("dolares"), { expr: "grin", headTilt: 8, look: 0, hop: 0.08 }],
  ],
  room: [ // the motel room
    [0, { expr: "nervous", headTilt: -5, look: 0.8 }],
    [at("empieza"), { expr: "shock", headTilt: 7, look: 0.9, hop: 0.12 }],
    [at("ahogar"), { expr: "shout", headTilt: -7, look: 0.9, hop: 0.06 }],
    [at("la", 5), { expr: "nervous", headTilt: 6, look: -0.6 }],
    [at("limpiaban"), { expr: "pained", headTilt: -7, look: -0.5, hop: 0.04 }],
    [at("garganta"), { expr: "shout", headTilt: 7, look: -0.4 }],
  ],
  fans: [ // the queue, the photographers
    [0, { expr: "shock", headTilt: -6, wave: 1 }],
    [at("famoso"), { expr: "laugh", headTilt: 7, hop: 0.12 }],
    [at("gente"), { expr: "grin", headTilt: -5 }],
    [at("verlo"), { expr: "shock", headTilt: 7, hop: 0.08 }],
  ],
  fest: [ // the festival crowd
    [0, { expr: "laugh", headTilt: -6, wave: 1 }],
    [at("festival"), { expr: "shout", headTilt: 7, wave: 1, hop: 0.18 }],
    [at("ano"), { expr: "laugh", headTilt: -6, hop: 0.12 }],
    [at("honor"), { expr: "smile", headTilt: 5 }],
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
