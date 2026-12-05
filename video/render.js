// Cinematic one-take video, drawn entirely with code (HTML Canvas API via @napi-rs/canvas).
// Usage:
//   node render.js --stills 0.5,3.6,...   -> PNG stills into out/stills (preview scale)
//   node render.js --video [--scale 1]    -> raw frames piped to ffmpeg -> out/video_noaudio.mp4
'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const ARGS = process.argv.slice(2);
const arg = (k, d) => { const i = ARGS.indexOf(k); return i >= 0 ? ARGS[i + 1] : d; };
const SCALE = parseFloat(arg('--scale', ARGS.includes('--video') ? '1' : '0.5'));
const W = Math.round(3840 * SCALE), H = Math.round(1646 * SCALE);
const FPS = 30;
const DURATION = 39.24;
const ASPECT = H / W;
const A = (p) => path.join(__dirname, 'assets', p);

GlobalFonts.registerFromPath(A('fonts/SpecialElite_400Regular.ttf'), 'Typewriter');
GlobalFonts.registerFromPath(A('fonts/Caveat_700Bold.ttf'), 'Hand');

// ---------------------------------------------------------------- math helpers
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const smoother = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const ramp = (t, a, b) => smoother((t - a) / (b - a));
const DEG = Math.PI / 180;

function hash(i, j, s = 0) {
  let h = (i * 374761393 + j * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, s = 0, oct = 4) {
  let sum = 0, amp = 0.5, f = 1, norm = 0;
  for (let o = 0; o < oct; o++) { sum += amp * vnoise(x * f, y * f, s + o * 17); norm += amp; amp *= 0.5; f *= 2.03; }
  return sum / norm;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
// smooth 1D noise for handheld camera
const shake = (t, s) => (Math.sin(t * 0.73 + s) * 0.5 + Math.sin(t * 1.37 + s * 2.1) * 0.3 + Math.sin(t * 2.51 + s * 3.7) * 0.2);

// ---------------------------------------------------------------- word timings (from the voice-over)
const WORDS = JSON.parse(fs.readFileSync(A('words.json'), 'utf8'));
const T = (word, nth = 0) => {
  const hits = WORDS.filter((w) => w[2].toLowerCase().replace(/[.,]/g, '') === word.toLowerCase());
  if (!hits[nth]) throw new Error('word not found: ' + word);
  return hits[nth][0];
};

// ---------------------------------------------------------------- layout (world units)
// Each item: center, size, rotation, arrival time, focus interval.
const PRINT_B = { side: 60, top: 60, bottom: 380 };
function printItem(id, img, cx, cy, imgW, rotDeg, arrive, focus, caption) {
  const imgH = imgW * img.height / img.width;
  const w = imgW + PRINT_B.side * 2, h = imgH + PRINT_B.top + PRINT_B.bottom;
  return { id, kind: 'print', img, cx, cy, w, h, imgW, imgH, rot: rotDeg * DEG, arrive, focus, caption };
}
// local (relative to item center) -> world
function toWorld(it, lx, ly) {
  const c = Math.cos(it.rot), s = Math.sin(it.rot);
  return [it.cx + lx * c - ly * s, it.cy + lx * s + ly * c];
}
// a point on a print's photo, given normalized photo coords
function photoPt(it, u, v) {
  const lx = -it.w / 2 + PRINT_B.side + u * it.imgW;
  const ly = -it.h / 2 + PRINT_B.top + v * it.imgH;
  return toWorld(it, lx, ly);
}
const captionPt = (it) => toWorld(it, 0, it.h / 2 - PRINT_B.bottom / 2);

// ---------------------------------------------------------------- textures
const CACHE = A('cache');
fs.mkdirSync(CACHE, { recursive: true });
const WOOD = { x0: -3000, y0: -2600, x1: 20500, y1: 6200, res: 0.36 };

async function makeWood() {
  const f = path.join(CACHE, 'wood.png');
  if (fs.existsSync(f)) return loadImage(f);
  const cw = Math.round((WOOD.x1 - WOOD.x0) * WOOD.res), ch = Math.round((WOOD.y1 - WOOD.y0) * WOOD.res);
  const c = createCanvas(cw, ch), x = c.getContext('2d');
  const im = x.createImageData(cw, ch), d = im.data;
  const PLANK = 720;
  const dark = [38, 23, 14], light = [96, 62, 38];
  for (let py = 0; py < ch; py++) {
    const wy = WOOD.y0 + py / WOOD.res;
    const plank = Math.floor((wy + 10000) / PLANK);
    const inPlank = (wy + 10000) - plank * PLANK;
    const pb = 0.88 + 0.24 * hash(plank, 3, 9);
    for (let px = 0; px < cw; px++) {
      const wx = WOOD.x0 + px / WOOD.res + plank * 1733;
      const warp = fbm(wx * 0.00035, wy * 0.0025, 5, 3) * 9;
      const grain = Math.sin((wy * 0.045) + warp * 6 + fbm(wx * 0.0012, wy * 0.01, 7, 2) * 3);
      const streak = fbm(wx * 0.0004, wy * 0.006 + plank * 7.3, 11, 4);
      const fine = vnoise(wx * 0.02, wy * 0.35, 13);
      let k = 0.45 * streak + 0.18 * (grain * 0.5 + 0.5) + 0.1 * fine;
      k = clamp(k * pb, 0, 1);
      let r = lerp(dark[0], light[0], k), g = lerp(dark[1], light[1], k), b = lerp(dark[2], light[2], k);
      const seam = Math.min(inPlank, PLANK - inPlank);
      if (seam < 9) { const m = 0.35 + 0.65 * (seam / 9); r *= m; g *= m; b *= m; }
      const i = (py * cw + px) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
  // a few faint scratches / wear marks
  const R = rng(42);
  x.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const sx = R() * cw, sy = R() * ch, len = 30 + R() * 220, a = (R() - 0.5) * 0.5;
    x.strokeStyle = `rgba(${R() < 0.5 ? '0,0,0' : '150,110,75'},${0.05 + R() * 0.08})`;
    x.lineWidth = 0.6 + R() * 1.2;
    x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * len, sy + Math.sin(a) * len); x.stroke();
  }
  fs.writeFileSync(f, await c.encode('png'));
  return loadImage(f);
}

function makePaperTile(seed, base, fiber) {
  const n = 768, c = createCanvas(n, n), x = c.getContext('2d');
  const im = x.createImageData(n, n), d = im.data;
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const k = fbm(px * 0.01, py * 0.01, seed, 4) * 0.6 + vnoise(px * 0.4, py * 0.4, seed + 3) * 0.4;
    const m = 1 + (k - 0.5) * fiber;
    const i = (py * n + px) * 4;
    d[i] = base[0] * m; d[i + 1] = base[1] * m; d[i + 2] = base[2] * m; d[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}

function makeGrainTiles() {
  const tiles = [];
  for (let k = 0; k < 6; k++) {
    const n = 512, c = createCanvas(n, n), x = c.getContext('2d');
    const im = x.createImageData(n, n), d = im.data, R = rng(1000 + k);
    for (let i = 0; i < n * n; i++) {
      const g = 128 + (R() + R() + R() - 1.5) * 120;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g; d[i * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    tiles.push(c);
  }
  return tiles;
}

// ---------------------------------------------------------------- scene setup
let S; // scene state
async function setup() {
  const img = {};
  for (const k of ['ward', 'tent', 'lab', 'fleming']) img[k] = await loadImage(A(`photos/${k}.jpg`));
  const wood = await makeWood();
  const paperPhoto = makePaperTile(21, [236, 231, 219], 0.07);
  const paperCard = makePaperTile(33, [234, 223, 196], 0.09);
  const paperLedger = makePaperTile(47, [226, 213, 184], 0.12);
  const grain = makeGrainTiles();

  const END = DURATION + 1;
  const items = [];
  const card = { id: 'card', kind: 'card', cx: 950, cy: 1600, w: 1560, h: 980, rot: -1.5 * DEG, arrive: -10, focus: [-10, 5.45] };
  const ledger = { id: 'ledger', kind: 'ledger', cx: 3850, cy: 1760, w: 1420, h: 1860, rot: 1.2 * DEG, arrive: 5.15, focus: [5.5, 11.15] };
  const dish = { id: 'dish', kind: 'dish', cx: 6000, cy: 1500, w: 1150, h: 1150, r: 560, rot: 0, arrive: 10.95, focus: [11.2, 15.2] };
  const ward = printItem('ward', img.ward, 7950, 1650, 1700, -1.2, 15.25, [15.35, 23.6], { text: 'ESPERAR', t: T('esperar') - 0.06, dur: 0.6, size: 270 });
  const tent = printItem('tent', img.tent, 10650, 1560, 2000, 0.8, 24.35, [24.3, 31.35], { text: '1914 – 1918', t: 25.95, dur: 0.75, size: 250 });
  const lab = printItem('lab', img.lab, 13600, 1700, 1700, -0.8, 31.35, [31.45, 36.95], { text: 'BOULOGNE, FRANCIA', t: T('trabajaba') + 0.1, dur: 0.95, size: 230 });
  const fleming = printItem('fleming', img.fleming, 16700, 1620, 1700, 1.0, 36.7, [37.06, END], { text: 'ALEXANDER FLEMING', t: T('alexander'), dur: 1.05, size: 245 });
  fleming.focus = [37.06, END];
  fleming.preFocus = 0.35; // half-lit when it lands, light comes up on "Se llamaba"
  items.push(card, ledger, dish, ward, tent, lab, fleming);

  // ---- per-item content
  card.lines = [
    { text: 'ANTES DE', t: 0.08, cps: 22, size: 150, y: -215 },
    { text: '1940', t: T('1940') + 0.02, cps: 7, size: 430, y: 175 },
  ];
  card.scratch = { t: T('rasguño') - 0.02, dur: 0.32 };
  ledger.rows = [
    { text: 'HERIDA', t: T('herida') - 0.04, dur: 0.5, y: -470 },
    { text: 'GARGANTA', t: T('garganta') - 0.04, dur: 0.62, y: 30 },
    { text: 'PARTO', t: T('parto') - 0.04, dur: 0.45, y: 530 },
  ];
  // bacteria colonies: exponential growth, main cluster offset so the red circle has a clear subject
  const R = rng(7);
  dish.colonies = [];
  const N = 520, cc = [-90, -60];
  for (let i = 0; i < N; i++) {
    const main = i < N * 0.82;
    let ang = R() * Math.PI * 2, rad;
    let x, y;
    if (main) { rad = Math.pow(R(), 0.75) * 270; x = cc[0] + Math.cos(ang) * rad * 1.1; y = cc[1] + Math.sin(ang) * rad * 0.9; }
    else { rad = 120 + R() * 330; x = Math.cos(ang) * rad; y = Math.sin(ang) * rad; }
    if (Math.hypot(x, y) > 470) continue;
    const order = main ? Math.hypot(x - cc[0], y - cc[1]) / 300 * 0.6 + R() * 0.4 : 0.35 + R() * 0.65;
    dish.colonies.push({ x, y, r: 7 + R() * 16, order, tone: R() });
  }
  dish.colonies.sort((a, b) => a.order - b.order);
  dish.grow = [11.35, 14.95];
  dish.circle = { t: T('bacterias'), dur: 0.55, cx: cc[0], cy: cc[1], rx: 345, ry: 300 };
  // red circle around the bandaged soldier in the tent photo
  tent.circle = { t: T('infección') - 0.02, dur: 0.6, u: 0.19, v: 0.578, rx: 175, ry: 122 };

  S = { items, card, ledger, dish, ward, tent, lab, fleming, wood, paperPhoto, paperCard, paperLedger, grain };
  S.keys = cameraKeys();
  buildSmoothPath();
}

// ---------------------------------------------------------------- camera
// Keyframes: t, x, y, w (view width in world units), rot (deg). Interpolated with a monotone
// cubic (C1-continuous, no overshoot). Holds are never static: each hold drifts toward the next beat.
function cameraKeys() {
  const { ledger, dish, ward, tent, lab, fleming } = S;
  const K = [];
  const k = (t, p, w, r) => K.push({ t, x: p[0], y: p[1], lw: Math.log(w), r });
  k(0.00, [670, 1560], 3000, -1.6);
  k(1.30, [840, 1588], 2760, -1.5);
  k(3.00, [935, 1606], 2600, -1.5);
  k(4.80, [1020, 1622], 2520, -1.4);
  k(5.65, [2700, 1520], 2850, 0);
  k(6.35, toWorld(ledger, 30, -400), 2480, 1.1);
  k(8.25, toWorld(ledger, 45, -190), 2750, 1.2);
  k(10.10, toWorld(ledger, 40, 60), 4150, 1.1);
  k(10.95, toWorld(ledger, 90, 40), 4300, 0.9);
  k(11.75, [dish.cx - 40, dish.cy], 2950, 0);
  k(14.25, [dish.cx - 10, dish.cy + 5], 2700, 0);
  k(15.05, [dish.cx + 70, dish.cy + 10], 2780, -0.2);
  k(16.10, photoPt(ward, 0.5, 0.5), 2420, -1.1);
  k(18.90, photoPt(ward, 0.47, 0.44), 2080, -1.2);
  k(20.55, photoPt(ward, 0.445, 0.36), 1720, -1.2);
  k(21.85, toWorld(ward, -40, ward.h / 2 - 650), 2150, -1.2);
  k(22.95, toWorld(ward, 0, ward.h / 2 - 330), 2300, -1.2);
  k(23.55, toWorld(ward, 30, ward.h / 2 - 320), 2380, -1.1);
  k(24.25, [ward.cx + 400, 1820], 3600, -0.6);
  k(25.15, [6250, 1680], 13200, 0);
  k(26.65, [tent.cx + 10, tent.cy + 10], 3750, 0.7);
  k(28.25, photoPt(tent, 0.43, 0.48), 2750, 0.8);
  k(29.65, photoPt(tent, 0.23, 0.57), 1980, 0.8);
  k(30.65, photoPt(tent, 0.195, 0.578), 1680, 0.8);
  k(31.25, photoPt(tent, 0.215, 0.575), 1790, 0.8);
  k(32.45, [lab.cx, lab.cy + 15], 3550, -0.8);
  k(34.10, [lab.cx + 10, lab.cy - 40], 3100, -0.8);
  k(35.45, photoPt(lab, 0.53, 0.52), 2300, -0.8);
  k(36.70, photoPt(lab, 0.545, 0.55), 2080, -0.8);
  k(37.85, [fleming.cx - 10, fleming.cy + 5], 3950, 0.9);
  k(39.30, [fleming.cx + 15, fleming.cy - 15], 3620, 1.0);
  // monotone tangents per component
  const comps = ['x', 'y', 'lw', 'r'];
  for (const c of comps) {
    const n = K.length, d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d[i] = (K[i + 1][c] - K[i][c]) / (K[i + 1].t - K[i].t);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { // weighted harmonic mean (Fritsch–Butland)
        const h0 = K[i].t - K[i - 1].t, h1 = K[i + 1].t - K[i].t;
        const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
        m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
      }
    }
    for (let i = 0; i < n; i++) K[i]['m' + c] = m[i];
  }
  return K;
}
// The keyframe spline is resampled and low-passed with a gaussian kernel, so every start and stop
// is gradual (no sudden acceleration) while the camera keeps drifting through every hold.
const SM = { rate: 240, t0: -3, t1: DURATION + 3, sigma: 0.3 };
function buildSmoothPath() {
  const n = Math.round((SM.t1 - SM.t0) * SM.rate) + 1;
  const raw = { x: new Float64Array(n), y: new Float64Array(n), lw: new Float64Array(n), r: new Float64Array(n) };
  for (let i = 0; i < n; i++) {
    const p = rawCam(SM.t0 + i / SM.rate);
    raw.x[i] = p.x; raw.y[i] = p.y; raw.lw[i] = p.lw; raw.r[i] = p.r;
  }
  const rad = Math.ceil(SM.sigma * 3 * SM.rate), ker = [];
  let ks = 0;
  for (let j = -rad; j <= rad; j++) { const w = Math.exp(-0.5 * (j / (SM.sigma * SM.rate)) ** 2); ker.push(w); ks += w; }
  const out = {};
  for (const c of ['x', 'y', 'lw', 'r']) {
    const o = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = -rad; j <= rad; j++) acc += ker[j + rad] * raw[c][clamp(i + j, 0, n - 1)];
      o[i] = acc / ks;
    }
    out[c] = o;
  }
  S.path = out; S.pathN = n;
}
function camAt(t) {
  const f = clamp((t - SM.t0) * SM.rate, 0, S.pathN - 1.001), i = Math.floor(f), u = f - i;
  const g = (c) => lerp(S.path[c][i], S.path[c][i + 1], u);
  const w = Math.exp(g('lw'));
  // handheld: small, slow, proportional to framing
  const hx = shake(t, 1.3) * w * 0.0026, hy = shake(t, 4.1) * w * 0.0022, hr = shake(t, 8.7) * 0.12;
  return { x: g('x') + hx, y: g('y') + hy, w, r: (g('r') + hr) * DEG };
}
function rawCam(t) {
  const K = S.keys;
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1].t) i++;
  const a = K[i], b = K[i + 1], h = b.t - a.t;
  const u = clamp((t - a.t) / h, 0, 1);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const f = (c) => h00 * a[c] + h10 * h * a['m' + c] + h01 * b[c] + h11 * h * b['m' + c];
  return { x: f('x'), y: f('y'), lw: f('lw'), r: f('r') };
}

// ---------------------------------------------------------------- drawing primitives
function focusLevel(it, t) {
  const [a, b] = it.focus;
  let f = Math.min(ramp(t, a - 0.25, a + 0.45), 1 - ramp(t, b - 0.2, b + 0.5));
  if (it.preFocus && t < a + 0.45) f = Math.max(f, it.preFocus * ramp(t, it.arrive, it.arrive + 0.6) * (1 - ramp(t, a - 0.25, a + 0.45)) + f);
  return clamp(f);
}

function drawTextReveal(x, text, font, px, py, p, color, align = 'center', maxW = 1e9) {
  if (p <= 0) return;
  x.save();
  x.font = font; x.textAlign = align; x.textBaseline = 'middle';
  let tw = x.measureText(text).width;
  if (tw > maxW) { const m = font.match(/^(\d+)px (.*)$/); x.font = `${Math.floor(+m[1] * maxW / tw)}px ${m[2]}`; tw = x.measureText(text).width; }
  const left = align === 'center' ? px - tw / 2 : px;
  if (p < 1) {
    x.beginPath(); x.rect(left - 40, py - 400, (tw + 80) * p, 800); x.clip();
  }
  x.fillStyle = color;
  x.fillText(text, px, py);
  x.restore();
}

// hand-drawn ellipse, drawn progressively
function drawCircle(x, cx, cy, rx, ry, p, seed, s) {
  if (p <= 0) return;
  const N = 90, turns = 1.12, a0 = -2.3 + seed;
  const pts = [];
  const n = Math.max(2, Math.floor(N * p));
  for (let i = 0; i <= n; i++) {
    const u = i / N;
    const a = a0 + u * turns * Math.PI * 2;
    const wob = 1 + 0.04 * Math.sin(u * 9 + seed * 3) + 0.06 * u; // spiral out slightly on the overlap
    pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  x.save();
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = 'rgba(196,28,22,0.92)';
  x.lineWidth = 22;
  x.shadowColor = 'rgba(120,0,0,0.35)'; x.shadowBlur = 6 * s;
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
  for (const q of pts.slice(1)) x.lineTo(q[0], q[1]);
  x.stroke();
  x.restore();
}

function paperRect(x, tile, w, h, edge = 0.18) {
  x.drawImage(tile, -w / 2, -h / 2, w, h);
  // edge darkening for depth
  const g = x.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, `rgba(80,60,30,${edge})`); g.addColorStop(0.06, 'rgba(80,60,30,0)');
  g.addColorStop(0.94, 'rgba(80,60,30,0)'); g.addColorStop(1, `rgba(80,60,30,${edge})`);
  x.fillStyle = g; x.fillRect(-w / 2, -h / 2, w, h);
  const g2 = x.createLinearGradient(0, -h / 2, 0, h / 2);
  g2.addColorStop(0, `rgba(80,60,30,${edge * 0.8})`); g2.addColorStop(0.05, 'rgba(80,60,30,0)');
  g2.addColorStop(0.95, 'rgba(80,60,30,0)'); g2.addColorStop(1, `rgba(80,60,30,${edge})`);
  x.fillStyle = g2; x.fillRect(-w / 2, -h / 2, w, h);
}

// soft grey "text" lines (no fake words)
function greyLines(x, x0, y0, width, count, gap, seed, thick = 16) {
  const R = rng(seed);
  x.fillStyle = 'rgba(95,88,78,0.28)';
  for (let i = 0; i < count; i++) {
    const len = width * (i === count - 1 ? 0.45 + R() * 0.3 : 0.82 + R() * 0.18);
    roundRect(x, x0, y0 + i * gap - thick / 2, len, thick, thick / 2); x.fill();
  }
}
function roundRect(x, X, Y, w, h, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r);
  x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}

// ---------------------------------------------------------------- items
function drawCard(x, it, t, s) {
  paperRect(x, S.paperCard, it.w, it.h, 0.16);
  // index-card rules: one red header line + faint blue lines
  x.fillStyle = 'rgba(190,70,60,0.45)'; x.fillRect(-it.w / 2, -it.h / 2 + 150, it.w, 5);
  x.fillStyle = 'rgba(80,110,160,0.16)';
  for (let yy = -it.h / 2 + 260; yy < it.h / 2 - 40; yy += 92) x.fillRect(-it.w / 2, yy, it.w, 3);
  // typewriter text, character by character, each strike slightly irregular
  for (const L of it.lines) {
    const n = clamp(Math.floor((t - L.t) * L.cps) + 1, 0, L.text.length);
    if (t < L.t) continue;
    x.save();
    x.font = `${L.size}px Typewriter`; x.textBaseline = 'middle';
    const tw = x.measureText(L.text).width;
    let cx = -tw / 2;
    const R = rng(L.size);
    for (let i = 0; i < L.text.length; i++) {
      const ch = L.text[i], cw = x.measureText(ch).width;
      const jitter = (R() - 0.5) * L.size * 0.025, ink = 0.82 + R() * 0.18;
      if (i < n) {
        const age = (t - L.t) - i / L.cps;
        const strike = 1 + 0.25 * (1 - easeOutCubic(age / 0.08)); // tiny impact
        x.save(); x.translate(cx + cw / 2, L.y + jitter); x.scale(strike, strike);
        x.fillStyle = `rgba(22,20,24,${ink})`; x.textAlign = 'center';
        x.fillText(ch, 0, 0); x.restore();
      }
      cx += cw;
    }
    x.restore();
  }
  // the "scratch": a fast tapered red pencil stroke under the year
  const p = easeOutCubic((t - it.scratch.t) / it.scratch.dur);
  if (p > 0) {
    const x0 = -520, y0 = 395, x1 = 560, y1 = 340;
    const n = 40, m = Math.floor(n * p);
    x.save(); x.fillStyle = 'rgba(178,24,20,0.9)';
    const top = [], bot = [];
    for (let i = 0; i <= m; i++) {
      const u = i / n, px = lerp(x0, x1, u), py = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 30;
      const th = 15 * Math.sin(Math.min(u, 0.98) * Math.PI) ** 0.6 + 1;
      top.push([px, py - th]); bot.push([px, py + th]);
    }
    x.beginPath(); top.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
    for (let i = bot.length - 1; i >= 0; i--) x.lineTo(bot[i][0], bot[i][1]);
    x.closePath(); x.fill(); x.restore();
  }
}

function drawLedger(x, it, t) {
  paperRect(x, S.paperLedger, it.w, it.h, 0.22);
  const L = -it.w / 2;
  // header band + column rule
  x.fillStyle = 'rgba(95,88,78,0.32)'; roundRect(x, L + 110, -it.h / 2 + 95, 760, 30, 15); x.fill();
  x.fillStyle = 'rgba(95,88,78,0.2)'; roundRect(x, L + 110, -it.h / 2 + 150, 520, 18, 9); x.fill();
  x.fillStyle = 'rgba(150,60,50,0.28)'; x.fillRect(L + 250, -it.h / 2 + 230, 4, it.h - 300);
  x.fillStyle = 'rgba(60,80,120,0.12)';
  for (let yy = -it.h / 2 + 230; yy < it.h / 2 - 60; yy += 62) x.fillRect(L + 40, yy, it.w - 80, 3);
  it.rows.forEach((r, i) => {
    x.fillStyle = 'rgba(95,88,78,0.28)'; roundRect(x, L + 110, r.y - 200, 110, 16, 8); x.fill(); // "date"
    greyLines(x, L + 300, r.y + 160, it.w - 420, 2, 52, 90 + i, 14);
    const p = smooth((t - r.t) / r.dur);
    drawTextReveal(x, r.text, '270px Hand', L + 300, r.y - 25, p, 'rgba(26,28,52,0.94)', 'left');
  });
}

function drawDish(x, it, t, s) {
  const R = it.r;
  x.save();
  // agar
  const g = x.createRadialGradient(-120, -140, 40, 0, 0, R);
  g.addColorStop(0, 'rgba(226,196,130,1)'); g.addColorStop(0.8, 'rgba(196,158,92,1)'); g.addColorStop(1, 'rgba(160,122,66,1)');
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, R - 30, 0, Math.PI * 2); x.fill();
  // colonies
  const grow = clamp((t - it.grow[0]) / (it.grow[1] - it.grow[0]));
  const visible = Math.pow(grow, 1.8); // exponential-looking growth
  for (const c of it.colonies) {
    if (c.order > visible) continue;
    const age = (visible - c.order) * (it.grow[1] - it.grow[0]) * 1.8;
    const rr = c.r * easeOutCubic(age / 0.7);
    if (rr < 0.5) continue;
    const cg = x.createRadialGradient(c.x - rr * 0.3, c.y - rr * 0.3, rr * 0.1, c.x, c.y, rr);
    const l = 236 + c.tone * 14;
    cg.addColorStop(0, `rgba(${l},${l - 8},${l - 40},1)`); cg.addColorStop(1, `rgba(${l - 40},${l - 52},${l - 95},1)`);
    x.fillStyle = cg; x.beginPath(); x.arc(c.x, c.y, rr, 0, Math.PI * 2); x.fill();
  }
  // glass rim + reflections
  x.lineWidth = 34; x.strokeStyle = 'rgba(235,240,240,0.35)'; x.beginPath(); x.arc(0, 0, R - 17, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.arc(0, 0, R - 2, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 26; x.strokeStyle = 'rgba(255,255,255,0.28)'; x.lineCap = 'round';
  x.beginPath(); x.arc(0, 0, R - 70, -2.6, -1.7); x.stroke();
  x.lineWidth = 12; x.beginPath(); x.arc(0, 0, R - 70, 0.6, 0.95); x.stroke();
  x.restore();
  const c = it.circle;
  drawCircle(x, c.cx, c.cy, c.rx, c.ry, easeInOut((t - c.t) / c.dur), 0.4, s);
}

function drawPrint(x, it, t, s) {
  paperRect(x, S.paperPhoto, it.w, it.h, 0.12);
  const ix = -it.w / 2 + PRINT_B.side, iy = -it.h / 2 + PRINT_B.top;
  x.drawImage(it.img, ix, iy, it.imgW, it.imgH);
  // subtle print sheen / age: warm multiply + inner edge shading
  x.save();
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = 'rgba(248,236,214,1)'; x.fillRect(ix, iy, it.imgW, it.imgH);
  x.restore();
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 3; x.strokeRect(ix, iy, it.imgW, it.imgH);
  if (it.caption) {
    const c = it.caption;
    const p = smooth((t - c.t) / c.dur);
    drawTextReveal(x, c.text, `${c.size}px Hand`, 0, it.h / 2 - PRINT_B.bottom / 2 + 10, p, 'rgba(24,26,44,0.93)', 'center', it.w - 170);
  }
  if (it.circle) {
    const c = it.circle;
    const cx = ix + c.u * it.imgW, cy = iy + c.v * it.imgH;
    drawCircle(x, cx, cy, c.rx, c.ry, easeInOut((t - c.t) / c.dur), 1.1, s);
  }
}

// ---------------------------------------------------------------- frame rendering
function drawScene(x, t, cam) {
  const s = W / cam.w;
  x.save();
  x.fillStyle = '#120b07'; x.fillRect(0, 0, W, H);
  x.translate(W / 2, H / 2); x.scale(s, s); x.rotate(-cam.r); x.translate(-cam.x, -cam.y);

  // desk
  x.drawImage(S.wood, WOOD.x0, WOOD.y0, WOOD.x1 - WOOD.x0, WOOD.y1 - WOOD.y0);

  // wide-shot factor: when far out, unfocused items dim less (so the path reads)
  const wide = clamp((cam.w - 3500) / 6000);
  for (const it of S.items) {
    if (t < it.arrive) continue;
    const a = easeOutCubic((t - it.arrive) / 0.85);
    const lift = 1 - a;
    x.save();
    x.translate(it.cx - 90 * lift, it.cy - 140 * lift);
    x.rotate(it.rot + 5 * DEG * lift);
    const sc = 1 + 0.12 * lift; x.scale(sc, sc);
    x.globalAlpha = clamp((t - it.arrive) / 0.12);
    // contact shadow
    x.save();
    x.shadowColor = `rgba(0,0,0,${0.62 - 0.2 * lift})`;
    x.shadowBlur = (26 + 120 * lift) * s * sc;
    x.shadowOffsetX = (10 + 70 * lift) * s; x.shadowOffsetY = (16 + 110 * lift) * s;
    x.fillStyle = '#000';
    if (it.kind === 'dish') { x.beginPath(); x.arc(0, 0, it.r, 0, Math.PI * 2); x.fill(); }
    else x.fillRect(-it.w / 2, -it.h / 2, it.w, it.h);
    x.restore();
    if (it.kind === 'card') drawCard(x, it, t, s);
    else if (it.kind === 'ledger') drawLedger(x, it, t);
    else if (it.kind === 'dish') drawDish(x, it, t, s);
    else drawPrint(x, it, t, s);
    // dim everything that is not the protagonist
    const f = focusLevel(it, t);
    const dim = (1 - f) * lerp(0.62, 0.3, wide);
    if (dim > 0.002) {
      x.fillStyle = `rgba(8,5,3,${dim})`;
      if (it.kind === 'dish') { x.beginPath(); x.arc(0, 0, it.r + 2, 0, Math.PI * 2); x.fill(); }
      else x.fillRect(-it.w / 2 - 2, -it.h / 2 - 2, it.w + 4, it.h + 4);
    }
    x.restore();
  }
  x.restore();

  // warm lamp pool from upper-left, darker desk edges (screen space)
  const lamp = x.createRadialGradient(W * 0.42, H * 0.38, H * 0.1, W * 0.5, H * 0.5, W * 0.62);
  lamp.addColorStop(0, 'rgba(255,200,140,0.10)'); lamp.addColorStop(0.55, 'rgba(255,190,120,0)'); lamp.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'soft-light'; x.fillStyle = lamp; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
}

let BUF = {};
function canvasPair(name, w = W, h = H) {
  if (!BUF[name]) { const c = createCanvas(w, h); BUF[name] = { c, x: c.getContext('2d') }; }
  return BUF[name];
}

function renderFrame(t) {
  const out = canvasPair('out');
  // motion blur: estimate screen-space motion over a 180° shutter and supersample in time
  const dt = 0.5 / FPS;
  const c0 = camAt(t - dt / 2), c1 = camAt(t + dt / 2);
  const s = W / c0.w;
  const move = Math.hypot(c1.x - c0.x, c1.y - c0.y) * s + Math.abs(Math.log(c1.w / c0.w)) * W * 0.5;
  const n = clamp(Math.ceil(move / (W / 900)), 1, 10);
  if (n === 1) drawScene(out.x, t, camAt(t));
  else {
    const tmp = canvasPair('tmp');
    for (let i = 0; i < n; i++) {
      const ts = t - dt / 2 + dt * (i + 0.5) / n;
      drawScene(tmp.x, ts, camAt(ts));
      out.x.globalAlpha = 1 / (i + 1);
      out.x.drawImage(tmp.c, 0, 0);
    }
    out.x.globalAlpha = 1;
  }
  post(out.x, out.c, t);
  return out;
}

function post(x, c, t) {
  // soft glow (bloom on highlights)
  const sm = canvasPair('bloom', Math.round(W / 8), Math.round(H / 8));
  sm.x.clearRect(0, 0, sm.c.width, sm.c.height);
  sm.x.filter = `brightness(0.75) contrast(2.2) blur(${Math.max(2, W / 640)}px)`;
  sm.x.drawImage(c, 0, 0, sm.c.width, sm.c.height);
  sm.x.filter = 'none';
  x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = 0.28;
  x.drawImage(sm.c, 0, 0, W, H); x.restore();

  // vignette
  x.save(); x.translate(W / 2, H / 2); x.scale(1, H / W * 1.55);
  const v = x.createRadialGradient(0, 0, W * 0.22, 0, 0, W * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.65, 'rgba(0,0,0,0.28)'); v.addColorStop(1, 'rgba(0,0,0,0.78)');
  x.fillStyle = v; x.fillRect(-W, -W, 2 * W, 2 * W); x.restore();

  // film grain (changes every frame)
  const fi = Math.round(t * FPS);
  const tile = S.grain[fi % S.grain.length];
  const ts = 512 * Math.max(1, W / 1920) * 1.2;
  const R = rng(fi * 7919 + 1);
  const ox = -R() * ts, oy = -R() * ts;
  x.save(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.16;
  for (let yy = oy; yy < H; yy += ts) for (let xx = ox; xx < W; xx += ts) x.drawImage(tile, xx, yy, ts, ts);
  x.restore();

  // fade in from black
  const fade = 1 - smooth(t / 0.9);
  if (fade > 0) { x.fillStyle = `rgba(0,0,0,${fade})`; x.fillRect(0, 0, W, H); }
}

// ---------------------------------------------------------------- main
(async () => {
  await setup();
  if (ARGS.includes('--stills')) {
    const times = arg('--stills').split(',').map(Number);
    const dir = path.join(__dirname, 'out', 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const t of times) {
      const o = renderFrame(t);
      fs.writeFileSync(path.join(dir, `t${t.toFixed(2).padStart(5, '0')}.jpg`), await o.c.encode('jpeg', 88));
    }
    return;
  }
  if (ARGS.includes('--campath')) {
    for (let t = 0; t <= DURATION; t += 1 / FPS) {
      const c0 = camAt(t), c1 = camAt(t + 1 / FPS);
      const sp = Math.hypot(c1.x - c0.x, c1.y - c0.y) / c0.w * FPS; // view-widths per second
      const zs = Math.log(c1.w / c0.w) * FPS;
      console.log(t.toFixed(3), sp.toFixed(4), zs.toFixed(4));
    }
    return;
  }
  if (ARGS.includes('--video')) {
    const outDir = path.join(__dirname, 'out'); fs.mkdirSync(outDir, { recursive: true });
    const frames = Math.ceil(DURATION * FPS);
    const from = parseInt(arg('--from', '0')), to = parseInt(arg('--to', String(frames)));
    const file = arg('--out', path.join(outDir, 'video_noaudio.mp4'));
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-tune', 'grain', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = from; f < to; f++) {
      const o = renderFrame(f / FPS);
      const data = o.x.getImageData(0, 0, W, H).data;
      if (!ff.stdin.write(Buffer.from(data.buffer, data.byteOffset, data.byteLength))) await new Promise((r) => ff.stdin.once('drain', r));
      if (f % 30 === 0) console.error(`frame ${f}/${to}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  }
})();
