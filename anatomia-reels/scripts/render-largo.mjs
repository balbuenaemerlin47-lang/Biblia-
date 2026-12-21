// node scripts/render-largo.mjs <bundle>  -> out/largo/tN-XXXX.mp4 en partes de 10 s (retoma donde se quedó)
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
const serveUrl = process.argv[2];
const browserExecutable = process.env.REMOTION_CHROME ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
fs.mkdirSync('out/largo', {recursive: true});
for (const tramo of ['1', '2', '3']) {
  const inputProps = {tramo};
  const b = await openBrowser('chrome', {browserExecutable, chromiumOptions});
  const composition = await selectComposition({serveUrl, id: 'Largo', inputProps, puppeteerInstance: b, chromiumOptions});
  await b.close({silent: true});
  for (let f = 0; f < composition.durationInFrames; f += 300) {
    const out = `out/largo/t${tramo}-${String(f).padStart(4, '0')}.mp4`;
    if (fs.existsSync(out)) continue;
    const t0 = Date.now();
    await renderMedia({serveUrl, composition, inputProps, browserExecutable, chromiumOptions, codec: 'h264', crf: 17, imageFormat: 'jpeg', jpegQuality: 95, muted: true, concurrency: 4, frameRange: [f, Math.min(f + 299, composition.durationInFrames - 1)], outputLocation: out + '.tmp.mp4', timeoutInMilliseconds: 120000});
    fs.renameSync(out + '.tmp.mp4', out);
    console.log(out, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
}
console.log('LISTO');
