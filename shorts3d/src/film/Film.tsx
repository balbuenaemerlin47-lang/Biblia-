import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Assets, loadAssets} from '../assets';
import {FilmScene} from './FilmScene';
import type {Big, Story} from './engine';

const fontCss = `
@font-face{font-family:'Mont';font-weight:600;src:url(${staticFile('fonts/montserrat-latin-600-normal.woff2')}) format('woff2');}
@font-face{font-family:'Mont';font-weight:800;src:url(${staticFile('fonts/montserrat-latin-800-normal.woff2')}) format('woff2');}`;
const YEL = '#ffd23f';
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// subtítulos palabra por palabra en grupos cortos (se corta en pausas y en signos)
const clean = (w: string) => w.replace(/["“”]/g, '');
type Group = {t0: number; t1: number; words: [string, number, boolean][]};
const groupsOf = (S: Story): Group[] => {
  const out: Group[] = [];
  let cur: [string, number, boolean][] = [];
  S.WORDS.forEach(([w, a, b], i) => {
    const bare = clean(w).replace(/[¡!¿?.,:…]/g, '');
    const key = S.KEYWORDS.some((k) => k.toLowerCase() === bare.toLowerCase());
    cur.push([clean(w), a + S.VOICE_AT, key]);
    const next = S.WORDS[i + 1];
    const brk = !next || /[.,!?:…]$/.test(clean(w)) || cur.length >= 3 || next[1] - b > 0.25;
    if (brk) { out.push({t0: cur[0][1], t1: (next ? Math.min(next[1], b + 0.6) : b + 0.8) + S.VOICE_AT, words: cur}); cur = []; }
  });
  return out;
};
const gcache = new Map<Story, Group[]>();
const Captions: React.FC<{t: number; S: Story}> = ({t, S}) => {
  if (!gcache.has(S)) gcache.set(S, groupsOf(S));
  const g = gcache.get(S)!.find((x) => t >= x.t0 - 0.02 && t < x.t1);
  if (!g) return null;
  if (S.BIGS.some((b) => b.kind !== 'card' && t >= b.t0 && t < b.t1)) return null;
  return (
    <div style={{position: 'absolute', top: '64%', left: 50, right: 50, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 24px'}}>
      {g.words.filter(([, wt]) => t >= wt - 0.02).map(([w, wt, key], i) => {
        const k = clamp((t - wt) / 0.12);
        const s = 0.6 + 0.4 * k + 0.12 * Math.sin(k * Math.PI);
        return <span key={i} style={{display: 'inline-block', transform: `scale(${s})`, fontFamily: 'Mont', fontWeight: 800, fontSize: 96, lineHeight: 1.15, color: key ? YEL : '#fff', WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', textShadow: '0 8px 18px rgba(0,0,0,0.6)', textTransform: 'uppercase'}}>{w}</span>;
      })}
    </div>
  );
};

// textos grandes: año, contador, gritos y cartel de tiempo
const Bigs: React.FC<{t: number; bigs: Big[]}> = ({t, bigs}) => (
  <>
    {bigs.filter((b) => t >= b.t0 && t < b.t1).map((b, i) => {
      const d = t - b.t0, out = clamp((b.t1 - t) / 0.18), pop = clamp(d / 0.14);
      const sc = 0.4 + 0.6 * pop + 0.18 * Math.sin(pop * Math.PI);
      const stroke = {WebkitTextStroke: '14px #111', paintOrder: 'stroke fill', textShadow: '0 12px 30px rgba(0,0,0,0.6)'} as React.CSSProperties;
      if (b.kind === 'card') {
        const o = clamp(d / 0.25) * out;
        return <div key={i} style={{position: 'absolute', top: '22%', left: 0, right: 0, textAlign: 'center', opacity: o}}>
          <div style={{display: 'inline-block', padding: '20px 46px', background: 'rgba(10,12,18,0.78)', borderTop: `5px solid ${YEL}`, borderBottom: `5px solid ${YEL}`, fontFamily: 'Mont', fontWeight: 800, fontSize: 84, letterSpacing: 6, color: '#fff', transform: `translateY(${(1 - clamp(d / 0.3)) * 30}px)`}}>{b.text}</div>
        </div>;
      }
      if (b.kind === 'count') {
        const k = clamp(d / 0.8), v = Math.round((b.to ?? 0) * (1 - (1 - k) ** 3));
        return <div key={i} style={{position: 'absolute', top: '15%', left: 0, right: 0, textAlign: 'center', transform: `scale(${sc})`, opacity: out, fontFamily: 'Mont', fontWeight: 800, color: b.color, ...stroke}}>
          <div style={{fontSize: 210, lineHeight: 1}}>{v.toLocaleString('es-ES')}</div>
          <div style={{fontSize: 72, color: '#fff', letterSpacing: 8}}>{b.sub}</div>
        </div>;
      }
      if (b.kind === 'year') {
        return <div key={i} style={{position: 'absolute', top: '15%', left: 0, right: 0, textAlign: 'center', transform: `scale(${sc})`, opacity: out, fontFamily: 'Mont', fontWeight: 800, fontSize: 250, color: b.color, letterSpacing: 6, ...stroke}}>{b.text}</div>;
      }
      const sh = (1 - clamp(d / 0.5)) * 14;
      return <div key={i} style={{position: 'absolute', top: '17%', left: 0, right: 0, textAlign: 'center', transform: `translate(${Math.sin(t * 61) * sh}px, ${Math.cos(t * 53) * sh}px) scale(${sc * 1.05}) rotate(-4deg)`, opacity: out, fontFamily: 'Mont', fontWeight: 800, color: b.color, ...stroke}}>
        <div style={{fontSize: 230, lineHeight: 1}}>{b.text}</div>
        {b.sub && <div style={{fontSize: 70, color: YEL, marginTop: 10}}>{b.sub}</div>}
      </div>;
    })}
  </>
);

// destellos del disparo, paso a negro al cambiar de día y al final
const Fades: React.FC<{t: number; S: Story}> = ({t, S}) => {
  const f = (c: number, d: number, a: number) => (t >= c && t < c + d ? a * (1 - (t - c) / d) : 0);
  const white = Math.max(0, ...S.WHITES.map(([c, d, a]) => f(c, d, a)));
  const black = Math.max(clamp((t - (S.DUR_S - 0.6)) / 0.6), clamp(1 - t / 0.25), ...S.BLACKS.map(([a, b]) => clamp((t - a) / 0.25) * clamp((b - t) / 0.3)));
  return <>
    {white > 0 && <AbsoluteFill style={{background: '#fff6d8', opacity: white}} />}
    {black > 0 && <AbsoluteFill style={{background: '#000', opacity: black}} />}
  </>;
};

export const Film: React.FC<{story: Story}> = ({story}) => {
  const frame = useCurrentFrame();
  const t = frame / story.FPS;
  const {width, height} = useVideoConfig();
  const [a, setA] = useState<Assets | null>(null);
  const [h] = useState(() => delayRender('modelos', {timeoutInMilliseconds: 180000}));
  useEffect(() => { loadAssets().then((x) => { setA(x); continueRender(h); }); }, [h]);
  // golpe de zoom en el primer instante de algunos momentos (como la referencia)
  const kc = story.KICKS.filter((c) => t >= c && t < c + 0.5).pop();
  const kick = kc === undefined ? 1 : 1 + 0.07 * Math.exp(-(t - kc) * 9);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{transform: `scale(${kick})`}}>
        {a && (
          <ThreeCanvas width={width} height={height} gl={{antialias: true, powerPreference: 'high-performance'}} camera={{fov: 30, near: 0.08, far: 900, position: [0, 2, 5]}}>
            <FilmScene frame={frame} assets={a} story={story} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <Fades t={t} S={story} />
      <Bigs t={t} bigs={story.BIGS} />
      <Captions t={t} S={story} />
    </AbsoluteFill>
  );
};
