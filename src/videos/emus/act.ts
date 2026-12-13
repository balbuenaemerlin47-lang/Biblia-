// Acting beats (same system as the approved shorts): every character changes pose/expression 0-3 frames before a word,
// with small hops. A beat holds until the next one; `hop` is a one-off jump (metres).
import { W } from "./story";
import { Expr, FrontOpts } from "./toon";

type Beat = Partial<Pick<FrontOpts, "headTilt" | "tilt" | "look" | "wave" | "raise">> & { expr?: Expr; hop?: number };
type Track = [number, Beat][];
const at = (word: string, n = 1, d = -2) => W(word, n) + d;

export const ACT: Record<string, Track> = {
  major: [ // the major: the order, the arrival, the retreat, the interview, the map, the end
    [0, { expr: "stern", headTilt: -5, look: 0.3 }],
    [at("australia"), { expr: "shout", headTilt: 6, look: 0.2, hop: 0.06 }],
    [at("declaro"), { expr: "stern", headTilt: -6, look: 0.4 }],
    [at("guerra"), { expr: "shout", headTilt: 8, look: 0.2, hop: 0.12 }],
    [at("el", 2), { expr: "stern", headTilt: -5, look: 0.5 }],
    [at("mayor"), { expr: "grin", headTilt: 7, look: 0.3, hop: 0.18 }],
    [at("dos", 2), { expr: "smile_closed", headTilt: -5, look: 0.6 }],
    [at("ametralladoras"), { expr: "grin", headTilt: 6, look: 0.5, hop: 0.06 }],
    [at("una", 2), { expr: "dazed", headTilt: -9, look: -0.3 }],
    [at("retiro"), { expr: "pained", headTilt: 8, look: -0.4 }],
    [at("volvieron"), { expr: "shout", headTilt: -6, look: 0.6, hop: 0.12 }],
    [at("el", 5), { expr: "stern", headTilt: 5, look: -0.6 }],
    [at("dijo"), { expr: "smile", headTilt: -6, look: -0.5 }],
    [at("tuviera"), { expr: "grin", headTilt: 7, look: -0.4, hop: 0.05 }],
    [at("podria"), { expr: "grin", headTilt: -6, look: 0.7 }],
    [at("cualquier"), { expr: "laugh", headTilt: 7, look: 0.6, hop: 0.08 }],
    [at("mundo"), { expr: "shout", headTilt: -7, look: 0.5, hop: 0.1 }],
    [at("y", 10), { expr: "dazed", headTilt: 9, look: 0.4 }],
    [at("ganaron"), { expr: "pained", headTilt: -8, look: 0.5, hop: 0.05 }],
  ],
  troops: [ // the soldiers
    [0, { expr: "stern", headTilt: -4 }],
    [at("guerra"), { expr: "shout", headTilt: 6, hop: 0.08 }],
    [at("y", 2), { expr: "pained", headTilt: -8 }],
    [at("despues"), { expr: "smile", headTilt: 5 }],
    [at("mundial"), { expr: "laugh", headTilt: -6, hop: 0.06 }],
    [at("soldados", 2), { expr: "grin", headTilt: 6, hop: 0.16 }],
    [at("ametralladoras"), { expr: "stern", headTilt: -5 }],
    [at("pero", 2), { expr: "shock", headTilt: 7, hop: 0.06 }],
    [at("pero", 3), { expr: "shout", headTilt: -8, hop: 0.08 }],
    [at("nadie"), { expr: "dazed", headTilt: 9 }],
    [at("una", 2), { expr: "dazed", headTilt: -8 }],
    [at("volvieron"), { expr: "shout", headTilt: 7, hop: 0.12 }],
    [at("gastaron"), { expr: "stern", headTilt: -5 }],
    [at("es"), { expr: "nervous", headTilt: 6 }],
    [at("contra"), { expr: "shock", headTilt: -6, hop: 0.06 }],
    [at("ganaron"), { expr: "pained", headTilt: 8 }],
  ],
  farmer: [ // the soldier-farmer
    [0, { expr: "smile", headTilt: -4, look: 0.4 }],
    [at("tierras"), { expr: "laugh", headTilt: 6, look: 0.5, hop: 0.1 }],
    [at("para"), { expr: "whistle", headTilt: -5, look: 0.3 }],
    [at("trigo"), { expr: "smile_closed", headTilt: 6, look: 0.4, hop: 0.05 }],
    [at("pero"), { expr: "smile", headTilt: -4, look: 0.6 }],
    [at("emus"), { expr: "shock", headTilt: 8, look: 0.6, hop: 0.16 }],
    [at("unas"), { expr: "nervous", headTilt: -6, look: 0.9 }],
    [at("gigantes"), { expr: "shock", headTilt: 7, look: 0.9, hop: 0.06 }],
    [at("vuelan"), { expr: "dazed", headTilt: -8, look: 0.9 }],
    [at("y", 3), { expr: "shock", headTilt: 7, look: 0.7, wave: 1 }],
    [at("comieron"), { expr: "shout", headTilt: -8, look: 0.7, hop: 0.12, wave: 1 }],
    [at("todo"), { expr: "pained", headTilt: 8, look: 0.6, wave: 1 }],
  ],
  folk: [ // the farmers at the gate, the dockside crowd, the press
    [0, { expr: "laugh", headTilt: -6, wave: 1 }],
    [at("mundial"), { expr: "shout", headTilt: 7, wave: 1, hop: 0.14 }],
    [at("el"), { expr: "smile", headTilt: -5 }],
    [at("los"), { expr: "shout", headTilt: 7, wave: 1, hop: 0.1 }],
    [at("ayuda"), { expr: "pained", headTilt: -7, wave: 1, hop: 0.12 }],
    [at("el", 5), { expr: "smile", headTilt: 6 }],
    [at("soldados", 3), { expr: "shock", headTilt: -6, hop: 0.06 }],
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
