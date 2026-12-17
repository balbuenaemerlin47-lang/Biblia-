// Estilo "2D anatómico": dibujo médico con degradados, brillo dorado en la parte de la que se habla,
// partículas que se mueven, zoom borroso entre tomas y texto tipo teclado abajo. Sin íconos ni muñequitos.
// Demo de 3 tomas sobre el riñón (sin voz).
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from './Reel';
import {clamp, ease, azar} from './Plano';

const W = 1080;
const H = 1920;
const FONDO = 'radial-gradient(circle at 50% 45%, #1d4a55 0%, #0d2a33 55%, #05141a 100%)';
const ORO = '#ffcf5a';

// ---------- texto tipo teclado (abajo, centro) ----------
export const Teclado: React.FC<{texto: string; lt: number; dur?: number}> = ({texto, lt, dur = 3}) => {
  if (lt > dur) return null;
  const escribir = Math.min(1.0, texto.length * 0.045);
  const n = Math.ceil(texto.length * clamp(lt / escribir));
  const cursor = lt < escribir + 0.5 && Math.floor(lt * 6) % 2 === 0;
  return (
    <div style={{position: 'absolute', left: 90, right: 90, top: 1420, textAlign: 'center', transform: 'translateY(-50%)'}}>
      <span style={{fontFamily: "'Mont', sans-serif", fontWeight: 900, fontSize: 42, letterSpacing: '0.07em', color: 'white', opacity: clamp((dur - lt) / 0.25), textShadow: '0 0 6px rgba(0,0,0,0.95), 0 2px 12px rgba(0,0,0,0.85)'}}>
        {texto.slice(0, n)}
        <span style={{opacity: cursor && n < texto.length ? 1 : 0}}>|</span>
        <span style={{opacity: 0}}>{texto.slice(n)}</span>
      </span>
    </div>
  );
};

// ---------- toma: empujón de cámara + entrada/salida con zoom borroso ----------
export const Toma: React.FC<{lt: number; dur: number; cx?: number; cy?: number; z0?: number; z1?: number; children: React.ReactNode}> = ({lt, dur, cx = 540, cy = 960, z0 = 1, z1 = 1.15, children}) => {
  const entra = 1 - ease(lt / 0.35); // 1 -> 0 al empezar
  const sale = ease((lt - (dur - 0.3)) / 0.3); // 0 -> 1 al terminar
  const z = (z0 + (z1 - z0) * ease(lt / dur)) * (1 - 0.25 * entra) * (1 + 1.2 * sale);
  const blur = 14 * entra + 22 * sale;
  return (
    <AbsoluteFill style={{background: FONDO, overflow: 'hidden'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
        <defs>
          <filter id="brillo" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <filter id="suave" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
          <radialGradient id="cortex" cx="40%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#e86a62" />
            <stop offset="60%" stopColor="#b8333c" />
            <stop offset="100%" stopColor="#6e1520" />
          </radialGradient>
          <radialGradient id="medula" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#9c2a35" />
            <stop offset="100%" stopColor="#5a1018" />
          </radialGradient>
          <linearGradient id="arteria" x1="0" x2="1">
            <stop offset="0%" stopColor="#ff4a5a" />
            <stop offset="100%" stopColor="#a8142a" />
          </linearGradient>
          <radialGradient id="piel" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="rgba(120,200,220,0.28)" />
            <stop offset="100%" stopColor="rgba(60,140,170,0.08)" />
          </radialGradient>
        </defs>
        <g transform={`translate(540 960) scale(${z}) translate(${-cx} ${-cy})`}>{children}</g>
      </svg>
      {/* viñeta y luz */}
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

// riñón anatómico (corte): corteza, pirámides de la médula, pelvis y uréter
const SILUETA = 'M0 -230 C160 -248 222 -90 208 30 C194 176 106 248 0 234 C-78 222 -66 136 -26 92 C10 50 12 -30 -30 -76 C-76 -124 -104 -220 0 -230 Z';
export const RinonCorte: React.FC<{x: number; y: number; s: number; flip?: boolean; oro?: number; t: number; abierto?: boolean}> = ({x, y, s, flip, oro = 0, t, abierto}) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    {oro > 0 && <path d={SILUETA} fill={ORO} opacity={0.55 * oro} filter="url(#brillo)" transform="scale(1.08)" />}
    <path d={SILUETA} fill="rgba(0,0,0,0.35)" transform="translate(8 16)" filter="url(#suave)" />
    <path d={SILUETA} fill="url(#cortex)" />
    {abierto && (
      <g>
        {[-150, -80, -5, 70, 140].map((yy, k) => (
          <path key={k} d={`M${150 - Math.abs(yy) * 0.25} ${yy - 45} Q${60} ${yy} ${30} ${yy * 0.6} Q${60} ${yy} ${150 - Math.abs(yy) * 0.25} ${yy + 45} Z`} fill="url(#medula)" stroke="#d65a5a" strokeWidth={3} />
        ))}
        <path d="M-10 -120 C40 -90 50 -20 40 30 C30 90 10 120 -20 140 C-50 90 -40 -60 -10 -120 Z" fill="#e8c46a" opacity={0.85} />
        {/* vasos que se ramifican */}
        {[-150, -80, -5, 70, 140].map((yy, k) => (
          <path key={'v' + k} d={`M-40 ${-10} Q60 ${yy * 0.5} 170 ${yy}`} stroke="#ff4a5a" strokeWidth={5} fill="none" opacity={0.8} />
        ))}
      </g>
    )}
    <path d="M60 -170 C140 -150 178 -60 170 20" stroke="rgba(255,220,210,0.35)" strokeWidth={14} fill="none" strokeLinecap="round" />
    {/* arteria, vena y uréter */}
    <path d="M-28 -30 C-90 -40 -150 -36 -230 -50" stroke="url(#arteria)" strokeWidth={30} fill="none" strokeLinecap="round" />
    <path d="M-28 10 C-90 12 -150 16 -230 22" stroke="#3d5fc1" strokeWidth={30} fill="none" strokeLinecap="round" />
    <path d="M-26 70 C-80 120 -90 220 -80 360" stroke="#e8c46a" strokeWidth={22} fill="none" strokeLinecap="round" />
    {/* sangre entrando por la arteria */}
    {Array.from({length: 7}).map((_, k) => {
      const u = (k / 7 + t * 0.6) % 1;
      return <circle key={k} cx={-230 + u * 200} cy={-50 + u * 20} r={7} fill="#ffd0d4" opacity={0.9} filter="url(#suave)" />;
    })}
  </g>
);

// partículas brillantes
const Chispas: React.FC<{t: number; n?: number; color?: string; area?: [number, number, number, number]}> = ({t, n = 30, color = '#9fe8ff', area = [0, 0, W, H]}) => (
  <g style={{mixBlendMode: 'screen'}}>
    {Array.from({length: n}).map((_, i) => {
      const x = area[0] + azar(i) * area[2];
      const y = area[1] + ((azar(i + 30) * area[3] - t * 30 * (0.4 + azar(i + 7))) % area[3] + area[3]) % area[3];
      const r = 2 + azar(i + 3) * 5;
      return <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={0.25 + 0.5 * Math.abs(Math.sin(t * 2 + i))} />;
    })}
  </g>
);

// toma 1: torso translúcido, los riñones encendidos en dorado
const T1: React.FC<{lt: number; dur: number}> = ({lt, dur}) => (
  <Toma lt={lt} dur={dur} cy={1000} z0={0.95} z1={1.25}>
    {/* torso translúcido de espaldas con columna y costillas */}
    <path d="M300 420 Q540 360 780 420 Q840 900 790 1500 Q540 1560 290 1500 Q240 900 300 420 Z" fill="url(#piel)" stroke="rgba(160,230,245,0.5)" strokeWidth={4} />
    {Array.from({length: 16}).map((_, k) => (
      <rect key={k} x={520} y={440 + k * 64} width={40} height={50} rx={10} fill="rgba(230,240,235,0.55)" />
    ))}
    {Array.from({length: 7}).map((_, k) => (
      <g key={'c' + k} stroke="rgba(230,240,235,0.35)" strokeWidth={14} fill="none" strokeLinecap="round">
        <path d={`M520 ${480 + k * 64} Q400 ${470 + k * 64} ${330 + k * 4} ${560 + k * 70}`} />
        <path d={`M560 ${480 + k * 64} Q680 ${470 + k * 64} ${750 - k * 4} ${560 + k * 70}`} />
      </g>
    ))}
    <RinonCorte x={430} y={1010} s={0.42} flip oro={0.6 + 0.4 * Math.sin(lt * 5)} t={lt} />
    <RinonCorte x={650} y={1000} s={0.42} oro={0.6 + 0.4 * Math.sin(lt * 5)} t={lt} />
    <Chispas t={lt} n={24} />
  </Toma>
);

// toma 2: corte del riñón, sangre entrando, médula y pelvis
const T2: React.FC<{lt: number; dur: number}> = ({lt, dur}) => (
  <Toma lt={lt} dur={dur} cx={560} cy={960} z0={1.05} z1={1.3}>
    <RinonCorte x={600} y={960} s={1.9} t={lt} abierto oro={0.3} />
    {/* pulsos dorados que recorren los vasos */}
    {[-150, -80, -5, 70, 140].map((yy, k) => {
      const u = (lt * 0.9 + k * 0.2) % 1;
      const px = 600 + 1.9 * (-40 + u * 210);
      const py = 960 + 1.9 * (-10 + (yy + 10) * u);
      return <circle key={k} cx={px} cy={py} r={16} fill={ORO} filter="url(#suave)" opacity={0.9} />;
    })}
    <Chispas t={lt} n={20} color="#ffd9a0" />
  </Toma>
);

// toma 3: un filtro (glomérulo) de cerca: el agua pasa, la sangre se queda
const T3: React.FC<{lt: number; dur: number}> = ({lt, dur}) => (
  <Toma lt={lt} dur={dur} cx={540} cy={960} z0={1.0} z1={1.2}>
    {/* cápsula */}
    <path d="M300 820 A260 260 0 1 0 780 820" stroke="#e8c46a" strokeWidth={34} fill="rgba(232,196,106,0.12)" strokeLinecap="round" />
    <path d="M780 820 C840 780 900 760 1000 760" stroke="#e8c46a" strokeWidth={60} fill="none" strokeLinecap="round" />
    {/* ovillo de capilares con brillo dorado */}
    <g filter="url(#brillo)" opacity={0.5 + 0.3 * Math.sin(lt * 4)}>
      <circle cx={540} cy={960} r={170} fill={ORO} />
    </g>
    {Array.from({length: 9}).map((_, k) => {
      const a = (k / 9) * Math.PI * 2 + lt * 0.3;
      return <ellipse key={k} cx={540 + Math.cos(a) * 70} cy={970 + Math.sin(a) * 60} rx={70} ry={55} fill="none" stroke="url(#arteria)" strokeWidth={22} />;
    })}
    <path d="M500 800 L440 500" stroke="url(#arteria)" strokeWidth={36} strokeLinecap="round" />
    <path d="M580 800 L640 500" stroke="#8e1f2a" strokeWidth={28} strokeLinecap="round" />
    {/* glóbulos rojos que bajan y se quedan dentro */}
    {Array.from({length: 6}).map((_, k) => {
      const u = (lt * 0.5 + k / 6) % 1;
      return <ellipse key={'g' + k} cx={440 + 60 * u} cy={500 + 300 * u} rx={18} ry={11} fill="#e5323f" />;
    })}
    {/* agua (azul brillante) que atraviesa y se va por el túbulo */}
    <g style={{mixBlendMode: 'screen'}}>
      {Array.from({length: 22}).map((_, k) => {
        const u = (lt * 0.55 + azar(k)) % 1;
        const a = azar(k + 5) * Math.PI * 2;
        const r0 = 90;
        const x = u < 0.5 ? 540 + Math.cos(a) * (r0 + u * 260) : 780 + (u - 0.5) * 2 * 260;
        const y = u < 0.5 ? 960 + Math.sin(a) * (r0 + u * 260) * 0.7 : 820 - (u - 0.5) * 2 * 60;
        return <circle key={'w' + k} cx={x} cy={y} r={9} fill="#7fe3ff" filter="url(#suave)" />;
      })}
    </g>
  </Toma>
);

const TOMAS: Array<[number, React.FC<{lt: number; dur: number}>, string]> = [
  [0, T1, 'FILTRAN 180 LITROS'],
  [3.5, T2, 'UN MILLÓN DE FILTROS'],
  [7.0, T3, 'EL AGUA PASA'],
];

export const Anatomico: React.FC<{duracion: number}> = ({duracion}) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  while (i + 1 < TOMAS.length && TOMAS[i + 1][0] <= t) i++;
  const [t0, Comp, texto] = TOMAS[i];
  const dur = (TOMAS[i + 1]?.[0] ?? duracion) - t0;
  const lt = t - t0;
  return (
    <AbsoluteFill style={{background: '#05141a'}}>
      <Comp lt={lt} dur={dur} />
      <Teclado texto={texto} lt={lt - 0.15} />
    </AbsoluteFill>
  );
};
