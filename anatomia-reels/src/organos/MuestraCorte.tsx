// Muestra del estilo "corte plano" para el reel de la grasa sin vesícula.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from '../Reel';
import {camaraEn, K} from './Base2';
import {azar, Bilis, Bola, clamp, Escena, Gotas, Grasa, Liquido, paso, Placa3D, useLamina} from './Lamina';
import {Texto} from './ReelIntestino';
const CAM: K[] = [
  [0, [0.05, 11.15, 8.2], [0.0, 11.15, 0], 34], [1.2, [0.1, 11.4, 6.6], [0.05, 11.4, 0], 34], [3.6, [0.3, 11.55, 3.6], [0.25, 11.55, 0], 34], [4.6, [0.0, 11.5, 3.0], [-0.05, 11.45, 0], 34],
  [6.2, [-0.33, 11.2, 2.35], [-0.33, 11.18, 0], 34], [8, [-0.42, 11.15, 1.75], [-0.42, 11.13, 0], 34], [9.4, [-0.55, 11.12, 1.32], [-0.55, 11.1, 0], 34], [13, [-0.58, 11.08, 1.05], [-0.58, 11.07, 0], 34],
];
const FIN = 0.985;
const TXT: [string, number, number][] = [['SIN *VESÍCULA*', 0.2, 3.0], ['LA BILIS BAJA *DIRECTO*', 4.6, 7.4], ['DIVIDE LA *GRASA*', 9.6, 12.6]];
const ona = (x: number, y: number, t: number) => 0.5 + 0.25 * Math.sin(x * 31 + t * 1.3) * Math.sin(y * 27 - t) + 0.25 * Math.sin(x * 57 - y * 43 + t * 0.7);
export const MuestraCorte: React.FC = () => {
  useFuente();
  const ok = useLamina(), f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps, q = camaraEn(CAM, t), k = t < 6.3 ? 'a' : 'b';
  // grasa: charco en el estómago que el músculo empuja hacia el intestino
  const aprieta = 0.5 + 0.5 * Math.sin(t * 1.9), nivel = 11.78 - 0.1 * paso(t, 2, 8), frente = 0.98 + 0.98 * paso(t, 1.2, 9.4) + 0.025 * Math.sin(t * 1.9), rompe = paso(t, 9.6, 12.4);
  const bolas = [0, 1, 2, 3].map((j) => frente - 0.13 - j * 0.255);
  const grasa = (s: number, d: number, x: number, y: number) => {
    let g = 0;
    if (s < 1.16) { const e = Math.min(d, (1.14 - s) * 0.7, (nivel + 0.01 * Math.sin(x * 9 + t * 2) - y) * 1.1 + 9 * paso(s, 0.98, 1.06), (frente - s) * 0.7); if (e > 0) g = 0.15 * Math.sqrt(1 - (1 - clamp(e / 0.12)) ** 2) * (1 - 0.1 * aprieta * Math.sin(s * 5)); }
    return g;
  };
  const bil = 0.86 * paso(t, 4.4, 8.6) * 1.35, moja = paso(t, 8.4, 11);
  const ducto = (s: number, d: number) => { const e = Math.min(d * 1.2, (bil - s) * 0.7, (FIN - s) * 0.9); return e <= 0 ? 0 : 0.034 * Math.sqrt(clamp(e / 0.02)) * (1 + 0.12 * Math.sin(s * 34 - t * 9)); };
  const SP = 1.78, mezcla = (s: number, d: number, x: number, y: number) => { const e = Math.min(d, 0.42 * moja - Math.abs(s - SP) * 0.8 - 0.05 * ona(x, y, t)); return e <= 0 ? 0 : 0.09 * Math.sqrt(clamp(e / 0.09)) * (0.8 + 0.35 * ona(x * 0.6, y * 0.6, t)); };
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #1d4a50 0%, #0d2b31 48%, #04121a 100%)'}}>
    {ok && <Escena q={q}>
      <Placa3D k={k} poro={k === 'a' ? 45 : 80} />
      <Liquido k={k} f={grasa}><Grasa /></Liquido>
      {bolas.map((c, j) => (c > 0.97 ? <Bola key={j} i={j} s={c} t={t} r={0.119 * paso(c, 0.9, 1.1) * (1 - 0.93 * clamp(rompe * 1.5 - [0.12, 0, 0.3, 0.45][j]))} /> : null))}
      {t > 4.3 && <Liquido k={k} de="ducto" f={ducto}><Bilis op={0.95} /></Liquido>}
      {moja > 0.01 && <Liquido k={k} f={mezcla} suave={0.09}><Bilis op={0.62} suave /></Liquido>}
      {rompe > 0 && <Gotas n={420} f={(i) => { const n = clamp((rompe * 1.3 - [0.12, 0, 0.26, 0.36][i % 4] - 0.6 * azar(i + 5)) / 0.3); return {s: bolas[i % 4] + (azar(i) - 0.5) * (0.2 + 0.24 * n) + 0.012 * (t - 9.6) + 0.006 * Math.sin(t * 2 + i), lado: (azar(i + 30) - 0.5) * 1.9, r: (0.0055 + 0.0095 * azar(i + 90) ** 2) * paso(n, 0, 1), alto: 0.02 + 0.09 * azar(i + 120)}; }} />}
    </Escena>}
    <AbsoluteFill style={{background: 'linear-gradient(rgba(4,18,26,.9) 0%, transparent 14%, transparent 64%, rgba(4,18,26,.55) 78%, rgba(4,18,26,.95) 100%)', opacity: 1 - 0.55 * paso(t, 2, 5)}} />
    {TXT.map(([s, a, b]) => (t >= a && t < b ? <Texto key={s} s={s} t={t - a} dur={b - a} px={54} /> : null))}
  </AbsoluteFill>;
};
