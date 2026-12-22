import React from 'react';
import {staticFile} from 'remotion';
import {clamp, spring, easeOut} from './core';

export const GOLD = '#ffc94a';
export const YEL = '#ffd21f';
const MONT = 'Montserrat, sans-serif';
const INTER = 'Inter, sans-serif';

export const fontCss = `
@font-face{font-family:Montserrat;font-weight:400;src:url(${staticFile('fonts/montserrat-latin-400-normal.woff2')}) format('woff2');}
@font-face{font-family:Montserrat;font-weight:600;src:url(${staticFile('fonts/montserrat-latin-600-normal.woff2')}) format('woff2');}
@font-face{font-family:Montserrat;font-weight:800;src:url(${staticFile('fonts/montserrat-latin-800-normal.woff2')}) format('woff2');}
@font-face{font-family:Inter;font-weight:400;src:url(${staticFile('fonts/inter-latin-400-normal.woff2')}) format('woff2');}
@font-face{font-family:Inter;font-weight:500;src:url(${staticFile('fonts/inter-latin-500-normal.woff2')}) format('woff2');}
@font-face{font-family:Inter;font-weight:600;src:url(${staticFile('fonts/inter-latin-600-normal.woff2')}) format('woff2');}
`;

type P2 = [number, number, number];
const vis = (p: P2) => p[2] > 0 && p[2] < 1;

// Anchored label: dot on the 3D point, leader line, text card.
export const Label: React.FC<{p: P2; text: string; sub?: string; color?: string; show: number; side?: 'left' | 'right' | 'below'; small?: boolean}> = ({p, text, sub, color = GOLD, show, side = 'right', small}) => {
  if (show <= 0.001 || !vis(p)) return null;
  const s = spring(show);
  const [x, y] = p;
  const dx = side === 'right' ? 120 : side === 'left' ? -120 : 0;
  const dy = side === 'below' ? 0 : -70;
  const lx = x + dx * easeOut(show), ly = y + dy * easeOut(show);
  const fs = small ? 22 : 30;
  return (
    <>
      <svg style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, overflow: 'visible'}}>
        {side !== 'below' && <line x1={x} y1={y} x2={lx} y2={ly} stroke={color} strokeWidth={2} opacity={0.85 * show} />}
        {side !== 'below' && <circle cx={x} cy={y} r={6 * s} fill={color} opacity={show} />}
        {side !== 'below' && <circle cx={x} cy={y} r={6 + 18 * ((Date.now() * 0) % 1) + 14 * show} fill="none" stroke={color} strokeWidth={1.5} opacity={0.5 * (1 - show * 0.6)} />}
      </svg>
      <div style={{
        position: 'absolute', left: lx, top: ly,
        transform: `translate(${side === 'left' ? '-100%' : side === 'below' ? '-50%' : '0'}, ${side === 'below' ? '0' : '-50%'}) scale(${0.85 + 0.15 * s})`,
        transformOrigin: side === 'left' ? 'right center' : 'left center', opacity: clamp(show * 1.5),
        padding: small ? '4px 12px' : '8px 16px', marginLeft: side === 'right' ? 10 : side === 'left' ? -10 : 0,
        background: 'rgba(4,10,22,0.55)', borderLeft: side === 'below' ? 'none' : `3px solid ${color}`, borderRadius: 6,
        backdropFilter: 'blur(2px)', whiteSpace: 'nowrap', textAlign: side === 'below' ? 'center' : 'left',
      }}>
        <div style={{fontFamily: MONT, fontWeight: 800, fontSize: fs, color: '#fff', letterSpacing: 1.5}}>{text}</div>
        {sub && <div style={{fontFamily: INTER, fontWeight: 600, fontSize: fs * 0.62, color, letterSpacing: 3, marginTop: 2}}>{sub}</div>}
      </div>
    </>
  );
};

export const Tag: React.FC<{p: P2; text: string; show: number}> = ({p, text, show}) => {
  if (show <= 0.001 || !vis(p)) return null;
  const s = spring(show);
  return (
    <div style={{position: 'absolute', left: p[0], top: p[1], transform: `translate(-50%,-50%) scale(${s})`, opacity: clamp(show * 2)}}>
      <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 30, color: '#fff', padding: '6px 18px', borderRadius: 30, border: `2px solid ${GOLD}`, background: 'rgba(30,18,2,0.55)', letterSpacing: 2, boxShadow: `0 0 24px ${GOLD}66`}}>{text}</div>
    </div>
  );
};

export const Badge: React.FC<{p: P2; n: number; show: number}> = ({p, n, show}) => {
  if (show <= 0.001 || !vis(p)) return null;
  const s = spring(show);
  return (
    <div style={{position: 'absolute', left: p[0], top: p[1], width: 64, height: 64, marginLeft: -32, marginTop: -32, borderRadius: 32, transform: `scale(${s})`,
      background: 'rgba(10,14,26,0.7)', border: '3px solid #9fb3d9', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: MONT, fontWeight: 800, fontSize: 34, color: '#fff', boxShadow: '0 0 20px rgba(120,160,255,0.45)'}}>{n}</div>
  );
};

export const QMark: React.FC<{p: P2; show: number; t: number}> = ({p, show, t}) => {
  if (show <= 0.001 || !vis(p)) return null;
  return (
    <div style={{position: 'absolute', left: p[0], top: p[1] + Math.sin(t * 3) * 6, transform: `translate(-50%,-50%) scale(${spring(show)})`, fontFamily: MONT, fontWeight: 800, fontSize: 54, color: YEL, textShadow: '0 0 18px rgba(255,200,40,0.6), 0 3px 0 #000'}}>?</div>
  );
};

// Big number counter used as the title of a scene.
export const Counter: React.FC<{show: number; k: number; target: number; unit: string}> = ({show, k, target, unit}) => {
  if (show <= 0.001) return null;
  const digits = String(Math.round(target * Math.pow(k, 0.6)));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 92, textAlign: 'center', transform: `scale(${0.85 + 0.15 * spring(show)})`, opacity: clamp(show * 2)}}>
      <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 120, color: YEL, letterSpacing: 2, WebkitTextStroke: '3px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5), 0 0 40px rgba(255,200,40,0.35)', fontVariantNumeric: 'tabular-nums'}}>{digits}</div>
      <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 48, color: '#fff', WebkitTextStroke: '2px #000', paintOrder: 'stroke fill', letterSpacing: 2, marginTop: -6, opacity: clamp(k * 3)}}>{unit}</div>
    </div>
  );
};

// Body clock timeline: MINUTO 0 ---------- DÍA 14
export const TimelineBar: React.FC<{show: number; k: number; pop0: number; pop1: number}> = ({show, k, pop0, pop1}) => {
  if (show <= 0.001) return null;
  const W = 1100, x0 = (1920 - W) / 2, y = 905;
  const ticks = [0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 1];
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: clamp(show * 1.5), transform: `translateY(${(1 - easeOut(show)) * 30}px)`}}>
      <svg style={{position: 'absolute', left: 0, top: 0}} width={1920} height={1080}>
        <line x1={x0} y1={y} x2={x0 + W} y2={y} stroke="rgba(160,190,255,0.35)" strokeWidth={4} strokeLinecap="round" />
        <line x1={x0} y1={y} x2={x0 + W * k} y2={y} stroke={GOLD} strokeWidth={6} strokeLinecap="round" style={{filter: 'drop-shadow(0 0 8px #ffb000)'}} />
        {ticks.map((q) => <line key={q} x1={x0 + W * q} y1={y - 10} x2={x0 + W * q} y2={y + 10} stroke={q <= k ? GOLD : 'rgba(160,190,255,0.5)'} strokeWidth={3} />)}
        <circle cx={x0 + W * k} cy={y} r={12} fill="#fff" style={{filter: 'drop-shadow(0 0 10px #ffc000)'}} />
      </svg>
      <div style={{position: 'absolute', left: x0, top: y + 22, transform: `translateX(-50%) scale(${0.7 + 0.3 * spring(pop0)})`, textAlign: 'center', fontFamily: MONT, fontWeight: 800, color: '#fff', fontSize: 26, opacity: 0.6 + 0.4 * pop0}}>MINUTO <span style={{color: YEL, fontSize: 40}}>0</span></div>
      <div style={{position: 'absolute', left: x0 + W, top: y + 22, transform: `translateX(-50%) scale(${0.7 + 0.3 * spring(pop1)})`, textAlign: 'center', fontFamily: MONT, fontWeight: 800, color: '#fff', fontSize: 26, opacity: 0.6 + 0.4 * pop1}}>DÍA <span style={{color: YEL, fontSize: 40}}>14</span></div>
    </div>
  );
};

const box = (show: number): React.CSSProperties => ({opacity: clamp(show * 1.6), transform: `translateY(${(1 - easeOut(show)) * 24}px) scale(${0.9 + 0.1 * spring(show)})`});
const TXT: React.CSSProperties = {fontFamily: MONT, fontWeight: 800, color: '#fff', WebkitTextStroke: '2px #05070c', paintOrder: 'stroke fill', textShadow: '0 4px 0 rgba(0,0,0,0.5)'};

// Body clock HUD (bottom-left): time since death
export const BodyClock: React.FC<{show: number; value: string; label?: string; color?: string; pulse?: number}> = ({show, value, label = 'TIEMPO DESDE LA MUERTE', color = YEL, pulse = 0}) => {
  if (show <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: 64, bottom: 110, ...box(show), transformOrigin: 'left bottom'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '10px 22px 10px 14px', background: 'rgba(3,8,18,0.62)', borderRadius: 14, border: '1.5px solid rgba(150,190,255,0.28)'}}>
        <svg width={54} height={54} viewBox="0 0 54 54">
          <circle cx={27} cy={27} r={23} fill="none" stroke="rgba(160,190,255,0.35)" strokeWidth={3} />
          <circle cx={27} cy={27} r={23} fill="none" stroke={color} strokeWidth={4} strokeDasharray={`${144.5 * (0.15 + 0.85 * ((pulse % 1 + 1) % 1))} 200`} transform="rotate(-90 27 27)" strokeLinecap="round" />
          <line x1={27} y1={27} x2={27 + 15 * Math.sin(pulse * 6.283)} y2={27 - 15 * Math.cos(pulse * 6.283)} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
          <circle cx={27} cy={27} r={3} fill="#fff" />
        </svg>
        <div>
          <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 15, letterSpacing: 2.5, color: 'rgba(200,220,255,0.8)'}}>{label}</div>
          <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 40, color, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums'}}>{value}</div>
        </div>
      </div>
    </div>
  );
};

// Two percentage bars (2% weight vs 20% oxygen)
export const Bars: React.FC<{show: number; items: {label: string; v: number; k: number; color: string}[]}> = ({show, items}) => {
  if (show <= 0.001) return null;
  return (
    <div style={{position: 'absolute', right: 70, top: 300, width: 540, ...box(show), padding: '22px 28px 4px', background: 'rgba(3,8,18,0.62)', borderRadius: 18, border: '1.5px solid rgba(150,190,255,0.25)'}}>
      {items.map((it, i) => (
        <div key={i} style={{marginBottom: 26, opacity: clamp(it.k * 3 + 0.25)}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
            <span style={{fontFamily: INTER, fontWeight: 600, fontSize: 22, letterSpacing: 3, color: 'rgba(220,235,255,0.9)'}}>{it.label}</span>
            <span style={{...TXT, fontSize: 52, color: it.color}}>{Math.round(it.v * clamp(it.k))}%</span>
          </div>
          <div style={{height: 16, borderRadius: 8, background: 'rgba(160,190,255,0.18)', overflow: 'hidden'}}>
            <div style={{height: '100%', width: `${it.v * clamp(it.k) * 2.2}%`, background: it.color, borderRadius: 8, boxShadow: `0 0 16px ${it.color}`}} />
          </div>
        </div>
      ))}
    </div>
  );
};

// Battery / reserve meter
export const Reserve: React.FC<{show: number; level: number; label: string; x?: number; y?: number}> = ({show, level, label, x = 1380, y = 360}) => {
  if (show <= 0.001) return null;
  const col = level > 0.5 ? '#6fe39a' : level > 0.2 ? YEL : '#ff5a4a';
  return (
    <div style={{position: 'absolute', left: x, top: y, ...box(show), padding: '18px 24px', background: 'rgba(3,8,18,0.62)', borderRadius: 18, border: '1.5px solid rgba(150,190,255,0.25)'}}>
      <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 20, letterSpacing: 3, color: 'rgba(220,235,255,0.9)', marginBottom: 8}}>{label}</div>
      <div style={{display: 'flex', alignItems: 'center'}}>
        <div style={{width: 300, height: 92, borderRadius: 14, border: '4px solid rgba(230,240,255,0.85)', padding: 7, boxSizing: 'border-box'}}>
          <div style={{height: '100%', width: `${clamp(level) * 100}%`, background: col, borderRadius: 7, boxShadow: `0 0 20px ${col}`}} />
        </div>
        <div style={{width: 14, height: 36, background: 'rgba(230,240,255,0.85)', borderRadius: '0 6px 6px 0', marginLeft: 3}} />
        <div style={{...TXT, fontSize: 48, marginLeft: 22, color: col}}>{Math.round(clamp(level) * 100)}%</div>
      </div>
    </div>
  );
};

// Thermometer with a counting temperature
export const Thermo: React.FC<{show: number; temp: number; note?: string}> = ({show, temp, note}) => {
  if (show <= 0.001) return null;
  const k = clamp((temp - 20) / 18);
  const col = `rgb(${Math.round(80 + 175 * k)},${Math.round(150 - 30 * k)},${Math.round(255 - 190 * k)})`;
  return (
    <div style={{position: 'absolute', right: 70, top: 240, ...box(show), display: 'flex', alignItems: 'center', gap: 26, padding: '20px 34px', background: 'rgba(3,8,18,0.62)', borderRadius: 18, border: '1.5px solid rgba(150,190,255,0.25)'}}>
      <svg width={70} height={420} viewBox="0 0 70 420">
        <rect x={22} y={10} width={26} height={350} rx={13} fill="rgba(160,190,255,0.18)" stroke="rgba(230,240,255,0.7)" strokeWidth={3} />
        <rect x={28} y={20 + 330 * (1 - k)} width={14} height={330 * k + 20} rx={7} fill={col} />
        <circle cx={35} cy={380} r={30} fill={col} stroke="rgba(230,240,255,0.7)" strokeWidth={3} />
      </svg>
      <div>
        <div style={{...TXT, fontSize: 78, color: col, fontVariantNumeric: 'tabular-nums'}}>{temp.toFixed(1).replace('.', ',')}°C</div>
        {note && <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 24, letterSpacing: 3, color: 'rgba(220,235,255,0.9)'}}>{note}</div>}
      </div>
    </div>
  );
};

// Race chart: horizontal bars of how long each organ lasts
export const RaceChart: React.FC<{show: number; rows: {name: string; a: number; b: number; k: number; hl?: number; out?: number}[]; max?: number}> = ({show, rows, max = 36}) => {
  if (show <= 0.001) return null;
  const W = 760;
  return (
    <div style={{position: 'absolute', left: (1920 - W - 340) / 2, top: 560, width: W + 280, ...box(show), padding: '22px 30px', background: 'rgba(3,8,18,0.55)', borderRadius: 18, border: '1.5px solid rgba(150,190,255,0.25)'}}>
      {rows.map((r, i) => (
        <div key={i} style={{display: 'flex', alignItems: 'center', height: 62, opacity: (0.35 + 0.65 * clamp(r.k * 2)) * (1 - 0.6 * (r.out ?? 0))}}>
          <div style={{width: 200, fontFamily: MONT, fontWeight: 800, fontSize: 26, color: r.hl ? YEL : '#fff', letterSpacing: 1}}>{r.name}</div>
          <div style={{position: 'relative', width: W, height: 26, background: 'rgba(160,190,255,0.12)', borderRadius: 13}}>
            <div style={{position: 'absolute', left: 0, top: 0, height: '100%', width: `${(r.a / max) * 100 * clamp(r.k)}%`, background: 'rgba(255,190,70,0.55)', borderRadius: 13}} />
            <div style={{position: 'absolute', left: `${(r.a / max) * 100 * clamp(r.k)}%`, top: 0, height: '100%', width: `${((r.b - r.a) / max) * 100 * clamp(r.k)}%`, background: r.hl ? YEL : GOLD, borderRadius: 13, boxShadow: `0 0 ${12 + 20 * (r.hl ?? 0)}px ${GOLD}`}} />
            <div style={{position: 'absolute', left: `calc(${(r.b / max) * 100 * clamp(r.k)}% + 14px)`, top: -6, fontFamily: MONT, fontWeight: 800, fontSize: 28, color: '#fff', whiteSpace: 'nowrap', opacity: clamp(r.k * 2 - 0.6)}}>{r.a}-{r.b} H</div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Gene activity chart: curves peaking at 24 h and 48 h
export const GeneChart: React.FC<{show: number; k1: number; k2: number}> = ({show, k1, k2}) => {
  if (show <= 0.001) return null;
  const W = 900, H = 300;
  const curve = (peak: number, width: number, k: number) => {
    const pts: string[] = [];
    const N = 80;
    for (let i = 0; i <= N * k; i++) {
      const x = i / N, hrs = x * 60;
      const y = Math.exp(-Math.pow((hrs - peak) / width, 2)) * (0.15 + 0.85 * Math.min(1, hrs / 6));
      pts.push(`${x * W},${H - 20 - y * (H - 60)}`);
    }
    return pts.join(' ');
  };
  return (
    <div style={{position: 'absolute', left: (1920 - W) / 2 - 30, top: 560, width: W + 60, height: H + 70, ...box(show), padding: 30, background: 'rgba(3,8,18,0.6)', borderRadius: 18, border: '1.5px solid rgba(150,190,255,0.25)', boxSizing: 'border-box'}}>
      <svg width={W} height={H} style={{overflow: 'visible'}}>
        <line x1={0} y1={H - 20} x2={W} y2={H - 20} stroke="rgba(200,220,255,0.5)" strokeWidth={2} />
        {[0, 12, 24, 36, 48, 60].map((h) => <g key={h}><line x1={(h / 60) * W} y1={H - 26} x2={(h / 60) * W} y2={H - 14} stroke="rgba(200,220,255,0.6)" strokeWidth={2} /><text x={(h / 60) * W} y={H + 14} fill="rgba(220,235,255,0.85)" fontFamily="Inter" fontWeight={600} fontSize={20} textAnchor="middle">{h} h</text></g>)}
        <polyline points={curve(24, 9, k1)} fill="none" stroke={YEL} strokeWidth={6} strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 8px #ffb000)'}} />
        <polyline points={curve(48, 9, k2)} fill="none" stroke="#c9a2ff" strokeWidth={6} strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 8px #a070ff)'}} />
        {k1 > 0.45 && <text x={(24 / 60) * W} y={30} fill={YEL} fontFamily="Montserrat" fontWeight={800} fontSize={28} textAnchor="middle">24 H</text>}
        {k2 > 0.8 && <text x={(48 / 60) * W} y={30} fill="#c9a2ff" fontFamily="Montserrat" fontWeight={800} fontSize={28} textAnchor="middle">48 H</text>}
      </svg>
      <div style={{position: 'absolute', left: 30, top: 10, fontFamily: INTER, fontWeight: 600, fontSize: 18, letterSpacing: 3, color: 'rgba(220,235,255,0.8)'}}>ACTIVIDAD DE LOS GENES</div>
    </div>
  );
};

// Stamp (MITO)
export const Stamp: React.FC<{show: number; text: string; color?: string}> = ({show, text, color = '#ff4a3d'}) => {
  if (show <= 0.001) return null;
  const s = 1.8 - 0.8 * easeOut(clamp(show * 1.6));
  return (
    <div style={{position: 'absolute', left: '50%', top: 470, transform: `translate(-50%,-50%) rotate(-8deg) scale(${s})`, opacity: clamp(show * 3),
      fontFamily: MONT, fontWeight: 800, fontSize: 120, color, letterSpacing: 10, padding: '6px 40px', border: `10px solid ${color}`, borderRadius: 18, textShadow: `0 0 30px ${color}88`, boxShadow: `0 0 40px ${color}55`, background: 'rgba(20,4,4,0.35)'}}>{text}</div>
  );
};

// Day dots (1..14)
export const Days: React.FC<{show: number; k: number; n?: number; label: string}> = ({show, k, n = 14, label}) => {
  if (show <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', flexDirection: 'column', alignItems: 'center', ...box(show)}}>
      <div style={{display: 'flex', gap: 14}}>
        {Array.from({length: n}, (_, i) => {
          const on = k * n >= i + 0.5;
          return <div key={i} style={{width: 44, height: 44, borderRadius: 10, border: `2.5px solid ${on ? YEL : 'rgba(160,190,255,0.45)'}`, background: on ? 'rgba(255,200,40,0.28)' : 'rgba(3,8,18,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONT, fontWeight: 800, fontSize: 20, color: on ? '#fff' : 'rgba(200,220,255,0.55)', boxShadow: on ? '0 0 14px rgba(255,190,40,0.6)' : 'none'}}>{i + 1}</div>;
        })}
      </div>
      <div style={{fontFamily: INTER, fontWeight: 600, fontSize: 20, letterSpacing: 4, color: 'rgba(220,235,255,0.85)', marginTop: 10}}>{label}</div>
    </div>
  );
};

// generic big number (counter)
export const BigNum: React.FC<{show: number; value: string; sub?: string; x?: number; y?: number; color?: string; size?: number}> = ({show, value, sub, x = 960, y = 470, color = YEL, size = 120}) => {
  if (show <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${0.7 + 0.3 * spring(show)})`, opacity: clamp(show * 2), textAlign: 'center'}}>
      <div style={{...TXT, whiteSpace: 'nowrap', fontSize: size, color, WebkitTextStroke: '3px #05070c', textShadow: '0 6px 0 rgba(0,0,0,0.5), 0 0 40px rgba(255,200,40,0.35)', fontVariantNumeric: 'tabular-nums'}}>{value}</div>
      {sub && <div style={{...TXT, fontSize: size * 0.32, marginTop: -size * 0.08}}>{sub}</div>}
    </div>
  );
};

// Subscribe pill (generic, no brand marks)
export const SubCTA: React.FC<{show: number; press: number}> = ({show, press}) => {
  if (show <= 0.001) return null;
  const pressed = press > 0.5;
  return (
    <div style={{position: 'absolute', left: '50%', top: 640, transform: `translate(-50%,-50%) scale(${(0.7 + 0.3 * spring(show)) * (1 - 0.08 * Math.sin(Math.PI * clamp(press * 2)))})`, opacity: clamp(show * 2)}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '22px 54px', borderRadius: 60, background: pressed ? 'rgba(60,70,90,0.9)' : '#e8342e', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', fontFamily: MONT, fontWeight: 800, fontSize: 52, color: '#fff', letterSpacing: 2}}>
        {pressed ? 'SUSCRITO ✓' : 'SUSCRÍBETE'}
      </div>
    </div>
  );
};

// small text tag at a fixed screen position
export const Chip: React.FC<{show: number; text: string; x: number; y: number; color?: string}> = ({show, text, x, y, color = GOLD}) => {
  if (show <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${spring(show)})`, opacity: clamp(show * 2)}}>
      <div style={{fontFamily: MONT, fontWeight: 800, fontSize: 30, color: '#fff', padding: '8px 22px', borderRadius: 30, border: `2.5px solid ${color}`, background: 'rgba(3,8,18,0.6)', letterSpacing: 2, boxShadow: `0 0 22px ${color}55`, whiteSpace: 'nowrap'}}>{text}</div>
    </div>
  );
};
