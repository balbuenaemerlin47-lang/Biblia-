// Video "riñones" en estilo plano: una escena por frase.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from './Reel';
import {Karaoke, Globulo, clamp, ease, azar, type PalabraP} from './Plano';
import {Etiqueta, Cuerpo, FUENTE} from './Coagulo';
import {Escena, Numero, Brillos, E13, NAVY, CALIDO, VERDE, ROSA} from './Higado';

const W = 1080;
const H = 1920;
const CORTES = [0, 3.45, 5.17, 7.65, 10.8, 11.95, 15.2, 17.55, 19.9, 23.6, 26.8, 28.6, 30.8];
const AZUL_AGUA = '#3fa9ff';
const DESECHO = '#8a5a2b';

// ---------- Riñón plano (hilio a la izquierda; flip lo voltea) ----------
const FORMA = 'M0 -160 C110 -172 152 -62 142 22 C132 122 72 172 0 162 C-52 152 -44 92 -16 60 C10 30 10 -22 -20 -52 C-52 -84 -72 -152 0 -160 Z';
const Rinon: React.FC<{x: number; y: number; s: number; flip?: boolean; brillo?: number; cara?: boolean; t?: number}> = ({x, y, s, flip, brillo = 0, cara, t = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    {brillo > 0 && <path d={FORMA} fill="#ff6a5a" opacity={0.55 * brillo} transform="scale(1.18)" style={{filter: 'blur(20px)'}} />}
    <path d={FORMA} fill="rgba(60,0,0,0.3)" transform="translate(0 12)" />
    <path d={FORMA} fill="#b8333c" />
    <path d="M40 -110 C95 -100 112 -40 105 20 C98 90 60 122 20 118 C40 70 55 20 40 -110 Z" fill="#d04a4f" />
    {[-70, -20, 30, 80].map((yy, k) => (
      <path key={k} d={`M10 ${yy} l45 ${k % 2 ? 10 : -10} l0 28 z`} fill="#8e1f2a" opacity={0.7} />
    ))}
    {/* uréter y vasos en el hilio */}
    <path d="M-18 40 C-60 70 -70 140 -60 230" stroke="#e8c44a" strokeWidth={16} fill="none" strokeLinecap="round" />
    <path d="M-15 -20 L-90 -30" stroke="#d6283a" strokeWidth={18} strokeLinecap="round" />
    <path d="M-15 5 L-90 10" stroke="#3d6fd1" strokeWidth={18} strokeLinecap="round" />
    <ellipse cx={55} cy={-120} rx={30} ry={12} fill="rgba(255,210,200,0.45)" transform="rotate(30 55 -120)" />
    {cara && (
      <g transform={`scale(${flip ? -1 : 1} 1)`}>
        <circle cx={35} cy={-30} r={11} fill="#2a1c14" />
        <circle cx={85} cy={-30} r={11} fill="#2a1c14" />
        <path d={`M40 15 Q60 ${35 + 4 * Math.sin(t * 6)} 82 15`} stroke="#2a1c14" strokeWidth={7} fill="none" strokeLinecap="round" />
      </g>
    )}
  </g>
);
const Par: React.FC<{y: number; s: number; brillo?: number; sep?: number}> = ({y, s, brillo = 0, sep = 190}) => (
  <>
    <Rinon x={540 - sep} y={y} s={s} flip brillo={brillo} />
    <Rinon x={540 + sep} y={y} s={s} brillo={brillo} />
  </>
);

const Gota: React.FC<{x: number; y: number; r?: number; color?: string}> = ({x, y, r = 22, color = AZUL_AGUA}) => (
  <path d={`M${x} ${y - r * 1.6} Q${x - r} ${y - r * 0.2} ${x - r} ${y + r * 0.2} A${r} ${r} 0 0 0 ${x + r} ${y + r * 0.2} Q${x + r} ${y - r * 0.2} ${x} ${y - r * 1.6} Z`} fill={color} stroke="rgba(0,40,90,0.4)" strokeWidth={3} />
);
const Sal: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 18}) => <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={4} fill="white" stroke="#9fb3c8" strokeWidth={3} transform={`rotate(20 ${x} ${y})`} />;
const Desecho: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 18}) => <circle cx={x} cy={y} r={r} fill={DESECHO} stroke="#5a3818" strokeWidth={3} />;

const Bidon: React.FC<{x: number; y: number; nivel: number; color?: string; h?: number}> = ({x, y, nivel, color = AZUL_AGUA, h = 380}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-150} y={-h / 2} width={300} height={h} rx={40} fill="rgba(255,255,255,0.18)" stroke="white" strokeWidth={10} />
    <rect x={-60} y={-h / 2 - 50} width={120} height={56} rx={12} fill="white" />
    <rect x={-140} y={h / 2 - 10 - (h - 20) * nivel} width={280} height={(h - 20) * nivel} rx={30} fill={color} opacity={0.9} />
  </g>
);

// filtro (glomérulo): ovillo de vasos dentro de una copa
const Glomerulo: React.FC<{x: number; y: number; s: number; t: number}> = ({x, y, s, t}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-120 -40 A130 130 0 1 0 120 -40" stroke="#f3d27a" strokeWidth={14} fill="rgba(255,230,160,0.15)" />
    {Array.from({length: 7}).map((_, k) => {
      const a = (k / 7) * Math.PI * 2 + t * 0.6;
      return <circle key={k} cx={Math.cos(a) * 40} cy={20 + Math.sin(a) * 36} r={38} fill="none" stroke="#d6283a" strokeWidth={13} />;
    })}
    <path d="M-30 -90 L-60 -200" stroke="#d6283a" strokeWidth={16} strokeLinecap="round" />
    <path d="M30 -90 L60 -200" stroke="#d6283a" strokeWidth={13} strokeLinecap="round" />
  </g>
);

// 1. ¿Sabías que tus riñones filtran unos 180 litros al día?
const R1: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const ap = clamp(lt / 0.4);
  const s = 0.95 * ease(ap) * (1 + 0.2 * Math.sin(ap * Math.PI));
  const nivel = ease((lt - 0.4) / 2.3);
  return (
    <Escena lt={lt} dur={dur} fondo={NAVY}>
      <Brillos lt={lt} />
      <Par y={760} s={s} brillo={0.6 + 0.4 * Math.sin(lt * 6)} />
      <Bidon x={540} y={1250} nivel={nivel} />
      <Numero texto={`${Math.round(180 * nivel)} L`} y={1640} lt={lt} t0={0.4} color="#7fd0ff" tam={150} />
    </Escena>
  );
};

// 2. Son del tamaño de tu puño
const R2: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const entra = ease(lt / 0.6);
  const lat = 1 + 0.05 * Math.sin(lt * 8);
  const fx = 1300 - (1300 - 720) * entra;
  return (
    <>
    <Escena lt={lt} dur={dur} fondo={CALIDO}>
      <Rinon x={360} y={960} s={1.0 * lat} flip />
      <g transform={`translate(${fx} 960) scale(${lat})`}>
        <rect x={-150} y={-150} width={300} height={280} rx={90} fill="#f1c09a" stroke="#d99e78" strokeWidth={6} />
        {[-75, -5, 65].map((xx) => <path key={xx} d={`M${xx} -150 L${xx} -40`} stroke="#d99e78" strokeWidth={7} strokeLinecap="round" />)}
        <path d="M-150 30 Q-200 0 -170 -60 Q-140 -90 -100 -40" fill="#f1c09a" stroke="#d99e78" strokeWidth={6} />
        <rect x={-110} y={120} width={220} height={140} rx={30} fill="#f1c09a" />
      </g>
      <text x={540} y={970} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fontSize={90} fill="#a8432e" opacity={clamp((lt - 0.6) / 0.2)}>=</text>
    </Escena>
      <Etiqueta t={lt} t0={0.5} texto="COMO UN PUÑO" top={1430} color="#a8432e" />
    </>
  );
};

// 3. y están en tu espalda, debajo de las costillas
const R3: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const e = ease((lt - 0.8) / 1.4);
  const z = 1 + 0.9 * e;
  const cost = clamp((lt - 0.9) / 0.4);
  return (
    <AbsoluteFill style={{background: NAVY}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
        <g transform={`translate(540 960) scale(${z}) translate(-540 ${-960 + 20 * e})`}>
          <Cuerpo t={lt} />
          <g stroke="#e8f4ff" strokeWidth={9} fill="none" opacity={0.8 * cost} strokeLinecap="round">
            {[0, 1, 2, 3, 4].map((k) => (
              <g key={k}>
                <path d={`M535 ${560 + k * 52} Q${455 - k * 4} ${555 + k * 52} ${420 - k * 2} ${625 + k * 58}`} />
                <path d={`M545 ${560 + k * 52} Q${625 + k * 4} ${555 + k * 52} ${660 + k * 2} ${625 + k * 58}`} />
              </g>
            ))}
          </g>
          <Rinon x={475} y={930} s={0.3} flip brillo={0.5 + 0.5 * Math.sin(lt * 7)} />
          <Rinon x={605} y={930} s={0.3} brillo={0.5 + 0.5 * Math.sin(lt * 7)} />
        </g>
      </svg>
      <Etiqueta t={lt} t0={0.2} texto="EN TU ESPALDA" top={1430} color="#b8333c" />
    </AbsoluteFill>
  );
};

// 4. Cada riñón tiene casi un millón de filtros diminutos
const R4: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const n = Math.round(1000000 * ease((lt - 0.3) / 2.2));
  const vis = Math.floor(clamp((lt - 0.2) / 2.2) * 60) + 1;
  return (
    <Escena lt={lt} dur={dur} fondo={ROSA} zoom={-0.12}>
      {Array.from({length: vis}).map((_, i) => {
        const a = i * 2.399;
        const r = 70 * Math.sqrt(i);
        const x = 540 + Math.cos(a) * r;
        const y = 980 + Math.sin(a) * r * 1.2;
        return <Glomerulo key={i} x={x} y={y} s={0.28} t={lt + i} />;
      })}
      <Numero texto={n.toLocaleString('es-ES').replace(/\s/g, '.')} y={1600} lt={lt} t0={0.3} color="#ffd36b" tam={130} />
    </Escena>
  );
};

// 5. La sangre entra
const R5: React.FC<{lt: number; dur: number}> = ({lt, dur}) => (
  <>
    <Escena lt={lt} dur={dur} fondo={NAVY}>
    <Brillos lt={lt} />
    <rect x={-200} y={720} width={760} height={90} rx={45} fill="#7a1d2a" opacity={0.6} />
    {Array.from({length: 8}).map((_, i) => {
      const x = -150 + ((azar(i) * 700 + lt * 600) % 720);
      return <Globulo key={i} x={x} y={765} r={32} rot={i * 50 + lt * 90} />;
    })}
    <Glomerulo x={600} y={1050} s={1.6} t={lt} />
  </Escena>
    <Etiqueta t={lt} t0={0.1} texto="ENTRA LA SANGRE" top={1450} color="#b8333c" />
    </>
);

// 6. y esos filtros atrapan el agua, la sal y los desechos
const R6: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const tipos = [0, 1, 2, 3, 0, 1, 2, 3, 0, 2, 1, 3, 0, 2];
  const membrana = 560;
  return (
    <>
    <Escena lt={lt} dur={dur} fondo={CALIDO}>
      <rect x={membrana - 8} y={560} width={16} height={860} fill="#f3d27a" />
      {Array.from({length: 18}).map((_, k) => <rect key={k} x={membrana - 10} y={570 + k * 48} width={20} height={18} fill={CALIDO.includes('ffe9') ? '#ffe9d2' : '#fff'} />)}
      {tipos.map((tp, i) => {
        const y = 620 + (i % 7) * 115;
        const t0 = (i * 0.21) % 2.6;
        const u = clamp((lt - t0) / 1.0);
        if (lt < t0) return null;
        let x = 120 + u * 800;
        if (tp === 3) {
          // glóbulo rojo: rebota en la membrana
          x = 120 + Math.min(u * 800, membrana - 160) - Math.max(0, u * 800 - (membrana - 160)) * 0.5;
          return <Globulo key={i} x={x} y={y} r={44} rot={i * 40} />;
        }
        if (tp === 0) return <Gota key={i} x={x} y={y} />;
        if (tp === 1) return <Sal key={i} x={x} y={y} />;
        return <Desecho key={i} x={x} y={y} />;
      })}
    </Escena>
      <Etiqueta t={lt} t0={0.15} texto="AGUA" top={1450} color="#1f7fd1" />
      {lt > 1.75 && <Etiqueta t={lt} t0={1.75} texto="AGUA · SAL · DESECHOS" top={1450} color="#6b4a2a" />}
    </>
  );
};

// tubo en U (para revisar y devolver)
const TuboU: React.FC = () => (
  <g>
    <path d="M180 900 L180 1300 Q180 1460 540 1460 Q900 1460 900 1300 L900 900" stroke="#f3d27a" strokeWidth={110} fill="none" strokeLinecap="round" opacity={0.85} />
    <path d="M100 640 L980 640" stroke="#d6283a" strokeWidth={90} strokeLinecap="round" opacity={0.85} />
  </g>
);
const enU = (u: number): [number, number] => {
  // recorre la U: baja por la izquierda, curva, sube por la derecha
  if (u < 0.35) return [180, 900 + (u / 0.35) * 400];
  if (u < 0.65) {
    const a = Math.PI - ((u - 0.35) / 0.3) * Math.PI;
    return [540 + Math.cos(a) * 360, 1300 + Math.sin(a) * 160];
  }
  return [900, 1300 - ((u - 0.65) / 0.35) * 400];
};

// 7. Luego, el riñón revisa todo otra vez
const R7: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const u = clamp(lt / 2.2);
  const [lx, ly] = enU(u);
  return (
    <>
    <Escena lt={lt} dur={dur} fondo={VERDE}>
      <TuboU />
      {Array.from({length: 12}).map((_, i) => {
        const [x, y] = enU(((i / 12) + lt * 0.12) % 1);
        const tp = i % 3;
        return tp === 0 ? <Gota key={i} x={x} y={y} r={18} /> : tp === 1 ? <Sal key={i} x={x} y={y} r={14} /> : <Desecho key={i} x={x} y={y} r={15} />;
      })}
      <g transform={`translate(${lx + 40} ${ly - 40}) scale(1.1)`}>
        <circle r={80} fill="rgba(255,255,255,0.35)" stroke="#24315e" strokeWidth={16} />
        <path d="M56 56 L130 130" stroke="#24315e" strokeWidth={26} strokeLinecap="round" />
      </g>
    </Escena>
      <Etiqueta t={lt} t0={0.2} texto="REVISIÓN" top={1560} color="#1d8a52" />
    </>
  );
};

// 8. y devuelve a tu sangre casi todo lo que sirve
const R8: React.FC<{lt: number; dur: number}> = ({lt, dur}) => (
  <>
    <Escena lt={lt} dur={dur} fondo={VERDE}>
    <TuboU />
    {Array.from({length: 12}).map((_, i) => {
      const [x, y] = enU(i / 12 + 0.02);
      const tp = i % 3;
      if (tp === 2) return <Desecho key={i} x={x} y={y} r={15} />;
      const sube = ease((lt - 0.2 - i * 0.08) / 0.7);
      const yy = y + (640 - y) * sube;
      return (
        <g key={i}>
          {sube > 0 && sube < 1 && <path d={`M${x} ${y} L${x} ${yy + 30}`} stroke="#1d8a52" strokeWidth={8} strokeDasharray="12 10" />}
          {tp === 0 ? <Gota x={x} y={yy} r={18} /> : <Sal x={x} y={yy} r={14} />}
        </g>
      );
    })}
  </Escena>
    <Etiqueta t={lt} t0={0.6} texto="CASI TODO VUELVE" top={1560} color="#1d8a52" />
    </>
);

// 9. De esos 180 litros, solo uno o dos se vuelven orina
const R9: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const vacia = 1 - ease((lt - 0.3) / 1.2);
  const cae = ease((lt - 1.75) / 0.4);
  const reb = lt > 2.15 ? Math.exp(-7 * (lt - 2.15)) * Math.abs(Math.sin((lt - 2.15) * 14)) * -60 : 0;
  return (
    <Escena lt={lt} dur={dur} fondo={NAVY}>
      <Brillos lt={lt} />
      <Bidon x={300} y={1050} nivel={vacia} />
      <text x={300} y={1300} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fontSize={60} fill="white">{Math.round(180 * vacia)} L</text>
      {lt > 1.75 && (
        <g transform={`translate(780 ${600 + (1100 - 600) * cae + reb})`}>
          <Bidon x={0} y={0} nivel={0.8} color="#ffd23f" h={200} />
        </g>
      )}
      <Numero texto="1 o 2 L" y={1560} lt={lt} t0={1.9} color="#ffd23f" tam={150} />
    </Escena>
  );
};

// 10. Por eso, cuando no tomas agua, tu orina se pone oscura
const R10: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const baja = ease((lt - 1.7) / 1.0);
  const tonos = ['#fff7b0', '#ffe96a', '#ffd23f', '#f2b01e', '#d98a0f', '#a8640a'];
  return (
    <>
    <Escena lt={lt} dur={dur} fondo={CALIDO}>
      {/* vaso vacío con X */}
      <path d="M200 760 L240 1180 L420 1180 L460 760 Z" fill="rgba(255,255,255,0.5)" stroke="#5c6b8a" strokeWidth={10} />
      <g opacity={clamp((lt - 0.3) / 0.2)} stroke="#e8414f" strokeWidth={22} strokeLinecap="round">
        <line x1={220} y1={820} x2={440} y2={1120} />
        <line x1={440} y1={820} x2={220} y2={1120} />
      </g>
      {/* escala de color */}
      {tonos.map((c, k) => <rect key={k} x={650} y={640 + k * 110} width={200} height={100} rx={18} fill={c} stroke="#8a6a2a" strokeWidth={4} />)}
      <path d={`M610 ${690 + baja * 550} l-60 -36 l0 72 z`} fill="#24315e" />
    </Escena>
      <Etiqueta t={lt} t0={1.8} texto="ORINA OSCURA" top={1450} color="#a8640a" />
    </>
  );
};

// 11. tu riñón está guardando cada gota
const R11: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const cierra = ease((lt - 0.7) / 0.35);
  return (
    <>
    <Escena lt={lt} dur={dur} fondo={VERDE}>
      <Rinon x={600} y={960} s={1.5} cara t={lt} />
      <Gota x={420} y={1000} r={60} />
      {/* candado */}
      <g transform={`translate(420 760) scale(${clamp((lt - 0.4) / 0.25)})`}>
        <path d={`M-45 0 L-45 ${-50 + 20 * cierra} A45 45 0 0 1 45 ${-50 + 20 * cierra} L45 ${-30 + 30 * cierra}`} stroke="#24315e" strokeWidth={18} fill="none" />
        <rect x={-70} y={0} width={140} height={110} rx={18} fill="#ffd36b" stroke="#24315e" strokeWidth={8} />
      </g>
    </Escena>
      <Etiqueta t={lt} t0={0.2} texto="AHORRA AGUA" top={1450} color="#1f7fd1" />
    </>
  );
};

// 13. ¿Qué otra parte...? Coméntalo.
const R13: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const burbuja = clamp((lt - 2.5) / 0.3);
  return (
    <AbsoluteFill style={{background: NAVY}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
        <g transform={`translate(540 960) scale(${0.95 + 0.1 * ease(lt / dur)}) translate(-540 -960)`}>
          <Cuerpo t={lt} organos={clamp(lt / 2.2)} />
          <Rinon x={475} y={930} s={0.25} flip brillo={0.6} />
          <Rinon x={605} y={930} s={0.25} brillo={0.6} />
          {Array.from({length: 4}).map((_, k) => {
            const a = clamp((lt - 0.2 - k * 0.45) / 0.3);
            const p = [[250, 380], [830, 520], [230, 900], [850, 960]][k];
            return <text key={k} x={p[0]} y={p[1]} fontSize={90 * a} fontFamily={FUENTE} fontWeight={900} fill="#ffd36b" textAnchor="middle">?</text>;
          })}
        </g>
      </svg>
      {burbuja > 0 && (
        <div style={{position: 'absolute', top: 1380, width: '100%', textAlign: 'center', transform: `scale(${0.5 + 0.5 * burbuja + 0.15 * Math.sin(burbuja * Math.PI)})`}}>
          <span style={{fontFamily: FUENTE, fontWeight: 900, fontSize: 56, color: '#0b1638', background: 'white', borderRadius: 40, padding: '18px 40px', boxShadow: '0 10px 30px rgba(0,0,0,0.4)'}}>💬 Coméntalo</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

const R12: React.FC<{lt: number; dur: number}> = (p) => (
  <AbsoluteFill>
    <E13 {...p} />
    <Etiqueta t={p.lt} t0={0.2} texto="COMPÁRTELO" top={1450} color="#2f5fd1" />
  </AbsoluteFill>
);

const ESCENAS = [R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R11, R12, R13];

export const RinonVideo: React.FC<{duracion: number; palabras: PalabraP[]}> = ({duracion, palabras}) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  while (i + 1 < CORTES.length && CORTES[i + 1] <= t) i++;
  const lt = t - CORTES[i];
  const dur = (CORTES[i + 1] ?? duracion) - CORTES[i];
  const Comp = ESCENAS[i];
  const flash = i > 0 ? 0.55 * Math.exp(-14 * lt) : 0;
  return (
    <AbsoluteFill style={{background: 'black'}}>
      <Comp lt={lt} dur={dur} />
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
      <Karaoke palabras={palabras} t={t} />
    </AbsoluteFill>
  );
};
