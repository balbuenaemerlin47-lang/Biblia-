import * as THREE from 'three';
import type {ActorScript, Costume} from '../Character';
import type {Assets} from '../assets';
import {clamp} from './anim';
import type {buildProps} from './props';
// Motor de películas: todo lo que no depende de la historia. Cada historia (karansebes.ts, maraton.ts...)
// exporta un objeto Story con su reparto, guiones, tomas, efectos, textos y decorado; FilmScene y Film lo animan.

export type Light = 'dusk' | 'night' | 'day' | 'hot';
export type Cam = {pos: THREE.Vector3; target: THREE.Vector3; fov: number};
export type ShotDef = {t0: number; t1: number; light: Light; cast: string[]; cam: (t: number, u: number) => Cam; shake?: number; focus?: (t: number) => THREE.Vector3; army?: boolean; leaves?: [number, number]; keep?: string[]};
// fogonazos: 'gun' (fuego y humo), 'photo' (destello de magnesio y humo blanco), 'puff' (solo humo o vapor)
export type Bang = {t: number; actor?: string; pos?: [number, number, number]; dir?: [number, number, number]; big?: number; kind?: 'gun' | 'photo' | 'puff'};
export type Big = {t0: number; t1: number; text: string; sub?: string; color: string; kind: 'year' | 'count' | 'shout' | 'card'; to?: number};
export type Preset = {hor: string; mid: string; zen: string; sunDir: [number, number, number]; sunCol: string; sunI: number; sunSize: number; glow: number; stars: number;
  hemiS: string; hemiG: string; hemiI: number; env: number; fog: string; fogN: number; fogF: number; exp: number; night: number; fires: number};
export const PRESETS: Record<Light, Preset> = {
  dusk: {hor: '#f7a45a', mid: '#d48a78', zen: '#3e548e', sunDir: [-0.86, 0.13, -0.49], sunCol: '#ffb070', sunI: 2.8, sunSize: 0.018, glow: 1, stars: 0, hemiS: '#9aa8d8', hemiG: '#5a4030', hemiI: 0.55, env: 0.35, fog: '#d79f82', fogN: 28, fogF: 170, exp: 1.0, night: 0.3, fires: 0},
  night: {hor: '#2c3c66', mid: '#17254c', zen: '#050915', sunDir: [-0.38, 0.42, -0.82], sunCol: '#e9eeff', sunI: 1.15, sunSize: 0.006, glow: 0.22, stars: 1, hemiS: '#3a4e86', hemiG: '#120e0c', hemiI: 0.45, env: 0.1, fog: '#0f1834', fogN: 12, fogF: 85, exp: 1.25, night: 1, fires: 1},
  day: {hor: '', mid: '', zen: '', sunDir: [-0.82, 0.5, 0.28], sunCol: '#ffe2b8', sunI: 3.3, sunSize: 0, glow: 0, stars: 0, hemiS: '#bcd4f0', hemiG: '#6b5a3a', hemiI: 0.35, env: 0.9, fog: '#d6dde3', fogN: 35, fogF: 190, exp: 1.0, night: 0, fires: 0},
  // calor de mediodía: sol alto y blanco, polvo en el aire (neblina cálida)
  hot: {hor: '', mid: '', zen: '', sunDir: [-0.45, 0.82, 0.35], sunCol: '#fff0d0', sunI: 3.8, sunSize: 0, glow: 0, stars: 0, hemiS: '#d8dcc8', hemiG: '#8a6a40', hemiI: 0.45, env: 0.85, fog: '#e2cfa4', fogN: 22, fogF: 140, exp: 1.04, night: 0, fires: 0},
};
export type Dressing = {update: (t: number, shot: ShotDef, L: Preset) => void; hideNear?: THREE.Object3D[]};
export type Story = {
  FPS: number; DUR_S: number; DURATION: number; VOICE_AT: number;
  CAST: Record<string, {costume: Costume; cloth?: boolean}>;
  SCRIPTS: Record<string, ActorScript>;
  SHOTS: ShotDef[]; BANGS: Bang[]; BIGS: Big[]; KEYWORDS: string[]; WORDS: [string, number, number][];
  CARRY?: [string, 'austria' | 'ottoman', number, number][];
  KICKS: number[];                      // golpes de zoom
  WHITES: [number, number, number][];   // destellos blancos [t, duración, fuerza]
  BLACKS: [number, number][];           // pasos a negro [desde, hasta]
  clear: [number, number, number][];    // claros sin árboles [x, z, radio]
  gaps?: [number, number, number][];    // huecos en la cerca de madera [x, z, radio]
  old?: boolean;                        // mundo de época (sin tanque ni postes)
  dry?: boolean;                        // sin charcos
  dress: (ctx: {P: ReturnType<typeof buildProps>; assets: Assets; root: THREE.Group}) => Dressing;
};

const HEAD_Y = 1.95, SUBJ = 2.3;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
// Herramientas de cámara de una historia. En vertical un actor en primer plano entre la cámara y el sujeto tapa
// media pantalla: ese actor se quita de toda la toma (castOf). Al sujeto la cámara nunca se le acerca a menos de SUBJ m.
export function tools(S: Story) {
  const easeShot = (s: ShotDef, t: number) => clamp((t - s.t0) / (s.t1 - s.t0));
  const shotAt = (t: number) => S.SHOTS.find((s) => t >= s.t0 && t < s.t1) ?? S.SHOTS[S.SHOTS.length - 1];
  const cache = new Map<ShotDef, string[]>();
  const castOf = (shot: ShotDef): string[] => {
    let c = cache.get(shot); if (c) return c;
    const hide = new Set<string>();
    for (let t = shot.t0; t < shot.t1; t += 1 / 15) {
      const cm = shot.cam(t, easeShot(shot, t));
      const f = cm.target.clone().sub(cm.pos); const D = f.length(); f.normalize();
      const fp = shot.focus?.(t);
      for (const id of shot.cast) {
        if (shot.keep?.includes(id)) continue;
        const p = S.SCRIPTS[id].pos(t);
        if (fp && Math.hypot(p.x - fp.x, p.z - fp.z) < 1.2) continue; // el sujeto marcado nunca se quita
        const v = V(p.x, HEAD_Y + (p.y ?? 0), p.z).sub(cm.pos), along = v.dot(f);
        if (along < 0.1 || along > D - 1.0 || v.length() > 4.8) continue;
        const lat = Math.sqrt(Math.max(0, v.lengthSq() - along * along));
        if (lat < along * Math.tan((cm.fov * Math.PI) / 360) * 0.5625 + 0.45) hide.add(id);
      }
    }
    c = shot.cast.filter((id) => !hide.has(id)); cache.set(shot, c); return c;
  };
  const safeCam = (shot: ShotDef, t: number, c: Cam): Cam => {
    const pos = c.pos.clone(), target = c.target;
    for (const id of castOf(shot)) {
      if (shot.keep?.includes(id)) continue;
      const p = S.SCRIPTS[id].pos(t), h = V(p.x, HEAD_Y + (p.y ?? 0), p.z);
      const f = target.clone().sub(pos).normalize(), v = h.clone().sub(pos), along = v.dot(f), dist = v.length();
      if (Math.hypot(v.x, v.z) < 0.75 && pos.y < 2.6) { pos.addScaledVector(f, -1.2); continue; }
      if (along > 0.1 && dist < SUBJ) { const k = SUBJ - dist; pos.addScaledVector(f, -k); pos.y += k * 0.15; }
    }
    return {pos, target, fov: c.fov};
  };
  const camAt = (t: number) => { const s = shotAt(t); return safeCam(s, t, s.cam(t, easeShot(s, t))); };
  return {easeShot, shotAt, castOf, safeCam, camAt};
}

// ayudas de cámara para escribir tomas
export const Vc = V;
export const dolly = (p0: THREE.Vector3, p1: THREE.Vector3, t0: THREE.Vector3, t1: THREE.Vector3, f0: number, f1: number, ease = (u: number) => u) => (_t: number, u: number): Cam => { const k = ease(u); return {pos: p0.clone().lerp(p1, k), target: t0.clone().lerp(t1, k), fov: f0 + (f1 - f0) * k}; };
