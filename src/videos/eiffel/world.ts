// «El hombre que vendió la Torre Eiffel»: one three.js world posed per frame (pure function of shot id + frame), same
// pieces as the David short (painted sky by elevation, two-tone world materials, painted textures, lit character cards
// with contact blobs, world ink). Sets, each at its own x: the avenue with the tower (x 0, tower at z 200), the
// office (x 200), the hotel salon (x 400), the night train (x 600), Capone's office (x 800), the cell (x 1000).
import * as THREE from "three";
import { Pen, bodyFront, Outfit, FrontOpts, SKINS, fxBurst } from "./toon";
import { Pool, Actor, Fx, Stage, tier, light2D, blob, BODY } from "./troop";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY, cobbleHD, stoneHD, planksHD, brick, roofHD } from "./paint";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, gait, EV, clamp01, V3, timeOf, Time, QUOTES, mouthOpen, W,
  LUSTIG_ST, TOWER, KIOSK, DESK, POISSON, LUSTIG_H, DEALERS, POLICE, COP, BUYER2 } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 40, sunCol: "#fff0d8" };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.0 };
const NIGHT: LightPreset = { ...LIGHTS.day, el: 35, lit: [0.5, 0.58, 0.98], shade: [0.1, 0.12, 0.25], lift: [0.04, 0.05, 0.12],
  charTint: [0.7, 0.78, 1.05], charShade: 0.8, fog: "#1d2a55", sunCol: "#a9c1ff", sunI: 1.6, sky: "#2a3d78", ground: "#1a2238", hemiI: 0.35 };
const NIGHTK: WorldLook = { ...LOOK.day, sky: { c: ["#2c3f78", "#22336a", "#1a2858", "#131e45", "#0c1432"], e: [0, 4, 10, 20, 40] }, sat: 0.9 };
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
const GOLD: LightPreset = { ...LIGHTS.golden, el: 22, sunI: 4.6, shade: [0.32, 0.26, 0.36], lift: [0.06, 0.06, 0.1] };
const GOLDK: WorldLook = { ...LOOK.golden };
const TIME_L: Record<Time, [LightPreset, WorldLook]> = {
  morning: [{ ...mixP(DAY, GOLD, 0.32), el: 30 }, mixP(DAYK, GOLDK, 0.3)],
  day: [DAY, DAYK],
  duel: [{ ...DAY, el: 58 }, DAYK],
  night: [NIGHT, NIGHTK],
  golden: [GOLD, GOLDK],
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lam = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const LIGHT = -2.1;

// ---------------- cast ----------------
const LUSTIG: Outfit = { jacket: "#2b2f3a", pants: "#2b2f3a", boots: "#17171b", hat: "bowler", moustache: "#3a2618", hair: "#3a2618", skin: SKINS[0], tie: "#a8262c" };
const LUSTIG_OLD: Outfit = { jacket: "#8a96a8", pants: "#6f7a8c", boots: "#2a2a2e", hat: "hair", hair: "#b9b4aa", moustache: "#c9c4ba", skin: SKINS[0] };
const POISSON_O: Outfit = { jacket: "#7a5a3a", pants: "#5a4430", boots: "#3a2618", hat: "hair", hair: "#4a3020", moustache: "#4a3020", skin: SKINS[1], tie: "#2f5fae", build: "stout" };
const DEALER: Outfit[] = [
  { jacket: "#4a4f5a", pants: "#3a3d44", boots: "#222", hat: "bowler", cap: "#5a4632", moustache: "#5a3b22", skin: SKINS[2], tie: "#6a3a96" },
  { jacket: "#6a5a4a", pants: "#4a3d30", boots: "#222", hat: "hair", hair: "#2a1d16", beard: "#2a1d16", skin: SKINS[1], tie: "#3f8a5a" },
  { jacket: "#3a4a3a", pants: "#2a332a", boots: "#222", hat: "bowler", skin: SKINS[0], moustache: "#8a6a44", tie: "#c0503a" },
  { jacket: "#5a4a5e", pants: "#3a3040", boots: "#222", hat: "hair", hair: "#9a9590", moustache: "#9a9590", skin: SKINS[2], tie: "#e8c45a", build: "stout" },
  { jacket: "#2f3f5a", pants: "#283448", boots: "#222", hat: "cap", cap: "#4a4a52", skin: SKINS[3], tie: "#a8262c" },
];
const COP_O: Outfit = { jacket: "#1f2a4a", pants: "#1f2a4a", boots: "#111114", hat: "kepi", buttons: "#e8c45a", moustache: "#2a1d16", skin: SKINS[1], belt: "#141418" };
const BUYER_O: Outfit = { jacket: "#4a6a3a", pants: "#3a4a30", boots: "#222", hat: "bowler", cap: "#6a4a2a", moustache: "#6a4a2a", skin: SKINS[2], tie: "#e8c45a", build: "stout" };
const CAPONE_O: Outfit = { jacket: "#3a3a44", pants: "#3a3a44", boots: "#111", hat: "fedora", cap: "#d8cfb8", build: "stout", tie: "#c0353a", stripes: "#7e7e8e", skin: SKINS[1] };
const WALKER: Outfit[] = [
  { jacket: "#8a3a3a", pants: "#2a2a30", boots: "#222", hat: "bonnet", dress: "#8a3a3a", skin: SKINS[0] },
  { jacket: "#3a4a6a", pants: "#2a2a30", boots: "#222", hat: "bowler", moustache: "#3a2618", skin: SKINS[1], tie: "#c0503a" },
  { jacket: "#d9c49a", pants: "#2a2a30", boots: "#5a3b22", hat: "bonnet", dress: "#2f6f6a", skin: SKINS[2] },
  { jacket: "#5a5a5a", pants: "#3a3a3a", boots: "#222", hat: "cap", cap: "#3a3a3a", skin: SKINS[3] },
  { jacket: "#6a3a5a", pants: "#2a2a30", boots: "#222", hat: "bonnet", dress: "#6a3a5a", skin: SKINS[1] },
  { jacket: "#2b2f3a", pants: "#2b2f3a", boots: "#222", hat: "tophat", skin: SKINS[0], moustache: "#5a3b22", tie: "#f1efe6" },
];
// pedestrians strolling the sidewalks (x, start z, direction)
const WALKERS = Array.from({ length: 14 }, (_, k) => ({ x: (k % 2 ? 1 : -1) * (8.6 + hh(k, 3) * 2.2), z0: -70 + hh(k, 4) * 100, dir: hh(k, 5) < 0.5 ? 1 : -1, v: k % 6, i: k }))
  .filter((w) => !(w.x < 0 && Math.abs(w.z0 + 20) < 6));

// ---------------- 2D drawings ----------------
const text = (p: Pen, s: string, x: number, y: number, size: number, col = "#2a2630", weight = 800, font = "Georgia, serif", align: CanvasTextAlign = "center") => {
  const g = p.g; g.save(); g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); g.restore();
};
const paperBg = (p: Pen, w: number, h: number, col = "#f2ead6") => {
  p.poly([[8, 8], [w - 8, 6], [w - 6, h - 8], [10, h - 6]], col, 6);
};
/** 1024 x 760: the front page */
const newsDraw = (p: Pen) => {
  paperBg(p, 1024, 760, "#efe8d6");
  text(p, "LE PETIT JOURNAL", 512, 70, 64, "#1f1b22", 900);
  p.stroke([[40, 112], [984, 112]], 5, "#1f1b22"); p.stroke([[40, 124], [984, 124]], 2, "#1f1b22");
  text(p, "PARÍS · 1925", 512, 150, 26, "#4a4450", 700);
  text(p, "LA TORRE EIFFEL", 512, 230, 82, "#1f1b22", 900);
  text(p, "SE OXIDA", 512, 320, 96, "#a8262c", 900);
  text(p, "Mantenerla cuesta una fortuna", 512, 400, 38, "#2a2630", 700, "Georgia, serif");
  p.poly([[560, 450], [960, 450], [960, 720], [560, 720]], "#c9c1ae", 4);
  p.poly([[700, 705], [760, 480], [820, 705]], "#6a5a4a", 3); p.stroke([[725, 610], [795, 610]], 5, "#6a5a4a"); p.stroke([[745, 540], [775, 540]], 4, "#6a5a4a");
  for (let i = 0; i < 9; i++) p.stroke([[60, 470 + i * 28], [520 - (i % 3) * 30, 470 + i * 28]], 6, "#9a9284");
};
/** 512 x 680: forged ministry letter, stamps appear with the slams */
const letterDraw = (stamps: number) => (p: Pen) => {
  paperBg(p, 512, 680, "#f6f1e2");
  text(p, "RÉPUBLIQUE FRANÇAISE", 256, 64, 34, "#1f2a4a", 900);
  text(p, "Ministère des Postes et Télégraphes", 256, 106, 22, "#1f2a4a", 700);
  p.stroke([[60, 134], [452, 134]], 3, "#1f2a4a");
  for (let i = 0; i < 10; i++) p.stroke([[60, 180 + i * 30], [452 - (i % 4) * 40, 180 + i * 30]], 5, "#9a9284");
  if (stamps >= 1) {
    p.arc(150, 560, 86, 86, 0, 360, 8, "#c0353a"); p.arc(150, 560, 66, 66, 0, 360, 4, "#c0353a"); text(p, "OFFICIEL", 150, 560, 30, "#c0353a", 900, "Arial, sans-serif"); }
  if (stamps >= 2) { p.g.save(); p.g.translate(370, 590); p.g.rotate(-0.25);
    p.poly([[-110, -42], [110, -42], [110, 42], [-110, 42]], null, 0); p.stroke([[-110, -42], [110, -42], [110, 42], [-110, 42], [-110, -42]], 8, "#1f4aa8");
    text(p, "APPROUVÉ", 0, 0, 40, "#1f4aa8", 900, "Arial, sans-serif"); p.g.restore(); }
};
/** 256 x 384: the rubber stamp seen from the front */
const stampDraw = (p: Pen) => {
  p.poly([[100, 40], [156, 40], [150, 250], [106, 250]], "#8a5a34", 7);
  p.ell(128, 40, 46, 30, "#6a4426", 7);
  p.poly([[40, 250], [216, 250], [216, 320], [40, 320]], "#2a2630", 7);
  p.poly([[44, 320], [212, 320], [212, 344], [44, 344]], "#c0353a", 5);
};
const envDraw = (p: Pen) => { // 256 x 170
  p.poly([[10, 14], [246, 10], [248, 158], [12, 160]], "#efe2c0", 6);
  p.stroke([[12, 16], [128, 96], [244, 12]], 5, "#8a7a5a"); p.ell(128, 96, 18, 18, "#c0353a", 4);
};
const cashDraw = (p: Pen) => { // 512 x 320: a heap of banknote bricks
  for (let k = 0; k < 9; k++) {
    const x = 70 + (k % 4) * 100 + (Math.floor(k / 4) % 2) * 50, y = 250 - Math.floor(k / 4) * 70;
    p.poly([[x - 60, y - 30], [x + 60, y - 34], [x + 62, y + 30], [x - 58, y + 34]], k % 2 ? "#8fbf7a" : "#a9d48e", 6);
    p.stroke([[x - 10, y - 32], [x - 10, y + 32]], 14, "#e8c45a"); p.ell(x + 30, y, 14, 14, "#5f8f4a", 3);
  }
};
const caseDraw = (p: Pen) => { // 512 x 380: the open suitcase full of money
  p.poly([[30, 30], [482, 30], [470, 170], [42, 170]], "#6a4426", 7);
  p.poly([[54, 46], [458, 46], [450, 160], [62, 160]], "#3a2618", 4);
  p.poly([[20, 180], [492, 180], [482, 360], [30, 360]], "#8a5a34", 7);
  for (let k = 0; k < 10; k++) {
    const x = 80 + (k % 5) * 88, y = 215 + Math.floor(k / 5) * 60 + (k % 2) * 6;
    p.poly([[x - 44, y - 24], [x + 44, y - 26], [x + 45, y + 24], [x - 43, y + 26]], k % 2 ? "#8fbf7a" : "#a9d48e", 5);
    p.stroke([[x - 6, y - 25], [x - 6, y + 25]], 10, "#e8c45a");
  }
};
/** 1024 x 1360: the death certificate; `ring` 0..1 draws the red circle round the profession */
const certDraw = (ring: number) => (p: Pen) => {
  paperBg(p, 1024, 1360, "#f1ead2");
  p.stroke([[30, 30], [994, 30], [994, 1330], [30, 1330], [30, 30]], 6, "#6a5a3a");
  text(p, "CERTIFICADO", 512, 120, 88, "#2a2630", 900);
  text(p, "DE DEFUNCIÓN", 512, 210, 70, "#2a2630", 900);
  p.stroke([[120, 270], [904, 270]], 4, "#6a5a3a");
  const row = (y: number, k: string, v: string, big = false) => {
    text(p, k, 90, y, 40, "#6a5a3a", 700, "Georgia, serif", "left");
    text(p, v, big ? 512 : 470, y + (big ? 90 : 0), big ? 92 : 50, "#1f2a6a", 700, "'Comic Sans MS', 'Segoe Print', cursive", big ? "center" : "left");
    p.stroke([[big ? 120 : 460, y + (big ? 140 : 30)], [934, y + (big ? 140 : 30)]], 2, "#b9ae94");
  };
  row(360, "Nombre:", "Victor Lustig");
  row(470, "Fecha:", "11 / 03 / 1947");
  row(580, "Lugar:", "Prisión federal, Missouri");
  row(720, "Profesión:", "vendedor aprendiz", true);
  for (let i = 0; i < 5; i++) p.stroke([[90, 1000 + i * 50], [934 - (i % 2) * 120, 1000 + i * 50]], 4, "#cfc5ad");
  if (ring > 0) {
    const n = Math.max(2, Math.round(60 * ring)), pts: [number, number][] = [];
    for (let i = 0; i <= n; i++) { const a = -2.6 + (i / 60) * Math.PI * 2.15; pts.push([512 + 440 * Math.cos(a), 812 + 120 * Math.sin(a) + i * 0.5]); }
    p.stroke(pts, 14, "#d8262c");
  }
};
const hausFacade = (key: string, nWin: number, police = false) => ctex("haus" + key, 1024, 1536, (g, r) => {
  // a Haussmann front, 12 x 18 m: ashlar, shop floor, 5 floors of tall windows, iron balconies on floors 2 and 5
  g.fillStyle = police ? "#ddd3bd" : ["#e6dcc6", "#e9e0cc", "#dfd3ba"][key.length % 3]; g.fillRect(0, 0, 1024, 1536);
  g.strokeStyle = "rgba(120,100,80,0.35)"; g.lineWidth = 2;
  for (let y = 0; y < 1536; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  const fw = 1024 / nWin;
  const floorY = [1280, 1010, 780, 560, 350, 150];
  for (let fl = 0; fl < 6; fl++) for (let i = 0; i < nWin; i++) {
    const cx = fw * (i + 0.5), y = floorY[fl];
    if (fl === 0) { // shop floor / police door
      if (police && i === Math.floor(nWin / 2)) {
        g.fillStyle = "#3a2a22"; g.fillRect(cx - 64, y - 70, 128, 326); g.fillStyle = "#5a3e2e"; g.fillRect(cx - 56, y - 62, 54, 318); g.fillRect(cx + 2, y - 62, 54, 318);
        g.fillStyle = "#1f2a4a"; g.fillRect(cx - 230, y - 150, 460, 64); g.fillStyle = "#f1efe6"; g.font = "900 44px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("POLICE", cx, y - 118);
        continue;
      }
      g.fillStyle = police ? "#4a5468" : ["#2f5f4a", "#7a2430", "#2f3f6a"][(i + key.length) % 3]; g.fillRect(cx - fw * 0.38, y - 60, fw * 0.76, 316);
      g.fillStyle = "#cfe0ea"; g.fillRect(cx - fw * 0.32, y - 40, fw * 0.64, 200);
      g.fillStyle = "rgba(255,255,255,0.4)"; g.fillRect(cx - fw * 0.3, y - 36, fw * 0.12, 190);
      continue;
    }
    const ww = fw * 0.42, wh = fl === 5 ? 120 : 170;
    g.fillStyle = "#cbbf9f"; g.fillRect(cx - ww / 2 - 10, y - wh / 2 - 14, ww + 20, wh + 28);
    g.fillStyle = r() < 0.2 ? "#e9d9a8" : "#5a6e86"; g.fillRect(cx - ww / 2, y - wh / 2, ww, wh);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(cx - ww / 2 + 4, y - wh / 2 + 4, ww * 0.25, wh - 8);
    g.strokeStyle = "#f4efe2"; g.lineWidth = 6; g.beginPath(); g.moveTo(cx, y - wh / 2); g.lineTo(cx, y + wh / 2); g.moveTo(cx - ww / 2, y - wh / 6); g.lineTo(cx + ww / 2, y - wh / 6); g.stroke();
    if (fl === 2 || fl === 5) { g.fillStyle = "#1f1b22"; g.fillRect(fl === 2 ? 0 : cx - ww / 2 - 14, y + wh / 2 - 6, fl === 2 ? 1024 : ww + 28, 10);
      for (let x = (fl === 2 ? 0 : cx - ww / 2 - 14); x < (fl === 2 ? 1024 : cx + ww / 2 + 14); x += 12) g.fillRect(x, y + wh / 2 - 46, 3, 44); g.fillRect(fl === 2 ? 0 : cx - ww / 2 - 14, y + wh / 2 - 48, fl === 2 ? 1024 : ww + 28, 5); }
  }
  g.fillStyle = "#cbbf9f"; g.fillRect(0, 1180, 1024, 22); g.fillRect(0, 40, 1024, 26);
});
const lattice = () => ctex("lattice", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "#8a5a3c"; g.lineCap = "square";
  g.lineWidth = 26; g.strokeRect(13, 13, 230, 230);
  g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 256); g.moveTo(256, 0); g.lineTo(0, 256); g.stroke();
  g.strokeStyle = "#2a1a14"; g.lineWidth = 3; g.strokeRect(26, 26, 204, 204);
});
const wallpaper = (key: string, base: string, motif: string, windows = false) => ctex("wp" + key, 1024, 1024, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 128) for (let x = 0; x < 1024; x += 128) {
    const ox = (y / 128) % 2 ? 64 : 0;
    g.fillStyle = motif; g.beginPath(); g.ellipse(x + ox + 64, y + 64, 18, 30, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x + ox + 64, y + 64, 34, 8, 0, 0, 7); g.fill();
  }
  g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 900, 1024, 124); g.fillStyle = motif; g.fillRect(0, 892, 1024, 10);
  if (windows) for (const x of [160, 640]) {
    g.fillStyle = "#e9d9a0"; g.fillRect(x - 10, 150, 244, 600);
    g.fillStyle = "#fff6dc"; g.fillRect(x, 160, 224, 580);
    g.strokeStyle = "#e9d9a0"; g.lineWidth = 10; g.beginPath(); g.moveTo(x + 112, 160); g.lineTo(x + 112, 740); for (let k = 1; k < 4; k++) { g.moveTo(x, 160 + k * 145); g.lineTo(x + 224, 160 + k * 145); } g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = "#8a1f2a"; g.beginPath(); g.moveTo(x + 112 + s * 150, 120); g.lineTo(x + 112 + s * 60, 120); g.quadraticCurveTo(x + 112 + s * 120, 450, x + 112 + s * 100, 780); g.lineTo(x + 112 + s * 160, 780); g.fill();
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x + 112 + s * 140 - 6, 130, 12, 640); }
    g.fillStyle = "#6a1520"; g.fillRect(x - 50, 100, 324, 40);
  }
  void r;
});
const nightView = () => ctex("nightView", 1024, 256, (g, r) => {
  g.fillStyle = "#0e1838"; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#1c2c58"; g.beginPath(); g.moveTo(0, 150); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, 140 - 30 * Math.sin(x * 0.012) - 20 * Math.sin(x * 0.037)); g.lineTo(1024, 256); g.lineTo(0, 256); g.fill();
  for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? "#ffd27a" : "#ffe9b0"; g.fillRect(r() * 1024, 150 + r() * 70, 6, 5); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(r() * 1024, r() * 100, 2, 2); }
  g.fillStyle = "#070c1e"; for (let x = 0; x < 1024; x += 90 + Math.floor(r() * 60)) g.fillRect(x, 0, 8, 256);
});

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
  private moon: THREE.Mesh;
  private view: THREE.Texture;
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
      const a = (i / 26) * Math.PI * 2 + hh(i, 20), d = 900 + hh(i, 21) * 500, w = 170 + hh(i, 23) * 150;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 160 + hh(i, 22) * 300, 100 + Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.45), fog: false }));
    this.moon.layers.set(NOINK); R.add(this.moon);
    const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, cast = true) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; R.add(b); return b;
    };
    const plane = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); p.position.set(x, y, z); p.receiveShadow = true; R.add(p); return p;
    };
    const wall = (w: number, h: number, m: THREE.Material, x: number, z: number, ry: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, h / 2, z); p.rotation.y = ry; p.receiveShadow = true; R.add(p); return p;
    };

    // ======== the avenue and the Champ de Mars ========
    const gravel = ctex("gravel", 512, 512, (g, r) => { g.fillStyle = "#d9c9a2"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3000; i++) { g.fillStyle = ["#c9b78e", "#e8dbb9", "#b9a780"][i % 3]; g.fillRect(r() * 512, r() * 512, 3, 3); } });
    const lawn = ctex("lawn", 512, 512, (g, r) => { g.fillStyle = "#7fae4e"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1800; i++) { g.strokeStyle = r() < 0.5 ? "#6a9a40" : "#93c060"; g.lineWidth = 2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 8); g.stroke(); } });
    plane(1600, 1600, lam({ map: rep(gravel, 300, 300) }), 0, -0.01, 200);
    for (const s of [-1, 1]) plane(46, 300, lam({ map: rep(lawn, 12, 70) }), s * 42, 0.005, 230);
    plane(14, 150, lam({ map: rep(cobbleHD(), 14 / 8, 150 / 8) }), 0, 0.01, -5);
    const walk = stoneHD("pave", ["#d8d0c0", "#cfc6b4", "#e0d8c8", "#c8bfae"], "#a69c8a");
    for (const s of [-1, 1]) { plane(5, 150, lam({ map: rep(walk, 5 / 2, 150 / 2) }), s * 9.5, 0.03, -5); box(0.25, 0.14, 150, lam({ color: "#bdb4a2" }), s * 7.1, 0.07, -5, false); }
    // building fronts, 12 m wide, both sides from z -76 to 60
    const stoneM = lam({ color: "#d9cfb8" }), slateM = lam({ map: rep(roofHD("#5a6070", true), 3, 1) }), chimM = lam({ color: "#b9714e" });
    for (const s of [-1, 1]) for (let k = 0; k < 11; k++) {
      const zc = -70 + k * 12.4, police = s === 1 && Math.abs(zc - POLICE.z) < 6.5;
      // a neighbour that overlaps the moved police block is trimmed, or the two fronts z-fight (flicker)
      let z0 = zc - 6.1, z1 = zc + 6.1;
      if (s === 1 && !police) { const p0 = POLICE.z - 6.1, p1 = POLICE.z + 6.1; if (z1 > p0 && z0 < p1) { if (zc > POLICE.z) z0 = p1; else z1 = p0; } }
      if (z1 - z0 < 0.5) continue;
      const z = police ? POLICE.z : (z0 + z1) / 2, dz = police ? 12.2 : z1 - z0, h = 18 + hh(k, s + 9) * 3, fac = lam({ map: hausFacade((police ? "P" : "") + k + (s > 0 ? "e" : "w"), 4, police) });
      const mats = [stoneM, stoneM, stoneM, stoneM, stoneM, stoneM];
      mats[s > 0 ? 1 : 0] = fac; // street face (-x for the east side, +x for the west side)
      box(12, h, dz, mats, s * 18, h / 2, z, false);
      const roofB = box(10.6, 3.6, Math.max(0.5, dz - 0.8), slateM, s * 18.4, h + 1.8, z, false); roofB.scale.set(1, 1, 1);
      if (dz > 8) { box(1.2, 2, 0.8, chimM, s * 20, h + 4, z + 3, false); for (let d = -1; d <= 1; d += 2) box(1.1, 1.3, 1.2, slateM, s * 12.9, h + 1.4, z + d * 3, false); } // dormers
    }
    // the café: awning, table and chairs; a green newspaper kiosk
    const awn = ctex("awning", 256, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4efe2" : "#b8262c"; g.fillRect(i * 32, 0, 32, 256); } });
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), lam({ map: aw0(awn), side: THREE.DoubleSide })); aw.position.set(-11.0, 3.4, KIOSK.z - 2.5); aw.rotation.set(0, Math.PI / 2, 0); aw.rotateX(-0.55); R.add(aw);
    function aw0(t: THREE.Texture) { return rep(t, 4, 1); }
    const ironM = lam({ color: "#2a2a30" }), woodM = lam({ color: "#7a4e2e" }), clothM = lam({ color: "#f4f1ea" });
    for (const [tx, tz] of [[-10.3, KIOSK.z - 3.2], [-10.4, KIOSK.z - 6.2]]) {
      box(0.06, 0.72, 0.06, ironM, tx, 0.36, tz); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 24), lam({ color: "#e9e4d6" })); top.position.set(tx, 0.74, tz); top.castShadow = true; R.add(top);
      for (const d of [-0.6, 0.6]) { box(0.42, 0.05, 0.42, woodM, tx, 0.46, tz + d); box(0.42, 0.45, 0.05, woodM, tx, 0.7, tz + d * 1.45); }
    }
    const kioskM = lam({ color: "#2f5f4a" });
    box(1.6, 2.2, 1.6, kioskM, KIOSK.x - 1.9, 1.1, KIOSK.z + 2.6); const kr = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.8, 8), kioskM); kr.position.set(KIOSK.x - 1.9, 2.6, KIOSK.z + 2.6); kr.castShadow = true; R.add(kr);
    const mags = ctex("mags", 256, 256, (g, r) => { g.fillStyle = "#2f5f4a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 12; i++) { g.fillStyle = ["#e8c45a", "#c0353a", "#f4efe2", "#2f6fae"][i % 4]; g.fillRect(10 + (i % 4) * 62, 20 + Math.floor(i / 4) * 78, 52, 70); g.fillStyle = "#2a2630"; g.fillRect(16 + (i % 4) * 62, 30 + Math.floor(i / 4) * 78, 40, 6); } void r; });
    const mg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), lam({ map: mags })); mg.position.set(KIOSK.x - 1.9, 1.2, KIOSK.z + 1.79); mg.rotation.y = Math.PI; R.add(mg);
    mg.rotation.y = 0; mg.position.z = KIOSK.z + 1.79;
    // plane trees and lamp posts along the avenue
    const trunkM = lam({ color: "#8a7a62" }), leafM = [lam({ color: "#5f8f3a" }), lam({ color: "#6f9a44" }), lam({ color: "#557f34" })];
    const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.5, 0.9) });
    for (const s of [-1, 1]) for (let k = 0; k < 16; k++) {
      const z = -74 + k * 9 + (s > 0 ? 4 : 0), x = s * 8.2;
      if ((s < 0 && Math.abs(z - KIOSK.z) < 6) || (s > 0 && Math.abs(z - POLICE.z) < 5) || (Math.abs(z - LUSTIG_ST.z) < 5)) continue;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 4, 8), trunkM); tr.position.set(x, 2, z); tr.castShadow = true; R.add(tr);
      for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.7 - j * 0.25, 14, 10), leafM[(k + j) % 3]); b.position.set(x + (j - 1) * 0.9, 4.8 + (j % 2) * 0.7, z + (hh(k, j) - 0.5)); b.scale.y = 0.8; b.castShadow = true; R.add(b); }
      const lz = z + 4.5, lx = s * 7.4;
      box(0.1, 3.6, 0.1, ironM, lx, 1.8, lz); const lan = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lampM); lan.position.set(lx, 3.75, lz); lan.layers.set(NOINK); R.add(lan);
    }
    // the police lantern by the door
    const blueM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.8, 2.0) });
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), blueM); bl.position.set(POLICE.x - 0.3, 3.4, POLICE.z - 1.8); bl.layers.set(NOINK); R.add(bl);
    box(0.5, 0.08, 0.08, ironM, POLICE.x - 0.25, 3.7, POLICE.z - 1.8);
    // the tower: four lattice legs to the first platform, a lattice frustum to the second, the long shaft to the top
    const latM = (rx: number, ry: number) => lam({ map: rep(lattice(), rx, ry), alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffffff" });
    const T = new THREE.Group(); T.position.set(TOWER.x, 0, TOWER.z); R.add(T);
    const frustum = (r0: number, r1: number, y0: number, y1: number, m: THREE.Material) => {
      const g = new THREE.CylinderGeometry(r1 * Math.SQRT2, r0 * Math.SQRT2, y1 - y0, 4, 1, true).rotateY(Math.PI / 4);
      const k = new THREE.Mesh(g, m); k.position.y = (y0 + y1) / 2; k.castShadow = true; T.add(k); return k;
    };
    const solidM = lam({ color: "#8a5a3c" });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = V(sx * 50, 0, sz * 50), b = V(sx * 24, 58, sz * 24), d = b.clone().sub(a), len = d.length();
      const g = new THREE.CylinderGeometry(6 * Math.SQRT2, 12 * Math.SQRT2, len, 4, 1, true).rotateY(Math.PI / 4);
      const leg = new THREE.Mesh(g, latM(3, 8)); leg.position.copy(a).add(b).multiplyScalar(0.5);
      leg.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); leg.castShadow = true; T.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 22), lam({ color: "#cdbf9f" })); foot.position.set(sx * 50, 2, sz * 50); foot.receiveShadow = true; T.add(foot);
    }
    // the big arches under the first floor
    for (let i = 0; i < 4; i++) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(31, 1.3, 6, 40, Math.PI), solidM);
      arc.position.set(0, 18, 0); arc.rotation.y = (i * Math.PI) / 2; arc.translateZ(37); arc.scale.y = 1.05; T.add(arc);
    }
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(66, 6, 66), [latM(10, 1), latM(10, 1), solidM, solidM, latM(10, 1), latM(10, 1)]); p1.position.y = 61; p1.castShadow = true; T.add(p1);
    frustum(21, 11, 64, 115, latM(4, 10));
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(30, 4, 30), [latM(5, 1), latM(5, 1), solidM, solidM, latM(5, 1), latM(5, 1)]); p2.position.y = 117; T.add(p2);
    frustum(10, 3.2, 119, 274, latM(2, 30));
    const cab = new THREE.Mesh(new THREE.BoxGeometry(8, 9, 8), solidM); cab.position.y = 279; T.add(cab);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.2, 22, 8), solidM); ant.position.y = 294; T.add(ant);
    // the city around: low blocks with slate roofs (kept off the Champ de Mars and the avenue)
    const cityM = [lam({ color: "#e2d8c2" }), lam({ color: "#d6cbb2" }), lam({ color: "#ebe2cf" })];
    for (let k = 0; k < 170; k++) {
      const x = (hh(k, 60) - 0.5) * 900, z = -320 + hh(k, 61) * 900;
      if (Math.abs(x) < 70 && z > -90 && z < 400) continue;
      const w = 18 + hh(k, 62) * 20, d = 18 + hh(k, 63) * 20, h = 14 + hh(k, 64) * 10;
      box(w, h, d, cityM[k % 3], x, h / 2, z, false); box(w * 0.9, 3, d * 0.9, slateM, x, h + 1.5, z, false);
    }

    // ======== the office (x 200) ========
    const OX = 200, floorM = (k: string) => lam({ map: rep(planksHD(), 1.5, 1.5), color: k });
    plane(6, 8, floorM("#ffffff"), OX, 0.002, 0);
    const offWall = lam({ map: rep(wallpaper("off", "#3f5a44", "#55745a"), 2, 1.4) });
    wall(6, 4.2, offWall, OX, 2.4, Math.PI); wall(6, 4.2, offWall, OX - 2.6, 0, Math.PI / 2); wall(6, 4.2, offWall, OX + 2.6, 0, -Math.PI / 2);
    box(1.8, 0.06, 0.9, woodM, DESK.x - 0.05, 0.76, DESK.z, true);
    box(1.7, 0.72, 0.06, lam({ color: "#5a3a22" }), DESK.x - 0.05, 0.37, DESK.z - 0.42, false);
    for (const dx of [-0.84, 0.74]) box(0.08, 0.74, 0.84, lam({ color: "#5a3a22" }), DESK.x + dx, 0.37, DESK.z, false);
    const lampG = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8), lam({ color: "#c9a24a" })); lampG.position.set(DESK.x + 0.6, 0.99, DESK.z + 0.25); R.add(lampG);
    const shadeL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.12, 16, 1, true), lam({ color: "#2f7a4a", side: THREE.DoubleSide })); shadeL.position.set(DESK.x + 0.6, 1.2, DESK.z + 0.25); R.add(shadeL);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.9, 1.2) })); bulb.position.set(DESK.x + 0.6, 1.14, DESK.z + 0.25); bulb.layers.set(NOINK); R.add(bulb);
    // printing press and shelves
    box(1.0, 1.3, 0.8, lam({ color: "#2e3036" }), OX + 1.9, 0.65, 1.7); const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.1, 16).rotateZ(Math.PI / 2), lam({ color: "#8d949c" })); roll.position.set(OX + 1.9, 1.42, 1.6); roll.castShadow = true; R.add(roll);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 8, 24), lam({ color: "#5a5e66" })); wheel.position.set(OX + 2.45, 0.9, 1.6); wheel.rotation.y = Math.PI / 2; R.add(wheel);
    for (let k = 0; k < 3; k++) {
      box(1.6, 0.05, 0.35, woodM, OX - 1.6, 1.3 + k * 0.55, 2.2, false);
      for (let j = 0; j < 7; j++) box(0.09, 0.32 + hh(j, k) * 0.12, 0.25, lam({ color: ["#7a2430", "#2f3f6a", "#5a6a3a", "#c9a24a"][(j + k) % 4] }), OX - 2.25 + j * 0.2, 1.48 + k * 0.55, 2.2, false);
    }
    // stacks of paper on the floor by the press
    for (let k = 0; k < 3; k++) box(0.5, 0.25 + k * 0.08, 0.35, lam({ color: "#efe8d6" }), OX + 1.1 + k * 0.1, 0.13 + k * 0.04, 2.0 - k * 0.4, true);

    // ======== the hotel salon (x 400) ========
    const HX = 400;
    plane(16, 12, lam({ map: rep(planksHD(), 4, 3), color: "#d8b48a" }), HX, 0.002, 0);
    const carpet = ctex("carpet", 512, 256, (g) => { g.fillStyle = "#7a1f2a"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#d9b45a"; g.lineWidth = 8; g.strokeRect(14, 14, 484, 228); g.lineWidth = 3; g.strokeRect(30, 30, 452, 196); for (let i = 0; i < 6; i++) { g.fillStyle = "#a83a3a"; g.beginPath(); g.ellipse(64 + i * 77, 128, 26, 40, 0, 0, 7); g.fill(); } });
    plane(9, 3.6, lam({ map: carpet }), HX, 0.006, 0);
    const salon = lam({ map: rep(wallpaper("salon", "#9a3a2e", "#c9a24a", true), 3, 1) }), salonS = lam({ map: rep(wallpaper("salonS", "#9a3a2e", "#c9a24a"), 2, 1) });
    wall(14, 6, salon, HX, 3.2, Math.PI); wall(9, 6, salonS, HX - 6.5, -1.3, Math.PI / 2); wall(9, 6, salonS, HX + 6.5, -1.3, -Math.PI / 2);
    // panelled wainscot and gilt pilasters
    for (let k = -3; k <= 3; k++) box(0.25, 6, 0.12, lam({ color: "#d9b45a" }), HX + k * 2.1, 3, 3.12, false);
    box(14, 0.3, 0.16, lam({ color: "#d9b45a" }), HX, 5.0, 3.1, false);
    // the long table with a white cloth, plates, glasses, candelabra
    box(6.9, 0.06, 1.2, clothM, HX, 0.76, 0);
    box(6.9, 0.55, 0.02, clothM, HX, 0.5, -0.6, false); box(6.9, 0.55, 0.02, clothM, HX, 0.5, 0.6, false);
    for (const dx of [-3.4, 3.4]) box(0.02, 0.55, 1.2, clothM, HX + dx, 0.5, 0, false);
    const plateM = lam({ color: "#ffffff" }), glassM = lam({ color: "#cfe6ef" }), goldM = lam({ color: "#e0b84a" });
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
      const x = HX - 2.8 + k * 1.15, z = s * 0.32;
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.015, 20), plateM); pl.position.set(x, 0.8, z); R.add(pl);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.14, 10), glassM); gl.position.set(x + 0.2, 0.86, z); R.add(gl);
    }
    for (const dx of [-1.6, 1.6]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.45, 10), goldM); st.position.set(HX + dx, 1.0, 0); st.castShadow = true; R.add(st);
      for (const s of [-1, 0, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), clothM); c.position.set(HX + dx + s * 0.14, 1.28, 0); R.add(c);
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.6) })); fl.position.set(HX + dx + s * 0.14, 1.38, 0); fl.layers.set(NOINK); R.add(fl); }
    }
    // chandelier
    const ch = new THREE.Group(); ch.position.set(HX, 3.4, 0.4); R.add(ch);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.0, 6), goldM); chain.position.y = 1.2; ch.add(chain);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.05, 8, 40), goldM); ring.rotation.x = Math.PI / 2; ch.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 32), goldM); ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.3; ch.add(ring2);
    const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.3) });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 0.7 : 0.42, y = k % 2 ? 0.08 : -0.22;
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glowM); g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.layers.set(NOINK); ch.add(g);
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), glassM); drop.position.set(Math.cos(a) * r, y - 0.16, Math.sin(a) * r); ch.add(drop); }
    // chairs behind the dealers
    for (const d of DEALERS) { box(0.5, 1.1, 0.06, lam({ color: "#5a2a1a" }), d.x, 0.95, 1.45, true); box(0.5, 0.06, 0.5, lam({ color: "#9a2a30" }), d.x, 0.47, 1.2, false); }

    // ======== the night train compartment (x 600) ========
    const TX = 600;
    const panel = lam({ map: rep(ctex("panel", 512, 512, (g) => { g.fillStyle = "#6a3a22"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#4a2614"; g.lineWidth = 10; for (let i = 0; i < 4; i++) g.strokeRect(14 + (i % 2) * 256, 14 + Math.floor(i / 2) * 256, 228, 228); g.strokeStyle = "rgba(255,220,180,0.15)"; g.lineWidth = 3; for (let y = 0; y < 512; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + 6); g.stroke(); } }), 3, 2) });
    plane(4, 4, lam({ color: "#4a3a3a" }), TX, 0.002, 0);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), panel); back.position.set(TX, 1.5, 1.32); back.rotation.y = Math.PI; R.add(back);
    // window: a hole in the back panel = four panel strips around a scrolling night view
    back.visible = false;
    const strip = (w: number, h: number, x: number, y: number) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), panel); s.position.set(TX + x, y, 1.32); s.rotation.y = Math.PI; s.receiveShadow = true; R.add(s); };
    strip(4, 1.0, 0, 0.5); strip(4, 1.05, 0, 2.475); strip(0.9, 0.95, -1.55, 1.475); strip(0.9, 0.95, 1.55, 1.475);
    this.view = rep(nightView(), 1, 1);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.95), new THREE.MeshBasicMaterial({ map: this.view })); win.position.set(TX, 1.475, 1.36); win.rotation.y = Math.PI; win.layers.set(NOINK); R.add(win);
    box(2.3, 0.06, 0.12, lam({ color: "#c9a24a" }), TX, 1.0, 1.3, false); box(2.3, 0.06, 0.12, lam({ color: "#c9a24a" }), TX, 1.95, 1.3, false);
    const seatM = lam({ color: "#2f4a6a" });
    box(3.2, 0.45, 0.62, seatM, TX - 0.2, 0.225, 0.92); box(3.2, 0.62, 0.12, seatM, TX - 0.2, 0.76, 1.22);
    for (const dx of [-1.9, 1.7]) box(0.1, 1.5, 0.9, panel, TX + dx, 0.75, 0.85, false);
    box(1.3, 0.04, 0.3, lam({ color: "#c9a24a" }), TX - 0.6, 2.25, 1.15, false); // luggage rack
    // ======== Capone's office (x 800) ========
    const CX = 800, brickM = lam({ map: rep(brick(), 3, 2), color: "#c8a89a" });
    plane(8, 8, floorM("#8a6a5a"), CX, 0.002, 0);
    wall(8, 4.5, brickM, CX, 2.4, Math.PI); wall(7, 4.5, panel, CX - 3, -1, Math.PI / 2); wall(7, 4.5, panel, CX + 3, -1, -Math.PI / 2);
    box(2.0, 0.06, 0.9, woodM, CX, 0.76, 0.6); box(1.9, 0.72, 0.06, lam({ color: "#3a2214" }), CX, 0.37, 0.18, false);
    for (const dx of [-0.95, 0.95]) box(0.08, 0.74, 0.84, lam({ color: "#3a2214" }), CX + dx, 0.37, 0.6, false);
    const lampC = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 0.13, 16, 1, true), lam({ color: "#2f7a4a", side: THREE.DoubleSide })); lampC.position.set(CX - 0.65, 1.15, 0.75); R.add(lampC);
    const bulbC = bulb.clone(); bulbC.position.set(CX - 0.65, 1.09, 0.75); R.add(bulbC);
    box(0.3, 0.12, 0.2, lam({ color: "#e9e4d6" }), CX + 0.45, 0.85, 0.75, true); // a cigar box
    const blinds = ctex("blinds", 256, 256, (g) => { g.fillStyle = "#ffd890"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#1a1410"; for (let y = 0; y < 256; y += 22) g.fillRect(0, y, 256, 12); });
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.5), new THREE.MeshBasicMaterial({ map: blinds, color: new THREE.Color(1.3, 1.2, 1.0) })); bw.position.set(CX + 1.4, 2.0, 2.38); bw.rotation.y = Math.PI; bw.layers.set(NOINK); R.add(bw);
    // ======== the cell (x 1000) ========
    const LX = 1000, cellWall = lam({ map: rep(brick(), 3, 2), color: "#a9aab4" });
    plane(8, 8, lam({ map: rep(stoneHD("cellfloor", ["#9a9aa2", "#8e8e98", "#a4a4ac", "#92929a"], "#6a6a72"), 3, 3) }), LX, 0.002, 0);
    wall(8, 4, cellWall, LX, 1.0, Math.PI); wall(6, 4, cellWall, LX - 2.4, -2, Math.PI / 2); wall(6, 4, cellWall, LX + 2.6, -2, -Math.PI / 2);
    box(2.0, 0.08, 0.8, lam({ color: "#8a8478" }), LX - 1.0, 0.45, 0.45); box(1.9, 0.12, 0.75, lam({ color: "#d9d4c6" }), LX - 1.0, 0.55, 0.45); // cot
    for (const dx of [-1.9, -0.1]) box(0.06, 0.45, 0.7, ironM, LX + dx, 0.22, 0.45, false);
    // barred window up high, moonlight
    const barsW = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.7, 1.4) })); barsW.position.set(LX - 0.6, 2.6, 0.97); barsW.rotation.y = Math.PI; barsW.layers.set(NOINK); R.add(barsW);
    for (let k = 0; k < 4; k++) box(0.04, 0.62, 0.04, ironM, LX - 0.9 + k * 0.2, 2.6, 0.94, false);
    // the cell bars in front (an open gap for the camera's dolly at x 1000.8 .. 1001.8)
    for (let k = 0; k < 30; k++) { const x = LX - 2.4 + k * 0.17; if (x > LX + 0.75 && x < LX + 1.85) continue; box(0.045, 3.2, 0.045, ironM, x, 1.6, -1.5, false); }
    box(5.2, 0.08, 0.08, ironM, LX + 0.2, 3.1, -1.5, false); box(5.2, 0.06, 0.06, ironM, LX + 0.2, 0.45, -1.5, false);
  }

  private shotSun(id: number, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad((id % 2 ? 1 : -1) * (timeOf(id) === "golden" || s.place !== "calle" ? 135 : 62)), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, S = SHOTS[id - 1], T = timeOf(id), night = T === "night", indoor = S.place !== "calle";
    const [L, K] = TIME_L[T];
    const c = camAt(id, f);
    const pos: V3 = [...c.pos], look: V3 = [...c.look];
    cam.position.set(...pos); cam.up.set(0, 1, 0); cam.lookAt(...look); if (c.roll) cam.rotateZ(THREE.MathUtils.degToRad(c.roll));
    cam.fov = c.fov; cam.near = 0.05; cam.far = 5000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...look), dist = Math.min(cam.position.distanceTo(focus), 60), sunDir = this.shotSun(id, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 140);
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
    this.fog.near = indoor ? 40 : night ? 30 : 160 + pos[1] * 3; this.fog.far = indoor ? 400 : night ? 260 : 1400 + pos[1] * 20;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.quaternion.copy(cam.quaternion); m.visible = !night; }
    this.moon.visible = night && !indoor; this.moon.position.set(cam.position.x - 260, cam.position.y + 300, cam.position.z - 700); this.moon.lookAt(cam.position);
    this.view.offset.x = (t * 0.45) % 1;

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
    type Pose = { dy?: number; noBlob?: boolean };
    const person = (who: string, o: Outfit, x: number, z: number, opts: FrontOpts, i: number, scale = 1, pose: Pose = {}) => {
      const y = pose.dy ?? 0;
      if (!visible(x, y + 1.1 * scale, z, 3.5 * scale)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2 * scale, z)) / scale, [w, h, k] = tier(d), near = d < 16;
      const o2 = { ...opts, light, seed: opts.seed ?? (i * 5 + 3) % 7 + 1, blink: near ? (opts.blink ?? lidAt(i)) : 0 };
      if (!near && !opts.expr?.startsWith("shock")) o2.expr = "neutral";
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2) });
      if (!pose.noBlob && d * scale < 60) blob(st, sunDir, x, 0, z, scale, night ? 0.6 : 1);
    };
    /** a character driven by an acting track; `opts` from the shot win over the track */
    const actor = (who: string, track: string, o: Outfit, x: number, z: number, opts: FrontOpts, i: number, pose: Pose = {}, phase = 0) => {
      const A = act(track, f, phase);
      const o2: FrontOpts = { mode: "stand", expr: A.expr, headTilt: A.headTilt, look: A.look, tilt: A.tilt, wave: opts.prop ? undefined : A.wave, raise: A.raise, ...opts };
      if (opts.expr === undefined) o2.expr = A.expr;
      person(who, o, x, z, o2, i, 1, { ...pose, dy: (pose.dy ?? 0) + A.dy });
    };
    const flatFx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0) =>
      st.fx.push({ key, cw, ch, draw, x, y, z, w, h, flat: true, rot });
    const cardFx = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, soft = false) =>
      st.fx.push({ key, cw, ch, draw, x, y, z, w, h, soft });
    const burst = (x: number, y: number, z: number, f0: number, s = 1.2, col = "#fff3b0") => {
      if (f < f0 || f >= f0 + 9) return;
      const u = (f - f0) / 9;
      cardFx(`burst|${col}|${Math.round(u * 8)}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, u, col, 10, 30, 230); }, x, y, z, s, s, true);
    };

    // ---- the avenue ----
    if (S.place === "calle") {
      // pedestrians on the sidewalks
      for (const w of WALKERS) {
        const z = w.z0 + w.dir * 1.2 * t;
        person(`walk${w.v}`, WALKER[w.v], w.x, z, { mode: "stroll", phase: gait(t + w.i * 0.17, 1.6), expr: "neutral", facing: 0 }, 300 + w.i);
      }
      if (id === 1 || id === 12) actor("lustig", "lustig", LUSTIG, LUSTIG_ST.x, LUSTIG_ST.z, { prop: id === 12 && f >= W("venderla") - 2 && f < W("otra") + 10 ? "point" : null }, 1);
      if (id === 2) actor("lustig", "lustig", LUSTIG, KIOSK.x, KIOSK.z, { prop: "news" }, 1);
      if (id === 2 && f >= EV.news) cardFx("news", 1024, 760, newsDraw, KIOSK.x, 1.17, KIOSK.z - 0.22, 0.62, 0.46);
      if (id === 11) {
        const k = smooth((f - W("Poisson", 3) + 6) / (W("policía") - W("Poisson", 3) + 6));
        const walking = k > 0.01 && k < 0.99;
        actor("poisson", "poisson", POISSON_O, 7.8 + 2.1 * k, -47 + 5.2 * k, { mode: walking ? "stroll" : "stand", phase: gait(t, 1.5) }, 2);
        actor("cop", "cop", COP_O, COP.x, COP.z, {}, 4);
      }
      if (id === 13) {
        const talk = mouthOpen(f, QUOTES.buyer);
        actor("buyer", "buyer", BUYER_O, BUYER2.x, BUYER2.z, { prop: "point", expr: talk ? "shout" : undefined }, 5);
        actor("cop", "cop", COP_O, COP.x, COP.z, {}, 4);
        // Lustig bolts past the lens, from up the avenue
        const u = clamp01((f - EV.run) / 30), z = -26 - 17 * u;
        actor("lustig", "lustig", LUSTIG, 6.0, z, { mode: "march", phase: gait(t, 3.2), lift: 110, tilt: -6 }, 1);
      }
    }
    // ---- the office ----
    if (S.place === "oficina") {
      const up = (f0: number) => f < f0 - 7 ? 0 : f < f0 ? (f - (f0 - 7)) / 7 : f < f0 + 6 ? 1 : 1 - (f - f0 - 6) / 6;
      const sl = Math.max(up(EV.slam1), up(EV.slam2)), stamps = f >= EV.slam2 ? 2 : f >= EV.slam1 ? 1 : 0;
      actor("lustig", "lustig", LUSTIG, DESK.x + 0.1, DESK.z + 0.85, { prop: f >= W("pasar") - 4 && f < W("cita") ? "paper" : null }, 1, { noBlob: true });
      flatFx(`letter|${stamps}`, 512, 680, letterDraw(stamps), 199.7, 0.795, 0.45, 0.38, 0.5, Math.PI + 0.08);
      // the stamp comes down onto the letter on each slam
      if (f >= EV.slam1 - 12 && f < EV.slam2 + 14) cardFx("stamp", 256, 384, stampDraw, 199.62, 0.94 + 0.2 * (1 - sl) ** 1.5, 0.42, 0.16, 0.24);
      // six letters fanned on the desk, popping in one by one
      for (let k = 0; k < 6; k++) if (f >= EV.letters + k * 2) {
        const s = Math.min(1, (f - EV.letters - k * 2 + 1) / 3);
        flatFx("env", 256, 170, envDraw, 199.45 + k * 0.16, 0.8 + k * 0.001, 0.2 + (k % 2) * 0.08, 0.22 * s, 0.15 * s, Math.PI - 0.3 + k * 0.12);
      }
    }
    // ---- the hotel ----
    if (S.place === "hotel") {
      DEALERS.forEach((d) => actor(`dealer${d.i}`, "dealers", DEALER[d.i], d.x, d.z, {}, 10 + d.i, { noBlob: true }, d.i % 2 ? 1 : -0.8));
      const env0 = EV.envelope, env1 = env0 + 14;
      const lProp = f >= env1 && f < EV.cash ? "envelope" : null, pProp = id === 9 && f < env0 ? "envelope" : null;
      actor("lustig", "lustig", LUSTIG, LUSTIG_H.x, LUSTIG_H.z, { prop: lProp }, 1);
      actor("poisson", "poisson", POISSON_O, POISSON.x, POISSON.z, { prop: pProp }, 2);
      if (id === 9 && f >= env0 && f < env1) {
        const u = smooth((f - env0) / 14), x = POISSON.x + 0.3 + (LUSTIG_H.x - 0.3 - POISSON.x - 0.3) * u, z = POISSON.z + (LUSTIG_H.z - 0.25 - POISSON.z) * u;
        cardFx("envelope", 256, 170, envDraw, x, 1.2 + 0.12 * Math.sin(u * Math.PI), z, 0.2, 0.13);
      }
      if (id === 9 && f >= EV.cash) {
        const s = Math.min(1, (f - EV.cash + 1) / 3) * (1 + 0.15 * Math.max(0, 1 - (f - EV.cash) / 6));
        cardFx("cash", 512, 320, cashDraw, 403.45, 0.79 + 0.14 * s, -0.25, 0.7 * s, 0.44 * s);

      }
    }
    // ---- the night train ----
    if (S.place === "tren") {
      actor("lustig", "lustig", LUSTIG, 600.3, 0.62, { mode: "sit" }, 1, { dy: 0.42, noBlob: true });
      cardFx("case", 512, 380, caseDraw, 599.45, 0.68, 0.62, 0.74, 0.55);
    }
    // ---- Capone ----
    if (S.place === "capone") {
      actor("capone", "capone", CAPONE_O, 800.05, 1.3, {}, 6, { noBlob: true });
      actor("lustig", "lustig", LUSTIG, 801.35, -0.5, { prop: f >= EV.give ? "cash" : null }, 1);
    }
    // ---- the cell ----
    if (S.place === "celda") {
      actor("lustig", "lustig", LUSTIG_OLD, 999.6, 0.5, { mode: "sit" }, 1, { dy: 0.5, noBlob: true });
      const ring = clamp01((f - EV.circle) / 16);
      cardFx(`cert|${Math.round(ring * 16)}`, 1024, 1360, certDraw(ring), 1001.3, 1.2, 0.93, 0.6, 0.8);
    }

    // ---- realise the cards ----
    let ai = 0;
    for (const p of st.places) {
      const a = this.actor(ai++), [w, h, k] = p.size, s = p.scale ?? 1;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.geometry = BODY;
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
      a.mesh.rotation.set(0, yaw, 0);
      a.mesh.scale.set(s, s, s);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    for (const p of st.fx) {
      if (!visible(p.x, p.y, p.z, Math.max(p.w, p.h))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft); e.mesh.visible = true; e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else e.mesh.quaternion.copy(cam.quaternion);
      e.mesh.scale.set(p.w, p.h, 1);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < fi; i++) this.fxs[i].bind();
    return focus;
  }
}
