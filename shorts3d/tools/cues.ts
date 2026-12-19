// Exporta los tiempos de la película (tomas, fogonazos, textos) para el script de sonido.
import * as fs from 'fs';
(globalThis as any).self = globalThis;
const noop: any = new Proxy({}, {get: () => () => noop});
(globalThis as any).document = {createElement: () => ({width: 0, height: 0, getContext: () => noop, style: {}})};
import {BANGS, BIGS, DUR_S, SHOTS, VOICE_AT} from '../src/film/story';
fs.writeFileSync('out/cues.json', JSON.stringify({dur: DUR_S, voiceAt: VOICE_AT, shots: SHOTS.map((s) => ({t0: s.t0, t1: s.t1, light: s.light})), bangs: BANGS.map((b) => ({t: b.t, big: b.big ?? 1, near: !!b.actor})), bigs: BIGS.map((b) => ({t: b.t0, kind: b.kind, text: b.text}))}, null, 1));
console.log('ok');
