import data from './data.json';
import cuesRaw from './cues.json';

export const FPS = 30;
export const TOTAL_S: number = (data as any).total;
export const TOTAL = Math.ceil(TOTAL_S * FPS);

export type Word = {w: string; t0: number; t1: number; b: number; s: number};
export type Line = {b: number; w0: number; w1: number; t0: number; t1: number; text: string; tEndVoice: number; scene: number; ontext: string; edit: string; act: string};
export const WORDS: Word[] = (data as any).words;
export const LINES: Line[] = (data as any).lines;

export const LEAD = 0.12; // the picture cuts a little before the voice
export const sceneStart = (i: number) => (i === 0 ? 0 : LINES[i].t0 - LEAD);
export const sceneEnd = (i: number) => (i + 1 < LINES.length ? sceneStart(i + 1) : TOTAL_S);
export const sceneAt = (t: number) => {
  let lo = 0, hi = LINES.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (sceneStart(m) <= t) lo = m; else hi = m - 1;
  }
  return lo;
};

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

// time (global seconds) of the first word in scene line `si` that starts with needle ("needle#2" = 2nd match)
export const wordTime = (si: number, needle: string): number => {
  const L = LINES[si];
  if (needle === 'start') return sceneStart(si);
  if (needle === 'end') return L.tEndVoice;
  let [nd, occ] = needle.split('#');
  const k = occ ? parseInt(occ, 10) : 1;
  const n = norm(nd);
  let c = 0;
  for (let i = L.w0; i <= L.w1; i++) {
    if (norm(WORDS[i].w).startsWith(n)) {
      c++;
      if (c === k) return WORDS[i].t0;
    }
  }
  throw new Error(`word "${needle}" not found in scene ${si + 1}: ${L.text}`);
};

// ---- easing
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => {x = clamp(x); return x * x * (3 - 2 * x);};
export const easeInOut = (x: number) => {x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;};
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeIn = (x: number) => Math.pow(clamp(x), 3);
// speed ramp "hero": quick start, slow middle, quick end
export const hero = (x: number, a = 0.7) => {x = clamp(x); return x + (a * Math.sin(2 * Math.PI * x)) / (2 * Math.PI);};
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export type V3 = [number, number, number];
export const lerp3 = (a: V3, b: V3, x: number): V3 => [lerp(a[0], b[0], x), lerp(a[1], b[1], x), lerp(a[2], b[2], x)];
export const spring = (x: number) => {
  // 0..1 -> overshooting pop (for text)
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-6 * x) * Math.cos(9 * x);
};

// ---- per-scene context
export type Ctx = {
  frame: number;
  t: number; // global seconds
  si: number; // scene index (0-based)
  t0: number; // scene start (global)
  dur: number;
  lt: number; // local seconds
  p: number; // 0..1 progress in scene
  W: (needle: string) => number; // global time of word
  at: (needle: string, d?: number, off?: number) => number; // smooth 0..1 from word time over d seconds
  since: (needle: string) => number; // seconds since word (negative before)
};
export const makeCtx = (frame: number, siOverride?: number): Ctx => {
  const t = frame / FPS;
  const si = siOverride ?? sceneAt(t);
  const t0 = sceneStart(si), t1 = sceneEnd(si);
  const W = (n: string) => wordTime(si, n);
  return {
    frame, t, si, t0, dur: t1 - t0, lt: t - t0, p: clamp((t - t0) / (t1 - t0)),
    W,
    at: (n, d = 0.6, off = 0) => smooth((t - W(n) - off) / d),
    since: (n) => t - W(n),
  };
};

// ---- cues (sync events shared with the audio mix)
export type Cue = {s: number; w?: string; dt?: number; k: string; a?: number; d?: number};
export const CUES: (Cue & {t: number})[] = (cuesRaw as Cue[]).map((c) => {
  const si = c.s - 1;
  const base = c.w ? wordTime(si, c.w) : sceneStart(si);
  return {...c, t: base + (c.dt ?? 0)};
});

// deterministic random
export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
