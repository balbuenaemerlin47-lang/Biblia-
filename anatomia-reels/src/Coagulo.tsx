// Video "coágulo" en estilo plano: 6 tomas (A..F), una toma continua por lugar, corte al cambiar de lugar.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from './Reel';
import {Globulo, Plaqueta, Karaoke, clamp, ease, azar, type PalabraP} from './Plano';

const W = 1080;
const H = 1920;
export const FUENTE = "'Mont', 'Montserrat', sans-serif";

// cortes (segundos) según la voz
const T = {A: 0, B: 6.0, C: 20.4, D: 26.7, E: 29.65, F: 33.3};

// interpolación por claves [[t, valor], ...] con suavizado
export const kf = (t: number, claves: Array<[number, number]>) => {
  if (t <= claves[0][0]) return claves[0][1];
  for (let i = 0; i < claves.length - 1; i++) {
    const [t0, v0] = claves[i];
    const [t1, v1] = claves[i + 1];
    if (t <= t1) return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
  }
  return claves[claves.length - 1][1];
};

// cámara: pone el punto (x,y) del mundo en el centro de la pantalla, con zoom z
export const Camara: React.FC<{x: number; y: number; z: number; children: React.ReactNode; sacudir?: number}> = ({x, y, z, children, sacudir = 0}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
    <g transform={`translate(${540 + sacudir} ${960}) scale(${z}) translate(${-x} ${-y})`}>{children}</g>
  </svg>
);

export const Etiqueta: React.FC<{t: number; t0: number; texto: string; top: number; color?: string}> = ({t, t0, texto, top, color = '#1d2f6b'}) => {
  if (t < t0) return null;
  const u = ease((t - t0) / 0.3);
  return (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', opacity: u, transform: `scale(${0.6 + 0.4 * u + 0.1 * Math.sin(u * Math.PI)})`}}>
      <span style={{fontFamily: FUENTE, fontWeight: 900, fontSize: 50, color: 'white', background: color, border: '4px solid rgba(255,255,255,0.85)', borderRadius: 50, padding: '12px 34px', boxShadow: '0 8px 24px rgba(0,0,0,0.35)'}}>{texto}</span>
    </div>
  );
};

// ---------- Personaje plano (de lado, sentado) ----------
export const PIEL = '#f1c09a';
export const CAMISA = '#2f7de1';
const PANTALON = '#24315e';
const PersonaSentada: React.FC<{t: number; brillo: number}> = ({t, brillo}) => {
  const resp = Math.sin(t * 2.2) * 4;
  return (
    <g>
      {/* silla */}
      <rect x={330} y={1110} width={330} height={34} rx={14} fill="#8a5a3c" />
      <rect x={320} y={760} width={34} height={384} rx={14} fill="#7a4d31" />
      <rect x={350} y={1140} width={26} height={300} fill="#6b4029" />
      <rect x={620} y={1140} width={26} height={300} fill="#6b4029" />
      {/* torso */}
      <rect x={370} y={800 + resp} width={150} height={310} rx={60} fill={CAMISA} />
      {/* cabeza */}
      <circle cx={455} cy={700 + resp} r={88} fill={PIEL} />
      <path d={`M370 ${690 + resp} Q380 ${590 + resp} 470 ${600 + resp} Q545 ${610 + resp} 540 ${670 + resp} Q480 ${640 + resp} 420 ${660 + resp} Z`} fill="#3b2a20" />
      <circle cx={505} cy={700 + resp} r={9} fill="#2a1c14" />
      <path d={`M515 ${745 + resp} Q500 ${755 + resp} 485 ${748 + resp}`} stroke="#9b4a3a" strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* muslo y pierna */}
      <rect x={400} y={1035} width={320} height={95} rx={46} fill={PANTALON} />
      <rect x={640} y={1050} width={88} height={360} rx={42} fill={PANTALON} />
      {/* pantorrilla visible con vena */}
      <rect x={648} y={1180} width={72} height={220} rx={34} fill={PIEL} />
      <path d="M684 1190 Q672 1250 690 1300 Q702 1345 682 1395" stroke="#3d6fd1" strokeWidth={9} fill="none" strokeLinecap="round" />
      {/* brillo rojo de alerta en la pantorrilla */}
      <circle cx={684} cy={1290} r={90 + 20 * Math.sin(t * 6)} fill="#ff2a3a" opacity={0.45 * brillo} style={{filter: 'blur(18px)'}} />
      <path d="M684 1190 Q672 1250 690 1300 Q702 1345 682 1395" stroke="#ff3344" strokeWidth={10} fill="none" strokeLinecap="round" opacity={brillo} />
      {/* zapato */}
      <path d="M640 1400 h105 q45 0 45 38 v12 h-150 z" fill="#1a1a1a" />
      {/* brazo */}
      <rect x={430} y={830 + resp} width={70} height={230} rx={34} fill={CAMISA} transform={`rotate(-40 465 ${850 + resp})`} />
      <circle cx={610} cy={985 + resp} r={30} fill={PIEL} />
    </g>
  );
};

const Reloj: React.FC<{x: number; y: number; t: number; vel: number}> = ({x, y, t, vel}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={105} fill="white" stroke="#24315e" strokeWidth={14} />
    {Array.from({length: 12}).map((_, k) => (
      <line key={k} x1={0} y1={-82} x2={0} y2={-70} stroke="#24315e" strokeWidth={6} transform={`rotate(${k * 30})`} />
    ))}
    <line x1={0} y1={0} x2={0} y2={-70} stroke="#24315e" strokeWidth={9} strokeLinecap="round" transform={`rotate(${t * vel * 360})`} />
    <line x1={0} y1={0} x2={0} y2={-48} stroke="#e8414f" strokeWidth={11} strokeLinecap="round" transform={`rotate(${t * vel * 30})`} />
    <circle r={10} fill="#24315e" />
  </g>
);

// ---------- TOMA A: la persona sentada, la cámara entra a la pierna ----------
const TomaA: React.FC<{t: number}> = ({t}) => {
  const brillo = ease((t - 1.3) / 0.5);
  const reloj = clamp((t - 3.9) / 0.3);
  const cx = kf(t, [[0, 540], [3.5, 560], [4.6, 600], [6.0, 684]]);
  const cy = kf(t, [[0, 1000], [3.5, 1040], [4.6, 1080], [6.0, 1290]]);
  const z = kf(t, [[0, 0.95], [1.3, 1.0], [3.5, 1.12], [4.6, 1.05], [6.0, 9]]);
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#ffe3c7 0%,#ffc79e 70%,#e9a47c 100%)'}}>
      <Camara x={cx} y={cy} z={z}>
        <rect x={-2000} y={1440} width={5000} height={2000} fill="#d48c63" />
        <rect x={-2000} y={1440} width={5000} height={14} fill="#c07a52" />
        <PersonaSentada t={t} brillo={brillo} />
        {reloj > 0 && (
          <g transform={`translate(850 820) scale(${reloj * (1 + 0.15 * Math.sin(clamp((t - 3.9) / 0.35) * Math.PI))}) translate(-850 -820)`}>
            <Reloj x={850} y={820} t={t - 3.9} vel={1.4} />
          </g>
        )}
      </Camara>
      {/* destello al entrar a la vena */}
      <AbsoluteFill style={{background: '#9b0f1e', opacity: ease((t - 5.5) / 0.5)}} />
    </AbsoluteFill>
  );
};

// ---------- TOMA B: dentro de la vena (una sola toma) ----------
const CX = 540;
const CY = 1000;
const velB = (t: number) => kf(t, [[6.0, 1], [8.6, 0.22], [18.3, 0.18], [19.0, 0.9]]);

const TomaB: React.FC<{t: number; frame: number; fps: number}> = ({t, frame, fps}) => {
  const recorrido = useMemo(() => {
    const arr: number[] = [];
    let s = 0;
    for (let f = 0; f <= 40 * 30; f++) {
      s += velB(f / 30) / 30;
      arr.push(s);
    }
    return arr;
  }, []);
  const s = recorrido[Math.min(frame, recorrido.length - 1)] - recorrido[Math.round(T.B * fps)];

  // cámara de la toma: zoom a plaquetas, luego atrás, golpe en el coágulo, luego el coágulo sale disparado
  const z = kf(t, [[6.0, 1.25], [6.6, 1.05], [9.2, 1.08], [10.6, 1.55], [12.4, 1.5], [13.6, 1.12], [16.3, 1.15], [16.5, 1.32], [18.3, 1.25]]);
  const golpe = t > 16.36 ? 0.12 * Math.exp(-9 * (t - 16.36)) : 0;

  // glóbulos que vienen hacia la cámara
  const flujo = Array.from({length: 46}).map((_, i) => {
    const ang = azar(i) * Math.PI * 2;
    const lado = 0.25 + azar(i + 50) * 0.75;
    const fase = (azar(i + 99) + s * 0.55) % 1;
    const zz = Math.pow(fase, 2.2);
    const dist = 30 + zz * 900 * lado;
    return {i, x: CX + Math.cos(ang) * dist, y: CY + Math.sin(ang) * dist * 1.1, r: 10 + zz * 120, rot: azar(i + 7) * 360 + s * (80 + azar(i) * 100), op: clamp(fase * 6) * clamp((1 - fase) * 8), zz};
  }).sort((a, b) => a.zz - b.zz);

  // plaquetas: llegan 9.2, se activan 10.2 (espinas), se juntan 12.4
  const plaq = Array.from({length: 12}).map((_, i) => {
    const a = i * 0.523 + 0.3;
    const llega = ease((t - 9.2 - i * 0.07) / 0.8);
    const junta = ease((t - 12.4 - i * 0.05) / 1.2);
    const r0 = 330 + azar(i + 3) * 120;
    const r1 = 150 + azar(i + 5) * 50;
    const rr = r0 + (r1 - r0) * junta;
    const ox = CX + Math.cos(a) * 1100;
    const oy = CY + Math.sin(a) * 1100;
    const tx = CX + Math.cos(a + 0.2 * Math.sin(t)) * rr;
    const ty = CY + Math.sin(a + 0.2 * Math.sin(t)) * rr * 0.9;
    return {x: ox + (tx - ox) * llega, y: oy + (ty - oy) * llega, act: ease((t - 10.1 - i * 0.06) / 0.6), rot: t * 25 + i * 40, vis: llega > 0};
  });

  // glóbulos atrapados (13.0 -> 15.8)
  const atrapados = Array.from({length: 30}).map((_, i) => {
    const a = i * 2.399;
    const rr = 25 * Math.sqrt(i + 1);
    const llega = ease((t - 13.0 - i * 0.08) / 0.8);
    const ox = CX + Math.cos(a) * 950;
    const oy = CY + Math.sin(a) * 1150;
    const tx = CX + Math.cos(a) * rr * 1.15;
    const ty = CY + Math.sin(a) * rr;
    return {x: ox + (tx - ox) * llega, y: oy + (ty - oy) * llega, vis: llega > 0, rot: a * 57 + i * 13};
  });
  const fibrina = ease((t - 16.36) / 0.9);

  // 18.3: el coágulo tiembla y se suelta: sale disparado hacia arriba (sigue el flujo)
  const tiembla = t > 18.3 && t < 19.0 ? Math.sin(t * 70) * 10 : 0;
  const vuela = ease((t - 19.0) / 1.4);
  const dx = tiembla;
  const dy = -vuela * 1500;
  const esc = 1 - 0.55 * vuela;

  const anillos = 9;
  return (
    <AbsoluteFill style={{background: '#3a0008'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', transform: `scale(${z + golpe})`, transformOrigin: `${CX}px ${CY}px`}}>
        <defs>
          <radialGradient id="vena" cx="50%" cy="52%" r="60%">
            <stop offset="0%" stopColor="#3a0008" />
            <stop offset="35%" stopColor="#8e0f1c" />
            <stop offset="75%" stopColor="#c9303b" />
            <stop offset="100%" stopColor="#e2545a" />
          </radialGradient>
        </defs>
        <rect x={-300} y={-300} width={W + 600} height={H + 600} fill="url(#vena)" />
        {Array.from({length: anillos}).map((_, i) => {
          const fase = (i + s * 1.2) % anillos;
          const r = 40 * Math.pow(1.55, fase);
          const op = clamp(fase / 2) * clamp((anillos - fase) / 2);
          return <circle key={i} cx={CX} cy={CY} r={r} fill="none" stroke="#5e0712" strokeOpacity={0.35 * op} strokeWidth={6 + r * 0.035} />;
        })}
        {flujo.map((g) => (
          <Globulo key={g.i} x={g.x} y={g.y} r={g.r} rot={g.rot} op={g.op * (1 - 0.55 * ease((t - 14) / 1.5) * (1 - vuela))} tono={g.i % 3 === 0 ? 1 : 0} />
        ))}
        <g transform={`translate(${dx} ${dy}) translate(${CX} ${CY}) scale(${esc}) translate(${-CX} ${-CY})`}>
          {plaq.map((p, i) => p.vis && <Plaqueta key={'p' + i} x={p.x} y={p.y} r={26} act={p.act} rot={p.rot} />)}
          {atrapados.map((c, i) => c.vis && <Globulo key={'c' + i} x={c.x} y={c.y} r={44} rot={c.rot} tono={1} />)}
          {fibrina > 0 &&
            Array.from({length: 8}).map((_, k) => {
              const a = k * 0.8;
              const x1 = CX + Math.cos(a) * 240;
              const y1 = CY + Math.sin(a) * 215;
              const x2 = CX - Math.cos(a + 0.4) * 240;
              const y2 = CY - Math.sin(a + 0.4) * 215;
              return <path key={'f' + k} d={`M${x1} ${y1} Q${CX + Math.sin(k) * 90} ${CY + Math.cos(k) * 90} ${x2} ${y2}`} stroke="#fff4d6" strokeWidth={8} strokeLinecap="round" fill="none" strokeDasharray={700} strokeDashoffset={700 * (1 - fibrina)} opacity={0.9} />;
            })}
        </g>
      </svg>
      {t < 12.4 && <Etiqueta t={t} t0={9.3} texto="Plaquetas" top={1450} color="#a07800" />}
      {t > 16.4 && t < 18.4 && <Etiqueta t={t} t0={16.45} texto="Coágulo" top={1450} />}
      {t > 18.5 && <Etiqueta t={t} t0={18.55} texto="¡Se suelta!" top={1450} color="#c0182a" />}
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 52%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.35) 100%)'}} />
    </AbsoluteFill>
  );
};

// ---------- Cuerpo de frente (silueta azul brillante) ----------
// camino de la vena: pantorrilla izquierda -> muslo -> abdomen -> corazón -> pulmón
const RUTA: Array<[number, number]> = [
  [455, 1640], [462, 1500], [470, 1360], [490, 1220], [515, 1100], [530, 960], [540, 820], [560, 700], [600, 640],
];
const enRuta = (u: number): [number, number] => {
  const largos: number[] = [0];
  for (let i = 1; i < RUTA.length; i++) largos.push(largos[i - 1] + Math.hypot(RUTA[i][0] - RUTA[i - 1][0], RUTA[i][1] - RUTA[i - 1][1]));
  const L = largos[largos.length - 1] * clamp(u);
  for (let i = 1; i < RUTA.length; i++) {
    if (L <= largos[i]) {
      const k = (L - largos[i - 1]) / (largos[i] - largos[i - 1]);
      return [RUTA[i - 1][0] + (RUTA[i][0] - RUTA[i - 1][0]) * k, RUTA[i - 1][1] + (RUTA[i][1] - RUTA[i - 1][1]) * k];
    }
  }
  return RUTA[RUTA.length - 1];
};

export const Cuerpo: React.FC<{t: number; rojo?: number; organos?: number}> = ({t, rojo = 0, organos = 0}) => {
  const cuerpo = '#8fd3ff';
  const borde = '#d9f2ff';
  const pul = rojo > 0 ? `rgb(${255},${Math.round(150 - 110 * rojo)},${Math.round(170 - 130 * rojo)})` : '#ff9db0';
  const brilla = (k: number) => clamp(organos * 5 - k);
  return (
    <g>
      <g fill={cuerpo} fillOpacity={0.35} stroke={borde} strokeWidth={5}>
        <circle cx={540} cy={330} r={105} />
        <rect x={505} y={420} width={70} height={60} />
        <path d="M400 480 Q540 450 680 480 Q720 700 690 960 Q640 1030 540 1040 Q440 1030 390 960 Q360 700 400 480 Z" />
        <rect x={300} y={490} width={90} height={520} rx={45} transform="rotate(8 345 490)" />
        <rect x={690} y={490} width={90} height={520} rx={45} transform="rotate(-8 735 490)" />
        <rect x={415} y={1010} width={110} height={700} rx={55} />
        <rect x={555} y={1010} width={110} height={700} rx={55} />
      </g>
      {/* venas */}
      <path d={'M' + RUTA.map((p) => p.join(' ')).join(' L')} stroke="#4f7dff" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
      {/* pulmones */}
      <g opacity={0.95}>
        <path d="M530 560 Q470 540 450 620 Q430 760 470 820 Q520 840 530 780 Z" fill={pul} />
        <path d="M550 560 Q610 540 630 620 Q650 760 610 820 Q560 840 550 780 Z" fill={pul} />
      </g>
      {/* corazón */}
      <path d="M545 700 q-25 -30 -45 0 q-15 25 45 60 q60 -35 45 -60 q-20 -30 -45 0 z" fill="#ff4d6a" opacity={0.9 * (0.6 + 0.4 * Math.abs(Math.sin(t * 4)))} />
      {/* órganos que brillan en el cierre */}
      {organos > 0 && (
        <g>
          <circle cx={540} cy={320} r={70} fill="#ffd36b" opacity={0.5 * brilla(0)} />
          <ellipse cx={600} cy={880} rx={70} ry={45} fill="#ffb05a" opacity={0.6 * brilla(2)} />
          <ellipse cx={480} cy={900} rx={60} ry={40} fill="#c46a3a" opacity={0.6 * brilla(1)} />
          <path d="M470 960 Q540 1000 610 960 Q600 1020 540 1025 Q480 1020 470 960 Z" fill="#f59ab0" opacity={0.6 * brilla(3)} />
        </g>
      )}
    </g>
  );
};

// ---------- TOMA C: el coágulo viaja a los pulmones ----------
const TomaC: React.FC<{t: number}> = ({t}) => {
  const u = ease((t - 20.7) / 2.2);
  const [px, py] = enRuta(u);
  const embolia = ease((t - 23.3) / 0.4);
  const mortal = ease((t - 25.0) / 0.5);
  const cx = kf(t, [[20.4, 540], [20.7, 500], [23.0, 560], [24.6, 545], [26.7, 545]]);
  const cyBase = 960 + (py - 960) * 0.75;
  const cy23 = 960 + (enRuta(ease((23.0 - 20.7) / 2.2))[1] - 960) * 0.75;
  const cy = t < 23.0 ? (t < 20.9 ? kf(t, [[20.4, 1300], [20.9, cyBase]]) : cyBase) : kf(t, [[23.0, cy23], [23.6, 700]]);
  const z = kf(t, [[20.4, 0.85], [21.0, 1.15], [23.0, 1.25], [23.6, 1.6], [25.0, 1.65], [26.7, 1.85]]);
  const latido = mortal > 0 ? 1 + 0.05 * Math.max(0, Math.sin(t * 9)) : 1;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #1b2f6e 0%, #0b1638 60%, #050a1d 100%)'}}>
      {/* puntitos de fondo */}
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {Array.from({length: 40}).map((_, i) => (
          <circle key={i} cx={azar(i) * W} cy={(azar(i + 40) * H + t * 20 * (0.5 + azar(i))) % H} r={2 + azar(i + 9) * 3} fill="#8fb5ff" opacity={0.3} />
        ))}
      </svg>
      <Camara x={cx} y={cy} z={z * latido}>
        <Cuerpo t={t} rojo={embolia} />
        {/* el coágulo viajando */}
        <circle cx={px} cy={py} r={28 + 30 * embolia} fill="#ff2236" opacity={0.35} style={{filter: 'blur(8px)'}} />
        <circle cx={px} cy={py} r={18} fill="#c3101f" stroke="#ffd0d4" strokeWidth={4} />
        {embolia > 0 && <text x={px + 4} y={py - 40} fontSize={46} textAnchor="middle" fill="#ffdd33" opacity={embolia * (0.5 + 0.5 * Math.abs(Math.sin(t * 7)))}>⚠</text>}
      </Camara>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 50%, rgba(255,0,20,0) 45%, rgba(255,0,20,0.45) 100%)', opacity: mortal * (0.6 + 0.4 * Math.abs(Math.sin(t * 4.5)))}} />
      <Etiqueta t={t} t0={23.3} texto="Embolia" top={1450} color="#c0182a" />
    </AbsoluteFill>
  );
};

// ---------- TOMA D: levántate y camina ----------
const TomaD: React.FC<{t: number}> = ({t}) => {
  const lt = t - T.D;
  const paso = Math.sin(lt * 7);
  const avance = lt * 260;
  const z = kf(t, [[26.7, 1.25], [27.3, 1.0], [29.65, 1.08]]);
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#d8f7e4 0%,#a6e8c2 70%,#6cc996 100%)'}}>
      <Camara x={540} y={1000} z={z}>
        {/* suelo con baldosas que se mueven */}
        <rect x={-1500} y={1450} width={4000} height={1500} fill="#4fae7c" />
        {Array.from({length: 16}).map((_, i) => (
          <rect key={i} x={((i * 220 - avance) % 3520) - 1000} y={1450} width={110} height={18} fill="#3d9668" />
        ))}
        {/* nubes de fondo */}
        {[0, 1, 2].map((i) => (
          <ellipse key={i} cx={((i * 500 - avance * 0.3) % 1800) + 200} cy={420 + i * 90} rx={130} ry={45} fill="white" opacity={0.7} />
        ))}
        {/* persona caminando de lado */}
        <g transform={`translate(0 ${Math.abs(paso) * -12})`}>
          {[1, -1].map((sg) => {
            const ang = sg * paso * 28;
            return (
              <g key={sg} transform={`rotate(${ang} 540 1080)`}>
                <rect x={500} y={1060} width={84} height={380} rx={40} fill={sg > 0 ? PANTALON : '#1c2650'} />
                {/* vena verde que fluye */}
                <path d="M542 1100 L542 1420" stroke="#3dff9c" strokeWidth={10} strokeDasharray="30 22" strokeDashoffset={-lt * 260} strokeLinecap="round" />
                <path d="M495 1440 h110 q40 0 40 30 v10 h-150 z" fill="#1a1a1a" />
              </g>
            );
          })}
          <rect x={460} y={760} width={160} height={330} rx={60} fill={CAMISA} />
          <rect x={510} y={790} width={64} height={250} rx={32} fill="#2768c2" transform={`rotate(${-paso * 25} 542 800)`} />
          <circle cx={545} cy={665} r={90} fill={PIEL} />
          <path d="M455 650 Q470 555 560 565 Q640 575 632 640 Q570 610 505 625 Z" fill="#3b2a20" />
          <circle cx={595} cy={665} r={9} fill="#2a1c14" />
          <path d="M575 712 Q595 725 612 708" stroke="#9b4a3a" strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
        {/* reloj pequeño arriba */}
        <g transform={`translate(830 580) scale(${clamp((t - 27.6) / 0.3) * 0.75})`}>
          <Reloj x={0} y={0} t={lt} vel={0.2} />
        </g>
      </Camara>
      <Etiqueta t={t} t0={27.7} texto="Camina cada hora" top={1450} color="#1d8a52" />
    </AbsoluteFill>
  );
};

// ---------- Persona de frente ----------
export const PersonaFrente: React.FC<{x: number; y: number; camisa: string; pelo: string; t: number; sentada?: boolean}> = ({x, y, camisa, pelo, t, sentada}) => (
  <g transform={`translate(${x} ${y + Math.sin(t * 2.5 + x) * 4})`}>
    {sentada && <rect x={-130} y={-60} width={260} height={300} rx={30} fill="#6b4029" />}
    <rect x={-95} y={0} width={190} height={280} rx={70} fill={camisa} />
    <circle cx={0} cy={-80} r={88} fill={PIEL} />
    <path d="M-90 -95 Q-80 -185 0 -180 Q85 -180 90 -95 Q40 -140 -90 -95 Z" fill={pelo} />
    <circle cx={-30} cy={-80} r={9} fill="#2a1c14" />
    <circle cx={30} cy={-80} r={9} fill="#2a1c14" />
    <path d="M-25 -35 Q0 -15 25 -35" stroke="#9b4a3a" strokeWidth={6} fill="none" strokeLinecap="round" />
  </g>
);

// ---------- TOMA E: compártelo ----------
const TomaE: React.FC<{t: number}> = ({t}) => {
  const vuelo = ease((t - 30.3) / 1.3);
  const ax = 300 + 480 * vuelo;
  const ay = 820 - Math.sin(vuelo * Math.PI) * 260;
  const icono = clamp((t - 29.9) / 0.3);
  const z = kf(t, [[29.65, 1.4], [30.2, 1.2], [33.3, 1.28]]);
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg,#dfe9ff 0%,#b9cdfb 100%)'}}>
      <Camara x={540} y={1020} z={z}>
        <rect x={-1500} y={1360} width={4000} height={1500} fill="#93abe6" />
        <PersonaFrente x={290} y={1080} camisa="#e8414f" pelo="#2a1c14" t={t} />
        <PersonaFrente x={790} y={1080} camisa={CAMISA} pelo="#5a3a22" t={t} sentada />
        {/* teléfono en la mano */}
        <rect x={340} y={1120} width={70} height={120} rx={14} fill="#1a1a1a" />
        <rect x={348} y={1132} width={54} height={92} rx={8} fill="#6fb2ff" />
        {/* arco de compartir */}
        <path d={`M300 820 Q540 ${560} 780 820`} stroke="#2f5fd1" strokeWidth={8} strokeDasharray="20 18" fill="none" opacity={0.6 * icono} />
        <g transform={`translate(${ax} ${ay}) scale(${icono * (1 + 0.15 * Math.sin(t * 6))})`}>
          <circle r={70} fill="#2f5fd1" />
          <path d="M-22 18 L-22 -5 Q-22 -22 0 -22 L18 -22 L18 -38 L44 -12 L18 14 L18 -2 L2 -2 Q-6 -2 -6 6 L-6 18 Z" fill="white" />
        </g>
      </Camara>
      <Etiqueta t={t} t0={30.0} texto="Compártelo" top={1450} color="#2f5fd1" />
    </AbsoluteFill>
  );
};

// ---------- TOMA F: cierre, coméntalo ----------
const TomaF: React.FC<{t: number}> = ({t}) => {
  const organos = clamp((t - 33.5) / 2.6);
  const z = kf(t, [[33.3, 0.95], [37.6, 1.1]]);
  const burbuja = clamp((t - 36.5) / 0.3);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #1b2f6e 0%, #0b1638 60%, #050a1d 100%)'}}>
      <Camara x={540} y={960} z={z}>
        <Cuerpo t={t} organos={organos} />
        {Array.from({length: 4}).map((_, k) => {
          const a = clamp((t - 33.6 - k * 0.6) / 0.3);
          const pos = [[250, 380], [830, 520], [230, 900], [850, 960]][k];
          return (
            <text key={k} x={pos[0]} y={pos[1]} fontSize={90} fontFamily={FUENTE} fontWeight={900} fill="#ffd36b" textAnchor="middle" opacity={a} transform={`translate(${pos[0]} ${pos[1]}) scale(${a}) translate(${-pos[0]} ${-pos[1]})`}>?</text>
          );
        })}
      </Camara>
      {burbuja > 0 && (
        <div style={{position: 'absolute', top: 1380, width: '100%', textAlign: 'center', transform: `scale(${0.5 + 0.5 * burbuja + 0.15 * Math.sin(burbuja * Math.PI)})`}}>
          <span style={{fontFamily: FUENTE, fontWeight: 900, fontSize: 56, color: '#0b1638', background: 'white', borderRadius: 40, padding: '18px 40px', boxShadow: '0 10px 30px rgba(0,0,0,0.4)'}}>💬 Coméntalo</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export type CoaguloProps = {duracion: number; fps?: number; palabras: PalabraP[]};

export const Coagulo: React.FC<CoaguloProps> = ({palabras}) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  // destello blanco corto en cada corte
  const cortes = [T.C, T.D, T.E, T.F];
  const flash = Math.max(0, ...cortes.map((c) => (t >= c ? 0.8 * Math.exp(-12 * (t - c)) : 0)), t >= T.B ? 0.5 * Math.exp(-8 * (t - T.B)) : 0);
  return (
    <AbsoluteFill style={{background: 'black'}}>
      {t < T.B && <TomaA t={t} />}
      {t >= T.B && t < T.C && <TomaB t={t} frame={frame} fps={fps} />}
      {t >= T.C && t < T.D && <TomaC t={t} />}
      {t >= T.D && t < T.E && <TomaD t={t} />}
      {t >= T.E && t < T.F && <TomaE t={t} />}
      {t >= T.F && <TomaF t={t} />}
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
      <Karaoke palabras={palabras} t={t} />
    </AbsoluteFill>
  );
};
