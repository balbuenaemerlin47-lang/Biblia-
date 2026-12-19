// Todo lo que pasa en la prueba sale de aquí: tiempo real (t), tiempo del mundo (W),
// acciones del personaje, caras, cámara y subtítulos.
export const FPS = 30;
export const DUR_S = 14;
export const DURATION = DUR_S * FPS;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const smoother = (x: number) => { const c = clamp(x); return c * c * c * (c * (c * 6 - 15) + 10); };
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

// ---------- Reloj del mundo ----------
// [inicio en segundos reales, velocidad del mundo]
export const T_FREEZE = 2.4;
export const T_REW = 7.6;
export const T_REW_END = 8.6;
export const T_RESUME = 9.4;
// Cada tramo: [inicio (s reales), velocidad del mundo, rampa en s (0 = de golpe), palabra del marcador]
// Velocidades del video original: 1 normal · 0.6 lento · 0 PARADO · negativo ATRÁS · 0.015 DESLIZA.
export type Label = 'CORRE' | 'PARADO' | 'ATRÁS' | 'DESLIZA';
const SEG: [number, number, number, Label][] = [
  [0, 1, 0, 'CORRE'],
  [1.6, 0.45, 0.15, 'CORRE'],
  [T_FREEZE, 0, 0, 'PARADO'],
  [T_REW, -0.65, 0.15, 'ATRÁS'],
  [T_REW_END, 0, 0.15, 'PARADO'],
  [T_RESUME, 1, 0, 'CORRE'],
];
function speedAt(t: number) {
  let s = SEG[0][1];
  for (let i = 1; i < SEG.length; i++) {
    const [ts, v, r] = SEG[i];
    const prev = SEG[i - 1][1];
    if (t >= ts) s = prev + (v - prev) * clamp((t - ts) / Math.max(r, 0.0001));
  }
  return s;
}
const STEP = 1 / 600;
const TABLE: number[] = (() => {
  const out = [0];
  let w = 0;
  for (let i = 1; i <= (DUR_S + 1) / STEP; i++) { w += speedAt((i - 0.5) * STEP) * STEP; out.push(w); }
  return out;
})();
export function worldTime(t: number) {
  const i = Math.max(0, t / STEP);
  const a = Math.floor(i);
  const f = i - a;
  return TABLE[Math.min(a, TABLE.length - 1)] * (1 - f) + TABLE[Math.min(a + 1, TABLE.length - 1)] * f;
}
export function clockState(t: number): Label {
  let l: Label = SEG[0][3];
  for (const sg of SEG) if (t >= sg[0]) l = sg[3];
  return l;
}
// Gravedad apagada: [inicio, fin] en s reales. Los objetos marcados como "flotan" suben y giran despacio.
export const FLOATS: [number, number][] = [];
export function floatLift(t: number) {
  let up = 0;
  for (const [a, b] of FLOATS) up += Math.max(0, Math.min(t, b) - a) ** 1.6 * 0.35 * (t > b ? 1 - ramp(t, b, b + 0.6) : 1);
  return up;
}
// Contadores grandes (número amarillo que sube y frena al final): [inicio, fin, desde, hasta, letrero]
export const COUNTERS: [number, number, number, number, string][] = [];
// saturación del mundo (1 color, bajo = gris)
export function worldSat(t: number) {
  const down = ramp(t, T_FREEZE, T_FREEZE + 0.22);
  const up = ramp(t, T_RESUME, T_RESUME + 0.12);
  return 1 - 0.88 * down * (1 - up);
}

// ---------- Maceta ----------
export const POT_X = 0;
export const POT_Z = 0.32;
export const POT_Y0 = 8.05;
export const POT_DROP_W = 1.0;
export const POT_BOTTOM = 0.16;
export const W_IMPACT = POT_DROP_W + Math.sqrt((POT_Y0 - POT_BOTTOM) / 4.9);
export function potY(w: number) {
  if (w < POT_DROP_W) return POT_Y0;
  return POT_Y0 - 4.9 * (w - POT_DROP_W) ** 2;
}
// tiempo real del impacto (después de reanudar)
export const T_IMPACT = (() => { for (let t = T_RESUME; t < DUR_S; t += 1 / 600) if (worldTime(t) >= W_IMPACT) return t; return DUR_S; })();

// ---------- Personaje (vive en tiempo real) ----------
export const WALK_SPEED = 1.3;
// Las piernas avanzan exactamente lo que avanza el cuerpo (fase del paso = distancia / velocidad),
// así el pie apoyado no patina; y se para en la fase del paso que más se parece a la pose quieta.
const WALK_CYCLE = 1.3333;
const STOP_PHASE = 0.5;
const Z_STOP = 0.3;
const DEC1 = 0.6; // frenado al congelarse el tiempo
export const SIDE_X = WALK_CYCLE * WALK_SPEED; // un ciclo completo de pasos
const S_ACC = 5.65, ACC = 0.35, DEC2 = 0.6;
const S_CRUISE = (SIDE_X / WALK_SPEED) - ACC / 2 - DEC2 / 2;
const S_END = S_ACC + ACC + S_CRUISE + DEC2;
export const T_STOP1 = T_FREEZE + DEC1;
export const T_STOP2 = S_END;
function integ(v: (t: number) => number, t: number, t0: number) {
  // integral numérica de la velocidad entre t0 y t
  const n = Math.max(1, Math.ceil(Math.abs(t - t0) * 240));
  let s = 0; const h = (t - t0) / n;
  for (let i = 0; i < n; i++) s += v(t0 + (i + 0.5) * h) * h;
  return s;
}
const v1 = (t: number) => (t < T_FREEZE ? WALK_SPEED : WALK_SPEED * (1 - smooth((t - T_FREEZE) / DEC1)));
const v2 = (t: number) => WALK_SPEED * Math.min(smooth((t - S_ACC) / ACC), 1 - smooth((t - (S_ACC + ACC + S_CRUISE)) / DEC2));
const D1 = integ(v1, T_STOP1, T_FREEZE); // distancia del frenado
// Paso al costado en curva suave (sin giros en el sitio, que hacen patinar los pies):
// el rumbo va de 0 a ~70° y vuelve a 0, así termina mirando otra vez a la cámara.
const ARC_MAX = 0.85;
const ARC_N = 400;
const ARC: {x: number; z: number}[] = (() => {
  const out = [{x: 0, z: 0}]; let x = 0, z = 0;
  for (let i = 1; i <= ARC_N; i++) {
    const sm = ((i - 0.5) / ARC_N);
    const hd = ARC_MAX * Math.sin(Math.PI * sm) ** 2;
    const ds = SIDE_X / ARC_N;
    x += Math.sin(hd) * ds; z += Math.cos(hd) * ds;
    out.push({x, z});
  }
  return out;
})();
export const ARC_END = ARC[ARC_N];
function arcAt(sd: number) {
  const f = Math.min(ARC_N, Math.max(0, (sd / SIDE_X) * ARC_N));
  const i = Math.min(ARC_N - 1, Math.floor(f)), k = f - i;
  return {x: ARC[i].x + (ARC[i + 1].x - ARC[i].x) * k, z: ARC[i].z + (ARC[i + 1].z - ARC[i].z) * k, yaw: ARC_MAX * Math.sin(Math.PI * Math.min(1, Math.max(0, sd / SIDE_X))) ** 2};
}
function arcDist(t: number) { return t < S_ACC ? 0 : integ(v2, Math.min(t, S_END), S_ACC); }
export function charPos(t: number): {x: number; z: number; yaw: number} {
  if (t < S_ACC) {
    const z = t < T_FREEZE ? Z_STOP - D1 - WALK_SPEED * (T_FREEZE - t) : Z_STOP - D1 + integ(v1, Math.min(t, T_STOP1), T_FREEZE);
    return {x: 0, z, yaw: 0};
  }
  const a = arcAt(arcDist(t));
  return {x: a.x, z: Z_STOP + a.z, yaw: a.yaw};
}
function walkPhase1(t: number) { return STOP_PHASE + (charPos(t).z - Z_STOP) / WALK_SPEED; }
function walkPhase2(t: number) { return STOP_PHASE + arcDist(t) / WALK_SPEED; }

export type Clip = 'Walk' | 'Idle' | 'Wave' | 'Interact';
type Act = {clip: Clip; a: number; b: number; fi: number; fo: number; t0?: number; rate?: number; phase?: (t: number) => number};
export const ACTS: Act[] = [
  {clip: 'Walk', a: -1, b: T_STOP1 - 0.2, fi: 0.01, fo: 0.35, phase: walkPhase1},
  {clip: 'Idle', a: T_STOP1 - 0.2, b: 5.35, fi: 0.35, fo: 0.3},
  {clip: 'Walk', a: 5.35, b: T_STOP2 - 0.15, fi: 0.3, fo: 0.35, phase: walkPhase2},
  {clip: 'Idle', a: T_STOP2 - 0.2, b: 10.75, fi: 0.35, fo: 0.3},
  {clip: 'Wave', a: 10.7, b: 13.35, fi: 0.3, fo: 0.35, t0: 10.7},
  {clip: 'Idle', a: 13.2, b: 99, fi: 0.35, fo: 0.01},
];
export function actWeights(t: number) {
  const out: {clip: Clip; w: number; time: number}[] = [];
  for (const a of ACTS) {
    const w = Math.min(clamp((t - a.a) / a.fi), clamp((a.b + a.fo - t) / a.fo));
    if (w <= 0) continue;
    let time = a.phase ? a.phase(t) : (t - (a.t0 ?? 0)) * (a.rate ?? 1);
    // el saludo no se repite desde cero (bajaría el brazo): va y vuelve en la parte de agitar la mano
    if (a.clip === 'Wave' && time > 1.4) { const k = (time - 1.4) % 1.6; time = k < 0.8 ? 1.4 - k : 0.6 + (k - 0.8); }
    out.push({clip: a.clip, w: smooth(w), time});
  }
  const sum = out.reduce((s, o) => s + o.w, 0) || 1;
  out.forEach((o) => (o.w /= sum));
  return out;
}
// cuánto mira hacia arriba (radianes) y hacia la cámara (giro)
export function headLook(t: number) {
  const up = 0.42 * (ramp(t, 2.75, 3.2) - ramp(t, 4.2, 4.6)) + 0.38 * (ramp(t, 7.45, 7.8) - ramp(t, 8.7, 9.0)) + 0.4 * (ramp(t, 9.5, 9.75) - ramp(t, T_IMPACT, T_IMPACT + 0.3));
  const turn = -0.35 * (ramp(t, 9.45, 9.8) - ramp(t, T_IMPACT + 0.1, T_IMPACT + 0.5));
  return {up, turn};
}

// ---------- Caras ----------
export type Eyes = 'dot' | 'wide' | 'smug' | 'happy' | 'closed';
export type Mouth = 'smile' | 'o' | 'smirk' | 'grin' | 'flat';
export function face(t: number): {eyes: Eyes; mouth: Mouth; talk: number; pupil: [number, number]} {
  let eyes: Eyes = 'dot', mouth: Mouth = 'smile', talk = 0, pupil: [number, number] = [0, 0];
  const blink = [1.2, 5.0, 7.1, 9.1, 12.9].some((b) => t > b && t < b + 0.12);
  if (t >= T_FREEZE && t < 4.3) { eyes = 'wide'; mouth = 'o'; pupil = [0, t > 2.85 ? -1 : 0]; }
  else if (t >= 4.3 && t < 5.6) { eyes = 'smug'; mouth = 'smirk'; talk = t > 4.45 && t < 5.45 ? 1 : 0; }
  else if (t >= 5.6 && t < 7.3) { eyes = 'dot'; mouth = 'smile'; }
  else if (t >= 7.3 && t < 9.4) { eyes = 'smug'; mouth = 'smirk'; pupil = [0, t < 8.8 ? -0.8 : 0]; talk = t > 7.65 && t < 8.75 ? 1 : 0; }
  else if (t >= 9.4 && t < T_IMPACT) { eyes = 'dot'; mouth = 'flat'; pupil = [0.5, -0.8]; }
  else if (t >= T_IMPACT && t < T_IMPACT + 0.45) { eyes = 'wide'; mouth = 'o'; }
  else if (t >= T_IMPACT + 0.45) { eyes = 'happy'; mouth = 'grin'; talk = t > 11.05 && t < 12.4 ? 1 : 0; }
  else if (t > 0.2 && t < 2.3) { talk = 1; }
  if (blink && eyes !== 'happy') eyes = 'closed';
  return {eyes, mouth, talk, pupil};
}

// ---------- Subtítulos (palabra por palabra; *palabra* = amarilla) ----------
export const CAPTIONS: {t: number; words: [string, number][]}[] = [
  {t: 0.2, words: [['Iba', 0.2], ['tranquilo', 0.45], ['al', 0.95], ['*trabajo...*', 1.1]]},
  {t: 2.45, words: [['¡Un', 2.45], ['*momento!*', 2.62]]},
  {t: 3.3, words: [['¿Una', 3.35], ['*maceta?*', 3.6]]},
  {t: 4.5, words: [['¿En', 4.5], ['*serio?*', 4.7]]},
  {t: 5.65, words: [['Mejor', 5.65], ['me', 5.95], ['*muevo.*', 6.1]]},
  {t: 7.6, words: [['Y', 7.62], ['la', 7.75], ['*rebobino*', 7.9]]},
  {t: 8.5, words: [['un', 8.5], ['*poquito.*', 8.65]]},
  {t: 9.45, words: [['Ahora', 9.45], ['*sí.*', 9.8]]},
  {t: 11.0, words: [['Hoy', 11.0], ['no,', 11.25], ['*maceta.*', 11.55]]},
];
export const CAPTION_END = 13.4;
