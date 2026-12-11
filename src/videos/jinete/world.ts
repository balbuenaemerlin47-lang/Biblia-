// «Ganó estando muerto»: one three.js world posed per frame (pure function of shot id + frame), same renderer as the
// approved shorts (painted sky by elevation, two-tone materials, lit character cards with contact blobs, world ink).
// Layout: Belmont's home straight along +x at the origin (start at x 0, two brush hurdles, the finish post at FIN, the
// grandstand at z < -12, the paddock in the infield at x 130); the shed-row stable at x 300; the dawn road at x 500;
// the hill road with the 1920s car at x 700.
// Cards never read flat: people turn to 3/4 toward an orbiting camera and lean back toward a high one; horses switch
// between the profile drawing (mirrored by their direction on screen) and the front drawing when the camera is ahead.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, FrontOpts, SKINS, fxBurst, fxPuff, fxRing, fxCreak, INK, townsfolk, horse, ride, horseFront, rideFront, shade, WG } from "./toon";
import { Pool, Actor, Fx, Stage, tier, tierW, light2D, blob, BODY, WIDE, SU } from "./troop";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY, grass as grassTex, planks } from "./paint";
import { atlas, Crowd } from "./crowd";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, gait, worldF, clamp01, timeOf, Time, W, skX, rivX, SKZ, RIVZ, F0, FINF, FIN, SLUMP, HUR, jumpAt, SKSTOP, HS,
  RUN0, TOUCH, FALL0, FALL1, OWNER_AT, FRANK_DOWN, STALL, SCALE, BOARD, BELL, ROAD, HILL, hillY, SLOPE, carX, carAt, OFF,
  WALK0, WALK1, DROP, frankStable, OPP, STEP, RUNR } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 48, sunCol: "#fff3e0" };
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
  morning: [{ ...mixP(DAY, GOLD, 0.45), el: 22 }, mixP(DAYK, GOLDK, 0.4)],
  day: [DAY, DAYK],
  lab: [{ ...DAY, el: 40, lit: [1.62, 1.44, 1.16], shade: [0.32, 0.26, 0.3], sunCol: "#ffe2b8", sunI: 2.9 }, { ...DAYK, sat: 1.02 }],
  golden: [GOLD, GOLDK],
};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lam = (p: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(p));
const LIGHT = -2.1;

// ---------------- cast ----------------
const FRANK_WORK: Outfit = { jacket: "#8a6a4a", pants: "#4a4a5a", boots: "#4a3426", hat: "cap", cap: "#5a4a3a", skin: SKINS[1], belt: "#3a2618" } as Outfit;
const FRANK_SILK: Outfit = { jacket: "#2f9a52", pants: "#f4f1ea", boots: "#2a2024", hat: "cap", cap: "#f4f1ea", skin: SKINS[1], buttons: "#f4f1ea" } as Outfit;
const FRANK_COAT: Outfit = { jacket: "#7a5a3a", pants: "#5a4a3a", boots: "#3a2618", hat: "cap", cap: "#6a6a72", skin: SKINS[1], build: "stout", belt: "#3a2618" } as Outfit;
const OWNER: Outfit = { jacket: "#7a3a6a", pants: "#3a2a3a", boots: "#2a2024", hat: "bonnet", dress: "#7a3a6a", skin: SKINS[0] } as Outfit;
const STEW = [{ ...townsfolk(0) }, { ...townsfolk(2), moustache: "#4a3020" }] as Outfit[];
const DRIVER: Outfit = { jacket: "#4a5a7a", pants: "#3b3f52", boots: "#2a2024", hat: "cap", cap: "#3a3a42", skin: SKINS[2], moustache: "#3a2618" } as Outfit;
const RIDERS: Outfit[] = [
  { jacket: "#c8343a", pants: "#f4f1ea", boots: "#2a2024", hat: "cap", cap: "#c8343a", skin: SKINS[0] } as Outfit,
  { jacket: "#2f5fb0", pants: "#f4f1ea", boots: "#2a2024", hat: "cap", cap: "#f2d04a", skin: SKINS[2] } as Outfit,
  { jacket: "#f2c43a", pants: "#f4f1ea", boots: "#2a2024", hat: "cap", cap: "#2a2630", skin: SKINS[3] } as Outfit,
];
type Coat = { coat: string; mane: string; blaze?: boolean; cloth?: string };
const SWEET: Coat = { coat: "#b9652e", mane: "#5a2a14", blaze: true, cloth: "#2f9a52" };
const RIVC: Coat[] = [{ coat: "#3a2a26", mane: "#1c1414", cloth: "#c8343a" }, { coat: "#8a5a34", mane: "#2a1a12", cloth: "#2f5fb0" }, { coat: "#cfc8bc", mane: "#8a8480", cloth: "#f2c43a" }];
const STALLED: Coat[] = [{ coat: "#6a4a32", mane: "#2a1a12" }, SWEET, { coat: "#3a2a26", mane: "#1c1414", blaze: true }, { coat: "#cfc8bc", mane: "#8a8480" }];
const CROWD_O = Array.from({ length: 12 }, (_, i) => townsfolk(i));
const FRONTROW = [0, 1, 2, 3, 4, 5, 6].map((k) => ({ o: townsfolk(k + 3), x: FIN - 2.4 + k * 1.15 + (hh(k, 3) - 0.5) * 0.3, z: -9.4 - (k % 2) * 0.9 }));

// ---------------- 2D drawings ----------------
/** the betting board (1024 x 640); hl = Sweet Kiss's line circled */
const boardDraw = (hl: boolean) => (p: Pen) => {
  const g = p.g;
  p.poly([[14, 10], [1010, 6], [1014, 630], [10, 634]], "#24352c", 10);
  p.poly([[34, 28], [990, 24], [992, 120], [32, 124]], "#efe6cf", 6);
  g.fillStyle = INK; g.textAlign = "center"; g.font = "900 70px Arial Black, Arial, sans-serif"; g.fillText("APUESTAS", 512, 102);
  const rows: [string, string][] = [["LUCKY STAR", "2 a 1"], ["GOLD COAST", "3 a 1"], ["BIG BEN", "5 a 1"], ["SWEET KISS", "20 a 1"]];
  rows.forEach(([n, o], k) => {
    const y = 210 + k * 112, last = k === 3;
    g.textAlign = "left"; g.font = "900 58px Arial Black, Arial, sans-serif"; g.fillStyle = last ? "#ffd23f" : "#f4efe2"; g.fillText(n, 70, y);
    g.textAlign = "right"; g.fillStyle = last ? "#ff6b5a" : "#f4efe2"; g.fillText(o, 960, y);
    p.stroke([[60, y + 24], [966, y + 22]], 3, "rgba(244,239,226,0.35)");
  });
  if (hl) { g.lineWidth = 12; g.strokeStyle = "#ff3b30"; g.beginPath(); g.ellipse(790, 520, 210, 70, -0.04, 0, Math.PI * 2); g.stroke(); }
};
/** the scale's dial (256 x 256): needle angle in turns from straight up; the red zone = too heavy */
const dialDraw = (a: number) => (p: Pen) => {
  const g = p.g;
  p.ell(128, 128, 116, 116, "#f4efe2", 9);
  g.fillStyle = "rgba(220,60,50,0.85)"; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 104, -Math.PI / 2 + 0.25, -Math.PI / 2 + 1.25); g.closePath(); g.fill();
  g.fillStyle = "rgba(80,170,90,0.85)"; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 104, -Math.PI / 2 - 0.9, -Math.PI / 2 + 0.2); g.closePath(); g.fill();
  p.ell(128, 128, 70, 70, "#f4efe2", 0);
  for (let k = 0; k < 16; k++) { const t = (k / 16) * Math.PI * 2; p.stroke([[128 + Math.sin(t) * 92, 128 - Math.cos(t) * 92], [128 + Math.sin(t) * 106, 128 - Math.cos(t) * 106]], 4, INK); }
  const t = a * Math.PI * 2;
  p.stroke([[128 - Math.sin(t) * 14, 128 + Math.cos(t) * 14], [128 + Math.sin(t) * 92, 128 - Math.cos(t) * 92]], 9, "#c8343a");
  p.dot(128, 128, 12, INK);
};
const dropDraw = (p: Pen) => { p.poly([[32, 4], [52, 36], [50, 50], [32, 60], [14, 50], [12, 36]], "#7ac8f0", 4); p.dot(25, 40, 4, "rgba(255,255,255,0.8)"); };
/** a flying hat (128 x 96): 0 boater, 1 bowler */
const hatDraw = (k: number) => (p: Pen) => {
  if (k === 0) { p.ell(64, 64, 58, 16, "#f0d890", 5); p.poly([[30, 62], [34, 30], [94, 30], [98, 62]], "#f0d890", 5); p.band([[33, 50], [95, 50]], "#2a2630", 10, 2); }
  else { p.ell(64, 70, 56, 14, "#2a2630", 5); p.arc(64, 64, 34, 38, 180, 360, 5, "#2a2630"); p.poly([[30, 64], [98, 64], [98, 70], [30, 70]], "#2a2630", 0); }
};
/** the heart (256 x 256): beat 0..1 pulse; dead = cracked and grey */
const heartDraw = (beat: number, dead: boolean) => (p: Pen) => {
  const g = p.g, s = 1 + 0.16 * beat;
  g.save(); g.translate(128, 132); g.scale(s, s); g.translate(-128, -132);
  const col = dead ? "#8a8488" : "#e8323c";
  g.beginPath(); g.moveTo(128, 214); g.bezierCurveTo(30, 150, 20, 70, 76, 52); g.bezierCurveTo(108, 42, 124, 66, 128, 84);
  g.bezierCurveTo(132, 66, 148, 42, 180, 52); g.bezierCurveTo(236, 70, 226, 150, 128, 214); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
  if (!dead) p.ell(88, 92, 18, 12, "rgba(255,255,255,0.7)", 0, 0, 360, -30);
  if (dead) p.stroke([[128, 84], [112, 118], [140, 140], [116, 170], [128, 196]], 9, INK);
  g.restore();
};
/** a horse looking over a stall's half door (512 x 512), head and neck */
const headOverDraw = (c: Coat, look: number) => (p: Pen) => {
  const dk = shade(c.coat, 0.72), hx = 256 + look * 30, hy = 190;
  p.poly([[150, 512], [362, 512], [330, 300], [182, 300]], c.coat, 9);
  p.stroke([[256 - 30 + look * 10, 300], [256 - 50 + look * 20, 512]], 30, c.mane);
  for (const s of [-1, 1]) p.poly([[hx + s * 30, hy - 96], [hx + s * 54, hy - 168], [hx + s * 6, hy - 108]], c.coat, 8);
  p.ell(hx, hy, 70, 122, c.coat, 9);
  p.ell(hx + look * 8, hy + 96, 58, 44, dk, 7);
  for (const s of [-1, 1]) p.dot(hx + look * 8 + s * 22, hy + 102, 9);
  for (const s of [-1, 1]) { p.ell(hx + s * 44 + look * 6, hy - 40, 14, 16, "#ffffff", 4); p.dot(hx + s * 44 + look * 10, hy - 38, 8); }
  if (c.blaze) p.ell(hx, hy - 6, 14, 66, "#f7f3ea", 0);
  p.ell(hx - 4, hy - 104, 36, 22, c.mane, 6);
};
/** a stall name plate (512 x 128) */
const plateDraw = (text: string, col: string, ink: string) => (p: Pen) => {
  const g = p.g;
  p.poly([[10, 12], [502, 8], [504, 118], [8, 120]], col, 7);
  g.fillStyle = ink; g.textAlign = "center"; g.font = `900 ${text.length > 9 ? 70 : 78}px Arial Black, Arial, sans-serif`; g.fillText(text, 256, 92);
};
const saddleDraw = (p: Pen) => { // 256 x 160, an empty racing saddle hung over a rail
  p.poly([[30, 70], [70, 40], [190, 40], [230, 70], [214, 96], [44, 96]], "#7a4a28", 6);
  p.poly([[96, 92], [160, 92], [158, 150], [98, 150]], "#2f9a52", 5);
  p.stroke([[128, 96], [128, 152]], 6, "#5a3a20");
  p.ell(128, 46, 50, 12, "#9a6236", 0);
};
/** the 1920s car in profile facing +x (1024 x 512), wheels turned by `wh` (rad); the driver behind the wheel */
const carDraw = (wh: number, o: Outfit, opts: FrontOpts) => (p: Pen) => {
  const body = "#1e2228", trim = "#c9a24a", G0 = 452;
  // driver (front body, seated, only the top shows above the door)
  p.g.save(); p.g.translate(470 - 300 * 0.42, 160 - 330 * 0.42); p.g.scale(0.42, 0.42); bodyFront(p, o, { ...opts, mode: "sit" }); p.g.restore();
  p.poly([[240, 330], [300, 150], [520, 150], [560, 330]], "rgba(0,0,0,0)", 0);
  p.stroke([[300, 150], [262, 300]], 14, body); p.stroke([[520, 150], [540, 300]], 14, body); // roof posts
  p.poly([[280, 120], [560, 120], [560, 152], [276, 156]], body, 8); // roof
  p.poly([[120, 300], [760, 300], [870, 330], [900, 380], [890, 410], [110, 410], [96, 340]], body, 9); // body
  p.poly([[690, 236], [870, 300], [880, 330], [690, 330]], body, 8); // hood
  p.poly([[860, 260], [900, 262], [904, 360], [866, 356]], "#3a3e46", 7); // radiator
  p.stroke([[580, 230], [610, 300]], 8, "#8a8a92"); // steering column
  p.ell(562, 226, 22, 8, "#8a8a92", 5);
  p.stroke([[120, 330], [900, 340]], 6, trim);
  p.ell(892, 300, 16, 18, "#f4e8b0", 5); // headlamp
  for (const cx of [240, 760]) {
    p.arc(cx, G0 - 70, 92, 60, 180, 360, 12, body); // mudguards
    p.ell(cx, G0 - 46, 52, 52, INK, 0); p.ell(cx, G0 - 46, 40, 40, "#d8c8a0", 5);
    for (let k = 0; k < 6; k++) { const a = wh + (k * Math.PI) / 6; p.stroke([[cx - Math.cos(a) * 38, G0 - 46 - Math.sin(a) * 38], [cx + Math.cos(a) * 38, G0 - 46 + Math.sin(a) * 38]], 5, "#5a4a3a"); }
    p.dot(cx, G0 - 46, 10, "#8a8a92");
  }
  p.stroke([[60, 400], [110, 396]], 10, "#4a4a52"); // tailpipe
};
const bangDraw = (txt: string, col: string) => (p: Pen) => {
  const g = p.g; g.font = "900 120px Arial Black, Arial, sans-serif"; g.textAlign = "center"; g.lineWidth = 14; g.strokeStyle = INK; g.strokeText(txt, 256, 160); g.fillStyle = col; g.fillText(txt, 256, 160);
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
  private barrier: THREE.Group; private bell: THREE.Group;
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
      m.position.set(300 + Math.cos(a) * d, 120 + hh(i, 22) * 260, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const land = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), lam({ map: rep(grassTex(), 900, 900), color: "#e4f0d0" }));
    land.position.x = 300; land.receiveShadow = true; R.add(land);
    const dirtT = ctex("dirt", 512, 512, (g, r) => {
      g.fillStyle = "#b89a72"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { g.fillStyle = ["#a88a62", "#c8aa82", "#9a7c58", "#d2b890"][i % 4]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 8, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
      g.strokeStyle = "rgba(90,70,50,0.35)"; g.lineWidth = 3; for (let i = 0; i < 14; i++) { const y = r() * 512; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (r() - 0.5) * 30); g.stroke(); }
    });
    const wood = lam({ color: "#8a5a34" }), dark = lam({ color: "#5a3a22" }), white = lam({ color: "#f4f0e6" }), green = lam({ color: "#3f7a3a" });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, shadow = true) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; parent.add(b); return b;
    };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 10), m); c.position.set(x, y, z); c.castShadow = true; parent.add(c); return c;
    };
    const posts = (pts: [number, number, number][], r: number, h: number, m: THREE.Material) => {
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, h, 8).translate(0, h / 2, 0), m, pts.length);
      const M = new THREE.Matrix4(); pts.forEach((q, i) => im.setMatrixAt(i, M.makeTranslation(q[0], q[1], q[2]))); im.castShadow = true; R.add(im);
    };
    const rail = (x0: number, x1: number, z: number, h: number, m: THREE.Material, y0 = 0) => {
      box(x1 - x0, 0.1, 0.1, m, (x0 + x1) / 2, y0 + h, z);
      const pts: [number, number, number][] = []; for (let x = x0; x <= x1; x += 2.4) pts.push([x, y0, z]); posts(pts, 0.06, h, m);
    };
    // ---- the track ----
    const track = new THREE.Mesh(new THREE.PlaneGeometry(620, 10.6).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 120, 2.4) }));
    track.position.set(60, 0.015, -1.4); track.receiveShadow = true; R.add(track);
    const gap0 = SKSTOP - 4.2, gap1 = SKSTOP + 3.2;
    rail(-200, gap0, 3.9, 1.05, white); rail(gap1, 260, 3.9, 1.05, white); rail(-200, 260, -6.8, 1.05, white);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 10.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#f8f6ee" }));
    line.position.set(FIN, 0.025, -1.4); R.add(line);
    const red = lam({ color: "#c8343a" });
    for (const z of [4.3, -7.2]) {
      cyl(0.07, 0.07, 3.0, white, FIN, 1.5, z);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24), red); disc.rotation.x = Math.PI / 2; disc.position.set(FIN, 3.1, z); R.add(disc);
      const disc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 24), white); disc2.rotation.x = Math.PI / 2; disc2.position.set(FIN, 3.1, z); R.add(disc2);
    }
    // brush hurdles across the track
    const hedge = lam({ color: "#4f7a3a" });
    for (const hx of HUR) {
      box(0.55, 0.85, 10.4, hedge, hx, 0.425, -1.45);
      for (let k = 0; k < 18; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.33, 8, 6), hedge); b.position.set(hx + (hh(k, hx) - 0.5) * 0.2, 0.86, -6.3 + k * 0.58); b.scale.set(0.8, 0.5, 1); R.add(b); }
      box(0.12, 0.12, 10.6, white, hx + 0.32, 0.3, -1.45);
    }
    // the start: a tape barrier that flies up, the bell on its post
    this.barrier = new THREE.Group(); this.barrier.position.set(1.6, 1.25, 3.7); R.add(this.barrier);
    box(0.05, 0.08, 10.4, lam({ color: "#f4f0e6" }), 0, 0, -5.2, this.barrier, false);
    cyl(0.08, 0.08, 2.6, wood, 1.6, 1.3, -6.65);
    cyl(0.07, 0.07, 3.0, dark, BELL.x, 1.5, BELL.z); box(0.5, 0.07, 0.07, dark, BELL.x, 3.0, BELL.z + 0.1);
    this.bell = new THREE.Group(); this.bell.position.set(BELL.x, 3.0, BELL.z + 0.32); R.add(this.bell);
    const brass = lam({ color: "#d8a83a" });
    const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.34, 20, 1, true), brass); bl.position.y = -0.2; bl.castShadow = true; (bl.material as THREE.Material).side = THREE.DoubleSide; this.bell.add(bl);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), brass); top.position.y = -0.04; this.bell.add(top);
    const clap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), dark); clap.position.y = -0.36; this.bell.add(clap);
    // the betting board on its legs, in front of the stand
    cyl(0.08, 0.08, 3.6, dark, BOARD.x - 1.3, 1.8, BOARD.z - 0.1); cyl(0.08, 0.08, 3.6, dark, BOARD.x + 1.3, 1.8, BOARD.z - 0.1);
    box(3.2, 2.05, 0.1, lam({ color: "#2a3a30" }), BOARD.x, BOARD.y, BOARD.z - 0.08);
    // the grandstand: eight tiers, a roof on columns, flags
    const GX0 = FIN - 52, GX1 = FIN + 46, conc = lam({ color: "#d8d0c0" }), roofM = lam({ color: "#4a5a7a" });
    for (let k = 0; k < 8; k++) box(GX1 - GX0, 0.75 * (k + 1), 1.6, conc, (GX0 + GX1) / 2, 0.375 * (k + 1), -12.8 - k * 1.6);
    box(GX1 - GX0, 9, 0.4, lam({ color: "#e8e0d0" }), (GX0 + GX1) / 2, 4.5, -25.6);
    box(GX1 - GX0 + 2, 0.35, 15, roofM, (GX0 + GX1) / 2, 9.2, -18.4).rotation.x = -0.08;
    for (let x = GX0; x <= GX1; x += 8) cyl(0.12, 0.12, 9, white, x, 4.5, -12.2);
    box(GX1 - GX0, 0.9, 0.2, white, (GX0 + GX1) / 2, 0.45, -11.9);
    const flagC = ["#c8343a", "#f4f0e6", "#2f5fb0"];
    for (let k = 0; k < 13; k++) { const x = GX0 + k * 8; cyl(0.03, 0.03, 1.6, dark, x, 10.6, -11.6); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), lam({ color: flagC[k % 3], side: THREE.DoubleSide })); fl.position.set(x + 0.5, 11.1, -11.6); R.add(fl); }
    const crowdAt = atlas(CROWD_O, LIGHT);
    const cpts: { x: number; z: number; y: number }[] = [];
    for (let k = 0; k < 8; k++) for (let x = GX0 + 0.5; x < GX1 - 0.5; x += 0.78) if (hh(Math.round(x * 10), k) > 0.12) cpts.push({ x: x + (hh(Math.round(x * 7), k + 9) - 0.5) * 0.3, z: -12.6 - k * 1.6, y: 0.75 * (k + 1) });
    new Crowd(R, crowdAt, cpts, 1.3);
    // the paddock in the infield (x 130): a square of rails
    for (const [x0, z0, x1, z1] of [[126, 10, 134, 10], [126, 18, 134, 18]] as const) rail(x0, x1, z0, 1.1, wood);
    for (const x of [126, 134]) { box(0.1, 0.1, 8, wood, x, 1.1, 14); box(0.1, 0.1, 8, wood, x, 0.6, 14); }
    for (const [x0, z0] of [[126, 10], [126, 18]] as const) box(8, 0.1, 0.1, wood, x0 + 4, 0.6, z0);
    // trees around the infield and behind the stand, far hills
    const trunk = lam({ color: "#6b4a2e" }), leaf = [lam({ color: "#4f8a3a" }), lam({ color: "#5f9a44" }), lam({ color: "#3f7a34" })];
    const tree = (x: number, z: number, s: number, i: number, y0 = 0) => {
      cyl(0.18 * s, 0.28 * s, 2.4 * s, trunk, x, y0 + 1.2 * s, z);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1.5 * s * (1 - k * 0.15), 14, 10), leaf[(i + k) % 3]); b.position.set(x + (k - 1) * 1.0 * s, y0 + (3.0 + (k % 2) * 0.7) * s, z + (hh(i, k) - 0.5) * s); b.scale.y = 0.8; b.castShadow = true; R.add(b); }
    };
    for (let k = 0; k < 40; k++) tree(-60 + k * 8 + hh(k, 1) * 4, 30 + hh(k, 2) * 30, 1 + hh(k, 3) * 0.6, k);
    for (let k = 0; k < 20; k++) tree(-80 + k * 14, -34 - hh(k, 4) * 14, 1.2 + hh(k, 5) * 0.6, k + 50);
    const hillM = lam({ map: rep(grassTex(), 60, 20), color: "#cfe0b0" });
    for (const [cx, cz] of [[300, 0]]) for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2 + hh(k, 7), d = 760 + hh(k, 8) * 200;
      const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), hillM);
      h.position.set(cx + Math.cos(a) * d, -2, cz + Math.sin(a) * d); h.scale.set(200 + hh(k, 9) * 120, 40 + hh(k, 10) * 50, 120 + hh(k, 11) * 60); R.add(h);
    }
    // ---- the shed-row stable (x 300): stalls facing +z, doors at z = STALL.z, a roof overhang on posts ----
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(30, 12).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 6, 2.4), color: "#e8d8b8" })); yard.position.set(300, 0.015, 2); yard.receiveShadow = true; R.add(yard);
    const barnW = lam({ color: "#a8342c" }), barnT = lam({ color: "#f0e8d8" }), plank = lam({ map: rep(planks(), 1, 1), color: "#c89a6a" });
    box(22, 3.3, 0.2, barnW, 300, 1.65, STALL.z - 2.8);
    const S0 = 290.75;
    for (let k = 0; k <= 7; k++) box(0.14, 3.3, 2.8, barnT, S0 + k * 2.6 - 1.3, 1.65, STALL.z - 1.4);
    for (let k = 0; k < 7; k++) {
      const cx = S0 + k * 2.6;
      box(2.46, 1.32, 0.1, plank, cx, 0.66, STALL.z + 0.03); // half door
      box(2.46, 0.1, 0.14, barnT, cx, 1.36, STALL.z + 0.03);
      for (const s of [-1, 1]) box(0.08, 1.3, 0.12, barnT, cx + s * 0.55, 0.66, STALL.z + 0.09).rotation.z = s * 0.72;
      box(2.46, 0.7, 0.1, barnW, cx, 2.95, STALL.z + 0.03); // over the opening
      const inside = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ color: "#2a1c18" })); inside.position.set(cx, 2.0, STALL.z - 1.2); inside.layers.set(NOINK); R.add(inside);
    }
    const roofS = box(22.4, 0.16, 5.6, lam({ color: "#5a4a4a" }), 300, 3.5, STALL.z - 0.2); roofS.rotation.x = 0.12;
    for (let k = 0; k < 4; k++) { const b = box(1.0, 0.5, 0.6, lam({ color: "#e0c26a" }), 289.5 + (k % 2) * 1.05, 0.25 + Math.floor(k / 2) * 0.5, STALL.z + 1.1); b.rotation.y = 0.1 * (k - 1.5); }
    const pail = lam({ color: "#a8b0b8" });
    for (const x of [295.2, 305.6]) cyl(0.16, 0.13, 0.32, pail, x, 0.16, STALL.z + 0.4);
    // the scale: platform + column with the dial (the dial itself is a card)
    box(0.95, 0.16, 0.75, lam({ color: "#5a6a5a" }), SCALE.x, 0.08, SCALE.z);
    cyl(0.06, 0.08, 1.9, lam({ color: "#4a5a4a" }), SCALE.x + 0.62, 0.95, SCALE.z - 0.25);
    // ---- the dawn road (x 500): a dirt road along x, fences, trees ----
    const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 3.4).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 40, 0.8) })); road.position.set(ROAD.x, 0.015, ROAD.z); road.receiveShadow = true; R.add(road);
    rail(ROAD.x - 60, ROAD.x + 60, ROAD.z - 2.6, 1.0, wood);
    for (let k = 0; k < 16; k++) tree(ROAD.x - 50 + k * 7 + hh(k, 61) * 3, ROAD.z - 8 - hh(k, 62) * 8, 1 + hh(k, 63) * 0.5, k + 70);
    // ---- the hill road (x 700): a long ramp down toward +x, grass on it, trees on the slope ----
    const L = Math.hypot(HILL.x1 - HILL.x0, HILL.h);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(L, 1, 40), lam({ map: rep(grassTex(), 20, 10), color: "#e4f0d0" }));
    ramp.position.set((HILL.x0 + HILL.x1) / 2, HILL.h / 2 - 0.5 * Math.cos(SLOPE), -8); ramp.rotation.z = -SLOPE; ramp.receiveShadow = true; R.add(ramp);
    const plateau = box(80, HILL.h, 40, lam({ map: rep(grassTex(), 20, 10), color: "#e4f0d0" }), HILL.x0 - 40, HILL.h / 2, -8); plateau.castShadow = false;
    const hroad = new THREE.Mesh(new THREE.PlaneGeometry(L, 3.2).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 14, 0.7) }));
    hroad.position.set((HILL.x0 + HILL.x1) / 2, HILL.h / 2 + 0.02, 0.6); hroad.rotation.z = -SLOPE; hroad.receiveShadow = true; R.add(hroad);
    const flat = new THREE.Mesh(new THREE.PlaneGeometry(60, 3.2).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 12, 0.7) })); flat.position.set(HILL.x1 + 30, 0.02, 0.6); R.add(flat);
    const top2 = new THREE.Mesh(new THREE.PlaneGeometry(60, 3.2).rotateX(-Math.PI / 2), lam({ map: rep(dirtT, 12, 0.7) })); top2.position.set(HILL.x0 - 30, HILL.h + 0.02, 0.6); R.add(top2);
    for (let k = 0; k < 14; k++) { const x = HILL.x0 - 20 + k * 8 + hh(k, 81) * 3, z = -6 - hh(k, 82) * 14; tree(x, z, 1 + hh(k, 83) * 0.4, k + 90, hillY(x) - 0.1); }
    for (let x = HILL.x0 - 10; x < HILL.x1 + 30; x += 2.4) cyl(0.05, 0.06, 1.0, wood, x, hillY(x) + 0.5, -1.4);
    void green;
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
    this.fog.near = 90 + c.pos[1] * 3; this.fog.far = 900 + c.pos[1] * 20;
    scene.fog = this.fog; scene.background = null;
    for (const m of this.clouds) m.quaternion.copy(cam.quaternion);
    // the start tape flies up at the off; the bell swings while it rings
    this.barrier.position.y = 1.25 + 6 * smooth((wf - F0 + 2) / 8); this.barrier.visible = wf < F0 + 6;
    const ring = f - W("suena") + 2;
    this.bell.rotation.z = ring > 0 && ring < 40 ? 0.45 * Math.sin(ring * 0.75) * (1 - ring / 40) : 0;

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
      const hzd = Math.hypot(cam.position.x - x, cam.position.z - z), el = Math.atan2(cam.position.y - (y + 1.0 * scale), Math.max(0.3, hzd));
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2), lean: -Math.max(-0.12, Math.min(0.42, el * 0.6)), sx } as never);
      if (d * scale < 60) blob(st, sunDir, x, pose.dy && pose.dy > 0.1 ? pose.dy : 0, z, scale);
    };
    const A = (who: string, ph = 0, df = 0) => act(who, f - df, ph);
    const fxCard = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Record<string, unknown> = {}) =>
      st.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra } as never);

    /** a horse with its rider, heading along (hx, hz). Profile when the camera is off to the side (mirrored so it runs
     *  the right way on screen), the front drawing when the camera is ahead of it. slump 0..1 folds the rider forward. */
    const steed = (key: string, coat: Coat, rider: Outfit | null, ro: FrontOpts, x: number, y: number, z: number, hx: number, hz: number, ph: number | null, pitch: number, slump: number, i: number) => {
      if (!visible(x, 1.6 + y, z, 3.6)) return;
      const d = cam.position.distanceTo(this.v.set(x, 1.6 + y, z)) / HS, [w, h, k] = tierW(d);
      const head = Math.atan2(hx, hz), rel = relOf(x, z, head), frontal = Math.abs(rel) < 0.62;
      const close = d < 12;
      const o2: FrontOpts = { ...ro, light, seed: (i % 6) + 1, blink: slump > 0.5 ? 0 : close ? (ro.blink ?? lidAt(i)) : 0 };
      if (slump > 0.5) { o2.expr = "dead"; o2.headTilt = 14; }
      const bob = ph === null ? 0 : 0.07 * Math.abs(Math.sin(Math.PI * 2 * ph));
      const sl = Math.round(slump * 6) / 6, pr = Math.round(pitch);
      let draw: (p: Pen) => void, mirror = false, k2: string;
      if (frontal) {
        k2 = `F|${pr}|${sl}`;
        draw = (p) => horseFront(p, coat, 1000, rider ? () => {
          p.g.save(); p.g.translate(0, sl * 70);
          rideFront(p, rider, 1000, Math.max(0, pr / 2), { ...o2, tilt: 0 }, 0.85); p.g.restore();
        } : undefined, Math.max(0, pr / 2), -1);
      } else {
        mirror = hx * right.x + hz * right.z < 0;
        k2 = `S|${ph === null ? "n" : ph}|${pr}|${sl}`;
        draw = (p) => horse(p, coat, 1000, ph, rider ? () => {
          const at: [number, number] = [1000, WG - 585];
          p.g.save(); p.g.translate(at[0], at[1] + 20); p.g.rotate(0.12 + sl * 0.62); p.g.translate(-at[0], -at[1] - 20);
          ride(p, rider, at, { ...o2, facing: 1 }, 0.85); p.g.restore();
        } : undefined, pr);
      }
      const sx = frontal ? 1 : 1 - 0.22 * smooth((Math.abs(Math.cos(rel)) - 0.45) / 0.4);
      st.places.push({ key: `${key}|${k2}|${rider ? JSON.stringify(o2) : "-"}|${w}`, x, y: y + bob, z, size: [w, h, k], wide: true, scale: HS, mirror, sx, lean: 0, draw } as never);
      if (d * HS < 80) { blob(st, sunDir, x - 0.8 * hx, 0, z - 0.8 * hz, 1.7); blob(st, sunDir, x + 0.8 * hx, 0, z + 0.8 * hz, 1.7); }
    };
    const gaitOf = (x: number, speed: number) => (speed < 0.03 ? null : Math.floor((((x / 3.4) % 1 + 1) % 1) * 8) / 8);
    const place = SHOTS[id - 1].place;

    // ---------------- the track ----------------
    if (place === "pista" && id !== 28) {
      const fallen = wf >= FALL0;
      // Sweet Kiss and Frank
      const x = skX(wf), sp = skX(wf + 1) - x, J = jumpAt(x), slump = smooth((wf - SLUMP) / 8);
      const alive: FrontOpts = { mode: "sit", expr: wf < F0 ? "grin" : "stern", headTilt: -4, look: 0.6 };
      steed("sk", SWEET, fallen ? null : FRANK_SILK, alive, x, J.y, SKZ, 1, 0, gaitOf(x, sp), J.pitch, slump, 1);
      for (let k = 0; k < 3; k++) {
        const rx = rivX(k, wf), rs = rivX(k, wf + 1) - rx, RJ = jumpAt(rx);
        steed(`r${k}`, RIVC[k], RIDERS[k], { mode: "sit", expr: k === 1 ? "shout" : "stern", headTilt: 4 - k * 3, look: 0.6 }, rx, RJ.y, RIVZ[k], 1, 0, gaitOf(rx, rs), RJ.pitch, 0, 10 + k);
      }
      // the dust kicked up behind the galloping horses
      for (const [k, hx2, hz2] of [[0, x, SKZ], [1, rivX(0, wf), RIVZ[0]], [2, rivX(1, wf), RIVZ[1]], [3, rivX(2, wf), RIVZ[2]]] as const) {
        const spd = (k === 0 ? skX(wf + 1) : rivX(k - 1, wf + 1)) - hx2;
        if (spd < 0.2) continue;
        for (let j = 0; j < 3; j++) { const u = ((wf * 0.09 + j / 3 + k * 0.21) % 1); fxCard(`dust|${Math.round(u * 6)}`, 256, 256, (p) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, u); }, hx2 - 1.2 - u * 2.2, 0.3 + u * 0.4, hz2 + 0.2, 1.1 + u, 1.1 + u, { soft: true }); }
      }
      // the heart (the replay of the moment it stops)
      if (id === 20) {
        const H = [x + 0.05, 2.0 + J.y - slump * 0.25, SKZ + 0.45] as const, dead = wf >= SLUMP - 2;
        const beat = dead ? 0 : Math.max(0, Math.sin((wf * Math.PI * 2) / (wf > SLUMP - 20 ? 6 : 10))) ** 3;
        fxCard(`heart|${dead ? 1 : 0}|${Math.round(beat * 4)}`, 256, 256, heartDraw(Math.round(beat * 4) / 4, dead), H[0], H[1], H[2] + 0.25, 0.6, 0.6);
        if (dead && wf < SLUMP + 10) fxCard(`hb|${wf - SLUMP}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, (wf - SLUMP + 2) / 12, "#ffffff", 9, 30, 220); }, H[0], H[1], H[2] + 0.05, 1.0, 1.0, { soft: true });
      }
      // the people who run to him, the touch, the fall
      if (f >= RUN0 - 4 && (id === 17 || id === 18 || id === 19)) {
        const Rn = A("run");
        const ends: [number, number][] = [[OWNER_AT[0], OWNER_AT[2]], [SKSTOP - 2.0, 3.0], [SKSTOP + 1.6, 2.7]];
        const starts: [number, number][] = [[SKSTOP - 3.6, 8.6], [SKSTOP - 4.8, 9.4], [SKSTOP - 1.2, 9.8]];
        ends.forEach(([ex, ez], k) => {
          const u = clamp01((f - RUN0 - k * 3) / 34), s0 = starts[k];
          const px = s0[0] + (ex - s0[0]) * smooth(u), pz = s0[1] + (ez - s0[1]) * smooth(u), moving = u > 0 && u < 1;
          const frontY = moving ? Math.atan2(ex - s0[0], ez - s0[1]) : k === 0 ? 0.25 : k === 1 ? 0.5 : -0.4;
          const o = k === 0 ? OWNER : STEW[k - 1];
          const touching = k === 0 && f >= TOUCH && f < FALL0 + 6;
          person(`run${k}`, o, px, pz, { mode: moving ? "march" : "stand", phase: gait(t + k * 0.3, 2.4), lift: 70, expr: Rn.expr, headTilt: Rn.headTilt, look: k === 2 ? -(Rn.look ?? 0) : Rn.look,
            prop: touching ? "point" : null, wave: !moving && k > 0 && f < FALL0 ? 1 : undefined }, 30 + k, frontY, 1, { dy: Rn.dy });
        });
      }
      if (fallen && (id === 18 || id === 19)) {
        const u = clamp01((f - FALL0) / (FALL1 - FALL0)), x0 = SKSTOP, y0 = 2.05, z0 = SKZ + 0.35;
        const px = x0 + (FRANK_DOWN[0] - x0) * u, pz = z0 + (FRANK_DOWN[2] - z0) * u, py = u < 1 ? y0 + (FRANK_DOWN[1] - y0) * u * u + 0.25 * Math.sin(Math.PI * u) : FRANK_DOWN[1];
        const spin = -(Math.PI / 2) * smooth(u * 1.1);
        const fo: FrontOpts = { mode: u < 1 ? "fall" : "stand", expr: "dead", blink: 0, light, seed: 2, headTilt: 10 };
        fxCard(`frankfall|${u < 1 ? 1 : 0}|${light}`, 480, 800, (p) => { p.g.scale(0.8, 0.8); bodyFront(p, FRANK_SILK, fo); }, px, py + (u < 1 ? 0.2 : 0), pz, 1.3, 2.16, { spin });
        if (f >= FALL1 && f < FALL1 + 8) fxCard(`thud|${f - FALL1}`, 256, 256, (p) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, (f - FALL1) / 8); }, FRANK_DOWN[0], 0.3, FRANK_DOWN[2] + 0.3, 2.0, 1.4, { soft: true });
      }
      // the crowd at the rail when he wins: arms up, hats in the air
      if (id === 16) {
        const Cr = A("crowd");
        FRONTROW.forEach((q, k) => { const C2 = A("crowd", k % 2 ? 1 : -1, k % 3); person(`fr${k}`, q.o, q.x, q.z, { mode: "stand", expr: k % 3 === 1 ? "laugh" : Cr.expr, headTilt: C2.headTilt, wave: 1, look: k % 2 ? 0.5 : -0.5 }, 40 + k, 0.1 * (k - 3), 1, { dy: C2.dy }); });
        for (let k = 0; k < 9; k++) {
          const s0 = W("gano", 2) + k * 2, df = (f - s0) / FPS;
          if (df < 0) continue;
          const hx2 = FIN - 2.5 + k * 0.7, hy2 = 1.9 + df * 5.5 - 4.9 * df * df * 0.6;
          fxCard(`hat|${k % 2}`, 128, 96, hatDraw(k % 2), hx2, hy2, -9.2 - (k % 3) * 0.6, 0.5, 0.375, { spin: df * (k % 2 ? 9 : -8) });
        }
      }
      // the betting board and two bettors laughing at «20 a 1»
      if (id === 8) {
        fxCard(`board|${f >= W("nadie") ? 1 : 0}`, 1024, 640, boardDraw(f >= W("nadie")), BOARD.x, BOARD.y, BOARD.z, 3.0, 1.875);
        const B = A("bettors"), B2 = A("bettors", -1, 3);
        person("bet0", townsfolk(4), BOARD.x - 1.15, BOARD.z + 1.3, { mode: "stand", expr: B.expr, headTilt: B.headTilt, look: 0.6, prop: "point" }, 50, 0.5, 1, { dy: B.dy });
        person("bet1", townsfolk(6), BOARD.x + 1.35, BOARD.z + 1.0, { mode: "stand", expr: B2.expr, headTilt: B2.headTilt, look: -0.6, prop: "news" }, 51, -0.5, 1, { dy: B2.dy });
      }
      // the bell rings
      if (id === 11) { const r0 = f - W("suena") + 2; if (r0 > 0 && r0 < 30) for (const k of [0, 1]) fxCard(`ring|${Math.round(((r0 / 14 + k * 0.5) % 1) * 8)}`, 300, 300, (p) => { p.g.scale(0.5, 0.5); fxRing(p, (r0 / 14 + k * 0.5) % 1); }, BELL.x, BELL.y - 0.2, BELL.z + 0.4, 1.4, 1.4, { soft: true }); }
      // ¡Ganó! burst at the line
      if (f >= FINF && f < FINF + 10 && id === 15) fxCard(`win|${f - FINF}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, (f - FINF) / 10, "#fff3b0", 12, 30, 230); }, FIN, 2.2, SKZ + 0.6, 3.2, 3.2, { soft: true });
    }
    // ---------------- the paddock at dusk (shot 28): alone, the saddle on the rail ----------------
    if (id === 28) {
      steed("skp", SWEET, null, {}, 130, 0, 14, -1, 0.15, null, 0, 0, 1);
      fxCard("saddle", 256, 160, saddleDraw, 127.0, 1.15, 18.04, 0.95, 0.6);
    }
    // ---------------- the stable ----------------
    if (place === "establo") {
      // horses looking over their doors
      for (let k = 0; k < 4; k++) {
        const sx2 = STALL.x - 2.6 + k * 2.6;
        const sk = k === 1, pop = sk && id >= 29 ? smooth((f - W("pusieron") - 2) / 7) : 1;
        if (sk && id >= 29 && pop <= 0) continue;
        fxCard(`over|${k}|${sk && id >= 29 ? Math.round(pop * 6) : 6}`, 512, 512, headOverDraw(STALLED[k], k % 2 ? 0.4 : -0.5), sx2, 1.25 + 0.5 * pop, STALL.z - 0.25, 1.35, 1.35);
      }
      fxCard("plate|SK", 512, 128, plateDraw("SWEET KISS", "#f4efe2", INK), STALL.x, 2.82, STALL.z + 0.12, 1.4, 0.35);
      if (id === 30) {
        const u = smooth((f - W("muerte") + 4) / 6), drop = (1 - u) * 0.8 + Math.sin(u * Math.PI) * 0.05;
        if (u > 0) fxCard("plate|OD", 512, 128, plateDraw("OF DEATH", "#2a1418", "#ff5a50"), STALL.x, 2.45 + drop, STALL.z + 0.16, 1.3, 0.325, { spin: (1 - u) * 0.3 });
      }
      if (id === 5 || id === 6) {
        // Frank walks along the shed row with the bucket, bends, puts it down at Sweet Kiss's door
        const P = frankStable(f), walking = f > WALK0 && f < WALK1;
        const dist = Math.abs(P[0] - 297.85), bend = smooth((f - DROP + 6) / 5) * (1 - smooth((f - DROP - 6) / 6));
        const Fk = A("frank"), silk = f >= OPP;
        const held = f < DROP && id === 5 ? "bucket" : null;
        person("frank", silk ? FRANK_SILK : FRANK_WORK, P[0], P[2], { mode: walking ? "march" : "stand", phase: (dist / 1.6) % 1, lift: 45, expr: Fk.expr, headTilt: Fk.headTilt,
          look: Fk.look, tilt: 18 * bend, prop: held }, 1, id === 6 ? -0.6 : walking ? Math.PI / 2 : 0.9, 1, { dy: Fk.dy - 0.08 * bend });
        if (f >= DROP) fxCard("pailG", 128, 128, (p) => { p.g.translate(64, 20); p.g.scale(1.6, 1.6); p.g.translate(-64, -20); /* bucket on the ground */ p.poly([[42, 30], [86, 30], [81, 68], [47, 68]], "#b8c0c8", 4); p.ell(64, 30, 22, 5, "#6aa8d8", 3); }, P[0] + 0.42, 0.24, P[2] + 0.1, 0.5, 0.5);
        if (id === 6) {
          const Ow = A("owner");
          person("owner", OWNER, 299.95, 0.75, { mode: "stand", expr: Ow.expr, headTilt: Ow.headTilt, look: 0.8, prop: f < OPP + 10 ? "point" : null, wave: f >= OPP + 10 ? 1 : undefined }, 2, 0.7, 1, { dy: Ow.dy });
          const pu = (f - OPP + 2) / 12;
          if (pu > 0 && pu < 1) fxCard(`puff|${Math.round(pu * 10)}`, 256, 256, (p) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, pu); }, P[0], 1.1, P[2] + 0.3, 2.4, 2.4, { soft: true });
          if (pu > 0 && pu < 1) fxCard(`spark|${Math.round(pu * 10)}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, pu, "#fff3b0", 10, 40, 230); }, P[0], 1.3, P[2] + 0.35, 1.5, 1.5, { soft: true });
        }
      }
      if (id === 9) {
        // the scale: he steps on, the needle jumps into the red, then sinks as the days go by
        const Fk = A("frank"), on = smooth((f - STEP) / 8);
        const px = SCALE.x - 0.85 * (1 - on), py = 0.16 * on + 0.12 * Math.sin(Math.PI * on);
        person("frankS", FRANK_WORK, px, SCALE.z + 0.05, { mode: on > 0 && on < 1 ? "march" : "stand", phase: on * 0.5, lift: 50, expr: Fk.expr, headTilt: Fk.headTilt, look: Fk.look, tilt: Fk.tilt }, 3, 0.3, 1, { dy: py + Fk.dy });
        const jump = smooth((f - STEP - 4) / 6), sink = smooth((f - W("sin") + 4) / 18);
        const ang = 0.12 * jump + 0.04 * Math.sin((f - STEP) * 0.6) * jump * (1 - smooth((f - STEP - 18) / 10)) - 0.2 * sink;
        fxCard(`dial|${Math.round(ang * 100)}`, 256, 256, dialDraw(ang), SCALE.x + 0.62, 2.0, SCALE.z - 0.18, 0.62, 0.62);
        const gr = f - W("comer") + 2;
        if (gr > 0 && gr < 16) fxCard(`growl|${Math.round(gr / 2)}`, 420, 210, (p) => fxCreak(p, gr / 16), px + 0.1, 1.0 + py, SCALE.z + 0.45, 0.8, 0.4, { soft: true });
      }
    }
    // ---------------- the dawn road: running wrapped up, sweating ----------------
    if (place === "camino") {
      const P = RUNR(f), ph = gait(t, 1.5);
      const mirror = right.x < 0;
      const Fk = A("frank");
      st.places.push({ key: `frankRun|${ph}|${light}`, x: P[0], y: 0, z: P[2], size: tier(cam.position.distanceTo(this.v.set(P[0], 1.2, P[2]))), scale: 1,
        draw: (p: Pen) => bodySide(p, FRANK_COAT, { mode: "march", phase: ph, expr: "pained", light, seed: 2, stride: 1.5 }), mirror, lean: 0, sx: 1 } as never);
      void Fk;
      blob(st, sunDir, P[0], 0, P[2], 1);
      for (let k = 0; k < 10; k++) {
        const s0 = W("corriendo") + k * 5, df = (f - s0) / FPS;
        if (df < 0 || df > 0.6) continue;
        const sd = k % 2 ? 1 : -1;
        fxCard("drop", 64, 64, dropDraw, P[0] - 0.4 * df * 3 + sd * 0.1, 1.85 + df * 1.6 - 4.9 * df * df, P[2] + sd * 0.25 * df * 3, 0.12, 0.12);
      }
      for (let k = 0; k < 3; k++) { const u = ((t * 1.3 + k / 3) % 1); fxCard(`steam|${Math.round(u * 6)}`, 256, 256, (p) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, u); }, P[0] - 0.3 - u * 0.8, 1.7 + u * 0.8, P[2], 0.8 + u * 0.6, 0.8 + u * 0.6, { soft: true }); }
    }
    // ---------------- the hill road: the car rolling down ----------------
    if (place === "cuesta") {
      const C = carAt(f), wh = (carX(f) / 0.38) % (Math.PI / 6), D = A("driver");
      const mirror = right.x < 0, whq = Math.round(wh * 24) / 24;
      const dro: FrontOpts = { expr: D.expr, headTilt: D.headTilt, light, seed: 4, look: 0.5, facing: 1 };
      fxCard(`car|${whq}|${JSON.stringify(dro)}`, 1024, 512, carDraw(whq, DRIVER, dro), C[0], C[1] + 0.86 + 0.02 * Math.sin(f * 1.3), C[2], 3.6, 1.8, { spin: (mirror ? 1 : -1) * SLOPE, mirror });
      blob(st, sunDir, C[0] - 0.9, C[1], C[2], 1.6); blob(st, sunDir, C[0] + 0.9, C[1], C[2], 1.6);
      for (let k = 0; k < 8; k++) {
        const s0 = Math.floor(f / 5) * 5 - k * 5, u = (f - s0) / 25;
        if (s0 > OFF || u > 1) continue;
        const tx = carX(s0) - 1.75, ty = hillY(tx) + 0.25;
        fxCard(`exh|${Math.round(u * 8)}`, 256, 256, (p) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, u); }, tx - u * 0.6, ty + u * 0.9, C[2] - 0.1, 0.5 + u * 0.9, 0.5 + u * 0.9, { soft: true });
      }
      const ob = f - OFF;
      if (ob >= 0 && ob < 16) fxCard("pof", 512, 256, bangDraw("¡pof!", "#f4efe2"), carX(f) - 2.2, hillY(carX(f) - 2.2) + 1.5 + ob * 0.02, C[2] + 0.2, 1.4, 0.7);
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
    return focus;
  }
}
void SU; void FINF;
