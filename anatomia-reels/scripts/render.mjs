// Renderiza un reel:  npm run render -- cerebro          -> out/cerebro.mp4 (video + voz + música + efectos)
//                     npm run render -- cerebro --fotos  -> solo 8 fotogramas clave en out/ para revisar
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';

const [tema = 'cerebro', ...resto] = process.argv.slice(2);
const props = `reels/${tema}.json`;
if (!fs.existsSync(props)) throw new Error(`No existe ${props}`);
const reel = JSON.parse(fs.readFileSync(props, 'utf8'));
// Remotion mezcla estas props con las de ejemplo (cerebro): rellenamos lo que falte con vacío
// para que nunca se cuele nada de otro reel.
for (const k of ['etiquetas', 'anillos', 'pulsos', 'lupas', 'contadores', 'constelaciones', 'saltos', 'golpes', 'rotulos', 'sonidos', 'subtitulos']) {
  reel[k] ??= [];
}
reel.voz ??= '';
reel.musica ??= '';
const composicion = reel.tipo === 'montaje' ? 'Montaje' : reel.tipo === 'plano' ? 'Plano' : reel.tipo === 'coagulo' ? 'Coagulo' : reel.tipo === 'higado' ? 'Higado' : reel.tipo === 'rinon' ? 'Rinon' : reel.tipo === 'anatomico' ? 'Anatomico' : reel.tipo === 'tres' ? 'Tres' : reel.tipo === 'trompa' ? 'Trompa' : reel.tipo === 'suprarrenales' ? 'Suprarrenales' : reel.tipo === 'tiroides' ? 'Tiroides' : reel.tipo === 'corazon' ? 'Corazon' : 'Reel';
const propsCompletas = `out/.${tema}.props.json`;
fs.mkdirSync('out', {recursive: true});
fs.writeFileSync(propsCompletas, JSON.stringify(reel));
// En la nube usa el Chromium ya instalado; en tu compu Remotion descarga el suyo solo.
const chromes = ['/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'];
const nav = process.env.REMOTION_CHROME ?? chromes.find((c) => fs.existsSync(c));
const extra = nav ? [`--browser-executable=${nav}`] : [];
fs.mkdirSync('out', {recursive: true});
const run = (cmd, args) => {
  console.log('>', cmd, args.join(' '));
  execFileSync(cmd, args, {stdio: 'inherit'});
};

if (resto.includes('--fotos')) {
  const fps = reel.fps ?? 30;
  for (let i = 0; i < 8; i++) {
    const f = Math.round(((reel.duracion * fps - 1) * (i + 0.5)) / 8);
    run('npx', ['remotion', 'still', 'src/index.ts', composicion, `out/${tema}-${String(f).padStart(4, '0')}.jpg`, `--frame=${f}`, `--props=${propsCompletas}`, '--scale=0.5', ...extra]);
  }
  process.exit(0);
}

const mudo = `out/${tema}.mudo.mp4`;
// --solo-audio: rehace solo la mezcla de sonido usando el video ya renderizado.
if (resto.includes('--solo-audio')) fs.renameSync(`out/${tema}.mp4`, mudo);
else run('npx', ['remotion', 'render', 'src/index.ts', composicion, mudo, `--props=${propsCompletas}`, '--muted', ...extra, ...resto.filter((x) => x !== '--solo-audio')]);

// ---- Mezcla de audio con ffmpeg: voz al frente, música y efectos debajo (ducking bajo la voz) ----
const entradas = [];
const filtros = [];
const capasFx = [];
const pub = (f) => `public/${f}`;
const voz = reel.voz && fs.existsSync(pub(reel.voz)) ? pub(reel.voz) : null;
if (reel.voz && !voz) console.warn(`⚠ No encontré la voz ${pub(reel.voz)}; sigo sin voz.`);
(reel.sonidos ?? []).forEach((s) => {
  const f = pub(`sfx/${s.tipo}.wav`);
  if (!fs.existsSync(f)) return console.warn(`⚠ falta ${f} (corre: npm run sfx)`);
  const i = entradas.push(f) - 1;
  const ms = Math.round(s.t * 1000);
  filtros.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${s.vol ?? 0.55},adelay=${ms}|${ms}[fx${i}]`);
  capasFx.push(`[fx${i}]`);
});
if (reel.musica && fs.existsSync(pub(reel.musica))) {
  const i = entradas.push(pub(reel.musica)) - 1;
  filtros.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=${reel.volMusica ?? 0.5}[fx${i}]`);
  capasFx.push(`[fx${i}]`);
}
const salida = `out/${tema}.mp4`;
if (!capasFx.length && !voz) {
  fs.renameSync(mudo, salida);
} else {
  let fondo = null;
  if (capasFx.length) {
    filtros.push(`${capasFx.join('')}amix=inputs=${capasFx.length}:normalize=0:duration=longest[fondo]`);
    fondo = '[fondo]';
  }
  let final;
  if (voz) {
    const iv = entradas.push(voz) - 1;
    filtros.push(`[${iv}:a]aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,asplit=2[voz][vozkey]`);
    if (fondo) {
      filtros.push(`${fondo}[vozkey]sidechaincompress=threshold=0.05:ratio=6:attack=20:release=300[duck]`);
      filtros.push(`[voz][duck]amix=inputs=2:normalize=0:duration=longest[mix]`);
    } else filtros.push(`[voz]anull[mix]`);
    final = '[mix]';
  } else final = fondo;
  filtros.push(`${final}alimiter=limit=0.95,apad,atrim=0:${reel.duracion}[a]`);
  // La entrada 0 es el video mudo, así que los índices de audio se corren en 1.
  const grafo = filtros.join(';').replace(/\[(\d+):a\]/g, (_, n) => `[${Number(n) + 1}:a]`);
  run('ffmpeg', ['-y', '-loglevel', 'error', '-i', mudo, ...entradas.flatMap((e) => ['-i', e]),
    '-filter_complex', grafo, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', salida]);
  fs.rmSync(mudo);
}
console.log(`✓ Listo: ${salida}`);
