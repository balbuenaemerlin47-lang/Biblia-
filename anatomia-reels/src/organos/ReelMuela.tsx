// Reel vertical "Tus muelas están vivas por dentro": dientes reales → esmalte → corte → tubitos → sangre y nervio → dulce, bacterias y ácido → hueco → llega al nervio → no vuelve a crecer → cierre.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, curva, Lienzo, mod1, paso, Puntos, sube, unaVez} from './Base2';
import {Abre, Lona} from './Completo';
import MAN from './huesos.json';
import TIEMPOS from './muela-voz.json';
import {EM, Fuera, GM, Placa, Tapa, Tubitos, useMuela, Vasos, Z0} from './MuelaPiezas';
import {Ambiente, camaraEn, K, useUnDibujo} from './Muestra';
import {Cristal, geo, RUIDO, useMallas} from './Piezas';
import {Texto} from './ReelIntestino';

const VOZ = TIEMPOS.voz as [number, number][];
export const FIN_MUELA = VOZ[VOZ.length - 1][0];
const aDiseno = (t: number) => { let i = 0; while (i < VOZ.length - 2 && t >= VOZ[i + 1][0]) i++; const [a, x] = VOZ[i], [b, y] = VOZ[i + 1]; return x + ((t - a) / (b - a)) * (y - x); };
const TXT = TIEMPOS.textos as [string, number, number][];
const tr = (t: number, P: [number, number][]) => { let v = P[0][1]; for (let i = 0; i < P.length - 1; i++) v += (P[i + 1][1] - P[i][1]) * paso(t, P[i][0], P[i + 1][0]); return v; };
const Camara: React.FC<{c: K[]; t: number; bra?: number; sube?: number; near?: number; far?: number}> = ({c, t, bra = 0.01, sube: su = 0.05, near = 0.05, far = 90}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, {width: w, height: h} = useVideoConfig(), q = camaraEn(c, t);
  cam.position.set(q[0] + bra * Math.sin(t * 0.8), q[1] + bra * Math.sin(t * 1.2 + 1), q[2] + bra * Math.cos(t * 0.7)); cam.lookAt(q[3], q[4], q[5]); cam.fov = q[6]; cam.near = near; cam.far = far; cam.setViewOffset(w, h, 0, su * h, w, h); cam.updateProjectionMatrix(); return null;
};
let CR: THREE.BufferGeometry | null = null;
const useCraneo = () => { const [ok, set] = React.useState(!!CR); React.useEffect(() => { if (ok) return; const h = delayRender('craneo'); (async () => { const m = MAN.craneo, b = await (await fetch(staticFile('organos/craneo.bin'))).arrayBuffer(), g = new THREE.BufferGeometry(), p = new Float32Array(b.slice(0, m.v * 12)); for (let i = 0; i < p.length; i++) p[i] *= 10; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1)); g.computeBoundingSphere(); CR = g; set(true); continueRender(h); })(); }, [ok]); return ok; };

// ---------- cabeza (1 unidad = 10 cm) ----------
const MatBoca: React.FC<{luz: number; todas: number}> = ({luz, todas}) => { const m = useMemo(() => { const u = {uL: {value: 1}, uA: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO; varying float vA; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vA=aO;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vA; varying vec3 vO; uniform float uL,uA; ${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\n float on=max(vA*uL,uA); diffuseColor.rgb=mix(vec3(.30,.29,.27),vec3(.46,.45,.42),fb(vO*30.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.38,.03),on*.9);').replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),1.6); outgoingLight+=vec3(.35,.6,1.)*fr*.25+vec3(1.,.42,.04)*on*(.30+1.1*fr);\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'bocaM'; return Object.assign(q, {u}); }, []); m.u.uL.value = luz; m.u.uA.value = todas; return <primitive object={m} attach="material" />; };
const nervio = () => unaVez('dentario', () => new THREE.TubeGeometry(curva([[0.232, 15.27, 0.462], [0.235, 15.20, 0.455], [0.262, 15.175, 0.41], [0.315, 15.24, 0.30], [0.372, 15.37, 0.205], [0.395, 15.50, 0.15], [0.35, 15.68, 0.10], [0.24, 15.84, 0.04], [0.10, 15.90, -0.04], [0.02, 15.96, -0.10]]), 300, 0.0115, 12));
const MatNervio: React.FC<{k: number; t: number}> = ({k, t}) => { const m = useMemo(() => { const u = {uK: {value: 0}, uT: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#f0d58a', roughness: 0.4, clearcoat: 0.7}); q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = '#define USE_UV\n' + s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv.x;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vU; uniform float uK,uT;').replace('#include <opaque_fragment>', 'float on=smoothstep(uK+.02,uK-.03,vU); float pu=.55+.45*sin(vU*46.-uT*14.); outgoingLight=mix(outgoingLight*.7,vec3(1.0,.05,.02)*(.7+.9*pu),on); outgoingLight+=vec3(1.,.6,.3)*exp(-pow((vU-uK)*24.,2.))*step(.01,uK)*1.5;\n#include <opaque_fragment>'); }; q.customProgramCacheKey = () => 'nervM'; return Object.assign(q, {u}); }, []); m.u.uK.value = k; m.u.uT.value = t; return <primitive object={m} attach="material" />; };
const CAA: K[] = [[0, [3.1, 15.75, 3.3], [0.02, 15.62, 0.28], 40], [1.4, [2.5, 15.65, 2.6], [0.08, 15.45, 0.34], 40], [2.6, [1.55, 15.62, 1.45], [0.2, 15.29, 0.44], 40], [3.5, [0.85, 15.52, 0.95], [0.226, 15.28, 0.466], 40]];
const CAB: K[] = [[24.2, [1.9, 15.55, 1.9], [0.24, 15.32, 0.34], 40], [25.2, [2.9, 15.75, 2.0], [0.2, 15.5, 0.2], 40], [26.6, [4.4, 16.1, 1.9], [0.05, 15.95, 0.05], 40]];
const CAC: K[] = [[28.4, [2.2, 15.5, 3.4], [0, 15.4, 0.3], 40], [30.2, [1.6, 15.7, 5.2], [0, 15.55, 0.15], 40], [33.4, [-1.4, 15.8, 6.4], [0, 15.6, 0.1], 40]];
const Cabeza: React.FC<{t: number}> = ({t}) => {
  useUnDibujo(); const e = t < 10 ? 0 : t < 27.5 ? 1 : 2, k = e === 1 ? 0.03 + 0.97 * paso(t, 24.6, 25.7) : 0, ce = e === 1 ? paso(t, 25.5, 26.1) : 0;
  return <><Camara c={[CAA, CAB, CAC][e]} t={t} bra={0.006} sube={[0.0, 0.04, 0.05][e]} near={0.03} /><Ambiente i={0.45} />
    <ambientLight intensity={0.3} color="#9cc8ff" /><directionalLight position={[5, 18, 6]} intensity={2.6} color="#fff0de" /><directionalLight position={[-6, 14, -3]} intensity={2.4} color="#3fb2ff" /><pointLight position={[1.4, 14.6, 2.4]} intensity={4} color="#ffb070" />
    <Cristal g={geo('piel')} f={0.62} color="#2f9dff" pot={2.6} cerca={[0.5, 1.6]} />
    <Cristal g={CR!} f={e === 0 ? 0.62 : 0.5} color="#8fbce8" pot={1.7} cerca={[0.35, 1.3]} orden={5} />
    {e === 1 && <Cristal g={geo('cerebro')} f={0.18 + 0.55 * ce} color={ce > 0.02 ? '#ff7a5a' : '#8fbce8'} pot={1.6} cerca={[0.5, 1.6]} orden={6} />}
    <mesh geometry={GM.boca!}><MatBoca luz={e === 0 ? paso(t, 0.2, 1.2) * (0.8 + 0.2 * Math.sin(t * 5)) : e === 1 ? 0.7 : 0} todas={e === 2 ? 0.25 + 0.55 * paso(t, 29, 30.4) : 0} /></mesh>
    {e < 2 && <mesh geometry={nervio()}><MatNervio k={k} t={t} /></mesh>}
    <Puntos n={160} tam={0.018} op={0.4} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 4, 14 + ((azar(i + 300) * 4 + t * 0.05) % 4), (azar(i + 700) - 0.5) * 4]} />
  </>;
};

// ---------- muela (1 unidad = 1 mm) ----------
const CM1: K[] = [[2.6, [22, 19, 40], [0, 3.4, 0], 30], [4.4, [11, 17, 33], [-0.3, 3.6, 0], 30], [5.9, [-10, 14.5, 32], [-0.4, 3.6, 0.4], 30], [7.3, [-3, 6, 44], [0, -1.6, 0], 30], [8.3, [2, 3.5, 36], [0.5, 0.4, Z0], 30], [9.6, [4.2, 2.6, 9.5], [3.35, 1.7, Z0], 30]];
const CM2: K[] = [[10.6, [0.8, 1.6, 15], [0, 1.0, Z0], 30], [12.1, [-0.6, 1.8, 19], [0, 0.9, Z0], 30], [13.0, [-1.0, -3, 46], [0, -6.2, Z0], 30], [14.0, [0, -5, 50], [0, -7.0, Z0], 30]];
const CM3: K[] = [[13.5, [10, 20, 30], [0, 3.0, 0], 30], [15.2, [2, 18, 23], [-0.4, 4.2, 0.4], 30]];
const CM4: K[] = [[16.4, [-1.6, 8.0, 14.5], [-1.0, 4.2, Z0], 30], [18.4, [-1.0, 5.6, 13], [-1.1, 3.9, Z0], 30], [20.3, [1.2, 4.2, 30], [-0.2, 1.4, Z0], 30], [21.8, [0.4, 3.8, 22], [-0.7, 2.4, Z0], 30], [23.2, [-1.6, 3.6, 11.5], [-1.5, 3.0, Z0], 30], [24.9, [-1.9, 2.6, 13], [-1.6, 2.0, Z0], 30]];
const CM5: K[] = [[25.6, [-5, 34, 24], [-0.6, 3.4, 0.6], 30], [27.2, [-2.5, 29, 15], [-0.9, 4.0, 0.8], 30], [29.2, [2, 31, 19], [-0.5, 3.6, 0.5], 30]];
const Muela: React.FC<{t: number; fase?: number}> = ({t, fase}) => {
  const e = fase ?? (t < 10 ? 0 : t < 13.45 ? 1 : t < 16 ? 2 : t < 25.3 ? 3 : 4);
  const d: EM = {t, corte: e === 0 ? tr(t, [[6.0, 8.2], [7.4, Z0]]) : e === 1 || e === 3 ? Z0 : 99, hueco: e === 3 ? tr(t, [[16.8, 0], [18.5, 0.42], [20, 0.42], [22.2, 0.55], [22.6, 0.56], [24.0, 1]]) : e === 4 ? 1 : 0, ancho: e === 4 ? 1 : 0, rojo: e === 3 ? paso(t, 23.8, 24.4) : 0, jarabe: e === 2 ? tr(t, [[13.7, 8.5], [15.0, 1.6]]) : 99, tubos: e === 0 ? paso(t, 8.0, 8.7) : 0, esm: e === 0 ? sube(t, 3.7, 4.2, 5.8, 6.4) * 0.6 : 0};
  return <><Camara c={[CM1, CM2, CM3, CM4, CM5][e]} t={t} bra={0.05} sube={0.05} near={0.5} far={160} />
    <hemisphereLight intensity={0.42} color="#e6f2ff" groundColor="#3a1a18" /><directionalLight position={[14, 26, 22]} intensity={2.1} color="#fff2e2" /><directionalLight position={[-18, 8, -14]} intensity={1.3} color="#5ab4ff" /><directionalLight position={[-14, 10, 20]} intensity={0.5} color="#ffd0b0" />
    <Fuera e={d} /><Tapa e={d} /><Vasos e={d} />
    <Puntos n={110} tam={0.09} op={0.28} color="#8fc9ff" f={(i) => [-16 + 32 * azar(i), -4 + 24 * mod1(azar(i + 30) + t * 0.01), -14 + 30 * azar(i + 60)]} />
  </>;
};
const CT: K[] = [[8.8, [1.5, 7.5, 7.5], [0, -0.6, -1.5], 38], [9.9, [0.6, 3.4, 7.8], [0, -1.6, -0.4], 38], [11.4, [-0.6, -2.2, 6.4], [0, -4.4, 0], 38]];
const Micro: React.FC<{t: number}> = ({t}) => <><Camara c={CT} t={t} bra={0.02} sube={0.03} /><hemisphereLight intensity={0.35} color="#fff2dd" groundColor="#3a1c08" /><directionalLight position={[6, 9, 5]} intensity={2.4} color="#fff0d8" /><directionalLight position={[-8, 2, 4]} intensity={0.9} color="#5ab4ff" /><Tubitos t={t} /></>;
const CP: K[] = [[14.4, [3, 9.5, 11], [0, 0.4, 0], 38], [15.6, [0.6, 7.2, 8.6], [0, 0.1, 0.2], 38], [17.4, [-1.8, 8.2, 7.6], [0, -0.8, 0], 38]];
const Bacterias: React.FC<{t: number}> = ({t}) => <><Camara c={CP} t={t} bra={0.03} sube={0.05} /><hemisphereLight intensity={0.35} color="#eaf4ff" groundColor="#2a2408" /><directionalLight position={[7, 9, 4]} intensity={2.3} color="#fff0dc" /><directionalLight position={[-9, 5, -5]} intensity={1.4} color="#5ab4ff" /><Placa t={t} acido={paso(t, 14.9, 16.2)} hoyo={paso(t, 15.8, 17.2) * 0.85} /></>;

export const ReelMuela: React.FC = () => {
  useFuente();
  const o1 = useMallas(), o2 = useCraneo(), o3 = useMuela(), ok = o1 && o2 && o3, f = useCurrentFrame(), {fps} = useVideoConfig(), tv = f / fps, t = aDiseno(tv);
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(0,2,6,.6) 100%)'}} />, azul = 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)', verde = 'radial-gradient(ellipse at 50% 46%, #0d3b46 0%, #06202b 55%, #020a10 100%)';
  const CAP: [React.FC<{t: number}>, number, number, number, string, boolean][] = [[Cabeza, -2, -1, 3.45, azul, true], [Muela, 2.65, 3.4, 9.75, verde, false], [Micro, 9.0, 9.7, 11.45, verde, false], [Pulpa, 10.75, 11.4, 14.2, verde, false], [Dulce, 13.5, 14.15, 15.55, verde, false], [Bacterias, 14.85, 15.5, 17.3, verde, false], [Hueco, 16.6, 17.25, 24.95, verde, false], [Cabeza, 24.25, 24.9, 26.55, azul, true], [Fin, 25.85, 26.5, 29.25, verde, false], [Cabeza, 28.5, 29.2, 99, azul, true]];
  return <AbsoluteFill style={{background: '#02060c'}}>
    {ok && CAP.map(([Q, a, b, z, fo, lona], i) => { const k = paso(t, a, b); return t >= a && t < z && k > 0.002 ? <Abre key={i} k={k}><AbsoluteFill style={{background: fo}} /><AbsoluteFill>{lona ? <Lona><Q t={t} /></Lona> : <Lienzo amb={0.42}><Q t={t} /></Lienzo>}</AbsoluteFill>{vi}</Abre> : null; })}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {TXT.map(([s, x, y], i) => (tv >= x && tv < y ? <Texto key={s} s={s} t={tv - x} dur={y - x} px={i ? 50 : 66} ya={!i} /> : null))}
  </AbsoluteFill>;
};
const Dulce: React.FC<{t: number}> = ({t}) => <Muela t={Math.max(13.5, t)} />;
const Hueco: React.FC<{t: number}> = ({t}) => <Muela t={Math.max(16.05, t)} />;
const Fin: React.FC<{t: number}> = ({t}) => <Muela t={Math.max(25.35, t)} />;
const Pulpa: React.FC<{t: number}> = ({t}) => <Muela t={t} fase={1} />;
