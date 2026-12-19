import {Eyes, Mouth} from './timeline';
// Dibuja la cara plana (estilo dibujo) en un canvas transparente.
export const FACE_W = 512, FACE_H = 448;
export type Brows = 'none' | 'angry' | 'worried' | 'up';
export type FaceExtra = {brows?: Brows; mustache?: string | null; beard?: string | null};
// devuelve una clave: si no cambió desde el cuadro anterior no hace falta volver a subir la textura
export function faceKey(eyes: Eyes, mouth: Mouth, talk: number, pupil: [number, number], t: number, ex: FaceExtra = {}) {
  const open = talk ? Math.round((0.35 + 0.65 * Math.abs(Math.sin(t * 13.5) * Math.cos(t * 5.1))) * 8) : 0;
  return [eyes, mouth, open, pupil[0].toFixed(1), pupil[1].toFixed(1), ex.brows ?? 'none'].join('|');
}
export function drawFace(ctx: CanvasRenderingContext2D, eyes: Eyes, mouth: Mouth, talk: number, pupil: [number, number], t: number, fx: FaceExtra = {}) {
  ctx.clearRect(0, 0, FACE_W, FACE_H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#151515';
  ctx.fillStyle = '#151515';
  const ex = [FACE_W * 0.36, FACE_W * 0.64];
  const ey = FACE_H * 0.4;
  for (const [i, x] of ex.entries()) {
    const side = i === 0 ? -1 : 1;
    ctx.lineWidth = 13;
    if (eyes === 'dot') {
      ctx.beginPath(); ctx.ellipse(x + pupil[0] * 8, ey + pupil[1] * 10, 22, 31, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + pupil[0] * 8 + 7, ey + pupil[1] * 10 - 11, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#151515';
    } else if (eyes === 'wide') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(x, ey, 46, 54, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#151515';
      ctx.beginPath(); ctx.arc(x + pupil[0] * 18, ey + pupil[1] * 24, 16, 0, Math.PI * 2); ctx.fill();
    } else if (eyes === 'smug') {
      // párpado caído: media luna con línea recta arriba
      ctx.beginPath(); ctx.ellipse(x + pupil[0] * 6, ey + 6 + pupil[1] * 5, 17, 17, 0, 0, Math.PI); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 30, ey + 4 - side * 3); ctx.lineTo(x + 28, ey + 4 + side * 3); ctx.stroke();
      // ceja levantada en un lado
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(x - 24, ey - 38 - (side > 0 ? 12 : 0)); ctx.quadraticCurveTo(x, ey - 50 - (side > 0 ? 14 : 0), x + 24, ey - 40 - (side > 0 ? 8 : 0)); ctx.stroke();
    } else if (eyes === 'happy') {
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(x, ey + 10, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else {
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x - 22, ey + 2); ctx.quadraticCurveTo(x, ey + 12, x + 22, ey + 2); ctx.stroke();
    }
  }
  // cejas (enojo, miedo, sorpresa)
  if (fx.brows && fx.brows !== 'none') {
    ctx.lineWidth = 14;
    for (const [i, x] of [FACE_W * 0.36, FACE_W * 0.64].entries()) {
      const side = i === 0 ? -1 : 1, by = ey - (eyes === 'wide' ? 72 : 52);
      const inner = fx.brows === 'angry' ? 16 : fx.brows === 'worried' ? -14 : -4, outer = fx.brows === 'angry' ? -8 : fx.brows === 'worried' ? 10 : -4;
      ctx.beginPath(); ctx.moveTo(x - side * 26, by + inner); ctx.lineTo(x + side * 28, by + outer + (fx.brows === 'up' ? -10 : 0)); ctx.stroke();
    }
  }
  // boca: cuando habla se abre y cierra
  const open = talk ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13.5) * Math.cos(t * 5.1)) : 0;
  const mx = FACE_W * 0.5, my = FACE_H * 0.7;
  ctx.save(); ctx.translate(mx, my); ctx.scale(1.3, 1.3); ctx.translate(-mx, -my);
  ctx.lineWidth = 12;
  if (mouth === 'yell') {
    // grito: boca muy abierta, ancha arriba
    const h = 30 + open * 14;
    ctx.beginPath(); ctx.moveTo(mx - 40, my - 14); ctx.quadraticCurveTo(mx, my - 24, mx + 40, my - 14); ctx.quadraticCurveTo(mx + 30, my + h * 1.6, mx, my + h * 1.6); ctx.quadraticCurveTo(mx - 30, my + h * 1.6, mx - 40, my - 14); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#e0605a'; ctx.beginPath(); ctx.ellipse(mx, my + h * 1.5, 26, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.fillStyle = '#151515';
  } else if (mouth === 'frown' && !talk) {
    ctx.beginPath(); ctx.moveTo(mx - 28, my + 10); ctx.quadraticCurveTo(mx, my - 14, mx + 28, my + 10); ctx.stroke();
  } else if (mouth === 'o') {
    ctx.beginPath(); ctx.ellipse(mx, my, 17, 22 + open * 8, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mouth === 'flat' && !talk) {
    ctx.beginPath(); ctx.moveTo(mx - 24, my); ctx.lineTo(mx + 24, my); ctx.stroke();
  } else if (open > 0 || mouth === 'grin') {
    const w = mouth === 'grin' ? 52 : mouth === 'smirk' ? 34 : 40;
    const h = mouth === 'grin' ? 30 + open * 16 : 8 + open * 30;
    const off = mouth === 'smirk' ? 10 : 0;
    ctx.beginPath();
    ctx.moveTo(mx - w + off, my - 6 - (mouth === 'smirk' ? -4 : 0));
    ctx.quadraticCurveTo(mx + off, my - 2, mx + w + off, my - 8 - (mouth === 'smirk' ? 10 : 0));
    ctx.quadraticCurveTo(mx + off, my + h * 2, mx - w + off, my - 6 - (mouth === 'smirk' ? -4 : 0));
    ctx.closePath(); ctx.fill();
    // lengua
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#e0605a';
    ctx.beginPath(); ctx.ellipse(mx + off, my + h * 0.95, w * 0.55, h * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#151515';
  } else if (mouth === 'smirk') {
    ctx.beginPath(); ctx.moveTo(mx - 26, my + 2); ctx.quadraticCurveTo(mx + 4, my + 12, mx + 34, my - 12); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(mx - 30, my - 4); ctx.quadraticCurveTo(mx, my + 22, mx + 30, my - 4); ctx.stroke();
  }
  ctx.restore();
  if (fx.beard) {
    ctx.fillStyle = fx.beard;
    ctx.beginPath(); ctx.moveTo(FACE_W * 0.24, FACE_H * 0.62); ctx.quadraticCurveTo(FACE_W * 0.5, FACE_H * 1.12, FACE_W * 0.76, FACE_H * 0.62);
    ctx.quadraticCurveTo(FACE_W * 0.5, FACE_H * 0.86, FACE_W * 0.24, FACE_H * 0.62); ctx.fill();
  }
  if (fx.mustache) {
    // bigote grande de puntas curvas (húsares, oficiales, turcos)
    const mx = FACE_W * 0.5, my = FACE_H * 0.6;
    ctx.fillStyle = fx.mustache;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(mx, my - 4);
      ctx.bezierCurveTo(mx + sd * 40, my - 30, mx + sd * 80, my - 6, mx + sd * 104, my - 30);
      ctx.bezierCurveTo(mx + sd * 92, my + 16, mx + sd * 40, my + 18, mx, my + 8);
      ctx.fill();
    }
    ctx.fillStyle = '#151515';
  }
}
