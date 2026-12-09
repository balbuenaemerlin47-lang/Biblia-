// «El panadero del Titanic»: one three.js world posed per frame (pure function of shot id + frame), same pieces as the
// approved shorts (painted sky by elevation, two-tone world materials, painted textures, lit character cards with
// contact blobs, world ink). Sets: the open sea at x 0 (water at y 0) with the liner, the iceberg and the lifeboat; the
// boat deck 18 m over that same sea at x 400; and, past the ocean's edge, the bakery (x 3200), the cabin (x 3600) and a
// modern clinic (x 3800). story.ts shifts the camera keys of each set by PLACE_OFF.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, FrontOpts, SKINS, fxBurst } from "./toon";
import { Pool, Actor, Fx, Stage, tier, light2D, blob, BODY } from "./troop";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY, stoneHD, planksHD, brick } from "./paint";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, gait, EV, clamp01, V3, timeOf, Time, W, tipY, PLACE_OFF,
  SHIP, SHIP_FAR, BERG, JW, TIP, JK, JD, JC, BOAT_D, JB, DOC, CHART } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 40, sunCol: "#fff0d8" };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.0 };
const NIGHT: LightPreset = { ...LIGHTS.day, el: 35, lit: [0.5, 0.58, 0.98], shade: [0.1, 0.12, 0.25], lift: [0.04, 0.05, 0.12],
  charTint: [0.74, 0.8, 1.05], charShade: 0.8, fog: "#16224a", sunCol: "#a9c1ff", sunI: 1.7, sky: "#2a3d78", ground: "#1a2238", hemiI: 0.4 };
const NIGHTK: WorldLook = { ...LOOK.day, sky: { c: ["#24386e", "#1d3064", "#162656", "#101c44", "#0a1230"], e: [0, 4, 10, 20, 40] }, sat: 0.9 };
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
const GOLD: LightPreset = { ...LIGHTS.golden, el: 14, sunI: 4.4, shade: [0.34, 0.27, 0.38], lift: [0.07, 0.06, 0.1] };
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
const glow = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
const OFF = (k: keyof typeof PLACE_OFF) => PLACE_OFF[k];
const KX = 200 + OFF("cocina")[0], BX = 600 + OFF("cabina")[0], CX = 800 + OFF("consultorio")[0], DY = OFF("cubierta")[1];

// ---------------- cast ----------------
const JOUGHIN: Outfit = { jacket: "#f4f1ea", pants: "#4a4a55", boots: "#222", hat: "chef", apron: "#dcd5c4", moustache: "#6a4a2a", skin: SKINS[0], build: "stout" };
const JOUGHIN_WET: Outfit = { ...JOUGHIN, apron: undefined };
const JOUGHIN_BLANKET: Outfit = { ...JOUGHIN, jacket: "#8a7d6c", apron: undefined };
const BAKER: Outfit[] = [
  { jacket: "#f4f1ea", pants: "#3a3a44", boots: "#222", hat: "chef", apron: "#dcd5c4", skin: SKINS[1] },
  { jacket: "#f4f1ea", pants: "#4a4040", boots: "#222", hat: "chef", apron: "#dcd5c4", moustache: "#2a1d16", skin: SKINS[2] },
  { jacket: "#f4f1ea", pants: "#3a3a44", boots: "#222", hat: "chef", apron: "#dcd5c4", skin: SKINS[3], build: "stout" },
  { jacket: "#f4f1ea", pants: "#40404a", boots: "#222", hat: "chef", apron: "#dcd5c4", moustache: "#8a6a44", skin: SKINS[0] },
  { jacket: "#f4f1ea", pants: "#3a3a44", boots: "#222", hat: "chef", apron: "#dcd5c4", skin: SKINS[1], build: "kid" },
  { jacket: "#f4f1ea", pants: "#4a4040", boots: "#222", hat: "chef", apron: "#dcd5c4", beard: "#3a2618", skin: SKINS[2] },
];
const OFFICER: Outfit = { jacket: "#1f2a4a", pants: "#1f2a4a", boots: "#111114", hat: "kepi", cap: "#1f2a4a", buttons: "#e8c45a", beard: "#d9d4ca", skin: SKINS[0] };
const PASSENGER: Outfit[] = [
  { jacket: "#8a3a3a", pants: "#2a2a30", boots: "#222", hat: "bonnet", dress: "#8a3a3a", skin: SKINS[0] },
  { jacket: "#3a5a7a", pants: "#2a2a30", boots: "#222", hat: "hair", hair: "#d9b46a", skin: SKINS[1], build: "kid" },
  { jacket: "#d9c49a", pants: "#2a2a30", boots: "#5a3b22", hat: "bonnet", dress: "#2f6f6a", skin: SKINS[2] },
  { jacket: "#6a3a5a", pants: "#2a2a30", boots: "#222", hat: "cap", cap: "#5a4a3a", skin: SKINS[3], build: "kid" },
  { jacket: "#4a3a6a", pants: "#2a2a30", boots: "#222", hat: "bonnet", dress: "#4a3a6a", skin: SKINS[1] },
];
const SWIMMER: Outfit[] = [
  { jacket: "#3a4a6a", pants: "#222", boots: "#222", hat: "hair", hair: "#3a2618", vest: "#f1ece0", skin: SKINS[1] },
  { jacket: "#7a3a3a", pants: "#222", boots: "#222", hat: "hair", hair: "#c9a050", vest: "#f1ece0", skin: SKINS[0] },
  { jacket: "#2f4f3f", pants: "#222", boots: "#222", hat: "cap", cap: "#3a3a3a", vest: "#f1ece0", moustache: "#2a1d16", skin: SKINS[3] },
  { jacket: "#5a4a3a", pants: "#222", boots: "#222", hat: "hair", hair: "#9a9590", vest: "#f1ece0", skin: SKINS[2] },
];
const SAILOR: Outfit[] = [
  { jacket: "#2f3f5a", pants: "#2f3f5a", boots: "#111", hat: "cap", cap: "#2f3f5a", moustache: "#3a2618", skin: SKINS[1] },
  { jacket: "#2f3f5a", pants: "#2f3f5a", boots: "#111", hat: "cap", cap: "#2f3f5a", beard: "#5a3b22", skin: SKINS[2] },
  { jacket: "#3a4a6a", pants: "#2f3f5a", boots: "#111", hat: "hair", hair: "#2a1d16", skin: SKINS[0] },
];
const DOCTOR: Outfit = { jacket: "#f7f9fb", pants: "#2f6f7a", boots: "#2a2a2e", hat: "hair", hair: "#2a1d16", tie: "#2f6fae", skin: SKINS[3] };

// ---------------- 2D drawings ----------------
const text = (p: Pen, s: string, x: number, y: number, size: number, col = "#2a2630", weight = 800, font = "Arial, sans-serif", align: CanvasTextAlign = "center") => {
  const g = p.g; g.save(); g.fillStyle = col; g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); g.restore();
};
/** 256 x 384: a wooden deck chair seen from above, floating */
const chairTop = (p: Pen) => {
  p.poly([[60, 30], [196, 30], [200, 250], [56, 250]], "#b9824a", 6);
  p.poly([[64, 250], [192, 250], [210, 360], [46, 360]], "#c99258", 6);
  for (let i = 0; i < 6; i++) p.stroke([[66, 60 + i * 34], [190, 60 + i * 34]], 4, "#8a5a2a");
};
/** 384 x 256: the deck chair side-on, tumbling through the air */
const chairSide = (p: Pen) => {
  p.poly([[40, 150], [300, 130], [306, 150], [44, 172]], "#b9824a", 6);
  p.poly([[230, 140], [330, 40], [348, 52], [250, 146]], "#c99258", 6);
  for (const x of [70, 270]) p.stroke([[x, 160], [x - 16, 236]], 9, "#8a5a2a");
};
/** 512 x 512: white foam ring on the water */
const foamDraw = (k: number) => (p: Pen) => {
  const g = p.g, n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 150 + 70 * k + 20 * Math.sin(i * 2.3);
    g.fillStyle = `rgba(240,248,255,${0.75 * (1 - 0.6 * k)})`; g.beginPath(); g.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 34, 22, a, 0, 7); g.fill();
  }
};
/** 1024 x 1280: the clinic's wall chart — a bottle, an arrow, a body losing heat, a thermometer falling */
const chartDraw = (k: number) => (p: Pen) => {
  p.poly([[10, 10], [1014, 10], [1014, 1270], [10, 1270]], "#fbfbf7", 8);
  text(p, "ALCOHOL", 512, 110, 110, "#c0353a", 900);
  text(p, "y frío", 512, 220, 80, "#2a3a5a", 900);
  // bottle
  p.poly([[150, 420], [250, 420], [250, 760], [150, 760]], "#2f6a3a", 7); p.poly([[180, 330], [220, 330], [226, 420], [174, 420]], "#2f6a3a", 7);
  p.poly([[160, 540], [240, 540], [240, 640], [160, 640]], "#efe2c0", 4);
  // arrow
  p.poly([[300, 560], [420, 560], [420, 520], [500, 590], [420, 660], [420, 620], [300, 620]], "#2a2630", 5);
  // body silhouette
  p.ell(700, 400, 80, 80, "#f1c9a0", 7);
  p.poly([[610, 490], [790, 490], [820, 900], [580, 900]], "#e9b88c", 7);
  // heat leaving the body
  const n = Math.round(6 * k);
  for (let i = 0; i < n; i++) { const a = -1.2 + i * 0.5, r0 = 150, r1 = 220 + 30 * k;
    p.stroke([[700 + Math.cos(a) * r0, 640 + Math.sin(a) * r0 * 1.6], [700 + Math.cos(a) * r1, 640 + Math.sin(a) * r1 * 1.6]], 16, "#e8502a"); }
  // thermometer
  const lvl = 0.8 - 0.55 * k;
  p.poly([[900, 300], [960, 300], [960, 900], [900, 900]], "#ffffff", 6); p.ell(930, 940, 52, 52, "#d8262c", 6);
  p.poly([[915, 900 - 560 * lvl], [945, 900 - 560 * lvl], [945, 930], [915, 930]], "#d8262c", 0);
  text(p, "pierdes calor", 512, 1120, 84, "#2a3a5a", 900);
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
  private seaTex: THREE.Texture;
  private ship: THREE.Group; private bow: THREE.Group; private stern: THREE.Group;
  private berg: THREE.Group;
  private boat: THREE.Group;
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
      m.position.set(Math.cos(a) * d, 120 + hh(i, 22) * 260, 100 + Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.45), fog: false }));
    this.moon.layers.set(NOINK); R.add(this.moon);
    const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, cast = true, parent: THREE.Object3D = R) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; parent.add(b); return b;
    };
    const plane = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); p.position.set(x, y, z); p.receiveShadow = true; R.add(p); return p;
    };
    const wall = (w: number, h: number, m: THREE.Material, x: number, z: number, ry: number, y0 = 0) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y0 + h / 2, z); p.rotation.y = ry; p.receiveShadow = true; R.add(p); return p;
    };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 20) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; parent.add(c); return c;
    };
    const ironM = lam({ color: "#2a2a30" }), woodM = lam({ color: "#7a4e2e" }), whiteM = lam({ color: "#f2efe6" });

    // ======== the ocean (x -2500 .. 2500) ========
    this.seaTex = ctex("sea", 1024, 1024, (g, r) => {
      g.fillStyle = "#24476a"; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 520; i++) {
        const x = r() * 1024, y = r() * 1024, w = 30 + r() * 90;
        g.strokeStyle = r() < 0.5 ? "rgba(120,170,210,0.55)" : "rgba(20,40,70,0.6)"; g.lineWidth = 3 + r() * 3;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 8, x + w, y); g.stroke();
      }
    });
    const seaT = rep(this.seaTex, 160, 160);
    plane(5000, 5000, lam({ map: seaT, color: "#ffffff" }), 0, 0, 300);

    // ======== the liner: two halves on a pivot at x = BRK (bow toward +x, 100 m long) ========
    const BRK = 5;
    this.ship = new THREE.Group(); R.add(this.ship);
    this.bow = new THREE.Group(); this.stern = new THREE.Group(); this.bow.position.x = BRK; this.stern.position.x = BRK;
    this.ship.add(this.bow, this.stern);
    const hullM = lam({ color: "#1c1c24" }), bandM = lam({ color: "#efe9da" }), funnelM = lam({ color: "#d39a3a" }), blackM = lam({ color: "#18161c" });
    const extr = (pts: [number, number][], y0: number, h: number, m: THREE.Material, parent: THREE.Group) => {
      const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x - BRK, -z)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0);
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    };
    const sternPts: [number, number][] = [[-50, -3.4], [-49, -5], [-46.5, -6], [BRK, -6], [BRK, 6], [-46.5, 6], [-49, 5], [-50, 3.4]];
    const bowPts: [number, number][] = [[BRK, -6], [36, -6], [44, -4.4], [50.5, 0], [44, 4.4], [36, 6], [BRK, 6]];
    for (const [pts, g] of [[sternPts, this.stern], [bowPts, this.bow]] as const) { extr([...pts], -6, 15, hullM, g); extr([...pts], 9, 1, bandM, g); }
    // lit portholes and windows (glowing, no ink)
    const ports = ctex("ports", 1024, 64, (g) => { g.clearRect(0, 0, 1024, 64); for (let i = 0; i < 40; i++) { g.fillStyle = i % 7 === 3 ? "rgba(0,0,0,0)" : "#ffd98a"; g.beginPath(); g.arc(13 + i * 25.4, 22, 5, 0, 7); g.fill(); g.beginPath(); g.arc(13 + i * 25.4 + 12, 46, 5, 0, 7); g.fill(); } });
    const wins = ctex("wins", 1024, 128, (g) => { g.clearRect(0, 0, 1024, 128); for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i * 3 + j) % 5 === 0 ? "rgba(0,0,0,0)" : "#ffe2a0"; g.fillRect(8 + i * 32, 16 + j * 56, 18, 32); } });
    const glowPlane = (tex: THREE.Texture, w: number, h: number, x: number, y: number, z: number, ry: number, parent: THREE.Group) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: rep(tex, Math.max(1, Math.round(w / 40)), 1), color: new THREE.Color(1.7, 1.5, 1.1), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
      m.position.set(x - BRK, y, z); m.rotation.y = ry; m.layers.set(NOINK); parent.add(m); return m;
    };
    for (const s of [-1, 1]) {
      glowPlane(ports, 46, 2.6, -21, 5.6, s * 6.03, 0, this.stern); glowPlane(ports, 28, 2.6, 20, 5.6, s * 6.03, 0, this.bow);
      glowPlane(ports, 46, 2.6, -21, 2.4, s * 6.03, 0, this.stern); glowPlane(ports, 28, 2.6, 20, 2.4, s * 6.03, 0, this.bow);
    }
    // superstructure, windows, boat deck, funnels, masts
    box(BRK + 36, 6, 9, whiteM, (-36 + BRK) / 2 - BRK, 13, 0, true, this.stern); box(34 - BRK, 6, 9, whiteM, (BRK + 34) / 2 - BRK, 13, 0, true, this.bow);
    box(30, 2.6, 7, whiteM, -12 - BRK + BRK, 17.3, 0, true, this.stern); // aft deckhouse
    for (const s of [-1, 1]) { glowPlane(wins, BRK + 36, 3.6, (-36 + BRK) / 2, 13, s * 4.53, 0, this.stern); glowPlane(wins, 34 - BRK, 3.6, (BRK + 34) / 2, 13, s * 4.53, 0, this.bow); }
    for (const [x, g] of [[27, this.bow], [13, this.bow], [-1, this.stern], [-15, this.stern]] as const) {
      cyl(2.2, 2.4, 11, funnelM, x - BRK, 21.5, 0, g); cyl(2.25, 2.25, 3, blackM, x - BRK, 28.5, 0, g);
    }
    cyl(0.25, 0.3, 26, blackM, 44 - BRK, 22, 0, this.bow); cyl(0.25, 0.3, 24, blackM, -40 - BRK, 21, 0, this.stern);
    // lifeboats along the boat deck, a rail round the stern end, three propellers
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { box(6, 1.1, 1.8, whiteM, 30 - k * 8 - BRK, 16.6, s * 3.6, false, k < 2 ? this.bow : this.stern); }
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k / 8) * Math.PI; box(0.12, 1.1, 0.12, whiteM, -49.2 - BRK + Math.cos(a) * 0.6 + 0.6, 10.6, Math.sin(a) * 5, false, this.stern); }
    box(0.12, 0.12, 10.4, whiteM, -49.2 - BRK + 0.2, 11.15, 0, false, this.stern);
    const propM = lam({ color: "#b98a3a" });
    for (const pz of [-3.2, 0, 3.2]) { const pr = cyl(1.8, 1.8, 0.4, propM, -50.3 - BRK, -3.2, pz, this.stern, 8); pr.rotation.z = Math.PI / 2; }

    // ======== the iceberg ========
    this.berg = new THREE.Group(); this.berg.position.set(BERG.x, 0, BERG.z); R.add(this.berg);
    const iceM = lam({ color: "#e6f3ff", flatShading: true });
    for (let k = 0; k < 7; k++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), iceM);
      const s = 7 + hh(k, 40) * 7;
      m.scale.set(s, s * (1.3 + hh(k, 41)), s); m.position.set((hh(k, 42) - 0.5) * 16, s * 0.5, (hh(k, 43) - 0.5) * 12); m.rotation.set(hh(k, 44) * 3, hh(k, 45) * 3, 0);
      m.castShadow = true; m.receiveShadow = true; this.berg.add(m);
    }

    // ======== a lifeboat (the one that picks him up) ========
    this.boat = new THREE.Group(); R.add(this.boat);
    const boatShape = (h: number, y0: number, m: THREE.Material, sc = 1) => {
      const pts: [number, number][] = []; for (let i = 0; i <= 20; i++) { const t = -1 + (2 * i) / 20; pts.push([3.6 * t, 1.1 * Math.sqrt(Math.max(0, 1 - t ** 4))]); }
      for (let i = 20; i >= 0; i--) { const t = -1 + (2 * i) / 20; pts.push([3.6 * t, -1.1 * Math.sqrt(Math.max(0, 1 - t ** 4))]); }
      const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x * sc, z * sc)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0);
      const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; this.boat.add(mesh); return mesh;
    };
    boatShape(0.9, -0.5, whiteM); boatShape(0.12, 0.4, lam({ color: "#8a5a2a" }));
    boatShape(0.02, 0.2, lam({ color: "#6a4426" }), 0.92); // the floor inside, seen over the gunwale
    for (const x of [-1.8, 0, 1.8]) box(0.3, 0.08, 2.0, woodM, x, 0.36, 0, false, this.boat);

    // ======== the boat deck (x 400, 18 m above the sea) ========
    const deckPl = lam({ map: rep(planksHD(), 6, 2), color: "#d8c09a" });
    plane(26, 8, deckPl, 400, DY, 0.5);
    // the side of the hull down to the water, with portholes
    const hullSide = new THREE.Mesh(new THREE.PlaneGeometry(60, DY), hullM); hullSide.position.set(400, DY / 2, -3.6); hullSide.receiveShadow = true; R.add(hullSide);
    for (const y of [DY - 5, DY - 8.5, DY - 12]) { const g2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 2.6), new THREE.MeshBasicMaterial({ map: rep(ports, 2, 1), color: new THREE.Color(1.7, 1.5, 1.1), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); g2.position.set(400, y, -3.62); g2.layers.set(NOINK); R.add(g2); }
    // the deckhouse wall with lit windows, its roof
    box(26, 3.2, 0.4, whiteM, 400, DY + 1.6, 4.6, false);
    box(26, 0.3, 1.4, whiteM, 400, DY + 3.3, 4.2, false);
    for (let k = 0; k < 9; k++) { const w2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), glow(1.9, 1.6, 1.0)); w2.position.set(389 + k * 2.75, DY + 1.7, 4.38); w2.rotation.y = Math.PI; w2.layers.set(NOINK); R.add(w2); }
    for (let k = 0; k < 4; k++) { const lp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), glow(2.6, 2.2, 1.4)); lp.position.set(392 + k * 6, DY + 2.7, 4.3); lp.layers.set(NOINK); R.add(lp); }
    // the rail along the edge (z -3.3)
    for (let k = 0; k <= 52; k++) box(0.07, 1.05, 0.07, whiteM, 387 + k * 0.5, DY + 0.52, -3.3, false);
    for (const y of [0.35, 0.7, 1.05]) box(26, 0.07, 0.07, whiteM, 400, DY + y, -3.3, false);
    // deck chairs stacked by the deckhouse
    for (let k = 0; k < 6; k++) {
      const x = 405.8 + (k % 3) * 0.75, z = 1.6 + Math.floor(k / 3) * 1.4, y = DY;
      box(0.6, 0.06, 1.3, lam({ color: "#b9824a" }), x, y + 0.42, z, true); const back = box(0.6, 0.06, 0.8, lam({ color: "#c99258" }), x, y + 0.75, z + 0.85, true); back.rotation.x = 0.9;
      for (const dz of [-0.55, 0.55]) box(0.05, 0.42, 0.05, woodM, x, y + 0.21, z + dz, false);
    }
    // the lifeboat on its davits, hanging outboard of the rail
    const boatD = new THREE.Group(); boatD.position.set(BOAT_D.x, DY + 0.55, BOAT_D.z); R.add(boatD);
    { const save = this.boat; this.boat = boatD; boatShape(0.9, -0.5, whiteM); boatShape(0.12, 0.4, lam({ color: "#8a5a2a" })); boatShape(0.02, 0.2, lam({ color: "#6a4426" }), 0.92); this.boat = save; }
    for (const dx of [-3.4, 3.4]) {
      box(0.18, 3.6, 0.18, ironM, BOAT_D.x + dx, DY + 1.8, -3.5, false); box(0.18, 0.18, 1.4, ironM, BOAT_D.x + dx, DY + 3.55, -4.1, false);
      box(0.03, 2.6, 0.03, lam({ color: "#d9cfb0" }), BOAT_D.x + dx * 0.95, DY + 2.25, BOAT_D.z, false);
    }

    // ======== the bakery (x 3200) ========
    const tiles = ctex("tiles", 512, 512, (g) => { g.fillStyle = "#f1efe8"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#cfcac0"; g.lineWidth = 4; for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } });
    const floorK = stoneHD("kfloor", ["#b9a68a", "#a8957a", "#c4b294", "#ad9b80"], "#7a6a55");
    plane(9, 8, lam({ map: rep(floorK, 3, 3) }), KX, 0.002, 0);
    const tileM = lam({ map: rep(tiles, 4, 2) });
    wall(9, 4, tileM, KX, 2.6, Math.PI); wall(8, 4, tileM, KX - 4.2, -1, Math.PI / 2); wall(8, 4, tileM, KX + 4.4, -1, -Math.PI / 2);
    // the brick ovens with glowing mouths
    const brickM = lam({ map: rep(brick(), 2, 1), color: "#c98a6a" });
    box(3.4, 2.0, 1.0, brickM, KX - 0.2, 1.0, 2.05); box(3.6, 0.2, 1.1, brickM, KX - 0.2, 2.1, 2.05, false);
    for (const dx of [-1.0, 0.6]) {
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24, 0, Math.PI), glow(2.4, 1.1, 0.35)); mouth.position.set(KX - 0.2 + dx, 0.85, 1.54); mouth.rotation.y = Math.PI; mouth.layers.set(NOINK); R.add(mouth);
      const sq = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.35), glow(2.4, 1.1, 0.35)); sq.position.set(KX - 0.2 + dx, 0.68, 1.54); sq.rotation.y = Math.PI; sq.layers.set(NOINK); R.add(sq);
    }
    // tables loaded with bread, shelves of loaves
    const breadM = lam({ color: "#d9a050" }), breadM2 = lam({ color: "#c98a3e" });
    for (const [tx, tz] of [[KX + 2.4, 0.9], [KX - 2.7, 0.9]]) {
      box(1.8, 0.08, 0.9, woodM, tx, 0.9, tz); for (const dx of [-0.8, 0.8]) for (const dz of [-0.38, 0.38]) box(0.07, 0.9, 0.07, woodM, tx + dx, 0.45, tz + dz, false);
      for (let k = 0; k < 7; k++) { const b2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 4, 8), k % 2 ? breadM : breadM2); b2.rotation.z = Math.PI / 2; b2.rotation.y = (hh(k, 7) - 0.5) * 0.6; b2.position.set(tx - 0.6 + (k % 4) * 0.4, 1.0, tz - 0.25 + Math.floor(k / 4) * 0.4); b2.castShadow = true; R.add(b2); }
    }
    for (let s = 0; s < 3; s++) { box(2.4, 0.05, 0.4, woodM, KX + 2.6, 1.5 + s * 0.6, 2.35, false);
      for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), k % 2 ? breadM : breadM2); l.scale.y = 0.7; l.position.set(KX + 1.6 + k * 0.38, 1.62 + s * 0.6, 2.35); R.add(l); } }
    for (const lx of [KX - 1.6, KX + 1.6]) { const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glow(2.6, 2.2, 1.4)); b3.position.set(lx, 3.1, 0.4); b3.layers.set(NOINK); R.add(b3); cyl(0.01, 0.01, 0.9, ironM, lx, 3.6, 0.4); }

    // ======== Joughin's cabin (x 3600) ========
    const panel = lam({ map: rep(ctex("panel", 512, 512, (g) => { g.fillStyle = "#6a3a22"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "#4a2614"; g.lineWidth = 10; for (let i = 0; i < 4; i++) g.strokeRect(14 + (i % 2) * 256, 14 + Math.floor(i / 2) * 256, 228, 228); }), 3, 2) });
    plane(5, 5, lam({ map: rep(planksHD(), 1.2, 1.2), color: "#a07a5a" }), BX, 0.002, 0);
    wall(5, 3.2, panel, BX, 1.7, Math.PI); wall(5, 3.2, panel, BX - 2.0, 0, Math.PI / 2); wall(5, 3.2, panel, BX + 2.0, 0, -Math.PI / 2);
    // porthole with the moonlit sea
    const port = ctex("porthole", 256, 256, (g) => { g.fillStyle = "#1a2a5a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#2a4a7a"; g.fillRect(0, 150, 256, 106); g.fillStyle = "#e9efff"; g.beginPath(); g.arc(80, 70, 22, 0, 7); g.fill(); });
    const ph = new THREE.Mesh(new THREE.CircleGeometry(0.32, 28), new THREE.MeshBasicMaterial({ map: port })); ph.position.set(BX + 0.9, 1.75, 1.68); ph.rotation.y = Math.PI; ph.layers.set(NOINK); R.add(ph);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 28), lam({ color: "#c9a24a" })); rim.position.set(BX + 0.9, 1.75, 1.66); R.add(rim);
    // bunk, blanket, little table with an oil lamp
    box(2.0, 0.5, 0.9, woodM, BX - 0.9, 0.25, 1.2); box(1.9, 0.14, 0.85, lam({ color: "#8a2a30" }), BX - 0.9, 0.57, 1.2, false); box(0.5, 0.12, 0.7, whiteM, BX - 1.6, 0.68, 1.2, false);
    box(0.6, 0.05, 0.5, woodM, BX + 1.3, 0.75, 1.3); box(0.05, 0.75, 0.05, woodM, BX + 1.3, 0.37, 1.3, false);
    const lampB = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), glow(2.6, 2.0, 1.1)); lampB.position.set(BX + 1.3, 0.92, 1.3); lampB.layers.set(NOINK); R.add(lampB);

    // ======== the clinic, today (x 3800) ========
    plane(7, 7, lam({ color: "#d9dde2" }), CX, 0.002, 0);
    const clinicM = lam({ color: "#cfe8e4" });
    wall(7, 3.4, clinicM, CX, 2.0, Math.PI); wall(6, 3.4, clinicM, CX - 3.2, -1, Math.PI / 2); wall(6, 3.4, clinicM, CX + 3.2, -1, -Math.PI / 2);
    const win2 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.3), glow(1.5, 1.6, 1.7)); win2.position.set(CX - 1.6, 1.8, 1.98); win2.rotation.y = Math.PI; win2.layers.set(NOINK); R.add(win2);
    box(1.6, 0.06, 0.8, lam({ color: "#e9e6e0" }), CX - 0.6, 0.76, 1.2); for (const dx of [-0.75, 0.75]) box(0.05, 0.76, 0.7, lam({ color: "#9aa2aa" }), CX - 0.6 + dx, 0.38, 1.2, false);
    box(0.5, 0.35, 0.05, lam({ color: "#2a2e36" }), CX - 0.5, 1.0, 1.4); // a screen
    cyl(0.2, 0.16, 0.4, lam({ color: "#c9734a" }), CX + 2.5, 0.2, 1.5); const plant = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), lam({ color: "#4f9a5a" })); plant.position.set(CX + 2.5, 0.75, 1.5); plant.castShadow = true; R.add(plant);
    void V; void ironM;
  }

  private shotSun(id: number, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    const s = SHOTS[id - 1];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const indoor = s.place !== "mar" && s.place !== "cubierta";
    const az = THREE.MathUtils.degToRad((id % 2 ? 1 : -1) * (timeOf(id) === "golden" || indoor ? 135 : 62)), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** pose the liner for a shot; returns the world point where Joughin stands on the stern's rail (shot 10) */
  private poseShip(id: number, f: number) {
    const sh = this.ship, b = this.bow, s = this.stern;
    sh.visible = true; b.visible = true; s.visible = true;
    sh.position.set(0, 0, 0); sh.rotation.set(0, 0, 0); b.rotation.set(0, 0, 0); s.rotation.set(0, 0, 0); b.position.x = 5; s.position.x = 5;
    if (id === 1 || id === 2) { // far off, bow under, stern lifting
      sh.position.set(SHIP_FAR.x, -9, SHIP_FAR.z); sh.rotation.z = -0.3;
    } else if (id === 3) { // sailing toward the iceberg, stopping hard after the hit
      const u = Math.min(f, EV.crash) - SHIPS3, after = Math.max(0, f - EV.crash);
      sh.position.set(SHIP.x - 36 + 0.3 * u + 0.6 * (1 - Math.exp(-after / 8)), 0, SHIP.z); sh.rotation.y = 0;
    } else if (id === 9) { // the hull gives way: the stern falls back, the bow dives
      const k = smooth((f - (EV.split - 4)) / 26);
      sh.position.set(SHIP.x, -4 - 3 * k, SHIP.z); sh.rotation.z = -0.2;
      s.rotation.z = 0.17 * k; b.rotation.z = -0.32 * k; b.position.x = 5 + 1.6 * k;
    } else if (id === 10) { // the stern alone, standing up, sinking like a lift
      b.visible = false; s.rotation.z = -1.5;
      sh.updateMatrixWorld(true);
      const p = s.localToWorld(V(-49.4 - 5, 10.05, -4.7));
      sh.position.set(TIP.x - p.x, tipY(f) - p.y, 55.2 - p.z);
      sh.updateMatrixWorld(true);
      return s.localToWorld(V(-49.4 - 5, 10.05, -4.7));
    } else sh.visible = false;
    return null;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, S = SHOTS[id - 1], T = timeOf(id), night = T === "night", sea = S.place === "mar", indoor = !sea && S.place !== "cubierta";
    const [L, K] = TIME_L[T];
    const c = camAt(id, f);
    const pos: V3 = [...c.pos], look: V3 = [...c.look];
    cam.position.set(...pos); cam.up.set(0, 1, 0); cam.lookAt(...look); if (c.roll) cam.rotateZ(THREE.MathUtils.degToRad(c.roll));
    cam.fov = c.fov; cam.near = 0.05; cam.far = 5000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...look), dist = Math.min(cam.position.distanceTo(focus), 60), sunDir = this.shotSun(id, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, 160);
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
    this.fog.near = indoor ? 40 : night ? 160 : 260; this.fog.far = indoor ? 400 : night ? 1300 : 2200;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.quaternion.copy(cam.quaternion); m.visible = !night; }
    this.moon.visible = night && !indoor; this.moon.position.set(cam.position.x - 300, cam.position.y + 320, cam.position.z + 700); this.moon.lookAt(cam.position);
    this.seaTex.offset.set((t * 0.004) % 1, (t * 0.011) % 1);

    // ---- the ship, the iceberg, the lifeboat ----
    const rail = sea ? this.poseShip(id, f) : (this.ship.visible = false, null);
    this.berg.visible = id === 3;
    const boatIn = id === 12 ? smooth((f - EV.boat) / (W("bote") + 4 - EV.boat)) : 1;
    this.boat.visible = id === 12 || id === 14;
    const bx = JW.x - 1.4 - 9 * (1 - boatIn), bz = JW.z + 1.9, bob = 0.05 * Math.sin(t * 2.1);
    this.boat.position.set(bx, bob, bz); this.boat.rotation.set(0, 0.06, 0.02 * Math.sin(t * 1.7));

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
      if (!pose.noBlob && d * scale < 60) blob(st, sunDir, x, y, z, scale, night ? 0.6 : 1);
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
    /** head and shoulders above the water: the card sinks to its chest, bobbing and (if cold) shivering */
    const WET = -1.12;
    const floatChairs = (cx: number, cz: number, n: number, r: number, y0 = 0.03, seed = 0) => {
      for (let k = 0; k < n; k++) {
        const a = hh(k, 50 + seed) * Math.PI * 2, d = 1.5 + hh(k, 51 + seed) * r;
        flatFx("chairTop", 256, 384, chairTop, cx + Math.cos(a) * d, y0 + 0.02 * Math.sin(t * 2 + k), cz + Math.sin(a) * d, 0.62, 0.95, hh(k, 52 + seed) * 6.28);
      }
    };

    // ---- the open sea ----
    if (sea) {
      if (id === 1) floatChairs(-1.5, 7, 9, 7, 0.03, 3);
      if (id === 2 || id === 12) {
        floatChairs(JW.x, JW.z, 7, 6);
        const shiver = 0.012 * Math.sin(f * 2.7);
        const raise = id === 2 && f >= EV.drink1 ? "drink" : id === 2 && f >= W("gracias") - 4 ? "bottle" : null;
        actor("joughin", "joughin", JOUGHIN_WET, JW.x + shiver, JW.z, { prop: raise, wave: id === 12 && f >= W("bote") - 4 ? 0.8 : undefined }, 1, { dy: WET + 0.04 * Math.sin(t * 2.2), noBlob: true });
        if (id === 12) SAILOR.forEach((o, k) => actor(`row${k}`, "rowers", o, this.boat.position.x - 1.8 + k * 1.6, this.boat.position.z + 0.15, { mode: "sit", wave: k === 1 && f >= W("rescató") - 2 ? 1 : undefined }, 20 + k, { dy: 0.4 + bob, noBlob: true }, k % 2 ? 1 : -0.8));
      }
      if (id === 11) {
        floatChairs(-3, 14, 9, 8, 0.03, 7);
        const spots: [number, number][] = [[-4.3, 10.6], [-2.4, 11.4], [-0.6, 13.5], [-5.4, 14], [-1.5, 9.2]];
        spots.forEach(([x, z], k) => actor(`swim${k}`, "swimmers", SWIMMER[k % 4], x + 0.02 * Math.sin(f * 2.9 + k), z, {}, 30 + k, { dy: WET + 0.04 * Math.sin(t * 2 + k), noBlob: true }, k % 2 ? 1 : -0.9));
      }
      if (id === 10 && rail) {
        const into = clamp01((f - W("mojó")) / 10);
        const y = into > 0 ? rail.y + (WET - rail.y) * smooth(into) : rail.y;
        actor("joughin", "joughin", JOUGHIN_WET, rail.x, rail.z, { tilt: into > 0 ? 0 : -4 }, 1, { dy: y, noBlob: true });
        if (tipY(f) < 9) flatFx(`foam|${Math.round(clamp01((9 - tipY(f)) / 9) * 6)}`, 512, 512, foamDraw(clamp01((9 - tipY(f)) / 9)), rail.x - 1, 0.06, 59, 18, 18);
      }
      if (id === 3 && f >= EV.crash) burst(BERG.x - 14, 9, BERG.z + 4, EV.crash, 9, "#e6f3ff");
      if (id === 9) burst(SHIP.x + 5, 14, SHIP.z - 7, EV.split, 14, "#ffcf7a");
      if (id === 14) {
        floatChairs(JW.x + 2, JW.z + 3, 5, 7, 0.03, 11);
        actor("joughin", "joughin", JOUGHIN_BLANKET, this.boat.position.x + 0.9, this.boat.position.z - 0.35, { mode: "sit", wave: f >= W("sabe") - 2 ? 0.6 : undefined }, 1, { dy: 0.45 + bob, noBlob: true });
        SAILOR.slice(0, 2).forEach((o, k) => actor(`row${k}`, "rowers", o, this.boat.position.x - 1.4 - k * 1.5, this.boat.position.z + 0.2, { mode: "sit" }, 20 + k, { dy: 0.4 + bob, noBlob: true }, k % 2 ? 1 : -0.8));
      }
    }
    // ---- the boat deck ----
    if (S.place === "cubierta") {
      if (id === 6) {
        actor("officer", "deck", OFFICER, 397.2, -2.3, { wave: f >= W("subir") - 2 && f < W("niños") + 10 ? 0.7 : undefined }, 8, { dy: DY });
        PASSENGER.forEach((o, k) => actor(`pass${k}`, "deck", o, BOAT_D.x - 2.4 + k * 1.2, BOAT_D.z + 0.1, { mode: "sit" }, 40 + k, { dy: DY + 0.65, noBlob: true }, k % 2 ? 1 : -0.8));
        actor("joughin", "joughin", JOUGHIN, JD.x, JD.z, { prop: f >= W("ayuda") - 2 && f < W("pero", 2) - 2 ? "point" : null }, 1, { dy: DY });
      }
      if (id === 8) {
        const throwing = f >= W("tira") - 8 && f < W("decenas") + 10;
        actor("joughin", "joughin", JOUGHIN, JC.x, JC.z, { prop: throwing ? "chair" : null }, 1, { dy: DY });
        // chairs arc over the rail and fall 18 m to the sea, then float
        for (let k = 0; k < 7; k++) {
          const f0 = EV.chairs + k * 7, u = (f - f0) / 26;
          if (u < 0) continue;
          const x = JC.x - 0.4 + k * 0.35, z0 = JC.z - 0.4, z1 = -9.5 - (k % 3) * 2.2;
          if (u < 1) {
            const y = DY + 2.4 + 2.2 * u - (DY + 2.4 + 2.2) * u * u, z = z0 + (z1 - z0) * u;
            cardFx(`chairSide|${k % 2}`, 384, 256, chairSide, x, Math.max(0.2, y), z, 1.0, 0.68);
          } else {
            flatFx("chairTop", 256, 384, chairTop, x, 0.04, z1, 0.62, 0.95, k * 1.3);
            if (u < 1.5) flatFx(`foam|${Math.round((u - 1) * 12)}`, 512, 512, foamDraw((u - 1) * 2), x, 0.05, z1, 3, 3);
          }
        }
        // people in the water grabbing the chairs
        const spots: [number, number][] = [[404.6, -12.3], [406.6, -11.2], [405.8, -14.6], [403.8, -15.2]];
        spots.forEach(([x, z], k) => actor(`swim${k}`, "swimmers", SWIMMER[k % 4], x, z, { wave: f >= W("agarrarse") - 2 + k * 2 ? 0.9 : undefined }, 30 + k, { dy: WET + 0.04 * Math.sin(t * 2 + k), noBlob: true }, k % 2 ? 1 : -0.9));
      }
    }
    // ---- the bakery ----
    if (S.place === "cocina") {
      if (id === 4) {
        actor("joughin", "joughin", JOUGHIN, KX + JK.x - 200, JK.z, {}, 1);
        actor("baker0", "bakers", BAKER[0], KX - 2.5, 1.5, { prop: "bread" }, 11, {}, -0.8);
        actor("baker1", "bakers", BAKER[3], KX + 2.3, 1.6, {}, 12, {}, 1);
      }
      if (id === 5) {
        const u0 = W("manda") - 4;
        BAKER.forEach((o, k) => {
          const x = KX - 4.2 + k * 1.15 + 1.7 * Math.max(0, (f - u0) / FPS);
          actor(`baker${k}`, "bakers", o, x, -0.4 + (k % 2) * 0.35, { mode: "march", phase: gait(t + k * 0.13, 2.0), lift: 70, prop: "bread" }, 11 + k, {}, k % 2 ? 1 : -0.8);
        });
        actor("joughin", "joughin", JOUGHIN, KX + 3.6, 0.9, { prop: "point" }, 1);
      }
    }
    // ---- the cabin ----
    if (S.place === "cabina") {
      actor("joughin", "joughin", JOUGHIN, BX + JB.x - 600, JB.z, { prop: f >= EV.drink ? "drink" : "bottle" }, 1);
    }
    // ---- the clinic ----
    if (S.place === "consultorio") {
      actor("doctor", "doctor", DOCTOR, CX + DOC.x - 800, DOC.z, { prop: f < W("alcohol") - 2 ? "paper" : "point" }, 7);
      const k = clamp01((f - W("perder") + 4) / 22);
      cardFx(`chart|${Math.round(k * 12)}`, 1024, 1280, chartDraw(Math.round(k * 12) / 12), CX + CHART.x - 800, CHART.y, CHART.z, 1.0, 1.25);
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
const SHIPS3 = W("abril");
