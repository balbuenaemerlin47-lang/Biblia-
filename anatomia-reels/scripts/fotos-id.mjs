// node scripts/fotos-id.mjs <bundle> <id> <carpeta> <seg,...> [escala]  -> fotogramas de revisión de cualquier composición
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import fs from 'node:fs';
const [serveUrl, id, dir, ts, esc = '0.4'] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_CHROME ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
fs.mkdirSync(dir, {recursive: true});
const cola = ts.split(',').map(Number), t0 = Date.now();
await Promise.all([0, 1, 2, 3].map(async () => {
  const b = await openBrowser('chrome', {browserExecutable, chromiumOptions});
  const composition = await selectComposition({serveUrl, id, puppeteerInstance: b, chromiumOptions});
  while (cola.length) {
    const t = cola.shift();
    try { await renderStill({timeoutInMilliseconds: 90000, serveUrl, composition, puppeteerInstance: b, chromiumOptions, scale: Number(esc), imageFormat: process.env.PNG ? 'png' : 'jpeg', output: `${dir}/f${t.toFixed(2).padStart(6, '0')}.${process.env.PNG ? 'png' : 'jpg'}`, frame: Math.round(t * composition.fps)}); }
    catch (e) { console.log(t, String(e).slice(0, 400)); }
  }
  await b.close({silent: true});
}));
console.log('seg', (Date.now() - t0) / 1000);
