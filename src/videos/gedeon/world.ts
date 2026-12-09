// «Gedeón y los 300»: the valley of Jezreel as one three.js world posed per frame (pure function of shot id + frame),
// built like the David short's valley (painted sky by elevation, two-tone materials, painted ground, flat cartoon
// clouds, lit character cards with contact blobs, world ink).
// Layout: the spring of Harod runs along z = 0; Israel on the ridge at z <= -55 (y 20), the Midianites on the ridge at
// z >= 55 with their tents around MCAMP; the 300 surround that camp at night on a ring. The parade for the explanation
// is at x 420, the modern house and the police cars at x 600.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, FrontOpts, SKINS, fxBurst, Prop } from "./toon";
import { Pool, Actor, Fx, Stage, tier, light2D, blob, BODY } from "./troop";
import { Crowd, atlas } from "./crowd";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY } from "./paint";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, gait, worldF, EV, clamp01, V3, timeOf, Time, QUOTES, mouthOpen, W,
  GID, LAP, GID_B, G300, INS, MCAMP, RING_R, RING_G, TRUMP, HOUSE, MAN } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 40, sunCol: "#fff0d8" };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.0 };
const NIGHT: LightPreset = { ...LIGHTS.day, el: 35, lit: [0.42, 0.52, 0.95], shade: [0.08, 0.1, 0.22], lift: [0.03, 0.04, 0.1],
  charTint: [0.7, 0.74, 1.0], charShade: 0.8, fog: "#1d2a55", sunCol: "#a9c1ff", sunI: 1.6, sky: "#2a3d78", ground: "#1a2238", hemiI: 0.35 };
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
  morning: [{ ...mixP(DAY, GOLD, 0.32), el: 24 }, mixP(DAYK, GOLDK, 0.3)],
  day: [DAY, DAYK],
  duel: [{ ...DAY, el: 58, lit: [1.72, 1.6, 1.38], shade: [0.22, 0.22, 0.3], lift: [0.03, 0.04, 0.09], sunI: 3.1 }, { ...DAYK, sat: 1.05 }],
  night: [NIGHT, NIGHTK],
  golden: [GOLD, GOLDK],
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lam = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const ss = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
export const ground = (x: number, z: number) => 20 * ss(22, 55, Math.abs(z)) * (1 - ss(240, 330, x));
const LIGHT = -2.1;

// ---------------- cast ----------------
const ISR_COL = ["#a8643a", "#d9c49a", "#7a8a4a", "#b8813f", "#8a5a3a", "#cdb48a"];
const ISR_CLOTH = ["#e9dfc6", "#f1ead8", "#d7c7a3", "#e2d2b0"];
const israelite = (v: number): Outfit => ({
  jacket: ISR_COL[v % 6], pants: "#6b5238", boots: "#5a3b22", hat: "headcloth", cap: ISR_CLOTH[v % 4], hair: "#5a3b22",
  skin: [SKINS[1], SKINS[2], SKINS[3]][v % 3], beard: v % 2 ? "#3a2618" : undefined,
} as Outfit);
const israeliteSpear = (v: number): Outfit => ({ ...israelite(v), spear: v % 3 !== 1 } as Outfit);
const MID_COL = ["#3a2a4a", "#8a1f2a", "#2a4a5a", "#5a2a2a", "#1f3a3a", "#6a3a1a"];
const MID_CAP = ["#c0353a", "#1c1c24", "#e8c45a", "#2f6fae"];
const midianite = (v: number): Outfit => ({
  jacket: MID_COL[v % 6], pants: "#2a2228", boots: "#3a2618", hat: "headcloth", cap: MID_CAP[v % 4], spear: true,
  skin: [SKINS[1], SKINS[2], SKINS[3]][(v + 1) % 3], beard: "#1c1410",
} as Outfit);
const midianiteBare = (v: number): Outfit => ({ ...midianite(v), spear: false } as Outfit);
const GIDEON: Outfit = { jacket: "#2f5f9a", pants: "#6b5238", boots: "#5a3b22", hat: "headcloth", cap: "#f1ead8", beard: "#4a2e1c",
  skin: SKINS[2], belt: "#7a4e22", sword: true } as Outfit;
const PAJAMA: Outfit = { jacket: "#8fb6e0", pants: "#8fb6e0", boots: "#e8e0d0", hat: "hair", hair: "#3a2618", skin: SKINS[2], buttons: "#ffffff" };

const grid = (x0: number, x1: number, z0: number, z1: number, step: number, seed: number) => {
  const out: { x: number; z: number; y: number; r: number }[] = [];
  let i = 0;
  for (let z = z0; z <= z1; z += step) for (let x = x0; x <= x1; x += step) {
    const px = x + (hh(i, seed) - 0.5) * step * 0.6, pz = z + (hh(i, seed + 1) - 0.5) * step * 0.6;
    out.push({ x: px, z: pz, y: ground(px, pz), r: hh(i, seed + 2) }); i++;
  }
  return out;
};
const shuffled = <T extends { r: number }>(a: T[]) => [...a].sort((p, q) => p.r - q.r);
const ISR_FRONT = Array.from({ length: 22 }, (_, k) => ({ x: -13.2 + k * 1.25 + (hh(k, 1) - 0.5) * 0.3, z: GID.z - 1.8 - (k % 2) * 0.7, v: (k * 5) % 12, i: k }))
  .filter((s) => Math.abs(s.x) > 1.1);
const MID_FRONT = Array.from({ length: 24 }, (_, k) => ({ x: -14 + k * 1.2 + (hh(k, 2) - 0.5) * 0.3, z: 60.5 + (k % 2) * 0.7, v: (k * 7) % 12, i: k }));
const DRINKERS = Array.from({ length: 19 }, (_, k) => ({ x: -10.4 + k * 1.15 + (hh(k, 5) - 0.5) * 0.3, z: -1.75 - hh(k, 6) * 0.25, v: (k * 5 + 1) % 12, i: k }))
  .filter((s) => Math.abs(s.x - LAP.x) > 0.8 && Math.abs(s.x + 5.2) > 0.6 && Math.abs(s.x - 6.4) > 0.6);
const LAPPERS = [{ x: LAP.x, z: LAP.z, v: 3 }, { x: -5.2, z: -2.6, v: 8 }, { x: 6.4, z: -2.7, v: 5 }];
const RING = Array.from({ length: 300 }, (_, k) => { const a = (k / 300) * Math.PI * 2; return { x: MCAMP.x + RING_R * Math.cos(a), z: MCAMP.z + RING_R * Math.sin(a), k }; });
const RING_NEAR = RING.filter((p) => p.k !== 225 && Math.abs(p.k - 225) <= 18);
const CAMP_TENTS = Array.from({ length: 26 }, (_, k) => {
  const a = hh(k, 120) * Math.PI * 2, d = 6 + hh(k, 121) * 32;
  return { x: MCAMP.x + Math.cos(a) * d, z: MCAMP.z + 4 + Math.sin(a) * d * 0.8, c: ["#3a2a4a", "#8a5a3a", "#5a2a2a", "#cdb48a", "#2a4a5a"][k % 5], i: k };
}).filter((t) => !(Math.abs(t.x) < 7 && t.z < MCAMP.z + 2));
const CAMP_FIRES = [[-6, 108], [5, 114], [-2, 121], [9, 106], [-12, 116], [14, 120]] as const;
const CHAOS = [
  { x: -1.6, z: MCAMP.z - 5.2, v: 1, sw: 1, fc: 1 as const }, { x: 0.3, z: MCAMP.z - 5.4, v: 4, sw: 1, fc: -1 as const },
  { x: 2.6, z: MCAMP.z - 3.6, v: 7, sw: 1, fc: 1 as const }, { x: 4.2, z: MCAMP.z - 3.4, v: 2, sw: 1, fc: -1 as const },
  { x: -4.4, z: MCAMP.z - 2.6, v: 9, sw: 0, fc: 0 as const }, { x: -0.8, z: MCAMP.z - 0.8, v: 5, sw: 0, fc: 0 as const },
  { x: 1.8, z: MCAMP.z + 0.6, v: 10, sw: 0, fc: 0 as const }, { x: -3, z: MCAMP.z + 1.4, v: 3, sw: 1, fc: 1 as const },
];
const RUNNERS = Array.from({ length: 10 }, (_, k) => ({ x: -7 + k * 1.6 + (hh(k, 130) - 0.5), z0: MCAMP.z + 2 + hh(k, 131) * 10, sp: 4 + hh(k, 132) * 2, v: k % 12, i: k }));
const TREES = Array.from({ length: 70 }, (_, k) => {
  const side = k % 2 ? 1 : -1, x = -150 + hh(k, 40) * 300, z = side * (28 + hh(k, 41) * 120);
  return { x, z, s: 0.8 + hh(k, 42) * 0.7, i: k };
}).filter((t) => !(Math.abs(t.x) < 26 && Math.abs(t.z) > 52 && Math.abs(t.z) < 104) && !(Math.abs(t.x) < 14 && Math.abs(t.z) < 36)
  && Math.hypot(t.x - MCAMP.x, t.z - MCAMP.z) > RING_R + 8);
const TENTS = Array.from({ length: 16 }, (_, k) => ({ x: -70 + k * 9 + hh(k, 50) * 4, z: -100 - hh(k, 51) * 18, c: ["#e9dfc6", "#8a5a3a", "#5a3a2a", "#cdb48a"][k % 4] }));
const POLICE = Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2 + 0.3; return { x: HOUSE.x + Math.cos(a) * 11, z: HOUSE.z + Math.sin(a) * 11, yaw: -a, k }; })
  .filter((c) => !(c.z > 4 && Math.abs(c.x - MAN.x) < 4));
const NEIGH = Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2 + 0.2, d = 26 + hh(k, 140) * 14; return { x: HOUSE.x + Math.cos(a) * d, z: HOUSE.z + Math.sin(a) * d, s: 0.8 + hh(k, 141) * 0.4, k }; });

// ---------------- 2D effect drawings ----------------
/** the insert: a big clay jar; the torch goes down into it (k 0..1) and only its glow shows */
const jarInsert = (k: number) => (p: Pen) => { // 256 x 320
  const ty = 40 + 150 * k;
  if (k < 0.98) {
    p.poly([[122, ty], [134, ty], [133, ty + 170], [123, ty + 170]], "#7a4e2a", 4);
    p.poly([[100, ty + 6], [116, ty - 46], [126, ty - 26], [138, ty - 74], [160, ty - 18], [150, ty + 8], [128, ty + 14]], "#ff8a1e", 4);
    p.poly([[114, ty + 4], [126, ty - 22], [136, ty - 40], [146, ty - 10], [134, ty + 8]], "#ffd84a", 0);
  }
  p.ell(128, 228, 78, 82, "#b8653a", 7);
  p.poly([[96, 132], [160, 132], [154, 164], [102, 164]], "#a8583a", 6);
  p.ell(128, 130, 36, 12, k > 0.6 ? "#ffb347" : "#3a2216", 6);
  p.stroke([[66, 214], [190, 214]], 6, "#8a4426");
  p.arc(100, 200, 26, 40, 200, 280, 8, "rgba(255,230,200,0.6)");
};
const shardDraw = (u: number) => (p: Pen) => { // 256 x 256: clay shards flying out
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + 0.4, d = 30 + 110 * u, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.8 + 60 * u * u;
    p.g.save(); p.g.translate(x, y); p.g.rotate(a + u * 6);
    p.poly([[-12, -6], [10, -10], [14, 6], [-8, 10]], k % 2 ? "#b8653a" : "#a8583a", 3); p.g.restore();
  }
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
  private israel: Crowd; private midian: Crowd; private band: Crowd; private bandWin: Crowd; private troop: Crowd;
  private israelN: number;
  private moon: THREE.Mesh;
  private shaft: THREE.Mesh;
  private flames: THREE.InstancedMesh;
  private campFire: THREE.Mesh[] = [];
  private sirens: { red: THREE.MeshBasicMaterial; blue: THREE.MeshBasicMaterial };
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

    // ground: dry grass on one displaced plane for the valley and both ridges
    const geo = new THREE.PlaneGeometry(1600, 1600, 560, 560).rotateX(-Math.PI / 2);
    const pa = geo.attributes.position;
    const vc = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i);
      pa.setY(i, ground(x, z));
      const n = 0.5 * Math.sin(x * 0.043 + Math.sin(z * 0.031) * 2) + 0.35 * Math.sin(z * 0.057 + x * 0.021) + 0.25 * Math.sin((x - z) * 0.11);
      const w = 0.5 * Math.sin(x * 0.017 - z * 0.023 + 1.3);
      vc[i * 3] = 1 + 0.07 * n + 0.05 * w; vc[i * 3 + 1] = 1 + 0.06 * n; vc[i * 3 + 2] = 1 - 0.02 * n - 0.06 * w;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(vc, 3));
    geo.computeVertexNormals();
    const grass = ctex("dryGrass", 1024, 1024, (g, r) => {
      g.fillStyle = "#b9ad5e"; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 40; i++) { const x0 = r() * 1024, y0 = r() * 1024, rr = 80 + r() * 240, c = ["205,186,112", "150,160,80", "176,150,86", "128,142,70"][i % 4];
        for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
          const x = x0 + ox, y = y0 + oy, gr = g.createRadialGradient(x, y, 0, x, y, rr);
          gr.addColorStop(0, `rgba(${c},0.45)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); } }
      g.lineWidth = 2; g.lineCap = "round";
      for (let i = 0; i < 1600; i++) { const x = r() * 1024, y = r() * 1024, h = 6 + r() * 10; g.strokeStyle = r() < 0.5 ? "rgba(225,205,130,0.45)" : "rgba(110,120,55,0.4)"; g.beginPath(); g.moveTo(x - 3, y - h); g.lineTo(x, y); g.lineTo(x + 3, y - h * 0.8); g.stroke(); }
    });
    const groundM = lam({ map: rep(grass, 130, 130), color: "#ffffff", vertexColors: true });
    const land = new THREE.Mesh(geo, groundM); land.receiveShadow = true; R.add(land);
    // the spring of Harod: a ribbon of water with pebble banks
    const water = ctex("brook", 512, 128, (g, r) => {
      g.fillStyle = "#3d9ac0"; g.fillRect(0, 0, 512, 128);
      for (let i = 0; i < 70; i++) { g.strokeStyle = r() < 0.5 ? "rgba(160,225,240,0.7)" : "rgba(30,110,150,0.6)"; g.lineWidth = 2 + r() * 2; const x = r() * 512, y = 14 + r() * 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + r() * 26, y + (r() - 0.5) * 3); g.stroke(); }
    });
    const brook = new THREE.Mesh(new THREE.PlaneGeometry(1000, 2.6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: rep(water, 250, 1), color: "#ffffff" }));
    brook.position.set(-200, 0.04, 0); R.add(brook);
    const bank = ctex("bank", 512, 128, (g, r) => {
      g.fillStyle = "#cbbf9f"; g.fillRect(0, 0, 512, 128);
      for (let i = 0; i < 500; i++) { g.fillStyle = ["#e7dfcc", "#b3a88f", "#d8cfb8", "#9e937c"][i % 4]; g.beginPath(); g.ellipse(r() * 512, r() * 128, 2 + r() * 6, 1.5 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
    });
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1.4).rotateX(-Math.PI / 2), lam({ map: rep(bank, 250, 1) })); b.position.set(-200, 0.03, s * 1.95); b.receiveShadow = true; R.add(b); }
    for (let k = 0; k < 50; k++) {
      const x = (hh(k, 66) < 0.5 ? -1 : 1) * (12 + hh(k, 60) * 40), z = (hh(k, 61) < 0.5 ? -1 : 1) * (1.6 + hh(k, 62) * 3), s = 0.12 + hh(k, 63) * 0.2;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), lam({ color: ["#bdb39b", "#a89e88", "#cfc6b0"][k % 3] }));
      m.position.set(x, s * 0.3, z); m.scale.y = 0.6; m.rotation.set(hh(k, 64) * 3, hh(k, 65) * 3, 0); m.castShadow = true; R.add(m);
    }
    const trunkM = lam({ color: "#6b4a2e" }), leafM = [lam({ color: "#6f8f3a" }), lam({ color: "#7d9a44" }), lam({ color: "#5f7f34" })];
    for (const t of TREES) {
      const y = ground(t.x, t.z), tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * t.s, 0.34 * t.s, 2.2 * t.s, 8), trunkM);
      tr.position.set(t.x, y + 1.1 * t.s, t.z); tr.castShadow = true; R.add(tr);
      for (let k = 0; k < 3; k++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(1.5 * t.s * (1 - k * 0.15), 16, 12), leafM[(t.i + k) % 3]);
        b.position.set(t.x + (k - 1) * 1.1 * t.s, y + (2.9 + (k % 2) * 0.7) * t.s, t.z + (hh(t.i, k) - 0.5) * t.s); b.scale.y = 0.78; b.castShadow = true; R.add(b);
      }
    }
    // Israel's tents behind the army; the Midianite camp: dark tents around MCAMP
    for (const [k, t] of [...TENTS, ...CAMP_TENTS].entries()) {
      const y = ground(t.x, t.z), m = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.4, 4), lam({ color: t.c }));
      m.position.set(t.x, y + 1.7, t.z); m.rotation.y = Math.PI / 4 + hh(k, 54) * 0.4; m.castShadow = true; R.add(m);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), trunkM); pole.position.set(t.x, y + 3.8, t.z); R.add(pole);
    }
    const bushM = [lam({ color: "#6d8a3a" }), lam({ color: "#7f9443" }), lam({ color: "#5a7532" })], rockM = [lam({ color: "#bfb49a" }), lam({ color: "#a99f88" }), lam({ color: "#d2c8af" })];
    const clear = (x: number, z: number) => (x > -14 && x < 12 && z > -18 && z < 6);
    for (let k = 0; k < 260; k++) {
      const x = -90 + hh(k, 70) * 180, z = -52 + hh(k, 71) * 104;
      if (clear(x, z)) continue;
      const y = ground(x, z), s = 0.5 + hh(k, 72) * 0.9;
      if (k % 3) {
        for (let j = 0; j < 2 + (k % 2); j++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(s * (1 - j * 0.2), 12, 8), bushM[(k + j) % 3]);
          b.position.set(x + (j - 0.8) * s * 0.9, y + s * 0.45, z + (hh(k, 73 + j) - 0.5) * s); b.scale.y = 0.7; b.castShadow = true; R.add(b);
        }
      } else {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 0.9, 0), rockM[k % 3]);
        b.position.set(x, y + s * 0.25, z); b.scale.set(1.2, 0.65, 1); b.rotation.set(hh(k, 74) * 3, hh(k, 75) * 3, 0); b.castShadow = true; R.add(b);
      }
    }
    // standards over Israel's army
    for (let k = 0; k < 14; k++) {
      const x = -58 + k * 9 + hh(k, 80) * 4, z = -(66 + hh(k, 82) * 16), y = ground(x, z);
      if (Math.abs(x) < 4) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 6), trunkM); pole.position.set(x, y + 2.6, z); R.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), lam({ color: ["#c0353a", "#2f5fae", "#6a3a96"][k % 3] }));
      cloth.position.set(x + 0.72, y + 4.6, z); R.add(cloth);
    }
    // camp fires: Israel's (smoke by day), the Midianites' (glowing at night)
    const fireM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.1, 0.3) });
    for (let k = 0; k < 7; k++) {
      const x = -48 + k * 15 + hh(k, 90) * 5, z = -104 - hh(k, 91) * 10, y = ground(x, z);
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 8), fireM); fire.position.set(x, y + 0.55, z); fire.layers.set(NOINK); R.add(fire);
      for (let j = 0; j < 6; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#f2ece2", transparent: true, depthWrite: false, fog: true })); m.layers.set(NOINK); R.add(m); this.smoke.push({ m, x, y, z, j }); }
    }
    for (const [x, z] of CAMP_FIRES) {
      const y = ground(x, z);
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 8), fireM); fire.position.set(x, y + 0.65, z); fire.layers.set(NOINK); R.add(fire); this.campFire.push(fire);
      for (let j = 0; j < 5; j++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6), trunkM); l.position.set(x, y + 0.1, z); l.rotation.set(Math.PI / 2, (j / 5) * Math.PI, 0); R.add(l); }
    }
    // distant hills
    const hillM = lam({ map: rep(grass, 30, 10), color: "#e8dcc0" });
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2 + hh(k, 7), d = 520 + hh(k, 8) * 200;
      if (Math.cos(a) * d > 150) continue;
      const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hillM);
      h.position.set(Math.cos(a) * d, 8, Math.sin(a) * d); h.scale.set(140 + hh(k, 9) * 90, 40 + hh(k, 10) * 40, 90 + hh(k, 11) * 50);
      h.receiveShadow = true; R.add(h);
    }
    // the crowds: Israel on its ridge (thinned out on «se van»), the Midianites, the 300 at the spring and at dawn,
    // the troop behind the trumpeter
    const iAt = atlas(Array.from({ length: 12 }, (_, i) => israeliteSpear(i)), LIGHT);
    const mAt = atlas(Array.from({ length: 12 }, (_, i) => midianite(i)), LIGHT);
    const bAt = atlas(Array.from({ length: 8 }, (_, i) => israelite(i)), LIGHT);
    const wAt = atlas(Array.from({ length: 8 }, (_, i) => israelite(i)), LIGHT, (i) => ({ prop: (i % 2 ? "torch" : "horn") as Prop, expr: "shout" }));
    const tAt = atlas(Array.from({ length: 8 }, (_, i) => israeliteSpear(i)), LIGHT);
    const ip = shuffled(grid(-70, 70, -100, GID.z - 3.6, 1.0, 40));
    this.israel = new Crowd(R, iAt, ip, 1.7); this.israelN = ip.length;
    this.midian = new Crowd(R, mAt, grid(-80, 80, 63, 102, 0.95, 44), 3.1);
    const bp = grid(-8, 8, -17, -7.6, 0.75, 46);
    this.band = new Crowd(R, bAt, bp, 2.3);
    this.bandWin = new Crowd(R, wAt, bp, 2.9);
    this.troop = new Crowd(R, tAt, grid(TRUMP.x - 6.5, TRUMP.x + 6.5, -16, -2.2, 0.95, 48), 3.7);
    // the shaft of light on Gideon
    this.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.3, 70, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.2, 0.95), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.shaft.position.set(GID.x, ground(GID.x, GID.z) + 35, GID.z); this.shaft.layers.set(NOINK); R.add(this.shaft);
    // the 300 torch flames on the ring (only those not drawn as cards)
    this.flames = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), RING.length);
    this.flames.layers.set(NOINK); this.flames.frustumCulled = false; R.add(this.flames);
    // the modern house, its neighbours and the police cars
    const wall = lam({ color: "#efe3c8" }), roof = lam({ color: "#8a3a2a" }), win = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.4, 0.7) });
    const house = (x: number, z: number, s: number, yaw: number) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; g.scale.setScalar(s);
      const b = new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 6), wall); b.position.y = 2.1; b.castShadow = true; b.receiveShadow = true; g.add(b);
      const r = new THREE.Mesh(new THREE.ConeGeometry(5.4, 2.6, 4), roof); r.position.y = 5.5; r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.86); g.add(r);
      for (const wx of [-2.2, 2.2]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), win); w.position.set(wx, 2.4, 3.01); w.layers.set(NOINK); g.add(w); }
      R.add(g); return g;
    };
    const h0 = house(HOUSE.x, HOUSE.z, 1, 0);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.6) }));
    door.position.set(0, 1.1, 3.02); door.layers.set(NOINK); h0.add(door);
    for (const n of NEIGH) house(n.x, n.z, n.s, Math.atan2(HOUSE.x - n.x, HOUSE.z - n.z));
    const road = new THREE.Mesh(new THREE.CircleGeometry(16, 48).rotateX(-Math.PI / 2), lam({ color: "#4a4a52" })); road.position.set(HOUSE.x, 0.02, HOUSE.z); road.receiveShadow = true; R.add(road);
    this.sirens = { red: new THREE.MeshBasicMaterial({ color: "#ff2030" }), blue: new THREE.MeshBasicMaterial({ color: "#2050ff" }) };
    const carW = lam({ color: "#f4f4f4" }), carK = lam({ color: "#1c1c24" }), glass = lam({ color: "#26344a" });
    for (const c of POLICE) {
      const g = new THREE.Group(); g.position.set(c.x, 0, c.z); g.rotation.y = c.yaw;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 4.3), carW); body.position.y = 0.6; body.castShadow = true; g.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 2.2), carK); band.position.y = 0.6; g.add(band);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 2.2), glass); cab.position.set(0, 1.2, -0.2); g.add(cab);
      for (const [wx, wz] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 14), carK); w.rotation.z = Math.PI / 2; w.position.set(wx, 0.36, wz); g.add(w); }
      for (const [s, m] of [[-1, this.sirens.red], [1, this.sirens.blue]] as const) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.36), m); l.position.set(s * 0.34, 1.6, -0.2); l.layers.set(NOINK); g.add(l); }
      R.add(g);
    }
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
    const fw = worldF(f), t = fw / FPS, S = SHOTS[id - 1], T = timeOf(id), night = T === "night";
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
    for (const m of this.clouds) { m.quaternion.copy(cam.quaternion); m.visible = !night; }
    this.moon.visible = night; this.moon.position.set(cam.position.x - 260, cam.position.y + 300, cam.position.z + 700); this.moon.lookAt(cam.position);
    for (const p of this.smoke) {
      const u = (((t / 4 + p.j / 6 + hh(p.x, 3)) % 1) + 1) % 1, r = 0.4 + u * 1.3;
      p.m.position.set(p.x + u * 4, p.y + 1.0 + u * 9, p.z - u * 1.5); p.m.scale.setScalar(r); p.m.visible = !night;
      (p.m.material as THREE.MeshBasicMaterial).opacity = 0.5 * smooth(u / 0.15) * (1 - smooth((u - 0.4) / 0.6));
    }
    for (const [k, m] of this.campFire.entries()) { m.visible = night; m.scale.set(1, 1 + 0.25 * Math.sin(t * 13 + k * 2), 1); }
    // crowds per shot
    const ridge = id <= 7;
    this.israel.mesh.visible = ridge || id === 8;
    const left = id < 6 ? 1 : id > 6 ? 10 / 32 : 1 - (22 / 32) * smooth((f - EV.leave0) / (EV.leave1 - EV.leave0));
    this.israel.mesh.count = Math.round(this.israelN * left);
    this.midian.mesh.visible = !night && id <= 12;
    this.band.mesh.visible = id === 10 || id === 11 || id === 12;
    this.bandWin.mesh.visible = id === 20;
    this.troop.mesh.visible = id === 16;
    this.shaft.visible = false;
    (this.shaft.material as THREE.MeshBasicMaterial).opacity = 0.11 + 0.03 * Math.sin(t * 3);
    // the ring's flames: faint jar glow until the smash, then torches
    const ringOn = id >= 13 && id <= 15 || id === 19, lit = f >= EV.ring;
    this.flames.visible = ringOn;
    if (ringOn) {
      const m = new THREE.Matrix4(), col = new THREE.Color();
      for (const p of RING) {
        const near = id !== 19 && Math.abs(p.k - 225) <= 18, y = ground(p.x, p.z);
        const on = lit || (id === 14 && f >= EV.smash && Math.abs(p.k - 225) < 30);
        const dc = Math.max(1, cam.position.distanceTo(this.v.set(p.x, y + 2.4, p.z)) / 18);
        const s = near ? 0.0001 : (on ? 1.3 * (1 + 0.18 * Math.sin(t * 17 + p.k)) : 0.9) * Math.min(dc, 4) ** 0.7;
        m.makeScale(s, s * (on ? 1.5 : 1), s).setPosition(p.x, y + (on ? 2.5 : 1.3), p.z);
        this.flames.setMatrixAt(p.k, m);
        this.flames.setColorAt(p.k, on ? col.setRGB(2.6, 1.05, 0.22) : col.setRGB(1.1, 0.45, 0.1));
      }
      this.flames.instanceMatrix.needsUpdate = true; if (this.flames.instanceColor) this.flames.instanceColor.needsUpdate = true;
    }
    const on = Math.floor(t * 5) % 2 === 0;
    this.sirens.red.color.setRGB(on ? 4 : 0.4, on ? 0.3 : 0.03, on ? 0.4 : 0.05);
    this.sirens.blue.color.setRGB(on ? 0.06 : 0.4, on ? 0.12 : 0.9, on ? 0.5 : 5);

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
    type Pose = { fall?: number; fallDir?: [number, number]; dy?: number };
    const person = (who: string, o: Outfit, x: number, z: number, opts: FrontOpts, i: number, scale = 1, pose: Pose = {}) => {
      const gy = ground(x, z), y = gy + (pose.dy ?? 0);
      if (!visible(x, y + 1.1 * scale, z, 3.5 * scale)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2 * scale, z)) / scale, [w, h, k] = tier(d), near = d < 16;
      const o2 = { ...opts, light, seed: opts.seed ?? (i * 5 + 3) % 7 + 1, blink: near ? (opts.blink ?? lidAt(i)) : 0 };
      if (!near && !opts.expr?.startsWith("shock") && o2.expr !== "shout") o2.expr = "neutral";
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2), ...pose } as never);
      if (!pose.fall && d * scale < 60) blob(st, sunDir, x, gy, z, scale);
    };
    const shout = mouthOpen(f, QUOTES.grito);
    const A = (who: string, ph = 0, df = 0) => act(who, f - df, ph);

    // Gideon
    {
      const G = A("gedeon");
      const g = (x: number, z: number, o: FrontOpts) => person("gedeon", GIDEON, x, z, { mode: "stand", expr: G.expr, headTilt: G.headTilt, look: G.look, tilt: G.tilt, wave: G.wave, ...o }, 1, 1, { dy: G.dy });
      if (id <= 7 && id !== 2 && id !== 3 && id !== 6) g(GID.x, GID.z, { headTilt: (G.headTilt ?? 0) + (id === 1 || id === 5 || id === 7 ? -6 : 0) });
      if (id === 6) g(GID.x, GID.z, { wave: f > EV.leave0 ? undefined : 1, expr: f < EV.leave0 ? "stern" : "nervous" });
      if (id === 8 || id === 9) g(GID_B.x, GID_B.z, { expr: "stern", wave: undefined });
      if (id === 10) g(G300.x, G300.z, {});
      if (id === 11) g(G300.x, G300.z, { prop: f >= W("trompeta") - 4 ? "horn" : null, wave: undefined });
      if (id === 13) g(RING_G.x, RING_G.z, { prop: "jar", wave: undefined, expr: "stern" });
      if (id === 14) g(RING_G.x, RING_G.z, { prop: f < EV.smash ? "jarup" : "torch", wave: undefined });
      if (id === 15) g(RING_G.x, RING_G.z, { prop: "torchhorn", wave: undefined, expr: shout ? "shout" : G.expr });
      if (id === 20) g(G300.x, G300.z, { prop: f < W("sacar") - 2 ? "torch" : null, wave: f >= W("espada") - 2 ? 1 : undefined });
    }
    // Israel's front rank (shots 4-7); on «se van» two of three turn and walk off
    if ((id >= 4 && id <= 7) || id === 1) for (const s of ISR_FRONT) {
      const R = A("rank", s.i % 2 ? 1 : -0.7, s.i % 3);
      const goes = s.i % 3 !== 0, walk = id === 6 && goes ? clamp01((f - EV.leave0 - (s.i % 4) * 3) / 60) : id === 7 && goes ? 1 : 0;
      if (walk >= 1) continue;
      person(`i${s.v}`, israeliteSpear(s.v), s.x, s.z - walk * 9, { mode: walk > 0 ? "stroll" : "stand", phase: gait(t + s.i * 0.2, 1.6), expr: walk > 0 ? "nervous" : R.expr, facing: 0,
        headTilt: R.headTilt, tilt: R.tilt, look: R.look, raise: R.raise }, s.i + 10, 1, { dy: R.dy });
    }
    // the Midianite front rank (shot 3)
    if (id === 3) for (const s of MID_FRONT) { const M = A("midian", s.i % 2 ? 1 : -1, s.i % 4); person(`m${s.v}`, midianite(s.v), s.x, s.z, { mode: "stand", expr: M.expr, facing: 0, raise: M.raise, headTilt: M.headTilt }, s.i + 100, 1, { dy: M.dy }); }
    // at the spring: most kneel to drink, a few lap from their hand and keep watch
    if (id === 8 || id === 9) {
      for (const s of DRINKERS) { const D = A("drinkers", 1, s.i % 3); person(`d${s.v}`, israelite(s.v), s.x, s.z, { mode: "sit", expr: D.expr, headTilt: D.headTilt, facing: 0 }, s.i + 150, 1, { fall: 0.5, fallDir: [0, 1], dy: -0.15 }); }
      for (const [k, s] of LAPPERS.entries()) {
        const L2 = A("lapper", k ? -1 : 1, k * 3);
        person(`l${s.v}`, israelite(s.v), s.x, s.z, { mode: "stand", expr: L2.expr, headTilt: L2.headTilt, look: L2.look, prop: "cup" }, 170 + k, 1, { dy: L2.dy });
      }
    }
    // the band next to Gideon (spring / dusk)
    if (id === 10 || id === 11) for (const [k, x] of [-1.5, 1.6, -2.7, 2.8].entries()) {
      const B = A("band", k % 2 ? 1 : -1, k * 2), z = G300.z - 0.9 - (k > 1 ? 0.8 : 0);
      const prop: Prop = id === 11 ? (k === 0 ? "jar" : k === 1 ? "horn" : null) : null;
      person(`b${k}`, israelite(k + 2), x, z, { mode: "stand", expr: B.expr, headTilt: B.headTilt, look: B.look, prop }, 180 + k, 1, { dy: B.dy });
    }
    // the insert: the jar and the torch going in
    if (id === 12) {
      const k = smooth((f - EV.torchIn0) / (EV.torchIn1 - EV.torchIn0));
      st.fx.push({ key: `jar|${Math.round(k * 40)}`, cw: 256, ch: 320, draw: jarInsert(k), x: INS.x, y: INS.y, z: INS.z, w: 1.0, h: 1.25 });
    }
    // the ring at midnight: the near soldiers around Gideon
    if (id >= 13 && id <= 15) for (const p of RING_NEAR) {
      const B = A("band", p.k % 2 ? 1 : -1, p.k % 3);
      const prop: Prop = id === 13 ? "jar" : id === 14 ? (f < EV.smash + (p.k % 3) ? "jarup" : "torch") : "torchhorn";
      person(`r${p.k % 8}`, israelite(p.k % 8), p.x, p.z, { mode: "stand", expr: id === 15 && shout ? "shout" : B.expr, headTilt: B.headTilt, look: B.look, prop }, 200 + p.k, 1, { dy: B.dy });
    }
    if (id === 14 && f >= EV.smash && f < EV.smash + 12) {
      const u = (f - EV.smash) / 12;
      for (const p of [RING_G, ...RING_NEAR]) st.fx.push({ key: `shard|${Math.round(u * 10)}`, cw: 256, ch: 256, draw: shardDraw(u), x: p.x - 0.2, y: ground(p.x, p.z) + 2.0, z: p.z, w: 1.1, h: 1.1 });
      st.fx.push({ key: `burst|${Math.round(u * 8)}`, cw: 256, ch: 256, draw: (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, u, "#ffd58a", 10, 30, 230); }, x: RING_G.x, y: ground(RING_G.x, RING_G.z) + 2.2, z: RING_G.z - 0.3, w: 2.4, h: 2.4, soft: true });
    }
    // the explanation: one trumpeter in front of his troop
    if (id === 16) { const P = A("trumpeter"); person("trump", israelite(4), TRUMP.x, TRUMP.z, { mode: "stand", expr: P.expr, headTilt: P.headTilt, look: P.look, prop: "horn" }, 300, 1, { dy: P.dy }); }
    // the man in pyjamas at his door
    if (id === 17 || id === 18) { const M = A("man"); person("man", PAJAMA, MAN.x, MAN.z, { mode: "stand", expr: M.expr, headTilt: M.headTilt, look: M.look, wave: id === 18 && f >= W("ciudad") ? 1 : undefined }, 310, 1, { dy: M.dy }); }
    // the Midianite camp in the dark: they turn on each other and run
    if (id === 19) {
      for (const [k, s] of CHAOS.entries()) {
        const C = A("chaos", k % 2 ? 1 : -1, k);
        const swing = s.sw ? ((fw / 9 + k * 0.3) % 1) : -1;
        person(`c${s.v}`, midianiteBare(s.v), s.x, s.z, { mode: "stand", expr: C.expr, headTilt: C.headTilt, facing: s.fc, prop: s.sw ? ["sword", swing] : null, tilt: s.sw ? Math.sin(fw * 0.7 + k) * 6 : 0 }, 400 + k, 1, { dy: C.dy });
      }
      if (f >= EV.flee) for (const r of RUNNERS) {
        const z = r.z0 - r.sp * (f - EV.flee) / FPS;
        person(`run${r.v}`, midianiteBare(r.v), r.x, z, { mode: "march", phase: gait(t + r.i * 0.13, 2.9), lift: 95, expr: "shock", facing: 0, tilt: r.i % 2 ? 5 : -5 }, r.i + 420);
      }
    }

    // ---- realise the cards ----
    let ai = 0;
    for (const p of st.places as (typeof st.places[number] & { fall?: number; fallDir?: [number, number] })[]) {
      const a = this.actor(ai++), [w, h, k] = p.size, s = p.scale ?? 1;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.geometry = BODY;
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
      let rx = 0, rz = 0;
      if (p.fall) {
        const d = V(p.fallDir![0], 0, p.fallDir![1]), toCam = V(Math.sin(yaw), 0, Math.cos(yaw)), rgt = V(Math.cos(yaw), 0, -Math.sin(yaw));
        rx = p.fall * d.dot(toCam); rz = -p.fall * d.dot(rgt);
        a.mesh.position.y += Math.sin(p.fall) * 0.3 * s;
      }
      a.mesh.rotation.set(rx, yaw, rz);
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
void ({} as Expr);
