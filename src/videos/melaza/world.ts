// «La inundación de melaza»: one three.js world posed per frame (pure function of shot id + frame), same renderer as the
// approved shorts (painted sky by elevation, two-tone materials, lit character cards with contact blobs, world ink).
// Layout: the street along x at z 0 with brick fronts on the north side (front face z -6), the tank yard in the gap
// x 8..44 with the tank at (24, -26), the elevated railway along z 7, the wharf at z 12 and the harbour beyond; the
// court at x 500. The flood is a lathe around the tank axis rebuilt from (front radius, crest height, level).
import * as THREE from "three";
import { Pen, bodyFront, Outfit, FrontOpts, SKINS, fxBurst, fxPuff, INK, shade, horse } from "./toon";
import { Pool, Actor, Fx, Stage, tier, tierW, light2D, blob, BODY, WIDE } from "./troop";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY, cobble, facade, water, planks } from "./paint";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, clamp01, timeOf, Time, W, TANK, TANK_R, TANK_H, ELZ, ELY, WHARF, HOUSE, BENT, SHIP, LEAK, KID,
  SPLASH, TRAP, PULL, SNIFF, TB, waveR, waveH, floodL, runX, worldF, later } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 50, sunCol: "#fff4e4", shade: [0.44, 0.4, 0.44], lift: [0.06, 0.05, 0.06] };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.02 };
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
const GOLD: LightPreset = { ...LIGHTS.golden, el: 18, sunI: 4.4, shade: [0.3, 0.22, 0.36], lift: [0.06, 0.05, 0.1] };
const GOLDK: WorldLook = { ...LOOK.golden, sky: { c: ["#ffc88a", "#f8b080", "#e89a8a", "#a08ab8", "#5a64a8"], e: [0, 4, 10, 20, 45] } };
const COLD: LightPreset = { ...DAY, el: 14, sunI: 1.6, sunCol: "#c8d8ff", lit: [0.92, 1.0, 1.18], shade: [0.2, 0.26, 0.42], lift: [0.04, 0.06, 0.12], charTint: [0.9, 0.96, 1.08] };
const COLDK: WorldLook = { ...DAYK, sat: 0.9, sky: { c: ["#9ab0d8", "#7e98c8", "#6a7eb8", "#4e5c98", "#2e3a70"], e: [0, 4, 10, 20, 45] } };
const GREY: LightPreset = { ...DAY, el: 40, sunI: 1.3, sunCol: "#e8ecf4", lit: [1.0, 1.0, 1.04], shade: [0.34, 0.34, 0.4] };
const GREYK: WorldLook = { ...DAYK, sat: 0.72, sky: { c: ["#d4d8e0", "#c4cad6", "#b4bccc", "#a4aec2", "#949eb4"], e: [0, 4, 10, 20, 45] } };
const TIME_L: Record<Time, [LightPreset, WorldLook]> = {
  morning: [{ ...mixP(DAY, GOLD, 0.25), el: 30 }, mixP(DAYK, GOLDK, 0.2)],
  day: [DAY, DAYK],
  cold: [COLD, COLDK],
  grey: [GREY, GREYK],
  golden: [GOLD, GOLDK],
  indoor: [{ ...DAY, el: 60, sunI: 1.6, sunCol: "#ffe8c8", lit: [1.3, 1.2, 1.08], shade: [0.6, 0.52, 0.46] }, { ...DAYK, sat: 1.05 }],
};

type P2 = [number, number];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lam = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const LIGHT = -2.1;
const text = (p: Pen, s: string, x: number, y: number, size: number, col: string, stroke = 0, font = "Arial Black, Arial, sans-serif", align: CanvasTextAlign = "center") => {
  const g = p.g; g.font = `900 ${size}px ${font}`; g.textAlign = align;
  if (stroke) { g.lineWidth = stroke; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
};

// ---------------- cast ----------------
const MAN: Outfit = { jacket: "#6a5a48", pants: "#4a4038", boots: "#3a2a22", hat: "bowler", cap: "#2e2a2c", tie: "#8a2a3a", skin: SKINS[1], moustache: "#5a3a26" } as Outfit;
const SNIFFER: Outfit = { jacket: "#e8dcc0", pants: "#7a8aa0", boots: "#5a3a2a", hat: "fedora", cap: "#c8b48a", tie: "#2f6fa8", skin: SKINS[2] } as Outfit;
const BOSS: Outfit = { jacket: "#3a3a48", pants: "#2e2e3a", boots: "#1e1a1e", hat: "bowler", cap: "#1e1c22", tie: "#c8a040", skin: SKINS[0], moustache: "#3a2a22", build: "stout", stripes: "#5a5a6c" } as Outfit;
const KIDO: Outfit = { jacket: "#c25a3a", pants: "#4a5a7a", boots: "#4a3020", hat: "cap", cap: "#5a5a6a", skin: SKINS[3] } as Outfit;
const PAINTER: Outfit[] = [
  { jacket: "#e8e4da", pants: "#5a6a8a", boots: "#4a3426", hat: "cap", cap: "#e8e4da", skin: SKINS[2], apron: "#8a5a32" } as Outfit,
  { jacket: "#d8d0c0", pants: "#4a5a7a", boots: "#3a2a22", hat: "cap", cap: "#8a5a32", skin: SKINS[1], moustache: "#4a3020" } as Outfit,
];
const SAILOR = (v: number): Outfit => ({ jacket: "#f2f2f6", pants: "#f2f2f6", boots: "#1e1e24", hat: "cap", cap: "#f8f8fc", tie: "#1e3a6a", skin: SKINS[[0, 2, 3][v % 3]] } as Outfit);
const JUDGE: Outfit = { jacket: "#1e1c22", pants: "#1e1c22", boots: "#1a1618", hat: "hair", hair: "#e0ddd8", skin: SKINS[1], moustache: "#d8d4ce" } as Outfit;
const folk19 = (v: number): Outfit => {
  const coats = ["#3f5f8a", "#7a3b4a", "#4d6a3a", "#8a5a3a", "#2f5560", "#5e4a7a", "#7a6a3a"];
  const o: Outfit = { jacket: coats[v % 7], pants: "#3b3f52", boots: "#3a2a22", skin: SKINS[v % 4] };
  if (v % 3 === 1) return { ...o, hat: "hair", hair: ["#5a3b2a", "#2a2026", "#b07a40"][v % 3], dress: ["#8a5a6a", "#5a6a8a", "#6a7a5a", "#9a6a4a"][v % 4] };
  if (v % 3 === 2) return { ...o, hat: "cap", cap: ["#3a3a42", "#5a4a3a", "#2f4f5a"][v % 3] };
  return { ...o, hat: "bowler", cap: ["#2e2a2c", "#3a3436", "#4a3a2e"][v % 3], moustache: v % 2 ? "#3a2618" : undefined } as Outfit;
};
const folk50 = (v: number): Outfit => {
  const coats = ["#e8c87a", "#8ac0d8", "#e8a0a0", "#a8d0a0", "#f0e0c0", "#c0a8e0"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#5a6a8a", boots: "#5a3a2a", skin: SKINS[v % 4] };
  if (v % 2) return { ...o, hat: "hair", hair: ["#5a3b2a", "#2a2026", "#c08a4a"][v % 3], dress: ["#e07a7a", "#7ab0e0", "#e0c05a"][v % 3] };
  return { ...o, hat: "fedora", cap: ["#c8b48a", "#8a7a6a", "#e0d8c0"][v % 3] } as Outfit;
};

// ---------------- props drawn on cards ----------------
const stampDraw = (s: string, col = "#c8343a") => (p: Pen) => { // 1024 x 384
  const g = p.g; g.save(); g.translate(512, 192); g.rotate(-0.12);
  g.lineWidth = 26; g.strokeStyle = col; g.strokeRect(-460, -150, 920, 300);
  text(p, s, 0, 75, 190, col, 0); g.restore();
};
const MOL = "#6a2e10", MOL_L = "#a85a24", MOL_H = "#e0a060";
const dripDraw = (p: Pen) => { // 64 x 192
  p.poly([[26, 4], [38, 4], [40, 120], [48, 150], [32, 188], [16, 150], [24, 120]], MOL, 4);
  p.ell(28, 150, 5, 12, MOL_H, 0);
};
const dropDraw = (p: Pen) => { p.ell(32, 36, 18, 24, MOL, 4); p.ell(26, 30, 5, 7, MOL_H, 0); }; // 64 x 64
const bootDraw = (q: number) => (p: Pen) => { // 512 x 768: a boot hauled up out of the goo on stretching strands
  const lift = 120 + q * 330, g = p.g;
  // the surface
  p.poly([[0, 640], [512, 630], [512, 768], [0, 768]], MOL, 0);
  p.ell(256, 640, 200, 30, MOL_L, 0);
  // strands from the sole down to the surface, thinner as they stretch
  const sole = 640 - lift;
  for (let k = 0; k < 5; k++) {
    const x0 = 170 + k * 42, w = Math.max(5, 30 - q * 22 - Math.abs(k - 2) * 4), x1 = x0 + (k - 2) * 18;
    p.poly([[x0 - w / 2, sole + 20], [x0 + w / 2, sole + 20], [x1 + w, 642], [x1 - w, 642]], MOL, 3);
    p.stroke([[x0 + w / 4, sole + 30], [x1 + w / 3, 630]], 3, MOL_H);
  }
  // the boot, dripping
  p.poly([[150, sole + 30], [370, sole + 30], [380, sole - 30], [300, sole - 60], [290, sole - 330], [180, sole - 330], [170, sole - 60], [140, sole - 20]], "#3a2a22", 8);
  p.poly([[150, sole + 30], [370, sole + 30], [380, sole - 30], [300, sole - 60], [250, sole - 120], [170, sole - 60], [140, sole - 20]], MOL, 0);
  p.stroke([[190, sole - 100], [210, sole - 40]], 6, MOL_H);
  p.poly([[176, sole - 330], [296, sole - 330], [300, sole - 360], [172, sole - 360]], "#4a5a7a", 6);
  void g;
};
const thermoDraw = (lv: number) => (p: Pen) => { // 256 x 768
  p.poly([[70, 20], [186, 20], [186, 700], [70, 700]], "#f4f0e6", 8);
  for (let k = 0; k < 9; k++) p.stroke([[150, 80 + k * 64], [176, 80 + k * 64]], 5, INK);
  p.poly([[110, 60], [146, 60], [146, 620], [110, 620]], "#fdfdfd", 5);
  const top = 600 - lv * 520;
  p.poly([[114, top], [142, top], [142, 620], [114, 620]], "#2f6fd8", 0);
  p.ell(128, 640, 40, 40, "#2f6fd8", 6);
  text(p, "❄", 128, 160, 70, "#5aa0f0", 0);
};
const posterDraw = (p: Pen) => { // 512 x 640: «¿ANARQUISTAS?» and a cartoon bomb
  p.poly([[14, 14], [498, 10], [502, 628], [10, 630]], "#f4ead2", 9);
  text(p, "¿ANARQUISTAS?", 256, 110, 62, "#c8343a", 0);
  p.ell(240, 400, 130, 130, "#2a2a30", 10);
  p.ell(200, 350, 34, 24, "#6a6a78", 0, 0, 360, -30);
  p.poly([[300, 270], [330, 250], [346, 274], [316, 296]], "#4a4a52", 6);
  p.stroke([[336, 258], [372, 210], [410, 196]], 8, "#8a6a42");
  fxBurst(p, 0.3, "#ffd23f", 8, 10, 40);
};
const pageDraw = (yr: number) => (p: Pen) => { // 256 x 320 calendar page
  p.poly([[10, 10], [246, 8], [248, 312], [8, 310]], "#fbf8f0", 7);
  p.poly([[10, 10], [246, 8], [246, 80], [10, 80]], "#c8343a", 0);
  text(p, String(yr), 128, 220, 92, "#2a2a30", 0);
};
const smellDraw = (k: number) => (p: Pen) => { // 256 x 512 sweet wavy smell
  const g = p.g; g.lineCap = "round";
  for (let j = 0; j < 3; j++) {
    const pts: P2[] = [];
    for (let i = 0; i <= 20; i++) { const y = 500 - i * 24; pts.push([70 + j * 58 + 22 * Math.sin(i * 0.7 + k + j), y]); }
    p.stroke(pts, 18, "rgba(90,44,16,0.55)"); p.stroke(pts, 9, ["#f0b860", "#e8a050", "#f8c878"][j]);
  }
};
const heatDraw = (k: number) => (p: Pen) => { // 256 x 256 heat shimmer
  for (let j = 0; j < 3; j++) {
    const pts: P2[] = [];
    for (let i = 0; i <= 12; i++) pts.push([20 + i * 18, 70 + j * 60 + 10 * Math.sin(i * 0.9 + k + j)]);
    p.stroke(pts, 6, "rgba(255,240,210,0.7)");
  }
};
const hatDraw = (p: Pen) => { p.ell(128, 128, 110, 100, "#2e2a2c", 8); p.ell(128, 128, 62, 56, "#3e383a", 6); p.ell(110, 108, 22, 12, "#5a5458", 0); }; // 256 x 256 seen from above
const gullDraw = (k: number) => (p: Pen) => { const y = 32 + 10 * k; p.stroke([[8, y], [40, 26], [64, 40], [88, 26], [120, y]], 9, "#f4f4f8"); p.stroke([[8, y], [40, 26], [64, 40], [88, 26], [120, y]], 3, INK); };
const rollerDraw = (p: Pen) => { p.band([[60, 500], [60, 120]], "#8a6a42", 12, 4, "round"); p.poly([[10, 60], [110, 60], [110, 130], [10, 130]], MOL, 8); }; // 128 x 512
const qDraw = (p: Pen) => { text(p, "?", 64, 108, 120, "#fdf6e8", 12); };
const flakeDraw = (p: Pen) => { p.ell(16, 16, 9, 9, "#ffffff", 2); }; // 32 x 32
const breathDraw = (q: number) => (p: Pen) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, q); }; // 256 x 256

/** molasses texture: dark glossy brown with long light streaks */
const molTex = () => ctex("molasses", 512, 512, (g, r) => {
  g.fillStyle = "#7a3812"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = ["#6a2e0e", "#8a4418", "#5a2608"][i % 3]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 40 + r() * 90, 8 + r() * 18, 0, 0, 6.3); g.fill(); }
  g.lineCap = "round";
  for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512, l = 40 + r() * 120; g.strokeStyle = ["rgba(230,160,90,.55)", "rgba(250,200,130,.45)"][i % 2]; g.lineWidth = 3 + r() * 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y + 2); g.stroke(); }
});
/** the tank skin: riveted grey plates with brown drip streaks; painted brown from the bottom up to `paint` (0..1) */
const tankTex = (paint: number, drips: boolean) => ctex(`tank|${paint}|${drips}`, 1024, 512, (g, r) => {
  g.fillStyle = "#9aa0a6"; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? "#a4aab0" : "#949aa0"; g.fillRect(0, k * 73, 1024, 73); }
  g.fillStyle = "#5e646a";
  for (let k = 1; k < 7; k++) for (let x = 6; x < 1024; x += 14) { g.beginPath(); g.arc(x, k * 73, 2.6, 0, 6.3); g.fill(); }
  for (let x = 0; x < 1024; x += 128) for (let y = 4; y < 512; y += 14) { g.beginPath(); g.arc(x + 3, y, 2.4, 0, 6.3); g.fill(); }
  if (drips) {
    const rr = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    for (let k = 0; k < 46; k++) {
      const x = rr() * 1024, y0 = 73 * (1 + Math.floor(rr() * 6)), l = 60 + rr() * 200, w = 4 + rr() * 7;
      g.fillStyle = "rgba(96,44,14,0.92)"; g.beginPath(); g.moveTo(x - w / 2, y0); g.lineTo(x + w / 2, y0); g.lineTo(x + w * 0.4, y0 + l); g.arc(x, y0 + l, w * 0.6, 0, Math.PI); g.closePath(); g.fill();
    }
  }
  if (paint > 0) {
    const top = 512 * (1 - paint);
    g.fillStyle = "#6a3e22"; g.fillRect(0, top, 1024, 512 - top);
    g.fillStyle = "rgba(255,220,180,.12)"; for (let k = 0; k < 7; k++) g.fillRect(0, Math.max(top, k * 73), 1024, 3);
    g.fillStyle = "#5a3018"; for (let x = 0; x < 1024; x += 9) g.fillRect(x, top - 3 + 3 * Math.sin(x * 0.07 + r()), 9, 6);
  }
});

// ---------------- world ----------------
export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private fog = new THREE.Fog("#c8d4ec", 120, 1500);
  private clouds: THREE.Mesh[] = [];
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere(); private v = new THREE.Vector3();
  // the set pieces that move
  private tank = new THREE.Group(); private tankMat: THREE.MeshLambertMaterial; private panels: { pivot: THREE.Object3D; front: number }[] = [];
  private roof: THREE.Mesh; private tankWhole: THREE.Mesh; private yardLater = new THREE.Group();
  private wave: THREE.Mesh; private crest!: THREE.Mesh; private waveKey = ""; private flood: THREE.Mesh;
  private sea: THREE.MeshLambertMaterial; private bent = new THREE.Group(); private house = new THREE.Group();
  private train = new THREE.Group(); private ship = new THREE.Group(); private cart = new THREE.Group();
  private court = new THREE.Group(); private pipes = new THREE.Group();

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
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + hh(i, 20), d = 700 + hh(i, 21) * 600, w = 170 + hh(i, 23) * 150;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 120 + hh(i, 22) * 260, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, parent: THREE.Object3D = R, shadow = true) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; parent.add(b); return b;
    };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 12) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; parent.add(c); return c;
    };
    const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); p.position.set(x, y, z); p.receiveShadow = true; parent.add(p); return p;
    };
    const gable = (cx: number, cz: number, w: number, d: number, y0: number, rise: number, m: THREE.Material, parent: THREE.Object3D = R) => {
      const half = d / 2, L = Math.hypot(half, rise), a = Math.atan2(rise, half);
      for (const s of [-1, 1]) { const b = box(w + 0.4, 0.1, L + 0.3, m, cx, y0 + rise / 2, cz + (s * half) / 2, parent); b.rotation.x = s * a; }
      const sh = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]);
      for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); t.position.set(cx + (s * w) / 2, y0, cz); t.rotation.y = Math.PI / 2; parent.add(t); }
    };
    const dark = lam({ color: "#3a3430" }), iron = lam({ color: "#4a5058" }), wood = lam({ color: "#8a6a48" }), white = lam({ color: "#f0ece4" });

    // ---- ground: cobbled street, granite kerbs and pavements, a plain paved city beyond ----
    const pave = ctex("pave", 512, 512, (g, r) => { g.fillStyle = "#b8b0a2"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(80,70,60,.5)"; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(0, k * 64); g.lineTo(512, k * 64); g.stroke(); g.beginPath(); g.moveTo(k * 64 + (r() - 0.5) * 4, 0); g.lineTo(k * 64, 512); g.stroke(); } });
    const land = flat(3000, 1500, lam({ map: rep(pave, 900, 450), color: "#d8d0c4" }), 0, 0, WHARF - 750); void land;
    flat(240, 10, lam({ map: rep(cobble(), 120, 5), color: "#ffffff" }), 0, 0.012, 0);
    for (const z of [-5.6, 5.6]) box(240, 0.16, 1.2, lam({ map: rep(pave, 120, 1), color: "#d4ccc0" }), 0, 0.08, z, R, false);
    // ---- the north side: brick fronts (front face z -6), the gap for the tank yard x 8..44 ----
    const brickCols = ["#b5654a", "#a85a44", "#c07254", "#9a5440", "#b86a50"];
    let k = 0;
    for (const [x0, x1] of [[-110, 8], [44, 140]]) {
      for (let x = x0; x < x1 - 2; k++) {
        const w = Math.min(x1 - x, 9 + Math.round(hh(k, 1) * 5)), h = 11 + Math.round(hh(k, 2) * 3) * 2.8, cx = x + w / 2;
        const side = lam({ color: brickCols[k % 5] });
        const front = lam({ map: facade(`m${k % 6}`, w, h, { wall: brickCols[k % 5], shutter: ["#2f4f3a", "#3a3a52", "#5a3a2a"][k % 3], door: true, brick: true }), color: "#ffffff" });
        box(w, h, 10, [side, side, lam({ color: "#4a4040" }), side, front, side], cx, h / 2, -11);
        box(w + 0.3, 0.5, 0.5, lam({ color: "#e4d8c4" }), cx, h - 0.1, -5.85); // cornice
        x += w;
      }
    }
    // the south side beyond the elevated: low wharf sheds
    for (let x = -110; x < 140; x += 16) if (x < 30 || x > 70) { box(12, 4.5, 6, lam({ color: ["#8a7a62", "#7a6a5a", "#96866a"][Math.abs(x) % 3] }), x, 2.25, WHARF - 3.2); }
    // ---- the tank yard and the tank ----
    flat(36, 18, lam({ map: rep(pave, 10, 6), color: "#c0b4a4" }), 26, 0.008, -14);
    for (let x = 8.5; x < 44; x += 2.5) cyl(0.04, 0.04, 1.4, iron, x, 0.7, -6.6, R, 6);
    box(35.5, 0.04, 0.04, iron, 26, 1.3, -6.6, R, false); box(35.5, 0.04, 0.04, iron, 26, 0.7, -6.6, R, false);
    R.add(this.tank); this.tank.position.set(TANK[0], 0, TANK[2]);
    this.tankMat = lam({ map: tankTex(0, false), color: "#ffffff" });
    this.tankWhole = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 64, 1, true), this.tankMat);
    this.tankWhole.position.y = TANK_H / 2; this.tankWhole.castShadow = true; this.tankWhole.receiveShadow = true; this.tank.add(this.tankWhole);
    const panelMat = lam({ map: rep(tankTex(1, false), 1, 1), color: "#ffffff", side: THREE.DoubleSide });
    for (let j = 0; j < 8; j++) {
      const th0 = (j / 8) * Math.PI * 2, thc = th0 + Math.PI / 8;
      const pivot = new THREE.Object3D(); pivot.rotation.order = "YXZ";
      pivot.position.set(Math.sin(thc) * TANK_R, 0, Math.cos(thc) * TANK_R); pivot.rotation.y = thc;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 10, 1, true, th0, Math.PI / 4), panelMat);
      m.position.set(0, TANK_H / 2, -TANK_R); m.rotation.y = -thc; m.castShadow = true; pivot.add(m); this.tank.add(pivot);
      // how much it faces the street (+z): those swing furthest
      this.panels.push({ pivot, front: Math.max(0, Math.cos(thc)) });
    }
    this.roof = new THREE.Mesh(new THREE.ConeGeometry(TANK_R + 0.2, 2.2, 64), lam({ color: "#80868c" }));
    this.roof.position.y = TANK_H + 1.1; this.roof.castShadow = true; this.tank.add(this.roof);
    // a stair rail spiralling up the tank
    for (let j = 0; j < 24; j++) { const a = 0.4 + j * 0.09, y = 0.6 + j * 0.6; box(0.9, 0.06, 0.3, iron, Math.sin(a) * (TANK_R + 0.5), y, Math.cos(a) * (TANK_R + 0.5), this.tank).rotation.y = a; }
    // later: the tank gone, a little park with benches and trees in the yard
    R.add(this.yardLater);
    flat(34, 16, lam({ color: "#7aa25a" }), 26, 0.02, -14, this.yardLater);
    const leaf = [lam({ color: "#5a8a44" }), lam({ color: "#6a9a4c" })];
    for (let j = 0; j < 7; j++) { const x = 12 + j * 4.6, z = -10 - (j % 2) * 5; cyl(0.15, 0.22, 3, wood, x, 1.5, z, this.yardLater); const b = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 8), leaf[j % 2]); b.position.set(x, 3.8, z); b.castShadow = true; this.yardLater.add(b); }
    for (let j = 0; j < 3; j++) box(1.8, 0.45, 0.5, wood, 15 + j * 9, 0.4, -7.6, this.yardLater);
    // ---- the elevated railway (deck along z 7), the section the wave knocks down is its own group ----
    R.add(this.bent);
    const girder = lam({ color: "#4e5a52" });
    for (let x = -110; x < 140; x += 8) {
      const inBent = x >= BENT.x0 && x < BENT.x1, P = inBent ? this.bent : R, ox = inBent ? (BENT.x0 + BENT.x1) / 2 : 0;
      for (const dz of [-1.3, 1.3]) cyl(0.18, 0.18, ELY, girder, x - ox, ELY / 2, ELZ + dz - (inBent ? ELZ : 0), P, 8);
      box(8.1, 0.7, 3.2, girder, x + 4 - ox, ELY + 0.35, inBent ? 0 : ELZ, P);
      for (const dz of [-0.75, 0.75]) box(8.1, 0.12, 0.12, lam({ color: "#2a2a2e" }), x + 4 - ox, ELY + 0.76, (inBent ? 0 : ELZ) + dz, P, false);
    }
    this.bent.position.set((BENT.x0 + BENT.x1) / 2, 0, ELZ);
    // the train: two wooden cars
    R.add(this.train);
    for (let j = 0; j < 2; j++) {
      const cx = -j * 9.4;
      box(9, 2.6, 2.6, lam({ color: "#7a2a2a" }), cx, 2.0, 0, this.train); box(9.2, 0.25, 2.8, lam({ color: "#3a2a26" }), cx, 3.4, 0, this.train);
      for (let w = 0; w < 6; w++) for (const s of [-1, 1]) box(0.9, 0.8, 0.05, lam({ color: "#f0d890" }), cx - 3.4 + w * 1.36, 2.4, s * 1.31, this.train, false);
      for (const dx of [-3, 3]) box(1.6, 0.5, 2.2, dark, cx + dx, 0.55, 0, this.train);
    }
    // ---- the wharf, the pier with the wooden house, the harbour ----
    box(250, 0.6, 0.6, lam({ color: "#9a948a" }), 0, -0.3, WHARF, R);
    this.sea = lam({ map: rep(water(), 30, 30), color: "#ffffff" });
    flat(600, 400, this.sea, 0, -0.6, WHARF + 200);
    box(12, 0.4, 7, lam({ map: rep(planks(), 3, 2), color: "#b89a74" }), HOUSE[0], -0.1, HOUSE[2] + 0.5);
    R.add(this.house); this.house.position.set(HOUSE[0], 0, HOUSE[2]);
    box(5, 3.2, 4, lam({ color: "#c8b48a" }), 0, 1.6, 0, this.house); gable(0, 0, 5, 4, 3.2, 1.4, lam({ color: "#8a4a3a" }), this.house);
    box(1, 1.9, 0.06, lam({ color: "#5a3a2a" }), 0, 0.95, 2.02, this.house);
    for (const x of [-1.6, 1.6]) box(0.9, 0.8, 0.06, lam({ color: "#9ac0d8" }), x, 1.9, 2.02, this.house);
    // the tanker at the pier and the pipe up to the tank top
    R.add(this.ship); this.ship.position.set(SHIP[0], 0, SHIP[2]);
    box(30, 4, 7, lam({ color: "#3a3e46" }), 0, 0.8, 0, this.ship); box(30.2, 0.8, 7.1, lam({ color: "#8a2a2a" }), 0, -0.8, 0, this.ship);
    box(7, 3, 5, white, 9, 4.2, 0, this.ship); cyl(0.8, 0.9, 4, lam({ color: "#2a2a2e" }), 9, 7.6, 0, this.ship, 12);
    const pipeM = lam({ color: "#5a5048" });
    cyl(0.35, 0.35, 6, pipeM, 2, 5, -3.6, this.ship, 10);
    const pipe = (a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, d.length(), 10), pipeM); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); c.castShadow = true; R.add(c); return c; };
    const pa = V(SHIP[0] + 2, 8, SHIP[2] - 3.6), pb = V(SHIP[0] + 2, 8, ELZ - 3), pc = V(TANK[0] - 2, 8, ELZ - 3), pd = V(TANK[0] - 2, 8, TANK[2] + TANK_R + 0.6), pe = V(TANK[0] - 2, TANK_H + 0.6, TANK[2] + TANK_R + 0.6), pf = V(TANK[0] - 2, TANK_H + 0.6, TANK[2] + TANK_R - 2);
    for (const m of [pipe(pa, pb), pipe(pb, pc), pipe(pc, pd), pipe(pd, pe), pipe(pe, pf)]) { R.remove(m); this.pipes.add(m); }
    R.add(this.pipes);
    this.tank.userData.pipes = [pa, pb, pc, pd, pe, pf];
    // the horse cart body (the horse is a card)
    R.add(this.cart);
    box(2.4, 0.8, 1.5, lam({ color: "#8a6a42" }), 0, 1.0, 0, this.cart); for (const s of [-1, 1]) { const wh = cyl(0.55, 0.55, 0.12, dark, -0.4, 0.55, s * 0.82, this.cart, 14); wh.rotation.x = Math.PI / 2; }
    for (let j = 0; j < 3; j++) cyl(0.32, 0.32, 0.7, lam({ color: "#6a4a2a" }), -0.7 + j * 0.7, 1.75, 0, this.cart, 10);
    // ---- the flood: the lathe of the wave around the tank axis, and the settled flat ----
    const mol = new THREE.MeshLambertMaterial({ map: rep(molTex(), 6, 6), color: "#ffffff", emissive: "#3a1606", side: THREE.DoubleSide });
    this.wave = new THREE.Mesh(new THREE.BufferGeometry(), mol); this.wave.castShadow = true; this.wave.receiveShadow = true; this.wave.frustumCulled = false; R.add(this.wave);
    this.wave.position.set(TANK[0], 0, TANK[2]);
    // a lighter, glossy cap along the curling crest so the wave reads as a wave, not a wall
    this.crest = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ map: rep(molTex(), 6, 1), color: "#ffd9a0", emissive: "#7a3a10", side: THREE.DoubleSide }));
    this.crest.frustumCulled = false; this.crest.position.copy(this.wave.position); R.add(this.crest);
    this.flood = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: rep(molTex(), 40, 40), color: "#ffffff", emissive: "#3a1606" })); this.flood.receiveShadow = true; R.add(this.flood);
    // ---- the court (x 500) ----
    R.add(this.court);
    const panel = lam({ color: "#7a4e2e" }), panelD = lam({ color: "#5a3820" });
    flat(16, 14, lam({ map: rep(planks(), 4, 4), color: "#a07a52" }), 500, 0.01, 0, this.court);
    box(16, 6, 0.3, panel, 500, 3, -4, this.court);
    for (let j = 0; j < 7; j++) box(1.8, 3.6, 0.1, panelD, 494 + j * 2, 2.2, -3.82, this.court);
    box(3.6, 0.5, 2.2, panelD, 499.5, 0.25, -2.4, this.court);                      // the dais
    box(3.4, 0.95, 0.6, panel, 499.5, 0.48 + 0.5, -1.3, this.court);                 // the bench
    box(3.6, 0.1, 0.8, panelD, 499.5, 1.0 + 0.5, -1.3, this.court);
    cyl(0.03, 0.03, 2.8, lam({ color: "#c8a040" }), 502.2, 1.4, -3.4, this.court, 6);
    box(1.0, 0.65, 0.02, lam({ color: "#f4f0e6" }), 502.7, 2.4, -3.4, this.court);
    for (let j = 0; j < 4; j++) box(3.2, 0.9, 0.5, panelD, 497 + j * 3.4, 0.45, 3.4, this.court); // benches in the gallery
    for (const s of [-1, 1]) box(0.3, 6, 14, panel, 500 + s * 8, 3, 0, this.court);
  }

  /** rebuild the wave lathe for (front radius, crest height, settled level) */
  private setWave(Rf: number, H: number, L: number) {
    const key = `${Rf.toFixed(1)}|${H.toFixed(2)}|${L.toFixed(2)}`;
    if (key === this.waveKey) return;
    this.waveKey = key;
    const hc = Math.max(H, L + 0.1), pts: THREE.Vector2[] = [];
    const add = (r: number, y: number) => pts.push(new THREE.Vector2(Math.max(0.01, r), y));
    add(0.01, L); add(Math.max(0.5, Rf - 10), L); add(Rf - 4.5, L + (hc - L) * 0.45); add(Rf - 2.2, hc * 0.86); add(Rf - 1.0, hc);
    add(Rf + 0.2, hc * 0.97); add(Rf + 0.9, hc * 0.84); add(Rf + 0.7, hc * 0.68); add(Rf + 0.2, hc * 0.6); add(Rf + 0.05, hc * 0.4); add(Rf + 0.6, hc * 0.12); add(Rf + 1.2, 0.0);
    this.wave.geometry.dispose();
    this.wave.geometry = new THREE.LatheGeometry(pts, 128);
    const cp: THREE.Vector2[] = [];
    const cadd = (r: number, y: number) => cp.push(new THREE.Vector2(Math.max(0.01, r), y));
    cadd(Rf - 2.4, hc * 0.86 + 0.04); cadd(Rf - 1.0, hc + 0.05); cadd(Rf + 0.25, hc * 0.97 + 0.05); cadd(Rf + 0.98, hc * 0.84); cadd(Rf + 0.78, hc * 0.7);
    this.crest.geometry.dispose();
    this.crest.geometry = new THREE.LatheGeometry(cp, 128);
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
    const t = f / FPS, T = timeOf(id), S = SHOTS[id - 1], u = clamp01((f - S.a) / (S.b - S.a)), wt = worldF(id, f);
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
    this.fog.near = 90 + c.pos[1] * 3; this.fog.far = 700 + c.pos[1] * 20;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) m.quaternion.copy(cam.quaternion);

    // ---- the set state at this world frame ----
    const late = later(id), burst = wt >= TB && !late, db = (wt - TB) / FPS;
    this.court.visible = S.place === "corte";
    this.tank.visible = !late; this.yardLater.visible = late;
    // paint: grey with drips until shot 8 paints it brown; brown from then on
    const pw0 = W("lo"), pw1 = W("fugas") + 2;
    const paint = id < 8 ? 0 : id === 8 ? Math.round(smooth((f - pw0) / (pw1 - pw0)) * 12) / 12 : 1;
    const tmap = tankTex(paint, true);
    if (this.tankMat.map !== tmap) { this.tankMat.map = tmap; this.tankMat.needsUpdate = true; }
    this.tankWhole.visible = !burst;
    for (const P of this.panels) {
      P.pivot.visible = burst;
      const q = burst ? smooth(db / (0.45 + 0.5 * (1 - P.front))) : 0;
      P.pivot.rotation.x = q * (0.2 + 0.62 * P.front);
    }
    const rq = burst ? clamp01(db / 1.2) : 0;
    this.roof.position.set(0, TANK_H + 1.1 + rq * 9 - rq * rq * 12, rq * 8); this.roof.rotation.set(rq * 1.1, 0, rq * 0.5);
    this.roof.visible = !(burst && rq >= 1);
    // the wave and the flood
    const Rf = Math.min(160, waveR(wt)), Hc = waveH(wt), Lv = floodL(wt);
    this.wave.visible = burst; this.crest.visible = burst && Hc > 2; this.flood.visible = burst && Rf > 60;
    if (burst) {
      this.setWave(Rf, Hc, Lv);
      this.flood.position.set(TANK[0], Lv - 0.02, TANK[2]); this.flood.scale.set(Rf * 1.3, 1, Rf * 1.3); this.flood.visible = false;
    }
    const molLevel = (x: number, z: number) => { if (!burst) return 0; const d = Math.hypot(x - TANK[0], z - TANK[2]); return d < Rf - 10 ? Lv : d < Rf + 1 ? Lv + (Hc - Lv) * smooth((d - Rf + 10) / 9) : 0; };
    // the bay turns brown once the flood reaches the wharf
    const brown = late ? 0 : burst ? smooth((Rf - 40) / 30) : 0;
    this.sea.color.set("#ffffff").lerp(new THREE.Color("#8a4a22"), brown);
    // the elevated section and the pier house
    const dBent = Math.hypot((BENT.x0 + BENT.x1) / 2 - TANK[0], ELZ - TANK[2]);
    const bq = burst ? smooth((Rf - dBent) / 6) : 0;
    this.bent.rotation.set(bq * 0.9, 0, bq * 0.12); this.bent.position.set((BENT.x0 + BENT.x1) / 2, -bq * 2.2, ELZ + bq * 2.5);
    const dHouse = Math.hypot(HOUSE[0] - TANK[0], HOUSE[2] - TANK[2]);
    const hq = burst ? smooth((Rf - dHouse) / 7) : 0;
    { const hx = HOUSE[0] + hq * 2.2, hz = HOUSE[2] + hq * 4.5; this.house.position.set(hx, hq > 0 ? Math.max(0, molLevel(hx, hz) - 0.9) : 0, hz); } this.house.rotation.set(hq * 0.35, hq * 0.5, -hq * 0.4);
    // the train rattles past in shot 9, parked out of frame otherwise
    this.train.visible = id === 9 || id === 22;
    if (this.train.visible) this.train.position.set(-10 + 7 * (f - S.a) / FPS, ELY + 0.75, ELZ);
    this.ship.visible = !late && !burst; this.pipes.visible = !late;
    this.cart.visible = false;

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
    type Pose = { dy?: number; y?: number; lean?: number; sx?: number; mirror?: boolean };
    const relOf = (x: number, z: number, front: number) => { const az = Math.atan2(cam.position.x - x, cam.position.z - z); const r = az - front; return Math.atan2(Math.sin(r), Math.cos(r)); };
    const leanOf = (x: number, y: number, z: number) => {
      const hzd = Math.hypot(cam.position.x - x, cam.position.z - z), el = Math.atan2(cam.position.y - y, Math.max(0.3, hzd));
      return -Math.max(-0.12, Math.min(0.42, el * 0.6));
    };
    /** a character card. front = the world yaw the character faces (0 = +z): 3/4 view toward an orbiting camera */
    const person = (who: string, o: Outfit, x: number, z: number, opts: FrontOpts, i: number, front = 0, scale = 1, pose: Pose = {}) => {
      const y = (pose.y ?? 0) + (pose.dy ?? 0);
      if (!visible(x, y + 1.1 * scale, z, 3.5 * scale)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2 * scale, z)) / scale, [w, h, k] = tier(d), close = d < 16;
      const rel = relOf(x, z, front);
      const turn = Math.abs(rel) > 0.42 ? (rel > 0 ? -1 : 1) : 0;
      const o2 = { ...opts, light, facing: (opts.facing ?? turn) as -1 | 0 | 1, seed: opts.seed ?? (i * 5 + 3) % 7 + 1, blink: close ? (opts.blink ?? lidAt(i)) : 0 };
      if (!close && o2.expr !== "shock" && o2.expr !== "shout") o2.expr = "neutral";
      if (o2.phase !== undefined) o2.phase = Math.round(o2.phase * 8) / 8;
      if (o2.wave !== undefined) o2.wave = Math.round(o2.wave * 4) / 4;
      const sx = 1 - 0.13 * smooth((Math.abs(Math.sin(rel)) - 0.3) / 0.6);
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2), lean: (pose.lean ?? 0) + leanOf(x, y + scale, z), sx } as never);
      if (d * scale < 60 && y > -0.05) blob(st, sunDir, x, y > 0.1 ? y : 0, z, scale);
    };
    /** a horse card in profile heading along hx (±1 on x), gallop phase or standing */
    const horseCard = (key: string, x: number, y: number, z: number, hx: number, ph: number | null, coat = { coat: "#8a5a3a", mane: "#3a2618" }) => {
      if (!visible(x, y + 1.2, z, 3)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z)), [w, h, k] = tierW(d);
      const mirror = hx * right.x < 0, q = ph === null ? null : Math.round(ph * 8) / 8 % 1;
      st.places.push({ key: `horse|${key}|${q}|${w}|${light}`, x, y, z, size: [w, h, k], wide: true, scale: 0.92, mirror, sx: 1, lean: 0, draw: (p: Pen) => horse(p, coat, 1000, q) } as never);
    };
    const A = (who: string, ph = 0, df = 0) => act(who, f - df, ph);
    const fxCard = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Record<string, unknown> = {}) =>
      st.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra } as never);
    const burstFx = (key: string, k: number, x: number, y: number, z: number, s: number, col = "#fff3b0") =>
      fxCard(`${key}|${k}|${col}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, k / 8, col, 12, 30, 230); }, x, y, z, s, s, { soft: true });
    const puff = (x: number, y: number, z: number, age: number, s = 1) => {
      if (age < 0 || age > 1) return;
      const q = Math.round(age * 6) / 6;
      fxCard(`puff|${q}`, 256, 256, breathDraw(q), x, y + age * 0.3 * s, z, (0.4 + age * 0.8) * s, (0.4 + age * 0.8) * s, { soft: true });
    };
    /** a camera-locked card (the stamps, the thermometer): dist ahead, offset in screen units */
    const hud = (key: string, cw: number, ch: number, draw: (p: Pen) => void, d: number, ox: number, oy: number, w: number, h: number, spin = 0) => {
      const fw = V(0, 0, 0); cam.getWorldDirection(fw);
      const up = V(0, 1, 0).applyQuaternion(cam.quaternion);
      const P = cam.position.clone().addScaledVector(fw, d).addScaledVector(right, ox).addScaledVector(up, oy);
      fxCard(key, cw, ch, draw, P.x, P.y, P.z, w, h, { spin });
    };
    const walkPh = (seed: number, hz = 1.6) => ((t * hz + hh(seed, 17)) % 1 + 1) % 1;
    const place = S.place;
    const Fo = A("folk");

    if (place === "calle") {
      // ---- before the burst: ordinary street life (5-9) ----
      if (!burst && !late) {
        const strollers = id === 9 ? 10 : id >= 5 ? 6 : 0;
        for (let j = 0; j < strollers; j++) {
          const dir = j % 2 ? 1 : -1, x = -4 + hh(j, 1) * 34 + dir * 1.3 * (f - S.a) / FPS, z = dir > 0 ? -4.4 + hh(j, 2) * 0.8 : 4.0 + hh(j, 2) * 0.8;
          person(`st${j}`, folk19(j), x, z, { mode: "stroll", phase: walkPh(j), lift: 18, expr: "smile" }, 40 + j, dir * Math.PI / 2, 1);
        }
        if (id === 9) { // the horse cart passing
          const cx = 26 - 1.6 * (f - S.a) / FPS;
          this.cart.visible = true; this.cart.position.set(cx + 2.6, 0, 1.6);
          horseCard("cart", cx, 0, 1.6, -1, ((f - S.a) / 22) % 1);
          person("driver", folk19(3), cx + 2.4, 1.6, { mode: "sit", expr: "smile", look: -0.3 }, 60, -Math.PI / 2, 1, { y: 0.95 });
        }
      }
      if (id === 6) { // the pumping: a brown stream pours from the pipe into the hatch
        const p6 = this.tank.userData.pipes as THREE.Vector3[];
        for (let j = 0; j < 6; j++) { const age = ((f + j * 3) % 18) / 18; fxCard("drop6", 64, 64, dropDraw, p6[5].x, p6[5].y - age * 1.6, p6[5].z - 0.2, 0.35, 0.35); }
      }
      if (id === 7 || id === 8) {
        const lk = LEAK;
        if (id === 7) {
          for (let j = 0; j < 7; j++) { const age = ((f + j * 9) % 40) / 40, x = lk[0] - 3 + j; fxCard("drip", 64, 192, dripDraw, x, 6.5 - age * 5.6 - (j % 3), lk[2] + 0.05 + 0.02 * j, 0.12, 0.36); }
          const kf = W("tanto");
          person("kid", KIDO, KID[0], KID[2], { mode: "stand", expr: f > kf ? "lick" : "grin", look: -0.5, prop: "cup", headTilt: 6 }, 70, -0.7, 0.72);
          for (let j = 0; j < 3; j++) { const age = ((f + j * 5) % 14) / 14; fxCard("drop7", 64, 64, dropDraw, KID[0] - 0.35, 1.9 - age * 1.0, KID[2] - 0.3, 0.08, 0.08); }
          const Bo = A("boss");
          person("boss7", BOSS, lk[0] + 2.1, lk[2] + 1.5, { mode: "stand", expr: Bo.expr, headTilt: Bo.headTilt, look: -0.6, wave: f > W("arreglarlo") - 2 ? 1 : undefined }, 71, -0.6, 1, { dy: Bo.dy });
        } else {
          const Bo = A("boss");
          const lift = smooth((f - pw0) / (pw1 - pw0));
          PAINTER.forEach((o, j) => {
            const x = lk[0] - 1.6 + j * 2.4, z = lk[2] + 0.9, rollY = 1.0 + lift * 3.2 + 0.35 * Math.sin(f * 0.5 + j * 2);
            person(`pt${j}`, o, x, z, { mode: "stand", expr: j ? "whistle" : "grin", look: -0.2, wave: 1, prop: j ? "bucket" : undefined, headTilt: 5 - j * 9 }, 72 + j, Math.PI, 1);
            fxCard("roller", 128, 512, rollerDraw, x + 0.35, rollY, z - 0.35, 0.28, 1.1, { spin: 0.15 });
          });
          person("boss8", BOSS, lk[0] + 2.2, lk[2] + 2.0, { mode: "stand", expr: Bo.expr, headTilt: Bo.headTilt, look: -0.5 }, 71, -0.5, 1, { dy: Bo.dy });
        }
      }
      // ---- the burst (10): rivets fly, people flee ----
      if (id === 10 && burst) {
        for (let j = 0; j < 14; j++) {
          const a = -0.9 + j * 0.13, s0 = TB + Math.floor(hh(j, 3) * 6), d0 = wt - s0;
          if (d0 >= 0 && d0 < 8) burstFx("rv", d0 + 1, TANK[0] + Math.sin(a) * TANK_R, 2 + hh(j, 4) * 12, TANK[2] + Math.cos(a) * TANK_R, 1.4, "#ffe0a0");
        }
      }
      if ((id === 9 || id === 10 || id === 11) && !late) {
        const runners = id === 11 ? 7 : id === 10 ? 5 : 0;
        for (let j = 0; j < runners; j++) {
          const sp = 3.6 + hh(j, 5) * 1.2, x = 22 + hh(j, 6) * 22 + sp * Math.max(0, wt - TB) / FPS * (j % 2 ? 1 : 0.6), z = -3.5 + hh(j, 7) * 8 + Math.max(0, wt - TB) / FPS * 1.2;
          person(`run${j}`, folk19(j + 3), x, z, { mode: "march", phase: walkPh(j, 2.6), lift: 40, expr: "shout", wave: 1 }, 80 + j, 1.1, 1);
        }
      }
      // ---- the chase (1, 12) ----
      if (id === 1 || id === 12) {
        const X = runX(wt);
        person("runner", MAN, X, 0.4, { mode: "march", phase: walkPh(3, 2.8), lift: 44, expr: "shout", headTilt: -6, wave: 1, look: -0.5 }, 3, Math.PI / 2, 1);
        for (let j = 0; j < 3; j++) person(`r2${j}`, folk19(j + 6), X + 2 + j * 1.6, -2.6 + j * 2.2, { mode: "march", phase: walkPh(j + 9, 2.7), lift: 40, expr: "shout", wave: 1 }, 90 + j, Math.PI / 2, 1);
        for (let j = 0; j < 4; j++) { const age = ((f + j * 5) % 20) / 20; fxCard("drop1", 64, 64, dropDraw, X - 3 + j * 0.6, 3 + age * 2 - age * age * 5, -0.5 + j * 0.4, 0.4, 0.4); }
      }
      // ---- the aerial (2): a few tiny people scattering ----
      if (id === 2) for (let j = 0; j < 8; j++) {
        const x = 50 + hh(j, 1) * 30 + 3 * (f - S.a) / FPS, z = -4 + hh(j, 2) * 9;
        if (molLevel(x, z) < 0.2) person(`ae${j}`, folk19(j), x, z, { mode: "march", phase: walkPh(j, 2.6), lift: 40, expr: "shout" }, 100 + j, Math.PI / 2, 1);
      }
      // ---- the splashed man (3-4) ----
      if (id === 3 || id === 4) {
        const Mn = A("man"), y = molLevel(SPLASH[0], SPLASH[2]) - 0.95;
        const lick = id === 4 && f < W("melaza") - 2;
        person("man", MAN, SPLASH[0], SPLASH[2], { mode: "stand", expr: Mn.expr, headTilt: Mn.headTilt, look: Mn.look, prop: lick ? "point" : undefined, wave: id === 3 && f < W("no") ? 1 : undefined }, 1, 0.2, 1, { y: y + Mn.dy });
        const sf = W("no") - 4;
        if (id === 3 && f >= sf && f < sf + 9) burstFx("splash", f - sf + 1, SPLASH[0] + 0.15, 1.6 + y + 0.95, SPLASH[2] + 0.3, 1.3, MOL);
        if (id === 3) for (let j = 0; j < 5; j++) { const age = clamp01((f - sf - j * 3) / 18); if (age > 0 && age < 1) fxCard("drop3", 64, 64, dropDraw, SPLASH[0] - 0.12 + j * 0.06, 1.65 + y + 0.95 - age * 0.5, SPLASH[2] + 0.25, 0.06, 0.06); }
        if (id === 3 && f > W("agua")) fxCard("q3", 128, 128, qDraw, SPLASH[0] + 0.3, 2.25 + y + 0.95, SPLASH[2], 0.3, 0.3, { spin: 0.2 * Math.sin(f * 0.3) });
        const mz = W("melaza");
        if (id === 4 && f >= mz - 2) { const q = smooth((f - mz + 2) / 5); hud("stamp", 1024, 384, stampDraw("¡MELAZA!", "#8a3a14"), 3, 0, -0.55, 1.2 * (1.4 - 0.4 * q), 0.45 * (1.4 - 0.4 * q)); }
      }
      // ---- the wave rears over a tiny man (11): an 8 m ruler beside it ----
      if (id === 11) {
        const mf = W("metros") - 4;
        if (f > mf) {
          const q = smooth((f - mf) / 8), x = 34, z = 1.5, top = Math.max(0.5, waveH(wt)) * q;
          fxCard(`ruler|${Math.round(q * 8)}`, 64, 512, (p) => { p.poly([[20, 4], [44, 4], [44, 508], [20, 508]], "#ffd23f", 5); for (let j = 1; j < 8; j++) p.stroke([[20, j * 64], [36, j * 64]], 4, INK); }, x, top / 2, z, 0.5, top);
        }
      }
      // ---- the trapped (14), the cold (15), the boot (16), the tug (17), the toll (18) ----
      if (id === 14) {
        const lv = molLevel(TRAP[0], TRAP[2]);
        horseCard("stuck", TRAP[0] + 0.6, lv - 1.15 + 0.05 * Math.sin(f * 0.4), TRAP[2] - 0.4, 1, f % 24 < 12 ? 0.25 : 0.375);
        [[-1.6, 0.9], [2.4, 1.2], [3.6, -0.6], [-2.8, -0.8]].forEach(([dx, dz], j) => {
          const Fk = A("folk", j % 2 ? 1 : -1, j);
          person(`tr${j}`, folk19(j + 2), TRAP[0] + dx, TRAP[2] + dz, { mode: "stand", expr: j % 2 ? "shout" : Fk.expr, headTilt: Fk.headTilt, wave: 1 }, 110 + j, 0.3 * (j - 1.5), 1, { y: lv - 0.95 - 0.1 * j + 0.04 * Math.sin(f * 0.5 + j) });
        });
      }
      if (id === 15 || id === 16 || id === 17) {
        const lv = molLevel(PULL[0], PULL[2]), R2 = A("rescue");
        const tug = id === 17 ? 0.12 * Math.sin(f * 0.55) : 0;
        if (id !== 16) {
          person("stuck", MAN, PULL[0] - 0.5, PULL[2], { mode: "stand", expr: id === 15 ? "nervous" : "pained", headTilt: 6 * Math.sin(f * 0.6), wave: 1, look: 0.6 }, 1, 0.4, 1, { y: lv - 1.05 + tug * 0.3 });
          [0, 1].forEach((j) => person(`sail${j}`, SAILOR(j), PULL[0] + 0.3 + j * 0.7, PULL[2] + 0.25 + j * 0.25, { mode: "stand", expr: id === 15 ? "nervous" : R2.expr, headTilt: R2.headTilt, wave: 1, look: -0.7 }, 120 + j, -0.9, 1, { y: lv - 0.95 + (id === 15 ? 0.03 * Math.sin(f * 1.7 + j) : 0), lean: -0.12 - tug, dy: R2.dy }));
          if (id === 15) {
            for (let j = 0; j < 3; j++) { const age = ((f + j * 11) % 34) / 34; puff(PULL[0] - 0.4 + j * 0.9, lv + 0.75 + 0.08 * j, PULL[2] + 0.4, age, 0.7); }
            for (let j = 0; j < 30; j++) { const age = ((t * 0.25 + hh(j, 3)) % 1); fxCard("flake", 32, 32, flakeDraw, PULL[0] - 4 + hh(j, 1) * 9, 4.5 - age * 4.5, PULL[2] - 3 + hh(j, 2) * 5, 0.06, 0.06); }
            const lvT = 0.75 - 0.55 * smooth((f - W("hacia")) / 14);
            hud(`th|${Math.round(lvT * 20)}`, 256, 768, thermoDraw(lvT), 3, 0.62, 0.32, 0.26, 0.78, 0.08);
          }
          if (id === 17) { // strands between the hands
            for (let j = 0; j < 2; j++) fxCard(`str|${j}`, 64, 256, (p) => { p.poly([[24, 0], [40, 0], [36, 256], [28, 256]], MOL, 3); }, PULL[0] + 0.05 + j * 0.3, lv + 0.12, PULL[2] + 0.2, 0.06, 0.4 + 0.25 * Math.abs(tug) * 4);
          }
        } else {
          const q = Math.round(smooth((f - S.a) / (S.b - S.a - 8)) * 10) / 10;
          fxCard(`boot|${q}`, 512, 768, bootDraw(q), PULL[0] - 0.6, lv + 0.2, PULL[2], 0.62, 0.93);
        }
      }
      if (id === 18) {
        for (let j = 0; j < 6; j++) fxCard("hat", 256, 256, hatDraw, 10 + hh(j, 1) * 22, molLevel(10, 0) + 0.04, -4 + hh(j, 2) * 9, 0.6, 0.6, { flat: true, rot: hh(j, 3) * 6 });
      }
      if (id === 19) {
        for (let j = 0; j < 8; j++) { const x = -6 + hh(j, 1) * 30 + 2.5 * t, y = 7 + hh(j, 2) * 6 + 0.5 * Math.sin(t * 2 + j); fxCard(`gull|${Math.floor((f / 4 + j) % 2)}`, 128, 64, gullDraw(Math.floor((f / 4 + j) % 2)), x, y - 4.5, 22 + hh(j, 3) * 14, 1.1, 0.55); }
        for (let j = 0; j < 3; j++) { /* small stuck boats */ fxCard(`boat${j}`, 256, 128, (p) => { p.poly([[10, 50], [246, 50], [210, 118], [46, 118]], ["#f0ece4", "#c8343a", "#3f7fb0"][j], 6); p.poly([[120, 50], [124, 4], [180, 50]], "#f4f0e6", 5); }, -2 + j * 7, 1.6, 24 + j * 5, 3, 1.5); }
      }
      // ---- decades later (22-24): summer street, the sniffer ----
      if (late) {
        for (let j = 0; j < 8; j++) {
          const dir = j % 2 ? 1 : -1, x = -14 + hh(j, 1) * 30 + dir * 1.2 * (f - S.a) / FPS, z = dir > 0 ? -4.4 + hh(j, 2) * 0.8 : 4.2 + hh(j, 2) * 0.6;
          if (Math.abs(x - SNIFF[0]) < 1.4 && Math.abs(z - SNIFF[2]) < 1.4) continue;
          person(`lt${j}`, folk50(j), x, z, { mode: "stroll", phase: walkPh(j), lift: 18, expr: "smile" }, 140 + j, dir * Math.PI / 2, 1);
        }
        const Mn = A("man");
        const fan = id === 23 ? Math.abs(Math.sin(f * 0.5)) : 0;
        person("sniffer", SNIFFER, SNIFF[0], SNIFF[2], { mode: "stand", expr: Mn.expr, headTilt: Mn.headTilt, look: Mn.look, prop: id === 23 ? "news" : undefined, wave: id === 23 ? (fan > 0.5 ? 1 : 0.5) : undefined }, 2, 0.3, 1, { dy: Mn.dy });
        if (id === 22) for (let j = 0; j < 7; j++) {
          const age = clamp01((f - S.a - j * 5) / 22);
          if (age > 0 && age < 1) fxCard(`page|${1930 + j * 8}`, 256, 320, pageDraw(1930 + j * 8), SNIFF[0] + 3 - age * 7, 2.6 + Math.sin(age * 5 + j) * 0.5, SNIFF[2] + 1.2, 0.5, 0.62, { spin: age * 4 + j });
        }
        if (id === 23) for (let j = 0; j < 4; j++) fxCard(`heat|${Math.floor(f / 3) % 6}`, 256, 256, heatDraw(Math.floor(f / 3) % 6), SNIFF[0] - 1.5 + j, 0.4, SNIFF[2] - 1.2, 1.0, 1.0, { soft: true });
        if (id === 24) for (let j = 0; j < 3; j++) {
          const age = ((f + j * 10) % 30) / 30, kq = Math.floor(f / 3) % 6;
          fxCard(`smell|${kq}`, 256, 512, smellDraw(kq), SNIFF[0] + 0.55 + j * 0.3 - age * 0.35, 0.35 + age * 0.9, SNIFF[2] - 0.25, 0.28, 0.56, { soft: true });
        }
      }
      void Fo;
    }
    // ---------------- the court ----------------
    if (place === "corte") {
      const Bo = A("boss"), Jd = A("judge");
      person("judge", JUDGE, 499.5, -2.0, { mode: "stand", expr: Jd.expr, headTilt: Jd.headTilt, look: 0.2, prop: id === 21 ? ["hammer", f >= W("perdio") - 3 ? 1 : 0] : undefined }, 4, 0, 1, { y: 0.5 + Jd.dy });
      fxCard("poster", 512, 640, posterDraw, 499.2, 1.7, 0.2, 0.9, 1.12);
      person("bossC", BOSS, id === 20 ? 500.75 : 499.7, id === 20 ? 0.9 : 1.4, { mode: "stand", expr: Bo.expr, headTilt: Bo.headTilt, look: id === 20 ? -0.8 : 0.3, prop: id === 20 && f > W("culpa") - 3 ? "point" : undefined }, 5, id === 20 ? -0.7 : 0.4, 1, { dy: Bo.dy });
      const jf = W("juicio");
      if (id === 21 && f >= jf - 6) { const q = smooth((f - jf + 6) / 5); hud("culpable", 1024, 384, stampDraw("CULPABLE"), 3, 0, -0.6, 1.2 * (1.4 - 0.4 * q), 0.45 * (1.4 - 0.4 * q)); if (f < jf + 2) burstFx("gav", f - jf + 7, 499.9, 1.95, -1.1, 0.8); }
    }

    // ---- realise the cards ----
    let ai = 0;
    for (const p of st.places as (typeof st.places[number] & Pose & { wide?: boolean })[]) {
      const a = this.actor(ai++), [w, h, k] = p.size, s = p.scale ?? 1;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.geometry = p.wide ? WIDE : BODY;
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
    void u; void shade; void TRAP;
    return focus;
  }
}
