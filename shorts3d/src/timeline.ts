// Todo lo que pasa en la prueba sale de aquí: tiempo real (t), tiempo del mundo (W),
// acciones del personaje, caras, cámara y subtítulos.
export const FPS = 30;
export const DUR_S = 10;
export const DURATION = DUR_S * FPS;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const smoother = (x: number) => { const c = clamp(x); return c * c * c * (c * (c * 6 - 15) + 10); };
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

// ---------- Reloj del mundo ----------
// [inicio en segundos reales, velocidad del mundo]
export const T_FREEZE = 2.0;
export const T_REW = 7.0;
export const T_REW_END = 7.9;
export const T_RESUME = 8.55;
// Cada tramo: [inicio (s reales), velocidad del mundo, rampa en s (0 = de golpe), palabra del marcador]
// Velocidades del video original: 1 normal · 0.6 lento · 0 PARADO · negativo ATRÁS · 0.015 DESLIZA.
export type Label = 'CORRE' | 'PARADO' | 'ATRÁS' | 'DESLIZA';
const SEG: [number, number, number, Label][] = [
  [0, 1, 0, 'CORRE'],
  [1.55, 0.4, 0.12, 'CORRE'],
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
// el mundo sigue a todo color cuando se congela (como en el video de referencia)
export function worldSat(_t: number) { return 1; }

// ---------- Explosión ----------
// El tanque dispara en W_FIRE, el proyectil vuela y revienta en W_EXP detrás del personaje.
export const EXP = {x: -1.9, z: -5.6};
export const TANK = {x: -5.5, z: -15};
export const W_FIRE = 0.95;
export const W_EXP = 1.38;
// tiempo real de la segunda explosión (después de reanudar)
export const T_IMPACT = (() => { for (let t = T_RESUME; t < DUR_S; t += 1 / 600) if (worldTime(t) >= W_EXP) return t; return DUR_S; })();

// ---------- Personaje (vive en tiempo real) ----------
export const WALK_SPEED = 1.3;
// Las piernas avanzan exactamente lo que avanza el cuerpo (fase del paso = distancia / velocidad),
// así el pie apoyado no patina; y se para en la fase del paso que más se parece a la pose quieta.
const WALK_CYCLE = 1.3333;
const STOP_PHASE = 0.5;
const Z_STOP = 0.3;
const DEC1 = 0.6; // frenado al congelarse el tiempo
export const SIDE_X = WALK_CYCLE * WALK_SPEED; // un ciclo completo de pasos
const S_ACC = 4.7, ACC = 0.35, DEC2 = 0.6;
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

export type Clip = 'Walk' | 'Idle' | 'Wave' | 'Interact' | 'Run';
type Act = {clip: Clip; a: number; b: number; fi: number; fo: number; t0?: number; rate?: number; phase?: (t: number) => number};
export const ACTS: Act[] = [
  {clip: 'Walk', a: -1, b: T_STOP1 - 0.2, fi: 0.01, fo: 0.35, phase: walkPhase1},
  {clip: 'Idle', a: T_STOP1 - 0.2, b: S_ACC - 0.3, fi: 0.35, fo: 0.3},
  {clip: 'Walk', a: S_ACC - 0.3, b: T_STOP2 - 0.15, fi: 0.3, fo: 0.35, phase: walkPhase2},
  {clip: 'Idle', a: T_STOP2 - 0.2, b: 99, fi: 0.35, fo: 0.01},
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
// ---------- Gestos de brazos (encima de cualquier movimiento) ----------
// Como en la referencia: un gesto nuevo cada 1–1,5 s y nunca del todo quietos.
// lift = abrir hacia el costado, fwd = levantar hacia delante, twist = girar el brazo, bend = doblar el codo.
export type Arm = {lift: number; fwd: number; twist: number; bend: number};
const A = (lift: number, fwd: number, bend: number, twist = 0): Arm => ({lift, fwd, twist, bend});
const REST = A(0.08, 0.05, 0.25), OPEN = A(0.55, 0.55, 0.95, 0.3), SMALL = A(0.3, 0.35, 0.7, 0.2);
const UP = A(1.2, 0.7, 1.5, 0.2), STOP = A(0.25, 1.35, 0.35, 0.6), HIP = A(0.75, -0.25, 1.85, -0.4);
const BACK = A(1.0, 0.15, 1.75, 0.9), POINT = A(0.12, 1.25, 0.15, 0.2), SHRUG = A(0.7, 0.45, 1.35, 0.6);
// [tiempo, izquierdo, derecho]
const GEST: [number, Arm, Arm][] = [
  [0, REST, SMALL], [0.45, SMALL, OPEN], [0.95, OPEN, SMALL], [1.4, UP, UP],
  [T_FREEZE, STOP, STOP], [2.55, HIP, BACK], [3.35, SHRUG, SHRUG], [3.95, REST, POINT], [4.55, SMALL, OPEN],
  [5.3, OPEN, SMALL], [6.15, SMALL, OPEN], [6.6, HIP, A(0.35, 1.0, 1.2, 0.5)], [7.9, HIP, HIP], [8.4, SMALL, SMALL],
  [8.7, UP, UP], [9.25, SHRUG, SHRUG],
];
const backOut = (x: number) => { const c = clamp(x), k = 2.6; return 1 + (k + 1) * (c - 1) ** 3 + k * (c - 1) ** 2; };
export function armGesture(t: number): {L: Arm; R: Arm} {
  const pick = (side: 1 | 2): Arm => {
    let i = 0;
    while (i < GEST.length - 1 && t >= GEST[i + 1][0]) i++;
    const from = i > 0 ? GEST[i - 1][side] : GEST[0][side], to = GEST[i][side];
    const u = i > 0 ? backOut((t - GEST[i][0]) / 0.18) : 1; // pose a pose: llega en ~5 cuadros, se pasa y se asienta
    const o: any = {};
    for (const k of ['lift', 'fwd', 'twist', 'bend'] as const) o[k] = from[k] + (to[k] - from[k]) * u;
    // vida: nunca quietos del todo
    const ph = side === 1 ? 0 : 1.7;
    o.lift += 0.07 * Math.sin(t * 2.3 + ph); o.fwd += 0.06 * Math.sin(t * 1.9 + ph * 2); o.bend += 0.1 * Math.sin(t * 2.7 + ph);
    // rebobinar: la mano derecha da vueltas como una manivela
    if (side === 2 && t > T_REW && t < T_REW_END + 0.2) { const k = ramp(t, T_REW, T_REW + 0.2) * (1 - ramp(t, T_REW_END, T_REW_END + 0.2)); o.fwd += 0.35 * k * Math.sin(t * 14); o.lift += 0.3 * k * Math.cos(t * 14); }
    return o;
  };
  return {L: pick(1), R: pick(2)};
}
// cabeza: mirar arriba, girar (positivo = hacia su izquierda) e inclinar
export function headLook(t: number) {
  const up = 0.25 * (ramp(t, 1.4, 1.6) - ramp(t, 2.0, 2.3)) - 0.1 * (ramp(t, 3.9, 4.1) - ramp(t, 4.5, 4.8)) + 0.2 * (ramp(t, 8.65, 8.8) - ramp(t, 9.3, 9.6));
  const turn = -0.75 * (ramp(t, 1.42, 1.62) - ramp(t, 1.95, 2.2)) - 0.65 * (ramp(t, 2.55, 2.8) - ramp(t, 3.25, 3.5)) - 0.6 * (ramp(t, 7.0, 7.2) - ramp(t, 7.8, 8.0)) - 0.8 * (ramp(t, 8.7, 8.85) - ramp(t, 9.2, 9.45));
  const tilt = 0.13 * Math.sin(t * 2.1) + 0.06 * Math.sin(t * 3.7 + 1);
  return {up, turn, tilt};
}

// ---------- Caras ----------
export type Eyes = 'dot' | 'wide' | 'smug' | 'happy' | 'closed';
export type Mouth = 'smile' | 'o' | 'smirk' | 'grin' | 'flat' | 'yell' | 'frown';
export function face(t: number): {eyes: Eyes; mouth: Mouth; talk: number; pupil: [number, number]} {
  let eyes: Eyes = 'dot', mouth: Mouth = 'smile', talk = 0, pupil: [number, number] = [0, 0];
  const blink = [0.9, 3.1, 5.0, 6.7, 8.2, 9.7].some((b) => t > b && t < b + 0.12);
  const talking = (a: number, b: number) => t > a && t < b;
  if (t < 1.4) { talk = talking(0.2, 1.2) ? 1 : 0; }
  else if (t < T_FREEZE) { eyes = 'wide'; mouth = 'o'; pupil = [-0.8, 0]; }
  else if (t < 2.55) { eyes = 'smug'; mouth = 'smirk'; talk = talking(2.05, 2.45) ? 1 : 0; }
  else if (t < 4.6) { eyes = t < 3.35 ? 'dot' : 'smug'; mouth = t < 3.35 ? 'grin' : 'smirk'; pupil = t < 3.3 ? [-0.7, 0] : [0, 0]; talk = talking(2.75, 3.3) || talking(3.95, 4.5) ? 1 : 0; }
  else if (t < 6.6) { eyes = 'happy'; mouth = 'grin'; talk = talking(5.4, 6.3) ? 1 : 0; }
  else if (t < T_RESUME) { eyes = 'smug'; mouth = 'smirk'; pupil = t > 7.0 && t < 7.9 ? [-0.8, 0] : [0, 0]; talk = talking(6.95, 7.8) ? 1 : 0; }
  else if (t < T_IMPACT + 0.1) { eyes = 'dot'; mouth = 'flat'; }
  else { eyes = 'wide'; mouth = 'o'; talk = talking(T_IMPACT + 0.25, T_IMPACT + 0.7) ? 1 : 0; }
  if (blink && eyes !== 'happy') eyes = 'closed';
  return {eyes, mouth, talk, pupil};
}

// ---------- Subtítulos (palabra por palabra; *palabra* = amarilla) ----------
export const CAPTIONS: {t: number; words: [string, number][]}[] = [
  {t: 0.2, words: [['Iba', 0.2], ['*tranquilo...*', 0.42]]},
  {t: 1.4, words: [['*¡BUM!*', 1.42]]},
  {t: 2.02, words: [['*¡QUIETO!*', 2.02]]},
  {t: 2.7, words: [['Pausé', 2.75], ['la', 3.0], ['*explosión.*', 3.1]]},
  {t: 3.95, words: [['Mírala', 3.95], ['*de', 4.25], ['cerca.*', 4.4]]},
  {t: 5.35, words: [['Puedo', 5.4], ['pasear', 5.65], ['*tranquilo.*', 5.95]]},
  {t: 6.95, words: [['Y', 6.95], ['la', 7.08], ['*regreso.*', 7.2]]},
  {t: 8.6, words: [['¡Uy,', 8.6], ['*otra', 8.95], ['vez!*', 9.2]]},
];
export const CAPTION_END = 9.9;
