// El cuerpo continuo desde 53 s hasta el final: una sola cámara que viaja de órgano en órgano.
import React from 'react';
import * as THREE from 'three';
import {Ambiente, camaraEn, K, lat, PIEZAS, pulso, Puente, sube, useUnDibujo} from './Muestra';
import {azar, clamp, curva, esferaR, fib, Flujo, Gel, Instancias, mod1, paso, Puntos, unaVez, V} from './Base2';
import {llave} from './Interior1';
import {Cristal, esqueleto, Est, geo, Pieza, Tejido, Vaso, vasosAzules, vasosRojos} from './Piezas';

const T = Infinity;
export const CAM2: K[] = [
  [52.0, [0.3, 9.46, 0.35], [-0.42, 9.51, 0.0], 38], [54.4, [0.35, 9.45, 0.85], [-0.45, 9.52, 0.03], 37], [57, [-0.3, 9.28, 1.3], [-0.5, 9.53, 0.05], 36], [60, [-1.15, 9.42, 1.6], [-0.5, 9.56, 0.05], 36], [63.5, [-1.6, 9.75, 2.7], [-0.45, 9.75, 0.1], 37], [66.2, [-1.4, 10.2, 3.0], [-0.4, 10.4, 0.2], 38],
  [68.6, [-1.35, 10.45, 2.2], [-0.38, 11.2, 0.4], 38], [71.2, [-0.9, 10.7, 1.75], [-0.4, 11.2, 0.45], 38], [74, [-0.4, 10.85, 2.0], [-0.36, 11.28, 0.4], 38], [77.2, [0.35, 10.85, 1.9], [-0.28, 11.15, 0.4], 38], [80, [-0.1, 10.95, 1.5], [-0.38, 11.14, 0.45], 37], [81.8, [-0.36, 11.1, 0.95], [-0.4, 11.15, 0.4], 37],
  [90, [-0.3, 11.0, 1.2], [-0.38, 11.2, 0.4], 37], [92.2, [0.25, 10.85, 2.4], [-0.2, 11.15, 0.3], 38], [95, [0.95, 10.95, 3.0], [-0.05, 11.2, 0.2], 38], [97.6, [1.9, 11.5, 3.2], [0.3, 11.6, 0.0], 38],
  [100.5, [2.9, 12.0, 1.5], [0.85, 11.95, -0.4], 38], [103.2, [2.8, 12.2, -0.6], [0.95, 11.95, -0.5], 37], [106.2, [2.5, 11.85, -1.7], [0.95, 11.95, -0.5], 36], [109.4, [2.0, 11.95, -1.0], [0.95, 11.95, -0.52], 36], [111.4, [1.45, 11.95, -0.7], [0.95, 11.95, -0.52], 37],
  [123.2, [1.6, 12.0, -0.8], [0.9, 11.95, -0.5], 37], [126, [2.5, 12.3, -2.3], [0.2, 12.0, -0.3], 38], [129.4, [1.0, 12.4, -3.9], [0.0, 12.0, -0.3], 38], [133, [-1.9, 12.2, -3.9], [0.1, 12.0, -0.3], 38], [136.6, [-4.1, 12.0, -1.2], [0, 12.0, 0], 38],
  [140, [-3.2, 12.2, 4.0], [0, 12.0, 0.1], 38], [143, [-0.4, 12.0, 4.3], [0.3, 11.8, 0.3], 37], [146, [1.3, 11.8, 2.9], [0.4, 11.8, 0.3], 36], [148.2, [0.8, 11.75, 1.9], [0.42, 11.75, 0.35], 36], [149.4, [0.6, 11.75, 1.4], [0.42, 11.75, 0.35], 37],
  [157.4, [0.5, 11.3, 1.9], [0.1, 11.0, 0.4], 38], [160.4, [0.1, 10.5, 2.7], [0.05, 10.3, 0.4], 38], [163.2, [-0.7, 11.8, 3.3], [0.2, 11.85, 0.1], 37], [166.6, [1.0, 12.2, 3.3], [0.18, 12.0, 0.1], 37], [170.6, [1.0, 11.8, 2.6], [0.2, 11.6, 0.2], 37], [173.6, [0.2, 11.0, 2.6], [0.12, 11.0, 0.4], 37], [177, [-1.1, 11.7, 3.1], [0.15, 11.8, 0.1], 37], [181, [-1.5, 12.8, 4.2], [0.05, 12.9, 0], 38],
  [185.2, [-1.1, 15.7, 3.5], [0.1, 16.1, -0.1], 38], [188.4, [0.5, 16.0, 3.4], [0.5, 16.15, 0.0], 38], [191.4, [1.7, 13.8, 4.8], [0.1, 13.0, 0], 38], [195, [0.6, 11.9, 3.6], [0.15, 11.5, 0.1], 37], [198.2, [0.95, 11.5, 2.2], [0.1, 11.2, 0.2], 36], [201.4, [-0.2, 11.6, 1.9], [0.1, 11.2, 0.2], 36], [204.6, [-0.95, 11.3, 1.7], [0.05, 11.2, 0.2], 36], [207.4, [-0.3, 11.0, 1.5], [0.05, 11.18, 0.2], 36], [210.2, [0.35, 11.2, 0.95], [0.2, 11.2, 0.2], 37],
  [218.4, [0.4, 11.3, 1.2], [0.15, 11.2, 0.2], 37], [221.4, [1.0, 11.6, 2.7], [0.1, 11.3, 0.1], 37], [225.2, [-0.9, 11.5, 3.3], [0.1, 11.3, 0.1], 37], [229, [-1.5, 11.0, 3.0], [0.1, 11.1, 0.2], 37], [233, [-0.6, 10.6, 3.1], [0.0, 10.6, 0.2], 37],
  [236.6, [0.9, 10.0, 2.7], [0.05, 10.1, 0.4], 37], [240, [1.2, 9.6, 2.3], [0.05, 10.1, 0.4], 37], [242.6, [0.3, 10.0, 1.45], [0.05, 10.1, 0.4], 38], [252, [0.2, 10.1, 1.7], [0.05, 10.15, 0.4], 38], [255.2, [-1.6, 9.9, 3.5], [0, 10.1, 0.1], 38], [258.4, [-0.9, 10.5, 3.8], [0, 10.2, 0.1], 38], [261.4, [1.2, 10.1, 3.3], [0.05, 9.95, 0.2], 38], [264.2, [2.4, 12.2, 5.0], [0.6, 12.6, 0], 40], [267, [1.9, 13.9, 4.3], [0.8, 13.9, 0.1], 40], [269.8, [0.2, 13.0, 5.2], [0.3, 12.8, 0], 40],
  [273, [-3.2, 12.4, 6.6], [0, 12.2, 0], 40], [276.6, [0.4, 12.9, 7.0], [0, 12.6, 0], 39], [280, [1.4, 13.7, 4.7], [0, 13.3, 0], 38], [283, [0.3, 13.7, 3.9], [0, 13.3, 0], 38], [285, [-0.4, 13.7, 2.8], [-0.4, 13.3, 0], 38], [287, [-0.7, 13.4, 1.5], [-0.75, 13.2, 0], 38],
  [299.2, [-0.7, 13.3, 2.0], [-0.6, 13.2, 0], 38], [302, [0.1, 13.4, 4.3], [0, 13.2, 0], 38], [305.4, [1.4, 13.4, 4.2], [0, 13.2, 0], 38], [309, [-0.8, 13.3, 4.5], [0, 13.2, 0], 38], [312.6, [-3.6, 12.6, 2.9], [0, 12.4, 0], 38],
  [315.4, [-3.3, 11.8, -2.1], [0, 11.2, -0.1], 38], [317.6, [-1.1, 11.4, -2.9], [-0.2, 11.05, -0.15], 37], [319.6, [-0.7, 11.1, -1.5], [-0.62, 11.05, -0.15], 37], [329, [-0.4, 11.1, -1.8], [-0.3, 11.05, -0.15], 37], [331.6, [0.7, 11.5, -3.2], [0, 11.1, -0.15], 37], [334.6, [1.8, 11.5, -3.5], [0.1, 11.2, -0.15], 38], [338, [3.4, 11.9, -4.2], [1.3, 11.5, -0.2], 40], [342, [2.2, 12.0, -5.0], [1.0, 11.6, -0.2], 40], [346, [0.4, 11.4, -3.3], [0, 11.1, -0.15], 37], [349, [-1.4, 11.4, -2.9], [0, 11.1, -0.15], 37],
  [352, [-3.9, 11.8, -0.6], [-0.1, 11.7, 0], 38], [354.6, [-2.9, 12.0, 2.7], [-0.15, 11.8, 0.1], 38], [356.8, [-0.9, 11.8, 3.1], [-0.15, 11.85, 0.2], 37], [359, [-0.35, 11.9, 1.7], [-0.3, 11.9, 0.3], 37], [365, [-0.35, 11.95, 2.0], [-0.2, 11.9, 0.3], 37], [368, [0.9, 12.2, 3.4], [0.0, 11.85, 0.2], 37], [371, [1.1, 12.2, 4.4], [0.4, 11.9, 0.2], 38], [375, [2.5, 12.3, 7.6], [2.4, 12.1, 0], 38], [378.8, [2.1, 12.2, 7.0], [2.3, 12.1, 0], 38], [382, [0.4, 12.1, 4.2], [0, 11.85, 0], 37], [386, [-1.2, 11.8, 3.8], [0, 11.8, 0], 37], [390, [-2.3, 12.5, 5.2], [0, 12.2, 0], 38], [394, [-0.7, 12.7, 6.0], [0, 12.4, 0], 38], [397, [0.7, 13.2, 4.6], [0.1, 13.0, 0], 38],
  [399.8, [1.3, 13.3, 3.1], [0.2, 13.0, 0.2], 37], [402.6, [0.6, 12.8, 2.6], [0.2, 13.0, 0.2], 37], [405.4, [-0.9, 13.2, 3.0], [0.15, 13.1, 0.1], 38], [408.4, [-1.8, 13.8, 5.0], [0, 13.2, 0], 40], [411, [0.8, 13.2, 2.3], [0.22, 13.0, 0.3], 37], [413, [0.45, 13.05, 1.4], [0.25, 12.95, 0.4], 37], [418.6, [0.55, 13.05, 1.7], [0.22, 12.95, 0.3], 37], [421, [1.2, 13.1, 2.7], [0.2, 13.0, 0.2], 37], [424, [0.5, 14.0, 3.6], [0.1, 14.3, 0], 38], [426.4, [-0.5, 15.7, 3.9], [0, 15.9, -0.1], 38], [429.4, [-1.7, 14.0, 5.0], [-0.2, 13.5, 0], 38], [432.4, [-2.4, 13.3, 4.6], [-0.7, 13.1, 0.2], 38], [435.2, [0.2, 13.1, 4.0], [0.1, 13.0, 0.1], 38], [437.6, [0.8, 13.6, 2.5], [0.15, 13.8, 0.1], 38], [440, [0.8, 15.2, 2.6], [0.1, 15.5, 0], 38],
  [442.4, [1.0, 16.3, 3.1], [0, 16.3, -0.2], 37], [446, [-1.6, 16.6, 2.9], [0, 16.3, -0.2], 37], [449.4, [-1.1, 16.6, 2.1], [-0.1, 16.35, -0.2], 37], [451.4, [-0.65, 16.55, 1.4], [-0.2, 16.4, 0], 37], [461, [-0.7, 16.5, 1.7], [-0.1, 16.3, -0.1], 37], [464, [0.7, 14.7, 5.0], [0, 14.4, 0], 39], [467, [1.3, 15.4, 4.6], [0, 15.5, 0], 38], [470, [0.4, 15.9, 3.9], [0, 15.8, 0], 38], [473.4, [0, 13.7, 7.0], [0, 13.2, 0], 39], [476.8, [-1.1, 12.7, 7.4], [0, 12.4, 0], 38],
  [479.4, [-4.0, 11.9, 2.2], [0, 11.4, 0], 38], [481.6, [-2.6, 11.4, -2.9], [0, 11.1, -0.1], 37], [483.4, [-0.4, 11.3, -9], [0.5, 10.6, 0], 38], [485.8, [2.8, 11.0, -41], [2.6, 9.3, 0], 40], [488.6, [2.2, 10.4, -37], [2.6, 9.3, 0], 40], [491.2, [-0.6, 11.3, -3.4], [0, 11.1, -0.1], 37], [493.8, [0.9, 11.4, -3.6], [0.75, 11.1, -0.6], 37], [496, [-1.4, 11.7, -3.6], [0.1, 11.4, -0.2], 38], [498, [-3.4, 11.9, 1.3], [-0.2, 11.8, 0], 38], [500.2, [-1.0, 11.8, 2.7], [-0.15, 11.85, 0.2], 37], [502.4, [7.0, 11.0, 20], [7.6, 9.4, 0], 40], [504.2, [6.2, 11.0, 18], [7.0, 9.4, 0], 40], [506.4, [-0.4, 11.9, 3.0], [-0.15, 11.85, 0.2], 37], [508.8, [-1.5, 11.7, 2.5], [-0.2, 11.85, 0.2], 37],
  [511.4, [-0.6, 12.2, 5.6], [0, 12.0, 0], 38], [514.6, [0.5, 12.2, 6.4], [0, 12.0, 0], 38], [518, [0.3, 12.1, 5.4], [0, 12.0, 0], 38], [521, [2.6, 12.6, 6.0], [0, 12.6, 0], 40], [525, [-1.8, 12.9, 7.4], [0, 12.9, 0], 40], [530, [0.6, 12.8, 9.4], [0.9, 12.8, 0], 40], [540, [2.0, 12.7, 11.0], [1.2, 12.7, 0], 40],
];
// [órganos, sube a..b, baja c..d]
type W = [Pieza[], number, number, number, number];
const TODOS = PIEZAS.filter((k) => k !== 'pulmones');
const sin = (...q: Pieza[]) => TODOS.filter((k) => !q.includes(k));
const FOCO: W[] = [ // estos quedan vivos, el resto baja
  [['vesicula', 'higado'], 67.5, 69.2, 95, 97.5], [['bazo'], 100, 102, 123.5, 125], [['higado'], 124.5, 126, 129.5, 131], [['estomago', 'esofago'], 142.6, 144, 157, 158.5], [['delgado'], 158.6, 160, 162, 163], [['esofago', 'delgado'], 163.5, 165.5, 181, 183], [['cerebro'], 184, 185.6, 189.4, 191], [['pancreas'], 196.5, 198.4, 231, 233], [['delgado'], 234.5, 236.5, 262, 264], [['corazon', 'grandes'], 279, 281, 285, 287], [['corazon', 'grandes'], 264.6, 266, 269.6, 271], [['rinones'], 313.6, 315.6, 349.6, 352], [['higado'], 353.4, 355, 394, 396], [['corazon', 'grandes'], 399.2, 400.6, 435.6, 437.2], [['cerebro'], 440, 441.6, 461, 463], [['cerebro', 'corazon', 'grandes'], 462, 463.4, 469.6, 471.4], [['rinones'], 480, 481.4, 495, 496.6], [['higado'], 497, 498.4, 509, 510.6]];
const VIDRIO: W[] = [ // se vuelven de cristal para dejar ver detrás
  [sin('apendice', 'colon'), 0, 1, 64.5, 67.4], [['colon', 'delgado'], 67.6, 69.6, 96, 98.4], [['estomago', 'colon', 'pancreas'], 99.6, 101.6, 124, 126], [['higado', 'colon'], 160.8, 163, 181, 183.4], [['estomago', 'colon', 'higado', 'vesicula'], 195.8, 198.2, 230, 233], [['delgado'], 204, 206, 231, 233]];
const FUERA: W[] = [ // desaparecen
  [['apendice'], 59.9, 61.0, 64.8, 66.8], [['vesicula'], 90.4, 91.8, 97.6, 99.4], [['bazo'], 123.5, 125.2, 137.8, 140.2], [['estomago'], 162.9, 164.8, 191.8, 194.4], [['pancreas'], 219.4, 221.2, 231, 233.4], [['colon'], 254.6, 256.8, 268.6, 271.4], [['higado'], 384.4, 386, 394.6, 397], [['corazon'], T, T, T, T]];
const LUZ: [Pieza[], number, number, number, number, string, number][] = [
  [['apendice'], 53, 53.4, 58.8, 59.8, '#ff3a22', 1.3], [['vesicula'], 69, 70.4, 76, 77.4, '#9dff5a', 0.8], [['vesicula'], 77.6, 78.2, 79.8, 80.8, '#d8ff6a', 1.2], [['higado'], 91.4, 92.2, 94, 95, '#ffb52e', 0.6], [['bazo'], 101, 102.6, 109, 111, '#c07aff', 1.0], [['higado'], 124.8, 125.6, 128.4, 129.4, '#ffb52e', 0.9], [['estomago'], 143, 144, 147, 148.4, '#ffb08a', 0.5], [['delgado'], 158.6, 159.8, 162, 163, '#ffb52e', 1.0],
  [['cerebro'], 184, 185, 189, 190, '#6ec8ff', 0.8], [['pancreas'], 198.6, 199.8, 209, 211, '#ffd45a', 1.0], [['delgado'], 236, 237.5, 241.5, 243, '#ffb08a', 0.7], [['colon'], 252.8, 253.6, 254.8, 256, '#ff9a5a', 1.1], [['rinones'], 313.4, 315, 318, 319.6, '#ffb08a', 0.8], [['rinones'], 345.4, 346.6, 350.6, 352.4, '#ffb52e', 1.7], [['higado'], 353.6, 355.2, 357.6, 359, '#ffb08a', 0.7], [['higado'], 370, 371, 376, 378, '#6affa8', 0.9], [['corazon', 'grandes'], 399.4, 400.4, 411, 412.4, '#ff3a2a', 0.7],
  [['cerebro'], 440, 441.2, 450, 451.6, '#6ec8ff', 0.8], [['rinones'], 478.8, 480.4, 495.6, 497, '#ffb52e', 1.5], [['higado'], 496.6, 498, 509.6, 511, '#ffb52e', 0.3]];
const w4 = (t: number, a: number, b: number, c: number, d: number) => (a === T ? 0 : sube(t, a, b, c, d));
const TOUR2: [Pieza, number][] = [['cerebro', 519.4], ['corazon', 520.2], ['higado', 521], ['estomago', 521.8], ['pancreas', 522.6], ['delgado', 523.4], ['rinones', 524.2], ['bazo', 525]];

export const Cuerpo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const q = camaraEn(CAM2, t);
  const sil = sube(t, 476.6, 478, 479.6, 481) * 0.96 + 0, giro = sube(t, 509.8, 511.4, 517.6, 519.4), S1 = Math.max(sil, giro);
  // corazón: late, se desordena, se detiene; máquina; compresiones
  const parado = Math.max(sube(t, 422.2, 423.6, 434.6, 436.4), sube(t, 453.2, 454.6, 469.6, 471), sube(t, 473.4, 474.2, 476.6, 478)), loco = sube(t, 420.4, 421, 422.2, 423.6), rcp = sube(t, 461.6, 462.4, 466.8, 467.6), golpe = Math.max(0, Math.sin(t * 11.5)) ** 2;
  const L = lat(t) * (1 - parado) * (1 - loco) + 0.1 * parado + loco * (0.35 + 0.35 * Math.sin(t * 31) * Math.sin(t * 23)) + rcp * golpe * 1.2;
  const est = {} as Record<Pieza, Est>;
  const vid: Partial<Record<Pieza, number>> = {};
  for (const k of PIEZAS) {
    let v = 0.95, dis = 0, vd = 0, luz = 0, color = '#ffb52e';
    for (const [ks, a, b, c, d] of FOCO) if (!ks.includes(k)) v *= 1 - 0.62 * w4(t, a, b, c, d);
    for (const [ks, a, b, c, d] of VIDRIO) if (ks.includes(k)) vd = Math.max(vd, w4(t, a, b, c, d));
    let f = 0; for (const [ks, a, b, c, d] of FUERA) if (ks.includes(k)) f = Math.max(f, w4(t, a, b, c, d));
    dis = Math.max(vd, f); dis = dis > 0.985 ? 1 : dis * 0.98;
    for (const [ks, a, b, c, d, co, i] of LUZ) if (ks.includes(k)) { const x = w4(t, a, b, c, d) * i; if (x > luz) { luz = x; color = co; } }
    for (const [o, a] of TOUR2) if (o === k) { const p = pulso(t, a, 0.5); v += 0.35 * p; if (p * 0.8 > luz) { luz = p * 0.8; color = '#7fd4ff'; } }
    vid[k] = vd * (1 - f);
    est[k] = {v, dis, luz, color};
    const reo = k === 'higado' || k === 'rinones', s = Math.max(sil, reo ? 0 : giro);
    if (s > 0.01) Object.assign(est[k], {sil: s, luz: Math.max(luz, s * 0.95), color: '#ffb52e'});
    if (reo && giro > 0.01) Object.assign(est[k], {luz: Math.max(luz, giro * (1.5 + 0.35 * Math.sin(t * 3))), color: '#ffb52e', v: 0.95 + 0.25 * giro});
  }
  const X = (k: Pieza, x: Est) => Object.assign(est[k], x);
  // apéndice inflamado
  const infl = sube(t, 52, 54.6, 59.2, 60.2);
  X('apendice', {hin: 0.026 * infl * (1 + 0.16 * Math.sin(t * 5)), v: est.apendice.v! * (1 - 0.1 * infl)});
  if (t < 61) X('colon', {corte: -0.55 + 2.6 * paso(t, 56.6, 60.2)});
  // la vesícula se llena y se aprieta
  X('vesicula', {hin: 0.022 * sube(t, 72, 76.4, 77.6, 79) - 0.03 * sube(t, 77.8, 79, 80.6, 82)});
  if (sube(t, 258.9, 260.8, 269, 271) > 0.01) X('delgado', {dis: 0.72 * sube(t, 258.9, 260.8, 269, 271)});
  if (sil < 0.5) X('cerebro', {v: est.cerebro.v! * (1 - 0.72 * Math.max(sube(t, 424.4, 425.6, 428.4, 430), sube(t, 453.6, 456, 462, 463.4), sube(t, 474.4, 475.4, 476.6, 478))), luz: Math.max(est.cerebro.luz!, rcp * golpe * 0.9)});
  X('corazon', {luz: Math.max(est.corazon.luz! * (0.45 + 0.8 * L), rcp * golpe * 0.8, 0), v: est.corazon.v! * (1 - 0.5 * parado * (1 - rcp)), latido: [0.18, 13.0, 0.2, 1 - 0.058 * L]});
  X('grandes', {luz: est.grandes.luz! * (0.4 + 0.7 * L)});
  // riñones: uno solo, luego fallan los dos
  const unR = sube(t, 329.4, 331, 332.8, 334), falla = Math.max(sube(t, 334, 336, 343.6, 345.4), 0.6 * sube(t, 487, 490.8, 495, 497));
  if (unR > 0.005) X('rinones', {corte: 1.1 - 1.15 * unR});
  X('rinones', {v: est.rinones.v! * (1 - 0.55 * falla), cic: 0.5 * falla});
  // hígado: se dona un pedazo y vuelve a crecer
  const cort = Math.max(sube(t, 367.4, 369, 370.2, 374), 0.8 * sube(t, 381.6, 383, 384.2, 384.5));
  if (cort > 0.005) X('higado', {corte: 1.1 - 1.12 * cort});
  X('higado', {grasa: 0.82 * sube(t, 498.2, 500, 509.8, 511.2), cic: sube(t, 505.6, 508, 509.8, 511.2)});
  const px = (k: Pieza) => est[k];
  // pulmones
  const pul = sube(t, 278.6, 281, 311.6, 313.4), sinP = paso(t, 309.7, 310.8), unP = sube(t, 300, 302, 309.4, 310.2), resp = Math.sin((t - 279.7) * 1.35), aire = 0.5 + 0.5 * resp, inf = 1 + 0.035 * aire + 0.05 * sube(t, 302.4, 305, 309.6, 310.4);
  const cerca = sube(t, 312.6, 314.6, 351, 353) + sube(t, 480, 481, 496.6, 498);
  const pal = 1 - S1;
  const fuegoV = sube(t, 129.8, 130.8, 134, 136);
  return (
    <>
      <Camara q={q} t={t} />
      <Ambiente i={0.42 * (1 - 0.8 * sil - 0.45 * giro)} />
      <ambientLight intensity={0.22 * (1 - sil)} color="#9cc8ff" />
      <directionalLight position={[-4, 17, 8]} intensity={2.7 * (1 - 0.9 * sil - 0.3 * giro)} color="#fff0de" />
      <directionalLight position={[6, 14, -7]} intensity={2.4 * (1 - 0.8 * sil)} color="#3fb2ff" />
      <pointLight position={[2.5, 8.6, 4]} intensity={16 * (1 - sil)} color="#ff9a55" />
      {cerca > 0.01 && <directionalLight position={[-3, 15, -8]} intensity={2.2 * cerca} color="#fff0de" />}
      <Cristal g={geo('piel')} f={(0.9 - 0.35 * S1) * (t < 67 ? 0.4 + 0.6 * paso(t, 62, 67) : 1)} color={S1 > 0.5 ? '#3d7fd0' : '#2f9dff'} barrido={t > 271 && t < 279 ? 17.6 - (t - 271.6) * 1.9 : t > 519 ? 17.6 - (t - 519) * 1.7 : t > 138 && t < 143 ? 17.5 - (t - 138) * 2.4 : -99} />
      <Cristal g={esqueleto()} f={(0.34 + 0.9 * sube(t, 125.4, 126.2, 128.6, 129.8)) * (1 - 0.6 * S1) * (t < 67 ? 0.3 + 0.7 * paso(t, 63, 67) : 1)} color="#6fb4e8" pot={1.5} cerca={[0.8, 2.4]} orden={5} />
      {(pul < 0.98 || sinP > 0) && <Cristal g={geo('pulmones')} color={S1 > 0.3 ? '#c98a2a' : '#ff8fa0'} f={(t < 67 ? 0.62 * paso(t, 64, 67) : 0.62) * (1 - 0.35 * S1) * (1 - pul) * (1 - 0.5 * sube(t, 399, 401, 436, 438))} pot={1.7} cerca={[0.15, 0.9]} orden={6} />}
      {pul > 0.01 && sinP < 1 && <group position={[0, 13.3 * (1 - inf), 0]} scale={[inf, inf, inf]}><Cristal g={geo('pulmones')} color="#ff7f92" f={(1.15 + 0.35 * aire) * pul * (1 - sinP)} pot={1.15} cerca={[0.15, 0.8]} orden={6} corteX={unP > 0.005 ? 1.9 - 1.95 * unP : 99} /><Cristal g={geo('bronquios')} color="#ff8a5a" f={(0.62 + 0.4 * aire) * pul * (1 - sinP)} pot={0.7} cerca={[0.1, 0.5]} orden={7} corteX={unP > 0.005 ? 1.9 - 1.8 * unP : 99} /></group>}
      <Cristal g={geo('bronquios')} color="#ffb7a6" f={(t < 67 ? 0 : 0.5) * (1 - S1) * (1 - pul)} pot={1.7} cerca={[0.15, 0.9]} orden={6} />
      {PIEZAS.map((k) => (k !== 'pulmones' && (vid[k] ?? 0) > 0.01 ? <Cristal key={'v' + k} g={geo(k)} color="#4aa8e8" f={(k === 'delgado' ? 0.3 : 0.5) * vid[k]!} pot={2} cerca={[0.4, 1.4]} orden={6} /> : null))}
      {t > 64.5 && <><Vaso g={vasosRojos()} color="#c4242a" f={0.9 * paso(t, 64.6, 67) * pal} /><Vaso g={vasosAzules()} color="#2d4fb8" f={0.9 * paso(t, 64.6, 67) * pal} /></>}
      <Tejido k="corazon" e={px('corazon')} brillo={0.85} poro={20} />
      <Tejido k="grandes" e={px('grandes')} brillo={0.6} />
      <Tejido k="cerebro" e={px('cerebro')} brillo={0.6} poro={30} bulto={0.35} />
      <Tejido k="higado" e={px('higado')} brillo={0.8} poro={16} bulto={0.32} esc={1 + 0.004 * Math.sin(t * 1.45)} />
      <Tejido k="vesicula" e={px('vesicula')} brillo={0.9} poro={30} bulto={0.3} />
      <Tejido k="estomago" e={px('estomago')} brillo={0.8} poro={22} bulto={0.45} onda={[0.02 + 0.025 * sube(t, 147, 148, 158, 160), t * 2.2]} />
      <Tejido k="esofago" e={px('esofago')} onda={[0.008, -t * 4]} />
      <Tejido k="bazo" e={px('bazo')} brillo={0.75} poro={18} bulto={0.35} />
      <Tejido k="pancreas" e={px('pancreas')} poro={22} bulto={0.24} />
      <Tejido k="rinones" e={px('rinones')} brillo={0.8} poro={18} bulto={0.3} esc={1 + 0.012 * L} />
      <Tejido k="delgado" e={px('delgado')} brillo={0.75} onda={[0.014, t * 2.6]} />
      <Tejido k="colon" e={px('colon')} onda={[0.01, t * 1.6]} />
      <Tejido k="apendice" e={px('apendice')} brillo={0.85} poro={20} onda={[0.0012, t * 2]} />
      {sube(t, 163.6, 164.8, 191.8, 194) > 0.01 && <Puente k={sube(t, 164.2, 166.4, 191.6, 193.6)} t={t} />}
      <Extras t={t} L={L} golpe={golpe * rcp} fuegoV={fuegoV} />
      <Puntos n={260} tam={0.05} op={0.5} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 11, 8 + ((azar(i + 300) * 10 + t * 0.12) % 10), (azar(i + 700) - 0.5) * 9]} />
    </>
  );
};
import {useThree} from '@react-three/fiber';
const Camara: React.FC<{q: number[]; t: number}> = ({q, t}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, s = 0.012 * Math.min(1, V(q[0] - q[3], q[1] - q[4], q[2] - q[5]).length());
  cam.position.set(q[0] + s * Math.sin(t * 0.9), q[1] + s * Math.sin(t * 1.3 + 1), q[2]);
  cam.up.set(Math.sin(0.03 * Math.sin(t * 0.35)), 1, 0); cam.lookAt(q[3], q[4], q[5]);
  cam.fov = q[6]; cam.near = 0.02; cam.far = 90; cam.updateProjectionMatrix();
  return null;
};
const cu = (k: string, p: number[][]) => unaVez('c' + k, () => curva(p));
const tb = (k: string, p: number[][], r: number) => unaVez('t' + k, () => new THREE.TubeGeometry(curva(p), 110, r, 16));
const Vidrio: React.FC<{color?: string; op?: number}> = ({color = '#cfe8ff', op = 0.3}) => <meshPhysicalMaterial color={color} transparent opacity={op} roughness={0.08} clearcoat={1} depthWrite={false} side={THREE.DoubleSide} />;
const Extras: React.FC<{t: number; L: number; golpe: number; fuegoV: number}> = ({t, L, golpe, fuegoV}) => {
  const bilis1 = cu('b1', [[-0.75, 11.75, 0.35], [-0.45, 11.6, 0.3], [-0.25, 11.42, 0.28], [-0.33, 11.3, 0.38], [-0.4, 11.12, 0.5]]), bilis2 = cu('b2', [[-0.4, 11.1, 0.5], [-0.28, 11.38, 0.34], [-0.12, 11.2, 0.38], [-0.12, 10.95, 0.45], [0.05, 10.7, 0.6], [0.3, 10.5, 0.7]]), bilis3 = cu('b3', [[-0.6, 11.75, 0.4], [-0.3, 11.5, 0.45], [-0.12, 11.2, 0.5], [-0.05, 10.9, 0.6], [0.15, 10.6, 0.75], [0.0, 10.2, 0.85]]);
  const comida = cu('com', [[0.02, 13.6, -0.44], [0.08, 12.7, -0.35], [0.2, 12.28, -0.1], [0.32, 12.0, 0.2], [0.34, 11.7, 0.36], [0.22, 11.45, 0.42], [0.1, 11.1, 0.6], [0.3, 10.7, 0.85], [-0.2, 10.4, 0.95], [0.3, 10.0, 0.95], [-0.1, 9.6, 0.9]]);
  const jugo = cu('jug', [[0.65, 11.45, 0.1], [0.3, 11.3, 0.28], [0.0, 11.18, 0.3], [-0.2, 11.05, 0.3], [-0.15, 10.8, 0.45], [0.1, 10.6, 0.6]]);
  const via = [[2.75, 15.0, 0.9], [2.4, 14.2, 1.0], [1.8, 13.9, 0.6], [1.1, 14.25, 0.15], [0.5, 14.1, 0.1], [0.05, 13.7, 0.1], [0.0, 13.3, 0.1]];
  const bolsa = sube(t, 263.6, 265, 269.8, 271.4), dial = sube(t, 336.6, 338.2, 343.8, 345.4), pulm = sube(t, 430.6, 432, 434.6, 436), dos = sube(t, 371.4, 373.6, 380, 381.8), diez = sube(t, 482.4, 484, 489, 490.4), cuatro = sube(t, 500.6, 501.6, 504.2, 505.4), lab = sube(t, 492.4, 493.4, 495.6, 496.8), reloj = sube(t, 186.6, 187.8, 189.8, 191);
  const viaja = paso(t, 368.8, 373.2), crece = 0.42 + 0.58 * paso(t, 374.4, 378), don = sube(t, 368.4, 369, 380, 381.8);
  const sang = Math.max(sube(t, 405, 406, 410.6, 412), sube(t, 437, 438, 452, 453.4)), carot = cu('car', [[0.15, 13.4, 0.1], [0.14, 14.4, 0.06], [0.26, 14.95, -0.05], [0.28, 15.4, -0.02], [0.2, 15.95, -0.1], [0.3, 16.4, 0.1]]), carot2 = cu('car2', [[-0.1, 13.6, 0.14], [-0.2, 14.45, 0.06], [-0.27, 14.95, -0.05], [-0.28, 15.4, -0.02], [-0.2, 15.95, -0.1], [-0.3, 16.4, 0.1]]);
  const aorta = cu('aor', [[0.05, 13.55, -0.42], [0.08, 12.9, -0.55], [0.06, 12, -0.42], [0.03, 11, 0], [0.02, 9.95, 0.1], [0.3, 9.4, 0.05], [0.72, 8.7, 0.2], [0.85, 7.4, 0.2]]), brazo = cu('bra', [[0.78, 14.2, -0.05], [0.95, 14.28, -0.12], [1.5, 14.0, -0.25], [1.95, 13.1, -0.3], [2.2, 11.6, -0.2], [2.45, 10, 0]]);
  const D1 = [[2.2, 11.6, -0.2], [2.5, 11.9, -0.9], [2.6, 12.3, -1.1], [2.75, 12.6, -0.7]], D2 = [[2.75, 11.4, -0.7], [2.7, 11.0, -1.1], [2.5, 11.0, -0.9], [2.3, 11.2, -0.25]];
  const M1 = [[-0.25, 13.1, 0.3], [-0.8, 12.6, 1.0], [-1.5, 12.3, 1.2], [-1.9, 12.6, 0.9]], M2 = [[-1.9, 13.4, 0.9], [-1.4, 14.2, 1.1], [-0.6, 14.3, 0.8], [0.0, 13.9, 0.3]];
  const mic = unaVez('micE', () => { const g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const e = Math.max(0, Math.sin(v.x * 11) * Math.sin(v.y * 11 + 1) * Math.sin(v.z * 11 + 2)); v.multiplyScalar(0.8 + 0.8 * e ** 1.5); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; });
  const bolo = (k: number) => { const p = comida.getPointAt(clamp(k)); return [p.x, p.y, p.z] as [number, number, number]; };
  return <>
    <Flujo c={bilis1} t={t} n={70} vel={0.35} ancho={0.06} tam={0.07} color="#c8f04a" op={sube(t, 72.4, 73.4, 76.6, 77.6)} />
    <Flujo c={bilis2} t={t} n={150} vel={0.6} ancho={0.08} tam={0.08} color="#d8f04a" op={sube(t, 78.2, 78.9, 80.4, 81.6)} />
    <Flujo c={bilis3} t={t} n={150} vel={0.3} ancho={0.08} tam={0.07} color="#d8f04a" op={sube(t, 91.6, 92.6, 96, 97.6)} />
    {fuegoV > 0.01 && <Instancias geo={mic} n={26} f={(i) => { const d = fib(26)[i], k = mod1(azar(i) + t * 0.13), r = 2.6 - 2.1 * k; return {p: [0.5 + d.x * r, 12 + d.y * r * 0.7, -0.6 - Math.abs(d.z) * r], r: [t + i, i, t * 0.6], s: 0.06 * fuegoV * Math.min(1, k * 8, (1 - k) * 6) + 1e-5}; }}><Gel color="#8fe04a" emis={0.5} /></Instancias>}
    <Flujo c={comida} t={t} n={150} vel={0.16} ancho={0.1} tam={0.09} color="#ffc65a" op={sube(t, 157.6, 158.6, 162, 163) } a={0.55} />
    <Flujo c={comida} t={t} n={110} vel={0.17} ancho={0.09} tam={0.085} color="#ffc65a" op={sube(t, 167.6, 168.8, 173.6, 175)} />
    {/* porciones pequeñas y seguidas */}
    {sube(t, 175.6, 176.4, 182.6, 184) > 0 && Array.from({length: 7}, (_, i) => { const k = (t - 175.2 - i * 0.95) * 0.17; return k > 0 && k < 1 ? <mesh key={i} geometry={esferaR()} position={bolo(k)} scale={0.075 * Math.min(1, k * 12, (1 - k) * 8)}><Gel color="#ffb040" emis={0.7} /></mesh> : null; })}
    <Flujo c={jugo} t={t} n={150} vel={0.4} ancho={0.09} tam={0.07} color="#ffe27a" op={sube(t, 205, 206, 208.4, 210)} />
    <Flujo c={jugo} t={t} n={90} vel={0.3} ancho={0.12} tam={0.06} color="#8fe4ff" op={sube(t, 226.6, 227.6, 231, 233)} />
    {/* insulina que llega desde afuera */}
    {sube(t, 222, 223, 230.6, 232) > 0 && <Puntos n={130} tam={0.09} op={0.95 * sube(t, 222, 223, 230.6, 232)} color="#ffcf4a" encima f={(i) => { const k = mod1(azar(i) + t * 0.24), y = 10.2 + 1.7 * azar(i + 30), x = -1.5 + 1.7 * k; return [x + 0.1 * Math.sin(i + t), y + 0.7 * (1 - k) * (azar(i + 5) - 0.5), 1.3 - 1.0 * k + 0.3 * (azar(i + 60) - 0.5)]; }} brillo={(i) => Math.sin(Math.PI * mod1(azar(i) + t * 0.24))} />}
    {/* la insulina (llaves) entra desde afuera; las enzimas van en cápsulas */}
    {sube(t, 221.6, 222.6, 230.6, 232) > 0 && Array.from({length: 16}, (_, i) => { const k = mod1(azar(i) + t * 0.16), y = 10.1 + 1.9 * azar(i + 30), s = 0.24 * Math.min(1, k * 8, (1 - k) * 5) * sube(t, 221.6, 222.6, 226.4, 228); return s > 0.002 ? <mesh key={i} geometry={llave()} position={[-2.0 + 2.0 * k, y + 0.5 * (1 - k), 1.5 - 1.4 * k]} rotation={[0.3 * Math.sin(t + i), t * 0.9 + i, -0.9]} scale={s}><meshPhysicalMaterial color="#ffc53a" metalness={0.85} roughness={0.22} clearcoat={0.6} emissive="#a86400" emissiveIntensity={0.6} /></mesh> : null; })}
    {sube(t, 226.4, 227, 231.4, 232.6) > 0 && Array.from({length: 6}, (_, i) => { const k = 0.3 + 0.7 * ((t - 226.2 - i * 0.7) * 0.24); return k > 0.3 && k < 1 ? <group key={i} position={bolo(k)} rotation={[t + i, 0.4, 0.6 + t * 0.5]} scale={0.085 * Math.min(1, (k - 0.3) * 12, (1 - k) * 8)}><mesh position={[0, 0.75, 0]}><capsuleGeometry args={[0.8, 1.2, 10, 24]} /><Gel color="#ff8a1e" emis={0.5} /></mesh><mesh position={[0, -0.6, 0]}><capsuleGeometry args={[0.86, 1.1, 10, 24]} /><Gel color="#f4f8ff" emis={0.35} /></mesh></group> : null; })}
    {/* reloj */}
    {reloj > 0.01 && <group position={[1.25, 16.2, 0.2]} rotation={[0, 0.0, 0]} scale={0.62 * reloj}>
      <mesh><torusGeometry args={[1, 0.055, 18, 90]} /><Gel color="#7fd4ff" emis={0.7} /></mesh><mesh position={[0, 0, -0.03]}><circleGeometry args={[1, 64]} /><meshBasicMaterial color="#0a2c4a" transparent opacity={0.55} depthWrite={false} /></mesh>
      {Array.from({length: 12}, (_, i) => <mesh key={i} position={[0.82 * Math.sin(i * 0.5236), 0.82 * Math.cos(i * 0.5236), 0]} rotation={[0, 0, -i * 0.5236]}><boxGeometry args={[0.045, i % 3 ? 0.1 : 0.2, 0.04]} /><meshBasicMaterial color="#e6f6ff" /></mesh>)}
      <group rotation={[0, 0, -(t - 186) * 2.4]}><mesh position={[0, 0.34, 0.04]}><boxGeometry args={[0.05, 0.72, 0.03]} /><meshBasicMaterial color="#ffffff" /></mesh></group><group rotation={[0, 0, -(t - 180) * 0.2]}><mesh position={[0, 0.22, 0.06]}><boxGeometry args={[0.07, 0.48, 0.03]} /><meshBasicMaterial color="#ffd02e" /></mesh></group></group>}
    {/* alimento por la vena */}
    {bolsa > 0.01 && <group><group position={[2.75, 15.6, 0.9]} scale={bolsa}><mesh scale={[0.42, 0.62, 0.14]} geometry={esferaR()}><meshPhysicalMaterial color="#fff2cf" roughness={0.2} clearcoat={1} emissive="#8a6a2a" emissiveIntensity={0.35} /></mesh><mesh scale={[0.48, 0.7, 0.18]} geometry={esferaR()}><Vidrio /></mesh></group>
      <mesh geometry={tb('via', via, 0.045)}><Vidrio color="#fff2cf" op={0.4 * bolsa} /></mesh><Flujo c={cu('via', via)} t={t} n={130} vel={0.3} ancho={0.05} tam={0.1} color="#ffe6a0" op={bolsa} /></group>}
    {/* aire que entra y sale */}
    <Puntos n={240} tam={0.075} op={0.9 * sube(t, 280, 281.4, 286, 287.4)} color="#9fe6ff" encima f={(i) => { const s = i % 2 ? 1 : -1, k = mod1(azar(i) + t * 0.42), a = V(0, 15.6, 0.1), b = V(0, 14.1, -0.15), c = V(s * (0.4 + 0.75 * azar(i + 4)), 12.4 + 1.7 * azar(i + 6), (azar(i + 8) - 0.5) * 1.1); const p = k < 0.45 ? a.lerp(b, k / 0.45) : b.lerp(c, (k - 0.45) / 0.55); return [p.x, p.y, p.z]; }} brillo={(i) => Math.sin(Math.PI * mod1(azar(i) + t * 0.42))} />
    {/* desechos que se acumulan */}
    <Puntos n={420} tam={0.075} op={0.85 * sube(t, 334.4, 336.4, 343.8, 345.4)} color="#c8a23a" f={(i) => { const c = [aorta, brazo, carot][i % 3], p = c.getPointAt(mod1(azar(i) + t * 0.05)); return [p.x + (azar(i + 1) - 0.5) * 0.3, p.y + (azar(i + 2) - 0.5) * 0.3, p.z + (azar(i + 3) - 0.5) * 0.3]; }} brillo={(i) => (azar(i + 50) < paso(t, 334, 337.5) * (1 - 0.6 * paso(t, 339, 343)) ? 1 : 0)} />
    {/* diálisis */}
    {dial > 0.01 && <group><mesh geometry={tb('d1', D1, 0.055)}><Gel color="#a8141c" op={dial} /></mesh><mesh geometry={tb('d2', D2, 0.055)}><Gel color="#e0342c" op={dial} /></mesh>
      <group position={[2.75, 12.0, -0.7]} scale={dial}><mesh><cylinderGeometry args={[0.19, 0.19, 1.05, 40]} /><Vidrio /></mesh>{Array.from({length: 26}, (_, i) => { const a = i * 2.4, r = 0.15 * Math.sqrt(i / 26); return <mesh key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}><cylinderGeometry args={[0.013, 0.013, 0.98, 8]} /><meshBasicMaterial color={i % 2 ? '#e8453a' : '#ffb0a0'} /></mesh>; })}{[-0.55, 0.55].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.22, 0.22, 0.12, 40]} /><meshPhysicalMaterial color={y > 0 ? '#c4242a' : '#3a78e0'} roughness={0.3} clearcoat={1} /></mesh>)}</group>
      <Flujo c={cu('d1', D1)} t={t} n={50} vel={0.5} ancho={0.04} tam={0.12} color="#d8a23a" op={dial} /><Flujo c={cu('d2', D2)} t={t} n={50} vel={0.5} ancho={0.04} tam={0.12} color="#ff8a7a" op={dial} /></group>}
    {/* el pedazo donado viaja y crece en otra persona */}
    {dos > 0.01 && <group position={[4.8, 0, 0]}><Cristal g={geo('piel')} f={0.9 * dos} /><Cristal g={esqueleto()} f={0.34 * dos} color="#6fb4e8" pot={1.5} orden={5} /><Cristal g={geo('pulmones')} f={0.5 * dos} color="#ff8fa0" pot={1.7} orden={6} /><Cristal g={geo('corazon')} f={0.6 * dos} color="#ff8fa0" /><Cristal g={geo('delgado')} f={0.35 * dos} color="#4aa8e8" /></group>}
    {don > 0.01 && <group position={[4.8 * viaja + 0.35 * (1 - viaja), 1.3 * Math.sin(Math.PI * viaja), 1.0 * Math.sin(Math.PI * viaja)]}><Tejido k="higado" e={{v: 0.95, dis: don < 0.98 ? (1 - don) * 0.98 : 0, luz: 0.9, color: '#6affa8'}} brillo={0.8} poro={16} bulto={0.32} esc={crece} /></group>}
    {/* sangre que recorre el cuerpo y sube al cerebro */}
    {[aorta, brazo].map((c, i) => <Flujo key={i} c={c} t={t} n={90} vel={0.3} ancho={0.08} tam={0.11} color="#ff6a5a" op={sang * (0.5 + 0.5 * L)} />)}
    {[carot, carot2].map((c, i) => <Flujo key={i} c={c} t={t} n={80} vel={0.45} ancho={0.06} tam={0.1} color="#ff7a6a" op={Math.max(sang, golpe)} />)}
    <Puntos n={200} tam={0.07} op={0.9 * sube(t, 445.6, 446.6, 450.6, 452)} color="#8fe4ff" encima f={(i) => { const d = fib(200)[i], k = mod1(azar(i) + t * 0.4); return [d.x * (0.62 - 0.35 * k), 16.35 + d.y * (0.75 - 0.4 * k), -0.2 + d.z * (0.85 - 0.45 * k)]; }} />
    {/* compresiones en el pecho */}
    {t > 461.6 && t < 468 && [0, 1, 2].map((i) => { const k = mod1((t - 461.5) * 1.83 + i / 3); return <mesh key={i} position={[0.05, 13.25, 1.25 - 0.12 * golpe]} scale={0.25 + 0.75 * k}><torusGeometry args={[1, 0.022, 10, 80]} /><meshBasicMaterial color="#ffd27a" transparent opacity={0.85 * (1 - k) * sube(t, 461.8, 462.6, 466.8, 467.8)} depthWrite={false} /></mesh>; })}
    {/* máquina que reemplaza al corazón durante una cirugía */}
    {pulm > 0.01 && <group><mesh geometry={tb('m1', M1, 0.07)}><Gel color="#5a2a7a" op={pulm} /></mesh><mesh geometry={tb('m2', M2, 0.07)}><Gel color="#d8262a" op={pulm} /></mesh>
      <group position={[-1.95, 13.0, 0.9]} scale={pulm}><mesh><cylinderGeometry args={[0.24, 0.24, 0.8, 40]} /><Vidrio /></mesh><mesh position={[0, -0.02, 0]}><cylinderGeometry args={[0.19, 0.19, 0.66, 40]} /><Gel color="#c4202a" emis={0.45} /></mesh>{[-0.42, 0.42].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.28, 0.28, 0.1, 40]} /><meshPhysicalMaterial color="#dfeaf4" metalness={0.5} roughness={0.25} clearcoat={1} /></mesh>)}<group position={[0, 0, 0.27]} rotation={[0, 0, -t * 5]}>{[0, 1, 2].map((i) => <mesh key={i} rotation={[0, 0, i * 2.094]} position={[0.08 * Math.cos(i * 2.094), 0.08 * Math.sin(i * 2.094), 0]}><boxGeometry args={[0.15, 0.04, 0.03]} /><meshBasicMaterial color="#eaf6ff" /></mesh>)}</group></group>
      <Flujo c={cu('m1', M1)} t={t} n={60} vel={0.5} ancho={0.05} tam={0.12} color="#b08aff" op={pulm} /><Flujo c={cu('m2', M2)} t={t} n={60} vel={0.5} ancho={0.05} tam={0.12} color="#ff8a7a" op={pulm} /></group>}
    {/* 9 de cada 10 */}
    {diez > 0.01 && Array.from({length: 10}, (_, i) => { const e = clamp(diez * 2.2 - Math.abs(i - 4) * 0.2), oro = i !== 9; return <group key={i} position={[(i - 4) * 5.2 + 0, 0, 0]}>{i !== 4 && <Cristal g={geo('piel')} f={1.0 * e} color={oro ? '#3d7fd0' : '#2fe0ff'} />}<Cristal g={geo('rinones')} f={2.4 * e} color={oro ? '#ffa81e' : '#4affd0'} pot={0.8} /><Puntos n={2} tam={2.6} op={0.75 * e * (oro ? 0.75 + 0.25 * Math.sin(t * 5) : 1)} color={oro ? '#ff9a1e' : '#4affd0'} encima f={(j) => [j ? 0.6 : -0.6, 11.05, -0.4]} /></group>; })}
    {/* uno de cada 4 */}
    {cuatro > 0.01 && Array.from({length: 4}, (_, i) => <group key={i} position={[i * 5.2, 0, 0]}>{i > 0 && <Cristal g={geo('piel')} f={1.0 * cuatro} />}{i > 0 && <Cristal g={geo('higado')} f={1.3 * cuatro} color="#ff8a7a" pot={1.1} />}{i === 0 && <Puntos n={1} tam={4.5} op={0.7 * cuatro} color="#ffb01e" encima f={() => [-0.15, 11.85, 0.5]} />}</group>)}
    {/* análisis de sangre y de orina */}
    {lab > 0.01 && [0, 1].map((i) => <group key={i} position={[1.15 + 0.5 * i, 11.15 + 0.04 * Math.sin(t * 2 + i), -1.3]} rotation={[0.1, 0, 0.1 * (i ? -1 : 1)]} scale={lab}><mesh><capsuleGeometry args={[0.15, 0.9, 12, 36]} /><Vidrio op={0.32} /></mesh><mesh position={[0, -0.18, 0]}><capsuleGeometry args={[0.12, 0.5, 12, 36]} /><Gel color={i ? '#ffc928' : '#b3121c'} emis={0.4} /></mesh><mesh position={[0, 0.62, 0]}><cylinderGeometry args={[0.17, 0.17, 0.16, 36]} /><meshPhysicalMaterial color={i ? '#e8b41e' : '#c4202a'} roughness={0.35} clearcoat={1} /></mesh></group>)}
  </>;
};

