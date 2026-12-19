import * as THREE from 'three';
import type {ActorScript, Costume} from '../Character';
import {roadX} from '../world';
import {A, actor, arms, faces, G, leanAt, look, path, propsAt, sequence, smooth, clamp, Key, Path} from './anim';
import {dolly, Story, ShotDef, Bang, Big} from './engine';
import {buildCrowd, buildDust, buildProps1904, DustEmitter} from './props1904';
import {WORDS} from './maraton_words';
// La maratón olímpica de San Luis, 1904, en 1 minuto. Todo el guion está aquí: reparto y vestuario,
// dónde está cada cosa, qué hace cada actor, las tomas, los efectos y los textos. Tiempos = voz + 0,3 s.
const FPS = 30, VOICE_AT = 0.3, DUR_S = 59, DURATION = DUR_S * FPS;
const PI = Math.PI;
const R = (z: number, lane = 0) => roadX(z) + lane; // x de un carril del camino a la altura z
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- reparto ----------------
const RUN = (top: string, bib: string, extra: Partial<Costume> = {}): Costume => ({coat: top, coatDark: new THREE.Color(top).multiplyScalar(0.8).getStyle(), collar: top, seam: new THREE.Color(top).multiplyScalar(0.7).getStyle(), buttons: top, gloves: '#f2efe8', boots: '#3a2a20', hat: 'none', bib, shorts: '#f2efe6', coatLen: -0.04, ...extra});
const SUIT = (coat: string, hat: Costume['hat'], extra: Partial<Costume> = {}): Costume => ({coat, coatDark: new THREE.Color(coat).multiplyScalar(0.75).getStyle(), collar: '#f2efe6', seam: new THREE.Color(coat).multiplyScalar(0.6).getStyle(), buttons: '#2a2a2a', gloves: '#f2efe8', boots: '#1a1412', hat, pants: new THREE.Color(coat).multiplyScalar(0.7).getStyle(), tie: '#7a1e2a', ...extra});
const CARVAJAL: Costume = {coat: '#f4f1ea', coatDark: '#d9d4c8', collar: '#f4f1ea', seam: '#c9c3b5', buttons: '#cfc9bb', gloves: '#f2efe8', boots: '#2a1d14', hat: 'beret', hatColor: '#1e2430', mustache: '#1d1612', coatLen: -0.02};
export const CAST: Record<string, {costume: Costume; cloth?: boolean}> = {
  LZ: {costume: RUN('#f4f1ea', '31', {shorts: '#24408a'})},                          // Fred Lorz
  HK: {costume: RUN('#e9e4d8', '20', {shorts: '#1e2430', hat: 'cap', hatColor: '#24408a', hatTrim: '#1e2430', mustache: '#3a2a1a'})}, // Thomas Hicks
  CV: {costume: {...CARVAJAL, pants: '#3a3a46'}},                                      // Andarín Carvajal, pantalón largo
  CS: {costume: {...CARVAJAL, shorts: '#3a3a46'}},                                     // el mismo, con el pantalón cortado
  R1: {costume: RUN('#2a4a8a', '7')},
  R2: {costume: RUN('#b3262a', '12', {mustache: '#2a1d14'})},
  R3: {costume: RUN('#2f6e4e', '35', {shorts: '#1e2430'})},                          // el corredor de los perros
  R4: {costume: RUN('#e0a23a', '3', {hat: 'cap', hatColor: '#f2efe6'})},
  R5: {costume: RUN('#ece6d6', '18', {shorts: '#7a2a2a', beard: '#5a4030'})},
  DR: {costume: SUIT('#4a3424', 'bowler', {mustache: '#2a1d14', tie: null, gloves: '#3a2418'})}, // chofer
  AL: {costume: {coat: '#f6f1ea', coatDark: '#e2dccf', collar: '#efe0e6', seam: '#d9d2c6', buttons: '#e8c9d6', gloves: '#ffffff', boots: '#f2efe8', hat: 'ladyhat', hatColor: '#f3ece0', hatTrim: '#c94a6a', flowers: '#e8577a', coatLen: 0.34, sash: '#c94a6a'}}, // la hija del presidente
  PH: {costume: SUIT('#3a3a3e', 'bowler', {mustache: '#4a3a2a', beard: '#4a3a2a'})},  // fotógrafo
  OF: {costume: SUIT('#1e2430', 'bowler', {mustache: '#e8e4dc', props: ['pistol']})}, // juez de la carrera
  T1: {costume: SUIT('#5a3f2a', 'bowler', {hatColor: '#4a3424', mustache: '#2a1d14', props: ['bottle']})}, // entrenador
  T2: {costume: SUIT('#3a4a5a', 'boater', {beard: '#6a5a4a', tie: '#24408a'})},
  S1: {costume: SUIT('#7a2a2a', 'boater', {mustache: '#2a1d14'})},
  S2: {costume: {coat: '#4a2f5a', coatDark: '#3a2248', collar: '#efe6cc', seam: '#2a1838', buttons: '#e2b33c', gloves: '#f2efe8', boots: '#1a1412', hat: 'ladyhat', hatColor: '#e9dfc4', hatTrim: '#f6d04d', flowers: '#f6d04d', coatLen: 0.34}},
};

// ---------------- lugares ----------------
const ARCH_Z = 4;                    // arco de salida y meta
const WATER: [number, number] = [R(-20, 2.75), -20];
const TREE: [number, number] = [R(-16, -4.8), -16.2];
const PHOTO = {cam: [R(11.4, 0.1), 11.4] as [number, number], ph: [R(12.3, 0.1), 12.3] as [number, number]};

// ---------------- ayudas para escribir guiones ----------------
const st = (x: number, z: number, t0 = -10): Path => path([[t0, x, z], [t0 + 0.1, x, z]]);
const AWAY = st(999, 999);
const gone = actor({path: AWAY});
// corre por el camino en un carril: [t, z] (los extremos frenan)
const lane = (ln: number, keys: [number, number, boolean?][]): Path => path(keys.map(([t, z, s]) => [t, R(z, ln), z, s] as Key));
const runArms = arms([[0, G.NONE, G.NONE]], 0.2);
const runFace = (seed: number) => faces([[0, 'dot', 'flat'], [4 + seed, 'smug', 'flat']], seed);
// línea de salida: dos filas detrás del arco mirando hacia -z
const startSpot = (i: number) => ({x: R(ARCH_Z + 1.4 + Math.floor(i / 4) * 1.1, -1.2 + (i % 4) * 0.8), z: ARCH_Z + 1.4 + Math.floor(i / 4) * 1.1});
// tramo de salida (tomas 1-2): parado y luego arranca a correr por su carril
const startRun = (i: number, delay: number, face: ActorScript['face']) => {
  const s = startSpot(i), ln = -1.2 + (i % 4) * 0.8, v = 3.1 - (i % 3) * 0.12;
  const t0 = 3.0 + delay;
  return actor({path: path([[-10, s.x, s.z], [t0, s.x, s.z], [t0 + 0.6, R(s.z - 1.0, ln), s.z - 1.0, false], [6.4, R(s.z - 1.0 - (6.4 - t0 - 0.6) * v, ln), s.z - 1.0 - (6.4 - t0 - 0.6) * v]]),
    yaw: [[-10, PI]], arms: arms([[0, G.REST, G.REST], [2.2, A(0.2, 0.5, 1.2), A(0.2, 0.5, 1.2)], [t0, G.NONE, G.NONE]], 0.6), lean: leanAt([[0, 0, 0], [2.2, 0.25, 0], [t0 + 0.4, 0.1, 0]]), face, look: look([[0, 0.05, 0, 0]])});
};
// pelotón por el camino (toma 3), toma 4 y otras: corre de z0 a z1 entre t0 y t1
const pack = (ln: number, t0: number, t1: number, z0: number, z1: number, f: ActorScript['face'], extra: Partial<Parameters<typeof actor>[0]> = {}) =>
  actor({path: lane(ln, [[t0 - 1, z0 + (z0 - z1) / (t1 - t0)], [t0, z0, false], [t1, z1, false], [t1 + 1, z1 - (z0 - z1) / (t1 - t0)]]), arms: runArms, face: f, ...extra});

// ---------------- el automóvil ----------------
// tramos: A pasa de fondo levantando polvo; B llega y frena junto a Lorz; C lo lleva por el camino; D se daña y para
const CAR_LANE = 1.3;
const carPaths: [number, number, Path][] = [
  [8.0, 11.0, lane(CAR_LANE, [[7.6, 18], [8.6, 10, false], [11.8, -16, false], [12.8, -24]])],
  [16.0, 17.8, lane(CAR_LANE, [[15.3, 5.5], [16.3, -2, false], [17.05, -10.2]])],
  [17.8, 21.2, lane(CAR_LANE, [[16.8, 16.8], [17.8, 8, false], [21.2, -22, false], [22.2, -31]])],
  [21.2, 25.3, lane(CAR_LANE, [[20.4, 5], [21.2, -2, false], [21.95, -7.0]])],
];
const carSeg = (t: number) => carPaths.find(([a, b]) => t >= a && t < b);
export const carAt = (t: number) => {
  const s = carSeg(t); if (!s) return null;
  const p = s[2].pos(t), h = s[2].heading(t) ?? PI;
  return {x: p.x, z: p.z, yaw: h, dist: s[2].dist(t), speed: s[2].speed(t)};
};
// asiento del auto (coordenadas locales del auto: x a la izquierda del auto, z hacia adelante) -> mundo
const SEAT = {driver: [0.28, -0.05, 0.42] as const, back: [-0.2, -0.95, 0.45] as const};
const seatAt = (t: number, s: readonly [number, number, number]) => {
  const c = carAt(t) ?? carAt(25.2)!; const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
  return {x: c.x + s[0] * cy + s[1] * sy, z: c.z - s[0] * sy + s[1] * cy, yaw: c.yaw, y: s[2]};
};
// actor sentado en el auto: la posición sale del auto, el resto del guion de la parte dada
const inCar = (seat: readonly [number, number, number], part: ActorScript): ActorScript => ({...part, pos: (t) => seatAt(t, seat)});

// ================= GUIONES =================
export const SCRIPTS: Record<string, ActorScript> = {};
const at = (id: string, t: number) => { const p = SCRIPTS[id].pos(t); return V(p.x, (p.y ?? 0), p.z); };

// ---- Fred Lorz: sale, se acalambra, se sube al auto, saluda, se baja, gana, foto con la hija del presidente, lo descubren ----
const LZ_STOP: [number, number] = [R(-9.25, -0.05), -9.25];
SCRIPTS.LZ = sequence([
  [-10, startRun(0, 0.0, faces([[0, 'smug', 'smirk'], [2.2, 'dot', 'flat', 'angry']]))],
  [6.2, pack(-0.5, 6.2, 9.1, 1.5, -7.5, runFace(1))],
  [9.1, gone],
  // se acalambra (toma 6)
  [13.0, actor({path: path([[12.0, R(0.4, -0.05), 0.4], [13.0, R(-3, -0.05), -3, false], [14.9, R(-8.6, -0.05), -8.6, false], [15.9, ...LZ_STOP]]),
    acts: [{clip: 'HitRecieve', a: 14.95, once: true, rate: 0.7}],
    arms: arms([[13.0, G.NONE, G.NONE], [15.0, A(0.05, 0.7, 0.4), A(0.3, 0.2, 0.6)], [15.6, A(0.0, 0.75, 0.3), G.HIP]], 0.5),
    lean: leanAt([[13.0, 0.08, 0], [15.0, 0.45, 0.1], [15.7, 0.35, 0.05]]), look: look([[13, 0, 0, 0], [15.0, -0.3, 0.1, 0.1], [15.8, -0.1, -0.3, 0]]),
    face: faces([[13.0, 'dot', 'flat'], [15.0, 'closed', 'yell', 'worried'], [15.6, 'wide', 'frown', 'worried']])})],
  // llega el auto: saluda y se sube atrás (toma 7)
  [16.3, actor({path: path([[16.3, ...LZ_STOP], [16.95, ...LZ_STOP], [17.25, R(-9.25, 0.55), -9.25]]), yaw: [[16.3, PI * 0.9], [16.6, PI * 0.35], [17.3, PI]],
    acts: [{clip: 'Wave', a: 16.35, b: 16.95}], lift: (t) => 0.45 * smooth((t - 17.25) / 0.3) + 0.25 * Math.sin(clamp((t - 17.25) / 0.3) * PI),
    arms: arms([[16.3, G.NONE, G.NONE], [17.0, G.REST, G.UP]], 0.5), look: look([[16.3, 0.05, -0.4, 0], [17.0, 0, 0, 0]]),
    face: faces([[16.3, 'wide', 'o', 'up'], [16.6, 'happy', 'grin', 'none', true], [17.1, 'smug', 'smirk']])})],
  // en el auto saluda a los demás (toma 8)
  [17.8, inCar(SEAT.back, actor({path: st(0, 0), acts: [{clip: 'Wave', a: 18.6, b: 20.6}],
    arms: arms([[17.8, G.REST, A(0.6, 0.4, 1.4)], [18.6, G.REST, G.NONE], [20.6, G.CROSS, G.CROSS]], 0.6),
    look: look([[17.8, 0.05, 0.2, 0], [18.7, 0, 0.75, 0.1], [20.6, 0.05, 0.1, 0]]), face: faces([[17.8, 'smug', 'smirk'], [18.6, 'happy', 'grin', 'none', true], [20.6, 'smug', 'smirk', 'up']])}))],
  // se daña el auto (toma 9)
  [21.2, inCar(SEAT.back, actor({path: st(0, 0), arms: arms([[21.2, G.CROSS, G.CROSS], [21.95, G.REST, G.REST], [22.3, G.SHRUG, G.SHRUG]]),
    look: look([[21.2, 0, 0, 0], [21.95, -0.1, 0, 0.1]]), face: faces([[21.2, 'smug', 'smirk'], [21.95, 'wide', 'o', 'up'], [22.3, 'dot', 'flat', 'worried']])}))],
  // se baja de un salto y sigue corriendo como si nada (toma 10)
  [22.7, (() => {
    const s0 = seatAt(22.7, SEAT.back), gx = s0.x - 1.15;
    const p = path([[22.7, s0.x, s0.z], [23.1, gx, s0.z + 0.05], [23.35, gx, s0.z - 0.25, false], [25.3, R(-13.5, -0.3), -13.5, false], [26.3, R(-17, -0.3), -17]]);
    return actor({path: p, yaw: [[22.7, PI]], lift: (t) => 0.45 * (1 - smooth((t - 22.75) / 0.35)) + 0.3 * Math.sin(clamp((t - 22.75) / 0.35) * PI),
      arms: arms([[22.7, G.UP, G.UP], [23.15, G.NONE, G.NONE]], 0.3), face: faces([[22.7, 'smug', 'smirk'], [23.4, 'smug', 'smirk', 'up'], [24.4, 'dot', 'smile']])});
  })()],
  // llega primero a la meta (toma 11)
  [25.3, actor({path: lane(-0.2, [[24.3, -3], [25.3, 1.0, false], [26.2, 5.0, false], [26.9, 6.3]]), arms: arms([[25.3, G.NONE, G.NONE], [25.95, G.CHEER, G.CHEER]], 1, [[26.0, 26.5]]),
    face: faces([[25.3, 'smug', 'smirk'], [25.95, 'happy', 'grin', 'none', true]])})],
  // foto con la hija del presidente (toma 12) y lo descubren (toma 13)
  [26.5, actor({path: st(R(8.8, -0.4), 8.8), yaw: [[-10, 0.05], [30.6, -0.9]],
    arms: arms([[26.5, G.CHEER, G.UP], [27.6, G.HIP, G.UP], [28.25, G.HIP, G.CHEER], [29.1, G.OPEN, G.OPEN], [30.5, G.REST, G.REST], [31.0, G.SHRUG, G.SHRUG]], 1),
    look: look([[26.5, 0.05, -0.2, 0], [27.6, 0.08, 0, 0], [29.1, 0, -0.4, 0.1], [30.4, -0.05, -0.6, 0]]), lean: leanAt([[26.5, 0, 0], [28.25, -0.05, -0.08], [29.1, 0, 0], [31.0, 0.05, 0]]),
    face: faces([[26.5, 'happy', 'grin'], [27.6, 'smug', 'grin', 'up'], [28.25, 'happy', 'grin'], [29.1, 'smug', 'smirk', 'up', true], [30.4, 'wide', 'o', 'worried'], [31.0, 'dot', 'flat', 'worried']])})],
  [31.8, gone],
  [54.9, gone],
]);

// ---- el chofer ----
const drive = (f: ActorScript['face'], ar?: ActorScript['arms'], lk?: ActorScript['look']) => inCar(SEAT.driver, actor({path: st(0, 0), arms: ar ?? arms([[0, A(0.25, 0.95, 1.2), A(0.25, 0.95, 1.2)]], 0.4), look: lk ?? look([[0, 0.05, 0, 0]]), face: f}));
SCRIPTS.DR = sequence([
  [-10, gone],
  [8.0, drive(faces([[0, 'smug', 'flat']]))],
  [12.5, gone],
  [16.0, drive(faces([[0, 'dot', 'smile'], [16.9, 'happy', 'grin', 'none', true]]), undefined, look([[16, 0, 0, 0], [16.8, 0.05, 0.7, 0]]))],
  [17.8, drive(faces([[0, 'happy', 'smile']]), undefined, look([[17.8, 0.05, 0, 0], [19.2, 0.05, 0.4, 0], [20.2, 0.05, 0, 0]]))],
  [21.2, drive(faces([[21.2, 'dot', 'smile'], [21.95, 'wide', 'o', 'worried'], [22.3, 'smug', 'frown', 'angry', true]]), arms([[21.2, A(0.25, 0.95, 1.2), A(0.25, 0.95, 1.2)], [22.0, G.HEAD, G.HEAD], [22.6, G.SHRUG, G.SHRUG]], 1), look([[21.2, 0, 0, 0], [21.95, -0.15, 0, 0], [22.6, 0.05, 0.6, 0.15]]))],
  [25.3, gone],
]);

// ---- los demás corredores ----
const runners = ['HK', 'R1', 'R2', 'R3', 'R4', 'R5', 'CV'] as const;
// salida (tomas 1-3) para todos
const startOf = (id: string, i: number) => startRun(i, [0, 0.12, 0.05, 0.2, 0.08, 0.25, 0.15, 0.3][i], faces([[0, 'dot', 'flat'], [2.2, 'dot', 'flat', 'angry']], i * 0.7));
const PACK3: Record<string, [number, number, number]> = {HK: [0.3, 2.6, -6.3], R1: [-1.0, 3.6, -5.6], R2: [0.9, 4.2, -5.0], R3: [-0.1, 5.4, -3.7], R4: [0.4, 6.6, -2.5]}; // carril, z inicial, z final (toma 3)
// HICKS: sale, aparece de fondo, y al final, agotado: veneno de rata con brandy, cruza la meta casi cargado
SCRIPTS.HK = sequence([
  [-10, startOf('HK', 1)],
  [6.2, pack(...PACK3.HK.slice(0, 1) as [number], 6.2, 9.1, PACK3.HK[1], PACK3.HK[2], runFace(2))],
  [9.1, pack(0.9, 9.1, 11.0, -2.8, -9.2, runFace(2))],
  [11.0, gone],
  // agotado, casi caminando, entre sus dos entrenadores (toma 21)
  [46.6, actor({path: lane(0, [[45.6, -0.4], [46.6, -1.8, false], [52.8, -9.6]]), arms: arms([[46.6, A(0.1, 0.25, 0.9), A(0.1, 0.25, 0.9)], [49.6, A(0.15, 0.3, 0.9), A(0.35, 0.9, 1.0)], [50.1, G.REST, G.DRINK], [51.3, A(0.2, 0.3, 0.8), A(0.3, 0.4, 0.7)]], 1.4),
    lean: (t) => ({fwd: 0.38 + 0.06 * Math.sin(t * 5.1), side: 0.12 * Math.sin(t * 2.3) + (t > 51.3 ? 0.14 * Math.sin(t * 3.7) : 0)}),
    look: look([[46.6, -0.25, 0, 0.15], [49.6, -0.1, -0.35, 0], [50.1, 0.25, 0, 0], [51.3, -0.1, 0, 0.25]], [[51.4, 52.6]]), props: propsAt([[0, []], [49.75, ['cup']], [51.6, []]]),
    face: faces([[46.6, 'closed', 'o', 'worried'], [47.4, 'dot', 'o', 'worried'], [49.6, 'dot', 'flat', 'worried'], [50.1, 'closed', 'o'], [51.3, 'wide', 'grin', 'up', false, [0.6, -0.6]], [52.0, 'wide', 'o', 'none', false, [-0.6, 0.5]]], 1.1)})],
  // lo llevan casi cargado hasta la meta (tomas 23-24)
  [52.8, actor({path: lane(0, [[52.0, 0.4], [52.8, 1.4, false], [55.4, 5.6], [59, 5.6]]), lift: () => 0.06,
    arms: arms([[52.8, A(1.25, 0.15, 0.4), A(1.25, 0.15, 0.4)], [55.4, A(1.15, 0.1, 0.5), A(1.15, 0.1, 0.5)]], 0.5),
    lean: (t) => ({fwd: 0.5 + 0.05 * Math.sin(t * 4), side: 0.08 * Math.sin(t * 2.6)}), look: look([[52.8, -0.35, 0, 0.3], [55.6, -0.1, 0.1, -0.3]]),
    face: faces([[52.8, 'closed', 'o', 'worried'], [54.5, 'wide', 'o', 'none', false, [0.5, 0.5]], [55.6, 'closed', 'flat']])})],
]);
// los dos entrenadores
const trainer = (side: number, gives: boolean): ActorScript => sequence([
  [-10, gone],
  [46.6, actor({path: lane(side * 0.85, [[45.6, -0.6], [46.6, -2.0, false], [52.8, -9.8]]),
    arms: arms(gives ? [[46.6, G.REST, G.REST], [47.4, A(0.6, 0.6, 1.4), G.REST], [49.4, G.ASK, G.POINT], [50.2, G.REST, G.HIP], [51.4, G.OPEN, G.FIST]] : [[46.6, G.REST, G.REST], [48.0, G.FIST, G.OPEN], [50.3, G.HIP, G.HIP], [51.4, G.FIST, G.FIST]], 1, gives ? [] : [[48.0, 49.0], [51.4, 52.6]]),
    look: look([[46.6, 0, side * 0.6, 0]]), props: propsAt([[0, gives ? ['bottle'] : []]]),
    face: faces(gives ? [[46.6, 'smug', 'smirk'], [49.4, 'smug', 'smile', 'up', true], [51.4, 'happy', 'grin', 'none', true]] : [[46.6, 'dot', 'yell', 'angry', true], [50.3, 'dot', 'o', 'worried'], [51.4, 'dot', 'yell', 'up', true]], side)})],
  [52.8, actor({path: lane(side * 0.62, [[52.0, 0.4], [52.8, 1.4, false], [55.4, 5.6], [59, 5.6]]),
    arms: arms(side > 0 ? [[52.8, A(0.8, 0.5, 1.6), G.REST], [55.4, A(0.8, 0.5, 1.6), G.CHEER]] : [[52.8, G.REST, A(0.8, 0.5, 1.6)], [55.4, G.CHEER, A(0.8, 0.5, 1.6)]], 0.8),
    lean: leanAt([[52.8, 0.15, -side * 0.12]]), look: look([[52.8, 0, -side * 0.35, 0], [55.4, 0.1, 0, 0]]),
    face: faces([[52.8, 'dot', 'frown', 'worried'], [55.4, 'happy', 'grin', 'none', true]], side)})],
]);
SCRIPTS.T1 = trainer(-1, true);
SCRIPTS.T2 = trainer(1, false);

SCRIPTS.R1 = sequence([
  [-10, startOf('R1', 2)],
  [6.2, pack(PACK3.R1[0], 6.2, 9.1, PACK3.R1[1], PACK3.R1[2], runFace(3))],
  [9.1, pack(-0.7, 9.1, 11.0, -0.4, -6.9, runFace(3))],
  // puesto de agua: llega y bebe (toma 5)
  [11.0, actor({path: path([[10.0, R(-15.2, 0.2), -15.2], [11.0, R(-17.6, 0.8), -17.6, false], [11.9, WATER[0] - 0.85, WATER[1] + 0.15]]), yaw: [[11.9, PI / 2]],
    arms: arms([[11.0, G.NONE, G.NONE], [11.9, G.REST, G.DRINK]], 0.6), props: propsAt([[0, []], [12.0, ['cup']]]), look: look([[11.0, 0, 0, 0], [12.1, 0.3, 0, 0]]),
    face: faces([[11.0, 'dot', 'o', 'worried'], [12.1, 'closed', 'o']])})],
  // el auto lo pasa (toma 8)
  [17.8, pack(-0.55, 17.8, 21.2, -1.5, -11.7, faces([[0, 'dot', 'flat'], [19.2, 'wide', 'o', 'up']]))],
  [21.2, gone],
]);
SCRIPTS.R2 = sequence([
  [-10, startOf('R2', 3)],
  [6.2, pack(PACK3.R2[0], 6.2, 9.1, PACK3.R2[1], PACK3.R2[2], runFace(4))],
  [9.1, pack(-0.1, 9.1, 11.0, 0.8, -5.6, runFace(4))],
  // empuja para llegar al agua
  [11.0, actor({path: path([[10.0, R(-14.4, -0.4), -14.4], [11.0, R(-17.0, 0.4), -17.0, false], [12.0, WATER[0] - 1.1, WATER[1] + 1.0]]), yaw: [[12.0, PI * 0.7]],
    arms: arms([[11.0, G.NONE, G.NONE], [12.0, G.PUSH, G.PUSH], [12.5, G.ASK, G.FIST]], 1), lean: leanAt([[11, 0.1, 0], [12.0, 0.35, 0], [12.5, 0.05, 0]]),
    face: faces([[11.0, 'dot', 'o', 'worried'], [12.0, 'smug', 'yell', 'angry', true]])})],
  [17.8, pack(-0.05, 17.8, 21.2, 0.3, -9.9, faces([[0, 'dot', 'flat'], [19.6, 'smug', 'frown', 'angry']]))],
  [21.2, gone],
  [32.0, actor({path: st(R(7.1, 0.6), 7.1), yaw: [[-10, -PI / 2 + 0.3]], arms: arms([[0, G.HIP, G.HIP]]), face: faces([[0, 'dot', 'smile']])})],
  [36.9, gone],
]);
SCRIPTS.R3 = sequence([
  [-10, startOf('R3', 4)],
  [6.2, pack(PACK3.R3[0], 6.2, 9.1, PACK3.R3[1], PACK3.R3[2], runFace(5))],
  [9.1, gone],
  // lo persiguen los perros fuera del camino (toma 20)
  [43.4, actor({path: path([[42.6, R(-13.5, 0.2), -13.5], [43.4, R(-12.6, 1.4), -12.6, false], [44.6, 4.6, -10.2, false], [46.8, 11.6, -6.4, false], [47.8, 15, -4.6]]), runAs: 'Run',
    arms: arms([[43.4, G.PANIC, G.PANIC]], 1, [[43.4, 46.8]]), look: look([[43.4, 0.05, 0.9, 0], [44.4, 0.05, 0, 0], [45.4, 0.05, 1.0, 0], [46.0, 0, 0, 0]]),
    face: faces([[43.4, 'wide', 'yell', 'worried', true]])})],
  [47.0, gone],
]);
SCRIPTS.R4 = sequence([
  [-10, startOf('R4', 5)],
  [6.2, pack(PACK3.R4[0], 6.2, 9.1, PACK3.R4[1], PACK3.R4[2], runFace(6))],
  [9.1, gone],
  [11.0, actor({path: path([[10.0, R(-16, 1.3), -16], [11.0, R(-18.2, 1.5), -18.2, false], [11.8, WATER[0] - 0.95, WATER[1] - 0.7]]), yaw: [[11.8, PI * 0.4]], acts: [{clip: 'HitRecieve_2', a: 12.05, once: true}],
    arms: arms([[11.0, G.NONE, G.NONE], [11.8, G.ASK, G.REST], [12.1, G.UP, G.STOP]], 1), face: faces([[11.0, 'dot', 'o'], [12.05, 'wide', 'yell', 'worried', true]])})],
  [13.0, gone],
  // corta el pantalón de Carvajal (toma 15)
  [34.2, actor({path: st(R(6.1, -0.75), 6.1), yaw: [[-10, -PI / 2]], acts: [{clip: 'Interact', a: 34.6, b: 35.5, fi: 0.15}],
    lean: leanAt([[34.2, 0, 0], [34.6, 0.55, 0], [35.55, 0, 0]]), arms: arms([[34.2, G.REST, G.REST], [35.6, G.OPEN, G.REST]], 0.6), look: look([[34.2, 0, 0, 0], [34.6, -0.45, 0, 0], [35.6, 0.1, 0, 0]]),
    face: faces([[34.2, 'smug', 'smirk'], [34.6, 'smug', 'o'], [35.6, 'happy', 'grin', 'none', true]])})],
  [36.9, gone],
]);
SCRIPTS.R5 = sequence([
  [-10, startOf('R5', 6)],
  [6.4, gone],
  [9.1, pack(-1.1, 9.1, 11.0, 1.7, -4.6, runFace(7))],
  [11.0, gone],
  [32.0, actor({path: st(R(5.0, 0.7), 5.0), yaw: [[-10, -PI / 2 - 0.4]], arms: arms([[0, G.CROSS, G.CROSS]]), face: faces([[0, 'smug', 'smirk']])})],
  [34.2, gone],
]);
// CARVAJAL: en pantalón largo en la salida, se los cortan, conversa, come manzanas podridas, duerme la siesta y llega cuarto
const CV_SPOT: [number, number] = [R(6.0, -1.6), 6.0];
SCRIPTS.CV = sequence([
  [-10, startOf('CV', 7)],
  [6.4, gone],
  [31.8, actor({path: st(...CV_SPOT), yaw: [[-10, PI / 2 - 0.5]], arms: arms([[31.8, G.HIP, G.HIP], [33.3, G.OPEN, G.HIP]], 1), look: look([[31.8, 0.12, 0, 0.1], [33.3, 0, 0.2, 0]]),
    lean: leanAt([[31.8, -0.08, 0]]), face: faces([[31.8, 'smug', 'smile', 'up'], [33.3, 'happy', 'grin', 'none', true]])})],
  [34.2, actor({path: st(...CV_SPOT), yaw: [[-10, PI / 2]], arms: arms([[34.2, G.REST, G.REST], [34.6, G.HIP, G.HIP]]), look: look([[34.2, 0, 0, 0], [34.6, -0.4, 0, 0]]),
    face: faces([[34.2, 'dot', 'smile'], [34.6, 'wide', 'o', 'up']])})],
  [35.45, gone],
]);
SCRIPTS.CS = sequence([
  [-10, gone],
  [35.45, actor({path: st(...CV_SPOT), yaw: [[-10, PI / 2], [36.0, PI / 2 + 0.6]], arms: arms([[35.45, G.REST, G.REST], [35.9, G.SHRUG, G.OPEN], [36.4, G.CHEER, G.OPEN]], 1),
    look: look([[35.45, -0.45, 0, 0], [35.9, 0, -0.5, 0.15]]), face: faces([[35.45, 'wide', 'o', 'up'], [35.9, 'happy', 'grin', 'none', true]])})],
  // se para a conversar (toma 16)
  [36.9, actor({path: st(R(-6.0, -1.25), -6.0), yaw: [[-10, -PI / 2 - 0.25]], arms: arms([[36.9, G.OPEN, G.REST], [37.3, G.POINT, G.OPEN], [37.75, G.SHRUG, G.SHRUG]], 1.2),
    look: look([[36.9, 0.05, -0.1, 0.1], [37.3, 0.05, 0.3, 0]], [], [[37.6, 38.1]]), face: faces([[36.9, 'happy', 'grin', 'none', true], [37.3, 'smug', 'smile', 'up', true], [37.75, 'happy', 'grin', 'none', true]])})],
  // manzanas podridas (toma 17) y siesta (toma 18)
  [38.2, actor({path: st(TREE[0] + 1.05, TREE[1] + 0.85), yaw: [[-10, PI / 2 + 0.55]], arms: arms([[38.2, G.REST, A(1.3, 0.6, 0.6)], [38.6, G.DRINK, G.REST], [39.2, A(0.3, 0.8, 1.6), G.HEAD]], 1),
    props: propsAt([[0, []], [38.55, ['apple']]]), look: look([[38.2, 0.35, 0.2, 0], [38.6, 0, 0, 0], [39.2, -0.05, 0, 0.2]]),
    face: faces([[38.2, 'happy', 'smile', 'up'], [38.6, 'closed', 'o'], [39.05, 'wide', 'frown', 'worried', false, [0, -0.6]]])})],
  [39.8, actor({path: st(TREE[0] + 1.2, TREE[1] + 0.9), yaw: [[-10, -PI / 2]], acts: [{clip: 'Death', a: 39.85, b: 45, once: true, rate: 0.8, fi: 0.1}],
    arms: arms([[0, G.NONE, G.NONE]], 0.2), face: faces([[39.8, 'smug', 'flat'], [40.3, 'closed', 'o'], [40.9, 'closed', 'flat']])})],
  // aun así, llegó cuarto (toma 19)
  [41.3, actor({path: lane(0.2, [[40.3, -2.4], [41.3, 0.8, false], [43.0, 6.0, false], [43.8, 7.2]]), arms: arms([[41.3, G.NONE, G.NONE], [42.5, G.CHEER, G.CHEER]], 1, [[42.6, 43.4]]),
    face: faces([[41.3, 'smug', 'smile'], [42.5, 'happy', 'grin', 'none', true]])})],
  [43.4, gone],
]);

// ---- la hija del presidente, el fotógrafo, el juez y dos espectadores ----
SCRIPTS.AL = sequence([
  [-10, gone],
  [26.5, actor({path: st(R(8.85, 0.45), 8.85), yaw: [[-10, -0.2], [30.4, -1.2]], arms: arms([[26.5, G.SMALL, G.SMALL], [27.4, A(0.3, 0.5, 2.0), A(0.3, 0.5, 2.0)], [28.25, G.SMALL, A(0.9, 0.3, 1.3)], [29.2, G.REST, G.OPEN], [30.4, A(0.3, 0.9, 2.2), A(0.3, 0.9, 2.2)]], 0.8, [[27.4, 27.9]]),
    look: look([[26.5, 0.05, 0.35, 0.1], [28.0, 0.05, 0, 0], [29.2, 0, 0.4, 0.1], [30.4, 0, 0.5, 0]]),
    face: faces([[26.5, 'happy', 'smile'], [28.25, 'happy', 'grin'], [29.2, 'smug', 'smile', 'up', true], [30.4, 'wide', 'o', 'worried']], 0.8)})],
  [31.8, gone],
]);
SCRIPTS.PH = sequence([
  [-10, gone],
  [26.5, actor({path: st(...PHOTO.ph), yaw: [[-10, PI]], arms: arms([[26.5, A(0.3, 1.0, 1.3), G.REST], [27.6, A(0.3, 1.0, 1.3), G.UP], [28.4, A(0.3, 1.0, 1.3), G.REST], [29.4, G.OPEN, G.REST]], 0.6),
    lean: leanAt([[26.5, 0.3, 0], [28.6, 0, 0]]), look: look([[26.5, -0.1, 0, 0], [28.6, 0.05, 0, 0]]), face: faces([[26.5, 'closed', 'flat'], [28.6, 'happy', 'grin', 'none', true]])})],
  [31.8, gone],
]);
SCRIPTS.OF = sequence([
  // juez de salida: levanta la pistola y dispara al aire
  [-10, actor({path: st(R(ARCH_Z + 0.4, 2.6), ARCH_Z + 0.4), yaw: [[-10, -PI / 2 - 0.35]], arms: arms([[0, G.REST, G.REST], [1.4, G.HIP, A(1.45, 0.55, 0.3, 0.2)]], 0.5), props: propsAt([[0, ['pistol']]]),
    acts: [{clip: 'HitRecieve_2', a: 2.95, once: true, rate: 1.4}], look: look([[0, 0.05, 0.3, 0], [1.4, 0.2, 0.2, 0.1]]), face: faces([[0, 'smug', 'flat'], [1.4, 'smug', 'flat', 'angry'], [2.95, 'closed', 'grin']])})],
  [6.2, gone],
  // lo descubren: entra señalando a Lorz
  [29.6, actor({path: path([[29.6, R(7.0, 2.6), 7.0], [30.4, R(8.4, 1.3), 8.4]]), yaw: [[30.4, -PI / 2 - 0.05]], arms: arms([[29.6, G.REST, G.REST], [30.4, G.FIST, G.POINT], [31.2, G.HIP, G.POINT]], 1, [[30.5, 31.0]]),
    look: look([[29.6, 0, 0, 0], [30.4, 0.05, 0, 0.1]]), face: faces([[29.6, 'smug', 'frown', 'angry'], [30.4, 'dot', 'yell', 'angry', true]]), props: propsAt([[0, []]])})],
  [31.8, gone],
]);
SCRIPTS.S1 = sequence([[-10, gone], [36.9, actor({path: st(R(-5.5, -2.45), -5.5), yaw: [[-10, PI / 2 + 0.25]], arms: arms([[36.9, G.HIP, G.REST], [37.5, G.HIP, G.OPEN]], 1), look: look([[36.9, 0, 0, 0]], [], [[37.1, 37.5]]), face: faces([[36.9, 'happy', 'grin', 'none', true], [37.5, 'happy', 'grin']])})], [38.2, gone]]);
SCRIPTS.S2 = sequence([[-10, gone], [36.9, actor({path: st(R(-6.7, -2.3), -6.7), yaw: [[-10, PI / 2 - 0.1]], arms: arms([[36.9, A(0.3, 0.7, 2.1), A(0.3, 0.7, 2.1)], [37.75, G.SMALL, A(0.9, 0.6, 2.3)]], 0.8), face: faces([[36.9, 'happy', 'smile'], [37.75, 'happy', 'grin', 'none', true]], 0.5)})], [38.2, gone]]);

// ---- perros (fuera del reparto: los mueve el decorado) ----
const r3 = () => SCRIPTS.R3;
export const DOGS = [{delay: 0.75, off: [-0.5, 0.3]}, {delay: 1.05, off: [0.6, -0.2]}, {delay: 1.4, off: [-0.1, -0.8]}].map((d, i) => ({
  ...d, color: ['#8a6a48', '#2a2420', '#c9b48a'][i], dark: ['#4a3424', '#111', '#8a7454'][i],
  pos: (t: number) => { if (t < 43.4 || t > 47.0) return null; const p = r3().pos(Math.max(43.2, t - d.delay)); const q = r3().pos(Math.max(43.2, t - d.delay - 0.05)); return {x: p.x + d.off[0], z: p.z + d.off[1], yaw: Math.atan2(p.x - q.x, p.z - q.z) || PI / 2}; },
}));

// ================= TOMAS =================
const easeIO = (u: number) => smooth(u);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const SHOTS: ShotDef[] = [
  // 1 · San Luis, 1904: grúa que baja hacia la línea de salida a través del arco
  {t0: 0, t1: 3.0, light: 'hot', cast: ['LZ', 'HK', 'R1', 'R2', 'R3', 'R4', 'R5', 'CV', 'OF'], cam: dolly(V(R(-7, 1.2), 7.5, -7), V(R(-4.0, 0.6), 1.8, -4.0), V(R(5, 0), 0.6, 5), V(R(5.5, 0), 1.5, 5.5), 34, 30, easeIO), focus: () => V(R(5.4), 1.6, 5.4)},
  // 2 · la maratón más absurda: arrancan hacia la cámara, que retrocede a ras del suelo
  {t0: 3.0, t1: 6.2, light: 'hot', cast: ['LZ', 'HK', 'R1', 'R2', 'R3', 'R4', 'R5', 'CV'], cam: (t, u) => { const z = lerp(0.2, -10.5, easeIO(u)); return {pos: V(R(z, 0.4), 0.55 + 0.5 * u, z), target: V(R(z + 6, -0.2), 1.35, z + 6), fov: 30}; }, shake: 0.6},
  // 3 · 32 corredores, 32 grados: travelling de costado con el pelotón
  {t0: 6.2, t1: 9.1, light: 'hot', cast: ['LZ', 'HK', 'R1', 'R2', 'R3', 'R4'], cam: (t) => { const zc = (['LZ', 'HK', 'R1', 'R2', 'R3', 'R4'].reduce((a, id) => a + at(id, t).z, 0)) / 6; return {pos: V(R(zc, 3.4), 1.75, zc - 8.5), target: V(R(zc, -0.8), 1.15, zc + 0.5), fov: 32}; }, shake: 0.5},
  // 4 · caminos de pura tierra: cámara al ras, pasan los pies y el auto levanta una nube de polvo
  {t0: 9.1, t1: 11.0, light: 'hot', cast: ['HK', 'R1', 'R2', 'R5', 'DR'], cam: dolly(V(R(-11, -2.1), 0.32, -11), V(R(-11.4, -2.2), 0.36, -11.4), V(R(-4, 0), 0.55, -4), V(R(-6, 0.3), 0.75, -6), 28, 30)},
  // 5 · un solo puesto de agua
  {t0: 11.0, t1: 13.0, light: 'hot', cast: ['R1', 'R2', 'R4'], cam: dolly(V(WATER[0] + 3.4, 1.8, WATER[1] + 3.3), V(WATER[0] + 3.1, 1.75, WATER[1] + 2.9), V(WATER[0] - 1.0, 1.2, WATER[1] + 0.3), V(WATER[0] - 1.0, 1.2, WATER[1] + 0.2), 34, 32, easeIO)},
  // 6 · km 14: Lorz se acalambra
  {t0: 13.0, t1: 16.3, light: 'hot', cast: ['LZ'], cam: (t, u) => { const c = at('LZ', t); return {pos: V(c.x + 1.6 - u * 0.4, 1.3, c.z - 4.4 + u * 1.0), target: V(c.x, 1.3 - u * 0.15, c.z), fov: 28}; }, focus: (t) => at('LZ', t).setY(1.4)},
  // 7 · y se subió a un carro
  {t0: 16.3, t1: 17.8, light: 'hot', cast: ['LZ', 'DR'], cam: dolly(V(R(-13, -2.8), 1.45, -13.4), V(R(-13, -2.6), 1.5, -13.0), V(R(-9.5, 0.6), 1.3, -9.5), V(R(-9.5, 0.9), 1.5, -9.5), 30, 28, easeIO), focus: () => V(R(-9.3, 0.3), 1.4, -9.3)},
  // 8 · 17 km saludando a los demás: travelling junto al auto
  {t0: 17.8, t1: 21.2, light: 'hot', cast: ['LZ', 'DR', 'R1', 'R2'], cam: (t) => { const c = carAt(t)!; return {pos: V(c.x + 3.0, 1.75, c.z - 3.6), target: V(c.x + 0.15, 1.75, c.z + 0.6), fov: 30}; }, shake: 0.5, focus: (t) => at('LZ', t).setY(1.9)},
  // 9 · cuando el carro se dañó: vapor del motor
  {t0: 21.2, t1: 22.7, light: 'hot', cast: ['LZ', 'DR'], cam: (t, u) => { const c = carAt(t)!; return {pos: V(c.x - 2.2, 1.65, c.z - 5.6), target: V(c.x, 1.3, c.z + 0.2), fov: 30 - u * 3}; }, shake: 0.4},
  // 10 · se bajó y siguió corriendo como si nada
  {t0: 22.7, t1: 25.3, light: 'hot', cast: ['LZ', 'DR'], cam: (t, u) => { const c = at('LZ', t); const k = smooth((t - 22.7) / 0.7); return {pos: V(c.x + 0.9, 1.25, c.z - 4.6 - (1 - k) * 0.6), target: V(c.x, 1.4 + c.y * 0.5, c.z), fov: 28}; }, shake: 0.6, focus: (t) => at('LZ', t).setY(1.4)},
  // 11 · llegó primero: entra por el arco con los brazos arriba
  {t0: 25.3, t1: 26.5, light: 'hot', cast: ['LZ'], cam: dolly(V(R(11.5, 0.9), 1.4, 11.5), V(R(11, 0.8), 1.45, 11.0), V(R(3, -0.1), 1.6, 3), V(R(5.5, -0.1), 1.6, 5.5), 30, 28), focus: (t) => at('LZ', t).setY(1.5)},
  // 12 · lo aplaudieron, fotos con la hija del presidente
  {t0: 26.5, t1: 30.2, light: 'hot', cast: ['LZ', 'AL', 'PH'], cam: dolly(V(R(13.2, -2.6), 1.65, 13.2), V(R(12.7, -2.4), 1.65, 12.7), V(R(8.83, 0.03), 1.5, 8.83), V(R(8.83, 0.03), 1.5, 8.83), 30, 27, easeIO), focus: () => V(R(8.8), 1.6, 8.8)},
  // 13 · hasta que lo descubrieron
  {t0: 30.2, t1: 31.8, light: 'hot', cast: ['LZ', 'AL', 'OF'], cam: dolly(V(R(13.6, -2.0), 1.75, 13.6), V(R(13.1, -1.8), 1.7, 13.1), V(R(8.6, 0.45), 1.5, 8.6), V(R(8.6, 0.35), 1.55, 8.6), 32, 29, easeIO), shake: 0.5, focus: () => V(R(8.8, -0.4), 1.6, 8.8)},
  // 14 · el cubano Andarín Carvajal, en pantalón largo (la cámara sube de los pies a la cara)
  {t0: 31.8, t1: 34.2, light: 'hot', cast: ['CV'], cam: (t, u) => ({pos: V(CV_SPOT[0] + 1.0, lerp(0.7, 1.6, easeIO(u)), CV_SPOT[1] - 4.8), target: V(CV_SPOT[0], lerp(0.6, 1.55, easeIO(u)), CV_SPOT[1]), fov: 32}), focus: () => V(CV_SPOT[0], 1.3, CV_SPOT[1])},
  // 15 · cortados ahí mismo
  {t0: 34.2, t1: 36.9, light: 'hot', cast: ['CV', 'CS', 'R4'], cam: dolly(V(CV_SPOT[0] + 0.6, 1.4, CV_SPOT[1] - 5.2), V(CV_SPOT[0] + 0.7, 1.5, CV_SPOT[1] - 4.7), V(CV_SPOT[0] + 0.2, 1.0, CV_SPOT[1]), V(CV_SPOT[0] + 0.2, 1.3, CV_SPOT[1]), 32, 32, easeIO), focus: () => V(CV_SPOT[0], 1.2, CV_SPOT[1])},
  // 16 · se paró a conversar
  {t0: 36.9, t1: 38.2, light: 'hot', cast: ['CS', 'S1', 'S2'], cam: dolly(V(R(-11.0, 0.7), 1.6, -11.0), V(R(-10.6, 0.6), 1.6, -10.6), V(R(-6, -2.0), 1.5, -6), V(R(-6, -2.0), 1.5, -6), 32, 30), focus: () => V(R(-6, -1.25), 1.6, -6)},
  // 17 · comió manzanas podridas
  {t0: 38.2, t1: 39.8, light: 'hot', cast: ['CS'], cam: dolly(V(TREE[0] + 4.6, 1.7, TREE[1] - 3.0), V(TREE[0] + 4.2, 1.7, TREE[1] - 2.6), V(TREE[0] + 1.0, 1.4, TREE[1] + 0.8), V(TREE[0] + 1.0, 1.55, TREE[1] + 0.8), 30, 27, easeIO), focus: () => V(TREE[0] + 1.05, 1.7, TREE[1] + 0.85)},
  // 18 · y se echó una siesta (cámara alta, mira hacia abajo)
  {t0: 39.8, t1: 41.3, light: 'hot', cast: ['CS'], cam: dolly(V(TREE[0] + 4.2, 6.2, TREE[1] + 5.4), V(TREE[0] + 3.3, 4.8, TREE[1] + 4.6), V(TREE[0] + 1.9, 0.3, TREE[1] + 1.4), V(TREE[0] + 2.1, 0.3, TREE[1] + 1.6), 36, 38, easeIO), keep: ['CS']},
  // 19 · aun así, llegó cuarto
  {t0: 41.3, t1: 43.4, light: 'hot', cast: ['CS'], cam: dolly(V(R(11, -1.0), 1.4, 11), V(R(10.6, -0.9), 1.45, 10.6), V(R(2.5, 0.2), 1.55, 2.5), V(R(5.8, 0.2), 1.6, 5.8), 30, 28), focus: (t) => at('CS', t).setY(1.5)},
  // 20 · lo persiguieron unos perros fuera del camino
  {t0: 43.4, t1: 46.6, light: 'hot', cast: ['R3'], cam: (t) => { const c = at('R3', t), q = at('R3', t - 0.2); let dx = c.x - q.x, dz = c.z - q.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; return {pos: V(c.x + dx * 6.8 + dz * 2.0, 1.9, c.z + dz * 6.8 - dx * 2.0), target: V(c.x - dx * 1.8, 0.75, c.z - dz * 1.8), fov: 34}; }, shake: 0.8, leaves: [6, -6]},
  // 21 · el ganador de verdad, Thomas Hicks, agotado
  {t0: 46.6, t1: 49.1, light: 'hot', cast: ['HK', 'T1', 'T2'], cam: (t, u) => { const c = at('HK', t); return {pos: V(c.x + 0.5, 1.4, c.z - 7.2 + u * 0.8), target: V(c.x, 1.3, c.z), fov: 30}; }, focus: (t) => at('HK', t).setY(1.4)},
  // 22 · veneno de rata con brandy
  {t0: 49.1, t1: 52.8, light: 'hot', cast: ['HK', 'T1', 'T2'], cam: (t, u) => { const c = at('HK', t); return {pos: V(c.x - 2.6 + u * 0.4, 1.6, c.z - 3.6 + u * 0.4), target: V(c.x - 0.55, 1.55, c.z), fov: 30 - u * 3}; }, shake: 0.4, focus: (t) => at('HK', t).setY(1.5), keep: ['T1']},
  // 23 · cruzó la meta casi cargado
  {t0: 52.8, t1: 54.9, light: 'hot', cast: ['HK', 'T1', 'T2'], cam: dolly(V(R(11, 0.5), 1.45, 11), V(R(10.4, 0.4), 1.45, 10.4), V(R(3, 0), 1.4, 3), V(R(4.8, 0), 1.4, 4.8), 30, 30), focus: (t) => at('HK', t).setY(1.4)},
  // 24 · de 32, solo terminaron 14 (grúa que sube y se aleja)
  {t0: 54.9, t1: DUR_S, light: 'hot', cast: ['HK', 'T1', 'T2'], cam: dolly(V(R(10.5, 1.0), 1.6, 10.5), V(R(16, 3.5), 8.5, 17), V(R(5.4, 0), 1.3, 5.4), V(R(1, 0), 0.6, 1), 30, 36, (u) => smooth(clamp((u - 0.15) / 0.85))), keep: ['T1', 'T2']},
];

// ================= FOGONAZOS, VAPOR Y FLASH =================
const hood = (t: number) => { const c = carAt(t)!; return [c.x + Math.sin(c.yaw) * 1.1, 1.3, c.z + Math.cos(c.yaw) * 1.1] as [number, number, number]; };
export const BANGS: Bang[] = [
  {t: 2.95, pos: [R(ARCH_Z + 0.4, 2.45), 2.75, ARCH_Z + 0.4], dir: [0, 1, 0.1], big: 0.9, kind: 'gun'},       // pistola de salida
  ...[21.97, 22.2, 22.42, 22.65].map((t, i) => ({t, pos: hood(21.96), dir: [0.1 * i, 1, 0.2] as [number, number, number], big: 1.3 + i * 0.15, kind: 'puff' as const})), // vapor del motor
  {t: 28.3, pos: [PHOTO.cam[0], 2.05, PHOTO.cam[1] - 0.1], dir: [0, 0.6, -0.4], big: 1.3, kind: 'photo'},            // magnesio del fotógrafo
  {t: 35.45, pos: [CV_SPOT[0], 0.55, CV_SPOT[1] + 0.2], dir: [0, 0.5, -1], big: 0.8, kind: 'puff'},               // ¡zas! pantalón cortado
];

// ================= TEXTOS GRANDES =================
export const BIGS: Big[] = [
  {t0: 0.95, t1: 2.9, text: '1904', color: '#ffd23f', kind: 'year'},
  {t0: 6.3, t1: 7.85, text: '32', sub: 'CORREDORES', color: '#ffd23f', kind: 'count', to: 32},
  {t0: 7.85, t1: 9.1, text: '32 °C', color: '#ff8a3a', kind: 'year'},
  {t0: 13.1, t1: 14.6, text: 'KILÓMETRO 14', color: '#ffffff', kind: 'card'},
  {t0: 18.4, t1: 20.6, text: '17', sub: 'KM EN CARRO', color: '#ffd23f', kind: 'count', to: 17},
  {t0: 30.55, t1: 31.8, text: '¡TRAMPOSO!', color: '#ff4a3a', kind: 'shout'},
  {t0: 32.0, t1: 34.1, text: 'ANDARÍN CARVAJAL · CUBA', color: '#ffffff', kind: 'card'},
  {t0: 40.5, t1: 41.3, text: 'Zzz…', color: '#ffffff', kind: 'shout'},
  {t0: 42.4, t1: 43.4, text: '4.º', color: '#ffd23f', kind: 'year'},
  {t0: 50.6, t1: 52.6, text: 'VENENO DE RATA', sub: '+ BRANDY', color: '#8ee05a', kind: 'shout'},
  {t0: 55.0, t1: 58.0, text: '14', sub: 'DE 32 TERMINARON', color: '#ffd23f', kind: 'count', to: 14},
];
export const KEYWORDS = ['1904', 'absurda', 'Treinta', 'dos', 'grados', 'tierra', 'agua', 'catorce', 'carro', 'diecisiete', 'primero', 'presidente', 'descubrieron', 'cubano', 'Carvajal', 'pantalones', 'podridas', 'siesta', 'cuarto', 'perros', 'Hicks', 'veneno', 'rata', 'brandy', 'cargado'];

// ================= DECORADO =================
const dress: Story['dress'] = ({P: _P, assets, root}) => {
  const Q = buildProps1904(assets);
  const arch = Q.finishLine('MARATÓN 1904'); arch.g.position.set(R(ARCH_Z), 0, ARCH_Z); arch.g.rotation.y = Math.atan2(R(ARCH_Z + 1) - R(ARCH_Z), 1); root.add(arch.g);
  for (const s of [-1, 1]) { const b = Q.bunting(9); b.position.set(R(0, s * 2.15), 0, -0.5); root.add(b); const b2 = Q.bunting(6); b2.position.set(R(9, s * 2.3), 0, 9.5); root.add(b2); }
  const car = Q.car(); root.add(car.g);
  const dogs = DOGS.map((d) => { const o = Q.dog(d.color, d.dark); root.add(o.g); return o; });
  const tree = Q.appleTree(); tree.position.set(...[TREE[0], 0, TREE[1]] as [number, number, number]); root.add(tree);
  const cam = Q.photoCamera(); cam.position.set(PHOTO.cam[0], 0, PHOTO.cam[1]); cam.rotation.y = PI; root.add(cam);
  const water = Q.waterStand(); water.position.set(WATER[0], 0, WATER[1]); water.rotation.y = -PI / 2; root.add(water);
  // público a los dos lados de la llegada (dos filas)
  const spots: [number, number, number][] = [];
  for (let z = -1; z <= 13; z += 0.78) for (const s of [-1, 1]) for (const row of [0, 1]) {
    if (s > 0 && z > 10.6 && z < 13.2 && row === 0) continue; // deja ver al fotógrafo
    spots.push([R(z, s * (2.75 + row * 0.85)) + Math.sin(z * 7.1 + row) * 0.15, z + row * 0.35, s > 0 ? -PI / 2 : PI / 2]);
  }
  const crowd = buildCrowd(spots); root.add(crowd.g);
  const dust = buildDust(300); root.add(dust.g);
  const runnerIds = ['LZ', 'HK', 'R1', 'R2', 'R3', 'R4', 'R5', 'CV', 'CS'];
  const dustEms: DustEmitter[] = [
    ...runnerIds.map((id) => ({pos: (t: number) => { const p = SCRIPTS[id].pos(t); return p.x > 500 || (p.y ?? 0) > 0.1 ? null : {x: p.x, z: p.z}; }, rate: 6, size: 0.55, life: 1.2,
      on: (t: number) => { const a = SCRIPTS[id].pos(t - 0.05), b = SCRIPTS[id].pos(t + 0.05); return Math.hypot(a.x - b.x, a.z - b.z) / 0.1 > 1.4 && Math.hypot(a.x - b.x, a.z - b.z) < 2; }})),
    {pos: (t) => { const c = carAt(t); return c && c.speed > 1 ? {x: c.x - Math.sin(c.yaw) * 1.4, z: c.z - Math.cos(c.yaw) * 1.4} : null; }, rate: 16, size: 1.7, life: 2.4},
    ...DOGS.map((d) => ({pos: (t: number) => d.pos(t), rate: 7, size: 0.5, life: 1.0})),
  ];
  const crowdOn = (t: number) => t < 6.2 || (t >= 25.3 && t < 36.9) || (t >= 41.3 && t < 43.4) || t >= 52.8;
  const cheer = (t: number) => (t < 2.9 ? 0.35 : t < 6.2 ? 0.9 : t < 30.4 ? 1 : t < 31.8 ? 0.05 : t < 36.9 ? 0.4 : 1);
  return {
    hideNear: [cam, water, tree],
    update: (t) => {
      const c = carAt(t);
      car.g.visible = !!c;
      if (c) { car.g.position.set(c.x, 0, c.z); car.g.rotation.y = c.yaw; car.wheels.forEach((w) => (w.rotation.z = -c.dist / 0.46)); const shake = c.speed > 0.5 ? 0.012 : (t > 21.95 && t < 22.7 ? 0.03 : 0); car.g.position.y = Math.sin(t * 41) * shake; }
      dogs.forEach((o, i) => {
        const p = DOGS[i].pos(t); o.g.visible = !!p; if (!p) return;
        o.g.position.set(p.x, 0, p.z); o.g.rotation.y = p.yaw;
        const ph = (t - DOGS[i].delay) * 15 + i; o.pose(ph, 1, Math.max(0, Math.sin(t * 9 + i * 2)) > 0.6 ? 1 : 0);
      });
      arch.tape.visible = (t < 26.0) || (t > 31.8 && t < 42.95) || (t > 46.6 && t < 54.4);
      crowd.g.visible = crowdOn(t); if (crowd.g.visible) crowd.update(t, cheer(t));
      dust.update(t, dustEms, 1);
    },
  };
};

export const maraton: Story = {
  FPS, DUR_S, DURATION, VOICE_AT, CAST, SCRIPTS, SHOTS, BANGS, BIGS, KEYWORDS, WORDS,
  KICKS: [2.95, 15.0, 22.0, 25.95, 30.55, 35.45, 42.4, 50.6],
  WHITES: [[2.95, 0.1, 0.35], [28.3, 0.16, 0.8]],
  BLACKS: [],
  clear: [[R(0), 4, 9], [TREE[0], TREE[1], 5], [7, -8, 8]], old: true, dry: true, gaps: [[TREE[0], TREE[1], 4.5]], dress,
};
void runners;
