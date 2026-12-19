import type {ActorScript, ClipName, FaceState, Prop} from '../Character';
import type {Arm, Eyes, Mouth} from '../timeline';
import type {Brows} from '../face';
// Herramientas para escribir el guion de cada actor como en una película: caminos con andar/correr
// automático (las piernas avanzan lo mismo que el cuerpo), acciones sueltas (empujón, disparo, caída),
// gestos de brazos pose a pose, mirada y caras. Todo depende solo del tiempo.

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const backOut = (x: number) => { const c = clamp(x), k = 2.2; return 1 + (k + 1) * (c - 1) ** 3 + k * (c - 1) ** 2; };
// duración de cada movimiento (medida en tools/medir_clips.ts) y velocidad del pie apoyado
export const DUR: Record<ClipName, number> = {Walk: 1.333, Idle: 1.667, Wave: 1.667, Interact: 1.25, Run: 0.792, Punch_Left: 0.833, Punch_Right: 0.833, HitRecieve: 0.542, HitRecieve_2: 0.542, Death: 1.042, Gun_Shoot: 0.583, Idle_Gun: 1.667, Idle_Gun_Pointing: 1.667, Idle_Gun_Shoot: 0.667, Run_Shoot: 0.833, Sword_Slash: 1.0, Idle_Sword: 1.667, Run_Back: 0.833, Kick_Right: 0.917, Idle_Neutral: 1.667};
const WALK_V = 1.29, RUN_V = 3.16;

// ---------- caminos ----------
// key: [t, x, z, para?]. Entre llaves se mueve con curva suave; en las llaves con para=true (y en la primera y la última) se detiene.
export type Key = [number, number, number, boolean?];
export type Path = {pos: (t: number) => {x: number; z: number}; speed: (t: number) => number; dist: (t: number) => number; heading: (t: number) => number | null};
export function path(keys: Key[]): Path {
  const K = keys.map(([t, x, z, stop], i) => ({t, x, z, stop: stop ?? (i === 0 || i === keys.length - 1)}));
  const tan = K.map((k, i) => {
    if (k.stop || i === 0 || i === K.length - 1) return {x: 0, z: 0};
    const a = K[i - 1], b = K[i + 1], dt = b.t - a.t;
    return {x: (b.x - a.x) / dt, z: (b.z - a.z) / dt};
  });
  const raw = (t: number) => {
    if (t <= K[0].t) return {x: K[0].x, z: K[0].z};
    if (t >= K[K.length - 1].t) return {x: K[K.length - 1].x, z: K[K.length - 1].z};
    let i = 0; while (t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], h = b.t - a.t, u = (t - a.t) / h, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    return {x: h00 * a.x + h10 * h * tan[i].x + h01 * b.x + h11 * h * tan[i + 1].x, z: h00 * a.z + h10 * h * tan[i].z + h01 * b.z + h11 * h * tan[i + 1].z};
  };
  // tabla de distancia recorrida (para la fase del paso)
  const T0 = K[0].t - 1, T1 = K[K.length - 1].t + 1, ST = 1 / 240;
  const D: number[] = [0];
  let prev = raw(T0);
  for (let t = T0 + ST; t <= T1 + ST; t += ST) { const p = raw(t); D.push(D[D.length - 1] + Math.hypot(p.x - prev.x, p.z - prev.z)); prev = p; }
  const dist = (t: number) => { const f = clamp((t - T0) / ST, 0, D.length - 1.001), i = Math.floor(f); return D[i] + (D[i + 1] - D[i]) * (f - i); };
  const speed = (t: number) => (dist(t + 0.05) - dist(t - 0.05)) / 0.1;
  const heading = (t: number) => {
    const a = raw(t - 0.12), b = raw(t + 0.12);
    if (Math.hypot(b.x - a.x, b.z - a.z) < 0.03) return null;
    return Math.atan2(b.x - a.x, b.z - a.z);
  };
  return {pos: raw, speed, dist, heading};
}
// rumbo: sigue la dirección del camino; quieto, gira hacia los ángulos dados [t, yaw] (suave)
export function yawFn(p: Path, keys: [number, number][] = [], y0 = 0) {
  const kyaw = (t: number) => {
    if (!keys.length) return null;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) if (t < keys[i + 1][0]) { const [ta, a] = keys[i], [tb, b] = keys[i + 1]; return a + angDiff(b, a) * smooth((t - ta) / Math.min(0.45, tb - ta)); }
    return keys[keys.length - 1][1];
  };
  // memoria del último rumbo de marcha (calculado hacia atrás, sin estado)
  const lastHeading = (t: number) => { for (let k = 0; k < 400; k++) { const h = p.heading(t - k * 0.05); if (h !== null) return h; } return y0; };
  return (t: number) => {
    const sp = p.speed(t), h = p.heading(t) ?? lastHeading(t), ky = kyaw(t);
    if (ky === null) return h;
    const w = clamp(1 - sp / 0.35);
    return h + angDiff(ky, h) * smooth(w);
  };
}
export const angDiff = (a: number, b: number) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

// ---------- movimientos del cuerpo ----------
// locomoción automática según la velocidad del camino + acciones encima con fundido
export type Act = {clip: ClipName; a: number; b?: number; fi?: number; fo?: number; rate?: number; once?: boolean; from?: number};
export function body(p: Path | null, acts: Act[], idle: ClipName = 'Idle', walkAs: ClipName = 'Walk', runAs: ClipName = 'Run') {
  return (t: number) => {
    const out: {clip: ClipName; w: number; time: number}[] = [];
    let actW = 0;
    for (const a of acts) {
      const b = a.b ?? (a.once ? a.a + (DUR[a.clip] - (a.from ?? 0)) / (a.rate ?? 1) : a.a + 999);
      const fi = a.fi ?? 0.18, fo = a.fo ?? 0.22;
      const w = Math.min(clamp((t - a.a) / fi), clamp((b + fo - t) / fo));
      if (w <= 0) continue;
      let time = (a.from ?? 0) + (t - a.a) * (a.rate ?? 1);
      if (a.once) time = Math.min(DUR[a.clip] - 0.01, Math.max(0, time));
      const sw = smooth(w);
      out.push({clip: a.clip, w: sw, time});
      actW = Math.max(actW, sw);
    }
    const rest = 1 - actW;
    if (rest > 0.001) {
      const sp = p ? p.speed(t) : 0, d = p ? p.dist(t) : 0;
      const wRun = smooth((sp - 1.7) / 0.8), wMove = smooth((sp - 0.06) / 0.3);
      if (wMove * (1 - wRun) > 0.001) out.push({clip: walkAs, w: rest * wMove * (1 - wRun), time: (d / WALK_V) * (DUR[walkAs] / DUR.Walk) + 0.5});
      if (wMove * wRun > 0.001) out.push({clip: runAs, w: rest * wMove * wRun, time: (d / RUN_V) * (DUR[runAs] / DUR.Run) + 0.2});
      if (1 - wMove > 0.001) out.push({clip: idle, w: rest * (1 - wMove), time: t + 0.37 * (idle.length % 5)});
    }
    const sum = out.reduce((s, o) => s + o.w, 0) || 1;
    out.forEach((o) => (o.w /= sum));
    return out;
  };
}

// ---------- gestos de brazos (pose a pose: llega en ~5 cuadros, se pasa un poco y se asienta) ----------
export const A = (lift: number, fwd: number, bend: number, twist = 0): Arm => ({lift, fwd, twist, bend});
export const G = {
  NONE: A(0, 0, 0), REST: A(0.08, 0.05, 0.25), OPEN: A(0.55, 0.55, 0.95, 0.3), SMALL: A(0.3, 0.35, 0.7, 0.2), UP: A(1.2, 0.7, 1.5, 0.2),
  STOP: A(0.25, 1.35, 0.35, 0.6), HIP: A(0.75, -0.25, 1.85, -0.4), POINT: A(0.12, 1.3, 0.12, 0.2), SHRUG: A(0.7, 0.45, 1.35, 0.6),
  CROSS: A(0.15, 0.85, 2.2, -0.9), DRINK: A(0.35, 1.15, 2.35, 0.2), ASK: A(0.25, 0.95, 0.55, 1.1), PUSH: A(0.15, 1.45, 0.15, 0.2),
  CHEER: A(1.5, 0.9, 0.5, 0.2), FIST: A(1.3, 1.1, 2.1, 0.3), PANIC: A(1.35, 0.8, 1.1, 0.5), HEAD: A(1.0, 0.9, 2.5, 0.4), SCRATCH: A(1.15, 0.55, 2.45, 0.3),
};
export function arms(keys: [number, Arm, Arm][], life = 1, wiggle: [number, number][] = []) {
  return (t: number) => {
    const pick = (side: 1 | 2): Arm => {
      let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
      const from = i > 0 ? keys[i - 1][side] : keys[0][side], to = keys[i][side];
      const u = i > 0 ? backOut((t - keys[i][0]) / 0.2) : 1;
      const o: any = {};
      for (const k of ['lift', 'fwd', 'twist', 'bend'] as const) o[k] = from[k] + (to[k] - from[k]) * u;
      const ph = side === 1 ? 0 : 1.7;
      o.lift += 0.06 * life * Math.sin(t * 2.3 + ph); o.fwd += 0.05 * life * Math.sin(t * 1.9 + ph * 2); o.bend += 0.08 * life * Math.sin(t * 2.7 + ph);
      // agitar los brazos (pánico, gritos)
      for (const [a, b] of wiggle) if (t > a && t < b) { const k = smooth((t - a) / 0.15) * smooth((b - t) / 0.15); o.lift += 0.35 * k * Math.sin(t * 17 + ph); o.fwd += 0.3 * k * Math.cos(t * 15 + ph); }
      return o;
    };
    return {L: pick(1), R: pick(2)};
  };
}
// ---------- mirada: [t, arriba, girar (+ = a su izquierda), inclinar]; "no" con la cabeza = sacudidas ----------
export function look(keys: [number, number, number, number][], shakes: [number, number][] = [], nods: [number, number][] = []) {
  return (t: number) => {
    let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
    const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
    const u = b === a ? 1 : smooth((t - a[0]) / Math.min(0.3, b[0] - a[0]));
    const from = i > 0 ? keys[i - 1] : a;
    const v = i === 0 ? a : a.map((x, k) => from[k] + (x - from[k]) * smooth((t - a[0]) / 0.28));
    void u;
    let up = v[1], turn = v[2], tilt = v[3] + 0.08 * Math.sin(t * 2.1) + 0.04 * Math.sin(t * 3.7 + 1);
    for (const [s, e] of shakes) if (t > s && t < e) turn += 0.45 * Math.sin((t - s) * 16) * smooth((t - s) / 0.1) * smooth((e - t) / 0.1);
    for (const [s, e] of nods) if (t > s && t < e) up += 0.25 * Math.sin((t - s) * 14) * smooth((t - s) / 0.1) * smooth((e - t) / 0.1);
    return {up, turn, tilt};
  };
}
// ---------- caras: [t, ojos, boca, cejas?, habla?, pupila?] (cambio de golpe, como en el dibujo animado) ----------
export function faces(keys: [number, Eyes, Mouth, Brows?, boolean?, [number, number]?][], blinkSeed = 0) {
  return (t: number): FaceState => {
    let k = keys[0];
    for (const x of keys) if (t >= x[0]) k = x;
    const blink = ((t + blinkSeed) % 3.1) < 0.11 && k[1] !== 'happy' && k[1] !== 'closed';
    return {eyes: blink ? 'closed' : k[1], mouth: k[2], brows: k[3] ?? 'none', talk: k[4] ? 1 : 0, pupil: k[5] ?? [0, 0]};
  };
}
// objetos visibles por tramos: [t, lista]
export function propsAt(keys: [number, Prop[]][]) {
  return (t: number) => { let k = keys[0]; for (const x of keys) if (t >= x[0]) k = x; const o: Partial<Record<Prop, boolean>> = {}; for (const p of k[1]) o[p] = true; return o; };
}
// inclinación del torso: [t, adelante, costado]
export function leanAt(keys: [number, number, number][]) {
  return (t: number) => {
    let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
    const from = i > 0 ? keys[i - 1] : keys[0], to = keys[i];
    const u = i > 0 ? backOut((t - to[0]) / 0.22) : 1;
    return {fwd: from[1] + (to[1] - from[1]) * u, side: from[2] + (to[2] - from[2]) * u};
  };
}
export type Part = {pos: ActorScript['pos']; acts: ActorScript['acts']; arms: ActorScript['arms']; look: ActorScript['look']; face: ActorScript['face']; props?: ActorScript['props']; lean?: ActorScript['lean']};
// guion completo de un actor a partir de un camino y sus capas
export function actor(o: {path: Path; yaw?: [number, number][]; y0?: number; acts?: Act[]; idle?: ClipName; walkAs?: ClipName; runAs?: ClipName; arms?: ActorScript['arms']; look?: ActorScript['look']; face?: ActorScript['face']; props?: ActorScript['props']; lean?: ActorScript['lean']; lift?: (t: number) => number}): ActorScript {
  const yaw = yawFn(o.path, o.yaw ?? [], o.y0 ?? 0);
  return {
    pos: (t) => { const p = o.path.pos(t); return {x: p.x, z: p.z, yaw: yaw(t), y: o.lift?.(t) ?? 0}; },
    acts: body(o.path, o.acts ?? [], o.idle, o.walkAs, o.runAs),
    arms: o.arms ?? arms([[0, G.REST, G.REST]]),
    look: o.look ?? look([[0, 0, 0, 0]]),
    face: o.face ?? faces([[0, 'dot', 'smile']]),
    props: o.props, lean: o.lean,
  };
}
// une varios guiones por tramos de tiempo (cada tramo empieza en su t; entre tomas hay corte, así que no hace falta mezclar)
export function sequence(parts: [number, ActorScript][]): ActorScript {
  const at = (t: number) => { let s = parts[0][1]; for (const [t0, p] of parts) if (t >= t0) s = p; return s; };
  return {
    pos: (t) => at(t).pos(t), acts: (t) => at(t).acts(t), arms: (t) => at(t).arms(t), look: (t) => at(t).look(t), face: (t) => at(t).face(t),
    props: (t) => at(t).props?.(t) ?? {}, lean: (t) => at(t).lean?.(t) ?? {fwd: 0, side: 0},
    start: (t) => { let s = parts[0][0]; for (const [t0] of parts) if (t >= t0) s = t0; return s; },
  };
}
