import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'path';
const frames = process.argv[2].split(',').map(Number);
const outDir = process.argv[3] || '/tmp/st';
const props = process.argv[4] ? JSON.parse(process.argv[4]) : {};
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), webpackOverride: (c) => c});
const browser = await openBrowser('chrome', {browserExecutable: '/home/user/chrome-headless-shell-linux64/chrome-headless-shell', chromiumOptions: {gl: 'swangle'}});
const composition = await selectComposition({serveUrl, id: 'Muerte', inputProps: props, puppeteerInstance: browser, chromiumOptions: {gl: 'swangle'}});
for (const f of frames) {
  const t0 = Date.now();
  await renderStill({composition, serveUrl, frame: f, output: `${outDir}/f${String(f).padStart(5, '0')}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, inputProps: props, puppeteerInstance: browser, chromiumOptions: {gl: 'swangle'}});
  console.log('frame', f, (Date.now() - t0) / 1000, 's');
}
await browser.close({silent: true});
