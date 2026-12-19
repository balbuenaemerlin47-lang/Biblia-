// Exporta los tiempos de la película (tomas, fogonazos, textos) para el script de sonido.
import * as fs from 'fs';
import './_shim';
import {karansebes} from '../src/film/karansebes';
import {maraton} from '../src/film/maraton';
const S = process.argv[2] === 'karansebes' ? karansebes : maraton;
const {BANGS, BIGS, DUR_S, SHOTS, VOICE_AT} = S;
fs.writeFileSync(process.argv[3] ?? 'out/cues.json', JSON.stringify({dur: DUR_S, voiceAt: VOICE_AT, shots: SHOTS.map((s) => ({t0: s.t0, t1: s.t1, light: s.light})), bangs: BANGS.map((b) => ({t: b.t, big: b.big ?? 1, near: !!b.actor, kind: b.kind ?? 'gun'})), bigs: BIGS.map((b) => ({t: b.t0, kind: b.kind, text: b.text}))}, null, 1));
console.log('ok');
