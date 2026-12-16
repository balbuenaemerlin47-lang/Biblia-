// Video "hígado" en estilo plano: una escena por frase, corte en cada frase.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from './Reel';
import {Karaoke, clamp, ease, azar, type PalabraP} from './Plano';
import {Etiqueta, PersonaFrente, Cuerpo, FUENTE, CAMISA} from './Coagulo';

const W = 1080;
const H = 1920;

// inicio de cada escena (s), según las pausas de la voz
const CORTES = [0, 3.3, 6.75, 8.55, 10.4, 11.5, 12.6, 14.8, 17.57, 19.76, 22.55, 25.2, 26.65, 28.6];

export const NAVY = 'radial-gradient(circle at 50% 48%, #1b2f6e 0%, #0b1638 60%, #050a1d 100%)';
export const CALIDO = 'radial-gradient(circle at 50% 45%, #ffe9d2 0%, #ffcaa0 70%, #eaa27a 100%)';
export const VERDE = 'radial-gradient(circle at 50% 45%, #e3fbef 0%, #aeeccb 70%, #6cc996 100%)';
export const ROSA = 'radial-gradient(circle at 50% 45%, #ffe6ea 0%, #ffb9c6 70%, #e88aa0 100%)';

// ---------- Hígado plano ----------
// keep: fracción visible desde la derecha (1 = entero). Ancho 540, centrado en (0,0).
const HIGADO = 'M-270 -40 C-260 -135 -80 -155 60 -135 C175 -120 270 -95 280 -42 C285 0 228 32 125 72 C42 104 -62 134 -155 114 C-238 98 -280 30 -270 -40 Z';
let idH = 0;
const Higado: React.FC<{x: number; y: number; s: number; keep?: number; brillo?: number; vesicula?: boolean}> = ({x, y, s, keep = 1, brillo = 0, vesicula = true}) => {
  const id = `clipH${x | 0}${y | 0}${(keep * 100) | 0}${idH++ % 1}`;
  const xCorte = 280 - 560 * keep;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs>
        <clipPath id={id}>
          <rect x={xCorte} y={-200} width={600} height={400} />
        </clipPath>
      </defs>
      {brillo > 0 && <path d={HIGADO} fill="#ff7a4d" opacity={0.6 * brillo} transform="scale(1.12)" style={{filter: 'blur(22px)'}} />}
      <g clipPath={`url(#${id})`}>
        <path d={HIGADO} fill="rgba(60,10,0,0.3)" transform="translate(0 14)" />
        <path d={HIGADO} fill="#a8432e" />
        <path d="M-250 -45 C-240 -120 -90 -138 40 -122 C20 -40 0 40 -30 120 C-90 128 -150 118 -200 95 C-250 70 -262 20 -250 -45 Z" fill="#bd5538" />
        <path d="M40 -125 C30 -40 10 40 -25 118" stroke="#7d2a1b" strokeWidth={6} fill="none" strokeLinecap="round" />
        <ellipse cx={-120} cy={-75} rx={90} ry={22} fill="rgba(255,200,170,0.35)" transform="rotate(-8 -120 -75)" />
        {vesicula && <ellipse cx={-40} cy={108} rx={26} ry={40} fill="#3fae5a" transform="rotate(20 -40 108)" />}
      </g>
      {keep < 1 && <line x1={xCorte} y1={-150} x2={xCorte} y2={150} stroke="#ffe9a8" strokeWidth={5} strokeDasharray="14 10" opacity={0.7} />}
    </g>
  );
};

// ---------- marco de cada escena: fondo + empujón de cámara ----------
export const Escena: React.FC<{lt: number; dur: number; fondo: string; children: React.ReactNode; zoom?: number}> = ({lt, dur, fondo, children, zoom = 0.1}) => {
  const z = 1 + zoom * ease(lt / dur) + 0.12 * Math.exp(-10 * lt);
  return (
    <AbsoluteFill style={{background: fondo}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
        <g transform={`translate(540 980) scale(${z}) translate(-540 -980)`}>{children}</g>
      </svg>
    </AbsoluteFill>
  );
};

export const Numero: React.FC<{texto: string; y: number; lt: number; t0?: number; color?: string; tam?: number}> = ({texto, y, lt, t0 = 0, color = 'white', tam = 150}) => {
  const u = clamp((lt - t0) / 0.3);
  if (u <= 0) return null;
  return (
    <text x={540} y={y} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fontSize={tam} fill={color} stroke="#0b1638" strokeWidth={10} paintOrder="stroke" transform={`translate(540 ${y}) scale(${0.6 + 0.4 * u + 0.15 * Math.sin(u * Math.PI)}) translate(-540 ${-y})`}>
      {texto}
    </text>
  );
};

export const Brillos: React.FC<{lt: number; n?: number; color?: string}> = ({lt, n = 24, color = '#8fb5ff'}) => (
  <>
    {Array.from({length: n}).map((_, i) => (
      <circle key={i} cx={azar(i) * W} cy={(azar(i + 40) * H - lt * 40 * (0.5 + azar(i)) + H) % H} r={2 + azar(i + 9) * 4} fill={color} opacity={0.35} />
    ))}
  </>
);

// 1. ¿Sabías que tu hígado es el único órgano que puede volver a crecer?
const E1: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const ap = clamp(lt / 0.45);
  const s = 1.05 * (ap < 1 ? ease(ap) * (1 + 0.2 * Math.sin(ap * Math.PI)) : 1);
  const crece = 1 + 0.06 * Math.sin(lt * 5);
  return (
    <Escena lt={lt} dur={dur} fondo={NAVY}>
      <Brillos lt={lt} />
      <g transform={`rotate(${lt * 120} 540 980)`} opacity={clamp((lt - 0.5) / 0.3)}>
        <path d="M540 630 A350 350 0 1 1 200 900" stroke="#3dff9c" strokeWidth={16} fill="none" strokeLinecap="round" strokeDasharray="40 26" />
        <path d="M200 900 l-30 -55 l75 10 z" fill="#3dff9c" transform="rotate(20 200 900)" />
      </g>
      <Higado x={540} y={980} s={s * crece} brillo={0.6 + 0.4 * Math.sin(lt * 5)} />
      <Numero texto="↻" y={1480} lt={lt} t0={1.4} color="#3dff9c" tam={130} />
    </Escena>
  );
};

// 2. Está aquí, debajo de tus costillas, del lado derecho.
const E2: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const z = 1 + 0.9 * ease((lt - 0.9) / 1.6);
  const costillas = clamp((lt - 0.9) / 0.4);
  return (
    <AbsoluteFill style={{background: NAVY}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
        <g transform={`translate(540 960) scale(${z}) translate(${-540 + 35 * ease((lt - 0.9) / 1.6)} ${-960 + 80 * ease((lt - 0.9) / 1.6)})`}>
          <Cuerpo t={lt} />
          {/* costillas */}
          <g stroke="#e8f4ff" strokeWidth={9} fill="none" opacity={0.85 * costillas} strokeLinecap="round">
            {[0, 1, 2, 3, 4].map((k) => (
              <g key={k}>
                <path d={`M535 ${560 + k * 52} Q${455 - k * 4} ${555 + k * 52} ${420 - k * 2} ${625 + k * 58}`} />
                <path d={`M545 ${560 + k * 52} Q${625 + k * 4} ${555 + k * 52} ${660 + k * 2} ${625 + k * 58}`} />
              </g>
            ))}
          </g>
          {/* el hígado: lado derecho de la persona = izquierda de la pantalla */}
          <Higado x={505} y={880} s={0.36} brillo={0.5 + 0.5 * Math.sin(lt * 7)} vesicula={false} />
          {lt > 2.4 && (
            <g opacity={clamp((lt - 2.4) / 0.25)}>
              <path d={`M300 ${700} L410 ${830}`} stroke="#ffd36b" strokeWidth={10} strokeLinecap="round" />
              <path d="M410 830 l-40 -6 l26 -30 z" fill="#ffd36b" />
            </g>
          )}
        </g>
      </svg>
      <Etiqueta t={lt} t0={2.4} texto="Lado derecho" top={1450} color="#a8432e" />
    </AbsoluteFill>
  );
};

// 3. Pesa casi un kilo y medio
const E3: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const cae = ease(lt / 0.45);
  const rebote = lt > 0.45 ? Math.exp(-8 * (lt - 0.45)) * Math.sin((lt - 0.45) * 30) * 14 : 0;
  const hy = -300 + (840 - -300) * cae + rebote;
  const kg = (1.5 * ease((lt - 0.4) / 0.9)).toFixed(1).replace('.', ',');
  return (
    <Escena lt={lt} dur={dur} fondo={CALIDO}>
      <rect x={-500} y={1330} width={2100} height={900} fill="#d48c63" />
      {/* balanza */}
      <rect x={330} y={1000 + rebote} width={420} height={30} rx={14} fill="#5c6b8a" />
      <rect x={515} y={1030} width={50} height={130} fill="#4a5672" />
      <rect x={380} y={1150} width={320} height={190} rx={30} fill="#3c4766" />
      <rect x={420} y={1185} width={240} height={110} rx={16} fill="#c8ffe0" />
      <text x={540} y={1268} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fontSize={74} fill="#14432c">{kg}</text>
      <Higado x={540} y={hy} s={0.7} />
      <Numero texto="1,5 kg" y={1560} lt={lt} t0={0.9} color="#ffd36b" />
    </Escena>
  );
};

// 4. y hace más de quinientos trabajos
const E4: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const n = Math.round(500 * ease(lt / 1.1));
  const iconos = ['🩸', '⚡', '💧', '🛡️', '🧪', '🍬', '🔥', '♻️'];
  return (
    <Escena lt={lt} dur={dur} fondo={NAVY}>
      <Brillos lt={lt} />
      <Higado x={540} y={1060} s={0.75} brillo={0.4} />
      {iconos.map((ic, k) => {
        const a = (k / iconos.length) * Math.PI * 2 + lt * 0.8;
        const ap = clamp((lt - k * 0.1) / 0.25);
        return (
          <text key={k} x={540 + Math.cos(a) * 380} y={1060 + Math.sin(a) * 330 + 25} fontSize={80 * ap} textAnchor="middle">{ic}</text>
        );
      })}
      <Numero texto={`${n}${n >= 500 ? '+' : ''}`} y={1560} lt={lt} color="#ffd36b" tam={190} />
    </Escena>
  );
};

// 5. limpia tu sangre
const E5: React.FC<{lt: number; dur: number}> = ({lt, dur}) => (
  <Escena lt={lt} dur={dur} fondo={ROSA}>
    <rect x={-200} y={950} width={1480} height={70} rx={35} fill="#7a1d2a" opacity={0.35} />
    {Array.from({length: 18}).map((_, i) => {
      const x = ((azar(i) * 1400 + lt * 420) % 1400) - 180;
      const limpio = x > 540;
      const y = 985 + Math.sin(i * 3 + lt * 4) * 18;
      return limpio ? (
        <g key={i}>
          <circle cx={x} cy={y} r={24} fill="#e5323f" />
          <circle cx={x} cy={y} r={14} fill="#c41d2c" />
        </g>
      ) : (
        <circle key={i} cx={x} cy={y} r={22} fill="#5b4a5e" stroke="#2d2230" strokeWidth={4} />
      );
    })}
    <Higado x={540} y={985} s={0.62} brillo={0.3} />
    <Numero texto="✓" y={1450} lt={lt} t0={0.5} color="#3dff9c" tam={140} />
  </Escena>
);

// 6. guarda energía
const E6: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const carga = ease(lt / 0.9);
  return (
    <Escena lt={lt} dur={dur} fondo={NAVY}>
      <Brillos lt={lt} color="#ffd36b" />
      <Higado x={540} y={1000} s={0.9} brillo={0.3} />
      <rect x={430} y={900} width={200} height={110} rx={18} fill="#0b1638" stroke="white" strokeWidth={10} />
      <rect x={632} y={930} width={20} height={50} rx={5} fill="white" />
      <rect x={445} y={915} width={170 * carga} height={80} rx={8} fill={carga > 0.95 ? '#3dff9c' : '#ffd36b'} />
      <text x={530} y={985} textAnchor="middle" fontSize={64} opacity={clamp((lt - 0.6) / 0.2)}>⚡</text>
    </Escena>
  );
};

// 7. y fabrica la bilis para digerir la grasa
const E7: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const grasas: Array<[number, number, number]> = [[400, 1100, 90], [680, 1060, 80], [540, 1260, 75]];
  return (
    <Escena lt={lt} dur={dur} fondo={CALIDO}>
      <Higado x={540} y={640} s={0.55} />
      {grasas.map(([gx, gy, gr], k) => {
        const tg = 0.55 + k * 0.25; // llega la gota
        const caida = ease((lt - 0.1 - k * 0.25) / 0.45);
        const roto = clamp((lt - tg) / 0.5);
        return (
          <g key={k}>
            {roto <= 0 ? (
              <circle cx={gx} cy={gy} r={gr} fill="#ffd84a" stroke="#e6b400" strokeWidth={6} />
            ) : (
              Array.from({length: 7}).map((_, j) => {
                const a = (j / 7) * Math.PI * 2;
                return <circle key={j} cx={gx + Math.cos(a) * gr * 1.4 * roto} cy={gy + Math.sin(a) * gr * 1.4 * roto} r={gr * 0.32} fill="#ffd84a" stroke="#e6b400" strokeWidth={4} opacity={1 - 0.3 * roto} />;
              })
            )}
            {roto <= 0 && <path d={`M${gx} ${700 + (gy - gr - 700) * caida - 70} q-30 55 0 70 q30 -15 0 -70 z`} fill="#3fae5a" />}
          </g>
        );
      })}
      <Numero texto="Bilis" y={1500} lt={lt} t0={0.2} color="#3fae5a" tam={100} />
    </Escena>
  );
};

// 8. Si un cirujano te quita hasta el 70% de tu hígado
const E8: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const linea = clamp((lt - 0.2) / 0.5);
  const sale = ease((lt - 0.9) / 0.9);
  const xc = 540 + 0.95 * (280 - 560 * 0.3);
  const pct = Math.round(70 * ease((lt - 0.9) / 0.9));
  return (
    <Escena lt={lt} dur={dur} fondo={NAVY}>
      <Brillos lt={lt} />
      {/* parte que se queda (30 %) */}
      <Higado x={540} y={980} s={0.95} keep={0.3} />
      {/* parte que se va (70 %) */}
      <g transform={`translate(${-500 * sale} ${120 * sale})`} opacity={1 - sale}>
        <g>
          <defs>
            <clipPath id="sevaH">
              <rect x={0} y={0} width={xc} height={H} />
            </clipPath>
          </defs>
          <g clipPath="url(#sevaH)">
            <Higado x={540} y={980} s={0.95} />
          </g>
        </g>
      </g>
      <line x1={xc} y1={980 - 170 - 0} x2={xc} y2={980 - 170 + 340 * linea} stroke="#ffe9a8" strokeWidth={8} strokeDasharray="20 14" />
      {pct > 0 && <Numero texto={`-${pct}%`} y={1500} lt={lt} t0={0.9} color="#ff5a6a" tam={170} />}
    </Escena>
  );
};

// 9. las células que quedan empiezan a multiplicarse
const E9: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const pos = (i: number): [number, number] => {
    if (i === 0) return [540, 980];
    const a = i * 2.399;
    const r = 88 * Math.sqrt(i);
    return [540 + Math.cos(a) * r, 980 + Math.sin(a) * r];
  };
  const N = 32;
  return (
    <Escena lt={lt} dur={dur} fondo={ROSA} zoom={-0.15}>
      {Array.from({length: N}).map((_, i) => {
        const g = i === 0 ? 0 : Math.floor(Math.log2(i)) + 1;
        const tAp = g * 0.36;
        const u = ease((lt - tAp) / 0.3);
        if (u <= 0) return null;
        const padre = i === 0 ? 0 : i - Math.pow(2, g - 1);
        const [px, py] = pos(padre);
        const [x, y] = pos(i);
        const cx = px + (x - px) * u;
        const cy = py + (y - py) * u;
        const r = 58 * (0.7 + 0.3 * u);
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill="#d9826a" stroke="#a8432e" strokeWidth={6} />
            <circle cx={cx + 8} cy={cy - 6} r={r * 0.34} fill="#7d2a1b" />
            <circle cx={cx - r * 0.35} cy={cy - r * 0.4} r={r * 0.15} fill="rgba(255,230,220,0.6)" />
          </g>
        );
      })}
      <Numero texto="×2  ×4  ×8" y={1520} lt={lt} t0={0.4} color="white" tam={90} />
    </Escena>
  );
};

// 10. y en pocas semanas vuelve a crecer casi a su tamaño normal
const E10: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const k = 0.3 + 0.68 * ease((lt - 0.2) / 2.2);
  const semana = Math.min(6, 1 + Math.floor(clamp((lt - 0.2) / 2.2) * 6));
  return (
    <Escena lt={lt} dur={dur} fondo={VERDE}>
      <Higado x={540} y={1050} s={0.95} keep={k} brillo={0.3} />
      {/* calendario */}
      <g transform="translate(540 600)">
        <rect x={-150} y={-120} width={300} height={250} rx={26} fill="white" stroke="#1d8a52" strokeWidth={10} />
        <rect x={-150} y={-120} width={300} height={70} rx={26} fill="#1d8a52" />
        <text x={0} y={-68} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fontSize={40} fill="white">SEMANA</text>
        <text x={0} y={80} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fontSize={120} fill="#14432c">{semana}</text>
      </g>
    </Escena>
  );
};

// 11. Por eso una persona viva puede donar una parte de su hígado
const E11: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const vuela = ease((lt - 0.7) / 1.2);
  const x = 290 + (790 - 290) * vuela;
  const y = 1150 - Math.sin(vuela * Math.PI) * 330;
  return (
    <Escena lt={lt} dur={dur} fondo="linear-gradient(180deg,#dfe9ff 0%,#b9cdfb 100%)">
      <rect x={-500} y={1400} width={2100} height={900} fill="#93abe6" />
      <PersonaFrente x={290} y={1100} camisa="#e8414f" pelo="#2a1c14" t={lt} />
      <PersonaFrente x={790} y={1100} camisa={CAMISA} pelo="#5a3a22" t={lt} />
      <Higado x={290} y={1170} s={0.32} keep={1 - 0.5 * clamp((lt - 0.7) / 0.1)} vesicula={false} />
      <path d={`M310 1100 Q540 760 770 1100`} stroke="#a8432e" strokeWidth={7} strokeDasharray="18 16" fill="none" opacity={0.5} />
      <Higado x={x} y={y} s={0.32} keep={0.5} vesicula={false} brillo={0.6} />
      <text x={540} y={760} textAnchor="middle" fontSize={110} opacity={clamp((lt - 1.9) / 0.3)}>❤️</text>
    </Escena>
  );
};

// 12. y a los dos les vuelve a crecer
const E12: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const k = 0.5 + 0.5 * ease(lt / 1.0);
  const ok = clamp((lt - 0.9) / 0.25);
  return (
    <Escena lt={lt} dur={dur} fondo={VERDE}>
      <Higado x={290} y={1000} s={0.78} keep={k} brillo={0.4} vesicula={false} />
      <Higado x={790} y={1000} s={0.78} keep={k} brillo={0.4} vesicula={false} />
      {[290, 790].map((x) => (
        <g key={x} transform={`translate(${x} 790) scale(${ok})`}>
          <circle r={60} fill="#1d8a52" />
          <path d="M-28 0 l18 20 l36 -40" stroke="white" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </Escena>
  );
};

// 13. Compártelo con alguien que no lo sabía
export const E13: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const vuelo = ease((lt - 0.3) / 1.1);
  const ax = 290 + 500 * vuelo;
  const ay = 820 - Math.sin(vuelo * Math.PI) * 260;
  const icono = clamp(lt / 0.3);
  return (
    <Escena lt={lt} dur={dur} fondo="linear-gradient(180deg,#dfe9ff 0%,#b9cdfb 100%)">
      <rect x={-500} y={1400} width={2100} height={900} fill="#93abe6" />
      <PersonaFrente x={290} y={1100} camisa="#e8414f" pelo="#2a1c14" t={lt} />
      <PersonaFrente x={790} y={1100} camisa={CAMISA} pelo="#5a3a22" t={lt} />
      <rect x={340} y={1140} width={70} height={120} rx={14} fill="#1a1a1a" />
      <rect x={348} y={1152} width={54} height={92} rx={8} fill="#6fb2ff" />
      <text x={850} y={890} fontSize={90} textAnchor="middle" fontFamily={FUENTE} fontWeight={900} fill="#2f5fd1" opacity={clamp((lt - 1.3) / 0.2)}>?</text>
      <g transform={`translate(${ax} ${ay}) scale(${icono * (1 + 0.15 * Math.sin(lt * 6))})`}>
        <circle r={70} fill="#2f5fd1" />
        <path d="M-22 18 L-22 -5 Q-22 -22 0 -22 L18 -22 L18 -38 L44 -12 L18 14 L18 -2 L2 -2 Q-6 -2 -6 6 L-6 18 Z" fill="white" />
      </g>
    </Escena>
  );
};

// 14. ¿Qué otra parte de tu cuerpo quieres que expliquemos? Coméntalo.
const E14: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const burbuja = clamp((lt - 2.55) / 0.3);
  return (
    <AbsoluteFill style={{background: NAVY}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
        <g transform={`translate(540 960) scale(${0.95 + 0.1 * ease(lt / dur)}) translate(-540 -960)`}>
          <Cuerpo t={lt} organos={clamp(lt / 2.2)} />
          <Higado x={505} y={880} s={0.36} brillo={0.6} vesicula={false} />
          {Array.from({length: 4}).map((_, k) => {
            const a = clamp((lt - 0.2 - k * 0.45) / 0.3);
            const p = [[250, 380], [830, 520], [230, 900], [850, 960]][k];
            return (
              <text key={k} x={p[0]} y={p[1]} fontSize={90 * a} fontFamily={FUENTE} fontWeight={900} fill="#ffd36b" textAnchor="middle">?</text>
            );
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

const ESCENAS = [E1, E2, E3, E4, E5, E6, E7, E8, E9, E10, E11, E12, E13, E14];

export const HigadoVideo: React.FC<{duracion: number; palabras: PalabraP[]}> = ({duracion, palabras}) => {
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
