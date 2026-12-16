// Estilo "plano": animación 2D tipo caricatura médica, 100% hecha con código (SVG).
// Demo: viaje dentro de una vena -> la sangre se frena -> plaquetas -> coágulo.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from './Reel';

const W = 1080;
const H = 1920;
const CX = W / 2;
const CY = 960;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (u: number) => {
  const x = clamp(u);
  return x * x * (3 - 2 * x);
};
export const azar = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export type PalabraP = {t0: number; t1: number; texto: string};
export type PlanoProps = {duracion: number; fps?: number; palabras: PalabraP[]};

// velocidad de la sangre en el tiempo (1 = normal)
const velocidad = (t: number) => {
  if (t < 4) return 1;
  if (t < 6.5) return 1 - 0.8 * ease((t - 4) / 2.5);
  return 0.2 - 0.12 * ease((t - 8) / 2);
};

// ---------- Glóbulo rojo plano ----------
export const Globulo: React.FC<{x: number; y: number; r: number; rot: number; op?: number; tono?: number}> = ({x, y, r, rot, op = 1, tono = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(1 ${0.62 + 0.38 * Math.abs(Math.cos(rot / 40))})`} opacity={op}>
    <ellipse cx={0} cy={r * 0.12} rx={r} ry={r} fill="rgba(70,0,10,0.35)" />
    <circle r={r} fill={tono ? '#c8202f' : '#e5323f'} />
    <circle r={r * 0.62} fill={tono ? '#a91524' : '#c41d2c'} />
    <ellipse cx={-r * 0.35} cy={-r * 0.45} rx={r * 0.32} ry={r * 0.14} fill="rgba(255,190,190,0.55)" transform={`rotate(-25 ${-r * 0.35} ${-r * 0.45})`} />
  </g>
);

// ---------- Plaqueta (amarilla con espinas cuando se activa) ----------
export const Plaqueta: React.FC<{x: number; y: number; r: number; act: number; rot: number}> = ({x, y, r, act, rot}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {Array.from({length: 8}).map((_, k) => {
      const a = (k / 8) * Math.PI * 2;
      const l = r * (1 + 0.9 * act);
      return (
        <g key={k}>
          <line x1={0} y1={0} x2={Math.cos(a) * l} y2={Math.sin(a) * l} stroke="#ffd23f" strokeWidth={r * 0.22} strokeLinecap="round" opacity={act} />
          <circle cx={Math.cos(a) * l} cy={Math.sin(a) * l} r={r * 0.22} fill="#7fe3ff" opacity={act} />
        </g>
      );
    })}
    <circle r={r} fill="#ffcf33" />
    <circle r={r * 0.55} fill="#ffe27a" />
  </g>
);

// ---------- Túnel de la vena ----------
const Tunel: React.FC<{s: number}> = ({s}) => {
  const anillos = 9;
  return (
    <>
      <defs>
        <radialGradient id="fondoVena" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#3a0008" />
          <stop offset="35%" stopColor="#8e0f1c" />
          <stop offset="75%" stopColor="#c9303b" />
          <stop offset="100%" stopColor="#e2545a" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#fondoVena)" />
      {Array.from({length: anillos}).map((_, i) => {
        const fase = (i + s * 1.2) % anillos; // avanza hacia la cámara
        const r = 40 * Math.pow(1.55, fase);
        const op = clamp(fase / 2) * clamp((anillos - fase) / 2);
        return <circle key={i} cx={CX} cy={CY} r={r} fill="none" stroke="#5e0712" strokeOpacity={0.35 * op} strokeWidth={6 + r * 0.035} />;
      })}
    </>
  );
};

// ---------- Subtítulo karaoke (arriba, 3 palabras a la vez) ----------
export const Karaoke: React.FC<{palabras: PalabraP[]; t: number}> = ({palabras, t}) => {
  let idx = palabras.findIndex((p) => t >= p.t0 && t < p.t1);
  if (idx < 0) {
    // entre palabras: mantener la última dicha
    for (let i = palabras.length - 1; i >= 0; i--) if (palabras[i].t1 <= t && t - palabras[i].t1 < 0.6) { idx = i; break; }
  }
  if (idx < 0) return null;
  // grupos de hasta 3 palabras que no cruzan el final de una frase
  const inicio: number[] = [];
  let n = 0;
  palabras.forEach((p, i) => {
    if (i === 0 || n === 3 || /[.?!…]$/.test(palabras[i - 1].texto)) n = 0;
    if (n === 0) inicio.push(i);
    n++;
  });
  const g0 = [...inicio].reverse().find((i) => i <= idx) ?? 0;
  const sig = inicio.find((i) => i > g0) ?? palabras.length;
  const grupo = palabras.slice(g0, sig);
  return (
    <div style={{position: 'absolute', top: 300, left: 60, right: 60, display: 'flex', justifyContent: 'center', gap: 18, flexWrap: 'wrap'}}>
      {grupo.map((p, k) => {
        const activa = g0 + k === idx;
        const dicha = g0 + k <= idx;
        const pop = activa ? 1 + 0.12 * Math.exp(-14 * (t - p.t0)) : 1;
        return (
          <span
            key={k}
            style={{
              fontFamily: "'Mont', 'Montserrat', sans-serif",
              fontWeight: 900,
              fontSize: 58,
              color: 'white',
              opacity: dicha ? 1 : 0.7,
              padding: '4px 14px',
              borderRadius: 12,
              background: activa ? 'rgba(40,90,200,0.55)' : 'transparent',
              border: activa ? '3px solid #9cc4ff' : '3px solid transparent',
              transform: `scale(${pop})`,
              textShadow: '0 0 4px rgba(0,0,0,0.9), 0 3px 12px rgba(0,0,0,0.7)',
            }}
          >
            {p.texto}
          </span>
        );
      })}
    </div>
  );
};

export const Plano: React.FC<PlanoProps> = ({palabras}) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  // distancia recorrida = integral de la velocidad
  const recorrido = useMemo(() => {
    const arr: number[] = [0];
    for (let f = 1; f <= 60 * 30; f++) arr.push(arr[f - 1] + velocidad(f / 30) / 30);
    return arr;
  }, []);
  const s = recorrido[Math.min(frame, recorrido.length - 1)];

  // glóbulos que vienen hacia la cámara
  const N = 46;
  const flujo = Array.from({length: N}).map((_, i) => {
    const ang = azar(i) * Math.PI * 2;
    const lado = 0.25 + azar(i + 50) * 0.75;
    const fase = (azar(i + 99) + s * 0.55) % 1; // 0 lejos, 1 encima
    const z = Math.pow(fase, 2.2);
    const dist = 30 + z * 900 * lado;
    return {
      i,
      x: CX + Math.cos(ang) * dist,
      y: CY + Math.sin(ang) * dist * 1.1,
      r: 10 + z * 120,
      rot: azar(i + 7) * 360 + t * (40 + azar(i) * 60) * velocidad(t),
      op: clamp(fase * 6) * clamp((1 - fase) * 8),
      z,
    };
  }).sort((a, b) => a.z - b.z);

  // coágulo: a partir de 7.8 s los glóbulos se juntan en el centro
  const tc = t - 7.8;
  const coagulo = Array.from({length: 30}).map((_, i) => {
    const a = i * 2.399; // ángulo dorado
    const rr = 26 * Math.sqrt(i + 1);
    const tx = CX + Math.cos(a) * rr * 1.15;
    const ty = CY + Math.sin(a) * rr;
    const llega = ease((tc - i * 0.06) / 0.7);
    const ox = CX + Math.cos(a) * 900;
    const oy = CY + Math.sin(a) * 1100;
    return {x: ox + (tx - ox) * llega, y: oy + (ty - oy) * llega, op: llega > 0 ? 1 : 0, rot: a * 57 + i * 13};
  });
  const plaquetas = Array.from({length: 12}).map((_, i) => {
    const a = i * 0.523 + 0.3;
    const rr = 120 + azar(i + 3) * 60;
    const llega = ease((t - 6.2 - i * 0.08) / 0.9);
    const ox = CX + Math.cos(a) * 1000;
    const oy = CY + Math.sin(a) * 1000;
    const tx = CX + Math.cos(a) * rr;
    const ty = CY + Math.sin(a) * rr * 0.9;
    return {x: ox + (tx - ox) * llega, y: oy + (ty - oy) * llega, act: ease((t - 7.2 - i * 0.05) / 0.5), rot: t * 30 + i * 40, vis: llega > 0};
  });
  const fibrina = ease((t - 9.6) / 1.2);

  // cámara: pequeño empujón y deriva
  const zoom = 1.06 + 0.04 * Math.sin(t * 0.8) + 0.25 * ease((t - 10.2) / 1.5);
  const temblor = t > 7.2 && t < 7.6 ? Math.sin(t * 90) * 6 : 0;

  return (
    <AbsoluteFill style={{background: '#3a0008', overflow: 'hidden'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{transform: `translate(${temblor}px,0) scale(${zoom})`, transformOrigin: `${CX}px ${CY}px`}}>
        <Tunel s={s} />
        {flujo.map((g) => (
          <Globulo key={g.i} x={g.x} y={g.y} r={g.r} rot={g.rot} op={g.op * (1 - 0.6 * ease((t - 8.5) / 1.5))} tono={g.i % 3 === 0 ? 1 : 0} />
        ))}
        {plaquetas.map((p, i) => p.vis && <Plaqueta key={'p' + i} x={p.x} y={p.y} r={22} act={p.act} rot={p.rot} />)}
        {coagulo.map((c, i) => c.op > 0 && <Globulo key={'c' + i} x={c.x} y={c.y} r={44} rot={c.rot} tono={1} />)}
        {fibrina > 0 &&
          Array.from({length: 7}).map((_, k) => {
            const a = k * 0.9;
            const x1 = CX + Math.cos(a) * 230;
            const y1 = CY + Math.sin(a) * 210;
            const x2 = CX - Math.cos(a + 0.4) * 230;
            const y2 = CY - Math.sin(a + 0.4) * 210;
            return (
              <path
                key={'f' + k}
                d={`M${x1} ${y1} Q${CX + Math.sin(k) * 90} ${CY + Math.cos(k) * 90} ${x2} ${y2}`}
                stroke="#fff4d6"
                strokeWidth={7}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={700}
                strokeDashoffset={700 * (1 - fibrina)}
                opacity={0.85}
              />
            );
          })}
      </svg>
      {/* etiqueta del coágulo */}
      {t > 10.6 && (
        <div style={{position: 'absolute', top: 1330, width: '100%', textAlign: 'center', opacity: ease((t - 10.6) / 0.3), transform: `scale(${0.7 + 0.3 * ease((t - 10.6) / 0.3)})`}}>
          <span style={{fontFamily: "'Mont', sans-serif", fontWeight: 900, fontSize: 44, color: 'white', background: '#1d2f6b', border: '3px solid #9cc4ff', borderRadius: 40, padding: '10px 30px'}}>Coágulo</span>
        </div>
      )}
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)'}} />
      <Karaoke palabras={palabras} t={t} />
    </AbsoluteFill>
  );
};
