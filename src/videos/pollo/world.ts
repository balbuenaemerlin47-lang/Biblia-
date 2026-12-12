// «El pollo sin cabeza»: one three.js world posed per frame (pure function of shot id + frame), same renderer as the
// approved shorts (painted sky by elevation, two-tone materials, lit character cards with contact blobs, world ink).
// Layout: the Olsen farm at the origin (the chopping block at 0,0,0, the house behind-left, the red barn behind-right,
// red mesas on the horizon); the sideshow tent at x 200; the town festival street at x 400; the desert road at x 500;
// the motel at x 700 and its room at x 720.
// Cards never read flat: people turn to 3/4 toward an orbiting camera and lean back toward a high one; chickens switch
// between the profile drawing (mirrored by their heading on screen) and the front drawing when the camera is ahead.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, FrontOpts, SKINS, fxBurst, fxPuff, fxCreak, INK, shade, mix, thickAngle } from "./toon";
import { Pool, Actor, Fx, Stage, tier, light2D, blob, BODY } from "./troop";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY, grass as grassTex, planks } from "./paint";
import { atlas, Crowd } from "./crowd";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, worldF, clamp01, timeOf, Time, W, BLOCK_H, LL, CB, CHOP, HEAD_LAND, HEAD_AT, UP, HOPF, AXE_DROP, CS,
  mikeYard, lloydWalk, SLEEP_AT, LM1, lloydMorning, PECK, CAL, DIAG, TABLE, LF, ROADX, truckX, SIGN, DOOR, BEDM, LR, SUIT, STATUE, PED_H } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 50, sunCol: "#fff3e0" };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.05 };
const mixP = <T,>(a: T, b: T, t: number): T => {
  const m = (x: unknown, y: unknown): unknown => {
    if (typeof x === "number" && typeof y === "number") return x + (y - x) * t;
    if (typeof x === "string" && typeof y === "string" && x.startsWith("#")) return "#" + new THREE.Color(x).lerp(new THREE.Color(y), t).getHexString();
    if (Array.isArray(x) && Array.isArray(y)) return x.map((v, i) => m(v, y[i]));
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, m(v, (y as Record<string, unknown>)[k])]));
    return x;
  };
  return m(a, b) as T;
};
const GOLD: LightPreset = { ...LIGHTS.golden, el: 16, sunI: 4.4, shade: [0.3, 0.22, 0.36], lift: [0.06, 0.05, 0.1] };
const GOLDK: WorldLook = { ...LOOK.golden, sky: { c: ["#ffb27a", "#f59a78", "#d97a8a", "#8a6aa8", "#4a4f8f"], e: [0, 4, 10, 20, 45] } };
const NIGHT: LightPreset = { ...LIGHTS.day, el: 35, lit: [0.55, 0.62, 1.0], shade: [0.12, 0.13, 0.27], lift: [0.04, 0.05, 0.12],
  charTint: [0.74, 0.8, 1.05], charShade: 0.8, fog: "#1d2a55", sunCol: "#a9c1ff", sunI: 1.6, sky: "#2a3d78", ground: "#1a2238", hemiI: 0.35 };
const NIGHTK: WorldLook = { ...LOOK.day, sky: { c: ["#2c3f78", "#22336a", "#1a2858", "#131e45", "#0c1432"], e: [0, 4, 10, 20, 40] }, sat: 0.9 };
const TIME_L: Record<Time, [LightPreset, WorldLook]> = {
  morning: [{ ...mixP(DAY, GOLD, 0.4), el: 24 }, mixP(DAYK, GOLDK, 0.35)],
  day: [DAY, DAYK],
  lab: [{ ...DAY, el: 40, lit: [1.3, 1.08, 0.82], shade: [0.26, 0.2, 0.26], sunCol: "#ffd8a8", sunI: 2.4, charTint: [1.0, 0.88, 0.78] }, { ...DAYK, sat: 1.0 }],
  golden: [GOLD, GOLDK],
  night: [NIGHT, NIGHTK],
};

type P2 = [number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lam = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const LIGHT = -2.1;
const rad = (d: number) => (d * Math.PI) / 180;
const ep = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 44): P2[] => {
  const r = rad(rot), out: P2[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = rx * Math.cos(a), y = ry * Math.sin(a); out.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]); }
  return out;
};
const rp = (pts: P2[], a: number, ox: number, oy: number): P2[] => {
  if (!a) return pts;
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]);
};
const text = (p: Pen, s: string, x: number, y: number, size: number, col: string, stroke = 0, font = "Arial Black, Arial, sans-serif", align: CanvasTextAlign = "center") => {
  const g = p.g; g.font = `900 ${size}px ${font}`; g.textAlign = align;
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
};

// ---------------- cast ----------------
const LLOYD: Outfit = { jacket: "#b8433a", pants: "#4a6a9a", boots: "#5a3a24", hat: "fedora", cap: "#d9b36a", skin: SKINS[1], apron: "#4f6f9f", moustache: "#6a4a2a" } as Outfit;
const LLOYD_SHOW: Outfit = { jacket: "#3a4a6a", pants: "#3a3f52", boots: "#2a2024", hat: "fedora", cap: "#5a4a3a", skin: SKINS[1], tie: "#c8343a", moustache: "#6a4a2a" } as Outfit;
const folk40 = (v: number): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9", "#a8843a"];
  const o: Outfit = { jacket: coats[v % 7], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  if (v % 3 === 1) return { ...o, hat: "hair", hair: ["#5a3b2a", "#2a2026", "#c08a4a"][v % 3], dress: ["#d9a441", "#c25a7a", "#5a8fc2", "#e07a5a"][v % 4] };
  if (v % 3 === 2) return { ...o, hat: "cap", cap: ["#3a3a42", "#6a5a4a", "#2f5f6a"][v % 3] };
  return { ...o, hat: "fedora", cap: ["#4a3a2e", "#3a3a42", "#7a6a52"][v % 3], moustache: v % 2 ? "#3a2618" : undefined } as Outfit;
};
const KIDS: Outfit[] = [
  { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid", skin: SKINS[0] } as Outfit,
  { jacket: "#e8c43a", pants: "#c25a7a", boots: "#4a3426", hat: "hair", hair: "#5a3b2a", dress: "#c25a7a", build: "kid", skin: SKINS[3] } as Outfit,
];
type Hen = { body: string; wing: string; tail: string; legs: string; comb: string; hackle: string; metal?: boolean };
const MIKE_C: Hen = { body: "#f6ead2", wing: "#e6cfa4", tail: "#5a3a26", legs: "#f0a02c", comb: "#e0342c", hackle: "#f0d9ac" };
const HENS: Hen[] = [
  { body: "#c27a3e", wing: "#a8622e", tail: "#3a2418", legs: "#f0a02c", comb: "#e0342c", hackle: "#d89a52" },
  { body: "#fbf8f0", wing: "#e6e2d8", tail: "#d8d2c4", legs: "#f0b030", comb: "#e0342c", hackle: "#fffaf0" },
  { body: "#3a3438", wing: "#2a262c", tail: "#1e2a2a", legs: "#c8a040", comb: "#d8302a", hackle: "#5a4a40" },
  { body: "#d8a060", wing: "#c08048", tail: "#4a2a1a", legs: "#f0a02c", comb: "#e0342c", hackle: "#e8b878" },
];
const STATUE_C: Hen = { body: "#a3abb3", wing: "#8a929a", tail: "#6a727a", legs: "#7a8288", comb: "#8a929a", hackle: "#b8c0c6", metal: true };
const CROWD_O = Array.from({ length: 14 }, (_, i) => folk40(i));

// ---------------- 2D drawings ----------------
type ChickOpts = { head: boolean; pose: "stand" | "walk" | "sit" | "sleep" | "peck" | "choke"; ph: number | null; rise?: number; peck?: number; flap?: number; light: number; front?: boolean; blink?: number; scared?: boolean };
/** a chicken on the 600 x 1000 card design (ground at y 975), profile facing +x or front view */
const chickenDraw = (c: Hen, o: ChickOpts) => (p: Pen) => {
  const G = 975, ow = 10, th = thickAngle(o.light), L = o.light, g = p.g;
  const sitting = o.pose === "sit" || o.pose === "sleep", sleep = o.pose === "sleep", choke = o.pose === "choke";
  const rise = sitting ? (o.rise ?? 0) : 1, drop = (1 - rise) * 160;
  const fill = (pts: P2[], col: string, w = ow) => { p.gradFill(pts, col, shade(col, c.metal ? 0.62 : 0.76), L); p.inkRing(pts, w, th); };
  const hipY = 800 + drop, fl = sleep ? 0 : o.flap ?? 0;
  const stump = (tx: number, ty: number, rot: number) => {
    for (let k = -2; k <= 2; k++) p.poly([[tx + k * 13 - 11, ty + 16], [tx + k * 13, ty - 4 + Math.abs(k) * 4], [tx + k * 13 + 11, ty + 16]], c.hackle, 5);
    p.ell(tx, ty, 33, 13, c.metal ? shade(c.body, 0.85) : "#f2a4a8", 6, 0, 360, rot);
    if (!c.metal) p.ell(tx + 2, ty - 1, 14, 5, "#d36d78", 0, 0, 360, rot);
  };
  if (o.front) {
    if (rise > 0.04) for (const s of [-1, 1]) {
      const w = o.ph === null ? 0 : Math.sin(2 * Math.PI * (o.ph + (s > 0 ? 0.5 : 0))), lift = o.ph === null ? 0 : 32 * Math.max(0, w);
      const hx = 300 + s * 38, fx = hx + s * 8, fy = G - lift;
      p.band([[hx, hipY], [fx, fy]], c.legs, 15, 4, "round");
      for (const dx of [-26, 0, 26]) p.band([[fx, fy], [fx + dx, fy + 12]], c.legs, 9, 3.5, "round");
    }
    g.save(); g.translate(0, drop);
    fill(ep(242, 520, 34, 92, -22), c.tail, 8); fill(ep(358, 520, 34, 92, 22), c.tail, 8); fill(ep(300, 500, 36, 104), mix(c.tail, "#ffffff", 0.15), 8);
    if (!sleep) fill(o.head ? [[254, 610], [346, 610], [334, 420], [266, 420]] : [[254, 610], [346, 610], [335, 466], [265, 466]], c.hackle);
    fill(ep(300, 668, 152, 146), c.body);
    for (const s of [-1, 1]) fill(rp(ep(300 + s * 150, 690, 46, 100, s * 8), s * fl * 0.9, 300 + s * 118, 610), c.wing, 9);
    if (!sleep) {
      if (o.head) {
        for (const [dx, dy, r] of [[-18, -56, 18], [0, -68, 21], [18, -56, 18]]) p.ell(300 + dx, 385 + dy, r, r, c.comb, 7);
        fill(ep(300, 385, 56, 52), c.body, 9);
        p.ell(300, 442, 12, 18, c.comb, 6);
        p.poly([[284, 396], [316, 396], [300, 428]], "#f2b033", 6);
        for (const s of [-1, 1]) {
          if (o.blink) p.stroke([[300 + s * 23 - 10, 372], [300 + s * 23 + 10, 372]], 6);
          else { p.ell(300 + s * 23, 372, o.scared ? 15 : 12, o.scared ? 16 : 13, "#ffffff", 5); p.dot(300 + s * 23, 373, o.scared ? 5 : 7); }
        }
      } else stump(300, 466, 0);
    }
    if (c.metal) for (let k = 0; k < 7; k++) p.dot(300 + Math.cos(k) * 110, 668 + Math.sin(k * 1.7) * 100, 6, shade(c.body, 0.6));
    g.restore();
    return;
  }
  // legs (profile, ankles bend back)
  if (rise > 0.04) for (const s of [1, 0]) {
    const ph = o.ph ?? 0, w = o.ph === null ? 0 : Math.sin(2 * Math.PI * (ph + s * 0.5));
    const lift = o.ph === null ? 0 : 34 * Math.max(0, Math.cos(2 * Math.PI * (ph + s * 0.5)));
    const hx = 286 + s * 26, fx = hx + 72 * w + (o.ph === null ? (s ? 18 : -18) : 0), fy = G - lift;
    const kx = (hx + fx) / 2 - 22, ky = hipY + (fy - hipY) * 0.5, col = s ? c.legs : shade(c.legs, 0.8);
    p.band([[hx, hipY], [kx, ky], [fx, fy]], col, 15, 4, "round");
    for (const [dx, dy] of [[46, 2], [32, 14], [-24, 4]]) p.band([[fx, fy], [fx + dx, fy + dy]], col, 9, 3.5, "round");
  }
  g.save(); g.translate(0, drop);
  const ang = o.pose === "peck" ? 0.62 * (o.peck ?? 0) : choke ? -0.24 : 0;
  p.rot = ang ? [ang, 300, 760] : null;
  for (let i = 3; i >= 0; i--) { const a = -118 - i * 13, cx = 172 + 92 * Math.cos(rad(a)), cy = 600 + 92 * Math.sin(rad(a)); fill(ep(cx, cy, 104, 30, a), i % 2 ? c.tail : mix(c.tail, "#ffffff", 0.18), 8); }
  const cx0 = choke ? -26 : 0;
  const neck: P2[] = sleep ? [[372, 585], [452, 640], [372, 668], [318, 622]]
    : o.head ? [[366, 585], [458, 640], [500 + cx0, 430], [430 + cx0, 400]] : [[366, 585], [458, 640], [484 + cx0, 478], [422 + cx0, 456]];
  fill(neck, c.hackle);
  fill(ep(300, 655, 178, 126, -10), c.body);
  if (!sleep) {
    if (o.head) {
      const hx = 470 + cx0, hy = 372;
      for (const [dx, dy, r] of [[-30, -48, 19], [-4, -58, 22], [22, -50, 19]]) p.ell(hx + dx, hy + dy, r, r, c.comb, 7);
      p.poly([[hx + 40, hy - 14], [hx + 98, hy + 4], [hx + 40, hy + 22]], "#f2b033", 7);
      p.stroke([[hx + 46, hy + 4], [hx + 88, hy + 4]], 4);
      fill(ep(hx, hy, 54, 50), c.body, 9);
      p.ell(hx + 38, hy + 46, 13, 22, c.comb, 6);
      const ex = hx + 18, ey = hy - 8;
      if (o.blink) p.stroke([[ex - 12, ey], [ex + 12, ey]], 6);
      else { p.ell(ex, ey, o.scared ? 17 : 13, o.scared ? 18 : 14, "#ffffff", 5); p.dot(ex + 4, ey, o.scared ? 5 : 7.5); }
      if (o.scared) p.poly([[hx - 64, hy - 52], [hx - 52, hy - 26], [hx - 64, hy - 16], [hx - 76, hy - 26]], "#8fd0f4", 4);
    } else stump(453 + cx0, 467, 19);
  }
  // the wing: a teardrop along the back, tips toward the tail, its feather tips scalloped
  const wa = sleep ? 0.05 : -fl * 1.1, wpts: P2[] = [];
  for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); wpts.push([270 + 112 * x - 40 * (1 - x) * (y > 0 ? 0.4 : 0), 640 + 52 * y * (0.75 + 0.25 * x) - 10 * x]); }
  fill(rp(wpts, wa, 370, 615), c.wing, 9);
  for (let k = 0; k < 3; k++) p.arc(rp([[196 + k * 34, 676 - k * 4]], wa, 370, 615)[0][0], rp([[196 + k * 34, 676 - k * 4]], wa, 370, 615)[0][1], 18, 12, 10, 170, 5, shade(c.wing, 0.7));
  if (c.metal) for (let k = 0; k < 8; k++) p.dot(170 + k * 42, 640 + Math.sin(k * 1.9) * 60, 6, shade(c.body, 0.6));
  p.rot = null;
  g.restore();
};
/** the severed head (256 x 256), eyes crossed out, lying on its side */
const headDraw = (p: Pen) => {
  for (let k = -2; k <= 2; k++) p.poly([[70, 128 + k * 14 - 10], [44, 128 + k * 14], [70, 128 + k * 14 + 10]], MIKE_C.hackle, 4);
  for (const [dx, dy, r] of [[-26, -46, 17], [0, -55, 20], [24, -46, 17]]) p.ell(122 + dx, 122 + dy, r, r, MIKE_C.comb, 6);
  p.poly([[164, 110], [214, 126], [164, 142]], "#f2b033", 6);
  p.ell(122, 122, 52, 48, MIKE_C.body, 8);
  p.ell(158, 166, 11, 19, MIKE_C.comb, 5);
  p.stroke([[132, 100], [152, 120]], 6); p.stroke([[152, 100], [132, 120]], 6);
};
const axeDraw = (p: Pen) => { // 128 x 384, handle down, blade at the top right
  p.band([[60, 370], [60, 60]], "#9a6a3a", 14, 4, "round");
  p.poly([[48, 40], [118, 22], [122, 118], [48, 96]], "#9aa2aa", 6);
  p.stroke([[114, 28], [118, 112]], 6, "#e8eef4");
};
const MONTHS = ["SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE", "ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO"];
/** the calendar page (512 x 640) of the n-th month since September 1945; the big red count of months alive */
const calendarDraw = (n: number) => (p: Pen) => {
  const g = p.g, mi = (8 + n) % 12, yr = 1945 + Math.floor((8 + n) / 12);
  p.poly([[16, 30], [496, 26], [500, 624], [12, 628]], "#f7f2e6", 9);
  p.poly([[16, 30], [496, 26], [497, 150], [15, 152]], "#c8343a", 9);
  for (const x of [120, 256, 392]) { p.ell(x, 30, 16, 22, null, 7); }
  text(p, MONTHS[mi], 256, 96, MONTHS[mi].length > 9 ? 50 : 60, "#ffffff");
  text(p, String(yr), 256, 140, 36, "#ffe2b0");
  g.globalAlpha = 0.35;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { p.poly([[40 + c * 62, 180 + r * 86], [94 + c * 62, 180 + r * 86], [94 + c * 62, 254 + r * 86], [40 + c * 62, 254 + r * 86]], null, 3); }
  g.globalAlpha = 1;
  if (n > 0) { text(p, String(n), 256, 470, 230, "#e0342c", 16); text(p, n === 1 ? "MES" : "MESES", 256, 560, 56, INK); }
};
/** the cutaway diagram on the barn wall (768 x 768): stage 1 = the axe line, 2 = the brain stem lights up, 3 = «INTACTO» */
const diagramDraw = (stage: number, glow: number) => (p: Pen) => {
  const g = p.g;
  p.poly([[14, 18], [754, 10], [758, 752], [10, 758]], "#efe4c8", 10);
  for (const [x, y] of [[40, 40], [728, 36], [732, 726], [36, 730]]) p.dot(x, y, 10, "#c8343a");
  text(p, "¿CÓMO SIGUIÓ VIVO?", 384, 96, 56, INK);
  // the neck and the back of the skull (profile facing right)
  p.poly([[300, 760], [300, 470], [330, 300], [420, 190], [540, 170], [640, 230], [690, 320], [640, 380], [560, 420], [470, 470], [460, 760]], "#f6dcc8", 9);
  p.ell(470, 270, 105, 70, "#f2a4b4", 7, 0, 360, -12);                        // brain
  for (let k = 0; k < 4; k++) p.arc(450 + k * 26 - 40, 270, 22, 40, 200, 340, 4, "#c86a82");
  p.band([[430, 330], [410, 450], [400, 600], [398, 750]], stage >= 2 ? mix("#ffd23f", "#fff8c0", glow) : "#e8c87a", 30, 5, "round"); // stem + cord
  p.stroke([[460, 470], [452, 750]], 12, "#d84a4a");                                                          // the jugular
  if (stage >= 1) {
    g.setLineDash([26, 18]); p.stroke([[700, 150], [470, 600]], 10, "#e0342c"); g.setLineDash([]);
    g.save(); g.globalAlpha = 0.28; p.poly([[700, 150], [470, 600], [470, 470], [560, 420], [640, 380], [690, 320], [700, 230]], "#e0342c", 0); g.restore();
    text(p, "CORTE", 650, 560, 40, "#e0342c", 0, "Arial Black, Arial, sans-serif");
  }
  if (stage >= 2) {
    p.stroke([[150, 470], [370, 420]], 9); p.poly([[370, 420], [340, 400], [350, 440]], INK, 0);
    text(p, "TRONCO", 140, 440, 42, INK, 0, "Arial Black, Arial, sans-serif"); text(p, "CEREBRAL", 140, 486, 42, INK, 0, "Arial Black, Arial, sans-serif");
  }
  if (stage >= 3) { p.stroke([[110, 620], [150, 670], [240, 560]], 22, "#2f9a52"); text(p, "INTACTO", 170, 730, 44, "#2f9a52", 0); }
};
const dropperDraw = (p: Pen) => { // 96 x 384, tip down
  p.ell(48, 64, 34, 56, "#d83a3a", 7);
  p.poly([[30, 110], [66, 110], [62, 330], [48, 376], [34, 330]], "rgba(190,225,245,0.85)", 6);
  p.poly([[34, 230], [62, 230], [60, 330], [48, 368], [36, 330]], "#fdf6e8", 0);
  p.stroke([[40, 130], [40, 300]], 5, "rgba(255,255,255,0.9)");
};
const boardDraw = (p: Pen) => { // 512 x 192: «MIKE» painted on a plank
  p.poly([[10, 20], [502, 12], [506, 176], [6, 182]], "#a8743e", 9);
  for (const y of [70, 128]) p.stroke([[20, y], [492, y - 4]], 3, "#7a5028");
  text(p, "MIKE", 256, 140, 132, "#fdf6e8", 12);
};
const newsDraw = (p: Pen) => { // 768 x 1024
  const g = p.g;
  p.poly([[10, 14], [758, 8], [762, 1012], [6, 1016]], "#f4efe2", 8);
  text(p, "EL HERALDO", 384, 108, 92, INK, 0, "Georgia, serif");
  p.stroke([[40, 136], [728, 134]], 6); text(p, "OCTUBRE 1945", 384, 172, 30, INK, 0, "Georgia, serif"); p.stroke([[40, 190], [728, 188]], 3);
  text(p, "¡EL POLLO", 384, 290, 104, "#c8343a"); text(p, "SIN CABEZA", 384, 392, 104, "#c8343a"); text(p, "SIGUE VIVO!", 384, 494, 104, "#c8343a");
  p.poly([[60, 540], [430, 540], [430, 940], [60, 940]], "#e8e0cc", 6);
  g.save(); g.translate(60, 560); g.scale(0.62, 0.4); chickenDraw(MIKE_C, { head: false, pose: "stand", ph: null, light: -2.1 })(p); g.restore();
  for (let k = 0; k < 11; k++) { p.stroke([[460, 560 + k * 34], [720, 560 + k * 34]], 8, "#8a8478"); }
};
/** the touring pickup in profile facing +x (1024 x 512), Mike's cage and the banner on the bed, Lloyd at the wheel */
const truckDraw = (wh: number, opts: FrontOpts) => (p: Pen) => {
  const body = "#c4462e", G0 = 456, g = p.g;
  g.save(); g.translate(650 - 300 * 0.36, 168 - 330 * 0.36); g.scale(0.36, 0.36); bodyFront(p, LLOYD, { ...opts, mode: "sit" }); g.restore();
  p.poly([[560, 300], [600, 150], [760, 150], [800, 300]], "rgba(150,200,230,0.35)", 8);           // cab window
  p.stroke([[560, 300], [600, 150], [760, 150], [800, 300]], 18, body);
  p.poly([[540, 300], [830, 300], [960, 330], [980, 400], [540, 410]], body, 9);                    // cab + hood
  p.poly([[960, 320], [986, 324], [990, 396], [968, 400]], "#3a3e46", 6);
  p.ell(950, 318, 18, 18, "#f4e8b0", 5);
  p.poly([[70, 270], [540, 270], [540, 410], [60, 410]], shade(body, 0.85), 9);                   // the bed
  // the cage on the bed with Mike inside
  p.poly([[110, 120], [470, 120], [470, 270], [110, 270]], "rgba(240,230,210,0.25)", 6);
  g.save(); g.translate(170, 20); g.scale(0.36, 0.25); chickenDraw(MIKE_C, { head: false, pose: "stand", ph: null, light: -2.1 })(p); g.restore();
  for (let x = 110; x <= 470; x += 30) p.stroke([[x, 120], [x, 270]], 4, "#5a5a62");
  for (let y = 120; y <= 270; y += 50) p.stroke([[110, y], [470, y]], 4, "#5a5a62");
  p.poly([[80, 286], [530, 286], [530, 392], [80, 392]], "#f8e7a0", 6);
  text(p, "MIKE", 305, 350, 64, "#c8343a"); text(p, "EL POLLO SIN CABEZA", 305, 384, 28, INK, 0);
  for (const cx of [190, 840]) {
    p.arc(cx, G0 - 66, 88, 58, 180, 360, 12, body);
    p.ell(cx, G0 - 46, 52, 52, INK, 0); p.ell(cx, G0 - 46, 36, 36, "#d8d0c0", 5);
    for (let k = 0; k < 4; k++) { const a = wh + (k * Math.PI) / 4; p.stroke([[cx - Math.cos(a) * 32, G0 - 46 - Math.sin(a) * 32], [cx + Math.cos(a) * 32, G0 - 46 + Math.sin(a) * 32]], 5, "#6a6a72"); }
    p.dot(cx, G0 - 46, 9, "#8a8a92");
  }
};
const bannerDraw = (l1: string, l2: string) => (p: Pen) => { // 1024 x 256
  p.poly([[8, 10], [1016, 6], [1018, 246], [6, 250]], "#c8343a", 8);
  p.poly([[34, 30], [990, 28], [992, 226], [32, 228]], "#f8e7a0", 6);
  text(p, l1, 512, 128, 104, "#c8343a", 10); text(p, l2, 512, 204, 56, INK);
};
const priceDraw = (p: Pen) => { // 384 x 384
  p.poly([[14, 14], [370, 10], [374, 370], [10, 374]], "#fdf6e8", 9);
  text(p, "¡VEA A", 192, 104, 64, INK); text(p, "MIKE!", 192, 180, 76, "#c8343a"); text(p, "25¢", 192, 320, 120, "#2f7a3a", 10);
};
const coinDraw = (p: Pen) => { p.ell(32, 32, 26, 26, "#f2c43a", 5); p.ell(32, 32, 15, 15, null, 3); };
const billDraw = (p: Pen) => { p.poly([[6, 10], [122, 6], [124, 58], [4, 62]], "#8ccf7a", 5); p.ell(64, 34, 16, 16, "#5aa04a", 3); text(p, "$", 64, 46, 32, "#2a5a2a"); };
const neonDraw = (p: Pen) => { // 768 x 320
  const g = p.g;
  p.poly([[20, 40], [748, 30], [752, 290], [16, 296]], "#18303a", 9);
  g.save(); g.shadowColor = "#ff5a8a"; g.shadowBlur = 40; text(p, "MOTEL", 384, 200, 170, "#ff9ab8"); text(p, "MOTEL", 384, 200, 170, "#ffd6e4"); g.restore();
  g.save(); g.shadowColor = "#5aff9a"; g.shadowBlur = 24; text(p, "VACANCY", 384, 270, 48, "#c8ffd8"); g.restore();
};
const syringeDraw = (p: Pen) => { // 512 x 128, needle to the right
  p.stroke([[392, 64], [500, 64]], 5, "#c8ccd2");
  p.poly([[96, 34], [392, 34], [392, 94], [96, 94]], "rgba(200,232,250,0.75)", 7);
  p.poly([[96, 40], [250, 40], [250, 88], [96, 88]], "rgba(250,240,220,0.9)", 0);
  for (let k = 0; k < 8; k++) p.stroke([[140 + k * 30, 36], [140 + k * 30, 54]], 3);
  p.stroke([[110, 46], [380, 46]], 5, "rgba(255,255,255,0.9)");
  p.poly([[70, 20], [96, 20], [96, 108], [70, 108]], "#9aa2aa", 6);
  p.poly([[14, 52], [70, 52], [70, 76], [14, 76]], "#8a929a", 6);
  p.poly([[6, 30], [24, 30], [24, 98], [6, 98]], "#8a929a", 6);
};
const clothDraw = (k: number) => (p: Pen) => { // 128 x 128
  const col = ["#f4f0e6", "#5a7ab0", "#c8343a", "#e8c43a"][k % 4];
  if (k % 3 === 0) p.poly([[20, 30], [50, 20], [78, 20], [108, 30], [118, 60], [96, 64], [94, 110], [34, 110], [32, 64], [10, 60]], col, 6);
  else if (k % 3 === 1) p.poly([[40, 14], [70, 14], [72, 80], [104, 96], [100, 116], [44, 110], [40, 80]], col, 6);
  else p.poly([[30, 16], [98, 16], [104, 116], [72, 116], [64, 54], [56, 116], [24, 116]], col, 6);
};
const featherDraw = (p: Pen) => { // 128 x 256
  p.poly([[64, 12], [92, 60], [96, 140], [78, 220], [64, 240], [48, 210], [34, 140], [38, 60]], "#fbf6ec", 5);
  p.stroke([[64, 20], [64, 250]], 4, "#c8bca8");
};
const zDraw = (p: Pen) => { text(p, "Z", 64, 104, 110, "#fdf6e8", 10); };
const spotDraw = (p: Pen) => { // 256 x 512 soft beam
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(255,240,200,0.55)"); gr.addColorStop(1, "rgba(255,240,200,0.08)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(108, 0); g.lineTo(148, 0); g.lineTo(256, 512); g.lineTo(0, 512); g.closePath(); g.fill();
};
const poolDraw = (p: Pen) => { const g = p.g, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,244,210,0.75)"); gr.addColorStop(1, "rgba(255,244,210,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); };
const plaqueDraw = (p: Pen) => { // 512 x 256
  p.poly([[14, 14], [498, 10], [502, 242], [10, 246]], "#b8863a", 9);
  text(p, "MIKE", 256, 130, 110, "#4a2e12"); text(p, "1945 – 1947", 256, 210, 54, "#4a2e12");
};
const confDraw = (col: string) => (p: Pen) => { p.poly([[4, 6], [28, 2], [30, 26], [2, 28]], col, 0); };

// ---------------- world ----------------
export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#bccbec", 120, 1500);
  private clouds: THREE.Mesh[] = [];
  private stars: THREE.Points; private axe3: THREE.Group; private mill: THREE.Group;
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere(); private v = new THREE.Vector3();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, CLOUD_DAY));
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + hh(i, 20), d = 700 + hh(i, 21) * 600, w = 170 + hh(i, 23) * 150;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(350 + Math.cos(a) * d, 120 + hh(i, 22) * 260, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    // stars (night shots only)
    const sp: number[] = [];
    for (let i = 0; i < 700; i++) { const a = hh(i, 41) * Math.PI * 2, e = 0.08 + hh(i, 42) * 1.3, d = 1400; sp.push(450 + Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: "#eef2ff", size: 2.2, sizeAttenuation: false, fog: false }));
    this.stars.layers.set(NOINK); this.stars.frustumCulled = false; R.add(this.stars);

    const land = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam({ map: rep(grassTex(), 900, 900), color: "#e8eec8" }));
    land.position.x = 350; land.receiveShadow = true; R.add(land);
    const dirtT = ctex("dirt", 512, 512, (g, r) => {
      g.fillStyle = "#b89a72"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { g.fillStyle = ["#a88a62", "#c8aa82", "#9a7c58", "#d2b890"][i % 4]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 8, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
    });
    const sandT = ctex("sand", 512, 512, (g, r) => {
      g.fillStyle = "#dcbc8c"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 700; i++) { g.fillStyle = ["#d0ae7c", "#e6c89a", "#c89e6c"][i % 3]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 10, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
    });
    const wood = lam({ color: "#8a5a34" }), dark = lam({ color: "#5a3a22" }), white = lam({ color: "#f4f0e6" });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, shadow = true) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; parent.add(b); return b;
    };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 12) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; parent.add(c); return c;
    };
    const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; R.add(p); return p;
    };
    const posts = (pts: [number, number, number][], r: number, h: number, m: THREE.Material) => {
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, h, 8).translate(0, h / 2, 0), m, pts.length);
      const M = new THREE.Matrix4(); pts.forEach((q, i) => im.setMatrixAt(i, M.makeTranslation(q[0], q[1], q[2]))); im.castShadow = true; R.add(im);
    };
    const railX = (x0: number, x1: number, z: number, h: number, m: THREE.Material) => {
      box(x1 - x0, 0.09, 0.09, m, (x0 + x1) / 2, h, z); box(x1 - x0, 0.09, 0.09, m, (x0 + x1) / 2, h * 0.55, z);
      const pts: [number, number, number][] = []; for (let x = x0; x <= x1; x += 2.2) pts.push([x, 0, z]); posts(pts, 0.06, h + 0.08, m);
    };
    const railZ = (z0: number, z1: number, x: number, h: number, m: THREE.Material) => {
      box(0.09, 0.09, z1 - z0, m, x, h, (z0 + z1) / 2); box(0.09, 0.09, z1 - z0, m, x, h * 0.55, (z0 + z1) / 2);
      const pts: [number, number, number][] = []; for (let z = z0; z <= z1; z += 2.2) pts.push([x, 0, z]); posts(pts, 0.06, h + 0.08, m);
    };
    const trunk = lam({ color: "#6b4a2e" }), leaf = [lam({ color: "#4f8a3a" }), lam({ color: "#5f9a44" }), lam({ color: "#3f7a34" })];
    const tree = (x: number, z: number, s: number, i: number) => {
      cyl(0.18 * s, 0.28 * s, 2.4 * s, trunk, x, 1.2 * s, z);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.5 * s * (1 - k * 0.15), 14, 10), leaf[(i + k) % 3]); b.position.set(x + (k - 1) * 1.0 * s, (3.0 + (k % 2) * 0.7) * s, z + (hh(i, k) - 0.5) * s); b.scale.y = 0.8; b.castShadow = true; R.add(b); }
    };
    const gable = (cx: number, cz: number, w: number, d: number, y0: number, rise: number, m: THREE.Material) => {
      const half = d / 2, L = Math.hypot(half, rise), a = Math.atan2(rise, half);
      for (const s of [-1, 1]) { const b = box(w + 0.4, 0.14, L + 0.3, m, cx, y0 + rise / 2, cz + (s * half) / 2); b.rotation.x = s * a; }
      const sh = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]);
      for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); t.position.set(cx + (s * w) / 2, y0, cz); t.rotation.y = Math.PI / 2; R.add(t); }
    };
    // the red mesas on the horizon (all around: Colorado's high desert)
    const mesaM = [lam({ color: "#c46a44" }), lam({ color: "#b05a3a" }), lam({ color: "#d27a50" })];
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2 + hh(k, 7) * 0.2, d = 520 + hh(k, 8) * 260, r = 40 + hh(k, 9) * 60, h = 14 + hh(k, 10) * 18;
      const m = cyl(r * 0.82, r, h, mesaM[k % 3], 300 + Math.cos(a) * d, h / 2 - 1, Math.sin(a) * d, R, 7);
      m.scale.z = 0.5 + hh(k, 11) * 0.6; m.rotation.y = hh(k, 12) * 3; m.castShadow = false;
      const cap = cyl(r * 0.8, r * 0.83, 3, mesaM[(k + 1) % 3], m.position.x, h - 1, m.position.z, R, 7); cap.scale.z = m.scale.z; cap.rotation.y = m.rotation.y; cap.castShadow = false;
    }

    // ---- the farm (x 0) ----
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(26, 16).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 6, 4), color: "#ead8b4" }));
    yard.position.set(0, 0.015, -1); yard.receiveShadow = true; R.add(yard);
    cyl(0.34, 0.39, BLOCK_H, lam({ color: "#8a6038" }), 0, BLOCK_H / 2, 0, R, 18);
    cyl(0.335, 0.335, 0.02, lam({ color: "#d8b884" }), 0, BLOCK_H + 0.005, 0, R, 18);
    // the farmhouse: white clapboard, red roof, porch
    const houseW = lam({ color: "#f1ece0" }), roofR = lam({ color: "#a8382e" });
    box(7, 3.4, 5, houseW, -7, 1.7, -9.5); gable(-7, -9.5, 7, 5, 3.4, 1.8, roofR);
    box(1.0, 2.0, 0.06, lam({ color: "#6a4228" }), -5.6, 1.0, -6.98);
    for (const x of [-8.8, -7.4]) { box(1.0, 1.0, 0.06, lam({ color: "#9cc4e0" }), x, 1.9, -6.98); box(1.12, 0.08, 0.1, white, x, 1.38, -6.95); }
    box(3.4, 0.2, 1.4, wood, -5.9, 0.1, -6.3); box(3.6, 0.12, 1.6, roofR, -5.9, 2.75, -6.2).rotation.x = 0.15;
    for (const x of [-7.5, -4.3]) cyl(0.06, 0.06, 2.6, white, x, 1.3, -5.65);
    // the red barn with the white X door
    const barnR = lam({ color: "#b0362e" });
    box(7, 4.8, 5, barnR, 6.5, 2.4, -9.5); gable(6.5, -9.5, 7, 5, 4.8, 2.2, lam({ color: "#5a4a4a" }));
    box(2.2, 3.0, 0.08, lam({ color: "#9a2e28" }), 6.85, 1.5, -6.98);
    for (const s of [-1, 1]) box(0.14, 3.5, 0.06, white, 6.85, 1.5, -6.92).rotation.z = s * 0.6;
    box(2.4, 0.14, 0.1, white, 6.85, 3.0, -6.92); box(2.4, 0.14, 0.1, white, 6.85, 0.05, -6.92);
    box(0.9, 0.6, 0.6, lam({ color: "#e0c26a" }), 10.8, 0.3, -6.2); box(0.9, 0.6, 0.6, lam({ color: "#e0c26a" }), 11.2, 0.9, -6.3);
    // the coop
    box(1.3, 0.85, 0.95, lam({ color: "#9a6a3e" }), -3.3, 0.75, -4.65); gable(-3.3, -4.65, 1.3, 0.95, 1.17, 0.4, roofR);
    for (const [x, z] of [[-3.85, -4.3], [-2.75, -4.3], [-3.85, -5.0], [-2.75, -5.0]]) cyl(0.04, 0.04, 0.35, dark, x, 0.17, z);
    box(0.3, 0.04, 0.8, wood, -3.0, 0.2, -3.95).rotation.x = 0.5;
    // fences, trees, hay, a windmill
    railX(-12, 12, 6, 1.0, wood); railZ(-12, 6, -12, 1.0, wood); railZ(-12, 6, 12, 1.0, wood);
    for (let k = 0; k < 14; k++) tree(-30 + k * 5 + hh(k, 1) * 3, -16 - hh(k, 2) * 10, 1 + hh(k, 3) * 0.5, k);
    for (let k = 0; k < 8; k++) tree(16 + hh(k, 31) * 10, -8 + k * 4, 0.9 + hh(k, 32) * 0.5, k + 20);
    for (let k = 0; k < 4; k++) { const b = cyl(0.55, 0.55, 1.0, lam({ color: "#e0c26a" }), -10 + k * 1.3, 0.55, 3.8 + (k % 2) * 0.4, R, 16); b.rotation.z = Math.PI / 2; }
    this.mill = new THREE.Group(); this.mill.position.set(12.5, 7.2, -13); R.add(this.mill);
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const l = cyl(0.05, 0.05, 7.4, dark, 12.5 + dx * 0.6, 3.6, -13 + dz * 0.6); l.rotation.z = -dx * 0.12; l.rotation.x = dz * 0.12; }
    for (let k = 0; k < 8; k++) { const b = box(0.24, 1.5, 0.04, white, 0, 0.8, 0.3, this.mill); b.position.set(Math.sin((k / 8) * Math.PI * 2) * 0.8, Math.cos((k / 8) * Math.PI * 2) * 0.8, 0.3); b.rotation.z = -(k / 8) * Math.PI * 2; }
    box(0.3, 0.3, 0.8, dark, 0, 0, -0.1, this.mill);
    // the axe stuck in the block (shot 24 only)
    this.axe3 = new THREE.Group(); this.axe3.position.set(0.02, BLOCK_H, 0.02); this.axe3.rotation.set(0.15, 0.5, -0.55); R.add(this.axe3);
    cyl(0.022, 0.026, 0.82, lam({ color: "#9a6a3a" }), 0, 0.42, 0, this.axe3, 8);
    box(0.06, 0.16, 0.24, lam({ color: "#8a929a" }), 0, 0.02, 0.1, this.axe3);

    // ---- the sideshow (x 200): striped tent, the table, the banner on posts, light bulbs ----
    const fair = new THREE.Mesh(new THREE.PlaneGeometry(26, 18).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 6, 4), color: "#e6d2a8" }));
    fair.position.set(200, 0.015, 1); fair.receiveShadow = true; R.add(fair);
    const stripes = ctex("stripes", 512, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f4efe2" : "#c8343a"; g.fillRect(i * 32, 0, 32, 64); } });
    const tentM = lam({ map: rep(stripes, 3, 1) });
    cyl(4, 4, 2.6, tentM, 200, 1.3, -5, R, 32); cyl(0.3, 4.3, 2.4, tentM, 200, 3.8, -5, R, 32);
    cyl(0.04, 0.04, 1.4, dark, 200, 5.6, -5);
    box(1.6, 2.0, 0.05, lam({ color: "#3a1c1c" }), 201.9, 1.0, -1.45).rotation.y = 0.4;
    box(1.4, 0.86, 0.72, lam({ color: "#6a4228" }), TABLE[0], 0.43, TABLE[2]);
    box(1.5, 0.05, 0.82, lam({ color: "#b8343a" }), TABLE[0], 0.885, TABLE[2]);
    box(1.52, 0.4, 0.02, lam({ color: "#b8343a" }), TABLE[0], 0.68, TABLE[2] + 0.42);
    for (const x of [198.75, 201.25]) cyl(0.05, 0.05, 2.75, dark, x, 1.37, -0.55);
    box(0.08, 0.6, 0.06, dark, 201.6, 0.5, 0.75).rotation.z = 0.1;
    const bulbM = new THREE.MeshBasicMaterial({ color: "#fff2c0" });
    for (let k = 0; k < 11; k++) { const x = 198.75 + k * 0.25, b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), bulbM); b.position.set(x, 2.78 - 0.12 * Math.sin((k / 10) * Math.PI), -0.5); b.layers.set(NOINK); R.add(b); }
    for (let k = 0; k < 6; k++) tree(186 + k * 5 + hh(k, 51) * 2, -14 - hh(k, 52) * 6, 1 + hh(k, 53) * 0.4, k + 40);

    // ---- the town festival street (x 400), along z ----
    const asph = lam({ color: "#7a7472" }), walk = lam({ color: "#cfc6b8" });
    box(6, 0.04, 40, asph, 400, 0.02, 0); for (const s of [-1, 1]) box(1.6, 0.14, 40, walk, 400 + s * 3.8, 0.07, 0);
    const shopC = ["#e8c87a", "#8ac0b0", "#e09a7a", "#b8a0d8", "#f0e0b8", "#9ac07a", "#d87a7a"];
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) {
      const z = 16 - k * 4.2, h = 4 + hh(k, s + 60) * 2.2, x = 400 + s * 6.6, col = lam({ color: shopC[(k + (s > 0 ? 3 : 0)) % 7] });
      box(4, h, 4.1, col, x, h / 2, z);
      box(0.06, 1.4, 2.6, lam({ color: "#9cc4e0" }), x - s * 2.03, 1.3, z);
      const aw = box(1.0, 0.08, 3.6, lam({ color: k % 2 ? "#c8343a" : "#2f7a8a" }), x - s * 2.45, 2.4, z); aw.rotation.z = s * 0.35;
      box(0.2, 0.3, 4.1, lam({ color: "#f4f0e6" }), x - s * 2.0, h - 0.15, z);
    }
    // bunting strings across the street
    const flagC = ["#c8343a", "#f2c43a", "#2f7ab0", "#3f9a52", "#f4f0e6"].map((c) => lam({ color: c, side: THREE.DoubleSide }));
    const tri = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.13, 0), new THREE.Vector2(0.13, 0), new THREE.Vector2(0, -0.3)]));
    for (const z of [9, 5, 1, -2.5, -6.5]) for (let k = 0; k < 22; k++) {
      const u = k / 21, x = 396.4 + u * 7.2, y = 5.0 - 0.6 * Math.sin(Math.PI * u);
      const f = new THREE.Mesh(tri, flagC[(k + Math.round(z)) % 5]); f.position.set(x, y, z); R.add(f);
    }
    // the statue's stone pedestal
    box(1.5, PED_H, 1.5, lam({ color: "#b8b0a4" }), STATUE[0], PED_H / 2, STATUE[2]);
    box(1.8, 0.2, 1.8, lam({ color: "#a8a094" }), STATUE[0], 0.1, STATUE[2]);
    for (let k = 0; k < 6; k++) tree(390 + k * 4, -24 - hh(k, 71) * 4, 1 + hh(k, 72) * 0.4, k + 80);
    const fcrowd = atlas(CROWD_O, LIGHT);
    const cp: { x: number; z: number }[] = [];
    for (const s of [-1, 1]) for (let z = -7; z < 6; z += 0.75) for (let r = 0; r < 2; r++) if (hh(Math.round(z * 10), s + r * 3) > 0.25) cp.push({ x: 400 + s * (3.6 + r * 0.55) + (hh(Math.round(z * 7), r) - 0.5) * 0.2, z: z + r * 0.35 });
    new Crowd(R, fcrowd, cp, 3);
    const qp: { x: number; z: number }[] = [];
    for (let k = 0; k < 26; k++) qp.push({ x: 196 + hh(k, 91) * 9, z: 4.2 + hh(k, 92) * 3.5 });
    new Crowd(R, fcrowd, qp, 5);

    // ---- the desert road (x 500) ----
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(260, 200).rotateX(-Math.PI / 2), lam({ map: rep(sandT, 60, 50) }));
    sand.position.set(ROADX, 0.01, 0); sand.receiveShadow = true; R.add(sand);
    box(240, 0.03, 3.6, lam({ color: "#6e6a6a" }), ROADX, 0.03, 0);
    for (let x = ROADX - 110; x < ROADX + 110; x += 3) box(1.4, 0.035, 0.12, lam({ color: "#f2e6b0" }), x, 0.04, 0);
    const scrub = lam({ color: "#8a9a62" });
    for (let k = 0; k < 70; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.35 + hh(k, 61) * 0.4, 8, 6), scrub); b.position.set(ROADX - 60 + hh(k, 62) * 120, 0.15, (hh(k, 63) > 0.5 ? 1 : -1) * (3 + hh(k, 64) * 30)); b.scale.y = 0.6; R.add(b); }
    for (let x = ROADX - 88; x < ROADX + 100; x += 9) { cyl(0.08, 0.1, 5.5, dark, x, 2.75, -3.4); box(1.4, 0.08, 0.08, dark, x, 5.2, -3.4); }

    // ---- the motel (x 700) at night ----
    box(30, 0.03, 16, lam({ color: "#4a4850" }), 700, 0.02, -1);
    const motW = lam({ color: "#e8dcc0" }), lit = new THREE.MeshBasicMaterial({ color: "#ffd890" });
    box(16, 3, 4.5, motW, 700, 1.5, -7.25);
    box(16.6, 0.18, 6.0, lam({ color: "#3a6a6a" }), 700, 3.05, -6.6);
    for (let k = 0; k < 7; k++) {
      const x = 692.8 + k * 2.4, on = k === 4 || k === 1 || k === 6;
      box(0.9, 2.0, 0.06, lam({ color: "#b03a32" }), x, 1.0, -4.98);
      const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), on ? lit : lam({ color: "#2a3448" })); w.position.set(x + 0.9, 1.5, -4.96); if (on) w.layers.set(NOINK); R.add(w);
    }
    const doorLit = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.96), lit); doorLit.position.set(DOOR[0], 1.0, -4.94); doorLit.layers.set(NOINK); R.add(doorLit);
    cyl(0.09, 0.11, 4.2, lam({ color: "#5a5a62" }), SIGN[0], 2.1, SIGN[2] - 0.1);
    // ---- the motel room (x 720) ----
    box(6.2, 0.1, 5.4, lam({ map: rep(planks(), 2, 2), color: "#b88a5a" }), 720, -0.02, -0.2);
    const paper = ctex("paper", 256, 256, (g) => { g.fillStyle = "#c9b48a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#b89e72"; for (let i = 0; i < 8; i++) g.fillRect(i * 32, 0, 12, 256); });
    const wallM = lam({ map: rep(paper, 4, 2) });
    box(6.2, 3, 0.1, wallM, 720, 1.5, -2.55); box(0.1, 3, 5.4, wallM, 716.95, 1.5, -0.2); box(0.1, 3, 5.4, wallM, 723.05, 1.5, -0.2);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.1), new THREE.MeshBasicMaterial({ color: "#26385e" })); win.position.set(718.6, 1.65, -2.49); win.layers.set(NOINK); R.add(win);
    box(1.14, 0.08, 0.06, white, 718.6, 1.1, -2.47); box(1.14, 0.08, 0.06, white, 718.6, 2.2, -2.47); box(0.06, 1.1, 0.06, white, 718.6, 1.65, -2.47);
    box(1.5, 0.3, 2.1, lam({ color: "#6a4228" }), 720.85, 0.15, -1.45);
    box(1.4, 0.2, 2.0, white, 720.85, 0.4, -1.45);
    box(1.44, 0.07, 1.3, lam({ color: "#b8343a" }), 720.85, 0.52, -1.1);
    box(1.5, 1.0, 0.08, lam({ color: "#5a3a22" }), 720.85, 0.5, -2.48);
    box(0.5, 0.55, 0.45, lam({ color: "#6a4228" }), 722.2, 0.275, -2.1);
    const shadeM = new THREE.MeshBasicMaterial({ color: "#ffe2a0" });
    cyl(0.03, 0.05, 0.35, dark, 722.2, 0.72, -2.1); const ls = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.22, 16, 1, true), shadeM); ls.position.set(722.2, 0.98, -2.1); ls.layers.set(NOINK); R.add(ls);
    // the open suitcase on the floor
    box(0.72, 0.18, 0.46, lam({ color: "#7a4a28" }), SUIT[0], 0.09, SUIT[2]);
    const lid = box(0.72, 0.46, 0.06, lam({ color: "#8a5a32" }), SUIT[0], 0.06, SUIT[2] - 0.47); lid.rotation.x = -1.45;
    box(0.66, 0.06, 0.4, lam({ color: "#f4f0e6" }), SUIT[0], 0.17, SUIT[2]);
    void plane; void sandT;
  }

  private shotSun(id: number, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad((id % 2 ? 1 : -1) * (timeOf(id) === "golden" ? 135 : 62)), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const wf = worldF(id, f), t = f / FPS, T = timeOf(id);
    const [L, K] = TIME_L[T];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); if (c.roll) cam.rotateZ(THREE.MathUtils.degToRad(c.roll));
    cam.fov = c.fov; cam.near = 0.08; cam.far = 5000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus), sunDir = this.shotSun(id, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 6, 8, 140);
    this.sun.position.copy(focus).addScaledVector(sunDir, 300); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 700; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color);
    this.fog.near = 90 + c.pos[1] * 3; this.fog.far = 900 + c.pos[1] * 20;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.quaternion.copy(cam.quaternion); m.visible = T !== "night"; }
    this.stars.visible = T === "night";
    this.axe3.visible = id === 24;
    this.mill.rotation.z = -t * 1.6;

    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const light = light2D(sunDir, right);
    const st: Stage = { places: [], fx: [] };
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const lidAt = (i: number) => {
      let s = Math.round(-60 * hh(i, 9));
      for (let n = 0; s <= f && n < 80; n++) { const k = f - s; if (k >= 0 && k < 4) return [0.5, 1, 1, 0.5][k]; s += Math.round(15 + 54 * hh(i * 31 + n, 13)); }
      return 0;
    };
    const visible = (x: number, y: number, z: number, r: number) => this.frustum.intersectsSphere(this.sph.set(this.v.set(x, y, z), r));
    type Pose = { dy?: number; lean?: number; sx?: number; mirror?: boolean };
    const relOf = (x: number, z: number, front: number) => { const az = Math.atan2(cam.position.x - x, cam.position.z - z); const r = az - front; return Math.atan2(Math.sin(r), Math.cos(r)); };
    const leanOf = (x: number, y: number, z: number) => {
      const hzd = Math.hypot(cam.position.x - x, cam.position.z - z), el = Math.atan2(cam.position.y - y, Math.max(0.3, hzd));
      return -Math.max(-0.12, Math.min(0.42, el * 0.6));
    };
    /** a character card. front = the world yaw the character faces (0 = +z): 3/4 view toward an orbiting camera,
     *  narrower with the angle, leaning back toward a high camera */
    const person = (who: string, o: Outfit, x: number, z: number, opts: FrontOpts, i: number, front = 0, scale = 1, pose: Pose = {}) => {
      const y = pose.dy ?? 0;
      if (!visible(x, y + 1.1 * scale, z, 3.5 * scale)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2 * scale, z)) / scale, [w, h, k] = tier(d), close = d < 16;
      const rel = relOf(x, z, front);
      const turn = Math.abs(rel) > 0.42 ? (rel > 0 ? -1 : 1) : 0;
      const o2 = { ...opts, light, facing: (opts.facing ?? turn) as -1 | 0 | 1, seed: opts.seed ?? (i * 5 + 3) % 7 + 1, blink: close ? (opts.blink ?? lidAt(i)) : 0 };
      if (!close && o2.expr !== "shock" && o2.expr !== "shout") o2.expr = "neutral";
      const sx = 1 - 0.13 * smooth((Math.abs(Math.sin(rel)) - 0.3) / 0.6);
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2), lean: leanOf(x, y + scale, z), sx } as never);
      if (d * scale < 60) blob(st, sunDir, x, pose.dy && pose.dy > 0.1 ? pose.dy : 0, z, scale);
    };
    /** a chicken card heading along (hx, hz): profile mirrored by its heading on screen, or the front drawing when the
     *  camera is ahead of (or behind) it */
    const chick = (key: string, cc: Hen, x: number, y: number, z: number, hx: number, hz: number, o: Omit<ChickOpts, "light" | "front">, i: number, scale = CS) => {
      if (!visible(x, y + 0.3 * scale / CS, z, 1.2 * scale / CS)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 0.25, z)) / scale, [w, h, k] = tier(d);
      const rel = relOf(x, z, Math.atan2(hx, hz)), frontal = Math.abs(rel) < 0.55 || Math.abs(rel) > Math.PI - 0.4;
      const o2: ChickOpts = { ...o, light, front: frontal, blink: o.head && d * scale < 4 ? lidAt(i) : 0 };
      if (o2.peck !== undefined) o2.peck = Math.round(o2.peck * 8) / 8;
      if (o2.flap !== undefined) o2.flap = Math.round(o2.flap * 10) / 10;
      if (o2.rise !== undefined) o2.rise = Math.round(o2.rise * 10) / 10;
      const mirror = !frontal && hx * right.x + hz * right.z < 0;
      const sx = frontal ? 1 : 1 - 0.18 * smooth((Math.abs(Math.cos(rel)) - 0.45) / 0.4);
      st.places.push({ key: `ck|${key}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, mirror, sx, lean: leanOf(x, y + 0.3, z) * 0.6, draw: chickenDraw(cc, o2) } as never);
      if (d * scale < 30) blob(st, sunDir, x, y, z, 0.42 * scale / CS);
    };
    const A = (who: string, ph = 0, df = 0) => act(who, f - df, ph);
    const fxCard = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Record<string, unknown> = {}) =>
      st.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra } as never);
    const peckOf = (seed: number) => { const u = (((f + seed * 7) % 26) + 26) % 26 / 26; return u < 0.32 ? Math.sin((Math.PI * u) / 0.32) : 0; };
    const place = SHOTS[id - 1].place;

    // ---------------- the farm ----------------
    if (place === "granja") {
      // hens about the yard
      const HEN_AT: [number, number, number, number][] = [[1.9, 1.25, -1, 0.3], [3.4, 2.5, -0.6, -0.8], [-1.9, -1.6, 1, 0.2], [1.5, -2.2, -1, 0.5]];
      if (id !== 24) HEN_AT.forEach(([x, z, hx, hz], k) => chick(`hen${k}`, HENS[k], x, 0, z, hx, hz, { head: true, pose: "peck", ph: null, peck: peckOf(k + 1) }, 60 + k));
      const Ll = A("lloyd");
      // the day of the axe (and the hook, which replays it)
      if ([1, 2, 6, 7, 8, 9].includes(id)) {
        const m = mikeYard(wf);
        const flap = (wf >= UP && wf < UP + 24 ? 0.7 * Math.abs(Math.sin((wf - UP) * 0.7)) : 0) + (m.pose === "walk" ? 0.25 * Math.max(0, Math.sin(wf * 0.35)) : 0);
        const scared = m.head && wf >= W("cena") - 4;
        chick("mike", MIKE_C, m.x, m.y, m.z, m.hx, m.hz, { head: m.head, pose: m.pose === "walk" ? "walk" : m.pose, ph: m.ph, rise: m.rise, flap, scared }, 1);
        // Lloyd at the block: the swing, the shock, the dropped axe
        const swing = smooth((wf - (CHOP - 5)) / 5);
        const holding = wf < AXE_DROP;
        person("lloyd", LLOYD, LL[0], LL[2], { mode: "stand", expr: Ll.expr, headTilt: Ll.headTilt, look: Ll.look, prop: holding ? ["axe", swing] : null, wave: !holding ? 1 : undefined }, 2, 0.9, 1, { dy: Ll.dy });
        if (wf >= AXE_DROP) {
          const u = clamp01((wf - AXE_DROP) / 8);
          fxCard("axe", 128, 384, axeDraw, LL[0] + 0.45 - 0.1 * u, 1.15 - 1.08 * u * u, LL[2] + 0.25 + 0.2 * u, 0.24, 0.72, { spin: -1.5 * u });
        }
        // the head flies off and lands
        if (wf >= CHOP) {
          const u = clamp01((wf - CHOP) / (HEAD_LAND - CHOP)), S0 = [0.2, 0.88, 0.04];
          const hx = S0[0] + (HEAD_AT[0] - S0[0]) * u, hy = S0[1] + (HEAD_AT[1] - S0[1]) * u + 0.75 * Math.sin(Math.PI * u), hz = S0[2] + (HEAD_AT[2] - S0[2]) * u;
          fxCard("head", 256, 256, headDraw, hx, hy + 0.06, hz, 0.17, 0.17, { spin: u < 1 ? -u * 4 * Math.PI : 1.3 });
          // feathers puff out at the blow
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2 + 0.4, df = (wf - CHOP) / FPS;
            if (df > 1.6) continue;
            fxCard("feather", 128, 256, featherDraw, CB[0] + 0.1 + Math.cos(a) * df * 0.7, CB[1] + 0.35 + Math.sin(a) * df * 0.5 + 0.4 * df - 0.5 * df * df, CB[2] + 0.1 + Math.sin(a * 1.3) * 0.15, 0.06, 0.12, { spin: a + df * 5 });
          }
          if (wf < CHOP + 10) fxCard(`chop|${wf - CHOP}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, (wf - CHOP) / 10, "#fff3b0", 12, 30, 230); }, CB[0] + 0.12, CB[1] + 0.35, CB[2] + 0.2, 1.1, 1.1, { soft: true });
        }
      }
      if (id === 5) {
        const P = lloydWalk(f), walking = f < SHOTS[4].b - 6;
        person("lloyd", LLOYD, P[0], P[2], { mode: walking ? "march" : "stand", phase: (Math.hypot(P[0] + 3.1, P[2] + 1.9) / 1.5) % 1, lift: 45, expr: Ll.expr, headTilt: Ll.headTilt, look: Ll.look, prop: ["axe", 0] }, 2, Math.atan2(2.3, 2.0), 1, { dy: Ll.dy });
        chick("mike5", MIKE_C, 0.75, 0, 0.85, -1, 0.2, { head: true, pose: "peck", ph: null, peck: peckOf(9) }, 1);
      }
      // the next morning: he finds him asleep by the coop
      if (id === 10 || id === 11) {
        chick("sleep", MIKE_C, SLEEP_AT[0], 0, SLEEP_AT[2], 1, 0.3, { head: false, pose: "sleep", ph: null, rise: 0 }, 1);
        for (let k = 0; k < 3; k++) {
          const u = ((t * 0.7 + k / 3) % 1);
          fxCard("z", 128, 128, zDraw, SLEEP_AT[0] + 0.12 + u * 0.18, 0.42 + u * 0.4, SLEEP_AT[2] + 0.05, 0.06 + u * 0.08, 0.06 + u * 0.08, { spin: 0.3 - u * 0.5 });
        }
        if (id === 10) {
          const P = lloydMorning(f), walking = f < LM1 - 2, bend = smooth((f - LM1) / 8);
          person("lloydM", LLOYD, P[0], P[2], { mode: walking ? "march" : "stand", phase: (Math.hypot(P[0] + 5.6, P[2] + 5.9) / 1.5) % 1, lift: 45, expr: Ll.expr, headTilt: Ll.headTilt, look: Ll.look, tilt: 12 * bend }, 2, walking ? Math.atan2(1.45, 1.8) : 0.9, 1, { dy: Ll.dy });
        }
      }
      // the calendar flies through 18 months
      if (id === 3) {
        const n = Math.max(0, Math.min(18, Math.floor((f - W("y", 2) - 2) / 3.1)));
        fxCard(`cal|${n}`, 512, 640, calendarDraw(n), CAL[0], CAL[1], CAL[2], 0.5, 0.625);
        const since = (f - W("y", 2) - 2) - n * 3.1;
        if (n > 0 && n < 18 || (n === 18 && since < 6)) {
          const u = clamp01(since / 6);
          fxCard(`cal|${n - 1}`, 512, 640, calendarDraw(n - 1), CAL[0] + 0.18 * u, CAL[1] + 0.25 * u - 0.6 * u * u, CAL[2] + 0.25 * u + 0.02, 0.5, 0.625, { spin: -1.1 * u });
        }
      }
      if (id === 12) {
        const stage = f >= W("cerebro") + 8 ? 3 : f >= W("tronco") - 2 ? 2 : f >= W("hacha") - 2 ? 1 : 0;
        const glow = stage >= 2 ? 0.5 + 0.5 * Math.sin(f * 0.5) : 0;
        fxCard(`diag|${stage}|${Math.round(glow * 4)}`, 768, 768, diagramDraw(stage, Math.round(glow * 4) / 4), DIAG[0], DIAG[1], DIAG[2], 1.5, 1.5);
      }
      if (id === 13) chick("peck", MIKE_C, PECK[0], 0, PECK[2], 1, 0.15, { head: false, pose: "peck", ph: null, peck: peckOf(3) }, 1);
      // feeding with the dropper; the name board
      if (id === 14 || id === 15) {
        const flap = id === 15 && f >= W("mike") ? 0.6 * Math.abs(Math.sin((f - W("mike")) * 0.6)) * (1 - clamp01((f - W("mike")) / 20)) : 0;
        chick("mikeB", MIKE_C, CB[0], CB[1], CB[2], -1, 0.05, { head: false, pose: "stand", ph: null, flap }, 1);
        person("lloydF", LLOYD, LL[0], LL[2], { mode: "stand", expr: Ll.expr, headTilt: Ll.headTilt, look: Ll.look, prop: id === 14 ? "point" : null, wave: id === 15 ? 1 : undefined }, 2, 0.9, 1, { dy: Ll.dy });
        if (id === 14) {
          const sx = CB[0] - 0.11, sy = CB[1] + 0.38, bob = 0.015 * Math.sin(f * 0.4);
          fxCard("dropper", 96, 384, dropperDraw, sx - 0.01, sy + 0.075 + bob, CB[2] + 0.06, 0.06, 0.24, { spin: 0.12 });
          for (let k = 0; k < 6; k++) {
            const s0 = W("gotero") - 8 + k * 9, u = (f - s0) / 7;
            if (u < 0 || u > 1) continue;
            fxCard("drop", 64, 64, (p) => { p.poly([[32, 4], [52, 36], [50, 50], [32, 60], [14, 50], [12, 36]], "#fdf6e8", 4); }, sx - 0.005, sy - 0.04 - 0.03 * u, CB[2] + 0.07, 0.022, 0.022);
          }
        }
        if (id === 15 && f >= W("mike") - 2) {
          const u = smooth((f - W("mike") + 2) / 6);
          fxCard("board", 512, 192, boardDraw, 0, 0.3 + (1 - u) * 0.4, 0.42, 0.52, 0.195, { spin: (1 - u) * 0.4 });
          if (f < W("mike") + 10) fxCard(`bb|${f - W("mike")}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, (f - W("mike") + 2) / 12, "#fff3b0", 10, 40, 230); }, 0, 0.32, 0.45, 0.9, 0.9, { soft: true });
        }
      }
      // dusk: one white feather drifts down onto the block
      if (id === 24) {
        const u = clamp01((f - SHOTS[23].a) / (W("olvido") + 2 - SHOTS[23].a));
        fxCard("feather", 128, 256, featherDraw, 0.12 + 0.12 * Math.sin(u * 9), BLOCK_H + 0.03 + 1.6 * (1 - u), 0.12, 0.07, 0.14, { spin: u < 1 ? 0.6 * Math.sin(u * 11) : 1.4 });
      }
    }
    // ---------------- the sideshow ----------------
    if (place === "feria") {
      const night = id === 23;
      fxCard("banner", 1024, 256, bannerDraw("MIKE", "EL POLLO SIN CABEZA"), TABLE[0], 2.35, -0.53, 2.4, 0.6);
      fxCard("price", 384, 384, priceDraw, 201.62, 1.05, 0.78, 0.5, 0.5);
      if (!night) {
        const Sh = A("show");
        chick("mikeT", MIKE_C, TABLE[0] - 0.1, TABLE[1], TABLE[2] + 0.05, -1, 0.35, { head: false, pose: "stand", ph: null, flap: 0.3 * Math.max(0, Math.sin(f * 0.21)) }, 1);
        person("lloydS", LLOYD_SHOW, LF[0], LF[2], { mode: "stand", expr: Sh.expr, headTilt: Sh.headTilt, look: Sh.look, prop: id === 16 ? "point" : "cash", wave: id === 19 ? 1 : undefined }, 2, 0.2, 1, { dy: Sh.dy });
        const Fa = A("fans");
        if (id === 16) {
          // the photographers and their flashbulbs; the newspaper slams into frame
          [[198.7, 1.3], [201.35, 1.1]].forEach(([x, z], k) => {
            const Fk = A("fans", k ? 1 : -1, k * 3);
            person(`ph${k}`, folk40(k * 3), x, z, { mode: "stand", expr: Fk.expr, headTilt: Fk.headTilt, look: k ? -0.7 : 0.7, prop: "lens" }, 20 + k, Math.atan2(TABLE[0] - x, TABLE[2] - z), 1, { dy: Fk.dy });
            for (let j = 0; j < 4; j++) {
              const s0 = W("y", 6) + 4 + j * 11 + k * 5, d0 = f - s0;
              if (d0 >= 0 && d0 < 5) fxCard(`fl|${d0}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, d0 / 5, "#ffffff", 12, 20, 240); }, x + (k ? -0.3 : 0.3), 1.7, z - 0.1, 0.9, 0.9, { soft: true });
            }
          });
          const nu = smooth((f - W("famoso") + 5) / 6);
          if (nu > 0) {
            const fw = V(0, 0, 0); cam.getWorldDirection(fw);
            const up = V(0, 1, 0).applyQuaternion(cam.quaternion);
            const P = cam.position.clone().addScaledVector(fw, 0.95).addScaledVector(right, 0.5 * (1 - nu)).addScaledVector(up, -0.6 * (1 - nu) - 0.04);
            fxCard("news", 768, 1024, newsDraw, P.x, P.y, P.z, 0.4, 0.533, { spin: (1 - nu) * 2.4 - 0.06 });
          }
        }
        if (id === 18) {
          for (let k = 0; k < 2; k++) {
            const x = 201.25 + k * 0.62, z = 0.75 + k * 0.25, Fk = A("fans", k % 2 ? 1 : -1, k * 2);
            person(`q${k}`, folk40(k + 5), x, z, { mode: "stand", expr: Fk.expr, headTilt: Fk.headTilt, look: -0.7, prop: k === 0 ? "cash" : null }, 30 + k, -2.2, 1, { dy: Fk.dy });
          }
          for (let j = 0; j < 4; j++) {
            const s0 = W("paga") - 6 + j * 9, u = (f - s0) / 8;
            if (u < 0 || u > 1) continue;
            fxCard("coin", 64, 64, coinDraw, 201.15 + (LF[0] + 0.25 - 201.15) * u, 1.25 + 0.35 * Math.sin(Math.PI * u), 0.5 + (LF[2] + 0.2 - 0.5) * u, 0.07, 0.07, { spin: u * 8 });
          }
          void Fa;
        }
        if (id === 19) {
          for (let k = 0; k < 46; k++) {
            const s0 = W("llega") - 16 + k * 1.3, age = (f - s0) / FPS;
            if (age < 0 || age > 2.2) continue;
            const bx = LF[0] + (hh(k, 1) - 0.5) * 2.0 + 0.12 * Math.sin(age * 5 + k), by = 3.1 - age * 1.35, bz = LF[2] + 0.2 + hh(k, 2) * 1.6;
            if (k % 4 === 0) fxCard("coin", 64, 64, coinDraw, bx, by, bz, 0.06, 0.06, { spin: age * 9 });
            else fxCard("bill", 128, 64, billDraw, bx, by, bz, 0.2, 0.1, { spin: Math.sin(age * 4 + k) * 0.8 });
          }
        }
      } else {
        // night: the empty table, the syringe left behind under the light
        fxCard("syringe", 512, 128, syringeDraw, TABLE[0] + 0.05, TABLE[1] + 0.045, TABLE[2] + 0.06, 0.34, 0.085, { spin: 0.05 });
        fxCard("spot", 256, 512, spotDraw, TABLE[0], 1.9, TABLE[2] - 0.05, 1.3, 2.2, { soft: true });
        fxCard("pool", 256, 256, poolDraw, TABLE[0], TABLE[1] + 0.03, TABLE[2], 1.1, 0.8, { soft: true, flat: true });
      }
    }
    // ---------------- the road: the touring pickup ----------------
    if (place === "camino") {
      const X = truckX(f), wh = (X / 0.36) % (Math.PI / 4), whq = Math.round(wh * 24) / 24, mirror = right.x < 0;
      const dro: FrontOpts = { expr: "grin", headTilt: -4, light, seed: 4, look: 0.5, facing: 1 };
      fxCard(`truck|${whq}`, 1024, 512, truckDraw(whq, dro), X, 1.0 + 0.015 * Math.sin(f * 1.4), 0.3, 4.0, 2.0, { mirror });
      blob(st, sunDir, X - 1.0, 0.03, 0.3, 1.6); blob(st, sunDir, X + 1.0, 0.03, 0.3, 1.6);
      for (let k = 0; k < 4; k++) { const u = ((t * 1.6 + k / 4) % 1); fxCard(`dust|${Math.round(u * 6)}`, 256, 256, (p) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, u); }, X - 2.2 - u * 2.4, 0.3 + u * 0.5, 0.4, 0.9 + u * 1.2, 0.9 + u * 1.2, { soft: true }); }
    }
    // ---------------- the motel at night ----------------
    if (place === "motel") {
      const fl = f % 47 < 2 ? 0.7 : 1;
      fxCard(`neon|${fl}`, 768, 320, neonDraw, SIGN[0], SIGN[1], SIGN[2], 2.4, 1.0);
      fxCard("truckP", 1024, 512, truckDraw(0, { expr: "neutral", light, seed: 4, facing: 1, blink: 1 }), 698.8, 1.0, -2.3, 4.0, 2.0, { mirror: right.x < 0 });
    }
    // ---------------- the room ----------------
    if (place === "cuarto") {
      const Rm = A("room");
      const choking = f >= W("empieza") - 3, ch = choking ? 1 : 0;
      const flap = ch * (0.55 + 0.45 * Math.sin(f * 1.3)) * (id === 22 ? 0.6 : 1);
      chick("mikeR", MIKE_C, BEDM[0] + ch * 0.012 * Math.sin(f * 2.1), BEDM[1], BEDM[2], -1, 0.4, { head: false, pose: choking ? "choke" : "stand", ph: choking ? (f * 0.13) % 1 : null, flap }, 1);
      if (choking && id === 21) {
        const g2 = (f - W("empieza")) % 14;
        fxCard(`gasp|${Math.round(g2 / 2)}`, 420, 210, (p) => fxCreak(p, g2 / 14), BEDM[0] - 0.1, BEDM[1] + 0.55, BEDM[2] + 0.1, 0.42, 0.21, { soft: true });
      }
      if (id === 21) person("lloydR", LLOYD_SHOW, LR[0], LR[2], { mode: "stand", expr: Rm.expr, headTilt: Rm.headTilt, look: Rm.look, wave: 1 }, 2, 0.6, 1, { dy: Rm.dy });
      if (id === 22) {
        person("lloydR", LLOYD_SHOW, SUIT[0] - 0.62, SUIT[2] - 0.1, { mode: "stand", expr: Rm.expr, headTilt: Rm.headTilt, look: Rm.look, tilt: 18 }, 2, 0.9, 1, { dy: Rm.dy });
        for (let k = 0; k < 10; k++) {
          const s0 = W("la", 5) + k * 6, u = (f - s0) / 18;
          if (u < 0 || u > 1) continue;
          const sd = k % 2 ? 1 : -1;
          fxCard(`cloth|${k % 4}`, 128, 128, clothDraw(k), SUIT[0] + sd * (0.2 + 0.7 * u), 0.3 + 1.2 * u - 1.3 * u * u, SUIT[2] + 0.1 + 0.4 * u, 0.24, 0.24, { spin: sd * u * 5 });
        }
      }
    }
    // ---------------- the town festival ----------------
    if (place === "pueblo") {
      fxCard("fest", 1024, 256, bannerDraw("FESTIVAL", "DEL POLLO SIN CABEZA"), 400, 4.15, -4, 5.6, 1.4);
      chick("statue", STATUE_C, STATUE[0], PED_H, STATUE[2], 1, 0.4, { head: false, pose: "stand", ph: null, flap: 0.35 }, 1, CS * 4.4);
      fxCard("plaque", 512, 256, plaqueDraw, STATUE[0], 0.72, STATUE[2] + 0.92, 0.9, 0.45);
      const Fe = A("fest");
      const PPL: [number, number, number][] = [[397.7, 4.4, 0.8], [402.3, 3.6, -0.8], [398.2, 0.8, 0.7], [401.8, 1.6, -0.7], [398.4, -7.6, 2.5], [401.6, -7.9, -2.5]];
      PPL.forEach(([x, z, fr], k) => {
        const Fk = A("fest", k % 2 ? 1 : -1, k % 3);
        const o = k === 1 || k === 3 ? KIDS[k === 1 ? 0 : 1] : folk40(k + 2);
        person(`fe${k}`, o, x, z, { mode: "stand", expr: k % 3 === 1 ? "laugh" : Fe.expr, headTilt: Fk.headTilt, wave: 1, look: fr > 0 ? 0.5 : -0.5 }, 40 + k, fr, 1, { dy: Fk.dy });
      });
      const CONF = ["#c8343a", "#f2c43a", "#2f7ab0", "#3f9a52", "#f08ac0"];
      const base = cam.position;
      for (let k = 0; k < 50; k++) {
        const ph = (t * 0.25 + hh(k, 5)) % 1, x = base.x + (hh(k, 6) - 0.5) * 5, z = base.z - 1.5 - hh(k, 7) * 6, y = base.y + 2.5 - ph * 4.5;
        fxCard(`conf|${k % 5}`, 32, 32, confDraw(CONF[k % 5]), x + 0.2 * Math.sin(t * 3 + k), y, z, 0.05, 0.05, { spin: t * (3 + (k % 4)) + k });
      }
    }

    // ---- realise the cards ----
    let ai = 0;
    for (const p of st.places as (typeof st.places[number] & Pose & { wide?: boolean })[]) {
      const a = this.actor(ai++), [w, h, k] = p.size, s = p.scale ?? 1;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.geometry = BODY;
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
      a.mesh.rotation.set(p.lean ?? 0, yaw, 0);
      a.mesh.scale.set(s * (p.sx ?? 1) * (p.mirror ? -1 : 1), s, s);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    for (const p of st.fx as (typeof st.fx[number] & { spin?: number; mirror?: boolean })[]) {
      if (!visible(p.x, p.y, p.z, Math.max(p.w, p.h))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft); e.mesh.visible = true; e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); if (p.spin) e.mesh.rotateZ(p.spin); }
      e.mesh.scale.set(p.w * (p.mirror ? -1 : 1), p.h, 1);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < fi; i++) this.fxs[i].bind();
    return focus;
  }
}
void HOPF; void DOOR; void INK;
