import * as THREE from 'three';
import {T_FREEZE, T_IMPACT, T_RESUME, T_REW_END, charPos} from './timeline';
// Cámara virtual: ángulo alrededor (az, grados), altura (el, grados), distancia (r), punto que mira y lente.
type K = {t: number; az: number; el: number; r: number; tg: [number, number, number] | 'char'; fov: number; cut?: boolean};
// El personaje manda: casi siempre cerca (ocupa media pantalla o más) y la explosión detrás.
const E: [number, number, number] = [-1.9, 2.3, -5.6];
// Lente larga (~32°) y cámara lejos: el personaje ocupa 35–55 % del alto con el mundo alrededor (como la referencia).
const KEYS: K[] = [
  {t: 0.0, az: 14, el: -2, r: 10.8, tg: 'char', fov: 32},
  {t: 1.35, az: 6, el: -1, r: 10.2, tg: 'char', fov: 32},
  {t: 1.5, az: 22, el: 6, r: 14, tg: [-1.0, 2.2, -3.0], fov: 34, cut: true},
  {t: 1.95, az: 18, el: 5, r: 12.5, tg: [-1.0, 2.2, -3.0], fov: 34},
  {t: T_FREEZE, az: 12, el: -3, r: 8.6, tg: 'char', fov: 32, cut: true},
  {t: 2.6, az: -8, el: -5, r: 9.4, tg: [0, 1.5, 0.3], fov: 32},
  {t: 3.45, az: -38, el: -2, r: 10.3, tg: [-0.3, 1.6, 0.1], fov: 32},
  {t: 3.9, az: 40, el: 6, r: 19, tg: E, fov: 32, cut: true},
  {t: 4.6, az: 68, el: 8, r: 18, tg: E, fov: 32},
  {t: 4.75, az: 24, el: -2, r: 10.6, tg: 'char', fov: 32, cut: true},
  {t: 6.4, az: 50, el: -2, r: 9.6, tg: 'char', fov: 32},
  {t: 6.95, az: 30, el: 4, r: 15, tg: [-0.4, 1.9, -0.6], fov: 32, cut: true},
  {t: T_REW_END, az: 22, el: 3, r: 14, tg: [-0.4, 1.9, -0.6], fov: 32},
  {t: T_RESUME, az: 28, el: -2, r: 10.3, tg: 'char', fov: 32, cut: true},
  {t: T_IMPACT, az: 30, el: -2, r: 10.6, tg: 'char', fov: 32},
  {t: 10.0, az: 36, el: -3, r: 9.1, tg: 'char', fov: 32},
];
function val(k: K, t: number): number[] {
  const tg = k.tg === 'char' ? (() => { const p = charPos(t); return [p.x, 1.4, p.z + 0.2]; })() : k.tg;
  return [k.az, k.el, k.r, tg[0], tg[1], tg[2], k.fov];
}
export function cameraAt(t: number) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const k0 = KEYS[i], k1 = KEYS[i + 1];
  const h = k1.t - k0.t;
  const u = Math.min(1, Math.max(0, (t - k0.t) / h));
  const p0 = val(k0, t);
  // antes de un corte la cámara no viaja hacia el plano siguiente: se queda y se acerca despacio
  const p1 = k1.cut ? p0.map((v, n) => (n === 2 ? v * 0.9 : v)) : val(k1, t);
  const tan = (j: number) => {
    if (j <= 0 || j >= KEYS.length - 1) return p0.map(() => 0);
    const a = val(KEYS[j - 1], t), c = val(KEYS[j + 1], t);
    const dt = KEYS[j + 1].t - KEYS[j - 1].t;
    // la parada del tiempo y la vuelta rápida cortan la tangente para un arranque/parada limpios
    if (KEYS[j].cut || KEYS[j + 1]?.cut) return p0.map(() => 0);
    return a.map((v, n) => (c[n] - v) / dt);
  };
  // corte seco: salta de golpe al plano nuevo (como los cortes rápidos de la referencia)
  const m0 = tan(i), m1 = tan(i + 1);
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const v = p0.map((a, n) => h00 * a + h10 * h * m0[n] + h01 * p1[n] + h11 * h * m1[n]);
  let [az, el, r, tx, ty, tz, fov] = v;
  // pulso de mano (muy leve) y sacudida en el impacto
  const sh = (c: number) => Math.max(0, 1 - (t - c) / 0.45) * (t > c ? 1 : 0);
  const shake = Math.max(sh(T_IMPACT), sh(1.4));
  tx += Math.sin(t * 1.7) * 0.02 + Math.sin(t * 47) * 0.05 * shake;
  ty += Math.sin(t * 1.3 + 1) * 0.015 + Math.cos(t * 53) * 0.05 * shake;
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  const pos = new THREE.Vector3(tx + r * Math.cos(e) * Math.sin(a), ty + r * Math.sin(e), tz + r * Math.cos(e) * Math.cos(a));
  return {pos, target: new THREE.Vector3(tx, ty, tz), fov};
}
// desenfoque de los barridos rápidos (0..1)
export function whipBlur(t: number) {
  const b = (c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);
  return Math.max(b(1.47, 0.07), b(3.87, 0.07), b(4.72, 0.07), b(6.92, 0.07), b(T_RESUME - 0.03, 0.07));
}
