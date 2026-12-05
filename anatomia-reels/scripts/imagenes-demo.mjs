// Dibuja imágenes de MUESTRA (estilo tinta sobre blanco) para probar el motor sin Flow.
// Son marcadores de posición: reemplázalas por tus imágenes de Flow en entrada/<tema>/.
import fs from 'node:fs';
import sharp from 'sharp';

let s = 7;
const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
fs.mkdirSync('entrada/cerebro', {recursive: true});
const svg = (w, h, cuerpo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="white"/>` +
  `<g fill="none" stroke="#111" stroke-linecap="round" stroke-linejoin="round">${cuerpo}</g></svg>`;

// ---- Cerebro (vista lateral) ----
{
  const cx = 512, cy = 470;
  const contorno = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const rx = 400 * (1 + 0.06 * Math.cos(a * 2)), ry = 300 * (1 - 0.1 * Math.sin(a));
    contorno.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry * (Math.sin(a) > 0 ? 0.85 : 1)]);
  }
  const d = 'M' + contorno.map((p) => p.map((v) => v.toFixed(1)).join(',')).join('L') + 'Z';
  let giros = '';
  for (let k = 0; k < 70; k++) {
    let x = cx + (r() - 0.5) * 700, y = cy + (r() - 0.5) * 460;
    let a = r() * Math.PI * 2, p = `M${x.toFixed(1)},${y.toFixed(1)}`;
    for (let j = 0; j < 14; j++) {
      a += (r() - 0.5) * 1.6;
      x += Math.cos(a) * 22; y += Math.sin(a) * 22;
      p += `Q${(x + (r() - 0.5) * 20).toFixed(1)},${(y + (r() - 0.5) * 20).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
    }
    giros += `<path d="${p}" stroke-width="${(2 + r() * 3).toFixed(1)}" stroke-opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
  }
  const cuerpo =
    `<defs><clipPath id="c"><path d="${d}"/></clipPath></defs>` +
    `<path d="M560,690 C600,760 610,830 600,900 M640,690 C670,760 680,830 670,900" stroke-width="7"/>` +
    `<ellipse cx="720" cy="700" rx="150" ry="80" fill="white" stroke-width="7"/>` +
    [0, 1, 2, 3, 4, 5].map((i) => `<path d="M590,${660 + i * 16} Q720,${640 + i * 22} 860,${680 + i * 10}" stroke-width="3"/>`).join('') +
    `<path d="${d}" fill="white" stroke-width="8"/>` +
    `<g clip-path="url(#c)">${giros}<path d="M200,520 C380,430 520,520 700,420" stroke-width="9"/></g>`;
  await sharp(Buffer.from(svg(1024, 1024, cuerpo))).png().toFile('entrada/cerebro/organo.png');
}

// ---- Neurona (vertical 9:16): cuerpo arriba (22 %), axón largo hacia abajo ----
{
  const W = 1080, H = 1920, sx = W / 2, sy = H * 0.22;
  let p = '';
  const rama = (x, y, a, l, g) => {
    if (g > 5 || l < 12) return;
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
    p += `<path d="M${x},${y} Q${(x + x2) / 2 + (r() - 0.5) * l * 0.4},${(y + y2) / 2 + (r() - 0.5) * l * 0.4} ${x2},${y2}" stroke-width="${Math.max(2, 16 - g * 3)}"/>`;
    rama(x2, y2, a - 0.35 - r() * 0.3, l * 0.72, g + 1);
    rama(x2, y2, a + 0.35 + r() * 0.3, l * 0.72, g + 1);
  };
  for (let i = 0; i < 7; i++) rama(sx, sy, -Math.PI / 2 + (i - 3) * 0.42, 190 + r() * 60, 0);
  p += `<path d="M${sx},${sy} C${sx + 30},${H * 0.45} ${sx - 30},${H * 0.7} ${sx},${H * 0.9}" stroke-width="14"/>`;
  for (let i = 0; i < 8; i++) {
    const y = H * 0.32 + i * H * 0.07;
    p += `<rect x="${sx - 26}" y="${y}" width="52" height="${H * 0.05}" rx="24" fill="white" stroke-width="5"/>`;
  }
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + (i - 2.5) * 0.35;
    const x2 = sx + Math.cos(a) * 150, y2 = H * 0.9 + Math.sin(a) * 140;
    p += `<path d="M${sx},${H * 0.9} L${x2},${y2}" stroke-width="6"/><circle cx="${x2}" cy="${y2}" r="16" fill="#111"/>`;
  }
  p += `<circle cx="${sx}" cy="${sy}" r="70" fill="white" stroke-width="12"/><circle cx="${sx}" cy="${sy}" r="24" fill="#333"/>`;
  await sharp(Buffer.from(svg(W, H, p))).png().toFile('entrada/cerebro/celula.png');
}

// ---- Lupa: sinapsis con vesículas ----
{
  let p = `<path d="M180,40 C160,300 240,420 512,440 C784,420 864,300 844,40" fill="white" stroke-width="10"/>`;
  for (let i = 0; i < 26; i++) {
    const x = 300 + r() * 420, y = 150 + r() * 240;
    p += `<circle cx="${x}" cy="${y}" r="${18 + r() * 12}" stroke-width="5"/>`;
  }
  p += `<path d="M120,1000 C140,700 260,600 512,600 C764,600 884,700 904,1000" fill="white" stroke-width="10"/>`;
  for (let i = 0; i < 9; i++) p += `<rect x="${250 + i * 60}" y="600" width="26" height="40" rx="6" fill="#222"/>`;
  for (let i = 0; i < 40; i++) p += `<circle cx="${330 + r() * 360}" cy="${470 + r() * 110}" r="6" fill="#111"/>`;
  await sharp(Buffer.from(svg(1024, 1024, p))).png().toFile('entrada/cerebro/lupa.png');
}
console.log('Imágenes de muestra en entrada/cerebro/ (tinta sobre blanco).');
