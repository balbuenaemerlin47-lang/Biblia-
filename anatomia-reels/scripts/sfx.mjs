// Genera los efectos de sonido con código (sin descargas, sin licencias): public/sfx/*.wav
import fs from 'node:fs';
import path from 'node:path';

const SR = 44100;
const out = path.resolve('public/sfx');
fs.mkdirSync(out, {recursive: true});

let semilla = 12345;
const rnd = () => ((semilla = (semilla * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

const wav = (nombre, muestras) => {
  const n = muestras.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  let max = 1e-9;
  for (const v of muestras) max = Math.max(max, Math.abs(v));
  muestras.forEach((v, i) => buf.writeInt16LE(Math.round((v / max) * 0.9 * 32767), 44 + i * 2));
  fs.writeFileSync(path.join(out, `${nombre}.wav`), buf);
};

const gen = (seg, f) => Array.from({length: Math.round(seg * SR)}, (_, i) => f(i / SR, seg));
// Ruido filtrado (paso bajo de un polo) con corte variable.
const ruidoFiltrado = (seg, corte, env) => {
  let y = 0;
  return gen(seg, (t) => {
    const a = Math.min(1, (2 * Math.PI * corte(t)) / SR);
    y += a * (rnd() - y);
    return y * env(t);
  });
};

wav('ping', gen(0.6, (t) => (Math.sin(2 * Math.PI * 1760 * t) + 0.4 * Math.sin(2 * Math.PI * 2640 * t)) * Math.exp(-t * 9)));
wav('clac', gen(0.08, (t) => rnd() * Math.exp(-t * 90) + Math.sin(2 * Math.PI * 900 * t) * Math.exp(-t * 60)));
wav('clics', gen(2.6, (t) => {
  const per = 0.035 + 0.1 * (t / 2.6) ** 2; // cada vez más lentos, como un contador que frena
  const u = t % per;
  return (rnd() * 0.6 + Math.sin(2 * Math.PI * 2200 * u)) * Math.exp(-u * 400);
}));
wav('boom', gen(1.8, (t) => {
  const f = 38 + 70 * Math.exp(-t * 6);
  return Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 2.4) + rnd() * 0.25 * Math.exp(-t * 30);
}));
wav('whoosh', ruidoFiltrado(0.9, (t) => 300 + 3500 * Math.sin(Math.PI * t / 0.9), (t) => Math.sin(Math.PI * t / 0.9) ** 2));
wav('riser', ruidoFiltrado(1.2, (t) => 200 + 5000 * (t / 1.2) ** 2, (t) => (t / 1.2) ** 2));
wav('zap', gen(0.4, (t) => Math.sign(Math.sin(2 * Math.PI * (1200 - 2600 * t) * t)) * 0.5 * Math.exp(-t * 10)));
wav('zumbido', gen(3.6, (t) => {
  const f = 110 + 60 * (t / 3.6);
  return (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t)) * Math.sin(Math.PI * t / 3.6) * 0.6;
}));
wav('drone', gen(36, (t) => {
  const env = Math.min(1, t / 2) * Math.min(1, (36 - t) / 2);
  return (Math.sin(2 * Math.PI * 55 * t) + 0.5 * Math.sin(2 * Math.PI * 82.4 * t + Math.sin(t * 0.5)) + 0.25 * Math.sin(2 * Math.PI * 110.3 * t)) * env * 0.5;
}));
wav('teclas', gen(1.2, (t) => {
  // tecleo suave: un clic cada ~55 ms con pequeñas variaciones
  const per = 0.055;
  const u = t % per;
  const k = Math.floor(t / per);
  const amp = 0.55 + 0.45 * Math.abs(Math.sin(k * 12.9898));
  return amp * (rnd() * 0.5 + Math.sin(2 * Math.PI * (1800 + (k % 5) * 160) * u)) * Math.exp(-u * 520);
}));
console.log('Sonidos listos en', out);
