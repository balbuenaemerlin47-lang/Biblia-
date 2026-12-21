// node scripts/fotos-largo.mjs <bundle> <tramo> <carpeta> <seg,seg,...>  -> fotogramas de revisión (tiempo del video original)
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
const [serveUrl, tramo, dir, ts] = process.argv.slice(2);
const ini = {1: 148.9, 2: 286.3, 3: 425.5, 4: 199.47, 5: 385.97}[tramo];
const browserExecutable = process.env.REMOTION_CHROME ?? '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const chromiumOptions = {gl: 'angle'};
const b = await openBrowser('chrome', {browserExecutable, chromiumOptions});
const inputProps = {tramo};
const composition = await selectComposition({serveUrl, id: 'Largo', inputProps, puppeteerInstance: b, chromiumOptions});
const cola = ts.split(',').map(Number);
const t0 = Date.now();
await Promise.all([0, 1, 2].map(async () => {
  while (cola.length) {
    const t = cola.shift();
    try {
      await renderStill({serveUrl, composition, inputProps, puppeteerInstance: b, chromiumOptions, scale: 0.4, imageFormat: 'jpeg', output: `${dir}/f${t.toFixed(1).padStart(6, '0')}.jpg`, frame: Math.round((t - ini) * 30)});
    } catch (e) { console.log(t, String(e).slice(0, 300)); }
  }
}));
console.log('seg', (Date.now() - t0) / 1000);
await b.close({silent: true});
