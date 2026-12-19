import * as THREE from 'three';
import type {ActorScript, Costume} from '../Character';
import {roadX} from '../world';
import {A, actor, arms, faces, G, leanAt, look, path, propsAt, sequence, smooth, clamp, Key} from './anim';
import type {Bang, Big, Cam, ShotDef, Story} from './engine';
import {buildArmy} from './props';
import {WORDS} from './karansebes_words';
// La batalla de Karánsebes (1788) en 1 minuto. Todo el guion de la película está aquí:
// reparto y vestuario, dónde está cada cosa, qué hace cada actor, las tomas (cámara y luz),
// los fogonazos y los textos grandes. Los tiempos salen de la voz (palabras.json + 0,3 s).
export const FPS = 30;
export const VOICE_AT = 0.3;
export const DUR_S = 58;
export const DURATION = DUR_S * FPS;
const PI = Math.PI;

// ---------------- reparto ----------------
const INF = (collar: string, extra: Partial<Costume> = {}): Costume => ({coat: '#ece7da', coatDark: '#cfc6b2', collar, seam: '#b9b09c', buttons: '#d4a23a', gloves: '#f2efe8', boots: '#2a2420', hat: 'kasket', hatColor: '#1d1d22', hatTrim: '#d4a23a', crossbelts: '#d9c79f', props: ['musket', 'musketBack'], ...extra});
const HUS = (shako: string, extra: Partial<Costume> = {}): Costume => ({coat: '#26407a', coatDark: '#182a52', collar: '#c8302c', seam: '#132144', buttons: '#e2b33c', frogging: '#e2b33c', gloves: '#e8dcc0', boots: '#1a1412', hat: 'shako', hatColor: shako, hatTrim: '#e2b33c', plume: '#f4f1ea', mustache: '#1d1612', props: ['cup', 'musket'], ...extra});
const TURK = (coat: string, dark: string, sash: string, extra: Partial<Costume> = {}): Costume => ({coat, coatDark: dark, collar: '#e2b33c', seam: dark, buttons: '#e2b33c', sash, gloves: '#d9c7a0', boots: '#a8232a', hat: 'turban', hatColor: '#f1ece0', hatTrim: '#b8282a', mustache: '#1d1612', coatLen: 0.12, props: ['saber'], ...extra});
export const CAST: Record<string, {costume: Costume; cloth?: boolean}> = {
  I1: {costume: INF('#b3262a')},
  I2: {costume: INF('#2e5aa8')},
  I3: {costume: INF('#3f7a3a', {mustache: '#4a3220'})},
  I4: {costume: INF('#d9772a', {mustache: '#2a1d14'})},
  I5: {costume: INF('#b3262a')},
  I6: {costume: INF('#6a3a8a', {beard: '#5a4030'})},
  H1: {costume: HUS('#1a1a1e', {scarf: ['#c8302c', '#f4f1ea']}), cloth: true},
  H2: {costume: HUS('#a8232a')},
  H3: {costume: HUS('#1f5a36')},
  TR: {costume: {coat: '#7b5a3c', coatDark: '#5a3f28', collar: '#d9c7a0', seam: '#4a3220', buttons: '#9a8a70', gloves: '#5a4a3a', boots: '#4a3020', hat: 'widehat', beard: '#8a8480', props: ['lantern', 'bottle']}},
  OF: {costume: {coat: '#f2efe6', coatDark: '#d9d2c0', collar: '#b3262a', seam: '#c8bfa8', buttons: '#e2b33c', frogging: '#e2b33c', sash: '#e2b33c', gloves: '#f6f4ee', boots: '#151515', hat: 'bicorne', hatColor: '#151517', hatTrim: '#e2b33c', plume: '#3f9a4a', mustache: '#8a8480', props: ['saber']}},
  K1: {costume: TURK('#2f6e4e', '#1f4f37', '#b8282a')},
  K2: {costume: TURK('#9e2b25', '#6e1c18', '#e2b33c')},
  K3: {costume: TURK('#2c3f7a', '#1c2a52', '#b8282a', {props: []})},
};
export type ActorId = keyof typeof CAST;

// ---------------- lugares ----------------
export const CAMP = {
  tents: [[15.2, -3, -PI / 2], [17.6, -7.0, -PI / 2], [4.6, -14.8, 0.2], [8.4, -16.8, 0], [4.2, -1.8, PI / 2], [12.2, 1.8, PI], [18.5, -16.5, -PI / 2], [2.9, -8.6, PI / 2], [17.2, 1.5, -2.4]] as [number, number, number][],
  fires: [[10.0, -10.0], [8.0, -8.9], [13.2, -1.0], [5.6, -12.0]] as [number, number][],
  cart: [14.4, -7.2, 0.4] as [number, number, number],
  flags: [[8.6, -4.6], [3.2, -5.6]] as [number, number][],
  ottoFlag: [9.4, -10.6] as [number, number],
};
// barriles sueltos: junto al comerciante hasta "Todos", después alrededor de los húsares
export const GROUND_BARRELS = (t: number): [number, number, number, number][] => t < 18.6
  ? [[13.0, -8.9, 0, 0], [12.25, -8.45, 0, 0], [13.3, -8.1, 0, 0]]
  : t < 48.45 ? [[12.0, -11.6, 0, 0], [12.6, -12.1, 0, 0], [11.4, -12.1, 0, 0], [12.1, -12.6, 0, 0], [11.6, -11.1, 0, 0]]
  : [[12.0, -11.6, PI / 2, 0.3], [12.9, -12.4, 0, 0], [11.2, -12.6, PI / 2, 1.9], [12.4, -13.4, 0, 0], [10.6, -11.1, PI / 2, -0.6]];
export const CART_LOADED = (t: number) => t < 18.6;

// ---------------- ayudas para escribir guiones ----------------
const stand = (x: number, z: number, yaw: number, t0 = -10): [ReturnType<typeof path>, [number, number][], number] => [path([[t0, x, z], [t0 + 0.1, x, z]]), [[t0, yaw]], yaw];
const walkTo = (keys: Key[], yaw: [number, number][] = [], y0 = 0): [ReturnType<typeof path>, [number, number][], number] => [path(keys), yaw, y0];
const P = (pc: [ReturnType<typeof path>, [number, number][], number]) => ({path: pc[0], yaw: pc[1], y0: pc[2]});
// mirar a un punto desde una posición fija (rumbo)
const face2 = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
const marchArms = arms([[0, A(0.12, 0.25, 0.35), A(0.55, 0.1, 2.3, -0.5)]], 0.5); // mano derecha sujeta el mosquete al hombro
const flagArms = arms([[0, A(0.12, 0.25, 0.35), A(0.35, 0.55, 1.5, 0.2)]], 0.4);

// marcha (tomas 1 y 2): fila que avanza por el camino hacia +z a paso de marcha
const MARCH_V = 1.29;
const marchPos = (lane: number, back: number, t0: number) => {
  const keys: Key[] = [];
  for (let k = 0; k <= 8; k++) { const t = t0 + k; const z = -7 - back + (t + 0.6) * MARCH_V; keys.push([t, roadX(z) + lane, z, false]); }
  keys[0][3] = true; keys[keys.length - 1][3] = true;
  // arranque antes de empezar la película (ya vienen caminando)
  keys[0][0] -= 3; keys[0][2] -= 3 * MARCH_V; keys[0][1] = roadX(keys[0][2]) + lane;
  return path(keys);
};
const marcher = (lane: number, back: number, f: ActorScript['face'], flag = false): ActorScript => actor({
  path: marchPos(lane, back, -1), arms: flag ? flagArms : marchArms,
  look: look([[0, 0.05, lane * -0.08, 0]]), face: f, props: propsAt([[0, flag ? [] : ['musketBack']]]),
});

// ================= GUIONES =================
export const SCRIPTS: Record<ActorId, ActorScript> = {} as any;

// ---- oficial: encabeza la marcha, luego grita "¡HALT!" subido a una caja, luego huye ----
SCRIPTS.OF = sequence([
  [-10, actor({path: marchPos(0, -2.4, -1), arms: arms([[0, G.REST, A(0.2, 0.3, 0.6)], [5.4, G.REST, A(0.15, 1.35, 0.2, 0.3)], [6.4, G.REST, A(0.2, 0.3, 0.6)]]), look: look([[0, 0, 0, 0], [5.3, 0.12, 0, 0]]), face: faces([[0, 'smug', 'smirk'], [5.3, 'dot', 'yell', 'angry', true]]), props: propsAt([[0, ['saber']]])})],
  [37.75, actor({...P(stand(8.0, -6.0, 0)), lift: () => 0.5, acts: [], arms: arms([[37.75, G.UP, G.UP], [38.4, G.STOP, G.FIST], [39.2, G.PANIC, G.PANIC], [40.1, G.STOP, G.STOP], [40.6, G.UP, G.FIST]], 1, [[39.2, 40.0]]),
    look: look([[37.75, 0.15, 0.2, 0], [38.6, 0.2, -0.25, 0], [39.3, 0.3, 0, 0], [40.2, 0.1, 0.3, 0]]), face: faces([[37.75, 'wide', 'yell', 'angry', true], [40.0, 'dot', 'yell', 'angry', true]]), lean: leanAt([[37.75, 0, 0], [39.2, -0.15, 0], [40.0, 0.05, 0]]), props: propsAt([[0, ['saber']]])})],
  [44.5, actor({path: path([[44.3, 8.6, -6.5], [46.4, 13.5, -2.0]]), arms: arms([[44.3, G.PANIC, G.UP]], 1, [[44.3, 46.4]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]]), props: propsAt([[0, ['saber']]])})],
]);

// ---- infantería ----
const fMarch = (seed: number) => faces([[0, 'dot', 'smile'], [3.0 + seed * 0.3, 'smug', 'smirk']], seed);
SCRIPTS.I1 = sequence([
  [-10, marcher(-1.0, 0, fMarch(1))],
  // duelo de miradas junto al fuego (toma 3b)
  [8.95, actor({...P(stand(6.3, -6.3, PI / 2)), acts: [{clip: 'Idle_Gun_Pointing', a: 8.95, fi: 0.01}], arms: arms([[0, G.NONE, G.NONE]], 0.3), look: look([[8.95, 0, 0, 0], [10.0, -0.05, 0, 0.12]]), face: faces([[8.95, 'dot', 'flat', 'angry'], [10.1, 'smug', 'frown', 'angry']]), props: propsAt([[0, ['musket']]])})],
  // solo en la oscuridad, mira a todos lados (10a) y apunta (10b)
  [33.65, actor({...P(stand(4.2, -6.4, PI * 0.9)), yaw: [[33.65, PI * 0.9], [35.0, PI * 1.08]], acts: [{clip: 'Idle_Gun', a: 33.6, b: 35.1, fi: 0.01}, {clip: 'Idle_Gun_Pointing', a: 35.1, b: 36.9, fi: 0.15}, {clip: 'Gun_Shoot', a: 36.9, once: true}, {clip: 'HitRecieve_2', a: 37.25, once: true, rate: 0.8}],
    arms: arms([[0, G.NONE, G.NONE]], 0.4), look: look([[33.65, 0, 0.5, 0], [34.15, 0.05, -0.55, 0.1], [34.7, 0, 0.35, 0], [35.1, 0, 0, 0]]),
    face: faces([[33.65, 'wide', 'frown', 'worried', false, [0.8, 0]], [34.15, 'wide', 'frown', 'worried', false, [-0.8, 0]], [34.7, 'wide', 'o', 'worried', false, [0.6, 0]], [35.1, 'dot', 'flat', 'angry'], [36.9, 'closed', 'yell', 'angry'], [37.3, 'wide', 'o', 'worried']]), props: propsAt([[0, ['musket']]])})],
  // huye corriendo y disparando hacia atrás (12b)
  [44.5, actor({path: path([[44.3, 9.0, -8.6], [46.4, 13.0, -14.0], [48.5, 20.5, -15.0]]), arms: arms([[44.3, G.PANIC, G.PANIC]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);
SCRIPTS.I2 = sequence([
  [-10, marcher(0, 0, fMarch(2), true)],
  // llega y pide un trago (6a), empuja (7a), escucha confundido (11b) y huye (11c/12)
  [19.0, actor({path: path([[18.6, 5.4, -11.2], [21.45, 9.5, -11.0]]), yaw: [[21.6, PI / 2]], acts: [{clip: 'HitRecieve_2', a: 24.75, once: true}],
    arms: arms([[18.6, G.REST, G.REST], [20.9, G.REST, G.ASK], [22.3, G.HIP, G.ASK], [23.15, G.HIP, G.HIP], [23.72, G.PUSH, G.PUSH], [24.2, G.FIST, G.FIST], [24.75, G.UP, G.UP], [25.2, G.FIST, G.STOP]], 1, [[24.2, 24.7], [25.2, 25.9]]),
    look: look([[18.6, 0, 0, 0], [20.9, 0.05, 0, 0.15], [23.1, -0.1, 0, 0]]), lean: leanAt([[18.6, 0, 0], [23.72, 0.35, 0], [24.2, 0.05, 0], [24.75, -0.2, 0], [25.1, 0.1, 0]]),
    face: faces([[18.6, 'happy', 'grin'], [20.9, 'dot', 'smile', 'up', true], [22.5, 'dot', 'o', 'worried'], [23.1, 'smug', 'frown', 'angry'], [23.7, 'closed', 'yell', 'angry', true], [24.75, 'wide', 'o', 'worried'], [25.1, 'dot', 'yell', 'angry', true]])})],
  [41.1, actor({...P(stand(6.95, -11.2, 0.12)), arms: arms([[41.1, G.REST, G.REST], [43.66, G.PANIC, G.PANIC]], 1, [[43.66, 44.5]]), acts: [{clip: 'HitRecieve', a: 43.62, once: true}],
    look: look([[41.1, 0.1, 0, 0.25], [42.4, 0.15, 0.1, -0.3], [43.66, 0.2, 0, 0]]), face: faces([[41.1, 'dot', 'flat', 'up', false, [0, -0.8]], [42.4, 'smug', 'flat', 'up', false, [0.7, -0.5]], [43.62, 'wide', 'o', 'worried']])})],
  [44.5, actor({path: path([[44.3, 6.95, -11.2], [46.4, 2.0, -15.5], [48.5, -2.0, -21.0]]), arms: arms([[44.3, G.PANIC, G.PANIC]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);
SCRIPTS.I3 = sequence([
  [-10, marcher(1.0, 0, fMarch(3))],
  [19.0, actor({path: path([[18.9, 5.0, -12.6], [21.6, 8.3, -11.75]]), yaw: [[21.8, PI / 2 + 0.1]], arms: arms([[18.9, G.REST, G.REST], [23.6, G.FIST, G.PUSH], [24.3, G.PUSH, G.PUSH], [24.8, G.FIST, G.FIST]], 1, [[23.6, 25.9]]),
    lean: leanAt([[18.9, 0, 0], [24.3, 0.3, 0], [24.8, 0, 0.1]]), face: faces([[18.9, 'dot', 'smile'], [22.5, 'smug', 'frown', 'angry'], [23.6, 'dot', 'yell', 'angry', true]])})],
  [41.1, actor({...P(stand(7.5, -10.4, 0)), arms: arms([[41.1, G.HIP, G.REST], [43.66, G.PANIC, G.PANIC]], 1, [[43.66, 44.5]]), acts: [{clip: 'HitRecieve_2', a: 43.6, once: true}],
    look: look([[41.1, 0.05, -0.1, -0.25], [42.6, 0.1, -0.2, 0.2], [43.62, 0.15, 0, 0]]), face: faces([[41.1, 'dot', 'flat', 'up', false, [-0.6, -0.4]], [42.8, 'smug', 'smirk', 'up'], [43.6, 'wide', 'yell', 'worried', true]])})],
  [44.5, actor({path: path([[44.4, 7.5, -10.4], [46.4, 10.5, -3.5], [48.5, 13.0, 3.0]]), arms: arms([[44.3, G.UP, G.PANIC]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);
SCRIPTS.I4 = sequence([
  [-10, marcher(-1.0, 1.7, fMarch(4))],
  [6.6, actor({...P(stand(10.6, -8.2, face2(10.6, -8.2, 9.3, -7.3))), arms: arms([[6.6, G.HIP, G.REST], [7.9, G.HIP, G.SMALL]]), look: look([[6.6, 0, 0, 0.1]], [], [[7.2, 7.6]]), face: faces([[6.6, 'happy', 'smile'], [7.9, 'happy', 'grin', 'none', true]])})],
  [19.0, actor({path: path([[18.4, 4.6, -10.2], [21.3, 7.5, -10.75]]), yaw: [[21.5, PI / 2 - 0.1], [26.0, PI / 2 + 0.5]], acts: [{clip: 'Idle_Gun', a: 25.75, b: 26.2, fi: 0.15}, {clip: 'Gun_Shoot', a: 26.25, once: true, fi: 0.08}, {clip: 'Idle_Gun', a: 26.83, fi: 0.1}],
    arms: arms([[18.4, G.REST, G.REST], [23.6, G.FIST, G.REST], [25.75, G.NONE, G.NONE]], 1, [[23.6, 25.6]]), look: look([[18.4, 0, 0, 0], [25.75, 0.35, 0, 0], [26.6, 0.1, -0.3, 0]]),
    face: faces([[18.4, 'dot', 'smile'], [23.6, 'dot', 'yell', 'angry', true], [25.75, 'smug', 'frown', 'angry'], [26.25, 'closed', 'yell', 'angry'], [26.6, 'wide', 'o', 'worried']]), props: propsAt([[0, ['musketBack']], [25.6, ['musket']]])})],
  [44.5, actor({path: path([[44.2, 4.0, -7.0], [46.4, -0.5, -3.0], [48.5, -4.0, 1.0]]), arms: arms([[44.3, G.PANIC, G.UP]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);
SCRIPTS.I5 = sequence([
  [-10, marcher(0, 1.7, fMarch(5))],
  // el que grita "¡Vienen los turcos!" corriendo por el campamento (8a/8b)
  [27.2, actor({path: path([[26.4, 6.8, -19.5], [27.4, 6.85, -16.4, false], [31.6, 6.95, -2.6, false], [32.6, 7.0, 0.4]]), arms: arms([[26.4, G.PANIC, G.PANIC]], 1, [[26.4, 32.0]]),
    look: look([[26.4, 0.1, 0, 0], [28.0, 0.05, 0.4, 0], [28.6, 0.15, 0, 0], [29.8, 0.05, -0.4, 0], [30.4, 0.2, 0, 0]]), face: faces([[26.4, 'wide', 'yell', 'worried', true]]), lean: leanAt([[26.4, 0.1, 0]])})],
  [41.1, actor({...P(stand(8.05, -11.25, -0.1)), arms: arms([[41.1, G.REST, G.SCRATCH], [42.9, G.REST, G.REST], [43.66, G.PANIC, G.PANIC]], 1, [[43.66, 44.5]]), acts: [{clip: 'HitRecieve', a: 43.66, once: true}],
    look: look([[41.1, 0.1, 0.1, 0.3], [43.62, 0.15, 0, 0]]), face: faces([[41.1, 'smug', 'flat', 'up', false, [0, -0.7]], [42.6, 'dot', 'o', 'up'], [43.62, 'wide', 'yell', 'worried', true]])})],
  [44.5, actor({path: path([[44.5, 8.05, -11.25], [46.4, 14.5, -11.0], [48.5, 21.0, -13.0]]), arms: arms([[44.3, G.PANIC, G.PANIC]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);
SCRIPTS.I6 = sequence([
  [-10, marcher(1.0, 1.7, fMarch(6))],
  // charlando junto al fuego (3a) y se sobresalta cuando pasa el que grita (8a)
  [6.6, actor({...P(stand(9.3, -7.3, face2(9.3, -7.3, 10.6, -8.2))), arms: arms([[6.6, G.REST, G.SMALL], [7.6, G.OPEN, G.SMALL], [8.3, G.SMALL, G.OPEN]]), face: faces([[6.6, 'happy', 'grin', 'none', true]])})],
  [27.2, actor({...P(stand(9.3, -7.6, -2.0)), yaw: [[27.2, -2.0], [28.2, -1.6]], acts: [{clip: 'HitRecieve', a: 27.95, once: true}], arms: arms([[27.2, G.REST, G.REST], [27.95, G.UP, G.UP], [28.6, G.SHRUG, G.SHRUG]]),
    look: look([[27.2, 0, 0, 0], [27.9, 0.1, 0.3, 0], [28.6, 0, 0.6, 0]]), face: faces([[27.2, 'dot', 'smile'], [27.95, 'wide', 'o', 'worried']])})],
  [41.1, actor({...P(stand(7.55, -12.3, 0.05)), arms: arms([[41.1, G.CROSS, G.CROSS], [43.66, G.PANIC, G.PANIC]], 1, [[43.66, 44.5]]), acts: [{clip: 'HitRecieve_2', a: 43.7, once: true}],
    face: faces([[41.1, 'smug', 'flat', 'up', false, [0.5, -0.5]], [43.7, 'wide', 'o', 'worried']])})],
  [44.5, actor({path: path([[44.4, 7.55, -12.3], [46.4, 3.0, -4.0], [48.5, 1.5, 2.0]]), arms: arms([[44.3, G.PANIC, G.PANIC]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);

// ---- húsares ----
// llegan explorando (4a), compran (4b/5), dicen que no (6), empujones (7), duelo (3b, 10), huyen (12)
const HZ = -19.2;
const hussarWalk = (dx: number, back: number, stopX: number, stopZ: number, t0: number) => path([[t0, 11.2 + dx, HZ - 1 - back], [13.45 + back * 0.1, stopX, stopZ]]);
SCRIPTS.H1 = sequence([
  [11.25, actor({path: hussarWalk(0, 0, 11.75, -11.4, 8.0), yaw: [[13.5, 0], [16.6, 0.15]], arms: arms([[11.25, A(0.15, 0.3, 0.5), A(0.15, 0.3, 0.5)], [12.2, G.SMALL, G.POINT], [12.9, G.REST, G.REST], [14.3, G.OPEN, G.OPEN], [16.7, G.DRINK, G.REST], [17.3, G.REST, G.REST], [17.6, G.REST, G.STOP]]),
    look: look([[11.25, 0, 0.35, 0], [11.9, 0.05, -0.3, 0], [12.6, 0, 0, 0], [13.5, 0.05, 0, 0.1], [14.3, -0.1, 0.25, 0]]),
    face: faces([[11.25, 'dot', 'smile', 'none', true], [12.6, 'dot', 'smile'], [13.4, 'wide', 'o', 'up', false, [0.3, 0]], [14.3, 'happy', 'grin'], [16.7, 'closed', 'smile'], [17.3, 'happy', 'grin', 'none', true]]),
    props: propsAt([[0, []], [16.4, ['cup']]])})],
  [18.6, actor({...P(stand(11.3, -10.9, PI)), arms: arms([[18.6, G.CHEER, G.CHEER]], 1, [[18.6, 19.6]]), face: faces([[18.6, 'happy', 'grin', 'none', true]]), props: propsAt([[0, ['cup']]])})],
  [19.6, actor({...P(stand(11.0, -10.9, -PI / 2)), acts: [{clip: 'HitRecieve', a: 23.9, once: true}], arms: arms([[19.6, G.DRINK, G.REST], [20.4, G.REST, G.HIP], [21.9, G.CROSS, G.CROSS], [23.9, G.UP, G.UP], [24.55, G.PUSH, G.PUSH], [25.0, G.FIST, G.FIST]], 1, [[25.0, 25.9]]),
    look: look([[19.6, 0, 0, 0], [21.9, 0.1, 0, -0.1], [23.9, 0.2, 0, 0], [24.5, -0.1, 0, 0]], [[22.95, 23.5]]), lean: leanAt([[19.6, 0, 0], [21.9, -0.08, 0], [23.9, -0.3, 0], [24.55, 0.35, 0], [25.0, 0.05, 0]]),
    face: faces([[19.6, 'closed', 'smile'], [20.4, 'dot', 'smile'], [21.0, 'smug', 'smirk', 'none'], [22.4, 'smug', 'smirk', 'angry', true], [23.4, 'smug', 'smirk', 'angry'], [23.9, 'wide', 'o', 'angry'], [24.5, 'closed', 'yell', 'angry', true]]),
    props: propsAt([[0, ['cup']], [21.85, []]])})],
  [44.5, actor({path: path([[44.3, 11.0, -10.9], [46.4, 15.0, -16.5], [48.5, 19.0, -22.0]]), arms: arms([[44.3, G.PANIC, G.PANIC]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);
SCRIPTS.H2 = sequence([
  [8.95, actor({...P(stand(9.2, -6.3, -PI / 2)), acts: [{clip: 'Idle_Gun_Pointing', a: 8.95, fi: 0.01}], arms: arms([[0, G.NONE, G.NONE]], 0.3), look: look([[8.95, 0, 0, 0], [10.2, -0.05, 0, -0.1]]), face: faces([[8.95, 'smug', 'frown', 'angry'], [10.0, 'dot', 'flat', 'angry']]), props: propsAt([[0, ['musket']]])})],
  [11.25, actor({path: hussarWalk(0.65, 1.3, 12.45, -12.0, 7.4), yaw: [[13.6, -0.1]], arms: arms([[11.25, G.REST, A(0.15, 0.3, 0.5)], [14.3, G.OPEN, G.SMALL], [16.6, G.REST, G.DRINK], [17.4, G.REST, G.REST]]),
    look: look([[11.25, 0, -0.3, 0], [12.4, 0, 0.2, 0], [13.4, 0.05, 0, 0]]), face: faces([[11.25, 'dot', 'smile'], [13.4, 'wide', 'o', 'up'], [14.3, 'happy', 'grin', 'none', true], [16.6, 'closed', 'smile'], [17.4, 'happy', 'grin']]),
    props: propsAt([[0, []], [16.4, ['cup']]])})],
  [18.6, actor({...P(stand(12.7, -11.2, PI - 0.3)), arms: arms([[18.6, G.CHEER, G.UP]], 1, [[18.6, 19.6]]), face: faces([[18.6, 'happy', 'grin', 'none', true]]), props: propsAt([[0, ['cup']]])})],
  [19.6, actor({...P(stand(12.9, -11.2, -2.0)), arms: arms([[19.6, G.REST, G.DRINK], [21.0, G.HIP, G.HIP], [23.6, G.PUSH, G.FIST], [24.4, G.FIST, G.PUSH]], 1, [[23.6, 25.9]]),
    lean: leanAt([[19.6, 0, 0], [23.6, 0.3, 0], [24.4, 0.05, 0]]), face: faces([[19.6, 'happy', 'smile'], [21.0, 'smug', 'smirk'], [23.6, 'dot', 'yell', 'angry', true]]), props: propsAt([[0, ['cup']], [21.0, []]])})],
  [44.5, actor({path: path([[44.2, 10.5, -6.0], [46.4, 15.5, -10.0], [48.5, 21.0, -13.5]]), runAs: 'Run_Shoot', arms: arms([[44.3, G.NONE, G.NONE]]), face: faces([[44.3, 'closed', 'yell', 'angry', true]]), props: propsAt([[0, ['musket']]])})],
]);
SCRIPTS.H3 = sequence([
  [11.25, actor({path: hussarWalk(-0.6, 2.0, 11.1, -12.25, 7.0), yaw: [[13.7, 0.1]], arms: arms([[11.25, A(0.15, 0.3, 0.5), G.REST], [14.3, G.SMALL, G.OPEN], [16.8, G.DRINK, G.REST]]), look: look([[11.25, 0, 0.2, 0], [12.8, 0, -0.3, 0], [13.4, 0.05, 0.1, 0]]),
    face: faces([[11.25, 'dot', 'smile'], [13.4, 'wide', 'grin', 'up'], [16.8, 'closed', 'grin']]), props: propsAt([[0, []], [16.4, ['cup']]])})],
  [18.6, actor({...P(stand(12.0, -13.15, PI - 0.1)), lift: () => 0.0, acts: [], arms: arms([[18.6, A(0.45, 0.9, 1.4), A(0.45, 0.9, 1.4)]]), lean: leanAt([[18.6, 0.35, 0]]), face: faces([[18.6, 'happy', 'grin']])})],
  [19.6, actor({...P(stand(12.3, -12.7, -1.2)), arms: arms([[19.6, G.REST, G.REST], [21.0, G.SHRUG, G.REST], [21.8, G.HIP, G.HIP]]), face: faces([[19.6, 'dot', 'smile'], [21.0, 'smug', 'smirk']])})],
  // la sombra que se acerca en la oscuridad y el duelo (10a/10b)
  [33.65, actor({path: path([[33.0, 3.2, -13.6], [35.1, 3.8, -10.0]]), yaw: [[35.2, 0.15]], acts: [{clip: 'Idle_Gun_Pointing', a: 35.3, b: 36.9, fi: 0.15}, {clip: 'Gun_Shoot', a: 36.92, once: true}, {clip: 'HitRecieve', a: 37.25, once: true, rate: 0.8}],
    arms: arms([[33.0, G.REST, G.REST], [35.3, G.NONE, G.NONE]]), look: look([[33, 0, 0, 0]]), face: faces([[33.0, 'dot', 'flat', 'worried'], [35.3, 'dot', 'flat', 'angry'], [36.92, 'closed', 'yell', 'angry'], [37.3, 'wide', 'o', 'worried']]), props: propsAt([[0, ['musket']]])})],
  [44.5, actor({path: path([[44.3, 10.0, -5.0], [46.4, 15.2, -9.2], [48.5, 20.5, -12.5]]), arms: arms([[44.3, G.PANIC, G.UP]], 1, [[44.3, 48.5]]), face: faces([[44.3, 'wide', 'yell', 'worried', true]])})],
]);

// ---- comerciante ----
SCRIPTS.TR = sequence([
  [11.25, actor({...P(stand(12.35, -9.55, PI)), acts: [{clip: 'Wave', a: 13.3, b: 14.6, fi: 0.2}],
    arms: arms([[11.25, G.REST, G.REST], [14.6, G.OPEN, G.OPEN], [15.1, A(0.6, 0.3, 0.9), G.POINT], [16.0, G.OPEN, G.SMALL], [16.8, G.SMALL, G.SMALL], [17.6, G.REST, G.UP], [17.85, G.SHRUG, G.CHEER]], 1, [[16.8, 17.5]]),
    look: look([[11.25, 0, 0, 0], [15.1, -0.1, -0.6, 0.1], [15.9, 0.05, 0, 0]]), face: faces([[11.25, 'happy', 'grin', 'none', true], [15.1, 'smug', 'smirk', 'up', true], [16.8, 'happy', 'grin', 'none'], [17.6, 'wide', 'grin', 'up', true]]),
    props: propsAt([[0, ['lantern']], [16.6, []]])})],
  [18.6, actor({path: path([[18.6, 13.4, -9.6], [19.6, 14.8, -11.4]]), arms: arms([[18.6, G.CHEER, G.UP]], 1, [[18.6, 19.6]]), face: faces([[18.6, 'happy', 'grin', 'none', true]]), props: propsAt([[0, ['bottle']]])})],
]);

// ---- turcos (dos días después) ----
const turkWalk = (dx: number, back: number) => path([[45.5 + back * 0.6, roadX(-22.5 - back) + dx, -22.5 - back], [51.6, roadX(-14.2 - back) + dx * 0.8, -14.2 - back, false], [54.6, 4.4 + dx * 0.9, -10.8 - back * 0.8]]);
SCRIPTS.K1 = actor({path: turkWalk(0, 0), yaw: [[54.4, 0.1]],
  arms: arms([[47, G.REST, A(0.2, 0.35, 0.6)], [52.0, G.REST, G.REST], [52.7, G.SCRATCH, G.REST], [53.85, G.SHRUG, G.SHRUG], [55.2, G.OPEN, G.CHEER], [56.4, G.SHRUG, G.SHRUG]]),
  look: look([[47, 0, 0, 0], [51.8, 0.05, 0.6, 0], [52.4, 0.05, -0.6, 0], [53.1, 0.1, 0.3, 0.2], [53.85, 0, 0, 0.15]]),
  face: faces([[47, 'smug', 'smirk'], [51.8, 'dot', 'o', 'up', false, [0.7, 0]], [52.4, 'dot', 'o', 'up', false, [-0.7, 0]], [53.1, 'smug', 'flat', 'up'], [53.85, 'smug', 'smirk', 'up', true], [55.3, 'happy', 'grin', 'none', true]]), props: propsAt([[0, ['saber']]])});
SCRIPTS.K2 = actor({path: turkWalk(0.95, 1.0), yaw: [[54.8, -0.35]], arms: arms([[47, A(0.2, 0.35, 0.6), G.REST], [52.0, G.HIP, G.REST], [54.3, G.UP, G.CHEER], [55.4, G.CHEER, G.FIST]], 1, [[55.4, 58]]),
  look: look([[47, 0, 0.2, 0], [52.0, 0, -0.5, 0], [53, 0.05, 0.4, 0]]), face: faces([[47, 'dot', 'smile'], [52.0, 'dot', 'o', 'up'], [54.3, 'happy', 'grin', 'none', true]], 1.3), props: propsAt([[0, ['saber']]])});
SCRIPTS.K3 = actor({path: turkWalk(-0.95, 1.7), yaw: [[55.0, 0.35]], arms: arms([[47, A(0.12, 0.25, 0.35), A(0.35, 0.55, 1.5, 0.2)], [54.5, G.CHEER, A(0.35, 0.55, 1.5, 0.2)]], 0.6),
  look: look([[47, 0, -0.2, 0], [52.4, 0.05, 0.5, 0]]), face: faces([[47, 'dot', 'smile'], [52.4, 'dot', 'o', 'up'], [54.5, 'happy', 'grin', 'none', true]], 2.1)});
// banderas que llevan los actores: [actor, tipo, desde, hasta]
export const CARRY: [ActorId, 'austria' | 'ottoman', number, number][] = [['I2', 'austria', -10, 8.0], ['K3', 'ottoman', 46, 99]];

// ================= TOMAS =================
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, u: number) => a.clone().lerp(b, u);
const at = (id: ActorId, t: number) => { const p = SCRIPTS[id].pos(t); return V(p.x, 0, p.z); };
const mid = (ids: ActorId[], t: number) => ids.reduce((s, id) => s.add(at(id, t)), V(0, 0, 0)).multiplyScalar(1 / ids.length);
// movimiento de grúa/dolly con freno suave
const dolly = (p0: THREE.Vector3, p1: THREE.Vector3, t0: THREE.Vector3, t1: THREE.Vector3, f0: number, f1: number, ease = (u: number) => u) => (_t: number, u: number): Cam => { const k = ease(u); return {pos: lerpV(p0, p1, k), target: lerpV(t0, t1, k), fov: f0 + (f1 - f0) * k}; };
const easeOut = (u: number) => 1 - (1 - u) ** 2;
const easeIO = (u: number) => smooth(u);

export const SHOTS: ShotDef[] = [
  // 1 · marcha de frente, cámara casi a ras del suelo que sube (1788 · cien mil)
  {t0: 0, t1: 3.45, light: 'dusk', army: true, cast: ['OF', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6'],
    cam: (t, u) => { const f = at('OF', t); return {pos: V(roadX(f.z + 9) + 0.9, 0.45 + 1.3 * easeIO(u), f.z + 9.6 - u * 0.8), target: V(roadX(f.z - 3) + 0.1, 1.5 - 0.1 * u, f.z - 3), fov: 30}; }, leaves: [0, 0]},
  // 2 · de costado, la cámara acompaña la columna (austriacos marchaban a la guerra)
  {t0: 3.45, t1: 6.6, light: 'dusk', army: true, cast: ['OF', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6'],
    cam: (t, u) => { const c = at('I3', t); return {pos: V(c.x + 4.6, 1.25, c.z + 3.2 - u * 0.6), target: V(c.x + 0.25, 1.5, c.z + 0.15), fov: 30 - u * 3}; }, shake: 0.4},
  // 3a · noche en el campamento, grúa que baja
  {t0: 6.6, t1: 8.95, light: 'night', cast: ['I6', 'I4'], cam: dolly(V(1.5, 7.5, 5.5), V(3.0, 3.2, 2.8), V(10, 0.5, -8), V(9.2, 1.0, -7.2), 34, 32, easeOut), leaves: [8, -6]},
  // 3b · duelo de miradas con el fuego detrás (contra ellos mismos)
  {t0: 8.95, t1: 11.25, light: 'night', cast: ['I1', 'H2'], cam: dolly(V(4.7, 1.95, -5.95), V(5.1, 1.9, -6.05), V(9.2, 1.75, -6.4), V(9.2, 1.8, -6.35), 30, 26, easeIO), leaves: [8, -6]},
  // 4a · los húsares exploran (cámara retrocede delante de ellos)
  {t0: 11.25, t1: 13.25, light: 'night', cast: ['H1', 'H2', 'H3'], cam: (t, u) => { const c = mid(['H1', 'H2', 'H3'], t); return {pos: V(c.x + 0.9, 1.05, c.z + 4.6 - u * 0.3), target: V(c.x, 1.45, c.z), fov: 30}; }, shake: 0.5},
  // 4b · encuentran al comerciante y sus barriles (por encima del hombro, se acerca a los barriles)
  {t0: 13.25, t1: 16.6, light: 'night', cast: ['H1', 'H2', 'H3', 'TR'], cam: dolly(V(11.15, 1.95, -13.1), V(11.35, 1.75, -12.55), V(12.35, 1.65, -9.55), V(12.65, 1.05, -8.8), 30, 24, easeIO)},
  // 5a · compraron (beben y pagan)
  {t0: 16.6, t1: 18.6, light: 'night', cast: ['H1', 'H2', 'H3', 'TR'], cam: dolly(V(12.2, 1.7, -6.0), V(12.1, 1.65, -6.6), V(11.8, 1.45, -11.4), V(11.8, 1.45, -11.4), 34, 32, easeIO)},
  // 5b · todos (abrazados a los barriles; el comerciante se va feliz)
  {t0: 18.6, t1: 19.6, light: 'night', cast: ['H1', 'H2', 'H3', 'TR'], cam: dolly(V(12.0, 1.25, -18.9), V(12.0, 1.2, -18.4), V(12.0, 1.2, -11.8), V(12.0, 1.2, -11.8), 36, 35)},
  // 6a · llega la infantería y pide un trago (por encima del hombro de un húsar)
  {t0: 19.6, t1: 21.85, light: 'night', cast: ['H1', 'H2', 'H3', 'I2', 'I3', 'I4'], cam: dolly(V(13.4, 1.75, -10.3), V(13.1, 1.7, -10.5), V(9.0, 1.35, -11.1), V(9.3, 1.4, -11.1), 30, 28, easeIO)},
  // 6b · el húsar dice que no
  {t0: 21.85, t1: 23.6, light: 'night', cast: ['H1', 'H2', 'H3', 'I2', 'I3'], cam: dolly(V(8.9, 1.6, -10.25), V(9.4, 1.65, -10.45), V(11.0, 1.9, -10.9), V(11.0, 1.95, -10.9), 24, 21, easeIO)},
  // 7a · empujones y gritos (cámara en mano)
  {t0: 23.6, t1: 25.9, light: 'night', cast: ['H1', 'H2', 'H3', 'I2', 'I3', 'I4'], cam: dolly(V(7.5, 2.75, -10.95), V(7.8, 2.6, -11.0), V(11.3, 1.35, -11.2), V(11.4, 1.35, -11.15), 32, 30), shake: 2.2},
  // 7b · alguien disparó
  {t0: 25.9, t1: 27.2, light: 'night', cast: ['I4', 'I2', 'H1'], cam: dolly(V(8.75, 0.75, -13.85), V(8.6, 0.8, -13.5), V(7.6, 1.65, -10.75), V(7.65, 1.7, -10.75), 30, 27, easeOut), shake: 0.6},
  // 8a · "¡Los turcos!": corre hacia la cámara por el campamento
  {t0: 27.2, t1: 29.05, light: 'night', cast: ['I5'], cam: (t) => { const c = at('I5', t); return {pos: V(c.x + 1.0, 0.75, c.z + 5.6), target: V(c.x + 0.1, 1.35, c.z), fov: 30}; }, shake: 1.0},
  // 8b · primer plano mientras grita
  {t0: 29.05, t1: 31.6, light: 'night', cast: ['I5'], cam: (t) => { const c = at('I5', t); return {pos: V(c.x + 0.35, 1.75, c.z + 2.5), target: V(c.x, 1.75, c.z), fov: 26}; }, shake: 1.4},
  // 9 · no había ni un solo turco (campo vacío bajo la luna)
  {t0: 31.6, t1: 33.65, light: 'night', cast: [], cam: dolly(V(-2.0, 1.4, -22.0), V(-2.6, 1.45, -24.0), V(-18, 2.2, -62), V(-18, 2.3, -62), 34, 33), leaves: [-3, -26]},
  // 10a · en la oscuridad mira a todos lados; una sombra se acerca
  {t0: 33.65, t1: 35.5, light: 'night', cast: ['I1', 'H3'], cam: dolly(V(5.6, 1.9, -1.4), V(5.4, 1.9, -2.3), V(3.7, 1.45, -9.8), V(3.7, 1.45, -9.8), 30, 28, easeIO), focus: () => V(4.2, 1.7, -6.4)},
  // 10b · se apuntan y disparan entre compañeros
  {t0: 35.5, t1: 37.75, light: 'night', cast: ['I1', 'H3'], cam: dolly(V(3.42, 1.95, -11.75), V(3.52, 1.85, -11.35), V(4.25, 1.6, -6.4), V(4.25, 1.65, -6.4), 30, 27), shake: 0.6},
  // 11a · "¡Halt!" (contrapicado al oficial)
  {t0: 37.75, t1: 41.1, light: 'night', cast: ['OF'], cam: dolly(V(8.0, 0.55, -1.8), V(8.0, 0.95, -3.3), V(8.0, 2.35, -6.0), V(8.0, 2.4, -6.0), 30, 28, easeIO), shake: 0.5},
  // 11b · muchos no hablaban alemán (escuchan confundidos)
  {t0: 41.1, t1: 43.55, light: 'night', cast: ['I2', 'I3', 'I5', 'I6'], cam: dolly(V(7.45, 1.7, -5.4), V(7.45, 1.7, -6.2), V(7.5, 1.65, -11.0), V(7.5, 1.65, -11.0), 34, 32, easeIO)},
  // 11c · "¡Alá!" (golpe de zoom)
  {t0: 43.55, t1: 44.5, light: 'night', cast: ['I2', 'I3', 'I5', 'I6'], cam: dolly(V(7.4, 1.8, -6.6), V(7.45, 1.8, -7.6), V(7.55, 1.75, -10.6), V(7.55, 1.75, -10.6), 32, 26, easeOut), shake: 1.2},
  // 12a · el ejército entero huyó (grúa alta, caos)
  {t0: 44.5, t1: 46.4, light: 'night', cast: ['OF', 'I1', 'I2', 'I3', 'I4', 'I5', 'I6', 'H1', 'H2', 'H3'], cam: dolly(V(19.0, 9.5, 4.5), V(18.0, 8.0, 2.5), V(9.5, 0.3, -8.5), V(11.0, 0.5, -9.5), 42, 40, easeOut), shake: 0.8},
  // 12b · disparándose a sí mismo (travelling lateral con los que huyen)
  {t0: 46.4, t1: 48.45, light: 'night', cast: ['H2', 'H3', 'H1', 'I5'], cam: (t) => { const c = at('H2', t); return {pos: V(c.x - 1.2, 1.45, c.z + 6.6), target: V(c.x + 0.4, 1.45, c.z - 0.2), fov: 28}; }, shake: 1.6},
  // 13a · dos días después: llegan los turcos de verdad (de día)
  {t0: 48.45, t1: 51.6, light: 'day', cast: ['K1', 'K2', 'K3'], cam: (t, u) => { const c = at('K1', t); return {pos: V(roadX(-8) + 1.4, 0.45 + 1.2 * easeIO(u), -7.0 - u * 1.2), target: V(c.x, 1.5, c.z), fov: 28}; }},
  // 13b · encontraron el campo vacío
  {t0: 51.6, t1: 53.8, light: 'day', cast: ['K1', 'K2', 'K3'], cam: (t, u) => { const c = at('K1', t); return {pos: V(7.7 - u * 0.4, 1.35, -7.9 - u * 0.3), target: V(c.x + 0.2, 1.55, c.z), fov: 32}; }, focus: (t) => at('K1', t).setY(1.5)},
  // 14 · ganaron una batalla que nunca pelearon (se encoge de hombros; la grúa sube y se aleja)
  {t0: 53.8, t1: DUR_S, light: 'day', cast: ['K1', 'K2', 'K3'], cam: dolly(V(4.7, 1.6, -5.4), V(7.0, 7.5, 0.5), V(4.4, 1.45, -10.9), V(6.8, 0.8, -9.8), 30, 36, (u) => smooth(clamp((u - 0.28) / 0.72))), focus: () => V(4.4, 1.4, -10.8)},
];
// ================= FOGONAZOS =================
// de un actor (sale de la boca de su mosquete) o sueltos en el campamento (a lo lejos)
const scatter = (t0: number, t1: number, n: number, seed: number, cx: number, cz: number, r: number): Bang[] => {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({length: n}, () => { const a = rnd() * PI * 2, d = r * (0.3 + rnd() * 0.7); return {t: t0 + rnd() * (t1 - t0), pos: [cx + Math.cos(a) * d, 1.3, cz + Math.sin(a) * d] as [number, number, number], dir: [Math.cos(a + 1.6), 0.15, Math.sin(a + 1.6)] as [number, number, number], big: 0.9}; });
};
export const BANGS: Bang[] = [
  {t: 26.42, actor: 'I4', big: 1.4},
  {t: 36.95, actor: 'I1', big: 1.2}, {t: 36.97, actor: 'H3', big: 1.2},
  ...scatter(35.6, 37.7, 6, 11, 8, -14, 9),
  ...scatter(37.8, 41.0, 5, 12, 8, -14, 10),
  ...scatter(44.5, 48.45, 18, 13, 9, -8, 9),
  ...[46.6, 47.15, 47.6, 48.1].map((t) => ({t, actor: 'H2' as ActorId, big: 1.1})),
];

// ================= TEXTOS GRANDES =================
export const BIGS: Big[] = [
  {t0: 0.3, t1: 2.35, text: '1788', color: '#ffd23f', kind: 'year'},
  {t0: 2.42, t1: 3.45, text: '100.000', sub: 'SOLDADOS', color: '#ffd23f', kind: 'count', to: 100000},
  {t0: 39.26, t1: 40.6, text: '¡HALT!', sub: '(¡ALTO!)', color: '#ffffff', kind: 'shout'},
  {t0: 43.66, t1: 44.5, text: '¡ALÁ!', color: '#ff4a3a', kind: 'shout'},
  {t0: 48.5, t1: 50.6, text: '2 DÍAS DESPUÉS', color: '#ffffff', kind: 'card'},
];
// palabras destacadas en amarillo en los subtítulos
export const KEYWORDS = ['1788', 'cien', 'mil', 'turcos', 'húsares', 'aguardiente', 'Todos', 'infantería', 'no', 'disparó', 'turco', 'oscuridad', 'enemigo', 'compañero', 'Halt', 'Alá', 'huyó', 'sí', 'mismo', 'vacío', 'nunca', 'pelearon', 'ellos', 'mismos'];

// ================= DECORADO =================
// campamento: carpas, fogatas, carreta, barriles, banderas, cajas; de día, lo que quedó tirado; ejército lejano en la marcha
const dress: Story['dress'] = ({P, root}) => {
  const tents = CAMP.tents.map(([x, z, ry]) => { const tn = P.tent(); tn.position.set(x, 0, z); tn.rotation.y = ry; root.add(tn); return tn; });
  const fires = CAMP.fires.map(([x, z], i) => { const f = P.campfire(31 + i * 7, i === 1 ? 1.15 : 1); f.g.position.set(x, 0, z); root.add(f.g); return f; });
  const cart = P.cart(4); cart.g.position.set(CAMP.cart[0], 0, CAMP.cart[1]); cart.g.rotation.y = CAMP.cart[2]; root.add(cart.g);
  const barrels = Array.from({length: 5}, () => { const b = P.barrel(); root.add(b); return b; });
  for (const [x, z] of CAMP.flags) { const f = P.flag('austria', 4.6, 1.7); f.position.set(x, 0, z); f.rotation.y = 0.5; root.add(f); }
  const crate = P.crate(); crate.position.set(8.0, 0, -6.0); root.add(crate);
  const crate2 = P.crate(); crate2.position.set(13.5, 0, -9.7); crate2.rotation.y = 0.4; root.add(crate2);
  const litter = new THREE.Group();
  ([[6.2, -8.0, 'hat', 0.3], [9.8, -6.6, 'musket', 1.2], [7.4, -12.4, 'musket', -0.4], [11.2, -9.0, 'hat', 2], [5.0, -5.2, 'hat', 1], [8.6, -10.9, 'musket', 2.6], [12.6, -5.4, 'musket', 0.2], [3.9, -12.2, 'hat', 0.6]] as [number, number, 'hat' | 'musket', number][])
    .forEach(([x, z, k, r]) => { const o = P.dropped(k); o.position.set(x, 0, z); o.rotation.y = r; litter.add(o); });
  root.add(litter);
  const army = buildArmy(3 * 110, (i) => ({lane: ((i % 3) - 1) * 1.05, z: -10.6 - Math.floor(i / 3) * 1.55 + 0.6 * 1.29}), (z) => roadX(z));
  root.add(army.g);
  return {
    hideNear: tents,
    update: (t, shot, L) => {
      const day = !L.hor;
      fires.forEach((f) => f.update(t, day ? 0 : L.fires * (shot.light === 'dusk' ? 0 : 1)));
      fires.forEach((f, i) => { f.g.visible = !day || i === 1; });
      cart.load.forEach((b) => (b.visible = CART_LOADED(t)));
      const gb = GROUND_BARRELS(t);
      barrels.forEach((b, i) => { const k = gb[i]; b.visible = !!k; if (k) { b.position.set(k[0], k[2] ? 0.27 : 0, k[1]); b.rotation.set(k[2] ? Math.PI / 2 : 0, k[3], 0, 'YXZ'); } });
      litter.visible = day;
      army.g.visible = !!shot.army;
      if (shot.army) army.update(t, 1.29, (z) => Math.atan2(roadX(z + 1) - roadX(z), 1));
    },
  };
};

export const karansebes: Story = {
  FPS, DUR_S, DURATION, VOICE_AT, CAST, SCRIPTS, SHOTS, BANGS, BIGS, KEYWORDS, WORDS, CARRY,
  KICKS: [26.42, 29.05, 37.75, 39.26, 43.55],
  WHITES: [[26.42, 0.12, 0.55], [36.95, 0.12, 0.45], [43.66, 0.1, 0.35], [39.26, 0.08, 0.3]],
  BLACKS: [[48.2, 48.75]],
  clear: [[9.5, -7, 14]], old: true, dress,
};
