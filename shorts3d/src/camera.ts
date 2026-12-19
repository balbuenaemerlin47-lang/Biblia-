import * as THREE from 'three';
import {T_FREEZE, T_IMPACT, T_RESUME, T_REW, T_REW_END, charPos} from './timeline';
// Cámara virtual: ángulo alrededor (az, grados), altura (el, grados), distancia (r), punto que mira y lente.
type K = {t: number; az: number; el: number; r: number; tg: [number, number, number] | 'char'; fov: number};
const KEYS: K[] = [
  {t: 0.0, az: 32, el: 6, r: 4.6, tg: 'char', fov: 50},
  {t: 1.6, az: 26, el: 7, r: 4.3, tg: 'char', fov: 50},
  {t: T_FREEZE, az: 22, el: 8, r: 4.7, tg: [0, 2.15, 0.15], fov: 52},
  {t: 3.5, az: 150, el: 13, r: 4.0, tg: [0, 2.2, 0.25], fov: 52},
  {t: 4.3, az: 212, el: 15, r: 3.3, tg: [0, 2.0, 0.25], fov: 54}, // (el ejemplo original metía la cámara dentro del edificio)
  {t: 5.15, az: 338, el: 9, r: 3.9, tg: [0.1, 1.85, 0.3], fov: 50},
  {t: 5.8, az: 362, el: 9, r: 4.8, tg: [0.35, 1.7, 0.8], fov: 50},
  {t: 7.15, az: 372, el: 9, r: 5.4, tg: [0.85, 1.65, 1.45], fov: 50},
  {t: 7.45, az: 336, el: -7, r: 5.8, tg: [0.5, 2.95, 0.95], fov: 56},
  {t: T_REW_END, az: 326, el: -5, r: 6.2, tg: [0.5, 3.3, 0.95], fov: 56},
  {t: T_RESUME - 0.05, az: 350, el: 6, r: 7.0, tg: [0.45, 3.0, 0.95], fov: 52},
  {t: T_IMPACT, az: 353, el: 6, r: 6.2, tg: [0.45, 1.9, 0.95], fov: 52},
  {t: 11.6, az: 370, el: 6, r: 4.2, tg: [0.95, 1.55, 1.6], fov: 50},
  {t: 14.0, az: 384, el: 5, r: 3.4, tg: [1.0, 1.6, 1.6], fov: 50},
];
function val(k: K, t: number): number[] {
  const tg = k.tg === 'char' ? (() => { const p = charPos(t); return [p.x, 1.45, p.z + 0.4]; })() : k.tg;
  return [k.az, k.el, k.r, tg[0], tg[1], tg[2], k.fov];
}
export function cameraAt(t: number) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const k0 = KEYS[i], k1 = KEYS[i + 1];
  const h = k1.t - k0.t;
  const u = Math.min(1, Math.max(0, (t - k0.t) / h));
  const p0 = val(k0, t), p1 = val(k1, t);
  const tan = (j: number) => {
    if (j <= 0 || j >= KEYS.length - 1) return p0.map(() => 0);
    const a = val(KEYS[j - 1], t), c = val(KEYS[j + 1], t);
    const dt = KEYS[j + 1].t - KEYS[j - 1].t;
    // la parada del tiempo y la vuelta rápida cortan la tangente para un arranque/parada limpios
    if ([T_FREEZE, 7.45, 7.15].includes(KEYS[j].t)) return p0.map(() => 0);
    return a.map((v, n) => (c[n] - v) / dt);
  };
  const m0 = tan(i), m1 = tan(i + 1);
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const v = p0.map((a, n) => h00 * a + h10 * h * m0[n] + h01 * p1[n] + h11 * h * m1[n]);
  let [az, el, r, tx, ty, tz, fov] = v;
  // pulso de mano (muy leve) y sacudida en el impacto
  const shake = Math.max(0, 1 - (t - T_IMPACT) / 0.45) * (t > T_IMPACT ? 1 : 0);
  tx += Math.sin(t * 1.7) * 0.02 + Math.sin(t * 47) * 0.05 * shake;
  ty += Math.sin(t * 1.3 + 1) * 0.015 + Math.cos(t * 53) * 0.05 * shake;
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  const pos = new THREE.Vector3(tx + r * Math.cos(e) * Math.sin(a), ty + r * Math.sin(e), tz + r * Math.cos(e) * Math.cos(a));
  return {pos, target: new THREE.Vector3(tx, ty, tz), fov};
}
// desenfoque de los barridos rápidos (0..1)
export function whipBlur(t: number) {
  const b = (c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);
  return Math.max(b(7.3, 0.16), b(T_REW + 0.0, 0.0));
}
