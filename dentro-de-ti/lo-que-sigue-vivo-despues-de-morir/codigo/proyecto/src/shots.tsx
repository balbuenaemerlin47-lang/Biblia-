import React from 'react';
import {Ctx, V3, lerp, lerp3, smooth, easeInOut, easeOut, hero, clamp, CUES, ramp} from './core';
import {organWorld} from './meshes';
import {BodyP} from './sets/Body';
import {OrgansP, Slot} from './sets/Organs';
import {CellsP, CellP, ClusterP} from './sets/Cells';
import {Label, Counter, TimelineBar, Tag, Badge, QMark} from './widgets';

export type Cam = {pos: V3; tgt: V3; fov: number; roll?: number};
export type SetName = 'body' | 'organs' | 'cells' | 'cell' | 'cluster' | 'tunnel' | 'neurons' | 'muscle' | 'dna' | 'skin' | 'eye' | 'crowd';
export type Proj = (v: V3) => [number, number, number];
export type Shot = {
  set: SetName;
  cam: (c: Ctx) => Cam;
  P: (c: Ctx) => any;
  hl?: string[]; // words highlighted (yellow) in the on-screen title
  titleAt?: string; // word that triggers the title (default: scene start)
  title?: (c: Ctx) => React.ReactNode | null; // custom title
  ov?: (c: Ctx, proj: Proj) => React.ReactNode; // anchored overlays
};

// ---------- helpers
export const W = (o: string): V3 => {const v = organWorld(o); return [v.x, v.y, v.z];};
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const move = (c: Ctx, a: Cam, b: Cam, e: (x: number) => number = easeInOut): Cam => {
  const x = e(c.p);
  return {pos: lerp3(a.pos, b.pos, x), tgt: lerp3(a.tgt, b.tgt, x), fov: lerp(a.fov, b.fov, x), roll: lerp(a.roll ?? 0, b.roll ?? 0, x)};
};
export const orbit = (c: Ctx, ctr: V3, r: number, h: number, a0: number, a1: number, fov = 30, e = easeInOut, r1?: number): Cam => {
  const x = e(c.p), a = lerp(a0, a1, x), rr = lerp(r, r1 ?? r, x);
  return {pos: [ctr[0] + Math.sin(a) * rr, ctr[1] + h, ctr[2] + Math.cos(a) * rr], tgt: ctr, fov};
};
export const beatsFrom = (c: Ctx, scene: number) => {
  let b = 0;
  for (const q of CUES) if (q.k === 'beat' && q.s === scene) {
    const x = c.t - q.t;
    if (x > -0.02) b = Math.max(b, (q.a ?? 1) * Math.max(0, (x + 0.02) / 0.09) * Math.exp(1 - Math.max(0, (x + 0.02) / 0.09)));
  }
  return b;
};
export const regBeat = (t: number, bpm = 70) => {const ph = (t * bpm / 60) % 1; const x = ph / 0.12; return x * Math.exp(1 - x);};
export const ALL: any = {brain: 1, heart: 1, lungs: 1, liver: 1, kidneys: 1, gut: 1, pancreas: 1};
export const scale = (o: any, k: number) => Object.fromEntries(Object.entries(o).map(([a, b]) => [a, (b as number) * k]));

export const BODY_WIDE: Cam = {pos: [0.05, 0.85, 2.05], tgt: [-0.05, 0, 0], fov: 30};

export const SHOTS: Record<number, Shot> = {
  // 1 — Tu corazón se detiene.
  1: {
    set: 'organs', hl: ['SE', 'DETIENE'],
    cam: (c) => {const k = move(c, {pos: [0.55, 0.15, 2.9], tgt: [0, 0.14, 0], fov: 30}, {pos: [0.22, 0.05, 2.0], tgt: [0, 0.12, 0], fov: 30}, easeOut); return k;},
    P: (c): OrgansP => {
      const beat = beatsFrom(c, 1);
      const alive = 1 - ramp(c.t, 1.35, 1.85);
      return {slots: [{o: 'heart', pos: [0, 0, 0], size: 0.8, rot: [0.1, -0.4 + c.t * 0.15, 0], beat, glow: alive * (0.08 + 0.55 * beat), dead: (1 - alive) * 0.5}]};
    },
  },
  // 2 — Para los médicos, en ese instante, ya moriste.
  2: {
    set: 'body', hl: ['YA', 'MORISTE'],
    cam: (c) => move(c, {pos: add(W('heart'), [0.1, 0.32, 0.55]), tgt: W('heart'), fov: 30}, BODY_WIDE, easeInOut),
    P: (c): BodyP => ({glow: {brain: 0.25, lungs: 0.2, liver: 0.35, kidneys: 0.35, gut: 0.3, pancreas: 0.3}, dead: {heart: 0.55}, sweep: lerp(-1.2, 1.2, c.p), skin: 1}),
    ov: (c, pr) => <Label p={pr(W('heart'))} text="CORAZÓN" sub="0 LATIDOS" color="#ff5a5a" show={c.at('instante', 0.35)} side="right" />,
  },
  // 3 — Pero dentro de ti, casi nada se ha apagado todavía.
  3: {
    set: 'body', hl: ['DENTRO', 'DE', 'TI...'],
    cam: (c) => move(c, {pos: [-0.85, 0.36, 0.8], tgt: [-0.72, 0, 0], fov: 32}, {pos: [-0.05, 0.3, 0.74], tgt: [-0.15, 0, 0], fov: 32}, easeInOut),
    P: (c): BodyP => {
      const a = c.at('nada', 0.7), b = c.at('apagado', 0.7), d = c.at('todavia', 0.7);
      return {glow: {brain: 0.4, lungs: 0.35, liver: 0.3 + 0.7 * a, kidneys: 0.3 + 0.7 * b, gut: 0.25 + 0.75 * d, pancreas: 0.3 + 0.6 * d}, dead: {heart: 0.55}, skin: 0.9};
    },
  },
  // 4 — Tu hígado sigue vivo. Tus riñones, también.
  4: {
    set: 'organs', hl: ['VIVOS'],
    cam: (c) => move(c, {pos: [-0.45, 0.25, 2.75], tgt: [-0.3, 0.02, 0], fov: 30}, {pos: [0.45, 0.12, 2.6], tgt: [0.3, 0, 0], fov: 30}, easeInOut),
    P: (c): OrgansP => ({slots: [
      {o: 'liver', pos: [-0.5, 0, 0], size: 0.7, rot: [0.15, 0.3 + c.lt * 0.08, 0], glow: 0.1 + 0.5 * c.at('higado', 0.6) * (0.85 + 0.15 * Math.sin(c.t * 3))},
      {o: 'kidneys', pos: [0.55, 0, 0], size: 0.62, rot: [0.1, -0.2 + c.lt * 0.08, 0], glow: 0.1 + 0.55 * c.at('rinones', 0.6) * (0.85 + 0.15 * Math.sin(c.t * 3 + 1))},
    ]}),
    ov: (c, pr) => (
      <>
        <Label p={pr([-0.38, -0.2, 0.15])} text="HÍGADO" sub="VIVO" color="#ffc34d" show={c.at('higado', 0.35)} side="right" />
        <Label p={pr([0.72, -0.2, 0.05])} text="RIÑONES" sub="VIVOS" color="#ffc34d" show={c.at('rinones', 0.35)} side="right" />
      </>
    ),
  },
  // 5 — ...cientos de genes que llevaban años dormidos se van a encender.
  5: {
    set: 'cell', hl: ['SE', 'DESPIERTAN'],
    cam: (c) => {const x = easeInOut(c.p); return {pos: [lerp(0.35, 0.08, x), lerp(0.25, 0.05, x), lerp(3.1, 1.45, x)], tgt: [0, 0, 0], fov: 32};},
    P: (c): CellP => ({lit: 0.25 * c.at('genes', 1.6) + 0.75 * c.at('encender', 0.9)}),
    ov: (c, pr) => <Label p={pr([0.2, -0.22, 0.25])} text="ADN" sub="GENES DORMIDOS" color="#b9a4ff" show={c.at('genes', 0.4) * (1 - c.at('encender', 0.3))} side="right" />,
  },
  // 6 — Hoy vamos a seguir el reloj... desde el minuto cero hasta el día catorce.
  6: {
    set: 'body', hl: ['0', '14'],
    cam: (c) => move(c, {pos: [0.35, 0.65, 1.7], tgt: [-0.1, 0, 0], fov: 32}, {pos: [0.02, 2.05, 0.95], tgt: [-0.1, 0.15, 0], fov: 32}, easeInOut),
    P: (c): BodyP => {
      const r0 = c.W('reloj'), r1 = c.W('catorce') + 0.3;
      const fill = clamp((c.t - r0) / (r1 - r0));
      const sw = lerp(-0.9, 0.9, smooth((c.t - r0) / (r1 - r0)));
      const g = (o: string) => 0.25 + 0.75 * smooth((sw - organWorld(o).x) * 4 + 0.5);
      return {glow: {brain: g('brain') * 0.6, heart: g('heart') * 0.3, lungs: g('lungs'), liver: g('liver'), kidneys: g('kidneys'), gut: g('gut'), pancreas: g('pancreas')}, dead: {heart: 0.45}, ring: fill, ringOpacity: c.at('reloj', 0.5), sweep: sw, skin: 0.9};
    },
    ov: (c) => <TimelineBar show={c.at('reloj', 0.4) * (1 - ramp(c.lt, c.dur - 0.25, c.dur))} k={clamp((c.t - c.W('minuto')) / (c.W('catorce') - c.W('minuto')))} pop0={c.at('cero', 0.25)} pop1={c.at('catorce', 0.25)} />,
  },
  // 7 — Y lo más extraño no pasa al principio. Pasa al final.
  7: {
    set: 'cluster', hl: ['AL', 'FINAL'],
    cam: (c) => move(c, {pos: [0.25, 0.1, 2.5], tgt: [0, 0, 0], fov: 30}, {pos: [0.08, 0.02, 1.3], tgt: [0, 0, 0], fov: 30}, easeInOut),
    P: (c): ClusterP => ({cilia: 0.12 + 0.88 * c.at('final', 0.5), glow: 2.6 * (0.15 + 0.35 * c.at('final', 0.4)), drift: c.at('final', 1.2)}),
  },
  // 8 — Solemos pensar que la muerte es como apagar una luz: un clic, y todo se acaba.
  8: {
    set: 'body',
    cam: (c) => move(c, {pos: [0.12, 0.9, 2.1], tgt: [-0.06, 0, 0], fov: 30}, {pos: [0.0, 0.72, 1.62], tgt: [-0.1, 0, 0], fov: 30}, easeOut),
    P: (c): BodyP => {
      const off = c.at('clic', 0.1);
      const back = c.at('acaba', 0.5, 0.25);
      const fl = (s: number) => back * (0.55 + 0.45 * Math.sign(Math.sin(c.t * 23 + s)) * (1 - c.at('acaba', 0.4, 0.7)));
      const base = 0.95 * (1 - off);
      return {glow: {brain: base, heart: base, lungs: base, liver: base + fl(1) * 0.6, kidneys: base + fl(2) * 0.6, gut: base + fl(3) * 0.4, pancreas: base}, warm: 0.85 * (1 - off), skin: 1 - 0.3 * off, beat: (1 - off) * regBeat(c.t)};
    },
  },
  // 9 — ...Son unos treinta billones de células.
  9: {
    set: 'cells',
    cam: (c) => {const x = easeOut(c.p); return {pos: [lerp(-0.3, 0.25, x), lerp(0.15, 0.05, x), lerp(2.9, 0.9, x)], tgt: [lerp(-0.2, 0.3, x), 0, -0.6], fov: 34};},
    P: (c): CellsP => {const z = lerp(2.9, 0.9, easeOut(c.p)); return {surface: smooth((z - 1.62) / 0.35), spark: 0.9};},
    title: (c) => <Counter show={c.at('treinta', 0.2)} k={c.at('treinta', 1.0)} target={30} unit="BILLONES DE CÉLULAS" />,
  },
  // 10 — Y cada una tiene su propia reserva de energía, su propio ritmo y su propio final.
  10: {
    set: 'cells', hl: ['SU', 'FINAL'],
    cam: (c) => move(c, {pos: [-1.3, 0.25, 1.35], tgt: [-1.05, 0, -0.4], fov: 32}, {pos: [1.0, 0.1, 1.3], tgt: [1.25, 0, -0.4], fov: 32}, (x) => x),
    P: (c): CellsP => ({fade: 0.28 * c.at('final', 1.2), spark: 1}),
    ov: (c, pr) => {
      const tag = (word: string, txt: string, off: V3) => {
        const cc = {...c, p: clamp((c.W(word) - c.t0) / c.dur)} as Ctx;
        const k = SHOTS[10].cam(cc).tgt;
        return <Tag p={pr([k[0] + off[0], k[1] + off[1], -0.1])} text={txt} show={c.at(word, 0.25)} />;
      };
      return <>{tag('energia', 'ENERGÍA', [-0.25, 0.22, 0])}{tag('ritmo', 'RITMO', [-0.05, -0.25, 0])}{tag('final', 'FINAL', [0.2, 0.18, 0])}</>;
    },
  },
  // 11 — Por eso tus órganos no se apagan juntos. Se apagan uno tras otro.
  11: {
    set: 'body', hl: ['UNO', 'TRAS', 'OTRO'],
    cam: (c) => move(c, {pos: [-0.95, 0.55, 0.95], tgt: [-0.78, 0, 0], fov: 32}, {pos: [-0.15, 0.5, 0.95], tgt: [-0.25, 0, 0], fov: 32}, easeInOut),
    P: (c): BodyP => {
      const a = c.at('uno', 0.35), b = c.at('tras', 0.35), d = c.at('otro', 0.35);
      return {glow: {brain: 0.95 * (1 - a), heart: 0.9 * (1 - b), lungs: 0.9 * (1 - d), liver: 0.95, kidneys: 0.95, gut: 0.85, pancreas: 0.85}, dead: {brain: a * 0.6, heart: b * 0.6, lungs: d * 0.6}, beat: (1 - b) * regBeat(c.t), skin: 0.9};
    },
    ov: (c, pr) => (
      <>
        <Badge p={pr(add(W('brain'), [0, 0.12, 0]))} n={1} show={c.at('uno', 0.25)} />
        <Badge p={pr(add(W('heart'), [0, 0.12, 0]))} n={2} show={c.at('tras', 0.25)} />
        <Badge p={pr(add(W('lungs'), [0.06, 0.14, -0.05]))} n={3} show={c.at('otro', 0.25)} />
      </>
    ),
  },
  // 12 — Y conocer ese orden salva vidas todos los días. Ya verás por qué.
  12: {
    set: 'organs', hl: ['SALVA', 'VIDAS'],
    cam: (c) => orbit(c, [0, 0.02, 0], 2.7, 0.18, -0.3, 0.25, 30),
    P: (c): OrgansP => {
      const k = c.at('salva', 1.1);
      return {
        slots: [
          {o: 'heart', pos: [0, 0.3, 0], size: 0.42, rot: [0.1, c.lt * 0.2, 0], glow: 0.2 + 0.4 * regBeat(c.t), beat: regBeat(c.t)},
          {o: 'kidneys', pos: [0, -0.28, 0], size: 0.75, rot: [0.05, -c.lt * 0.06, 0], glow: 0.35},
        ],
        threads: [{a: [0, 0.12, 0.08], b: [-0.24, -0.2, 0.08], k}, {a: [0, 0.12, 0.08], b: [0.24, -0.2, 0.08], k}],
      };
    },
  },
  // 13 — Pero antes, una pregunta: ¿cuál crees que es el primero en apagarse?
  13: {
    set: 'organs', hl: ['PRIMERO?'],
    cam: (c) => move(c, {pos: [-0.35, 0.2, 3.7], tgt: [-0.25, 0, 0], fov: 33}, {pos: [0.35, 0.12, 3.5], tgt: [0.22, 0, 0], fov: 33}, (x) => x),
    P: (c): OrgansP => ({slots: lineup(c, lerp(-2.4, 2.4, c.p), 0)}),
    ov: (c, pr) => <>{LINE.map((o, i) => <React.Fragment key={o.o}><Label p={pr([o.x, -0.42, 0])} text={o.name} show={smooth(c.lt * 2 - i * 0.25)} side="below" small /><QMark p={pr([o.x, 0.45, 0])} show={c.at('cual', 0.3, i * 0.12)} t={c.t + i} /></React.Fragment>)}</>,
  },
  // 14 — La respuesta es el órgano que más energía gasta: tu cerebro.
  14: {
    set: 'organs', hl: ['CEREBRO'], titleAt: 'cerebro',
    cam: (c) => {
      const k = c.at('respuesta', 1.2, -0.3);
      const a: Cam = {pos: [0.35, 0.12, 3.5], tgt: [0.22, 0, 0], fov: 33};
      const b: Cam = {pos: [0.12, 0.08, 1.85], tgt: [0, 0.02, 0], fov: 30};
      const x = easeInOut(k), y = easeOut(c.at('cerebro', 2.4));
      const m1 = {pos: lerp3(a.pos, b.pos, x), tgt: lerp3(a.tgt, b.tgt, x), fov: lerp(a.fov, b.fov, x)};
      return {pos: lerp3(m1.pos, [0.05, 0.02, 2.05], y), tgt: [m1.tgt[0], m1.tgt[1] - 0.04 * y, m1.tgt[2]], fov: m1.fov};
    },
    P: (c): OrgansP => {
      const k = easeInOut(c.at('respuesta', 1.5, -0.2));
      const sl = lineup(c, 9, k);
      return {slots: sl};
    },
  },
};

export const LINE = [
  {o: 'brain', x: -1.4, name: 'CEREBRO'}, {o: 'heart', x: -0.7, name: 'CORAZÓN'}, {o: 'lungs', x: 0, name: 'PULMONES'},
  {o: 'liver', x: 0.7, name: 'HÍGADO'}, {o: 'kidneys', x: 1.4, name: 'RIÑONES'},
] as const;
// k: 0 = lineup, 1 = brain alone in the centre
export const lineup = (c: Ctx, spot: number, k: number): Slot[] =>
  LINE.map((o, i) => {
    const isB = o.o === 'brain';
    const hi = Math.exp(-Math.pow((o.x - spot) / 0.4, 2)) * 0.7;
    if (isB) {
      const sp = c.si === 13 ? c.at('cerebro', 0.4) : 0;
      return {o: 'brain', pos: [lerp(o.x, 0, k), 0.02 * Math.sin(c.t * 1.3), 0], size: lerp(0.56, 1.0, k), rot: [0.15, 0.5 + c.lt * 0.18 + 1.2 * k + (c.si === 13 ? 1.4 * easeOut(c.at('cerebro', 2.5)) : 0), 0], glow: 0.25 + 0.15 * k + 0.25 * sp, spark: 0.25 + 0.45 * sp, hi};
    }
    return {o: o.o as any, pos: [o.x + Math.sign(o.x) * 1.4 * k, -1.6 * k * k + 0.02 * Math.sin(c.t * 1.3 + i), -1.2 * k], size: 0.56, rot: [0.12, (o.o === 'kidneys' ? 0 : 0.3) + 0.35 * Math.sin(c.t * 0.6 + i), 0], glow: 0.25, hi, opacity: clamp(1 - 2.2 * k), beat: o.o === 'heart' ? regBeat(c.t) * (1 - k) : 0};
  });

const DEFAULT: Shot = {
  set: 'body',
  cam: (c) => orbit(c, [-0.1, 0, 0], 2.0, 0.7, -0.25, 0.25, 30),
  P: (c): BodyP => ({glow: scale(ALL, 0.4), skin: 1}),
};
import {SHOTS2} from './shots2';
Object.assign(SHOTS, SHOTS2);
export const shotFor = (scene: number): Shot => SHOTS[scene] ?? DEFAULT;
