// «Llovió carne»: one three.js world posed per frame (pure function of shot id + frame), same renderer as the approved
// shorts (painted sky by elevation, two-tone materials, lit character cards with contact blobs, world ink).
// Layout: the Crouch farm at the origin (Mrs. Crouch at CR by the soap kettle, the farmhouse behind at z < -6); the town
// street at x 300; the doctor's lab (a closed room) at x 500; the dead tree with the vultures at x 700.
// Cards never read flat: every character has a world front; when the camera orbits past ~24 deg off it the drawing
// turns to a 3/4 view toward the camera (or a profile for the runners), narrows a little with the angle, and the card
// leans back toward a high camera (pivot at the soles) instead of standing as a thin vertical sheet.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, FrontOpts, SKINS, fxBurst, meatDraw, INK, townsfolk } from "./toon";
import { Pool, Actor, Fx, Stage, tier, light2D, blob, BODY } from "./troop";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY, grass as grassTex, facade, planks } from "./paint";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, gait, worldF, EV, clamp01, timeOf, Time, QUOTES, mouthOpen, W,
  CR, KET, S1, S2, S3, M1, M2, MC, NB, NP, DOC, JARS, HAND, TREE, VUL, vulAt, TAKEOFF } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 46, sunCol: "#fff3e0" };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.04 };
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
const TIME_L: Record<Time, [LightPreset, WorldLook]> = {
  morning: [{ ...mixP(DAY, GOLD, 0.25), el: 30 }, mixP(DAYK, GOLDK, 0.2)],
  day: [DAY, DAYK],
  lab: [{ ...DAY, el: 60, lit: [1.66, 1.46, 1.16], shade: [0.3, 0.25, 0.28], sunCol: "#ffe2b8", sunI: 2.6 }, { ...DAYK, sat: 1.02 }],
  golden: [GOLD, GOLDK],
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lam = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
export const ground = (x: number, z: number) => { void x; void z; return 0; };
const LIGHT = -2.1;
void LIGHT;

// ---------------- cast ----------------
const CROUCH: Outfit = { jacket: "#3f6fa8", pants: "#4a3a2a", boots: "#4a3426", hat: "bonnet", dress: "#3f6fa8", apron: "#f4efe2", skin: SKINS[0] } as Outfit;
const MAN1: Outfit = { jacket: "#b5653f", pants: "#4a5a7a", boots: "#4a3426", hat: "fedora", cap: "#6a4a2a", skin: SKINS[1], beard: "#6a4a2a", belt: "#3a2618" } as Outfit;
const MAN2: Outfit = { jacket: "#6a8a4a", pants: "#3b3f52", boots: "#3a2618", hat: "cap", cap: "#8a3a2a", skin: SKINS[2], moustache: "#3a2618" } as Outfit;
const GREEN = "#a8d67a";
const NEWSBOY: Outfit = { jacket: "#8a5a3a", pants: "#4a4a5a", boots: "#3a2618", hat: "cap", cap: "#4a5a7a", skin: SKINS[1], build: "kid" } as Outfit;
const DOCTOR: Outfit = { jacket: "#2a2630", pants: "#2a2630", boots: "#1c1820", hat: "hair", hair: "#d8d4cc", skin: SKINS[0], moustache: "#d8d4cc", tie: "#8a1f2a", build: "stout" } as Outfit;
const RUNNERS = [
  { o: MAN1, dx: 0, z: 2.2, sp: 5.6 }, { o: MAN2, dx: 1.4, z: 3.4, sp: 5.4 }, { o: townsfolk(1), dx: 3.2, z: 1.2, sp: 5.0 },
  { o: townsfolk(2), dx: 4.6, z: 4.2, sp: 5.2 }, { o: townsfolk(3), dx: 6.4, z: 2.6, sp: 4.8 },
];
const ONLOOK = [{ o: townsfolk(4), x: 6.2, z: -0.8, front: -0.9 }, { o: townsfolk(5), x: 7.0, z: 0.6, front: -1.2 }, { o: townsfolk(3), x: -2.8, z: 3.4, front: 0.6 }];
const TOWNS = [{ o: townsfolk(0), x: 302.4, z: -2.5, front: -0.6, news: true }, { o: townsfolk(1), x: 297.6, z: -1.6, front: 0.5, news: false },
  { o: townsfolk(2), x: 298.4, z: -6, front: 0.2, news: true }, { o: townsfolk(5), x: 303.2, z: -7.5, front: -0.4, news: false }];

// ---------------- the meat ----------------
type Chunk = { x: z; z: number; lf: number; seed: number; i: number };
type z = number;
const near = (x: number, z: number) => [CR, KET, M1, M2, { x: MC.x, z: MC.z + 0.6 }].some((p) => Math.hypot(x - p.x, z - p.z) < 0.8);
const RAIN: Chunk[] = [];
for (let i = 0; RAIN.length < 170 && i < 900; i++) {
  const a = hh(i, 3) * Math.PI * 2, d = 1.4 + 24 * Math.sqrt(hh(i, 4)), x = Math.cos(a) * d, z = -2 + Math.sin(a) * d * 0.9;
  if (near(x, z) || (z < -5.6 && z > -13 && x > -6 && x < 4)) continue;
  RAIN.push({ x, z, lf: Math.round(EV.plaf3 + 6 + hh(i, 5) * (EV.rain1 - EV.plaf3)), seed: i % 6, i });
}
const FIRST: Chunk[] = [{ ...S1, lf: EV.plaf1, seed: 1, i: 900 }, { ...S2, lf: EV.plaf2, seed: 2, i: 901 }, { ...S3, lf: EV.plaf3, seed: 3, i: 902 }];
const MEN_CHUNK = { x: MC.x, z: MC.z + 0.7 };
const DUSK: Chunk[] = Array.from({ length: 40 }, (_, i) => {
  const a = hh(i, 13) * Math.PI * 2, d = 2 + 14 * Math.sqrt(hh(i, 14));
  return { x: Math.cos(a) * d, z: -3 + Math.sin(a) * d, lf: Math.round(EV.flockScare + 22 + hh(i, 15) * 60), seed: i % 6, i: 1000 + i };
}).filter((c) => !near(c.x, c.z));
const FALL_V = 16; // m/s

// ---------------- 2D drawings ----------------
const chunkDraw = (seed: number) => (p: Pen) => meatDraw(p, 64, 52, 36, seed, 4);
const splatDraw = (seed: number) => (p: Pen) => { // 128 x 128, flat on the ground
  const pts: [number, number][] = [];
  for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2, k = 1 + 0.3 * Math.sin(t * 4 + seed) + 0.15 * Math.sin(t * 7 + seed * 2); pts.push([64 + Math.cos(t) * 40 * k, 64 + Math.sin(t) * 40 * k]); }
  p.poly(pts, "rgba(120,20,30,0.75)", 0);
  for (let k = 0; k < 6; k++) { const a = hh(k, seed) * 6.3, d = 46 + hh(k, seed + 1) * 14; p.ell(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 5, 5, "rgba(120,20,30,0.7)", 0); }
};
/** POV insert: an open hand with a chunk the same size (384 x 384) */
const handDraw = (p: Pen) => {
  const skin = "#f5c9a0";
  p.poly([[40, 380], [70, 250], [110, 210], [190, 200], [230, 230], [214, 380]], skin, 6);
  const fingers: [number, number, number][] = [[96, 214, -0.35], [130, 200, -0.12], [164, 200, 0.08], [196, 212, 0.3]];
  for (const [x, y, a] of fingers) { const L = a === 0.3 ? 70 : 100; p.band([[x, y], [x + Math.sin(a) * L, y - Math.cos(a) * L]], skin, 28, 6, "round"); }
  p.band([[70, 260], [24, 190]], skin, 30, 6, "round");
  p.stroke([[100, 290], [180, 270]], 4, "rgba(150,90,70,0.6)");
  meatDraw(p, 290, 170, 70, 4, 6);
};
/** the newspaper (512 x 640): kind 0 «¡LLUEVE CARNE!», 1 «¿METEORITO?», 2 «¡MILAGRO!» */
const paperDraw = (kind: number) => (p: Pen) => {
  const g = p.g;
  p.poly([[16, 14], [496, 6], [504, 630], [10, 634]], "#efe6cf", 7);
  g.fillStyle = INK; g.textAlign = "center";
  g.font = "900 40px Georgia, serif"; g.fillText("LA GACETA", 256, 66);
  p.stroke([[34, 84], [478, 80]], 4); p.stroke([[34, 94], [478, 90]], 2);
  g.font = "700 20px Georgia, serif"; g.fillText("KENTUCKY · MARZO DE 1876", 256, 118);
  const head = ["¡LLUEVE CARNE!", "¿METEORITO?", "¡MILAGRO!"][kind];
  g.font = `900 ${kind ? 76 : 64}px Arial Black, Arial, sans-serif`; g.lineWidth = 6; g.strokeStyle = "#f6efd9";
  g.fillStyle = kind === 1 ? "#a0281e" : kind === 2 ? "#a0281e" : INK; g.fillText(head, 256, 200);
  // illustration box
  p.poly([[50, 230], [462, 226], [466, 470], [46, 474]], kind === 1 ? "#1f2a55" : "#a9d3f0", 5);
  if (kind === 0) for (let k = 0; k < 9; k++) meatDraw(p, 90 + ((k * 53) % 330), 270 + ((k * 71) % 170), 18, k, 3);
  if (kind === 1) {
    for (let k = 0; k < 30; k++) p.dot(60 + hh(k, 7) * 390, 240 + hh(k, 8) * 220, 2, "#fff6c8");
    p.poly([[150, 300], [380, 250], [400, 290], [200, 360]], "#ff9a3a", 0);
    p.poly([[230, 320], [380, 262], [392, 288], [260, 348]], "#ffd84a", 0);
    p.ell(170, 330, 44, 40, "#7a5a4a", 5);
    meatDraw(p, 170, 330, 26, 2, 3);
  }
  if (kind === 2) {
    for (let k = 0; k < 11; k++) { const a = Math.PI * (0.1 + 0.8 * (k / 10)); p.poly([[256, 250], [256 + Math.cos(a) * 260, 250 + Math.sin(a) * 260], [256 + Math.cos(a + 0.07) * 260, 250 + Math.sin(a + 0.07) * 260]], "rgba(255,236,150,0.9)", 0); }
    p.ell(256, 250, 70, 30, "#ffffff", 4);
    for (let k = 0; k < 5; k++) meatDraw(p, 140 + k * 60, 330 + (k % 2) * 60, 20, k, 3);
  }
  for (let c = 0; c < 2; c++) for (let r = 0; r < 6; r++) p.stroke([[54 + c * 214, 500 + r * 20], [242 + c * 214, 500 + r * 20]], 4, "#8a8478");
};
/** the three jars on the doctor's table (768 x 384); hl = the label that lights up */
const jarsDraw = (hl: number) => (p: Pen) => {
  const g = p.g, names = ["PULMÓN", "CARTÍLAGO", "MÚSCULO"], fill = ["#e88a9a", "#f0dccc", "#b8323c"];
  for (let k = 0; k < 3; k++) {
    const cx = 128 + k * 256;
    if (k === hl) p.ell(cx, 200, 128, 150, "rgba(255,226,90,0.45)", 0);
    p.poly([[cx - 80, 70], [cx + 80, 70], [cx + 86, 330], [cx - 86, 330]], "rgba(200,235,240,0.55)", 6);
    p.poly([[cx - 74, 150], [cx + 74, 150], [cx + 80, 324], [cx - 80, 324]], "rgba(240,220,140,0.55)", 0);
    if (k === 0) for (let j = 0; j < 5; j++) p.ell(cx - 40 + (j % 3) * 40, 200 + Math.floor(j / 3) * 60, 34, 26, fill[0], 4);
    if (k === 1) for (let j = 0; j < 4; j++) p.poly([[cx - 50 + j * 26, 300], [cx - 40 + j * 26, 180], [cx - 20 + j * 26, 180], [cx - 28 + j * 26, 300]], fill[1], 4);
    if (k === 2) { meatDraw(p, cx - 10, 230, 56, 5, 5); meatDraw(p, cx + 30, 290, 34, 2, 4); }
    p.poly([[cx - 90, 52], [cx + 90, 52], [cx + 90, 76], [cx - 90, 76]], "#5a4a3a", 5);
    p.poly([[cx - 76, 250], [cx + 76, 250], [cx + 76, 300], [cx - 76, 300]], k === hl ? "#fff4c0" : "#f4efe2", 4);
    g.fillStyle = INK; g.textAlign = "center"; g.font = "900 30px Arial Black, Arial, sans-serif"; g.fillText(names[k], cx, 286);
    p.arc(cx - 50, 130, 14, 50, 190, 260, 6, "rgba(255,255,255,0.7)");
  }
};
/** a turkey vulture, side view facing screen-right (512 x 384). flap -1..1 wing angle; perch = folded; mouth = vomiting */
const vultureDraw = (flap: number, perch: boolean, mouth: boolean, scared: boolean) => (p: Pen) => {
  const body = "#2a2024", wing = "#3a2c30", silver = "#a8a2a8", head = "#d8484a";
  if (perch) {
    p.stroke([[236, 300], [230, 352]], 9, "#e8b8a8"); p.stroke([[262, 300], [266, 352]], 9, "#e8b8a8");
    p.poly([[140, 250], [60, 330], [120, 300]], body, 6); // tail
    const open = scared ? 0.6 : 0;
    p.ell(240, 230, 110, 80, body, 7, 0, 360, -12);
    p.poly([[180, 180 - open * 80], [330, 200 - open * 60], [300, 290], [150, 290], [110, 250]], wing, 6);
    for (let k = 0; k < 5; k++) p.stroke([[160 + k * 30, 280], [140 + k * 28, 310]], 5, silver);
  } else {
    p.poly([[150, 200], [70, 250], [130, 236]], body, 6);
    const tipY = 190 - 150 * flap, midY = 200 - 70 * flap;
    p.poly([[200, 190], [260, midY], [330, tipY], [380, tipY + 30], [300, 215]], wing, 6);
    for (let k = 0; k < 5; k++) p.stroke([[300 + k * 14, tipY + 10 + k * 4], [320 + k * 14, tipY + 26 + k * 4]], 5, silver);
    p.ell(230, 200, 100, 48, body, 7, 0, 360, -6);
    p.poly([[180, 192], [120, midY + 8], [60, tipY + 20], [40, tipY + 50], [150, 214]], wing, 6);
    for (let k = 0; k < 5; k++) p.stroke([[60 + k * 16, tipY + 30 + k * 4], [44 + k * 16, tipY + 50 + k * 4]], 5, silver);
  }
  // neck + bald red head + ivory hooked beak
  const hx = perch ? 352 : 340, hy = perch ? 156 : 176;
  p.band([[perch ? 320 : 318, perch ? 190 : 192], [hx - 8, hy + 10]], "#3a2c30", 26, 5, "round");
  p.ell(hx, hy, 32, 26, head, 6);
  p.poly(mouth ? [[hx + 26, hy - 8], [hx + 62, hy - 2], [hx + 50, hy + 8], [hx + 28, hy + 2]] : [[hx + 24, hy - 6], [hx + 60, hy + 4], [hx + 46, hy + 14], [hx + 26, hy + 8]], "#f4ead2", 5);
  if (mouth) p.poly([[hx + 28, hy + 8], [hx + 52, hy + 16], [hx + 40, hy + 26], [hx + 26, hy + 18]], "#f4ead2", 5);
  p.dot(hx + 8, hy - 8, scared ? 8 : 6, INK);
  if (scared) p.dot(hx + 8, hy - 8, 3, "#ffffff");
};
const bangDraw = (p: Pen) => { // the scare: a yellow «!» with an ink outline (256 x 256)
  const g = p.g; g.font = "900 200px Arial Black, Arial, sans-serif"; g.textAlign = "center"; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("!", 128, 210); g.fillStyle = "#ffd23f"; g.fillText("!", 128, 210);
};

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
  private fire: THREE.Mesh;
  private smoke: { m: THREE.Mesh; x: number; y: number; z: number; j: number }[] = [];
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
      m.position.set(Math.cos(a) * d, 120 + hh(i, 22) * 260, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.45), fog: false }));
    this.moon.layers.set(NOINK); R.add(this.moon);
    // ground: spring grass everywhere, a dirt street in town
    const land = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam({ map: rep(grassTex(), 900, 900), color: "#e4f0d0" }));
    land.position.x = 400; land.receiveShadow = true; R.add(land);
    const dirtT = ctex("dirt", 512, 512, (g, r) => {
      g.fillStyle = "#b89a72"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { g.fillStyle = ["#a88a62", "#c8aa82", "#9a7c58", "#d2b890"][i % 4]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 8, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
      g.strokeStyle = "rgba(90,70,50,0.35)"; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const x = r() * 512; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 40, 512); g.stroke(); }
    });
    const dirt = lam({ map: rep(dirtT, 3, 30) });
    const street = new THREE.Mesh(new THREE.PlaneGeometry(9, 140).rotateX(-Math.PI / 2), dirt); street.position.set(300, 0.02, -20); street.receiveShadow = true; R.add(street);
    const yard = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 2, 2) })); yard.position.set(-0.4, 0.015, 0.2); yard.receiveShadow = true; R.add(yard);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 7).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 1, 4) })); path.position.set(-1, 0.012, -4.6); path.receiveShadow = true; R.add(path);

    const wood = lam({ color: "#8a5a34" }), dark = lam({ color: "#5a3a22" }), white = lam({ color: "#f0e8d8" });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, shadow = true) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; parent.add(b); return b;
    };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 10), m); c.position.set(x, y, z); c.castShadow = true; parent.add(c); return c;
    };
    // ---- the farm ----
    const clap = ctex("clap", 512, 512, (g) => {
      g.fillStyle = "#efe4cc"; g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 32) { g.fillStyle = "rgba(120,90,60,0.28)"; g.fillRect(0, y + 26, 512, 6); }
    });
    const farm = (x: number, z: number, yaw: number, wallCol: string, roofCol: string, s = 1) => {
      const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = yaw; h.scale.setScalar(s);
      box(9, 3.6, 6, lam({ map: rep(clap, 3, 2), color: wallCol }), 0, 1.8, 0, h);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 3.9, 9.6, 3, 1), lam({ color: roofCol }));
      roof.rotation.set(0, 0, Math.PI / 2); roof.rotation.order = "ZYX"; roof.scale.set(1, 1, 0.82); roof.position.set(0, 4.85, 0); roof.castShadow = true; h.add(roof);
      box(0.9, 1.8, 0.9, lam({ color: "#9a4a3a" }), 2.6, 5.6, -0.8, h);
      box(9.4, 0.18, 2.2, wood, 0, 0.35, 4.1, h);
      for (const px of [-4.4, -1.5, 1.5, 4.4]) cyl(0.08, 0.08, 2.6, white, px, 1.6, 5.0, h);
      box(9.6, 0.14, 2.5, lam({ color: roofCol }), 0, 2.95, 4.2, h).rotation.x = 0.12;
      const win = new THREE.MeshLambertMaterial({ color: "#2f4a6a" });
      for (const wx of [-3, 3]) { box(1.3, 1.3, 0.06, white, wx, 1.9, 3.02, h, false); box(1.1, 1.1, 0.08, win, wx, 1.9, 3.04, h, false); for (const s2 of [-1, 1]) box(0.38, 1.3, 0.06, lam({ color: "#3a6a4a" }), wx + s2 * 0.88, 1.9, 3.03, h, false); }
      box(1.1, 2.2, 0.08, lam({ color: "#7a3a2a" }), 0, 1.1, 3.04, h, false);
      R.add(h); return h;
    };
    farm(-1, -10, 0, "#ffffff", "#5a4a4a");
    const barn = new THREE.Group(); barn.position.set(-15, 0, -17); barn.rotation.y = 0.5;
    box(10, 6, 8, lam({ color: "#a8342c" }), 0, 3, 0, barn);
    const br = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.4, 10.4, 3, 1), lam({ color: "#4a3a3a" })); br.rotation.set(0, 0, Math.PI / 2); br.scale.set(1, 1, 0.9); br.position.set(0, 7.6, 0); barn.add(br);
    box(3, 4, 0.1, lam({ color: "#f0e8d8" }), 0, 2, 4.05, barn, false); R.add(barn);
    // fence around the yard
    const fence = (x0: number, z0: number, x1: number, z1: number) => {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.2));
      for (let k = 0; k <= n; k++) cyl(0.07, 0.08, 1.2, wood, x0 + ((x1 - x0) * k) / n, 0.6, z0 + ((z1 - z0) * k) / n);
      for (const y of [0.55, 1.0]) { const r = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0), 0.1, 0.05), wood); r.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); r.castShadow = true; R.add(r); }
    };
    fence(-12, -6, -4.5, -6); fence(3, -6, 12, -6); fence(12, -6, 12, 6); fence(-12, -6, -12, 8);
    // clothesline
    cyl(0.05, 0.05, 2.2, wood, 4, 1.1, -3.2); cyl(0.05, 0.05, 2.2, wood, 9, 1.1, -3.6);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 5.0, 4), dark); line.rotation.z = Math.PI / 2; line.rotation.y = 0.08; line.position.set(6.5, 2.1, -3.4); R.add(line);
    for (const [k, c] of ["#ffffff", "#6a8ac8", "#f0d8c8"].entries()) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.0), lam({ color: c, side: THREE.DoubleSide })); sh.position.set(4.9 + k * 1.4, 1.55, -3.3 - k * 0.04); sh.castShadow = true; R.add(sh); }
    // the soap kettle: black pot on three legs over a fire, steam
    const iron = lam({ color: "#2a2a30" });
    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), iron); pot.position.set(KET.x, 0.78, KET.z); pot.castShadow = true; R.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 24).rotateX(Math.PI / 2), iron); rim.position.set(KET.x, 0.78, KET.z); R.add(rim);
    const soap = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24).rotateX(-Math.PI / 2), lam({ color: "#d8c890" })); soap.position.set(KET.x, 0.72, KET.z); R.add(soap);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const l = cyl(0.03, 0.03, 0.9, iron, KET.x + Math.cos(a) * 0.36, 0.42, KET.z + Math.sin(a) * 0.36); l.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); }
    this.fire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.1, 0.3) }));
    this.fire.position.set(KET.x, 0.22, KET.z); this.fire.layers.set(NOINK); R.add(this.fire);
    for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#f4f0ea", transparent: true, depthWrite: false })); m.layers.set(NOINK); R.add(m); this.smoke.push({ m, x: KET.x, y: 0.55, z: KET.z, j }); }
    for (let k = 0; k < 4; k++) { const l = cyl(0.09, 0.09, 0.8, wood, KET.x - 0.9 + k * 0.05, 0.1 + (k % 2) * 0.17, KET.z - 0.6 - (k > 1 ? 0.18 : 0)); l.rotation.z = Math.PI / 2; }
    box(0.5, 0.4, 0.5, wood, KET.x - 0.2, 0.2, KET.z - 1.0); // a bucket-ish crate
    // trees, bushes, far hills
    const trunk = lam({ color: "#6b4a2e" }), leaf = [lam({ color: "#4f8a3a" }), lam({ color: "#5f9a44" }), lam({ color: "#3f7a34" })];
    const tree = (x: number, z: number, s: number, i: number) => {
      cyl(0.18 * s, 0.28 * s, 2.4 * s, trunk, x, 1.2 * s, z);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.5 * s * (1 - k * 0.15), 14, 10), leaf[(i + k) % 3]); b.position.set(x + (k - 1) * 1.0 * s, (3.0 + (k % 2) * 0.7) * s, z + (hh(i, k) - 0.5) * s); b.scale.y = 0.8; b.castShadow = true; R.add(b); }
    };
    for (let k = 0; k < 60; k++) {
      const a = hh(k, 40) * Math.PI * 2, d = 18 + hh(k, 41) * 70, x = Math.cos(a) * d, z = -4 + Math.sin(a) * d;
      if (x > 12 && x < 40 && z > -2 && z < 12) continue; // the runners' path
      tree(x, z, 0.8 + hh(k, 42) * 0.7, k);
    }
    const hillM = lam({ map: rep(grassTex(), 60, 20), color: "#cfe0b0" });
    for (const [cx, cz] of [[0, 0], [300, 0], [700, 0]]) for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + hh(k, 7), d = 380 + hh(k, 8) * 160;
      const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hillM);
      h.position.set(cx + Math.cos(a) * d, -2, cz + Math.sin(a) * d); h.scale.set(130 + hh(k, 9) * 90, 30 + hh(k, 10) * 40, 90 + hh(k, 11) * 50); R.add(h);
    }
    // ---- the town street (x 300): false-front shops on both sides, boardwalks ----
    const SHOP = ["#c8a46a", "#8a5a3a", "#6a8aa8", "#b5653f", "#e0d0b0", "#7a9a6a"];
    for (const s of [-1, 1]) for (let k = 0; k < 10; k++) {
      const z = -40 + k * 7.2, h = 4.2 + hh(k, s + 60) * 2.2, col = SHOP[(k + (s > 0 ? 3 : 0)) % 6];
      const g2 = new THREE.Group(); g2.position.set(300 + s * 8.2, 0, z); g2.rotation.y = -s * Math.PI / 2;
      const front = lam({ map: facade(`shop${s}${k}`, 6.6, h, { wall: col, shutter: "#4a3a2a", door: true }) });
      const mats = [lam({ color: col }), lam({ color: col }), lam({ color: col }), lam({ color: col }), front, lam({ color: col })];
      const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, h, 6), mats); b.position.y = h / 2; b.castShadow = true; b.receiveShadow = true; g2.add(b);
      box(6.4, 0.7, 0.08, lam({ color: "#f0e8d0" }), 0, h - 0.9, 3.05, g2, false);
      box(6.8, 0.12, 1.8, wood, 0, 0.12, 3.9, g2);
      box(6.8, 0.1, 1.9, lam({ color: "#6a4a3a" }), 0, 2.8, 3.9, g2);
      for (const px of [-3.2, 3.2]) cyl(0.06, 0.06, 2.7, wood, px, 1.4, 4.7, g2);
      R.add(g2);
    }
    // ---- the doctor's lab (x 500): a closed room ----
    const wall = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 9), lam({ color: "#8aa088", side: THREE.BackSide })); wall.position.set(500, 2, -0.5); wall.receiveShadow = true; R.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), lam({ map: rep(planks(), 3, 3), color: "#c8a070" })); floor.position.set(500, 0.02, -0.5); floor.receiveShadow = true; R.add(floor);
    box(9, 1.0, 0.06, lam({ color: "#6a4a32" }), 500, 0.5, -4.95, R, false);
    box(2.6, 0.08, 1.0, wood, 500, 0.95, -1.5); for (const [lx, lz] of [[-1.2, -0.45], [1.2, -0.45], [-1.2, 0.45], [1.2, 0.45]]) box(0.07, 0.95, 0.07, dark, 500 + lx, 0.47, -1.5 + lz);
    const brass = lam({ color: "#c9a24a" });
    cyl(0.16, 0.2, 0.06, brass, 499.4, 1.02, -1.6); cyl(0.04, 0.04, 0.45, brass, 499.4, 1.25, -1.6).rotation.z = 0.25; cyl(0.06, 0.05, 0.26, dark, 499.33, 1.48, -1.6).rotation.z = 0.25;
    for (let k = 0; k < 5; k++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 12), new THREE.MeshLambertMaterial({ color: ["#e88a9a", "#c8e0d0", "#b8323c"][k % 3], transparent: true, opacity: 0.85 })); j.position.set(500.3 + k * 0.22, 1.12, -1.7); R.add(j); }
    box(1.4, 0.06, 0.7, wood, JARS.x, 0.98, JARS.z - 0.1); for (const [lx, lz] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) box(0.06, 0.98, 0.06, dark, JARS.x + lx, 0.49, JARS.z - 0.1 + lz);
    for (let r = 0; r < 3; r++) { box(4.2, 0.06, 0.35, wood, 500, 1.6 + r * 0.6, -4.75, R, false); for (let k = 0; k < 9; k++) { const j = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), new THREE.MeshLambertMaterial({ color: ["#d8a0a8", "#c8d8c0", "#e8d8a8", "#a8c0d8"][(k + r) % 4] })); j.position.set(498.2 + k * 0.45, 1.8 + r * 0.6, -4.75); R.add(j); } }
    const winL = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.25) })); winL.position.set(495.53, 2.1, -1.2); winL.rotation.y = Math.PI / 2; winL.layers.set(NOINK); R.add(winL);
    box(2.0, 1.0, 1.0, lam({ color: "#5a3a2a" }), 503.6, 0.5, -4.2);
    // ---- the dead tree (x 700) ----
    const bark = lam({ color: "#5a4a42" });
    cyl(0.22, 0.4, 4.4, bark, TREE.x, 2.2, TREE.z);
    const branch = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number) => {
      const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), b = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, L, 8), bark);
      b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.quaternion.setFromUnitVectors(V(0, 1, 0), V(x1 - x0, y1 - y0, z1 - z0).normalize()); b.castShadow = true; R.add(b);
    };
    branch(TREE.x, 2.6, TREE.z, VUL.x + 0.9, VUL.y - 0.05, VUL.z, 0.1);
    branch(TREE.x, 3.2, TREE.z, TREE.x - 1.4, 3.75, TREE.z + 0.1, 0.09);
    branch(TREE.x, 3.9, TREE.z, TREE.x + 0.5, 4.5, TREE.z - 0.2, 0.08);
    branch(TREE.x, 4.2, TREE.z, TREE.x - 0.6, 5.2, TREE.z - 0.1, 0.07);
    for (let k = 0; k < 8; k++) { const x = TREE.x - 30 + k * 9, z = -14 - hh(k, 77) * 10; tree(x, z, 1 + hh(k, 78) * 0.5, k + 30); }
    farm(TREE.x + 16, -26, -0.4, "#f0e4d0", "#5a3a3a", 0.9);
    fence(TREE.x - 12, 3, TREE.x + 12, 3);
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
    const fw = worldF(id, f), t = fw / FPS, T = timeOf(id), night = false;
    const [L, K] = TIME_L[T];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); if (c.roll) cam.rotateZ(THREE.MathUtils.degToRad(c.roll));
    cam.fov = c.fov; cam.near = 0.15; cam.far = 5000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus), sunDir = this.shotSun(id, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 140);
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
    this.fog.near = night ? 70 : 90 + c.pos[1] * 3; this.fog.far = night ? 650 : 900 + c.pos[1] * 20;
    scene.fog = this.fog; scene.background = null;
    const farmShot = SHOTS[id - 1].place === "granja";
    for (const m of this.clouds) { m.quaternion.copy(cam.quaternion); m.visible = !farmShot; }
    this.moon.visible = false;
    for (const p of this.smoke) {
      const u = (((t / 3 + p.j / 5) % 1) + 1) % 1, r = 0.07 + u * 0.28;
      p.m.position.set(p.x + u * 0.6, p.y + 0.4 + u * 3.2, p.z - u * 0.3); p.m.scale.setScalar(r); p.m.visible = farmShot;
      (p.m.material as THREE.MeshBasicMaterial).opacity = 0.32 * smooth(u / 0.15) * (1 - smooth((u - 0.4) / 0.6));
    }
    this.fire.scale.set(1, 1 + 0.25 * Math.sin(t * 13), 1);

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
    /** a character card. front = the world yaw the character faces (0 = +z). The drawing turns toward an orbiting
     *  camera (3/4 view past ~24 deg), narrows with the angle, and the card leans back toward a high camera. */
    const person = (who: string, o: Outfit, x: number, z: number, opts: FrontOpts, i: number, front = 0, scale = 1, pose: Pose = {}) => {
      const y = pose.dy ?? 0;
      if (!visible(x, y + 1.1 * scale, z, 3.5 * scale)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2 * scale, z)) / scale, [w, h, k] = tier(d), close = d < 16;
      const az = Math.atan2(cam.position.x - x, cam.position.z - z);
      let rel = az - front; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      const turn = Math.abs(rel) > 0.42 ? (rel > 0 ? -1 : 1) : 0;
      const o2 = { ...opts, light, facing: (opts.facing ?? turn) as -1 | 0 | 1, seed: opts.seed ?? (i * 5 + 3) % 7 + 1, blink: close ? (opts.blink ?? lidAt(i)) : 0 };
      if (!close && o2.expr !== "shock" && o2.expr !== "shout") o2.expr = "neutral";
      const sx = 1 - 0.13 * smooth((Math.abs(Math.sin(rel)) - 0.3) / 0.6);
      const hzd = Math.hypot(cam.position.x - x, cam.position.z - z), el = Math.atan2(cam.position.y - (y + 1.0 * scale), Math.max(0.3, hzd));
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2), lean: -Math.max(-0.12, Math.min(0.42, el * 0.6)), sx } as never);
      if (d * scale < 60) blob(st, sunDir, x, 0, z, scale);
    };
    /** a runner in profile, moving along (dx, dz): mirrored so it always runs the right way on screen */
    const runner = (who: string, o: Outfit, x: number, z: number, dx: number, dz: number, ph: number, i: number, expr: FrontOpts["expr"]) => {
      if (!visible(x, 1.1, z, 3.5)) return;
      const d = cam.position.distanceTo(this.v.set(x, 1.2, z)), [w, h, k] = tier(d);
      const mirror = dx * right.x + dz * right.z < 0;
      const key = `${who}|run|${ph}|${expr}|${light}`;
      st.places.push({ key, x, y: 0, z, size: [w, h, k], scale: 1, draw: (p: Pen) => bodySide(p, o, { mode: "march", phase: ph, expr, light, seed: (i % 6) + 1, stride: 1.2 }), mirror, lean: 0, sx: 1 } as never);
      if (d < 60) blob(st, sunDir, x, 0, z, 1);
    };
    const A = (who: string, ph = 0, df = 0) => act(who, f - df, ph);
    const fxCard = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Record<string, unknown> = {}) =>
      st.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra } as never);

    // ---- the meat: falling (spinning billboards), landed (a lump on the ground + a flat stain) ----
    const meatOn = farmShot && (id <= 17 || id >= 28);
    const chunk = (c: Chunk, fwc: number, big = 1) => {
      const df = fwc - c.lf;
      if (df < -46) return;
      if (df < 0) { const yy = 0.08 + (-df / FPS) * FALL_V; if (visible(c.x, yy, c.z, 0.4 * big)) fxCard(`chunk|${c.seed}`, 128, 104, chunkDraw(c.seed), c.x, yy, c.z, 0.24 * big, 0.195 * big, { spin: (fwc * 0.25 + c.i) % 6.28 }); return; }
      if (!visible(c.x, 0.1, c.z, 0.5)) return;
      const sq = df < 5 ? [1.5, 0.7, 1.2, 0.9, 1.05][df] : 1;
      fxCard(`chunk|${c.seed}`, 128, 104, chunkDraw(c.seed), c.x, 0.075 * (2 - sq), c.z, 0.22 * sq, 0.18 / sq);
      fxCard(`splat|${c.seed}`, 128, 128, splatDraw(c.seed), c.x, 0.025, c.z, 0.42, 0.42, { flat: true, rot: c.i });
      if (df < 8) fxCard(`hit|${df}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, df / 8, "#e2585e", 9, 30, 220); }, c.x, 0.3, c.z, 0.9, 0.9, { soft: true });
    };
    if (meatOn) {
      for (const c of FIRST) chunk(c, fw);
      for (const c of RAIN) chunk(c, fw);
      if (id >= 28) for (const c of DUSK) chunk(c, fw);
      if (id === 2 || id === 29) { // big chunks falling right past the lens
        const S = SHOTS[id - 1], fwd = V(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize();
        for (let k = 0; k < 26; k++) {
          const lf = S.a + 10 + Math.round(hh(k, 50) * (S.b - S.a + 20)), a = (hh(k, 51) - 0.5) * 1.3, dd = 2.5 + hh(k, 52) * 7;
          const cx = c.pos[0] + fwd.x * dd * Math.cos(a) - fwd.z * dd * Math.sin(a), cz = c.pos[2] + fwd.z * dd * Math.cos(a) + fwd.x * dd * Math.sin(a);
          chunk({ x: cx, z: cz, lf: lf + (id === 2 ? 420 : 0), seed: k % 6, i: 2000 + k }, fw, 1.8);
        }
      }
      if (id <= 15 && f < EV.pick && id >= 14) fxCard(`chunk|5`, 128, 104, chunkDraw(5), MEN_CHUNK.x, 0.08, MEN_CHUNK.z, 0.24, 0.195);
    }

    // ---- Mrs. Crouch ----
    if (farmShot && id <= 13) {
      const C = A("crouch");
      const stir = f < EV.plaf1 - 2 || (id === 2);
      person("crouch", CROUCH, CR.x, CR.z, { mode: "stand", expr: id === 2 ? "shock" : C.expr, headTilt: C.headTilt, look: C.look, tilt: C.tilt, prop: stir ? "stir" : null,
        wave: !stir && f >= EV.plaf3 ? 1 : undefined }, 1, 0, 1, { dy: C.dy });
    }
    // ---- the neighbours ----
    if (id === 14) for (const [k, r] of RUNNERS.entries()) {
      const s = (f - EV.run0) / FPS, x = 19 + r.dx - r.sp * s;
      const R2 = A("runners", 1, k);
      runner(`run${k}`, r.o, x, r.z, -1, 0, gait(t + k * 0.17, 2.6), 20 + k, R2.expr);
    }
    if (farmShot && ((id >= 15 && id <= 17) || id >= 31)) {
      const M = A("men"), M2b = A("men", -1, 2);
      const green = id >= 31 && f >= EV.green;
      const meat1 = f >= EV.bite ? "meat" : f >= EV.pick ? "meatup" : null, meat2 = f >= EV.bite + 3 ? "meat" : null;
      const eat = id <= 17 || id === 31 && f < EV.green;
      person("m1", green ? { ...MAN1, skin: GREEN } : MAN1, M1.x, M1.z, { mode: "stand", expr: M.expr, headTilt: M.headTilt, look: M.look, tilt: M.tilt,
        prop: eat ? meat1 : null }, 30, -0.1, 1, { dy: M.dy });
      person("m2", green ? { ...MAN2, skin: GREEN } : MAN2, M2.x, M2.z, { mode: "stand", expr: M2b.expr, headTilt: M2b.headTilt, look: -(M2b.look ?? 0), tilt: M2b.tilt,
        prop: eat ? meat2 : null }, 31, 0.1, 1, { dy: M2b.dy });
      if (id <= 17) for (const [k, n] of ONLOOK.entries()) { const T2 = A("town", k % 2 ? 1 : -1, k); person(`on${k}`, n.o, n.x, n.z, { mode: "stand", expr: T2.expr, headTilt: T2.headTilt, look: T2.look }, 40 + k, n.front); }
    }
    // ---- town ----
    if (id >= 18 && id <= 20) {
      const N = A("news"), shout = mouthOpen(f, QUOTES.news);
      person("newsboy", NEWSBOY, NB.x, NB.z, { mode: "stand", expr: shout ? "shout" : N.expr === "shout" ? "laugh" : N.expr, headTilt: N.headTilt, look: N.look, prop: "news" }, 50, 0, 1, { dy: N.dy });
      for (const [k, n] of TOWNS.entries()) { const T2 = A("town", k % 2 ? 1 : -1, k); person(`t${k}`, n.o, n.x, n.z, { mode: "stand", expr: T2.expr, headTilt: T2.headTilt, look: T2.look, prop: n.news ? "news" : null }, 60 + k, n.front); }
      if (id >= 19) fxCard(`paper|${id - 18}`, 512, 640, paperDraw(id - 18), NP.x, NP.y, NP.z, 1.0, 1.25);
    }
    // ---- the lab ----
    if (id >= 21 && id <= 23) {
      const D = A("doc");
      person("doc", DOCTOR, DOC.x, DOC.z, { mode: "stand", expr: D.expr, headTilt: D.headTilt, look: D.look, prop: id === 21 ? "lens" : "meatup" }, 70, 0, 1, { dy: D.dy });
      const hl = f >= W("musculo") - 2 ? 2 : f >= W("cartilago") - 2 ? 1 : 0;
      fxCard(`jars|${hl}`, 768, 384, jarsDraw(hl), JARS.x, JARS.y, JARS.z, 1.4, 0.7);
    }
    // ---- the hand insert ----
    if (id === 12) fxCard("hand", 384, 384, handDraw, HAND.x, HAND.y, HAND.z, 0.5, 0.5);
    // ---- the vultures on the dead tree ----
    if (SHOTS[id - 1].place === "arbol") {
      const scared = f >= EV.scare, vom = f >= EV.vomit && f < EV.vomit + 40;
      // the others on the branches: perched, then they fly off on the scare
      for (const [k, b] of [[-1.3, 3.75, 0.1, -1], [0.45, 4.5, -0.2, 1], [-0.5, 5.2, -0.1, -1]].entries()) {
        const go = scared ? (f - EV.scare - k * 3) / FPS : -1;
        const fl = go > 0, x = TREE.x + b[0] + (fl ? b[3] * go * 5 : 0), y = b[1] + 0.32 + (fl ? go * go * 6 + go * 3 : 0);
        const flap = fl ? Math.sin(f * 1.6 + k) : 0;
        fxCard(`vul|${fl ? Math.round(flap * 4) : "p"}|${fl ? 0 : 1}|${b[3]}`, 512, 384, vultureDraw(flap, !fl, false, scared), x, y, TREE.z + b[2], 1.15, 0.86, { mirror: b[3] < 0 });
      }
      // the main one
      const fl = f > TAKEOFF, flap = fl ? Math.sin(f * 1.9) : id === 26 ? 0.4 * Math.sin(f * 0.9) : 0;
      const [x, y] = vulAt(f);
      const crouch = id === 26 && f > W("salir") - 6 ? -0.06 : 0;
      fxCard(`vulM|${fl || id === 26 ? Math.round(flap * 5) : "p"}|${fl ? 0 : 1}|${vom ? 1 : 0}|${scared ? 1 : 0}`, 512, 384, vultureDraw(flap, !fl && id !== 26, vom, scared && !fl), x, y + crouch, VUL.z, 1.3, 0.975);
      if (f >= EV.scare && f < EV.scare + 14) fxCard("bang", 256, 256, bangDraw, VUL.x + 0.2, VUL.y + 1.2 + (f - EV.scare) * 0.01, VUL.z + 0.1, 0.5, 0.5);
      // the vomit: chunks falling from the beak down to the ground, stains below
      for (let k = 0; k < 8; k++) {
        const s0 = EV.vomit + k * 3, df = f - s0;
        if (df < 0) continue;
        const tt = df / FPS, bx = VUL.x + 0.55 + k * 0.03, by = VUL.y + 0.42 - 4.9 * tt * tt - 0.6 * tt;
        if (by > 0.08) fxCard(`chunk|${k % 6}`, 128, 104, chunkDraw(k % 6), bx + tt * 0.3, by, VUL.z + 0.05, 0.15, 0.12, { spin: f * 0.3 + k });
        else { fxCard(`chunk|${k % 6}`, 128, 104, chunkDraw(k % 6), bx + 0.3 + k * 0.05, 0.05, VUL.z + 0.2 + (k % 3) * 0.1, 0.14, 0.11); fxCard(`splat|${k % 6}`, 128, 128, splatDraw(k % 6), bx + 0.3 + k * 0.05, 0.025, VUL.z + 0.2, 0.3, 0.3, { flat: true, rot: k }); }
      }
    }
    // ---- the flock over the house at dusk ----
    if (farmShot && id >= 28 && id <= 30) {
      for (let k = 0; k < 16; k++) {
        const r = 6 + hh(k, 90) * 7, a0 = hh(k, 91) * 6.28 + t * (0.35 + hh(k, 92) * 0.2), hy = 13 + hh(k, 93) * 7;
        const sc = f >= EV.flockScare ? (f - EV.flockScare) / FPS : 0;
        const x = -1 + Math.cos(a0) * r * (1 + sc * 1.4), z = -6 + Math.sin(a0) * r * (1 + sc * 1.4), y = hy + sc * sc * 3;
        const flap = Math.sin(f * (sc ? 1.8 : 0.5) + k * 1.3) * (sc ? 1 : 0.35);
        const dirx = -Math.sin(a0), dirz = Math.cos(a0), mir = dirx * right.x + dirz * right.z < 0;
        fxCard(`vulF|${Math.round(flap * 4)}|${mir ? 1 : 0}`, 512, 384, vultureDraw(flap, false, sc > 0 && k % 2 === 0, false), x, y, z, 2.0, 1.5, { mirror: mir });
      }
    }

    // ---- realise the cards ----
    let ai = 0;
    for (const p of st.places as (typeof st.places[number] & Pose)[]) {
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
