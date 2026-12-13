// «La guerra de los emús»: one three.js world posed per frame (pure function of shot id + frame), same renderer as the
// approved shorts (painted sky by elevation, two-tone materials, lit character cards with contact blobs, world ink).
// Layout: the wheat farm at the origin (the field to the right, the iron-roofed shack to the left, the dirt road along
// z 10.6); the army camp at x 200; the dock at x 600; the red-dirt plain where the birds run at x 1000+.
// Cards never read flat: people turn to 3/4 toward an orbiting camera; emus switch between the profile drawing
// (mirrored by their heading on screen) and the front drawing when the camera is ahead. The far herd is instanced.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, FrontOpts, SKINS, fxBurst, fxPuff, INK, shade, mix, thickAngle } from "./toon";
import { Pool, Actor, Fx, Stage, tier, light2D, blob, BODY } from "./troop";
import { NOINK } from "./ink";
import { LIGHTS, LOOK, LightPreset, WorldLook } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { cloudHD, rep, ctex, CLOUD_DAY, planks } from "./paint";
import { atlas, Crowd } from "./crowd";
import { herdAtlas, Herd, Bird } from "./herd";
import { act } from "./act";
import { FPS, SHOTS, camAt, smooth, clamp01, timeOf, Time, W, FIELD, ROADZ, GATE, SOW, FT, ET, E3, FLAG3, PECKC, TRUCK_STOP, truckIn, T11B, MAJ_AT,
  PX, VE, lead1, GUN1, S14, lead14, S15, truckX15, TZ, S17, lead17, S18, lead18, RETREAT, S20, truckX20, GUN2, SPLIT,
  CRATE, CRATE_H, MAP, PARADE, DOCK0, walkDock } from "./story";

// ---------------- light ----------------
const DAY: LightPreset = { ...LIGHTS.day, el: 52, sunCol: "#fff1d8" };
const DAYK: WorldLook = { ...LOOK.day, sat: 1.06 };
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
const GOLD: LightPreset = { ...LIGHTS.golden, el: 15, sunI: 4.4, shade: [0.3, 0.22, 0.36], lift: [0.06, 0.05, 0.1] };
const GOLDK: WorldLook = { ...LOOK.golden, sky: { c: ["#ffb27a", "#f59a78", "#d97a8a", "#8a6aa8", "#4a4f8f"], e: [0, 4, 10, 20, 45] } };
const TIME_L: Record<Time, [LightPreset, WorldLook]> = {
  morning: [{ ...mixP(DAY, GOLD, 0.4), el: 26 }, mixP(DAYK, GOLDK, 0.35)],
  day: [DAY, DAYK],
  lab: [{ ...DAY, el: 40, lit: [1.25, 1.05, 1.2], shade: [0.3, 0.22, 0.34], sunCol: "#ffe0f0", sunI: 2.4, charTint: [1.0, 0.92, 1.0] }, { ...DAYK, sat: 1.1, sky: { c: ["#ffd6e8", "#f4c0e0", "#d8b0f0", "#a89cf0", "#7a86e8"], e: [0, 4, 10, 20, 45] } }],
  golden: [GOLD, GOLDK],
  night: [DAY, DAYK],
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
const soldier = (v: number, rifle = true): Outfit => ({ jacket: ["#a08c5c", "#968256", "#aa9666"][v % 3], pants: "#8a7850", boots: "#4a3020", hat: "slouch", cap: ["#8c7a50", "#7e6c46", "#94825a"][v % 3],
  belt: "#6a4a2a", buttons: "#c8a850", skin: SKINS[[1, 0, 3, 2][v % 4]], rifle, moustache: v % 3 === 2 ? "#4a3020" : undefined } as Outfit);
const MAJOR: Outfit = { jacket: "#94845a", pants: "#7a6a46", boots: "#3a2818", hat: "kepi", cap: "#7a6a46", buttons: "#d9b45a", belt: "#5a3a22", moustache: "#6a4a2a", build: "stout", skin: SKINS[1] } as Outfit;
const FARMER: Outfit = { jacket: "#dccca2", pants: "#4a5a7a", boots: "#5a3a24", hat: "slouch", cap: "#6a5a42", skin: SKINS[2], belt: "#5a3a22" } as Outfit;
const OFFICIAL: Outfit = { jacket: "#4a4a58", pants: "#3a3a46", boots: "#2a2024", hat: "bowler", cap: "#2a2630", tie: "#8a2a3a", skin: SKINS[1], moustache: "#3a2a22" } as Outfit;
const PRESS: Outfit[] = [
  { jacket: "#6a5a48", pants: "#4a4038", boots: "#3a2a22", hat: "fedora", cap: "#5a4a3a", tie: "#2f5f8a", skin: SKINS[0] } as Outfit,
  { jacket: "#4a5a6a", pants: "#3a3f52", boots: "#2a2024", hat: "fedora", cap: "#3a3a42", tie: "#c8343a", skin: SKINS[3] } as Outfit,
];
const folk30 = (v: number): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9", "#a8843a"];
  const o: Outfit = { jacket: coats[v % 7], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  if (v % 3 === 1) return { ...o, hat: "hair", hair: ["#5a3b2a", "#2a2026", "#c08a4a"][v % 3], dress: ["#d9a441", "#c25a7a", "#5a8fc2", "#e07a5a"][v % 4] };
  if (v % 3 === 2) return { ...o, hat: "cap", cap: ["#3a3a42", "#6a5a4a", "#2f5f6a"][v % 3] };
  return { ...o, hat: "fedora", cap: ["#4a3a2e", "#3a3a42", "#7a6a52"][v % 3], moustache: v % 2 ? "#3a2618" : undefined } as Outfit;
};
const FARMERS: Outfit[] = [FARMER, { ...FARMER, jacket: "#b8c8d8", hat: "fedora", cap: "#5a4a3a", skin: SKINS[0], moustache: "#6a4a2a" } as Outfit,
  { ...FARMER, jacket: "#e0b8a0", hat: "hair", hair: "#7a4a2a", dress: "#5a8fc2", skin: SKINS[3] } as Outfit];
const CROWD_O = Array.from({ length: 16 }, (_, i) => folk30(i));

// ---------------- the emu ----------------
type Emu = { pose: "stand" | "run" | "peck"; ph: number; peck?: number; flap?: number; light: number; front?: boolean; blink?: number;
  mood?: "calm" | "smug" | "scared" | "angry"; chew?: number; stalk?: boolean; helmet?: boolean; cap?: boolean; band?: boolean };
const FE = "#7c5c3e", FE_D = "#57402e", NECK = "#4e4038", SKINB = "#86acd2", LEGC = "#8e877a", BEAK = "#433c3a", HEADC = "#3c3634";
const lerpP = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** a tapering tube along a quadratic curve a -> c -> b, width w0 at a to w1 at b */
const tube = (a: P2, c: P2, b: P2, w0: number, w1: number, n = 14): P2[] => {
  const L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = (u: number): P2 => [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]];
    const p = q(t), p2 = q(Math.min(1, t + 0.01)), p1 = q(Math.max(0, t - 0.01)), dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * t) / 2;
    L.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); R.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]);
  }
  return [...L, ...R.reverse()];
};
/** an emu on the 600 x 1000 card design (ground at y 975), profile facing +x, or the front view */
const emuDraw = (o: Emu) => (p: Pen) => {
  const G = 975, ow = 10, th = thickAngle(o.light), L = o.light, g = p.g;
  const fill = (pts: P2[], col: string, w = ow) => { p.gradFill(pts, col, shade(col, 0.74), L); p.inkRing(pts, w, th); };
  const run = o.pose === "run", pk = o.pose === "peck" ? (o.peck ?? 0) : 0;
  const bob = run ? 16 * Math.cos(4 * Math.PI * o.ph) : 0, fl = o.flap ?? 0;
  const shag = (cx: number, cy: number, rx: number, ry: number, rot: number, seed: number): P2[] => {
    const out: P2[] = [];
    for (let i = 0; i < 56; i++) {
      const a = (i / 56) * Math.PI * 2, s = Math.sin(a), lo = Math.max(0, s), j = lo > 0.2 ? (i % 2 ? 16 : -4) * lo + 8 * hh(i, seed) * lo : 0;
      out.push([cx + (rx + (s > 0 ? 6 : 0)) * Math.cos(a), cy + ry * s + j]);
    }
    return rp(out, rad(rot), cx, cy);
  };
  const eye = (ex: number, ey: number, k = 1, dir = 1) => {
    if (o.blink) { p.stroke([[ex - 14 * k, ey], [ex + 14 * k, ey]], 6); return; }
    const sc = o.mood === "scared";
    p.ell(ex, ey, (sc ? 20 : 17) * k, (sc ? 21 : 18) * k, "#ffffff", 5);
    p.ell(ex + 4 * dir * k, ey + 1, (sc ? 7 : 10) * k, (sc ? 7 : 10) * k, "#e08a2a", 0);
    p.dot(ex + 5 * dir * k, ey + 1, (sc ? 3.5 : 5.5) * k);
    p.dot(ex + 1 * dir * k, ey - 5 * k, 2.6 * k, "#ffffff");
    if (o.mood === "smug") { p.poly([[ex - 19 * k, ey - 2 * k], [ex - 19 * k, ey - 22 * k], [ex + 19 * k, ey - 22 * k], [ex + 19 * k, ey - 2 * k]], HEADC, 0); p.stroke([[ex - 18 * k, ey - 2 * k], [ex + 18 * k, ey - 3 * k]], 6); }
    if (o.mood === "angry") p.stroke([[ex - 20 * k * dir, ey - 24 * k], [ex + 18 * k * dir, ey - 12 * k]], 8);
  };
  const helmet = (hx: number, hy: number, k = 1) => {
    p.ell(hx, hy - 18 * k, 72 * k, 13 * k, "#6e7048", 7);
    p.ell(hx, hy - 22 * k, 44 * k, 30 * k, "#7c7e54", 7, 180, 360);
    p.stroke([[hx - 30 * k, hy - 14 * k], [hx - 20 * k, hy + 30 * k]], 4, "#4a3a2a");
  };
  const cap = (hx: number, hy: number, k = 1, dir = 1) => {
    const body: P2[] = [[hx - 34 * k, hy - 20 * k], [hx + 32 * k, hy - 24 * k], [hx + 30 * k, hy - 66 * k], [hx - 34 * k, hy - 62 * k]];
    p.poly(rp(body, -0.12 * dir, hx, hy), "#7a6a46", 7);
    p.poly(rp([[hx - 34 * k, hy - 20 * k], [hx + 32 * k, hy - 24 * k], [hx + 32 * k, hy - 34 * k], [hx - 34 * k, hy - 31 * k]], -0.12 * dir, hx, hy), "#c0353a", 5);
    p.ell(hx + 30 * k * dir, hy - 20 * k, 28 * k, 7 * k, "#1c1a1c", 4, 0, 360, -8 * dir);
    const [bx, by] = rp([[hx, hy - 46 * k]], -0.12 * dir, hx, hy)[0]; p.ell(bx, by, 7 * k, 7 * k, "#d9b45a", 3);
  };
  const plaster = (x: number, y: number, a: number) => {
    for (const d of [0, Math.PI / 2]) {
      const c = Math.cos(a + d), s = Math.sin(a + d), hw = 34, hh2 = 11;
      p.poly([[x - c * hw + s * hh2, y - s * hw - c * hh2], [x + c * hw + s * hh2, y + s * hw - c * hh2], [x + c * hw - s * hh2, y + s * hw + c * hh2], [x - c * hw - s * hh2, y - s * hw + c * hh2]], "#f4cfa4", 4);
    }
    p.dot(x - 6, y - 3, 2.5, "#c8a07a"); p.dot(x + 6, y + 3, 2.5, "#c8a07a");
  };
  if (o.front) {
    // legs (front), body, neck straight up, the head looking at us
    for (const s of [-1, 1]) {
      const w = run ? Math.sin(2 * Math.PI * (o.ph + (s > 0 ? 0.5 : 0))) : 0, lift = run ? 90 * Math.max(0, w) : 0;
      const hx = 300 + s * 44, fx = hx + s * 12, fy = G - lift, kx = hx + s * 26, ky = 820 + bob - lift * 0.5;
      p.band([[hx, 700 + bob], [kx, ky], [fx, fy]], LEGC, 22, 4, "round");
      p.band([[hx, 690 + bob], [hx + s * 8, 760 + bob]], FE_D, 44, 5, "round");
      for (const dx of [-30, 0, 30]) p.band([[fx, fy], [fx + dx, fy + 14]], LEGC, 11, 3.5, "round");
    }
    g.save(); g.translate(0, bob);
    const hy = 236 + pk * 520, hs = 1 + pk * 0.25;
    fill(shag(300, 590, 150, 128, 0, 3), FE);
    for (let k = 0; k < 12; k++) { const x = 190 + hh(k, 4) * 220, y = 520 + hh(k, 5) * 150; p.stroke([[x, y], [x + 6, y + 26]], 5, FE_D); }
    for (const s of [-1, 1]) fill(rp(ep(300 + s * 140, 560, 26, 16, 0), -s * fl * 1.1, 300 + s * 124, 556), FE_D, 7);
    const nk = tube([300, 500], [300, (500 + hy) / 2], [300, hy + 20], 64, 34);
    fill(nk, NECK);
    p.band([[300, hy + 60], [300, hy + 170 - pk * 60]], SKINB, 22, 0, "round");
    fill(ep(300, hy, 40 * hs, 36 * hs), HEADC, 9);
    for (const s of [-1, 1]) p.ell(300 + s * 18 * hs, hy + 6 * hs, 14 * hs, 18 * hs, SKINB, 0);
    p.ell(300, hy + 26 * hs, 22 * hs, 12 * hs, BEAK, 6);
    if (o.chew) p.ell(300, hy + 34 * hs, 14 * hs, 6 * hs * o.chew, "#2a1a1a", 0);
    p.dot(294, hy + 22 * hs, 2.5, "#1a1414"); p.dot(306, hy + 22 * hs, 2.5, "#1a1414");
    for (const s of [-1, 1]) eye(300 + s * 24 * hs, hy - 6 * hs, 0.9 * hs, -s * 0.2);
    if (o.band) { plaster(236, 600, 0.4); plaster(360, 650, -0.3); plaster(300, hy + 120, 0.2); }
    if (o.helmet) helmet(300, hy - 8 * hs, hs);
    if (o.cap) cap(300, hy - 6 * hs, hs, 1);
    if (o.stalk) { p.stroke([[300, hy + 34 * hs], [360, hy + 110 * hs]], 6, "#d8b048"); p.ell(366, hy + 122 * hs, 9, 22, "#e8c05a", 4, 0, 360, -30); }
    g.restore();
    return;
  }
  // ---- profile, facing +x ----
  const hip: P2 = [322, 652 + bob];
  for (const s of [0, 1]) {
    const ph = o.ph + s * 0.5, w = run ? Math.sin(2 * Math.PI * ph) : 0;
    const lift = run ? 120 * Math.max(0, Math.cos(2 * Math.PI * ph)) : 0;
    const fx = hip[0] + (run ? 165 * w : s ? 26 : -22), fy = G - lift;
    const kx = (hip[0] + fx) / 2 - (run ? 46 + 30 * Math.max(0, Math.cos(2 * Math.PI * ph)) : 40), ky = hip[1] + (fy - hip[1]) * 0.5;
    const col = s ? LEGC : shade(LEGC, 0.78);
    p.band([lerpP(hip, [kx, ky], 0.35), [kx, ky], [fx, fy]], col, 24, 4, "round");
    p.band([hip, lerpP(hip, [kx, ky], 0.5)], s ? FE_D : shade(FE_D, 0.8), 50, 5, "round");
    for (const [dx, dy] of [[56, 4], [40, 16], [-18, 6]]) p.band([[fx, fy], [fx + dx, fy + dy]], col, 12, 3.5, "round");
  }
  g.save(); g.translate(0, bob);
  // head position: standing tall, running leaned forward, pecking down to the ground
  const H0: P2 = run ? [522, 262] : [452, 205], HP: P2 = [600, 885];
  const H = lerpP(H0, HP, pk), base: P2 = [406, 512], ctrl: P2 = run ? [500, 420] : lerpP([476, 380], [560, 560], pk);
  const lean = run ? -6 : pk * -8;
  // the tail fluff and the shaggy body
  fill(shag(292, 562, 182, 122, 6 + lean, 7), FE);
  for (let k = 0; k < 16; k++) { const x = 150 + hh(k, 4) * 290, y = 500 + hh(k, 5) * 130; p.arc(x, y, 18, 16, 20, 150, 5, FE_D); }
  // the neck: dark feathers, blue skin up toward the head, a few tufts
  fill(tube(base, ctrl, [H[0] - 6, H[1] + 18], 74, 34), NECK);
  const sk = tube(lerpP(base, ctrl, 0.55), lerpP(ctrl, H, 0.5), [H[0] + 4, H[1] + 20], 22, 16);
  p.poly(sk.map(([x, y]) => [x + 8, y] as P2), SKINB, 0);
  for (let k = 0; k < 5; k++) { const t = 0.15 + k * 0.13, q = lerpP(lerpP(base, ctrl, t), lerpP(ctrl, H, t), t); p.stroke([[q[0] - 22, q[1] + 4], [q[0] - 34, q[1] + 18]], 5, "#2e2622"); }
  // the tiny wing
  fill(rp(ep(352, 552, 36, 20, -10), -fl * 1.2, 330, 552), FE_D, 7);
  // the head
  const hx = H[0], hy = H[1], ang = pk * 1.15;
  p.rot = ang ? [ang, hx, hy] : null;
  fill(ep(hx, hy, 42, 34), HEADC, 9);
  p.ell(hx + 8, hy + 8, 26, 19, SKINB, 0);
  const ch = (o.chew ?? 0) * 0.32;
  p.poly([[hx + 26, hy - 6], [hx + 80, hy + 6], [hx + 80, hy + 12], [hx + 26, hy + 9]], BEAK, 6);
  p.poly(rp([[hx + 26, hy + 9], [hx + 74, hy + 12], [hx + 26, hy + 20]], ch, hx + 26, hy + 9), shade(BEAK, 1.15), 6);
  p.dot(hx + 54, hy + 2, 2.5, "#1a1414");
  eye(hx + 4, hy - 6, 1, 1);
  if (o.helmet) helmet(hx - 2, hy - 8);
  if (o.cap) cap(hx - 4, hy - 4, 1, 1);
  if (o.stalk) { const ex2 = hx + 60, ey2 = hy + 14; p.stroke([[ex2, ey2], [ex2 + 70, ey2 + 52]], 6, "#d8b048"); p.ell(ex2 + 80, ey2 + 62, 9, 24, "#e8c05a", 4, 0, 360, -40); }
  p.rot = null;
  if (o.band) { plaster(240, 560, 0.5); plaster(360, 610, -0.4); const q = lerpP(lerpP(base, ctrl, 0.5), lerpP(ctrl, H, 0.5), 0.5); plaster(q[0] - 4, q[1], 0.2); }
  g.restore();
};

// ---------------- 2D props ----------------
const whiteFlag = (wv: number) => (p: Pen) => { // 256 x 512, pole on the left
  p.band([[40, 500], [40, 20]], "#8a6a42", 12, 4, "round");
  const pts: P2[] = [];
  for (let i = 0; i <= 10; i++) pts.push([44 + i * 19, 40 + 14 * Math.sin(i * 0.7 + wv)]);
  for (let i = 10; i >= 0; i--) pts.push([44 + i * 19, 190 + 14 * Math.sin(i * 0.7 + wv + 0.4)]);
  p.poly(pts, "#fbf8f0", 7);
};
const stampDraw = (s: string, col = "#c8343a") => (p: Pen) => { // 1024 x 384
  const g = p.g; g.save(); g.translate(512, 192); g.rotate(-0.12);
  p.poly([[-470, -150], [470, -150], [470, 150], [-470, 150]], null, 0);
  g.lineWidth = 26; g.strokeStyle = col; g.strokeRect(-460, -150, 920, 300);
  text(p, s, 0, 75, 210, col, 0); g.restore();
};
const deedDraw = (p: Pen) => { // 512 x 640
  p.poly([[14, 16], [498, 10], [502, 626], [10, 630]], "#f4ead2", 9);
  text(p, "TÍTULO", 256, 92, 64, INK, 0, "Georgia, serif"); text(p, "DE TIERRA", 256, 150, 44, INK, 0, "Georgia, serif");
  p.poly([[90, 200], [420, 190], [430, 460], [80, 470]], "#e0c878", 7);
  for (let k = 1; k < 4; k++) p.stroke([[90 + k * 82, 196], [84 + k * 84, 466]], 4, "#b89a48");
  text(p, "LOTE 47", 256, 352, 60, "#2f7a3a", 0);
  p.ell(400, 560, 56, 56, "#c8343a", 6); text(p, "✓", 400, 584, 64, "#fff");
  for (let k = 0; k < 2; k++) p.stroke([[60, 520 + k * 34], [300, 520 + k * 34]], 5, "#8a8478");
};
const helpDraw = (p: Pen) => { // 512 x 256 painted board
  p.poly([[12, 18], [500, 8], [504, 236], [8, 246]], "#c89a62", 9);
  text(p, "¡AYUDA!", 256, 170, 140, "#c8343a", 12);
};
const lotSign = (p: Pen) => { // 384 x 192
  p.poly([[10, 14], [374, 10], [376, 180], [8, 184]], "#a8743e", 8);
  text(p, "LOTE 47", 192, 124, 86, "#fdf6e8", 10);
};
const ensign = (wv: number) => (p: Pen) => { // 768 x 384: a waving blue ensign (union canton, the big star and the cross of stars)
  const g = p.g, pts: P2[] = [];
  const Y = (x: number, y: number) => y + 18 * Math.sin(x / 120 + wv) * (x / 768);
  for (let i = 0; i <= 16; i++) pts.push([i * 48, Y(i * 48, 10)]);
  for (let i = 16; i >= 0; i--) pts.push([i * 48, Y(i * 48, 374)]);
  p.poly(pts, "#1f3f8f", 6);
  g.save(); p.g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); g.clip();
  g.fillStyle = "#ffffff"; g.save(); g.beginPath(); g.rect(0, 0, 384, 192); g.clip();
  g.lineWidth = 40; g.strokeStyle = "#fff"; g.beginPath(); g.moveTo(0, 0); g.lineTo(384, 192); g.moveTo(384, 0); g.lineTo(0, 192); g.stroke();
  g.lineWidth = 14; g.strokeStyle = "#c8343a"; g.beginPath(); g.moveTo(0, 0); g.lineTo(384, 192); g.moveTo(384, 0); g.lineTo(0, 192); g.stroke();
  g.fillRect(162, 0, 60, 192); g.fillRect(0, 66, 384, 60); g.fillStyle = "#c8343a"; g.fillRect(174, 0, 36, 192); g.fillRect(0, 78, 384, 36); g.restore();
  const star = (x: number, y: number, r: number) => { const s: P2[] = []; for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 7, rr = i % 2 ? r * 0.45 : r; s.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]); } p.poly(s, "#fff", 0); };
  star(192, 290, 52); for (const [x, y, r] of [[560, 300, 28], [480, 180, 26], [600, 90, 24], [680, 160, 26], [640, 220, 14]]) star(x, Y(x, y), r);
  g.restore();
};
const mapDraw = (n: number) => (p: Pen) => { // 1024 x 640: the world map, n emu stamps spread from Australia
  p.poly([[10, 12], [1014, 6], [1018, 632], [6, 636]], "#9cc8e0", 9);
  const land = "#e8d8a0";
  const C: P2[][] = [
    [[90, 120], [240, 90], [330, 140], [300, 220], [240, 260], [200, 320], [150, 260], [100, 200]],          // north america
    [[230, 340], [300, 330], [330, 400], [300, 500], [260, 580], [240, 470], [220, 400]],                    // south america
    [[450, 110], [560, 90], [570, 160], [520, 200], [460, 190]],                                              // europe
    [[460, 230], [560, 220], [600, 300], [570, 420], [520, 470], [480, 380], [450, 300]],                    // africa
    [[580, 90], [820, 80], [900, 150], [860, 250], [760, 280], [700, 330], [640, 260], [590, 200]],           // asia
    [[800, 400], [900, 390], [940, 450], [910, 520], [830, 520], [790, 460]],                                 // australia
  ];
  for (const c of C) p.poly(c, land, 6);
  text(p, "MUNDO", 512, 610, 40, "#2a4a6a");
  const tg: P2[] = [[860, 455], [570, 160], [200, 190], [270, 430], [520, 330], [760, 180]];
  for (let k = 0; k < Math.min(n, tg.length); k++) {
    const [x, y] = tg[k];
    if (k > 0) { p.g.setLineDash([16, 12]); p.stroke([[860, 455], [x, y]], 6, "#c8343a"); p.g.setLineDash([]); }
    p.ell(x, y, 34, 34, "#c8343a", 5);
    p.g.save(); p.g.translate(x - 26, y - 44); p.g.scale(0.085, 0.085); emuDraw({ pose: "stand", ph: 0, light: LIGHT, helmet: true, mood: "angry" })(p); p.g.restore();
  }
};
const casingsDraw = (n: number) => (p: Pen) => { // 512 x 256 pile of brass casings
  for (let k = 0; k < n; k++) {
    const r = Math.sqrt(k / Math.max(1, n)), a = hh(k, 3) * Math.PI * 2, x = 256 + Math.cos(a) * r * 200, y = 236 - (1 - r) * Math.min(150, 20 + n * 1.2) - hh(k, 4) * 8 + Math.sin(a) * 12;
    p.g.save(); p.g.translate(x, y); p.g.rotate(hh(k, 5) * 3);
    p.poly([[-12, -5], [12, -5], [14, 0], [12, 5], [-12, 5]], ["#d8a838", "#e8c058", "#c89428"][k % 3], 2.5); p.g.restore();
  }
};
const counterDraw = (p: Pen) => { // 1024 x 512: «10 balas = 1 emú»
  p.poly([[16, 20], [1008, 10], [1012, 492], [12, 500]], "#fdf6e8", 10);
  for (let k = 0; k < 10; k++) {
    const x = 70 + (k % 5) * 92, y = 110 + Math.floor(k / 5) * 150;
    p.poly([[x - 16, y + 40], [x - 16, y - 20], [x, y - 52], [x + 16, y - 20], [x + 16, y + 40]], "#d8a838", 5);
  }
  text(p, "=", 600, 250, 160, INK);
  p.g.save(); p.g.translate(660, 40); p.g.scale(0.4, 0.4); emuDraw({ pose: "stand", ph: 0, light: LIGHT, mood: "smug" })(p); p.g.restore();
  text(p, "10 BALAS", 256, 470, 64, "#c8343a"); text(p, "1 EMÚ", 800, 470, 64, "#2f7a3a");
};
const padDraw = (p: Pen) => { p.poly([[8, 8], [120, 6], [122, 150], [6, 152]], "#fdf8e8", 5); for (let k = 0; k < 6; k++) p.stroke([[18, 30 + k * 20], [110, 30 + k * 20]], 3, "#8ab0d0"); };
const tracerDraw = (p: Pen) => { const g = p.g, gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,220,120,0)"); gr.addColorStop(1, "rgba(255,250,210,1)"); g.fillStyle = gr; g.fillRect(0, 26, 256, 12); };
const seedDraw = (p: Pen) => { p.ell(16, 16, 7, 11, "#e0b850", 3); };
const qDraw = (p: Pen) => { text(p, "?", 64, 108, 120, "#fdf6e8", 12); };
const exclDraw = (p: Pen) => { text(p, "!", 64, 108, 120, "#ffd23f", 12); };
const tumbleDraw = (p: Pen) => { for (let k = 0; k < 9; k++) p.arc(128, 128, 60 + k * 6, 50 + k * 7, k * 40, k * 40 + 250, 5, k % 2 ? "#a8844a" : "#8a6a3a"); };
const featherDraw = (p: Pen) => { // 128 x 256
  p.poly([[64, 12], [92, 60], [96, 140], [78, 220], [64, 240], [48, 210], [34, 140], [38, 60]], "#7c5c3e", 5);
  p.stroke([[64, 20], [64, 250]], 4, "#4a3424");
};
const sparkDraw = (p: Pen) => { p.g.scale(128 / 500, 128 / 500); fxBurst(p, 0.4, "#fff3b0", 8, 30, 220); };
const confDraw = (col: string) => (p: Pen) => { p.poly([[4, 6], [28, 2], [30, 26], [2, 28]], col, 0); };

// atlas tiles for the instanced herd
const T_RUN = 0, T_STAND = 8, T_PECK = 9, T_FRONT = 11, T_FRUN = 12, T_HELM = 14;
const HERD_TILES = [
  ...Array.from({ length: 8 }, (_, k) => emuDraw({ pose: "run", ph: k / 8, light: LIGHT })),
  emuDraw({ pose: "stand", ph: 0, light: LIGHT }), emuDraw({ pose: "peck", ph: 0, peck: 0.55, light: LIGHT }), emuDraw({ pose: "peck", ph: 0, peck: 1, light: LIGHT }),
  emuDraw({ pose: "stand", ph: 0, light: LIGHT, front: true }), emuDraw({ pose: "run", ph: 0, light: LIGHT, front: true }), emuDraw({ pose: "run", ph: 0.5, light: LIGHT, front: true }),
  emuDraw({ pose: "stand", ph: 0, light: LIGHT, helmet: true, mood: "angry" }),
];

/** merge plain BufferGeometries (same attributes, indexed) */
const merge = (gs: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  let o = 0;
  for (const g of gs) {
    const P = g.getAttribute("position"), N = g.getAttribute("normal"), U = g.getAttribute("uv"), I = g.getIndex()!;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(U.getX(i), U.getY(i)); }
    for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + o);
    o += P.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(idx);
  return m;
};

type Gun = { g: THREE.Group; legs: THREE.Group; muzzle: THREE.Vector3 };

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
  private wheat: THREE.InstancedMesh; private wheatAt: { x: number; z: number; r: number; s: number }[] = []; private wheatKey = "";
  private herd: Herd; private truck: THREE.Group; private wheels: THREE.Mesh[] = []; private guns: Gun[] = []; private mill: THREE.Group;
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
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + hh(i, 20), d = 700 + hh(i, 21) * 600, w = 170 + hh(i, 23) * 150;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: cm[i % 4], transparent: true, depthWrite: false, fog: false }));
      m.position.set(500 + Math.cos(a) * d, 120 + hh(i, 22) * 260, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    const land = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400).rotateX(-Math.PI / 2), lam({ map: rep(ctex("dry", 512, 512, (g, r) => { g.fillStyle = "#d8bc84"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 1400; i++) { g.fillStyle = ["#cdb078", "#e2c894", "#c4a46c", "#b8a070", "#d4b884"][i % 5]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 1 + r() * 7, 1 + r() * 3, r() * 3, 0, 6.3); g.fill(); } }), 900, 900), color: "#ffffff" }));
    land.position.x = 500; land.receiveShadow = true; R.add(land);
    const dirtT = ctex("dirt", 512, 512, (g, r) => {
      g.fillStyle = "#b89a72"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) { g.fillStyle = ["#a88a62", "#c8aa82", "#9a7c58", "#d2b890"][i % 4]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 8, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
    });
    const redT = ctex("reddirt", 512, 512, (g, r) => {
      g.fillStyle = "#c27a4c"; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1100; i++) { g.fillStyle = ["#b46a40", "#d08a58", "#a85e38", "#d89a68", "#9a8a5a"][i % 5]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 10, 1 + r() * 4, r() * 3, 0, 6.3); g.fill(); }
    });
    const wood = lam({ color: "#8a5a34" }), dark = lam({ color: "#4a3a2a" }), white = lam({ color: "#f4f0e6" });
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, shadow = true) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; parent.add(b); return b;
    };
    const cyl = (r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = R, seg = 12) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, y, z); c.castShadow = true; c.receiveShadow = true; parent.add(c); return c;
    };
    const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); p.position.set(x, y, z); p.receiveShadow = true; R.add(p); return p;
    };
    const gable = (cx: number, cz: number, w: number, d: number, y0: number, rise: number, m: THREE.Material) => {
      const half = d / 2, L = Math.hypot(half, rise), a = Math.atan2(rise, half);
      for (const s of [-1, 1]) { const b = box(w + 0.4, 0.1, L + 0.3, m, cx, y0 + rise / 2, cz + (s * half) / 2); b.rotation.x = s * a; }
      const sh = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]);
      for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); t.position.set(cx + (s * w) / 2, y0, cz); t.rotation.y = Math.PI / 2; R.add(t); }
    };
    // eucalyptus: pale trunk, a few leaning limbs, flat olive crowns
    const bark = lam({ color: "#d8d0c2" }), gum = [lam({ color: "#7a9a56" }), lam({ color: "#6a8a4c" }), lam({ color: "#8aa862" })];
    const euc = (x: number, z: number, s: number, i: number) => {
      const t = cyl(0.12 * s, 0.24 * s, 5 * s, bark, x, 2.5 * s, z); t.rotation.z = (hh(i, 1) - 0.5) * 0.2;
      for (let k = 0; k < 6; k++) {
        const a = hh(i, k + 2) * Math.PI * 2, r = (0.6 + hh(i, k + 9) * 1.2) * s;
        const b = new THREE.Mesh(new THREE.SphereGeometry((1.3 + hh(i, k + 14) * 0.6) * s, 12, 8), gum[(i + k) % 3]);
        b.position.set(x + Math.cos(a) * r, (4.4 + hh(i, k + 5) * 1.8) * s, z + Math.sin(a) * r); b.scale.y = 0.72; b.castShadow = true; R.add(b);
      }
    };
    const scrubM = [lam({ color: "#9aa266" }), lam({ color: "#b8a868" }), lam({ color: "#8a9458" })];
    const scrub = (cx: number, cz: number, n: number, rx: number, rz: number, seed: number, avoid?: (x: number, z: number) => boolean) => {
      for (let m = 0; m < 3; m++) {
        const pts: THREE.Matrix4[] = [];
        for (let k = 0; k < n; k++) {
          const x = cx + (hh(k, seed + m) - 0.5) * 2 * rx, z = cz + (hh(k, seed + m + 40) - 0.5) * 2 * rz;
          if (avoid && avoid(x, z)) continue;
          const s = 0.25 + hh(k, seed + m + 80) * 0.45;
          pts.push(new THREE.Matrix4().compose(V(x, s * 0.25, z), new THREE.Quaternion(), V(s * 1.3, s * 0.7, s * 1.3)));
        }
        const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), scrubM[m], pts.length);
        pts.forEach((M, i) => im.setMatrixAt(i, M)); im.receiveShadow = true; R.add(im);
      }
    };

    // ---- the wheat farm (x 0) ----
    const inField = (x: number, z: number, pad = 0) => x > FIELD.x0 - pad && x < FIELD.x1 + pad && z > FIELD.z0 - pad && z < FIELD.z1 + pad;
    const soil = flat(FIELD.x1 - FIELD.x0, FIELD.z1 - FIELD.z0, lam({ map: rep(dirtT, 8, 8), color: "#a87a52" }), (FIELD.x0 + FIELD.x1) / 2, 0.012, (FIELD.z0 + FIELD.z1) / 2); void soil;
    flat(130, 4.2, lam({ map: rep(dirtT, 40, 2), color: "#d8a878" }), 0, 0.014, ROADZ);
    flat(3.2, ROADZ - GATE[2] + 1, lam({ map: rep(dirtT, 2, 3), color: "#d8a878" }), GATE[0], 0.013, (ROADZ + GATE[2]) / 2 - 0.5);
    flat(12, 10, lam({ map: rep(dirtT, 4, 4), color: "#d8b888" }), -10, 0.011, -2);
    // the shack: weatherboard walls, a rusty corrugated roof, the veranda, the tank on its stand, the windmill
    const wall = lam({ color: "#d8c8a8" }), rust = lam({ color: "#a8603e" }), iron = lam({ color: "#b8bcc0" });
    box(6, 2.8, 4.2, wall, -11, 1.4, -5); gable(-11, -5, 6, 4.2, 2.8, 1.1, rust);
    box(0.9, 1.9, 0.06, lam({ color: "#5a4a3a" }), -10, 0.95, -2.88);
    for (const x of [-12.6, -8.6]) { box(0.9, 0.8, 0.06, lam({ color: "#8ab0c8" }), x, 1.6, -2.88); box(1.0, 0.07, 0.1, white, x, 1.18, -2.85); }
    box(6.4, 0.08, 1.8, rust, -11, 2.5, -2.1).rotation.x = 0.18; for (const x of [-13.9, -8.1]) cyl(0.05, 0.05, 2.4, white, x, 1.2, -1.3);
    cyl(1.0, 1.0, 1.8, iron, -6.8, 2.9, -6.2, R, 20); cyl(1.05, 1.05, 0.08, iron, -6.8, 3.84, -6.2, R, 20);
    for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) cyl(0.05, 0.05, 2.0, dark, -6.8 + dx, 1.0, -6.2 + dz);
    this.mill = new THREE.Group(); this.mill.position.set(-16, 8.0, -9); R.add(this.mill);
    for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const l = cyl(0.05, 0.05, 8.2, dark, -16 + dx * 0.6, 4.0, -9 + dz * 0.6); l.rotation.z = -dx * 0.12; l.rotation.x = dz * 0.12; }
    for (let k = 0; k < 12; k++) { const b = box(0.2, 1.4, 0.04, iron, 0, 0.8, 0.3, this.mill); b.position.set(Math.sin((k / 12) * Math.PI * 2) * 0.75, Math.cos((k / 12) * Math.PI * 2) * 0.75, 0.3); b.rotation.z = -(k / 12) * Math.PI * 2; }
    box(0.3, 0.3, 0.8, dark, 0, 0, -0.1, this.mill);
    // wire fence round the field, the gate with its posts
    const fpts: [number, number][] = [];
    for (let x = FIELD.x0 - 0.6; x <= FIELD.x1 + 0.6; x += 3) fpts.push([x, FIELD.z1 + 0.8]);
    for (let z = FIELD.z0 - 0.6; z <= FIELD.z1 + 0.8; z += 3) { fpts.push([FIELD.x0 - 0.6, z]); fpts.push([FIELD.x1 + 0.6, z]); }
    for (let x = -30; x <= 30; x += 3) if (Math.abs(x - GATE[0]) > 2) fpts.push([x, GATE[2]]);
    for (const [x, z] of fpts) cyl(0.05, 0.06, 1.15, wood, x, 0.57, z, R, 6);
    const wire = lam({ color: "#6a6a66" });
    for (const y of [0.55, 0.95]) {
      box(FIELD.x1 - FIELD.x0 + 1.2, 0.015, 0.015, wire, (FIELD.x0 + FIELD.x1) / 2, y, FIELD.z1 + 0.8, R, false);
      box(26, 0.015, 0.015, wire, GATE[0] - 15, y, GATE[2], R, false); box(34, 0.015, 0.015, wire, GATE[0] + 19, y, GATE[2], R, false);
    }
    for (const s of [-1, 1]) cyl(0.09, 0.1, 1.6, wood, GATE[0] + s * 1.7, 0.8, GATE[2], R, 8);
    for (const y of [0.4, 0.75, 1.1]) box(1.6, 0.07, 0.05, lam({ color: "#9a7448" }), GATE[0] + 0.85, y, GATE[2] + 0.05).rotation.y = -0.9;
    for (let k = 0; k < 14; k++) { const x = -40 + k * 6 + hh(k, 1) * 3, z = -30 - hh(k, 2) * 14; euc(x, z, 1 + hh(k, 3) * 0.4, k); }
    for (let k = 0; k < 8; k++) euc(-22 - hh(k, 31) * 12, -10 + k * 5, 0.9 + hh(k, 32) * 0.5, k + 20);
    for (let k = 0; k < 6; k++) euc(28 + hh(k, 41) * 14, -12 + k * 5 + hh(k, 42) * 3, 0.9 + hh(k, 43) * 0.4, k + 40);
    scrub(0, -10, 260, 45, 30, 3, (x, z) => inField(x, z, 1.5) || Math.abs(z - ROADZ) < 2.6 || (z > 3 && x > -16 && x < 8) || (x < -5 && x > -17 && z > -10 && z < 3));
    // the wheat: crossed alpha cards, instanced; each shot sets how tall each tuft stands (grown / eaten)
    const wheatT = ctex("wheat", 128, 256, (g, r) => {
      for (let k = 0; k < 16; k++) {
        const x0 = 10 + r() * 108, x1 = x0 + (r() - 0.5) * 26, y1 = 30 + r() * 60;
        g.strokeStyle = ["#e0b450", "#d8a844", "#ecc460"][k % 3]; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, 256); g.quadraticCurveTo(x0, (256 + y1) / 2, x1, y1); g.stroke();
        g.fillStyle = ["#f4cc5c", "#fadc78", "#ecc050"][k % 3]; g.beginPath(); g.ellipse(x1, y1 - 14, 8, 22, (x1 - x0) / 200, 0, 6.3); g.fill();
        g.strokeStyle = "#c8962e"; g.lineWidth = 1.5; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(x1 - 5, y1 - 26 + j * 8); g.lineTo(x1 + 5, y1 - 22 + j * 8); g.stroke(); }
      }
    });
    const tuft = merge([0, 1, 2].map((k) => new THREE.PlaneGeometry(0.55, 0.78).translate(0, 0.39, 0).rotateY((k * Math.PI) / 3)));
    for (let x = FIELD.x0 + 0.2; x < FIELD.x1; x += 0.36) for (let z = FIELD.z0 + 0.2; z < FIELD.z1; z += 0.36) {
      const i = this.wheatAt.length;
      this.wheatAt.push({ x: x + (hh(i, 1) - 0.5) * 0.25, z: z + (hh(i, 2) - 0.5) * 0.25, r: hh(i, 3) * 3, s: 0.85 + hh(i, 4) * 0.3 });
    }
    this.wheat = new THREE.InstancedMesh(tuft, lam({ map: wheatT, alphaTest: 0.5, side: THREE.DoubleSide, color: "#ffffff" }), this.wheatAt.length);
    this.wheat.layers.set(NOINK); this.wheat.receiveShadow = true; this.wheat.frustumCulled = false; R.add(this.wheat);
    this.setWheat("full", () => 1);

    // ---- the red plain (x 1000+): the birds run toward +x ----
    flat(900, 260, lam({ map: rep(redT, 220, 64), color: "#f0d0b8" }), PX + 400, 0.012, -30);
    scrub(PX + 200, -10, 900, 230, 70, 7, (x, z) => (z > TZ - 2.2 && z < TZ + 13 && x > PX + 40) || (Math.abs(z) < 1.4 && x < PX + 60));
    for (let k = 0; k < 46; k++) euc(PX - 30 + k * 11 + hh(k, 51) * 6, (hh(k, 52) > 0.5 ? -1 : 1) * (26 + hh(k, 53) * 30), 0.9 + hh(k, 54) * 0.5, k + 60);
    const mound = lam({ color: "#b8643a" });
    for (let k = 0; k < 30; k++) { const c = cyl(0.05, 0.45 + hh(k, 61) * 0.3, 0.9 + hh(k, 62) * 1.3, mound, PX - 20 + hh(k, 63) * 460, 0.6, (hh(k, 64) > 0.5 ? -1 : 1) * (8 + hh(k, 65) * 30), R, 7); c.position.y = (c.geometry as THREE.CylinderGeometry).parameters.height / 2; }

    // ---- the army camp (x 200) ----
    flat(44, 40, lam({ map: rep(dirtT, 10, 10), color: "#e0c49a" }), 200, 0.013, 2);
    const canvas = lam({ color: "#b0a274" });
    for (let k = 0; k < 5; k++) { const x = 190 + k * 4.6, z = -8.5 - (k % 2) * 1.2; box(3.2, 1.0, 3.6, canvas, x, 0.5, z); gable(x, z, 3.2, 3.6, 1.0, 1.4, canvas); }
    box(0.9, CRATE_H, 0.7, lam({ color: "#9a7448" }), CRATE[0], CRATE_H / 2, CRATE[2]);
    for (const [x, z, r] of [[196.2, -3.2, 0.3], [196.9, -2.6, 0.1], [204.5, 1.8, -0.2]]) box(0.8, 0.5, 0.6, lam({ color: "#8a6a40" }), x, 0.25, z).rotation.y = r;
    cyl(0.06, 0.08, 7, lam({ color: "#e8e4dc" }), 203.6, 3.5, -3.4, R, 8);
    for (const s of [-1, 1]) cyl(0.04, 0.05, 1.8, dark, MAP[0] + s * 0.95, 0.9, MAP[2] - 0.05, R, 6);
    box(2.2, 1.45, 0.08, lam({ color: "#7a5a38" }), MAP[0], MAP[1], MAP[2] - 0.08);
    flat(16, 12, lam({ map: rep(dirtT, 4, 4), color: "#e8d4b0" }), PARADE[0], 0.014, PARADE[2]);
    for (let k = 0; k < 6; k++) euc(186 + k * 6 + hh(k, 71) * 2, -20 - hh(k, 72) * 6, 1 + hh(k, 73) * 0.4, k + 120);

    // ---- the dock (x 600): the quay, the sea, the troopship ----
    flat(40, 30, lam({ map: rep(dirtT, 8, 6), color: "#c8c0b4" }), 600, 0.013, 4);
    const sea = flat(300, 200, lam({ color: "#3f7fb0" }), 600, 0.02, -110); void sea;
    box(40, 0.4, 0.3, lam({ color: "#9a948a" }), 600, 0.2, -10.85);
    const hull = lam({ color: "#4a5058" }), sup = lam({ color: "#f0ece4" }), fun = lam({ color: "#c8a040" });
    const SZ = -34;
    box(52, 6, 8, hull, 606, 2.0, SZ); box(52.2, 1.2, 8.1, lam({ color: "#a83a32" }), 606, -0.6, SZ);
    box(20, 3, 6, sup, 604, 6.5, SZ); box(11, 2.2, 5, sup, 603, 9.1, SZ);
    for (const x of [599, 607]) { cyl(1.0, 1.1, 5, fun, x, 11.5, SZ, R, 16); cyl(1.02, 1.02, 1.0, lam({ color: "#1e1e22" }), x, 14.1, SZ, R, 16); }
    for (let k = 0; k < 16; k++) cyl(0.25, 0.25, 0.08, lam({ color: "#2a2e36" }), 584 + k * 3, 3.2, SZ + 4.04, R, 10).rotation.x = Math.PI / 2;
    const datl = atlas(CROWD_O, LIGHT, (i) => ({ wave: i % 2 ? 1 : undefined, expr: i % 3 ? "laugh" : "shout" }));
    const dp: { x: number; z: number }[] = [];
    for (const s of [-1, 1]) for (let z = -8.5; z < 14; z += 0.62) for (let r = 0; r < 3; r++) if (hh(Math.round(z * 10), s + r * 3) > 0.2) dp.push({ x: 600 + s * (2.4 + r * 0.6) + (hh(Math.round(z * 7), r) - 0.5) * 0.25, z: z + r * 0.3 });
    new Crowd(R, datl, dp, 3);

    // ---- the army truck (3D, faces +x) and the Lewis guns ----
    this.truck = new THREE.Group(); R.add(this.truck);
    const T = this.truck, olive = lam({ color: "#8a9456" }), oliveD = lam({ color: "#727a46" }), blk = lam({ color: "#232220" }), bedW = lam({ map: rep(planks(), 2, 1), color: "#9a7a50" });
    box(4.8, 0.22, 1.6, blk, 0, 0.78, 0, T);
    box(0.08, 1.15, 1.75, olive, 0.33, 1.5, 0, T); box(1.45, 0.08, 1.85, olive, 0.98, 2.15, 0, T);
    for (const [x, z] of [[0.36, 0.86], [0.36, -0.86], [1.62, 0.86], [1.62, -0.86]]) cyl(0.035, 0.035, 1.1, olive, x, 1.6, z, T, 6);
    for (const s of [-1, 1]) box(1.25, 0.55, 0.06, olive, 0.98, 1.2, s * 0.88, T);
    box(0.06, 0.12, 1.7, olive, 1.62, 1.5, 0, T); box(1.3, 0.1, 1.7, blk, 0.98, 0.95, 0, T);
    box(1.25, 0.82, 1.3, olive, 2.25, 1.25, 0, T); box(0.08, 0.8, 1.2, blk, 2.9, 1.22, 0, T);
    for (const s of [-1, 1]) { cyl(0.11, 0.11, 0.1, lam({ color: "#f4e8b0" }), 2.95, 1.62, s * 0.5, T, 12).rotation.z = Math.PI / 2; }
    for (const [x, s] of [[1.9, 1], [1.9, -1], [-1.5, 1], [-1.5, -1]]) { const f2 = box(1.1, 0.08, 0.36, oliveD, x, 1.0, s * 0.85, T); f2.rotation.x = 0; }
    box(2.75, 0.12, 1.85, bedW, -1.05, 1.0, 0, T);
    for (const s of [-1, 1]) box(2.75, 0.45, 0.07, olive, -1.05, 1.28, s * 0.9, T);
    box(0.07, 0.45, 1.85, olive, -2.4, 1.28, 0, T);
    for (const [x, s] of [[1.9, 1], [1.9, -1], [-1.5, 1], [-1.5, -1]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 18), blk); w.rotation.x = Math.PI / 2; w.position.set(x, 0.45, s * 0.82); w.castShadow = true; T.add(w); this.wheels.push(w);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.3), lam({ color: "#8a8a80" })); w.add(hub);
    }
    cyl(0.05, 0.06, 0.7, blk, -1.2, 1.4, 0, T, 8);
    const mkGun = () => {
      const g = new THREE.Group(), legs = new THREE.Group(), gunM = lam({ color: "#3e3e36" }), stockM = lam({ color: "#7a5030" });
      const sh = cyl(0.065, 0.065, 0.78, gunM, 0.32, 0, 0, g, 12); sh.rotation.z = Math.PI / 2;
      const mz = cyl(0.025, 0.025, 0.2, gunM, 0.8, 0, 0, g, 8); mz.rotation.z = Math.PI / 2;
      box(0.36, 0.11, 0.08, gunM, -0.18, 0, 0, g);
      cyl(0.14, 0.14, 0.05, gunM, -0.08, 0.09, 0, g, 18);
      box(0.4, 0.09, 0.06, stockM, -0.52, -0.05, 0, g).rotation.z = 0.1;
      box(0.05, 0.14, 0.05, stockM, -0.25, -0.1, 0, g);
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5, l = cyl(0.02, 0.025, 1.15, dark, Math.cos(a) * 0.22, -0.55, Math.sin(a) * 0.22, legs, 6); l.rotation.set(Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38); }
      g.add(legs); R.add(g);
      return { g, legs, muzzle: V(0.92, 0, 0) };
    };
    for (let k = 0; k < 3; k++) this.guns.push(mkGun());

    // ---- the instanced herd ----
    this.herd = new Herd(R, herdAtlas(HERD_TILES), 3600, 0.92);
  }

  /** stand the wheat: h(i, x, z) = 0..1 height of each tuft (0.12 = stubble) */
  private setWheat(key: string, h: (i: number, x: number, z: number) => number) {
    if (key === this.wheatKey) return;
    this.wheatKey = key;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
    this.wheatAt.forEach((w, i) => {
      const k = Math.max(0.001, h(i, w.x, w.z));
      M.compose(V(w.x, 0, w.z), q.setFromAxisAngle(up, w.r), V(w.s * (0.6 + 0.4 * Math.min(1, k * 1.4)), w.s * k, w.s * (0.6 + 0.4 * Math.min(1, k * 1.4))));
      this.wheat.setMatrixAt(i, M);
    });
    this.wheat.instanceMatrix.needsUpdate = true;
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
    const t = f / FPS, T = timeOf(id), S = SHOTS[id - 1], u = clamp01((f - S.a) / (S.b - S.a));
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
    for (const m of this.clouds) m.quaternion.copy(cam.quaternion);
    this.mill.rotation.z = -t * 1.8;
    this.truck.visible = false; for (const g of this.guns) g.g.visible = false;
    this.herd.hide();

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
      st.places.push({ key: `${who}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, draw: (p: Pen) => bodyFront(p, o, o2), lean: leanOf(x, y + scale, z), sx } as never);
      if (d * scale < 60) blob(st, sunDir, x, y > 0.1 ? y : 0, z, scale);
    };
    /** an emu card heading along (hx, hz): the profile mirrored by its heading on screen, or the front drawing */
    const emu = (key: string, x: number, y: number, z: number, hx: number, hz: number, o: Omit<Emu, "light" | "front">, i: number, scale = 1) => {
      if (!visible(x, y + 0.9 * scale, z, 1.6 * scale)) return;
      const d = cam.position.distanceTo(this.v.set(x, y + 1.1 * scale, z)) / scale, [w, h, k] = tier(d);
      const rel = relOf(x, z, Math.atan2(hx, hz)), frontal = Math.abs(rel) < 0.5 || Math.abs(rel) > Math.PI - 0.45;
      const o2: Emu = { ...o, light, front: frontal, blink: d * scale < 7 && o.mood !== "scared" ? lidAt(i) : 0 };
      o2.ph = Math.round(o2.ph * 8) / 8 % 1;
      if (o2.peck !== undefined) o2.peck = Math.round(o2.peck * 8) / 8;
      if (o2.flap !== undefined) o2.flap = Math.round(o2.flap * 10) / 10;
      if (o2.chew !== undefined) o2.chew = Math.round(o2.chew * 4) / 4;
      const mirror = !frontal && hx * right.x + hz * right.z < 0;
      const sx = frontal ? 1 : 1 - 0.16 * smooth((Math.abs(Math.cos(rel)) - 0.45) / 0.4);
      st.places.push({ key: `emu|${key}|${JSON.stringify(o2)}`, x, y, z, size: [w, h, k], scale, mirror, sx, lean: leanOf(x, y + 1, z) * 0.6, draw: emuDraw(o2) } as never);
      if (d * scale < 40) blob(st, sunDir, x, y, z, 0.6 * scale);
    };
    const birds: Bird[] = [];
    /** one bird of the instanced herd */
    const bird = (x: number, z: number, hx: number, hz: number, kind: "run" | "stand" | "peck" | "helm", ph: number, s = 1, y = 0) => {
      const rel = relOf(x, z, Math.atan2(hx, hz)), frontal = Math.abs(rel) < 0.5;
      let tile: number;
      if (kind === "run") tile = frontal ? T_FRUN + (ph % 1 < 0.5 ? 0 : 1) : T_RUN + Math.floor((ph % 1) * 8) % 8;
      else if (kind === "stand") tile = frontal ? T_FRONT : T_STAND;
      else if (kind === "helm") tile = T_HELM;
      else tile = frontal ? T_FRONT : T_PECK + (ph % 1 < 0.35 ? 1 : 0);
      birds.push({ x, y, z, tile, s, mirror: !frontal && hx * right.x + hz * right.z < 0 });
    };
    const A = (who: string, ph = 0, df = 0) => act(who, f - df, ph);
    const fxCard = (key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, extra: Record<string, unknown> = {}) =>
      st.fx.push({ key, cw, ch, draw, x, y, z, w, h, ...extra } as never);
    const burst = (key: string, k: number, x: number, y: number, z: number, s: number, col = "#fff3b0") =>
      fxCard(`${key}|${k}`, 256, 256, (p) => { p.g.scale(256 / 500, 256 / 500); fxBurst(p, k / 8, col, 12, 30, 230); }, x, y, z, s, s, { soft: true });
    const dust = (x: number, y: number, z: number, age: number, s = 1) => {
      if (age < 0 || age > 1) return;
      const q = Math.round(age * 6) / 6;
      fxCard(`dust|${q}`, 256, 256, (p) => { p.g.scale(256 / 320, 256 / 320); fxPuff(p, q); }, x, y + 0.2 * s + age * 0.4 * s, z, (0.7 + age * 1.2) * s, (0.7 + age * 1.2) * s, { soft: true });
    };
    /** a camera-locked card (the stamp, the counter): dist ahead, offset in screen units */
    const hud = (key: string, cw: number, ch: number, draw: (p: Pen) => void, d: number, ox: number, oy: number, w: number, h: number, spin = 0) => {
      const fw = V(0, 0, 0); cam.getWorldDirection(fw);
      const up = V(0, 1, 0).applyQuaternion(cam.quaternion);
      const P = cam.position.clone().addScaledVector(fw, d).addScaledVector(right, ox).addScaledVector(up, oy);
      fxCard(key, cw, ch, draw, P.x, P.y, P.z, w, h, { spin });
    };
    const runPh = (seed: number, hz = 2.1) => ((t * hz + hh(seed, 17)) % 1 + 1) % 1;
    const peckOf = (seed: number) => { const q = (((f + seed * 7) % 26) + 26) % 26 / 26; return q < 0.32 ? Math.sin((Math.PI * q) / 0.32) : 0; };
    const truckAt = (x: number, z: number, yaw: number, bounce = 0, pitch = 0) => {
      const Tg = this.truck; Tg.visible = true; Tg.position.set(x, bounce, z); Tg.rotation.set(0, yaw, pitch);
      for (const w of this.wheels) w.rotation.y = -x / 0.45;
      Tg.updateMatrixWorld();
    };
    const gunAt = (k: number, x: number, y: number, z: number, yaw: number, pitch: number, legs = true, scale = 1) => {
      const G = this.guns[k]; G.g.visible = scale > 0.01; G.g.position.set(x, y, z); G.g.rotation.set(0, yaw, pitch); G.g.scale.setScalar(Math.max(0.001, scale)); G.legs.visible = legs;
      G.g.updateMatrixWorld();
      return G.g.localToWorld(G.muzzle.clone());
    };
    const fire = (k: number, mz: THREE.Vector3, yaw: number, pitch: number, period = 3, tr = true) => {
      const ph2 = (f + k) % period;
      if (ph2 < 2) burst(`mf${k}`, ph2 ? 3 : 1, mz.x, mz.y, mz.z, 0.55, "#ffe8a0");
      if (!tr) return;
      const dir = V(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.sin(yaw));
      for (let j = 0; j < 3; j++) {
        const age = ((f + j * 4 + k) % 12) / 12, P = mz.clone().addScaledVector(dir, 2 + age * 26);
        fxCard("tracer", 256, 64, tracerDraw, P.x, P.y, P.z, 1.4, 0.07, { spin: Math.atan2(dir.y, Math.hypot(dir.x, dir.z) * Math.sign(dir.x * right.x + dir.z * right.z || 1)) });
      }
    };
    const place = S.place;
    const Ma = A("major"), Tr = A("troops");

    // ---------------- the wheat farm ----------------
    if (place === "granja") {
      fxCard("lot", 384, 192, lotSign, GATE[0] - 1.7, 1.42, GATE[2] + 0.12, 0.62, 0.31);
      // the wheat: grows (6), is eaten (9), half gone at the end
      if (id === 6) { const g = Math.round((f - S.a) / 2); this.setWheat(`grow|${g}`, (i, x, z) => smooth((g * 2 - Math.hypot(x - SOW[0], z - SOW[2]) * 1.6 + 2) / 12) * (0.9 + 0.1 * hh(i, 9)) + 0.001); }
      else if (id === 9) { const q = Math.round(u * 24) / 24; this.setWheat(`eat|${q}`, (i, x, z) => (hh(i, 7) * 0.55 + Math.hypot(x - PECKC[0], z - PECKC[2]) / 26 < q * 1.15 ? 0.12 : 1)); }
      else if (id >= 25) this.setWheat("half", (i, x, z) => (hh(i, 7) < 0.55 || z < -8 ? 0.12 : 1));
      else this.setWheat("full", () => 1);
      const Fa = A("farmer"), Fo = A("folk");
      if (id === 3) {
        const pf = W("perdio");
        emu("e3", E3[0], 0, E3[2], -1, 0.25, { pose: "stand", ph: 0, chew: f < pf ? Math.abs(Math.sin(f * 0.45)) : 0, stalk: true, mood: f < pf ? "smug" : "calm" }, 1, 1.02);
        for (let k = 0; k < 40; k++) bird(E3[0] - 6 + hh(k, 1) * 14, E3[2] - 3 - hh(k, 2) * 16, hh(k, 3) - 0.5, 0.5, "peck", (f / 26 + hh(k, 4)) % 1);
        if (f >= pf - 4) {
          const Tk = A("troops", 1);
          person("flag3", soldier(1, false), FLAG3[0], FLAG3[2], { mode: "stand", expr: "pained", headTilt: Tk.headTilt, wave: 1, look: 0.4 }, 5, 0.5, 1, { dy: Tk.dy });
          fxCard(`wf|${Math.round(f / 2) % 6}`, 256, 512, whiteFlag((Math.round(f / 2) % 6) * 1.05), FLAG3[0] + 0.42, 2.15, FLAG3[2] + 0.1, 0.55, 1.1);
        }
      }
      if (id === 5) {
        const ti = W("tierras");
        person("official", OFFICIAL, GATE[0] + 1.15, GATE[2] + 0.9, { mode: "stand", expr: Fo.expr === "pained" ? "smile" : "smile_closed", headTilt: Fo.headTilt, look: -0.6, prop: f < ti - 2 ? "paper" : "point" }, 6, 0.4, 1);
        person("vet", soldier(0, false), GATE[0] - 0.15, GATE[2] + 1.1, { mode: "stand", expr: Fa.expr, headTilt: Fa.headTilt, look: 0.6, wave: f >= ti ? 1 : undefined }, 7, -0.3, 1, { dy: Fa.dy });
        if (f >= ti - 3) {
          const q = smooth((f - ti + 3) / 6);
          fxCard("deed", 512, 640, deedDraw, GATE[0] + 0.5, 1.45 + 0.1 * q, GATE[2] + 1.0 + 0.6 * q, 0.3 + 0.32 * q, 0.375 + 0.4 * q, { spin: (1 - q) * 0.8 });
          if (f < ti + 8) burst("db", f - ti + 3, GATE[0] + 0.5, 1.45, GATE[2] + 1.2, 1.2);
        }
      }
      if (id === 6) {
        const th = Math.floor((f - S.a) / 9), tp = ((f - S.a) % 9) / 9;
        person("farmer6", FARMER, SOW[0], SOW[2], { mode: "stand", expr: Fa.expr, headTilt: Fa.headTilt, look: 0.4, wave: tp < 0.5 ? 1 : 0.25 }, 8, 0.2, 1, { dy: Fa.dy });
        for (let j = 0; j <= th; j++) for (let k = 0; k < 6; k++) {
          const age = (f - S.a - j * 9) / 14; if (age < 0 || age > 1) continue;
          const a = -0.9 + k * 0.36 + j * 0.2;
          fxCard("seed", 32, 32, seedDraw, SOW[0] + 0.35 + Math.cos(a) * age * 2.2, 1.7 + age * 0.6 - age * age * 2.2, SOW[2] + Math.sin(a) * age * 1.6 + 0.2, 0.035, 0.035, { spin: age * 6 });
        }
      }
      if (id === 7) {
        person("farmer7", FARMER, 4.1, 2.4, { mode: "stand", expr: Fa.expr, headTilt: Fa.headTilt, look: 0.2 }, 8, 0.3, 1, { dy: Fa.dy });
        const s0 = W("llegaron") - 6;
        for (let k = 0; k < 2600; k++) {
          const z = -40 - hh(k, 1) * 34 + 8 * Math.max(0, f - s0) / FPS * (0.85 + 0.3 * hh(k, 2)), x = -50 + hh(k, 3) * 110;
          if (z > -22) continue;
          bird(x, z, 0, 1, "run", runPh(k), 1);
        }
        if (f > W("emus") - 2 && f < W("emus") + 12) fxCard("excl", 128, 128, exclDraw, 4.45, 2.35, 2.4, 0.4, 0.4);
      }
      if (id === 8) {
        const nv = W("no"), hop = f > nv ? Math.max(0, Math.sin(Math.PI * clamp01((f - nv - 2) / 10))) * 0.16 : 0, flap = f > nv && f < nv + 16 ? Math.abs(Math.sin((f - nv) * 0.9)) : 0;
        person("farmer8", FARMER, FT[0], FT[2], { mode: "stand", expr: Fa.expr, headTilt: Fa.headTilt, look: 0.9 }, 8, 0.6, 1, { dy: Fa.dy });
        emu("tall", ET[0], hop, ET[2], -1, 0.15, { pose: "stand", ph: 0, flap, mood: f > nv + 12 ? "smug" : "calm" }, 1, 1.14);
        if (f > W("vuelan") + 2) fxCard("q8", 128, 128, qDraw, ET[0] + 0.15, 2.55, ET[2] + 0.05, 0.32, 0.32, { spin: 0.2 * Math.sin(f * 0.3) });
        for (let k = 0; k < 30; k++) bird(-1 + hh(k, 1) * 22, -10 - hh(k, 2) * 12, 1, 0, "peck", (f / 26 + hh(k, 4)) % 1);
      }
      if (id === 9) {
        person("farmer9", FARMER, 4.2, -1.0, { mode: "stand", expr: Fa.expr, headTilt: Fa.headTilt, wave: Fa.wave, look: 0.6 }, 8, 0.7, 1, { dy: Fa.dy });
        for (let k = 0; k < 7; k++) {
          const x = PECKC[0] - 3 + hh(k, 11) * 7, z = PECKC[2] - 2.5 + hh(k, 12) * 6;
          emu(`p9${k}`, x, 0, z, hh(k, 13) - 0.5, 0.4, { pose: "peck", ph: 0, peck: peckOf(k + 3), chew: k % 3 ? 0 : Math.abs(Math.sin(f * 0.5)) }, 20 + k);
        }
        for (let k = 0; k < 420; k++) {
          const x = FIELD.x0 + 2 + hh(k, 1) * 26, z = FIELD.z0 - 10 + hh(k, 2) * 22;
          if (Math.hypot(x - PECKC[0], z - PECKC[2]) < 4.5) continue;
          bird(x, z, hh(k, 3) - 0.5, 0.3, "peck", (f / 26 + hh(k, 4)) % 1);
        }
      }
      if (id === 10) {
        FARMERS.forEach((o, k) => {
          const Fk = A("folk", k % 2 ? 1 : -1, k);
          person(`fm${k}`, o, GATE[0] + 0.4 + k * 0.95, GATE[2] + 1.3 - (k % 2) * 0.35, { mode: "stand", expr: k === 1 ? "pained" : Fk.expr, headTilt: Fk.headTilt, wave: k === 1 ? undefined : 1, look: 0 }, 30 + k, 0, 1, { dy: Fk.dy });
        });
        fxCard("help", 512, 256, helpDraw, GATE[0] + 1.35, 2.25 + 0.04 * Math.sin(f * 0.4), GATE[2] + 1.0, 1.15, 0.575, { spin: 0.06 * Math.sin(f * 0.25) });
      }
      if (id === 11 || id === 12 || id === 28) {
        const x = id === 11 ? truckIn(f) : TRUCK_STOP;
        truckAt(x, ROADZ, 0);
        if (id === 11) {
          const moving = f < T11B;
          person("driver", soldier(2, false), x + 0.98, ROADZ + 0.2, { mode: "sit", expr: "grin", headTilt: -4, look: 0.5 }, 9, 0, 1, { y: 0.95 });
          if (moving) for (let k = 0; k < 3; k++) dust(x - 2.6 - k * 0.7, 0, ROADZ, ((t * 2 + k / 3) % 1), 1.2);
          const mj = W("mayor") - 3;
          if (f >= mj) {
            const q = clamp01((f - mj) / 8), P = [x + 1.0 + (MAJ_AT[0] - x - 1.0) * q, 0.9 * (1 - q) + 0.5 * Math.sin(Math.PI * q), ROADZ + 0.9 + (MAJ_AT[2] - ROADZ - 0.9) * q];
            person("major", MAJOR, P[0], P[2], { mode: "stand", expr: Ma.expr, headTilt: Ma.headTilt, look: Ma.look, wave: 1 }, 2, 0.2, 1, { y: P[1], dy: Ma.dy });
            if (f < mj + 14) burst("mb", Math.max(0, f - mj - 6), MAJ_AT[0], 1.2, MAJ_AT[2] + 0.2, 1.4);
          } else person("driverM", MAJOR, x + 0.98, ROADZ - 0.35, { mode: "sit", expr: "stern", headTilt: 4, look: 0.5 }, 2, 0, 1, { y: 0.95 });
        }
        if (id === 12) {
          person("major", MAJOR, MAJ_AT[0], MAJ_AT[2], { mode: "stand", expr: Ma.expr, headTilt: Ma.headTilt, look: 0.7, prop: "point" }, 2, 0.2, 1, { dy: Ma.dy });
          const pops = [W("soldados", 2) - 1, W("soldados", 2) + 5, W("ametralladoras") - 1, W("ametralladoras") + 5];
          [[2.15, 1.75], [3.1, 1.5]].forEach(([dx, dz], k) => {
            if (f < pops[k]) return;
            const q = clamp01((f - pops[k]) / 7), Tk = A("troops", k ? 1 : -1, k * 2);
            person(`s12${k}`, soldier(k), dx, ROADZ + dz, { mode: "stand", expr: Tk.expr, headTilt: Tk.headTilt, look: -0.3 }, 3 + k, 0.1, 1, { y: 0.35 * Math.sin(Math.PI * q) * (1 - q * 0.6) });
            if (f < pops[k] + 8) burst(`sp${k}`, f - pops[k], dx, 1.1, ROADZ + dz + 0.2, 0.9);
          });
          [[4.15, 1.7], [5.2, 1.55]].forEach(([dx, dz], k) => {
            if (f < pops[2 + k]) return;
            const q = clamp01((f - pops[2 + k]) / 6), sc = q < 1 ? 1.25 * Math.sin(q * 2.2) / Math.sin(2.2) : 1;
            gunAt(k, dx, 1.05, ROADZ + dz, 0.55, 0.12, true, Math.max(0.05, Math.min(1.25, sc)));
            if (f < pops[2 + k] + 8) burst(`gp${k}`, f - pops[2 + k], dx, 1.0, ROADZ + dz + 0.3, 0.8);
          });
        }
        if (id === 28) {
          const gn = W("ganaron");
          emu("boss", x + 0.98, 2.2, ROADZ + 0.05, 1, 0.25, { pose: "stand", ph: 0, cap: true, mood: "smug", flap: f > gn - 2 ? 0.6 + 0.4 * Math.abs(Math.sin(f * 0.5)) : 0 }, 1, 1);
          person("majorSad", MAJOR, x + 2.3, ROADZ + 1.35, { mode: "sit", expr: Ma.expr, headTilt: Ma.headTilt, look: -0.4, wave: 1 }, 2, 0.3, 1, { dy: Ma.dy * 0.3 });
          fxCard(`wf|${Math.round(f / 2) % 6}`, 256, 512, whiteFlag((Math.round(f / 2) % 6) * 1.05), x + 2.68, 1.55, ROADZ + 1.4, 0.5, 1.0);
          for (let k = 0; k < 3; k++) emu(`r28${k}`, x - 4.6 + k * 1.8, 0, ROADZ + 2.2 + (k % 2) * 0.8, k % 2 ? 1 : -1, 0.3, { pose: "peck", ph: 0, peck: peckOf(k + 5) }, 40 + k, 0.98);
          for (let k = 0; k < 600; k++) bird(-12 + hh(k, 1) * 40, -22 + hh(k, 2) * 28, hh(k, 3) - 0.5, 0.3, k % 4 ? "peck" : "stand", (f / 26 + hh(k, 4)) % 1);
          if (f > gn - 4) for (let k = 0; k < 26; k++) {
            const age = ((f - gn + 4) / FPS + hh(k, 5) * 1.5) % 2.2;
            fxCard("feather", 128, 256, featherDraw, x + (hh(k, 6) - 0.5) * 4 + 0.15 * Math.sin(age * 4 + k), 3.4 - age * 1.4, ROADZ + 0.6 + hh(k, 7) * 2, 0.08, 0.16, { spin: Math.sin(age * 3 + k) });
          }
        }
      }
      if (id === 25) {
        const look = f > W("comiendose") - 4;
        emu("e25", E3[0], 0, E3[2], 0.9, 0.7, look ? { pose: "stand", ph: 0, chew: Math.abs(Math.sin(f * 0.45)), stalk: true, mood: "smug" } : { pose: "peck", ph: 0, peck: peckOf(2) }, 1, 1.02);
        for (let k = 0; k < 4; k++) emu(`e25${k}`, E3[0] - 2.2 + k * 1.6, 0, E3[2] - 2.0 - (k % 2) * 1.5, k % 2 ? 1 : -1, 0.3, { pose: "peck", ph: 0, peck: peckOf(k + 7) }, 10 + k);
        for (let k = 0; k < 900; k++) { const x = -3 + hh(k, 1) * 50, z = -45 + hh(k, 2) * 44; if (Math.hypot(x - E3[0], z - E3[2]) < 4.5) continue; bird(x, z, hh(k, 3) - 0.5, 0.3, k % 5 ? "peck" : "stand", (f / 26 + hh(k, 4)) % 1); }
      }
      if (id === 26 || id === 27) {
        // the standoff: the major, two soldiers and a gun on the left; the birds fill the field on the right
        const SQ: [number, number][] = [[3.0, -0.5], [3.8, -0.9], [4.6, -1.3]];
        SQ.forEach(([x, z], k) => {
          const Tk = A("troops", k % 2 ? 1 : -1, k);
          if (k === 0) person("major", MAJOR, x, z, { mode: "stand", expr: Ma.expr === "dazed" ? "nervous" : "nervous", headTilt: Ma.headTilt, look: 0.8, prop: "point" }, 2, 1.2, 1);
          else person(`s26${k}`, soldier(k), x, z, { mode: "stand", expr: Tk.expr, headTilt: Tk.headTilt, look: 0.8 }, 3 + k, 1.2, 1, { dy: Tk.dy });
        });
        gunAt(0, 5.35, 1.05, -1.5, -0.4, 0.08);
        for (let k = 0; k < 1400; k++) {
          const x = 8.5 + hh(k, 1) * 40, z = -30 + hh(k, 2) * 33;
          bird(x, z, -1, 0.1, k % 6 ? "stand" : "peck", (f / 26 + hh(k, 4)) % 1);
        }
        for (let k = 0; k < 3; k++) emu(`s26e${k}`, 8.6 + k * 1.1, 0, -3.6 + k * 0.9, -1, 0.1, { pose: "stand", ph: 0, mood: "angry" }, 50 + k);
        if (id === 26) { const q = (f - S.a) / FPS; fxCard("tumble", 256, 256, tumbleDraw, 6.2 + q * 1.2, 0.35 + 0.12 * Math.abs(Math.sin(q * 5)), -1.5 + q * 0.6, 0.7, 0.7, { spin: -q * 5 }); }
      }
    }
    // ---------------- the red plain ----------------
    if (place === "llano") {
      if (id === 1) {
        const E = lead1(f);
        emu("lead1", E[0], 0, E[2], 1, 0, { pose: "run", ph: runPh(1), mood: "angry" }, 1);
        emu("n1a", E[0] - 2.6, 0, E[2] - 2.4, 1, 0, { pose: "run", ph: runPh(2) }, 2);
        emu("n1b", E[0] + 2.4, 0, E[2] - 3.6, 1, 0, { pose: "run", ph: runPh(3) }, 3);
        for (let k = 0; k < 900; k++) {
          const z = -4 - hh(k, 2) * 9 - (k % 3 === 0 ? 14 + hh(k, 5) * 30 : 0), x = E[0] - 30 + hh(k, 1) * 60 + (hh(k, 6) - 0.5) * 3 * t;
          bird(x, z, 1, 0, "run", runPh(k + 9), 1);
        }
        const yaw = 2.2, pitch = 0.05, mz = gunAt(0, GUN1[0], 1.05, GUN1[2], yaw, pitch);
        fire(0, mz, yaw, pitch);
        person("gunner1", soldier(1, false), GUN1[0] - 0.55, GUN1[2] - 0.45, { mode: "stand", expr: "shout", headTilt: 5, look: 0.4 }, 4, 0.5, 1);
        person("major1", MAJOR, GUN1[0] + 1.2, GUN1[2] - 0.6, { mode: "stand", expr: "shout", headTilt: -6, look: 0.6, prop: "point" }, 2, 0.4, 1);
        for (let k = 0; k < 5; k++) { const s0 = k * 9 + 3, a = (f - s0) / 12; if (a >= 0 && a <= 1) dust(E[0] - 3 + k * 2.4, 0, -2.5 - k * 1.3, a, 0.8); }
        for (let k = 0; k < 4; k++) dust(E[0] - 0.9 - k * 0.6, 0, E[2] - 0.1, ((t * 2.4 + k / 4) % 1), 0.6);
      }
      if (id === 13) {
        for (let k = 0; k < 480; k++) {
          const g = k % 7, ang = -1.25 + g * 0.42, dx = Math.cos(ang), dz = Math.sin(ang), q = smooth(u) * 24;
          const r = 3.4 * Math.sqrt(hh(k, 1)), a = hh(k, 2) * 6.28;
          bird(SPLIT[0] + 4 * u + dx * q + Math.cos(a) * r * (0.6 + u), SPLIT[2] + dz * q + Math.sin(a) * r * (0.6 + u), dx + 0.6, dz, "run", runPh(k), 1);
        }
        const SQ: [number, number][] = [[-9, 9], [-8.1, 9.4]];
        SQ.forEach(([dx, dz], k) => person(`s13${k}`, k ? MAJOR : soldier(1, false), SPLIT[0] + dx, SPLIT[2] + dz, { mode: "stand", expr: "dazed", headTilt: k ? 8 : -8, look: 0.3 }, 3 + k, 0.4, 1));
        gunAt(0, SPLIT[0] - 7.4, 1.05, SPLIT[2] + 8.6, 0.6, 0.05);
        if (f > W("grupitos") - 2) for (let k = 0; k < 2; k++) fxCard("q13", 128, 128, qDraw, SPLIT[0] - 9 + k * 0.9, 2.5 + 0.08 * Math.sin(f * 0.3 + k), SPLIT[2] + 9 + k * 0.4, 0.55, 0.55);
      }
      if (id === 14) {
        const E = lead14(f);
        const NEAR: [number, number][] = [[0, 0], [-2.2, -1.6], [2.4, -2.4], [-4.4, -0.6], [1.0, -4.2]];
        NEAR.forEach(([dx, dz], k) => {
          emu(`r14${k}`, E[0] + dx, 0, E[2] + dz, 1, 0, { pose: "run", ph: runPh(k + 20), mood: k ? "calm" : "smug" }, 20 + k);
          for (let j = 0; j < 3; j++) dust(E[0] + dx - 0.8 - j * 0.7, 0, E[2] + dz - 0.1, ((t * 2.4 + j / 3 + k * 0.2) % 1), 0.7);
        });
        for (let k = 0; k < 500; k++) bird(E[0] - 34 + hh(k, 1) * 70 + (hh(k, 6) - 0.5) * 2 * t, -7 - hh(k, 2) * 30, 1, 0, "run", runPh(k + 40));
      }
      if (id === 15 || id === 16) {
        const X = truckX15(f), big = id === 16;
        const bnc = big ? 0.2 * Math.abs(Math.sin(f * 0.55)) : 0.06 * Math.abs(Math.sin(f * 0.9)), pit = big ? 0.08 * Math.sin(f * 0.8) : 0.03 * Math.sin(f * 1.3);
        truckAt(X, TZ, 0, bnc, pit);
        person("driver", soldier(2, false), X + 0.98, TZ + 0.2, { mode: "sit", expr: big ? "shock" : "grin", headTilt: -4 + 6 * Math.sin(f * 0.4), look: 0.6 }, 9, 0, 1, { y: 0.95 + bnc });
        const hop = big ? 0.22 * Math.abs(Math.sin(f * 0.55 + 0.6)) : 0;
        person("gunner", soldier(1, false), X - 1.75, TZ - 0.15, { mode: "stand", expr: big ? (f > W("nadie") - 2 ? "dazed" : "shout") : "stern", headTilt: (Tr.headTilt ?? 0) + (big ? 10 * Math.sin(f * 0.6) : 0), look: 0.6 }, 4, 1.2, 1, { y: 1.06 + bnc * 1.2 + hop });
        const gp = big ? 0.25 + 0.55 * Math.sin(f * 0.7) : 0.04, gy = big ? 0.35 * Math.sin(f * 0.45) : 0;
        const mz = gunAt(0, X - 1.2, 1.88 + bnc * 1.3, TZ, gy, gp + pit, false);
        if (!big || f > W("saltaba")) fire(0, mz, gy, gp + pit, 3, true);
        for (let k = 0; k < 4; k++) dust(X - 2.6 - k * 0.8, 0, TZ, ((t * 2 + k / 4) % 1), 1.3);
        if (big && f > W("nadie") - 2) fxCard("q16", 128, 128, qDraw, X - 1.6, 3.3 + bnc, TZ, 0.5, 0.5, { spin: 0.2 * Math.sin(f * 0.4) });
        for (let k = 0; k < 260; k++) bird(X + 7 + hh(k, 1) * 36 + (hh(k, 6) - 0.4) * 1.4 * (f - S15) / FPS, -8 + hh(k, 2) * 9.5, 1, 0, "run", runPh(k + 60));
      }
      if (id === 17) {
        const E = lead17(f);
        emu("lead17", E[0], 0, E[2], 1, 0, { pose: "run", ph: runPh(5), mood: "smug" }, 1);
        for (let j = 0; j < 3; j++) dust(E[0] - 0.8 - j * 0.7, 0, E[2] - 0.1, ((t * 2.4 + j / 3) % 1), 0.7);
        for (let k = 0; k < 9; k++) {
          const s0 = S17 - 6 + k * 5, age = (f - s0) / 8;
          if (age < 0 || age > 1) continue;
          const y = 0.5 + hh(k, 1) * 1.4, z = E[2] + (hh(k, 2) - 0.5) * 1.6;
          fxCard("tracer", 256, 64, tracerDraw, E[0] - 6 + age * 14, y, z, 1.4, 0.07);
          if (k % 3 === 1) dust(E[0] + 3 + age * 2, 0, z + 0.6, age, 0.6);
        }
        const hit = W("paraban");
        if (f >= hit && f < hit + 12) for (let k = 0; k < 6; k++) { const a = k * 1.05, q = (f - hit) / 12; fxCard("feather", 128, 256, featherDraw, E[0] - 0.2 + Math.cos(a) * q * 0.6 - q * 1.2, 1.2 + Math.sin(a) * q * 0.5, E[2] + 0.1, 0.07, 0.14, { spin: a + q * 4 }); }
        for (let k = 0; k < 200; k++) bird(E[0] - 30 + hh(k, 1) * 60, -6 - hh(k, 2) * 30, 1, 0, "run", runPh(k + 80));
      }
      if (id === 18) {
        const E = lead18(f);
        emu("lead18", E[0], 0, E[2], 1, 0, { pose: "run", ph: runPh(6), mood: "smug", band: true }, 1);
        for (let j = 0; j < 3; j++) dust(E[0] - 0.8 - j * 0.7, 0, E[2] - 0.1, ((t * 2.4 + j / 3) % 1), 0.7);
        emu("b18", E[0] - 3.4, 0, E[2] - 2.2, 1, 0, { pose: "run", ph: runPh(8), band: true }, 2);
        for (let k = 0; k < 200; k++) bird(E[0] - 30 + hh(k, 1) * 60, -6 - hh(k, 2) * 30, 1, 0, "run", runPh(k + 90));
      }
      if (id === 19) {
        const w = (f - S.a) / FPS;
        person("majorR", MAJOR, RETREAT[0] + 0.1, RETREAT[2] - 0.6 + 0.5 * w, { mode: "march", phase: (w * 1.3) % 1, lift: 25, expr: Ma.expr, headTilt: Ma.headTilt, look: -0.3 }, 2, 0, 1, { dy: Ma.dy });
        [[-1.0, -1.4], [1.1, -1.6]].forEach(([dx, dz], k) => {
          const Tk = A("troops", k ? 1 : -1, k * 3);
          person(`sr${k}`, soldier(k, k === 1), RETREAT[0] + dx, RETREAT[2] + dz + 0.5 * w, { mode: "march", phase: (w * 1.3 + k * 0.4) % 1, lift: 25, expr: Tk.expr, headTilt: Tk.headTilt, look: 0.2 }, 3 + k, 0, 1);
        });
        gunAt(0, RETREAT[0] - 0.85, 1.55, RETREAT[2] - 1.4 + 0.5 * w + 0.05, -0.4, 0.35, false);
        for (let k = 0; k < 170; k++) bird(RETREAT[0] - 22 + hh(k, 1) * 44, -11 - hh(k, 2) * 14, 0, 1, "stand", 0);
        emu("bye", RETREAT[0] + 2.6, 0, RETREAT[2] - 6.5, 0.2, 1, { pose: "stand", ph: 0, mood: "smug", flap: f > W("retiro") ? 0.5 + 0.5 * Math.sin(f * 0.6) : 0 }, 7);
      }
      if (id === 20) {
        const X = truckX20(f), bnc = 0.07 * Math.abs(Math.sin(f * 0.9));
        truckAt(X, TZ, 0, bnc, 0.03 * Math.sin(f * 1.1));
        person("driverM", MAJOR, X + 0.98, TZ + 0.15, { mode: "sit", expr: "shout", headTilt: -5, look: 0.7 }, 2, 0, 1, { y: 0.95 + bnc });
        [[-1.9, -0.35], [-0.9, 0.3]].forEach(([dx, dz], k) => {
          const Tk = A("troops", k ? 1 : -1, k * 2);
          person(`sb${k}`, soldier(k, k === 0), X + dx, TZ + dz, { mode: "stand", expr: Tk.expr, headTilt: Tk.headTilt, wave: 1, look: 0.5 }, 3 + k, 0.2, 1, { y: 1.06 + bnc, dy: Tk.dy });
        });
        gunAt(0, X - 1.2, 1.88 + bnc, TZ, 0, 0.06, false);
        for (let k = 0; k < 5; k++) dust(X - 2.6 - k * 0.8, 0, TZ, ((t * 2.2 + k / 5) % 1), 1.4);
        for (let k = 0; k < 300; k++) bird(X + 14 + hh(k, 1) * 60, -14 - hh(k, 2) * 26, 1, 0, "run", runPh(k + 100));
      }
      if (id === 21) {
        const yaw = 0.9, pitch = 0.06, mz = gunAt(0, GUN2[0], 1.05, GUN2[2], yaw, pitch);
        fire(0, mz, yaw, pitch, 3, true);
        person("gunner21", soldier(1, false), GUN2[0] - 0.65, GUN2[2] + 0.35, { mode: "stand", expr: Tr.expr, headTilt: Tr.headTilt, look: 0.6 }, 4, 0.3, 1);
        const n = Math.round(12 + u * 150);
        fxCard(`cas|${Math.round(n / 6)}`, 512, 256, casingsDraw(Math.round(n / 6) * 6), GUN2[0] + 0.15, 0.24, GUN2[2] + 0.55, 0.95, 0.475);
        for (let k = 0; k < 4; k++) { const age = ((f + k * 2) % 8) / 8; fxCard("cs", 64, 32, (p) => { p.poly([[4, 10], [56, 10], [60, 16], [56, 22], [4, 22]], "#e0b040", 3); }, GUN2[0] - 0.1 + age * 0.5, 1.1 + age * 0.4 - age * age * 0.9, GUN2[2] + 0.3 + age * 0.3, 0.07, 0.035, { spin: age * 9 }); }
        const dz = W("diez") - 3;
        if (f >= dz) { const q = smooth((f - dz) / 6); hud("counter", 1024, 512, counterDraw, 0.95, 0, -0.2 - 0.5 * (1 - q), 0.42, 0.21, (1 - q) * 1.6 - 0.05); }
        for (let k = 0; k < 300; k++) bird(GUN2[0] - 30 + hh(k, 1) * 70 + 4 * t, -24 - hh(k, 2) * 30, 1, 0, "run", runPh(k + 120));
      }
    }
    // ---------------- the army camp ----------------
    if (place === "campo") {
      truckAt(195.6, -4.4, 0.35);
      fxCard(`ens|${Math.round(f / 2) % 8}`, 768, 384, ensign((Math.round(f / 2) % 8) * 0.8), 204.5, 6.4, -3.4, 1.8, 0.9);
      if (id === 2) {
        person("majorC", MAJOR, CRATE[0], CRATE[2], { mode: "stand", expr: Ma.expr, headTilt: Ma.headTilt, look: Ma.look, prop: "point" }, 2, 0.2, 1, { y: CRATE_H, dy: Ma.dy });
        [[198.75, 1.35], [201.25, 1.25]].forEach(([x, z], k) => {
          const Tk = A("troops", k ? 1 : -1, k * 2);
          person(`sal${k}`, soldier(k), x, z, { mode: "stand", expr: Tk.expr, headTilt: Tk.headTilt, wave: 1, look: k ? -0.6 : 0.6 }, 3 + k, k ? -0.4 : 0.4, 1, { dy: Tk.dy });
        });
        gunAt(0, 204.6, 1.05, -0.8, 0.7, 0.1);
        const gw = W("guerra") - 1;
        if (f >= gw) { const q = smooth((f - gw) / 4); hud("guerra", 1024, 384, stampDraw("¡GUERRA!"), 1.0, 0, -0.1, 0.5 * (1.7 - 0.7 * q), 0.1875 * (1.7 - 0.7 * q), 0); if (f < gw + 9) burst("gb", f - gw, CRATE[0], 2.2, CRATE[2] + 0.5, 2.6, "#ffd0a0"); }
      }
      if (id === 22) {
        person("majorI", MAJOR, 202.65, -0.6, { mode: "stand", expr: Ma.expr, headTilt: Ma.headTilt, look: -0.6, prop: "point" }, 2, 0.4, 1, { dy: Ma.dy });
        const Fo = A("folk");
        person("rep", PRESS[0], 201.45, 0.4, { mode: "stand", expr: Fo.expr, headTilt: Fo.headTilt, look: 0.7, prop: "paper" }, 20, 0.9, 1, { dy: Fo.dy });
        person("pho", PRESS[1], 203.9, 0.5, { mode: "stand", expr: "grin", headTilt: -4, look: -0.7, prop: "lens" }, 21, -0.6, 1);
        for (const s0 of [W("dijo"), W("soldados", 3) - 2]) { const d0 = f - s0; if (d0 >= 0 && d0 < 5) burst("flash", d0 + 1, 203.6, 1.75, 0.6, 1.1, "#ffffff"); }
      }
      if (id === 23) {
        for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) {
          const x = PARADE[0] - 2.6 + k * 1.15 + 0.5 * (f - S.a) / FPS + r * 0.3, z = PARADE[2] - 1.5 + r * 1.25;
          emu(`h${r}${k}`, x, 0, z, 1, 0.12, { pose: "run", ph: (t * 1.1 + (k + r) * 0.5) % 1, helmet: true, mood: "angry" }, 30 + r * 5 + k, 1);
          const s0 = Math.floor(hh(r * 5 + k, 3) * 40) + S.a + 4, d0 = f - s0;
          if (d0 >= 0 && d0 < 5) fxCard(`spark|${d0}`, 128, 128, sparkDraw, x + 0.2, 1.95, z + 0.1, 0.5 - d0 * 0.06, 0.5 - d0 * 0.06, { soft: true });
        }
        for (let k = 0; k < 5; k++) { const age = ((f + k * 6) % 15) / 15; fxCard("tracer", 256, 64, tracerDraw, PARADE[0] + 6 - age * 14, 1.5 + k * 0.12, PARADE[2] - 1 + k * 0.5, 1.2, 0.06); }
      }
      if (id === 24) {
        const beats = [W("podria") + 4, W("enfrentarse"), W("cualquier"), W("ejercito", 3), W("del"), W("mundo")];
        const n = beats.filter((b) => f >= b).length;
        fxCard(`map|${n}`, 1024, 640, mapDraw(n), MAP[0], MAP[1], MAP[2], 2.0, 1.25);
        const lastB = beats[n - 1] ?? -99;
        if (f - lastB < 7 && n > 0) burst("mp", f - lastB, MAP[0] - 1.0 + [0.84, 0.56, 0.2, 0.26, 0.51, 0.74][n - 1] * 2.0, MAP[1] + 0.625 - [0.71, 0.25, 0.3, 0.67, 0.52, 0.28][n - 1] * 1.25, MAP[2] + 0.1, 0.7);
        person("majorM", MAJOR, MAP[0] - 1.45, MAP[2] + 0.9, { mode: "stand", expr: Ma.expr, headTilt: Ma.headTilt, look: 0.8, prop: "point" }, 2, 0.7, 1, { dy: Ma.dy });
      }
    }
    // ---------------- the dock ----------------
    if (place === "puerto") {
      for (let k = 0; k < 3; k++) {
        const P = walkDock(f, k), Tk = A("troops", k % 2 ? 1 : -1, k * 2);
        person(`d${k}`, soldier(k), P[0], P[2], { mode: "march", phase: ((f - DOCK0) * 1.05 / FPS / 1.3 + k * 0.3) % 1, lift: 35, expr: Tk.expr, headTilt: Tk.headTilt, look: k === 1 ? -0.3 : 0.3, wave: k === 2 ? 1 : undefined }, 3 + k, 0, 1, { dy: Tk.dy });
      }
      const Fo = A("folk");
      [[598.0, 0.4], [602.0, -0.6], [597.7, -3.2], [602.3, 1.9]].forEach(([x, z], k) => {
        const Fk = A("folk", k % 2 ? 1 : -1, k);
        person(`fk${k}`, folk30(k * 2 + 1), x, z, { mode: "stand", expr: k % 2 ? "laugh" : Fo.expr, headTilt: Fk.headTilt, wave: 1, look: x < 600 ? 0.6 : -0.6 }, 30 + k, x < 600 ? 0.9 : -0.9, 1, { dy: Fk.dy });
      });
      const CONF = ["#c8343a", "#f2c43a", "#2f7ab0", "#3f9a52", "#f4f0e6"], base = cam.position;
      for (let k = 0; k < 40; k++) {
        const ph = (t * 0.3 + hh(k, 5)) % 1, x = base.x + (hh(k, 6) - 0.5) * 5, z = base.z - 1.5 - hh(k, 7) * 6, y = base.y + 2.5 - ph * 4.5;
        fxCard(`conf|${k % 5}`, 32, 32, confDraw(CONF[k % 5]), x + 0.2 * Math.sin(t * 3 + k), y, z, 0.05, 0.05, { spin: t * (3 + (k % 4)) + k });
      }
    }
    if (birds.length) this.herd.set(birds);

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
void mix; void ET; void VE; void S14; void S18; void S20; void PARADE; void padDraw; void sparkDraw;
