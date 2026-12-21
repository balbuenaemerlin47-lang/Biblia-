// node scripts/render-largo.mjs <bundle> <proceso 0..n-1> <n> [tramos 1,2,...]  -> out/largo/tN-XXXX.mp4 en partes de 10 s (retoma donde se quedó).
// El GL por software usa un núcleo por navegador: se lanzan n procesos con un navegador cada uno.
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
const [, , serveUrl, yo = '0', de = '1'] = process.argv;
let n = 0;
const browserExecutable = process.env.REMOTION_CHROME ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
fs.mkdirSync('out/largo', {recursive: true});
for (const tramo of (process.argv[5] ?? '1,2,3,4,5').split(',')) {
  const inputProps = {tramo};
  const b = await openBrowser('chrome', {browserExecutable, chromiumOptions});
  const composition = await selectComposition({serveUrl, id: 'Largo', inputProps, puppeteerInstance: b, chromiumOptions});
  await b.close({silent: true});
  for (let f = 0; f < composition.durationInFrames; f += 150) {
    const out = `out/largo/t${tramo}-${String(f).padStart(4, '0')}.mp4`;
    if (n++ % Number(de) !== Number(yo) || fs.existsSync(out)) continue;
    const t0 = Date.now();
    await renderMedia({serveUrl, composition, inputProps, browserExecutable, chromiumOptions, codec: 'h264', crf: 17, imageFormat: 'jpeg', jpegQuality: 95, muted: true, concurrency: 1, frameRange: [f, Math.min(f + 149, composition.durationInFrames - 1)], outputLocation: out + '.tmp.mp4', timeoutInMilliseconds: 120000, onProgress: ({renderedFrames: r}) => { if (r % 10 === 0) fs.writeFileSync(out + '.prog', String(r)); }});
    fs.renameSync(out + '.tmp.mp4', out);
    console.log(out, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
}
console.log('LISTO');
