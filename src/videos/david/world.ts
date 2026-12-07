// «David y Goliat»: the valley of Elah as one three.js world posed per frame (pure function of shot id + frame), built
// with the template's pieces (painted sky by elevation, two-tone world materials, painted ground, flat cartoon clouds,
// lit character cards with contact blobs, world ink).
// Layout: the brook runs along z = 0; Israel on the ridge at z <= -55 (y = 14), the Philistines on the ridge at
// z >= 55; Goliath stands at (0, 9). The night set for the explanation is far down the valley at x = 400.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, FrontOpts, SKINS, INK, fxBurst, fxPuff, fxStars } from "./toon";
import { Pool, Actor, Fx, Stage, tier, light2D, blob, BODY } from "./troop";
import { Crowd, atlas } from "./crowd";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY } from "./paint";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, gait, worldF, EV, GOLIATH, GOL_SCALE, stoneU, clamp01, V3, timeOf, Time, QUOTES, mouthOpen, SPEAR_UP } from "./story";

// ---------------- light: warm late-morning day in the valley; blue night for the explanation ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 40, sunCol: "#fff0d8" };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.0 };
const NIGHT: LightPreset = { ...LIGHTS.day, el: 35, lit: [0.42, 0.52, 0.95], shade: [0.08, 0.1, 0.22], lift: [0.03, 0.04, 0.1],
  charTint: [0.62, 0.72, 1.05], charShade: 0.8, fog: "#1d2a55", sunCol: "#a9c1ff", sunI: 1.6, sky: "#2a3d78", ground: "#1a2238", hemiI: 0.35 };
const NIGHTK: WorldLook = { ...LOOK.day, sky: { c: ["#2c3f78", "#22336a", "#1a2858", "#131e45", "#0c1432"], e: [0, 4, 10, 20, 40] }, sat: 0.9 };
/** blend two presets field by field (numbers, number arrays, #colours, nested objects) */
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
/** terrain height: the flat valley floor, the two ridges, a gentle roll along the valley */
export const ground = (x: number, z: number) => 20 * ss(22, 55, Math.abs(z)) * (1 - ss(240, 330, x));
const LIGHT = -2.1;

// ---------------- cast ----------------
const ISR_COL = ["#a8643a", "#d9c49a", "#7a8a4a", "#b8813f", "#8a5a3a", "#cdb48a"];
const ISR_CLOTH = ["#e9dfc6", "#f1ead8", "#d7c7a3", "#e2d2b0"];
const israelite = (v: number): Outfit => ({
  jacket: ISR_COL[v % 6], pants: "#6b5238", boots: "#5a3b22", hat: "headcloth", cap: ISR_CLOTH[v % 4], hair: "#5a3b22",
  spear: v % 3 !== 1, skin: [SKINS[1], SKINS[2], SKINS[3]][v % 3], beard: v % 2 ? "#3a2618" : undefined,
});
const PHI_COL = ["#2f6fae", "#c0503a", "#3f8a5a", "#e8c45a", "#6a3a96", "#d77a2e"];
const philistine = (v: number): Outfit => ({
  jacket: PHI_COL[v % 6], pants: "#efe6d2", boots: "#4a3426", hat: "philistine", cap: PHI_COL[(v + 3) % 6], spear: true,
  shield: v % 2 ? "#b07a3a" : "#9a6a34", skin: [SKINS[0], SKINS[1], SKINS[2]][v % 3],
});
const GOLIATH_O: Outfit = { jacket: "#c08a45", pants: "#5a3a26", boots: "#3a2618", hat: "greek", spear: true, shield: "#a8743c",
  beard: "#2a1d16", skin: SKINS[1], scales: "#7a4e22", build: "stout" };
const DAVID: Outfit = { jacket: "#dcc79c", pants: "#8a6a44", boots: "#6b4a2a", hat: "hair", hair: "#a0522d", skin: SKINS[1], build: "kid", belt: "#7a4e22" };
const SAUL: Outfit = { jacket: "#6a2a7a", pants: "#3a2a3a", boots: "#3a2618", hat: "crown", beard: "#3a2618", skin: SKINS[2], cape: "#a8262c", spear: true, buttons: "#e8c45a" };
const FOOTBALLER: Outfit = { jacket: "#f4f1ea", pants: "#1f3b7a", boots: "#141414", hat: "hair", hair: "#2a1d16", skin: SKINS[3], buttons: "#c0353a" };

const ISR_FRONT = Array.from({ length: 22 }, (_, k) => ({ x: -13.2 + k * 1.25 + (hh(k, 1) - 0.5) * 0.3, z: -60.4 - (k % 2) * 0.7, v: (k * 5) % 12, i: k }))
  .filter((s) => Math.abs(s.x) > 1.1 && !(s.x > 0.6 && s.x < 4.2));
const PHI_FRONT = Array.from({ length: 24 }, (_, k) => ({ x: -14 + k * 1.2 + (hh(k, 2) - 0.5) * 0.3, z: 60.5 + (k % 2) * 0.7, v: (k * 7) % 12, i: k }));
// spread across the camera's (narrow, vertical) view cone at shot 14's midpoint (camera near z 21), so the near ones stay in frame
const RUNNERS = Array.from({ length: 52 }, (_, k) => {
  const z0 = -6 + hh(k, 31) * 22, sp = 6 + hh(k, 32) * 2.5, zMid = z0 + sp * 0.7, side = hh(k, 30) - 0.5;
  const x = 1.5 + side * 0.85 * Math.max(2.5, 21 - zMid) + Math.sign(side) * 0.6;
  return { x, z0, sp, v: k % 12, i: k };
});
const grid = (x0: number, x1: number, z0: number, z1: number, step: number, seed: number) => {
  const out: { x: number; z: number; y: number }[] = [];
  let i = 0;
  for (let z = z0; z <= z1; z += step) for (let x = x0; x <= x1; x += step) {
    const px = x + (hh(i, seed) - 0.5) * step * 0.6, pz = z + (hh(i, seed + 1) - 0.5) * step * 0.6;
    out.push({ x: px, z: pz, y: ground(px, pz) }); i++;
  }
  return out;
};
const TREES = Array.from({ length: 70 }, (_, k) => {
  const side = k % 2 ? 1 : -1, x = -150 + hh(k, 40) * 300, z = side * (28 + hh(k, 41) * 120);
  return { x, z, s: 0.8 + hh(k, 42) * 0.7, i: k };
}).filter((t) => !(Math.abs(t.x) < 26 && Math.abs(t.z) > 52 && Math.abs(t.z) < 104) && !(Math.abs(t.x) < 14 && Math.abs(t.z) < 36));
const TENTS = [...Array.from({ length: 16 }, (_, k) => ({ x: -70 + k * 9 + hh(k, 50) * 4, z: -100 - hh(k, 51) * 18, c: ["#e9dfc6", "#8a5a3a", "#5a3a2a", "#cdb48a"][k % 4] })),
  ...Array.from({ length: 16 }, (_, k) => ({ x: -70 + k * 9 + hh(k, 52) * 4, z: 106 + hh(k, 53) * 18, c: ["#2f6fae", "#c0503a", "#efe6d2", "#e8c45a"][k % 4] }))];
const STONES = [[-6.9, -0.9], [-6.2, -1.2], [-6.6, -0.5], [-5.8, -0.7], [-7.2, -1.3]] as const;

// ---------------- 2D effect drawings ----------------
const stoneDraw = (p: Pen) => { // 256 x 128: a stone with speed lines behind it (flying toward +x of the card)
  for (let k = 0; k < 4; k++) p.stroke([[20 + k * 10, 44 + k * 14], [150 - k * 6, 44 + k * 14]], 5, "rgba(255,255,255,0.85)");
  p.ell(196, 64, 36, 30, "#b9b4aa", 7); p.arc(186, 54, 16, 10, 200, 300, 5, "#eeeae2");
};
const ballDraw = (stone: boolean) => (p: Pen) => {
  for (let k = 0; k < 4; k++) p.stroke([[16 + k * 12, 40 + k * 16], [140 - k * 8, 40 + k * 16]], 6, "rgba(220,235,255,0.8)");
  if (stone) { p.ell(194, 64, 46, 42, "#a9a49b", 8); p.arc(180, 50, 20, 12, 200, 300, 6, "#e6e2da"); p.dot(210, 80, 6, "#7d7870"); p.dot(190, 86, 4, "#7d7870"); return; }
  p.ell(194, 64, 46, 46, "#f7f5ef", 8);
  for (const [x, y, r] of [[194, 64, 13], [166, 46, 9], [222, 46, 9], [172, 92, 9], [218, 92, 9]] as const) p.ell(x, y, r, r, "#1c1c22", 0);
};
const rockDraw = (p: Pen) => { p.ell(64, 70, 56, 40, "#c9c4b8", 6); p.arc(52, 56, 26, 14, 200, 300, 5, "#f0ece4"); };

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
  private israel: Crowd; private phil: Crowd; private charge: Crowd;
  private moon: THREE.Mesh;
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
    // flat cartoon clouds around the horizon
    const cm = [0, 1, 2, 3].map((k) => cloudHD(k, CLOUD_DAY));
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + hh(i, 20), d = 700 + hh(i, 21) * 600, w = 170 + hh(i, 23) * 150;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 120 + hh(i, 22) * 260, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    this.moon = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.45), fog: false }));
    this.moon.layers.set(NOINK); R.add(this.moon);

    // ground: dry Judean grass (painted grass, warmed), one displaced plane for the valley and both ridges
    const geo = new THREE.PlaneGeometry(1600, 1600, 560, 560).rotateX(-Math.PI / 2);
    const pa = geo.attributes.position;
    const vc = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i);
      pa.setY(i, ground(x, z));
      // broad patches (tens of metres) of greener / paler / warmer grass break the texture's repeat
      const n = 0.5 * Math.sin(x * 0.043 + Math.sin(z * 0.031) * 2) + 0.35 * Math.sin(z * 0.057 + x * 0.021) + 0.25 * Math.sin((x - z) * 0.11);
      const w = 0.5 * Math.sin(x * 0.017 - z * 0.023 + 1.3);
      vc[i * 3] = 1 + 0.07 * n + 0.05 * w; vc[i * 3 + 1] = 1 + 0.06 * n; vc[i * 3 + 2] = 1 - 0.02 * n - 0.06 * w;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(vc, 3));
    geo.computeVertexNormals();
    const grass = ctex("dryGrass", 1024, 1024, (g, r) => { // dry Judean grass: olive-gold, broad soft patches, sparse tufts
      g.fillStyle = "#b9ad5e"; g.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 40; i++) { const x0 = r() * 1024, y0 = r() * 1024, rr = 80 + r() * 240, c = ["205,186,112", "150,160,80", "176,150,86", "128,142,70"][i % 4];
        for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) { // wrapped, so the tile has no seams
          const x = x0 + ox, y = y0 + oy, gr = g.createRadialGradient(x, y, 0, x, y, rr);
          gr.addColorStop(0, `rgba(${c},0.45)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); } }
      g.lineWidth = 2; g.lineCap = "round";
      for (let i = 0; i < 1600; i++) { const x = r() * 1024, y = r() * 1024, h = 6 + r() * 10; g.strokeStyle = r() < 0.5 ? "rgba(225,205,130,0.45)" : "rgba(110,120,55,0.4)"; g.beginPath(); g.moveTo(x - 3, y - h); g.lineTo(x, y); g.lineTo(x + 3, y - h * 0.8); g.stroke(); }
    });
    const groundM = lam({ map: rep(grass, 130, 130), color: "#ffffff", vertexColors: true });
    const land = new THREE.Mesh(geo, groundM); land.receiveShadow = true; R.add(land);
    // the brook: a ribbon of water with pale pebble banks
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
    // five smooth stones on the bank, and a scatter of others
    const pebM = lam({ color: "#cfcabd" });
    STONES.forEach(([x, z], k) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 10), pebM); m.position.set(x, 0.06, z); m.scale.set(1.2, 0.7, 1); m.rotation.y = k; m.castShadow = true; R.add(m); });
    for (let k = 0; k < 50; k++) {
      const x = (hh(k, 66) < 0.5 ? -1 : 1) * (8 + hh(k, 60) * 40), z = (hh(k, 61) < 0.5 ? -1 : 1) * (1.6 + hh(k, 62) * 3), s = 0.12 + hh(k, 63) * 0.2;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), lam({ color: ["#bdb39b", "#a89e88", "#cfc6b0"][k % 3] }));
      m.position.set(x, s * 0.3, z); m.scale.y = 0.6; m.rotation.set(hh(k, 64) * 3, hh(k, 65) * 3, 0); m.castShadow = true; R.add(m);
    }
    // terebinths ("Elah" means terebinth): short trunk, three round blobs of dusty green
    const trunkM = lam({ color: "#6b4a2e" }), leafM = [lam({ color: "#6f8f3a" }), lam({ color: "#7d9a44" }), lam({ color: "#5f7f34" })];
    for (const t of TREES) {
      const y = ground(t.x, t.z), tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * t.s, 0.34 * t.s, 2.2 * t.s, 8), trunkM);
      tr.position.set(t.x, y + 1.1 * t.s, t.z); tr.castShadow = true; R.add(tr);
      for (let k = 0; k < 3; k++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(1.5 * t.s * (1 - k * 0.15), 16, 12), leafM[(t.i + k) % 3]);
        b.position.set(t.x + (k - 1) * 1.1 * t.s, y + (2.9 + (k % 2) * 0.7) * t.s, t.z + (hh(t.i, k) - 0.5) * t.s); b.scale.y = 0.78; b.castShadow = true; R.add(b);
      }
    }
    // the two camps: four-sided tents behind each army
    for (const [k, t] of TENTS.entries()) {
      const y = ground(t.x, t.z), m = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.4, 4), lam({ color: t.c }));
      m.position.set(t.x, y + 1.7, t.z); m.rotation.y = Math.PI / 4 + hh(k, 54) * 0.4; m.castShadow = true; R.add(m);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), trunkM); pole.position.set(t.x, y + 3.8, t.z); R.add(pole);
    }
    // set dressing on the valley floor and slopes: bushes, boulders (inked solids), kept out of the shots' lanes
    const bushM = [lam({ color: "#6d8a3a" }), lam({ color: "#7f9443" }), lam({ color: "#5a7532" })], rockM = [lam({ color: "#bfb49a" }), lam({ color: "#a99f88" }), lam({ color: "#d2c8af" })];
    const clear = (x: number, z: number) => (x > -11 && x < 15 && z > -17 && z < 13) || (Math.abs(x) < 7 && z > 12 && z < 30) || (x > 395 && x < 425);
    for (let k = 0; k < 260; k++) {
      const x = -90 + hh(k, 70) * 180, z = -52 + hh(k, 71) * 104;
      if (clear(x, z)) continue;
      const y = ground(x, z), s = 0.5 + hh(k, 72) * 0.9;
      if (k % 3) { // a bush: two or three squashed blobs
        for (let j = 0; j < 2 + (k % 2); j++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(s * (1 - j * 0.2), 12, 8), bushM[(k + j) % 3]);
          b.position.set(x + (j - 0.8) * s * 0.9, y + s * 0.45, z + (hh(k, 73 + j) - 0.5) * s); b.scale.y = 0.7; b.castShadow = true; R.add(b);
        }
      } else { // a boulder
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 0.9, 0), rockM[k % 3]);
        b.position.set(x, y + s * 0.25, z); b.scale.set(1.2, 0.65, 1); b.rotation.set(hh(k, 74) * 3, hh(k, 75) * 3, 0); b.castShadow = true; R.add(b);
      }
    }
    // standards over both armies (poles with cloth), camp fires with smoke in Israel's camp
    for (let k = 0; k < 14; k++) for (const side of [-1, 1]) {
      const x = -58 + k * 9 + hh(k, 80 + side) * 4, z = side * (66 + hh(k, 82) * 16), y = ground(x, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 6), trunkM); pole.position.set(x, y + 2.6, z); R.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), lam({ color: side < 0 ? ["#c0353a", "#2f5fae", "#6a3a96"][k % 3] : PHI_COL[k % 6] }));
      cloth.position.set(x + 0.72, y + 4.6, z); if (side > 0) cloth.rotation.y = Math.PI; R.add(cloth);
    }
    const fireM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.1, 0.3) });
    for (let k = 0; k < 7; k++) {
      const x = -48 + k * 15 + hh(k, 90) * 5, z = -104 - hh(k, 91) * 10, y = ground(x, z);
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 8), fireM); fire.position.set(x, y + 0.55, z); fire.layers.set(NOINK); R.add(fire);
      for (let j = 0; j < 6; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#f2ece2", transparent: true, depthWrite: false, fog: true })); m.layers.set(NOINK); R.add(m); this.smoke.push({ m, x, y, z, j }); }
    }
    // distant hills all around
    const hillM = lam({ map: rep(grass, 30, 10), color: "#e8dcc0" });
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2 + hh(k, 7), d = 520 + hh(k, 8) * 200;
      if (Math.cos(a) * d > 150) continue;
      const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hillM);
      h.position.set(Math.cos(a) * d, 8, Math.sin(a) * d); h.scale.set(140 + hh(k, 9) * 90, 40 + hh(k, 10) * 40, 90 + hh(k, 11) * 50);
      h.receiveShadow = true; R.add(h);
    }
    // the armies as instanced crowds on their ridges; Israel's charge down the valley (only shown at the end)
    const iAt = atlas(Array.from({ length: 12 }, (_, i) => israelite(i)), LIGHT);
    const pAt = atlas(Array.from({ length: 12 }, (_, i) => philistine(i)), LIGHT);
    const cAt = atlas(Array.from({ length: 8 }, (_, i) => israelite(i)), LIGHT, () => ({ raise: 1, expr: "shout" }));
    this.israel = new Crowd(R, iAt, grid(-70, 70, -100, -62.5, 1.0, 40), 1.7);
    this.phil = new Crowd(R, pAt, grid(-70, 70, 63, 102, 1.0, 44), 3.1);
    this.charge = new Crowd(R, cAt, grid(-30, 30, -24, -12, 1.1, 50), 2.3);
    // a soccer goal-less night pitch for the explanation: a chalk line and a few marker cones
    const chalk = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#e8eef8" }));
    chalk.position.set(410, 0.05, -1.2); chalk.layers.set(NOINK); R.add(chalk);
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 12), lam({ color: "#ff8a2a" })); c.position.set(398 + k * 4, 0.17, -1.6); R.add(c); }
  }

  /** camera-relative sun frozen per shot: az from the shot's mean view direction */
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
    const fw = worldF(f), t = fw / FPS, S = SHOTS[id - 1], night = S.place === "noche";
    const [L, K] = TIME_L[timeOf(id)];
    const c = camAt(id, f);
    const pos: V3 = [...c.pos], look: V3 = [...c.look];
    // the explanation follows the ball
    const ballX = night ? 400.7 + 17 * clamp01((f - EV.kick) / (S.b - 8 - EV.kick)) ** 0.9 : 0;
    if (night && f > EV.kick) { const k = smooth((f - EV.kick) / 10); pos[0] += (ballX - 400.7) * k; look[0] += (ballX - 400.7) * k; }
    cam.position.set(...pos); cam.up.set(0, 1, 0); cam.lookAt(...look); if (c.roll) cam.rotateZ(THREE.MathUtils.degToRad(c.roll));
    cam.fov = c.fov; cam.near = 0.15; cam.far = 5000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...look), dist = cam.position.distanceTo(focus), sunDir = this.shotSun(id, L);
    // light rig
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
    this.fog.near = night ? 30 : 90 + pos[1] * 3; this.fog.far = night ? 260 : 900 + pos[1] * 20;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) { m.quaternion.copy(cam.quaternion); m.visible = !night; }
    this.moon.visible = night; this.moon.position.set(cam.position.x - 260, cam.position.y + 300, cam.position.z - 700); this.moon.lookAt(cam.position);
    this.charge.mesh.visible = id >= 14;
    for (const p of this.smoke) { // puffs rise, swell and drift with the wind, looping every 4 s
      const u = (((t / 4 + p.j / 6 + hh(p.x, 3)) % 1) + 1) % 1, r = 0.4 + u * 1.3;
      p.m.position.set(p.x + u * 4, p.y + 1.0 + u * 9, p.z - u * 1.5); p.m.scale.setScalar(r); p.m.visible = !night;
      (p.m.material as THREE.MeshBasicMaterial).opacity = 0.5 * smooth(u / 0.15) * (1 - smooth((u - 0.4) / 0.6));
    }

    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const light = light2D(sunDir, right);
    const st: Stage = { places: [], fx: [] };
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const lidAt = (i: number) => { // 4-frame blinks every 0.5-2.3 s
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
      if (!near && !opts.expr?.startsWith("shock")) o2.expr = o2.expr === "shout" ? "shout" : "neutral";
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2), ...pose } as never);
      if (!pose.fall && d * scale < 60) blob(st, sunDir, x, gy, z, scale);
    };
    const S1 = SHOTS;
    void S1;
    const isShot = (...ids: number[]) => ids.includes(id);

    // Goliath: stands in the middle until the stone; falls forward (toward David, -z) on «cae»
    {
      const hit = f >= EV.hit && id >= 10 && id !== 13, fallK = id === 13 ? 0 : id >= 11 ? 1 : id === 10 ? smooth((f - EV.fall) / 12) ** 1.6 : 0;
      const A = act("goliat", f);
      let expr: Expr = A.expr ?? "stern";
      if (id === 4 && mouthOpen(f, QUOTES.gol1)) expr = "shout";
      if (id === 9 && mouthOpen(f, QUOTES.gol2)) expr = "laugh";
      const raise = id === 4 ? Math.max(A.raise ?? 0, smooth((f - SPEAR_UP) / 6)) : A.raise ?? 0;
      if (hit) expr = "dazed";
      const shake = hit && fallK < 0.05 ? Math.sin(f * 2.7) * 2 * (1 - smooth((f - EV.hit) / 10)) : 0;
      const g = id === 13 ? { x: GOLIATH.x, z: GOLIATH.z - 3 } : GOLIATH;
      if (!(id === 13 && false)) person("goliat", GOLIATH_O, g.x, g.z, { mode: "stand", expr, facing: 0, tilt: shake + (hit ? 0 : A.tilt ?? 0), stone: hit, raise: hit ? 0 : raise, look: hit ? 0 : A.look, headTilt: hit ? 0 : (A.headTilt ?? 0) + (expr === "shout" ? -3 : 0) }, 1, GOL_SCALE,
        fallK > 0 ? { fall: fallK * Math.PI * 0.49, fallDir: [0, -1] } : {});
      if (id === 10 && f >= EV.fall + 10 && f < EV.fall + 26) {
        const u = (f - EV.fall - 10) / 16;
        st.fx.push({ key: `puff|${Math.round(u * 6)}`, cw: 256, ch: 256, draw: (p) => { p.g.scale(256 / 300, 256 / 300); fxPuff(p, u); }, x: g.x, y: 0.6, z: g.z - 2.4, w: 4.5, h: 4.5, soft: true });
      }
      if (id === 11) st.fx.push({ key: `stars|${Math.floor(f / 3) % 8}`, cw: 256, ch: 128, draw: (p) => { p.g.scale(256 / 420, 128 / 210); fxStars(p, (Math.floor(f / 3) % 8) / 8); }, x: 0, y: 0.9, z: GOLIATH.z - 2.5, w: 1.5, h: 0.75, soft: true });
    }
    // David
    {
      const A = act("david", f);
      // the acting beat fills in whatever the shot does not set itself
      const dv = (x: number, z: number, opts: FrontOpts, pose: Pose = {}) => {
        const o: FrontOpts = { expr: A.expr, headTilt: A.headTilt, look: A.look, wave: opts.prop ? undefined : A.wave, ...opts };
        if (opts.expr === undefined) o.expr = A.expr;
        person("david", { ...DAVID, ...(opts as { _o?: Partial<Outfit> })._o }, x, z, o, 2, 1, { dy: A.dy, ...pose });
      };
      if (isShot(1, 2, 3)) dv(0.8, 3.2, { mode: "stand", prop: "basket" });
      if (isShot(5, 6)) {
        const S6 = SHOTS[5], k = id === 6 ? smooth((f - S6.a) / ((EV.yoVoy - S6.a) * 0.9)) : 0;
        const walking = id === 6 && k < 1;
        const talk = id === 6 && mouthOpen(f, QUOTES.david);
        dv(id === 5 ? 14 : 7.5 - 6 * k, -58.6, { mode: walking ? "stroll" : "stand", phase: gait(t, 1.7), expr: talk ? "relief_open" : undefined, prop: walking ? "basket" : A.wave ? null : "basket" });
      }
      if (id === 7) {
        const on = f < EV.armorOff, wob = on ? Math.sin(f * 0.45) * 5 : 0;
        dv(1.5, -58.6, { mode: on ? "stroll" : "stand", phase: on ? gait(t, 0.9) : 0, tilt: wob, _o: on ? { bigArmor: true } : {} } as FrontOpts);
      }
      if (id === 8) dv(-6.5, -1.6, { mode: "stand", prop: f >= EV.slingOut - 20 ? ["sling", -1] : null, });
      if (id === 10) {
        const k = clamp01((f - EV.run) / (EV.release - EV.run));
        const whirl = f < EV.release ? ((fw / 7) % 1) : 0.75;
        dv(-0.3, -6.5 + 3.6 * smooth(k), { mode: f < EV.release ? "march" : "stand", phase: gait(t, 2.4), lift: 70, expr: "stern", prop: ["sling", whirl] });
      }
      if (id === 13) dv(0.3, -13.5, { mode: "stand", prop: ["sling", -1] });
      if (id >= 14) dv(0, -8, { mode: "stand", prop: A.wave ? null : "basket", _o: f >= EV.crown ? { hat: "crown" } : {} } as FrontOpts);
    }
    // the stone in flight (shot 10), from the sling to the giant's forehead
    if (id === 10 && f >= EV.release - 1 && f < EV.hit) {
      const u = stoneU(f), a = V(-0.1, 1.55, -2.7), b = V(0, 2.62, GOLIATH.z - 0.05), p = a.clone().lerp(b, u); p.y += Math.sin(u * Math.PI) * 0.35;
      st.fx.push({ key: "stone", cw: 256, ch: 128, draw: stoneDraw, x: p.x, y: p.y, z: p.z, w: 0.5, h: 0.25, spin: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) } as never);
    }
    if (id === 10 && f >= EV.hit && f < EV.hit + 9) {
      const u = (f - EV.hit) / 9;
      st.fx.push({ key: `burst|${Math.round(u * 8)}`, cw: 256, ch: 256, draw: (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, u, "#fff3b0", 10, 30, 230); }, x: 0, y: 2.62, z: GOLIATH.z - 0.3, w: 2.2, h: 2.2, soft: true });
    }
    // Saul: the tallest man in Israel, afraid
    if (isShot(2, 5, 6, 7)) { const A = act("saul", f); person("saul", SAUL, 0, -59.6, { mode: "stand", expr: A.expr, facing: 0, look: A.look, headTilt: A.headTilt, tilt: A.tilt }, 3, 1.16); }
    // Israel's front rank (nervous) and the Philistine front rank
    if (isShot(2, 5, 6, 7)) for (const s of ISR_FRONT) { const A = act("rank", f - (s.i % 3), s.i % 2 ? 1 : -0.7); person(`i${s.v}`, israelite(s.v), s.x, s.z, { mode: "stand", expr: s.i % 3 ? "nervous" : "shock", facing: 0, headTilt: A.headTilt, tilt: A.tilt, look: A.look }, s.i + 10, 1, { dy: A.dy }); }
    if (isShot(2, 3)) for (const s of PHI_FRONT) { const A = act("phil", f - (s.i % 4), s.i % 2 ? 1 : -1); person(`p${s.v}`, philistine(s.v), s.x, s.z, { mode: "stand", expr: A.expr, facing: 0, raise: A.raise, headTilt: A.headTilt }, s.i + 100, 1, { dy: A.dy }); }
    // the rout: Philistines run toward us, terrified
    if (id === 14) for (const r of RUNNERS) {
      const z = r.z0 + r.sp * Math.max(0, t - EV.flee / FPS);
      person(`run${r.v}`, philistine(r.v), r.x, z, { mode: "march", phase: gait(t + r.i * 0.13, 2.9), lift: 95, expr: "shock", facing: 0, tilt: r.i % 2 ? 4 : -4, wave: r.i % 3 === 0 ? 0.5 + 0.5 * Math.sin(t * 14 + r.i) : undefined }, r.i + 200);
    }
    // the explanation: a footballer kicks, the ball flies past ... and turns to stone
    if (night) {
      const kick = smooth((f - EV.kick + 6) / 6) - smooth((f - EV.kick - 6) / 8);
      const A = act("foot", f);
      person("foot", FOOTBALLER, 400, 0, { mode: "march", phase: 0.25 * kick, lift: 130 * kick, expr: A.expr, headTilt: A.headTilt, wave: A.wave, facing: 0 }, 5, 1, { dy: A.dy });
      const stone = f >= EV.toStone, bx = f < EV.kick ? 400.6 : ballX, by = f < EV.kick ? 0.12 : 0.12 + 0.9 * Math.sin(Math.min(1, (bx - 400.7) / 17) * Math.PI * 0.8);
      st.fx.push({ key: `ball|${stone}`, cw: 256, ch: 128, draw: ballDraw(stone), x: bx, y: by, z: 0.3, w: f < EV.kick ? 0.0001 : 0.9, h: 0.45 } as never);
      if (f < EV.kick) st.fx.push({ key: "ball|rest", cw: 128, ch: 128, draw: (p) => { p.ell(64, 64, 52, 52, "#f7f5ef", 8); for (const [x, y, r] of [[64, 64, 15], [32, 44, 10], [96, 44, 10], [40, 96, 10], [88, 96, 10]] as const) p.ell(x, y, r, r, "#1c1c22", 0); }, x: 400.55, y: 0.11, z: 0.35, w: 0.24, h: 0.24 });
      if (f >= EV.toStone && f < EV.toStone + 8) st.fx.push({ key: `poof|${f - EV.toStone}`, cw: 256, ch: 256, draw: (p) => { p.g.scale(256 / 300, 256 / 300); fxPuff(p, (f - EV.toStone) / 8); }, x: bx, y: by, z: 0.32, w: 1.4, h: 1.4, soft: true });
    }
    void rockDraw; void INK;

    // ---- realise the cards ----
    let ai = 0;
    for (const p of st.places as (typeof st.places[number] & { fall?: number; fallDir?: [number, number] })[]) {
      const a = this.actor(ai++), [w, h, k] = p.size, s = p.scale ?? 1;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.geometry = BODY;
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
      let rx = 0, rz = 0;
      if (p.fall) { // topple toward fallDir: out of the card's plane toward/away from the camera, in-plane sideways
        const d = V(p.fallDir![0], 0, p.fallDir![1]), toCam = V(Math.sin(yaw), 0, Math.cos(yaw)), rgt = V(Math.cos(yaw), 0, -Math.sin(yaw));
        rx = p.fall * d.dot(toCam); rz = -p.fall * d.dot(rgt);
        a.mesh.position.y += Math.sin(p.fall) * 0.3 * s;
      }
      a.mesh.rotation.set(rx, yaw, rz);
      a.mesh.scale.set(s, s, s);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    for (const p of st.fx as (typeof st.fx[number] & { spin?: number })[]) {
      if (!visible(p.x, p.y, p.z, Math.max(p.w, p.h))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft); e.mesh.visible = true; e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); if (p.spin !== undefined) e.mesh.rotateZ(this.screenAngle(cam, p)); }
      e.mesh.scale.set(p.w, p.h, 1);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < fi; i++) this.fxs[i].bind();
    return focus;
  }
  /** the flying stone's on-screen direction (toward the giant's forehead) */
  private screenAngle(cam: THREE.PerspectiveCamera, p: { x: number; y: number; z: number }) {
    const a = V(p.x, p.y, p.z).project(cam), b = V(0, 2.62, GOLIATH.z).project(cam);
    return Math.atan2((b.y - a.y) * 960, (b.x - a.x) * 540);
  }

}
