import React from 'react';
import {Ctx, LINES, WORDS, CUES, clamp, smooth, spring, sceneEnd, sceneStart, easeOut, norm} from './core';
import {Shot} from './shots';
import {YEL, GOLD} from './widgets';

const MONT = 'Montserrat, sans-serif';

export const Title: React.FC<{c: Ctx; shot: Shot}> = ({c, shot}) => {
  if (shot.title) return <>{shot.title(c)}</>;
  const L = LINES[c.si];
  const txt = L.ontext;
  if (!txt) return null;
  const tIn = shot.titleAt ? c.W(shot.titleAt) - 0.05 : c.t0 + 0.1;
  const tOut = sceneEnd(c.si) - 0.08;
  const k = c.t - tIn;
  if (k < 0 || c.t > tOut + 0.01) return null;
  const out = smooth((c.t - (tOut - 0.16)) / 0.16);
  const hl = new Set((shot.hl ?? []).map((x) => norm(x)));
  const words = txt.split(' ');
  return (
    <div style={{position: 'absolute', left: 140, right: 140, top: 78, textAlign: 'center', opacity: 1 - out, transform: `translateY(${-out * 18}px)`}}>
      {words.map((w, i) => {
        const kk = clamp((k - i * 0.045) / 0.32);
        const s = spring(kk);
        const isHl = hl.has(norm(w));
        return (
          <span key={i} style={{
            display: 'inline-block', margin: '0 12px', fontFamily: MONT, fontWeight: 800, fontSize: 66, letterSpacing: 1,
            color: isHl ? YEL : '#ffffff', WebkitTextStroke: '3px #05070c', paintOrder: 'stroke fill',
            textShadow: `0 5px 0 rgba(0,0,0,0.55), 0 0 30px ${isHl ? 'rgba(255,200,40,0.45)' : 'rgba(0,0,0,0.6)'}`,
            transform: `scale(${0.8 + 0.2 * s}) translateY(${(1 - easeOut(kk)) * 22}px)`, opacity: clamp(kk * 3),
            filter: kk < 1 ? `blur(${(1 - kk) * 6}px)` : 'none',
          }}>{w}</span>
        );
      })}
    </div>
  );
};

// ---- small word-by-word subtitles, low on screen
type Chunk = {w0: number; w1: number; t0: number; t1: number};
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  for (const L of LINES) {
    let start = L.w0;
    for (let i = L.w0; i <= L.w1; i++) {
      const n = i - start + 1;
      const w = WORDS[i].w;
      const brk = /[,.:;?!…]$/.test(w) && n >= 2;
      if (i === L.w1 || n >= 6 || brk) {
        out.push({w0: start, w1: i, t0: WORDS[start].t0 - 0.06, t1: 0});
        start = i + 1;
      }
    }
    // a lone last word joins the previous chunk
  }
  for (let i = 0; i < out.length; i++) {
    const nx = i + 1 < out.length ? out[i + 1].t0 : 1e9;
    const last = WORDS[out[i].w1];
    out[i].t1 = Math.min(nx - 0.02, last.t0 + Math.max(0.5, Math.min(1.0, last.t1 - last.t0)) + 0.35);
  }
  return out;
})();

export const Subtitles: React.FC<{t: number}> = ({t}) => {
  const ch = CHUNKS.find((x) => t >= x.t0 && t < x.t1);
  if (!ch) return null;
  const op = smooth((t - ch.t0) / 0.08) * (1 - smooth((t - (ch.t1 - 0.1)) / 0.1));
  const ws = WORDS.slice(ch.w0, ch.w1 + 1);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 38, textAlign: 'center', opacity: op}}>
      <span style={{fontFamily: 'Inter, sans-serif', fontWeight: 500, fontSize: 31, letterSpacing: 0.2, padding: '4px 14px', borderRadius: 8, background: 'rgba(0,0,0,0.28)'}}>
        {ws.map((w, i) => {
          const on = t >= w.t0 - 0.03;
          const nxt = i + 1 < ws.length ? ws[i + 1].t0 : ch.t1;
          const cur = on && t < nxt - 0.03;
          return <span key={i} style={{color: cur ? GOLD : on ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.5)', textShadow: '0 2px 6px rgba(0,0,0,0.9)'}}>{w.w}{i < ws.length - 1 ? ' ' : ''}</span>;
        })}
      </span>
    </div>
  );
};

// ---- cue-driven screen effects
export const punchAt = (t: number) => {
  let s = 1;
  for (const q of CUES) if (q.k === 'punch') {
    const d = (q.d ?? 6) / 30, x = (t - q.t) / d;
    if (x >= 0 && x < 1) s = Math.max(s, 1 + (q.a ?? 0.1) * (1 - easeOut(x)));
  }
  return s;
};
export const shakeAt = (t: number): [number, number] => {
  let a = 0;
  for (const q of CUES) if (q.k === 'impact' || q.k === 'boom') {
    const x = t - q.t;
    if (x >= 0 && x < 0.35) a = Math.max(a, (q.a ?? 0.5) * (1 - x / 0.35));
  }
  return [Math.sin(t * 91) * 7 * a, Math.cos(t * 77) * 5 * a];
};
export const ScreenFx: React.FC<{t: number}> = ({t}) => {
  let white = 0, black = 0;
  for (const q of CUES) {
    const x = t - q.t;
    if (q.k === 'flash') {const d = q.d ?? 0.18; if (x >= -0.03 && x < d) white = Math.max(white, (q.a ?? 0.6) * (x < 0 ? 1 + x / 0.03 : 1 - x / d));}
    if (q.k === 'dip') {const d = q.d ?? 0.2; if (x >= -0.06 && x < d + 0.06) black = Math.max(black, x < 0 ? 1 + x / 0.06 : x < d ? 1 : 1 - (x - d) / 0.06);}
  }
  return (
    <>
      {white > 0.001 && <div style={{position: 'absolute', inset: 0, background: '#fff6e6', opacity: white}} />}
      {black > 0.001 && <div style={{position: 'absolute', inset: 0, background: '#000', opacity: black}} />}
    </>
  );
};
