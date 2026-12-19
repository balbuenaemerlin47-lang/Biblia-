import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Assets, loadAssets} from './assets';
import {Scene} from './Scene';
import {whipBlur} from './camera';
import {CAPTION_END, CAPTIONS, clockState, COUNTERS, FPS, T_FREEZE, T_IMPACT, T_RESUME, W_EXP, worldTime} from './timeline';

const fontCss = `
@font-face{font-family:'Mont';font-weight:600;src:url(${staticFile('fonts/montserrat-latin-600-normal.woff2')}) format('woff2');}
@font-face{font-family:'Mont';font-weight:800;src:url(${staticFile('fonts/montserrat-latin-800-normal.woff2')}) format('woff2');}`;
const YEL = '#ffd23f';
// tiempo real de la primera explosión (el mundo va a velocidad 1 hasta ahí)
const T_EXP1 = W_EXP;

const Hud: React.FC<{t: number}> = ({t}) => {
  const st = clockState(t);
  const w = Math.max(0, worldTime(t));
  const icon = st === 'CORRE' ? '▶' : st === 'ATRÁS' ? '◀◀' : '❚❚';
  const pop = t >= T_FREEZE && t < T_FREEZE + 0.2 ? 1 + 0.15 * Math.sin(((t - T_FREEZE) / 0.2) * Math.PI) : 1;
  return (
    <div style={{position: 'absolute', top: 175, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{transform: `scale(${pop})`, display: 'flex', alignItems: 'center', gap: 34, padding: '18px 40px', borderRadius: 60, background: 'rgba(16,28,58,0.88)', border: `5px solid ${YEL}`, boxShadow: '0 6px 24px rgba(0,0,0,0.45)', color: '#fff', fontFamily: 'Mont', fontWeight: 800, fontSize: 44, letterSpacing: 2}}>
        <span style={{color: YEL}}>{icon}</span>
        <span style={{minWidth: 210}}>{st}</span>
        <span style={{fontFamily: 'monospace', fontWeight: 700, fontSize: 46, color: '#e8eefc'}}>{w.toFixed(2)}s</span>
      </div>
    </div>
  );
};

const Captions: React.FC<{t: number}> = ({t}) => {
  let g = -1;
  for (let i = 0; i < CAPTIONS.length; i++) if (t >= CAPTIONS[i].t) g = i;
  if (g < 0 || t > CAPTION_END) return null;
  const next = CAPTIONS[g + 1]?.t ?? CAPTION_END;
  if (t > next - 0.02) return null;
  const words = CAPTIONS[g].words.filter(([, wt]) => t >= wt);
  return (
    <div style={{position: 'absolute', top: '62%', left: 60, right: 60, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 26px'}}>
      {words.map(([w, wt], i) => {
        const key = w.startsWith('*');
        const k = Math.min(1, (t - wt) / 0.12);
        const s = 0.6 + 0.4 * k + 0.12 * Math.sin(k * Math.PI);
        return (
          <span key={i} style={{display: 'inline-block', transform: `scale(${s})`, fontFamily: 'Mont', fontWeight: 800, fontSize: 104, lineHeight: 1.15, color: key ? YEL : '#fff', WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', textShadow: '0 8px 18px rgba(0,0,0,0.55)'}}>
            {w.replace(/\*/g, '')}
          </span>
        );
      })}
    </div>
  );
};

// burbuja de cristal que marca la parada del tiempo
const Bubble: React.FC<{t: number}> = ({t}) => {
  const u = (t - T_FREEZE) / 0.32;
  if (u < 0 || u > 1) return null;
  const size = 200 + u * 2600;
  return (
    <div style={{position: 'absolute', left: '50%', top: '37%', width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: '50%', opacity: 1 - u * u,
      border: `${10 + 20 * (1 - u)}px solid rgba(220,240,255,0.85)`, boxShadow: '0 0 60px 20px rgba(160,210,255,0.6), inset 0 0 120px 40px rgba(200,230,255,0.45)', background: 'radial-gradient(circle, rgba(255,255,255,0) 55%, rgba(190,225,255,0.25) 80%, rgba(255,255,255,0.5) 100%)'}} />
  );
};

// contador grande: sube rápido y frena al llegar (como "200+ PEDIDOS" del original)
const Counter: React.FC<{t: number}> = ({t}) => {
  const c = COUNTERS.find(([a, b]) => t >= a && t < b + 1.2);
  if (!c) return null;
  const [a, b, from, to, label] = c;
  const u = Math.min(1, (t - a) / (b - a));
  const v = Math.round(from + (to - from) * (1 - (1 - u) ** 3));
  const pop = 1 + 0.08 * Math.sin(Math.min(1, (t - a) / 0.25) * Math.PI);
  return (
    <div style={{position: 'absolute', top: '30%', left: 0, right: 0, textAlign: 'center', transform: `scale(${pop})`, fontFamily: 'Mont', fontWeight: 800, color: YEL, WebkitTextStroke: '12px #111', paintOrder: 'stroke fill', textShadow: '0 10px 24px rgba(0,0,0,0.5)'}}>
      <div style={{fontSize: 260, lineHeight: 1}}>{v}{u >= 1 ? '+' : ''}</div>
      <div style={{fontSize: 70, color: '#fff'}}>{label}</div>
    </div>
  );
};

const Flash: React.FC<{t: number}> = ({t}) => {
  const f = (c: number, d: number, a: number) => (t >= c && t < c + d ? a * (1 - (t - c) / d) : 0);
  const o = Math.max(f(T_RESUME, 0.15, 0.5), f(T_IMPACT, 0.15, 0.45), f(T_FREEZE, 0.08, 0.5), f(T_EXP1, 0.15, 0.45));
  return o > 0 ? <AbsoluteFill style={{background: '#fffbe8', opacity: o}} /> : null;
};

export const Prueba: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const {width, height} = useVideoConfig();
  const [a, setA] = useState<Assets | null>(null);
  const [h] = useState(() => delayRender('modelos', {timeoutInMilliseconds: 120000}));
  useEffect(() => { loadAssets().then((x) => { setA(x); continueRender(h); }); }, [h]);
  const blur = whipBlur(t);
  return (
    <AbsoluteFill style={{backgroundColor: '#9cc3ef'}}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{filter: blur > 0 ? `blur(${blur * 14}px)` : undefined, transform: blur > 0 ? `scaleX(${1 + blur * 0.04})` : undefined}}>
        {a && (
          <ThreeCanvas width={width} height={height} gl={{antialias: true, powerPreference: 'high-performance'}} camera={{fov: 50, near: 0.05, far: 200, position: [0, 2, 5]}}>
            <Scene frame={frame} assets={a} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <Bubble t={t} />
      <Flash t={t} />
      <Hud t={t} />
      <Counter t={t} />
      <Captions t={t} />
    </AbsoluteFill>
  );
};
