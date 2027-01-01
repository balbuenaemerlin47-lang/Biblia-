// Reel vertical "Qué pasa dentro de tu piel cuando te sale un grano": grano en corte → poros de la cara → pelito → glándula → la grasa sube y protege → células muertas → tapón → bacterias → defensas → pus → grano → exprimir → marca → cierre.
import React from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, Lienzo, mod1, paso, Puntos, sube} from './Base2';
import {Abre, Lona} from './Completo';
import TIEMPOS from './grano-voz.json';
import {Bacterias, CorteP, Dedos, EG, Escamas, Globulos, Gotas, Pelos, PielP, SANO, VasosP} from './GranoPiezas';
import {camaraEn, K} from './Muestra';
import {useMallas} from './Piezas';
import {Texto} from './ReelIntestino';
import {Rostro, usePiezasRostro} from './ReelLagrimal';

const VOZ = TIEMPOS.voz as [number, number][];
export const FIN_GRANO = VOZ[VOZ.length - 1][0];
const aDiseno = (t: number) => { let i = 0; while (i < VOZ.length - 2 && t >= VOZ[i + 1][0]) i++; const [a, x] = VOZ[i], [b, y] = VOZ[i + 1]; return x + ((t - a) / (b - a)) * (y - x); };
const TXT = TIEMPOS.textos as [string, number, number][];
const tr = (t: number, P: [number, number][]) => { let v = P[0][1]; for (let i = 0; i < P.length - 1; i++) v += (P[i + 1][1] - P[i][1]) * paso(t, P[i][0], P[i + 1][0]); return v; };
const Camara: React.FC<{c: K[]; t: number; bra?: number; su?: number}> = ({c, t, bra = 0.03, su = 0.05}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, {width: w, height: h} = useVideoConfig(), q = camaraEn(c, t), d = Math.hypot(q[0] - q[3], q[1] - q[4], q[2] - q[5]) / 20 * bra;
  cam.position.set(q[0] + d * Math.sin(t * 0.8), q[1] + d * Math.sin(t * 1.2 + 1), q[2] + d * Math.cos(t * 0.7)); cam.lookAt(q[3], q[4], q[5]); cam.fov = q[6]; cam.near = 0.3; cam.far = 160; cam.setViewOffset(w, h, 0, su * h, w, h); cam.updateProjectionMatrix(); return null;
};

const CA: K[] = [[0, [6, 7.5, 27], [0.3, -2.2, 0], 30], [1.6, [2.5, 4.5, 21], [0, -2.0, 0], 30], [3.2, [-1.5, 2.5, 17], [-0.1, -1.8, 0], 30]];
const CB: K[] = [[3.9, [2.5, 15, 15], [0, 0, -1.5], 30], [4.7, [2.5, 8, 24], [0, -1.6, -0.5], 30], [5.5, [1.5, -1.0, 31], [-0.2, -4.2, 0], 30], [6.3, [2.5, -3.5, 27], [0.6, -5.4, 0], 30], [7.2, [4.6, -5.6, 14.5], [2.3, -6.0, 0], 30], [8.6, [2.0, -5.4, 11.5], [1.9, -5.6, 0], 30], [9.7, [0.6, -3.8, 13], [0.3, -4.0, 0], 30], [10.7, [0.3, 1.8, 14], [0, -0.9, 0], 30], [11.6, [1.5, 9.5, 15], [0, 0, -1.5], 30], [12.9, [-1.5, 10.5, 16], [0, 0, -2], 30], [13.9, [-0.8, 1.5, 12], [0, -1.8, 0], 30], [14.9, [0.2, -0.8, 8.5], [-0.1, -1.7, 0], 30], [16.2, [0.5, 0.8, 7.2], [0, -1.0, 0], 30], [17.4, [0.3, 0.2, 9.5], [-0.1, -1.5, 0], 30], [18.8, [-0.6, -1.5, 19], [-0.2, -2.9, 0], 30], [19.6, [-0.4, -2.8, 9], [-0.3, -2.9, 0], 30], [20.9, [0.1, -3.0, 6.6], [-0.1, -2.9, 0], 30], [21.8, [1.9, -2.6, 9.5], [1.4, -2.5, 0], 30], [22.9, [0.3, -2.4, 8.0], [0.2, -2.5, 0], 30], [24.2, [-0.6, -1.0, 12], [-0.1, -2.0, 0], 30], [25.1, [3.0, 8.5, 22], [0, -0.8, 0], 30], [26.3, [1.0, 5.0, 46], [0, 0.2, 0], 30], [27.1, [0, 3.0, 42], [-0.1, -1.2, 0], 30], [28.1, [-0.5, -1.5, 27], [-0.3, -4.6, 0], 30], [28.9, [-0.5, -2.5, 23], [-0.3, -5.2, 0], 30]];
const CC: K[] = [[28.3, [3.0, 21, 9], [0, 0, -1.9], 30], [29.5, [0.5, 17.5, 4.5], [0, -0.3, -1.5], 30], [30.8, [-1.5, 20, 7], [0, 0, -1.9], 30]];
const estado = (t: number): EG => ({...SANO, t, gla: sube(t, 6.3, 6.9, 9.4, 10.2), seb: tr(t, [[6.9, 0], [8.0, 0.95], [9.5, 1.0], [10.8, 2.15], [17.6, 2.15], [18.2, 4], [26.6, 4], [27.9, 6.9]]), ace: tr(t, [[10.8, 0], [12.4, 1], [14, 1], [16.5, 0.6]]), seco: 0.8 * sube(t, 9.6, 10.4, 15, 16), tap: paso(t, 15.5, 16.9), dil: tr(t, [[17.3, 0], [18.9, 0.62], [20.8, 0.72], [22.6, 0.85], [24.2, 1], [26.9, 1], [28.2, 0.72]]), hum: tr(t, [[17.5, 0], [19.0, 0.35], [22.6, 0.55], [24.4, 1], [26.9, 1], [28.0, 0.8]]), rojo: tr(t, [[19.6, 0], [21.2, 0.35], [24.2, 0.85], [27, 0.85], [28.2, 1]]), pus: tr(t, [[21.9, 0], [22.9, 0.35], [24.2, 1]]), ex: tr(t, [[25.9, 0], [26.9, 0.9], [28.6, 1]]), rot: paso(t, 26.9, 28.3)});
const ENFERMO = (t: number): EG => ({...SANO, t, hum: 1, dil: 1, seb: 4, tap: 1, pus: 1, rojo: 0.9 + 0.06 * Math.sin(t * 7)});
const MARCA = (t: number): EG => ({...SANO, t, hum: 0.16 * (1 - paso(t, 28.3, 29.0)), rojo: 0.9 * (1 - paso(t, 28.4, 29.6)), mar: paso(t, 28.4, 29.1), tap: 0.8, seb: 1.5});
const Bloque: React.FC<{t: number; f: number}> = ({t, f}) => { const e = f === 0 ? ENFERMO(t) : f === 1 ? estado(t) : MARCA(t);
  return <><Camara c={[CA, CB, CC][f]} t={t} su={0.05} />
    <hemisphereLight intensity={0.45} color="#e6f2ff" groundColor="#4a1f18" /><directionalLight position={[-12, 18, 20]} intensity={2.3} color="#fff2e2" /><directionalLight position={[16, 9, -14]} intensity={1.5} color="#5ab4ff" /><directionalLight position={[10, -4, 18]} intensity={0.45} color="#ffc8a8" />
    <CorteP e={e} /><PielP e={e} /><Pelos e={e} centro={f !== 2} /><VasosP e={e} />
    {f === 1 && <><Gotas e={e} op={sube(t, 6.8, 7.3, 17, 17.8)} /><Escamas e={e} suelta={paso(t, 13.6, 15.2)} junta={paso(t, 15.3, 16.6)} /></>}
    <Bacterias e={e} k={f === 0 ? 1 : f === 1 ? paso(t, 18.7, 19.2) * (0.05 + 0.95 * Math.max(0, Math.min(1, (t - 19.2) / 1.5))) : 0} menos={f === 1 ? 0.55 * paso(t, 22.3, 24) : 0.3} />
    <Globulos e={e} k={f === 0 ? 1 : f === 1 ? paso(t, 20.9, 21.0) * Math.max(0, Math.min(1, (t - 20.9) / 2.6)) : 0} />
    {f === 1 && <Dedos e={e} k={paso(t, 25.6, 26.5)} />}
    <Puntos n={90} tam={0.07} op={0.25} color="#8fc9ff" f={(i) => [-12 + 24 * azar(i), 1 + 12 * mod1(azar(i + 30) + t * 0.01), -14 + 28 * azar(i + 60)]} />
  </>; };
const Enfermo: React.FC<{t: number}> = ({t}) => <Bloque t={t} f={0} />, Medio: React.FC<{t: number}> = ({t}) => <Bloque t={t} f={1} />, Marca: React.FC<{t: number}> = ({t}) => <Bloque t={t} f={2} />;
const RA: K[] = [[2.4, [0.75, 15.95, 3.1], [0.02, 15.78, 0.5], 38], [3.4, [0.72, 15.75, 1.9], [0.24, 15.72, 0.62], 38], [4.5, [0.62, 15.66, 1.12], [0.34, 15.66, 0.66], 38]];
const RB: K[] = [[30.0, [0.55, 15.72, 1.9], [0.14, 15.74, 0.62], 38], [31.5, [0.55, 15.82, 2.9], [0.0, 15.76, 0.5], 38], [34.5, [-0.5, 15.86, 3.3], [0.0, 15.76, 0.5], 38]];
const Cara: React.FC<{t: number}> = ({t}) => <Rostro t={t} c={t < 15 ? RA : RB} mira={[0.04 * Math.sin(t * 0.8), 0.02 * Math.sin(t * 0.5)]} />;

export const ReelGrano: React.FC = () => {
  useFuente();
  const o1 = useMallas(), o2 = usePiezasRostro(), ok = o1 && o2, f = useCurrentFrame(), {fps} = useVideoConfig(), tv = f / fps, t = aDiseno(tv);
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(0,2,6,.6) 100%)'}} />, azul = 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)', fon = 'radial-gradient(ellipse at 50% 30%, #1a4a5c 0%, #0a2733 50%, #020a10 100%)';
  const CAP: [React.FC<{t: number}>, number, number, number, string, boolean][] = [[Enfermo, -2, -1, 3.15, fon, false], [Cara, 2.45, 3.1, 4.65, azul, true], [Medio, 3.95, 4.6, 29.2, fon, false], [Marca, 28.5, 29.15, 30.75, fon, false], [Cara, 30.05, 30.7, 99, azul, true]];
  return <AbsoluteFill style={{background: '#02060c'}}>
    {ok && CAP.map(([Q, a, b, z, fo, lona], i) => { const k = paso(t, a, b); return t >= a && t < z && k > 0.002 ? <Abre key={i} k={k}><AbsoluteFill style={{background: fo}} /><AbsoluteFill>{lona ? <Lona><Q t={t} /></Lona> : <Lienzo amb={0.42}><Q t={t} /></Lienzo>}</AbsoluteFill>{vi}</Abre> : null; })}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {TXT.map(([s, x, y], i) => (tv >= x && tv < y ? <Texto key={s} s={s} t={tv - x} dur={y - x} px={i ? 50 : 66} ya={!i} /> : null))}
  </AbsoluteFill>;
};
