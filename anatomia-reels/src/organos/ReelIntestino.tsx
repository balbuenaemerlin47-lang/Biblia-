// Reel vertical "No te alimentas cuando comes": un solo viaje boca → estómago → intestino delgado → todo el cuerpo.
import React from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from '../Reel';
import {azar, clamp, curva, Flujo, LENTE, mod1, paso, Puntos, sube, unaVez} from './Base2';
import {Abre, Lona} from './Completo';
import {Estomago, Vellos} from './Interior1';
import {Ambiente, camaraEn, K, lat, PIEZAS, piedra, pulso, useUnDibujo} from './Muestra';
import {Cristal, esqueleto, Est, geo, Pieza, Tejido, useMallas, Vaso, vasosAzules, vasosRojos} from './Piezas';

export const FIN_REEL = 36;
const S1 = 145.45, S2 = 219.58; // reel + S = segundo del video largo
const CAM: K[] = [
  [0, [0.75, 13.3, 4.5], [0.2, 12.75, 0.1], 52], [1.8, [0.95, 12.6, 3.3], [0.3, 12.2, 0.15], 50], [3.2, [0.65, 11.85, 1.75], [0.42, 11.75, 0.35], 48], [4.4, [0.5, 11.75, 1.25], [0.42, 11.75, 0.35], 48],
  [11.6, [0.45, 11.45, 1.5], [0.2, 11.2, 0.4], 48], [13.4, [0.1, 10.9, 3.3], [0.05, 10.75, 0.4], 50], [16.2, [-1.7, 10.6, 3.6], [0.0, 10.35, 0.3], 50], [19.2, [1.2, 10.1, 3.5], [0.03, 10.15, 0.35], 50], [21.4, [0.55, 10.05, 2.4], [0.05, 10.1, 0.4], 50], [23.0, [0.2, 10.1, 1.45], [0.05, 10.1, 0.4], 50],
  [31.6, [0.1, 10.2, 1.7], [0.05, 10.15, 0.4], 50], [33.2, [-0.3, 11.0, 4.6], [0.0, 11.4, 0.1], 50], [35.0, [0.3, 12.7, 7.6], [0.0, 12.95, 0], 50], [36.4, [0.7, 12.9, 8.2], [0.0, 13.1, 0], 50],
];
const Camara: React.FC<{t: number}> = ({t}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera, q = camaraEn(CAM, t);
  c.position.set(q[0] + 0.012 * Math.sin(t * 0.9), q[1] + 0.012 * Math.sin(t * 1.3 + 1), q[2]); c.lookAt(q[3], q[4], q[5]); c.fov = q[6]; c.near = 0.02; c.far = 90; c.updateProjectionMatrix();
  return null;
};
const via = () => unaVez('viaR', () => curva([[0.0, 16.0, 0.35], [0.0, 15.2, -0.05], [0.02, 14.2, -0.3], [0.03, 13.6, -0.44], [0.08, 12.7, -0.35], [0.24, 12.3, -0.05], [0.45, 12.0, 0.25], [0.5, 11.7, 0.4]]));
const tripa = () => unaVez('tripaR', () => curva([[0.3, 11.5, 0.45], [0.0, 11.2, 0.65], [0.1, 10.85, 0.85], [0.42, 10.7, 0.9], [0.1, 10.5, 1.0], [-0.4, 10.5, 0.9], [-0.35, 10.2, 1.0], [0.15, 10.25, 1.05], [0.48, 10.1, 0.95], [0.15, 9.95, 1.05], [-0.4, 9.95, 0.95], [-0.2, 9.65, 1.0], [0.3, 9.65, 0.95], [0.05, 9.4, 0.9], [-0.35, 9.5, 0.6]]));
const cu = (k: string, p: number[][]) => unaVez('r' + k, () => curva(p));
const COMIDA = ['#e3913f', '#d8332a', '#f2c766', '#6aa83a', '#f0e2b0'];
const TOUR: [Pieza, number][] = [['estomago', 33.3], ['higado', 33.7], ['corazon', 34.1], ['cerebro', 34.6]];

const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const est = {} as Record<Pieza, Est>, est1 = 1 - paso(t, 12.2, 13.8), tri = sube(t, 11.8, 13.4, 32.4, 34), fin = paso(t, 32, 33.8), L = lat(t);
  for (const k of PIEZAS) {
    const e: Est = {v: 0.98, color: '#ffb52e'};
    if (k !== 'estomago' && k !== 'esofago') e.v = 0.98 - 0.42 * est1;
    if (k !== 'delgado') e.v = e.v! * (1 - 0.5 * tri);
    for (const [o, a] of TOUR) if (o === k) { const p = pulso(t, a, 0.45); e.v = e.v! + 0.35 * p; e.luz = 0.9 * p; }
    est[k] = e;
  }
  const X = (k: Pieza, x: Est) => Object.assign(est[k], x);
  X('estomago', {luz: Math.max(est.estomago.luz ?? 0, 0.65 * est1 * (0.6 + 0.4 * Math.sin(t * 4))), color: '#ffb52e'});
  X('delgado', {luz: Math.max(sube(t, 12.6, 14.6, 33, 35) * (0.55 + 0.25 * Math.sin(t * 3)), 0), v: 1.02 + 0.1 * tri});
  X('esofago', {dis: t < 11 ? 1 : 0});
  const vid = sube(t, 12.4, 14, 32.6, 34.2), hig = Math.max(1 - paso(t, 11, 11.5), 0); // colon y, al inicio, hígado de cristal
  X('colon', {dis: vid > 0.985 ? 1 : 0.98 * vid}); X('higado', {dis: hig > 0.5 ? 1 : 0});
  for (const k of ['corazon', 'grandes'] as Pieza[]) X(k, {dis: t < 11 ? 1 : 0});
  X('corazon', {latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]});
  const energia = sube(t, 31.6, 32.8), P = [0, 1, 2, 3].map((i) => piedra(i * 3 + 2, 0.32));
  const rutas = [cu('aorta', [[0.1, 10.4, 0.5], [0.03, 11, 0], [0.06, 12, -0.42], [0.08, 12.9, -0.55], [0.05, 13.55, -0.42], [0.12, 14.0, 0.0]]), cu('izq', [[0.12, 13.9, 0], [0.95, 14.28, -0.12], [1.5, 14.0, -0.25], [1.95, 13.1, -0.3], [2.2, 11.6, -0.2]]), cu('der', [[-0.15, 13.9, 0.1], [-0.95, 14.28, -0.12], [-1.5, 14.0, -0.25], [-1.95, 13.1, -0.3], [-2.2, 11.6, -0.2]]), cu('cab', [[0.12, 13.8, 0.05], [0.2, 14.45, 0.06], [0.27, 14.95, -0.05], [0.28, 15.4, -0.02], [0.2, 15.95, -0.1], [0.2, 16.6, 0.1]])];
  const px = (k: Pieza) => est[k];
  return <>
    <Camara t={t} /><Ambiente i={0.45} />
    <ambientLight intensity={0.25} color="#9cc8ff" /><directionalLight position={[-4, 17, 8]} intensity={2.8} color="#fff0de" /><directionalLight position={[6, 14, -7]} intensity={2.4} color="#3fb2ff" /><pointLight position={[2.5, 8.6, 4]} intensity={16} color="#ff9a55" />
    <Cristal g={geo('piel')} f={0.95} barrido={t > 32.5 ? 10 + (t - 32.6) * 2.6 : -99} /><Cristal g={esqueleto()} f={0.32} color="#6fb4e8" pot={1.5} cerca={[0.8, 2.4]} orden={5} /><Cristal g={geo('pulmones')} color="#ff8fa0" f={0.5} pot={1.7} cerca={[0.15, 0.9]} orden={6} />
    {t < 11 && <><Cristal g={geo('esofago')} color="#ffb7a6" f={1.1} pot={1.1} cerca={[0.2, 0.9]} orden={6} /><Cristal g={geo('higado')} color="#4aa8e8" f={0.45} pot={2} cerca={[0.4, 1.4]} orden={6} /><Cristal g={geo('corazon')} color="#ff5a5a" f={0.55 + 0.35 * L} pot={1.8} cerca={[0.4, 1.4]} orden={6} /></>}
    {vid > 0.02 && <Cristal g={geo('colon')} color="#4aa8e8" f={0.5 * vid} pot={2} cerca={[0.4, 1.4]} orden={6} />}
    <Vaso g={vasosRojos()} color="#c4242a" f={0.3 + 0.6 * paso(t, 11, 12)} /><Vaso g={vasosAzules()} color="#2d4fb8" f={0.3 + 0.6 * paso(t, 11, 12)} />
    <Tejido k="corazon" e={px('corazon')} brillo={0.85} poro={20} /><Tejido k="grandes" e={px('grandes')} brillo={0.6} /><Tejido k="cerebro" e={px('cerebro')} brillo={0.6} poro={30} bulto={0.35} />
    <Tejido k="higado" e={px('higado')} brillo={0.8} poro={16} bulto={0.32} /><Tejido k="vesicula" e={px('vesicula')} brillo={0.9} poro={30} bulto={0.3} /><Tejido k="estomago" e={px('estomago')} brillo={0.8} poro={22} bulto={0.45} onda={[0.03, t * 2.2]} />
    <Tejido k="esofago" e={px('esofago')} onda={[0.008, -t * 4]} /><Tejido k="bazo" e={px('bazo')} brillo={0.75} poro={18} bulto={0.35} /><Tejido k="pancreas" e={px('pancreas')} poro={22} bulto={0.24} /><Tejido k="rinones" e={px('rinones')} brillo={0.8} poro={18} bulto={0.3} />
    <Tejido k="delgado" e={px('delgado')} brillo={0.8} onda={[0.016, t * 2.6]} /><Tejido k="colon" e={px('colon')} onda={[0.01, t * 1.6]} /><Tejido k="apendice" e={px('apendice')} brillo={0.85} poro={20} />
    {/* bocados que bajan por el esófago */}
    {t < 4.6 && Array.from({length: 11}, (_, i) => { const k = mod1(i / 11 + t * 0.26), p = via().getPointAt(k), s = 0.15 * (0.75 + 0.5 * azar(i)) * Math.min(1, k * 14, (1 - k) * 9); return <mesh key={i} geometry={P[i % 4]} position={[p.x, p.y, p.z]} rotation={[t * 1.6 + i, i, t]} scale={s}><meshPhysicalMaterial color={COMIDA[i % 5]} roughness={0.4} clearcoat={0.8} emissive={COMIDA[i % 5]} emissiveIntensity={0.35} /></mesh>; })}
    <Flujo c={via()} t={t} n={120} vel={0.26} ancho={0.09} tam={0.06} color="#ffd98a" op={0.8 * (1 - paso(t, 3.6, 4.6))} />
    {/* papilla que recorre el intestino */}
    <Flujo c={tripa()} t={t} n={420} vel={0.09} ancho={0.1} tam={0.085} color="#ffcf5a" op={sube(t, 12.2, 13.4, 23, 24)} b={0.08 + 0.92 * paso(t, 12.2, 19.6)} />
    {/* los nutrientes pasan a la sangre y llegan a todo el cuerpo */}
    {rutas.map((c, i) => <Flujo key={i} c={c} t={t} n={150} vel={0.5} ancho={0.1} tam={0.13} color="#ffc94a" op={energia * (i ? fin : 1)} />)}
    <Puntos n={260} tam={0.05} op={0.5} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 8, 8 + ((azar(i + 300) * 10 + t * 0.12) % 10), (azar(i + 700) - 0.5) * 9]} />
  </>;
};
const TXT: [string, number, number][] = [
  ['APRIETA LA *COMIDA*', 3.5, 4.75], ['LA MEZCLA CON *ÁCIDO*', 4.85, 6.4], ['QUEDA UNA *PAPILLA*', 6.8, 8.4], ['LO IMPORTANTE *NO* ES AHÍ', 11.9, 14.5], ['EL *INTESTINO*', 15.2, 17.0], ['CASI *7 METROS*', 18.8, 20.7], ['INTESTINO *DELGADO*', 20.9, 22.4],
  ['+90 % DE LOS *NUTRIENTES*', 24.0, 26.8], ['COMER *NO* ES ALIMENTARSE', 27.7, 29.7], ['TE ALIMENTAS AL *ABSORBER*', 29.9, 32.3], ['¿QUÉ OTRA *PARTE*?', 32.6, 34.5], ['*COMÉNTALO* 👇', 34.65, 36.2],
];
export const Texto: React.FC<{s: string; t: number; dur: number; px?: number; ya?: boolean}> = ({s, t, dur, px = 46, ya}) => {
  let n = ya ? 999 : Math.floor(t / 0.035);
  return <div style={{position: 'absolute', left: 80, right: 80, top: 1420, transform: 'translateY(-50%)', textAlign: 'center', fontFamily: "'Mont', sans-serif", fontWeight: 900, fontSize: px, lineHeight: 1.18, letterSpacing: '0.05em', opacity: clamp((dur - t) / 0.2), textShadow: '0 0 6px rgba(0,0,0,.95), 0 3px 16px rgba(0,0,0,.95), 0 0 40px rgba(0,0,0,.7)'}}>
    {s.split('*').map((x, i) => { const y = x.slice(0, Math.max(0, n)); n -= x.length; return <span key={i} style={{color: i % 2 ? '#ffd02e' : '#fff'}}>{y}</span>; })}</div>;
};
export const ReelIntestino: React.FC = () => {
  LENTE.k = 1.45;
  useFuente();
  const ok = useMallas(), f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps;
  const a = sube(t, 3.1, 4.2, 11.7, 12.8), b = sube(t, 22.4, 23.5, 31.5, 32.6), tapa = a >= 1 || b >= 1;
  const fo = (c: string) => <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 46%, ${c} 0%, #05060a 130%)`}} />, vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 60%, rgba(0,2,6,.6) 100%)'}} />;
  return <AbsoluteFill style={{background: '#02060c'}}>
    {!tapa && <><AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)'}} />{ok && <Lona><Mundo t={t} /></Lona>}{vi}</>}
    {ok && a > 0.002 && <Abre k={a}>{fo('#3a0f0c')}<AbsoluteFill><Estomago t={t + S1} /></AbsoluteFill>{vi}</Abre>}
    {ok && b > 0.002 && <Abre k={b}>{fo('#4a1712')}<AbsoluteFill><Vellos t={t + S2} /></AbsoluteFill>{vi}</Abre>}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {t < 3.1 && <Texto s="¿SABÍAS QUE *NO TE ALIMENTAS* CUANDO COMES?" t={t} dur={3.1} px={64} ya />}
    {TXT.map(([s, x, y]) => (t >= x && t < y ? <Texto key={s} s={s} t={t - x} dur={y - x} /> : null))}
  </AbsoluteFill>;
};
