// Quita el fondo liso de las imágenes de Flow y las deja como PNG transparente, recortadas.
//
//   node scripts/quitar-fondo.mjs entrada/cerebro            -> procesa todas y guarda en public/cerebro/
//   node scripts/quitar-fondo.mjs foto.png public/x/foto.png  -> una sola imagen
//   Opciones: --modo tinta|recorte   --tol 40
//
// modo "tinta"   (dibujos de tinta sobre fondo blanco): la tinta queda, el papel desaparece,
//                incluso los huecos blancos interiores. Ideal para el estilo grabado.
// modo "recorte" (render 3D sobre fondo liso negro/blanco/verde): rellena desde los bordes
//                y borra solo el fondo conectado, el objeto queda intacto.
// Sin --modo se elige solo: fondo casi blanco -> tinta; cualquier otro -> recorte.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args.splice(i, 2)[1] : d;
};
const modoForzado = opt('modo');
const tol = Number(opt('tol', 40));
const [entrada, salida] = args;
if (!entrada) {
  console.log('Uso: node scripts/quitar-fondo.mjs <carpeta|imagen> [salida.png] [--modo tinta|recorte] [--tol 40]');
  process.exit(1);
}

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

async function procesar(src, dst) {
  const {data, info} = await sharp(src).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const {width: w, height: h} = info;
  const px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];

  // Color del fondo: mediana de los píxeles del borde.
  const borde = [];
  for (let x = 0; x < w; x += 2) borde.push(px(x), px((h - 1) * w + x));
  for (let y = 0; y < h; y += 2) borde.push(px(y * w), px(y * w + w - 1));
  const med = [0, 1, 2].map((c) => borde.map((p) => p[c]).sort((a, b) => a - b)[borde.length >> 1]);
  const lumF = 0.299 * med[0] + 0.587 * med[1] + 0.114 * med[2];
  const modo = modoForzado ?? (lumF > 215 && Math.max(...med) - Math.min(...med) < 25 ? 'tinta' : 'recorte');

  const out = Buffer.alloc(w * h * 4);
  if (modo === 'tinta') {
    // Alfa = cuánto más oscuro que el papel es el píxel. Color = negro (luego el reel lo invierte a blanco).
    for (let i = 0; i < w * h; i++) {
      const [r, g, b] = px(i);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const a = smooth(6, lumF - 8, lumF - lum) ** 0.85;
      out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = 0;
      out[i * 4 + 3] = Math.round(a * 255);
    }
  } else {
    const dist = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const [r, g, b] = px(i);
      dist[i] = Math.hypot(r - med[0], g - med[1], b - med[2]);
    }
    // Relleno por inundación desde los bordes con tolerancia "alta" (bordes suaves).
    const alto = tol * 1.6;
    const fondo = new Uint8Array(w * h);
    const pila = [];
    for (let x = 0; x < w; x++) pila.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) pila.push(y * w, y * w + w - 1);
    while (pila.length) {
      const i = pila.pop();
      if (fondo[i] || dist[i] > alto) continue;
      fondo[i] = 1;
      const x = i % w;
      if (x > 0) pila.push(i - 1);
      if (x < w - 1) pila.push(i + 1);
      if (i >= w) pila.push(i - w);
      if (i < w * (h - 1)) pila.push(i + w);
    }
    for (let i = 0; i < w * h; i++) {
      const [r, g, b] = px(i);
      const a = fondo[i] ? smooth(tol * 0.4, alto, dist[i]) : 1;
      out.set([r, g, b, Math.round(a * 255)], i * 4);
    }
  }
  fs.mkdirSync(path.dirname(dst), {recursive: true});
  await sharp(out, {raw: {width: w, height: h, channels: 4}})
    .trim({threshold: 1})
    .png()
    .toFile(dst);
  console.log(`✓ ${path.basename(src)} -> ${dst}  (modo ${modo})`);
}

const esImagen = (f) => /\.(png|jpe?g|webp)$/i.test(f);
if (fs.statSync(entrada).isDirectory()) {
  const tema = path.basename(path.resolve(entrada));
  const destino = salida ?? path.join('public', tema);
  for (const f of fs.readdirSync(entrada).filter(esImagen)) {
    await procesar(path.join(entrada, f), path.join(destino, f.replace(/\.(jpe?g|webp)$/i, '.png')));
  }
} else {
  await procesar(entrada, salida ?? path.join('public', path.basename(entrada).replace(/\.\w+$/, '.png')));
}
