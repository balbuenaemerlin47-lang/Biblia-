// Reel vertical "Los discos de tu espalda": columna real → disco abierto → de día se aplasta y pierde agua → mides menos → acostado se infla → hernia → dolor en la pierna → cierre.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, C, curva, Lienzo, MatCarne, mod1, paso, Puntos, sube, unaVez} from './Base2';
import {Abre, Lona} from './Completo';
import TIEMPOS from './discos-voz.json';
import {Agua, Bulto, Discos, ED, Nervios, Tapa, useVertebra, Vertebras} from './DiscosPiezas';
import MAN from './huesos.json';
import {SUMA} from './LagrimalPiezas';
import {Ambiente, camaraEn, K, useUnDibujo} from './Muestra';
import {Cristal, geo, RUIDO, useMallas} from './Piezas';
import {Texto} from './ReelIntestino';

const VOZ = TIEMPOS.voz as [number, number][];
export const FIN_DISCOS = VOZ[VOZ.length - 1][0];
const aDiseno = (t: number) => { let i = 0; while (i < VOZ.length - 2 && t >= VOZ[i + 1][0]) i++; const [a, x] = VOZ[i], [b, y] = VOZ[i + 1]; return x + ((t - a) / (b - a)) * (y - x); };
const TXT = TIEMPOS.textos as [string, number, number][];
type H = keyof typeof MAN;
const HU: H[] = ['craneo', 'cadera', 'esternon', 'columna', 'resto', 'discos', 'costillas', 'cartilago'], G: Partial<Record<H, THREE.BufferGeometry>> = {};
let carga: Promise<void> | null = null;
const cargar = () => (carga ??= Promise.all(HU.map(async (k) => { const m = MAN[k], b = await (await fetch(staticFile(`organos/${k}.bin`))).arrayBuffer(), g = new THREE.BufferGeometry(), p = new Float32Array(b.slice(0, m.v * 12)); for (let i = 0; i < p.length; i++) p[i] *= 10; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1)); g.computeBoundingSphere(); G[k] = g; })).then(() => undefined));
const useHuesos = () => { const [ok, set] = React.useState(!!G.cartilago); React.useEffect(() => { if (ok) return; const h = delayRender('huesos'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]); return ok; };
const tr = (t: number, P: [number, number][]) => { let v = P[0][1]; for (let i = 0; i < P.length - 1; i++) v += (P[i + 1][1] - P[i][1]) * paso(t, P[i][0], P[i + 1][0]); return v; };
// cámara con giro (rol en grados) y el sujeto un poco arriba, para dejar libre el texto
const Camara: React.FC<{c: K[]; t: number; rol?: number; bra?: number; sube?: number}> = ({c, t, rol = 0, bra = 0.01, sube: su = 0.05}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, {width: w, height: h} = useVideoConfig(), q = camaraEn(c, t);
  cam.position.set(q[0] + bra * Math.sin(t * 0.8), q[1] + bra * Math.sin(t * 1.2 + 1), q[2] + bra * Math.cos(t * 0.7)); cam.up.set(0, Math.cos(rol), Math.sin(rol)); cam.lookAt(q[3], q[4], q[5]); cam.fov = q[6]; cam.near = 0.05; cam.far = 90; cam.setViewOffset(w, h, 0, su * h, w, h); cam.updateProjectionMatrix(); return null;
};

// ---------- cuerpo (1 unidad = 10 cm) ----------
const MatDisco: React.FC<{luz: number; onda: number}> = ({luz, onda}) => { const m = useMemo(() => { const u = {uL: {value: 1}, uO: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#e8c98a', roughness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.2});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uL,uO; ${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\n float on=smoothstep(uO-.05,uO+.05,vO.y); diffuseColor.rgb=mix(vec3(.30,.40,.44),vec3(.95,.42,.05),on*uL)*(.75+.5*fb(vO*22.));').replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),1.5); outgoingLight+=vec3(1.,.46,.06)*on*uL*(.30+1.1*fr)+vec3(1.,.8,.4)*exp(-pow((vO.y-uO)*5.,2.))*.8*uL;\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'mdisco'; return Object.assign(q, {u}); }, []); m.u.uL.value = luz; m.u.uO.value = onda; return <primitive object={m} attach="material" />; };
// los discos se adivinan a través del hueso
const Brilla: React.FC<{luz: number; onda: number}> = ({luz, onda}) => { const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, ...SUMA, uniforms: {l: {value: 1}, o: {value: 0}}, vertexShader: 'varying float y; varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); y=position.y; n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform float l,o; varying float y; varying vec3 n,v; void main(){ float k=.35+.65*pow(1.-abs(dot(normalize(n),normalize(v))),1.4); gl_FragColor=vec4(vec3(1.,.50,.07)*k*l*smoothstep(o-.05,o+.05,y),.62); }'}), []); m.uniforms.l.value = luz; m.uniforms.o.value = onda; return <primitive object={m} attach="material" />; };
const Nervio = (s: number) => unaVez('ciat' + s, () => new THREE.TubeGeometry(curva([[0.03, 10.55, -0.42], [0.12, 10.25, -0.46], [0.32, 9.95, -0.5], [0.55, 9.45, -0.62], [0.78, 8.95, -0.72], [0.9, 8.4, -0.66], [0.92, 7.4, -0.5], [0.86, 6.2, -0.46], [0.82, 5.0, -0.52], [0.9, 4.0, -0.58], [0.92, 2.6, -0.5], [0.84, 1.2, -0.45]].map((p) => [p[0] * s, p[1], p[2]])), 400, 0.052, 12));
const MatNervio: React.FC<{k: number; t: number}> = ({k, t}) => { const m = useMemo(() => { const u = {uK: {value: 0}, uT: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#f0d58a', roughness: 0.4, clearcoat: 0.7}); q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv.x;').replace('#include <common>', '#define USE_UV\n#include <common>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vU; uniform float uK,uT;').replace('#include <opaque_fragment>', 'float on=smoothstep(uK+.02,uK-.03,vU); float pu=.55+.45*sin(vU*60.-uT*11.); outgoingLight=mix(outgoingLight*.6,vec3(1.0,.045,.02)*(.6+.75*pu),on); outgoingLight+=vec3(1.,.6,.3)*exp(-pow((vU-uK)*28.,2.))*step(.01,uK)*1.4;\n#include <opaque_fragment>'); }; q.customProgramCacheKey = () => 'nervD'; return Object.assign(q, {u}); }, []); m.u.uK.value = k; m.u.uT.value = t; return <primitive object={m} attach="material" />; };
const MUA: K[] = [[0, [2.5, 13.7, -6.4], [0, 13.0, -0.35], 50], [2.2, [2.9, 13.1, -5.4], [0, 12.75, -0.4], 50], [3.9, [3.0, 12.9, -4.2], [0, 12.7, -0.45], 50], [5.6, [2.7, 11.9, -3.0], [0, 11.7, -0.35], 50], [7.0, [2.5, 10.85, -1.3], [0, 10.75, -0.2], 50], [8.0, [1.75, 10.7, -0.5], [0, 10.68, -0.12], 50]];
const MUB: K[] = [[16.6, [5.4, 15.4, -4.4], [0, 14.9, 0.1], 50], [18.0, [4.9, 16.4, -3.9], [0, 15.95, 0.15], 50], [19.4, [4.5, 16.7, -3.5], [0, 16.15, 0.15], 50], [21.0, [4.8, 16.7, -3.9], [0, 16.0, 0.15], 50]];
const MUL: K[] = [[19.9, [10.5, 4.6, -20.5], [0, -0.2, -13.9], 50], [21.1, [9.6, 3.4, -18.6], [0, -0.25, -13.3], 50], [22.2, [4.0, 0.8, -12.2], [0, -0.25, -10.9], 50], [23, [2.6, 0.2, -10.9], [0, -0.2, -10.68], 50]];
const MUC: K[] = [[29.8, [1.9, 10.9, -2.6], [0.1, 10.4, -0.3], 50], [31.2, [2.6, 9.9, -5.0], [0.35, 9.2, -0.4], 50], [32.6, [3.4, 7.6, -8.6], [0.4, 6.6, -0.3], 50], [33.8, [3.0, 8.0, -11.5], [0.2, 7.2, -0.2], 50], [35.6, [2.2, 10.4, -15.0], [0, 8.9, -0.1], 50], [38.6, [-1.6, 10.8, -16.6], [0, 8.9, -0.1], 50]];
const Cama: React.FC = () => { const g = unaVez('cama', () => { const q = new THREE.BoxGeometry(7.4, 1.5, 20, 90, 14, 200), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.max(0, Math.abs(x) - 3.2) / 0.5, az = Math.max(0, Math.abs(z) - 9.5) / 0.5, r = Math.min(1, Math.hypot(ax, az)); p.setY(i, y > 0 ? y * (1 - 0.35 * r * r) - 0.17 * Math.exp(-((x / 1.7) ** 2)) + 0.05 * Math.sin(x * 2.1 + z * 0.6) * Math.sin(z * 1.3) : y); } q.computeVertexNormals(); return q; });
  const al = unaVez('almoh', () => { const q = new THREE.SphereGeometry(1, 80, 50), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, 1.9 * Math.sign(x) * Math.pow(Math.abs(x), 0.55), 0.55 * y - 0.32 * Math.exp(-((x * 1.9) ** 2) * 2) * (y > 0 ? 1 : 0), 1.0 * Math.sign(z) * Math.pow(Math.abs(z), 0.6)); } q.computeVertexNormals(); return q; });
  return <><mesh geometry={g} position={[0, -2.05, -8.6]}><meshPhysicalMaterial color="#2a4a74" roughness={0.95} sheen={0.2} sheenColor="#8fb8ea" /></mesh><mesh geometry={al} position={[0, -1.35, -16.7]}><meshPhysicalMaterial color="#4d6a92" roughness={0.9} sheen={0.8} sheenColor="#dcecff" /></mesh></>; };
const Mundo: React.FC<{t: number; noche?: boolean}> = ({t, noche}) => {
  useUnDibujo();
  const e = noche ? 2 : t < 9 ? 0 : t < 25 ? 1 : 3, baja = e === 1 ? paso(t, 17.5, 19.7) : e === 0 ? 0.5 - 0.5 * paso(t, 0.2, 2.6) : e === 2 ? 1 : 0, S = 1 - 0.030 * baja, B = 9.7;
  const fin = e === 3 ? paso(t, 33.8, 35.4) : 0, dol = e === 3 ? 0.02 + 0.98 * paso(t, 30.6, 32.8) : 0, luz = e === 3 ? 0.35 + 0.65 * fin : e === 1 ? 0.9 : 1, onda = e === 0 ? tr(t, [[3.9, 9.2], [4.0, 9.2]]) + (t > 4.0 && t < 6.6 ? 6.4 - 6.4 * paso(t, 4.0, 6.5) : 0) : 9.2;
  const cuerpo = <group position={[0, B * (1 - S), 0]} scale={[1, S, 1]}>
    <Cristal g={geo('piel')} f={e === 2 ? 0.8 : 0.85} color="#2f9dff" cerca={[0.7, 2.6]} />
    {HU.map((k) => k === 'discos' ? <React.Fragment key={k}><mesh geometry={G[k]!}><MatDisco luz={luz} onda={onda} /></mesh><mesh geometry={G[k]!} renderOrder={12}><Brilla luz={luz} onda={onda} /></mesh></React.Fragment> : k !== 'columna' && !(e === 3 && k === 'cadera') ? <Cristal key={k} g={G[k]!} f={k === 'craneo' ? 0.75 : 0.5} color="#8fbce8" pot={1.5} cerca={[0.7, 2.4]} orden={5} /> : <mesh key={k} geometry={G[k]!}><MatCarne bulto={0.42} poro={11} brillo={0.3} borde="#8fc4ff" bf={k === 'columna' ? 0.35 : 0.22} tinte={C('#e9d6b4').multiplyScalar(k === 'columna' ? 1 : 0.5).getStyle()} /></mesh>)}
    {e === 3 && [1, -1].map((s) => <mesh key={s} geometry={Nervio(s)}><MatNervio k={s > 0 ? dol * (1 - fin) : 0} t={t} /></mesh>)}
  </group>;
  return <>
    <Camara c={[MUA, MUB, MUL, MUC][e]} t={t} bra={0.012} sube={e === 3 ? 0.03 : 0.06} /><Ambiente i={0.42} />
    <ambientLight intensity={0.25} color="#9cc8ff" />{e === 2 ? <><directionalLight position={[6, 9, -14]} intensity={2.3} color="#cfe0ff" /><directionalLight position={[-6, 4, -20]} intensity={1.4} color="#5aa0ff" /><pointLight position={[2.5, 1.5, -10]} intensity={6} color="#ffd9a0" /></> : <><directionalLight position={[6, 17, -8]} intensity={2.7} color="#fff0de" /><directionalLight position={[-6, 13, 5]} intensity={2.4} color="#3fb2ff" /><pointLight position={[-2.5, 8.6, -4]} intensity={12} color="#ff9a55" /></>}
    {e === 2 ? <><group rotation={[-Math.PI / 2, 0, 0]}>{cuerpo}</group><Cama /></> : cuerpo}
    {/* así medías por la mañana */}
    {e === 1 && baja > 0.02 && <Cristal g={geo('piel')} f={0.55 * paso(baja, 0.02, 0.25)} color="#ffc96a" pot={3.2} cerca={[0.7, 2.0]} orden={9} />}
    <Puntos n={220} tam={0.045} op={0.4} color="#8fc9ff" f={(i) => (e === 2 ? [(azar(i) - 0.5) * 9, azar(i + 300) * 5, -20 + 20 * azar(i + 700)] : [(azar(i) - 0.5) * 9, (e === 3 ? 0 : 8) + ((azar(i + 300) * 17 + t * 0.12) % (e === 3 ? 18 : 10)), (azar(i + 700) - 0.5) * 9])} />
  </>;
};

// ---------- disco por dentro (1 unidad = 1 cm) ----------
const COA: K[] = [[6.7, [15.5, 1.0, -1.5], [0, 0.1, -0.6], 40], [8.0, [11.5, 1.4, 4.2], [0, 0, 0], 40], [9.2, [9.2, 1.1, 4.8], [0, 0, 0], 40], [10.4, [9.6, 0.5, 1.6], [0, 0, -0.2], 40], [12.0, [7.6, 0.3, 0.5], [0, 0, -0.2], 40], [13.0, [12.0, 0.4, 0.3], [0, 0.1, -0.6], 40], [14.4, [11.6, 0.3, 0.2], [0, 0.0, -0.5], 40], [15.8, [6.8, 0.35, 0.4], [0, 0.3, -0.1], 40], [17.6, [6.2, 0.45, 0.2], [0, 0.4, -0.1], 40]];
const COB: K[] = [[21.4, [11.5, 0, -0.4], [0, 0, -0.4], 40], [22.8, [8.0, 0.2, -0.2], [0, 0, -0.2], 40], [24.5, [8.8, 0.1, -0.2], [0, 0, -0.3], 40], [25.6, [9.6, 0.4, -1.2], [0, 0, -1.0], 40], [26.9, [6.6, 0.4, -1.7], [0, -0.05, -1.4], 40], [28.6, [5.4, 0.3, -2.3], [0, -0.1, -1.75], 40], [31.0, [7.6, 0.3, -2.4], [0, 0, -1.7], 40]];
const Corte: React.FC<{t: number}> = ({t}) => {
  const e = t < 20 ? 0 : 1;
  const d: ED = e === 0 ? {t, corte: 3.0 - 3.0 * paso(t, 9.0, 10.3), alt: tr(t, [[12.75, 1.22], [13.9, 1.0], [14.4, 1.0], [17, 0.84]]), bul: tr(t, [[12.75, 0.05], [13.9, 0.14], [14.4, 0.14], [17, 0.15]]), hid: tr(t, [[14.3, 1], [17.0, 0.35]]), her: 0, rojo: 0, flujo: sube(t, 14.3, 15.2, 17.2, 18), luz: 0.8 * sube(t, 6, 7, 9.4, 10.2)}
    : {t, corte: 0, alt: tr(t, [[22.0, 0.84], [24.2, 1.24], [25.0, 1.24], [26.6, 0.98]]), bul: tr(t, [[22.0, 0.15], [24.2, 0.06], [25.0, 0.06], [26.6, 0.10]]), hid: tr(t, [[21.9, 0.35], [24.0, 1]]), her: tr(t, [[25.0, 0], [25.9, 0.28], [26.3, 0.30], [27.9, 1]]), rojo: paso(t, 27.4, 28.4), flujo: -sube(t, 21.6, 22.2, 24.0, 24.8), luz: 0};
  const rol = e === 0 ? 0 : (Math.PI / 2) * (1 - paso(t, 24.5, 25.9));
  return <><Camara c={[COA, COB][e]} t={t} rol={rol} bra={0.03} sube={0.05} />
    <hemisphereLight intensity={0.4} color="#e6f2ff" groundColor="#3a2418" /><directionalLight position={[10, 11, 9]} intensity={2.0} color="#fff0de" /><directionalLight position={[8, -6, -9]} intensity={0.7} color="#5ab4ff" /><pointLight position={[5, 1.5, 2]} intensity={9} color="#ffe2c4" distance={16} />
    <Vertebras e={d} /><Discos e={d} /><Tapa e={d} /><Bulto e={d} /><Nervios e={d} />
    <Agua e={d} sale={e === 0 ? sube(t, 14.2, 14.9, 17.2, 18) : 0} entra={e === 1 ? sube(t, 21.6, 22.2, 24.0, 24.7) : 0} />
    <Puntos n={120} tam={0.05} op={0.3} color="#8fc9ff" f={(i) => [-6 + 10 * azar(i), -7 + 14 * mod1(azar(i + 30) + t * 0.01), -8 + 13 * azar(i + 60)]} />
  </>;
};

export const ReelDiscos: React.FC = () => {
  useFuente();
  const o1 = useMallas(), o2 = useHuesos(), o3 = useVertebra(), ok = o1 && o2 && o3, f = useCurrentFrame(), {fps} = useVideoConfig(), tv = f / fps, t = aDiseno(tv);
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(0,2,6,.6) 100%)'}} />, azul = 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)', noche = 'radial-gradient(ellipse at 50% 40%, #12264e 0%, #0a1430 55%, #03050f 100%)', verde = 'radial-gradient(ellipse at 50% 46%, #0d3b46 0%, #06202b 55%, #020a10 100%)';
  const CAP: [React.FC<{t: number}>, number, number, number, string, boolean][] = [[Mundo, -2, -1, 7.9, azul, true], [Corte, 7.0, 7.8, 17.5, verde, false], [Mundo, 16.7, 17.45, 20.9, azul, true], [Noche, 20.15, 20.85, 22.5, noche, true], [Corte, 21.65, 22.4, 31.0, verde, false], [Mundo, 30.2, 30.95, 99, azul, true]];
  return <AbsoluteFill style={{background: '#02060c'}}>
    {ok && CAP.map(([Q, a, b, z, fo, lona], i) => { const k = paso(t, a, b); return t >= a && t < z && k > 0.002 ? <Abre key={i} k={k}><AbsoluteFill style={{background: fo}} /><AbsoluteFill>{lona ? <Lona><Q t={t} /></Lona> : <Lienzo amb={0.38}><Q t={t} /></Lienzo>}</AbsoluteFill>{vi}</Abre> : null; })}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {TXT.map(([s, x, y], i) => (tv >= x && tv < y ? <Texto key={s} s={s} t={tv - x} dur={y - x} px={i ? 50 : 66} ya={!i} /> : null))}
  </AbsoluteFill>;
};
const Noche: React.FC<{t: number}> = ({t}) => <Mundo t={t} noche />;
