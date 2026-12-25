// node scripts/render-id.mjs <bundle> <id> <carpeta> <proceso> <n> [frames por parte]  -> partes mp4 (retoma donde se quedó); lanzar n procesos
import {openBrowser, renderMedia, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
const [serveUrl, id, dir, yo, de, paso = '60'] = process.argv.slice(2), P = Number(paso);
const browserExecutable = process.env.REMOTION_CHROME ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
fs.mkdirSync(dir, {recursive: true});
const b = await openBrowser('chrome', {browserExecutable, chromiumOptions});
const composition = await selectComposition({serveUrl, id, puppeteerInstance: b, chromiumOptions});
for (let f = P * Number(yo); f < composition.durationInFrames; f += P * Number(de)) {
  const out = `${dir}/p-${String(f).padStart(5, '0')}.mp4`;
  if (fs.existsSync(out)) continue;
  const t0 = Date.now();
  await renderMedia({serveUrl, composition, puppeteerInstance: b, chromiumOptions, codec: 'h264', crf: 16, scale: Number(process.env.ESCALA ?? 1), imageFormat: 'jpeg', jpegQuality: 95, muted: true, concurrency: 1, frameRange: [f, Math.min(f + P, composition.durationInFrames) - 1], outputLocation: out + '.tmp.mp4', timeoutInMilliseconds: 180000});
  fs.renameSync(out + '.tmp.mp4', out);
  console.log(out, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
await b.close({silent: true});
console.log('LISTO');
