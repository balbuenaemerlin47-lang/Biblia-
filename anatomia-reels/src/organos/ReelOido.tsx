// Reel vertical "Hay un caracol dentro de tu oído": cabeza → canal → tímpano → huesitos → caracol → células con pelitos → cerebro → cuerpo.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, barrido, C, clamp, curva, Instancias, LENTE, Lienzo, MatCarne, mod1, Niebla, Ojo, paso, pintar, Puntos, sube, tubo, unaVez, V} from './Base2';
import {Abre, Lona} from './Completo';
import HUE from './huesos.json';
import OID from './oido.json';
import {Ambiente, camaraEn, K, lat, useUnDibujo} from './Muestra';
import {Cristal, geo, Tejido, useMallas, Vaso, vasosRojos} from './Piezas';
import {Texto} from './ReelIntestino';

export const FIN_OIDO = 41;
type G3 = Record<string, THREE.BufferGeometry>;
const G: G3 = {};
let carga: Promise<void> | null = null;
type M = {v: number; i: number; n: number; c: number; t: number};
const leer = async (k: string, m: M, url: string, e: number) => {
  const b = await (await fetch(staticFile(url))).arrayBuffer(), g = new THREE.BufferGeometry(), p = new Float32Array(b.slice(0, m.v * 12)); if (e !== 1) for (let i = 0; i < p.length; i++) p[i] *= e;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1)); g.computeBoundingSphere(); G[k] = g;
};
const PIEZAS = ['martillo', 'yunque', 'estribo', 'laberinto', 'cavidad', 'oreja'], HU = ['craneo', 'columna', 'costillas', 'esternon', 'resto', 'cadera'];
const cargar = () => (carga ??= Promise.all([...PIEZAS.map((k) => leer(k, (OID as unknown as Record<string, M>)[k], `oido/${k}.bin`, 1)), ...HU.map((k) => leer(k, (HUE as unknown as Record<string, M>)[k], `organos/${k}.bin`, 10))]).then(() => undefined));
const useOido = () => {
  const [ok, set] = React.useState(!!G.resto && !!G.oreja);
  React.useEffect(() => { if (ok) return; const h = delayRender('oido'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]);
  return ok;
};

// caracol dorado y translúcido; p = avance del pulso por el líquido (0 ventana, 1 punta)
const MatCaracol: React.FC<{p: number; f?: number; es?: number; v?: number}> = ({p, f = 1, es = 0, v = 1}) => {
  const m = useMemo(() => {
    const u = {uP: {value: 0}, uF: {value: 1}, uV: {value: 1}, uE: {value: 0}}, q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.18, transparent: true});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uP,uF,uV,uE;')
        .replace('#include <color_fragment>', 'vec3 dC=vColor.rgb; diffuseColor.rgb=mix(vec3(.62,.42,.22),vec3(.95,.50,.07),dC.g)*(.25+.75*dC.b);')
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.); outgoingLight*=uV; outgoingLight+=vec3(1.,.62,.16)*fr*(.35+.75*dC.g)*uF; float pu=exp(-pow((dC.r-uP)/.055,2.)); float es=smoothstep(uP+.01,uP-.35,dC.r)*step(.001,uP); float lz=.45+.55*dot(outgoingLight,vec3(.4)); outgoingLight=mix(outgoingLight,vec3(.0,.30,.62)*lz,es*uE*(.1+.9*dC.g)); outgoingLight=mix(outgoingLight,vec3(.18,.82,1.15)*(.5+.6*lz),pu*.85*(.1+.9*dC.g));\n#include <opaque_fragment>`); };
    q.customProgramCacheKey = () => 'caracol'; return Object.assign(q, {u});
  }, []);
  m.u.uP.value = p; m.u.uF.value = f; m.u.uV.value = v; m.u.uE.value = es;
  return <primitive object={m} attach="material" />;
};
// movimiento de la cadena: el sonido hace vibrar el tímpano
const vib = (t: number) => (sube(t, 5.6, 6.6, 10.4, 11.4) * 0.8 + sube(t, 11.2, 12, 14.2, 14.8) * 0.35 + sube(t, 16.0, 16.8) * 1.0) * Math.sin(t * 13) * (0.75 + 0.25 * Math.sin(t * 3.1));

// ---------- cabeza y cuerpo ----------
const OX = 0.4, OY = 15.95, OZ = -0.02;
const CAM: K[] = [
  [0, [0.46, 16.02, 0.46], [0.312, 15.918, -0.01], 50], [0.9, [0.58, 16.04, 0.56], [0.325, 15.92, -0.01], 50], [2.0, [1.5, 16.12, 1.15], [0.38, 15.93, -0.04], 50], [3.1, [2.05, 16.0, 0.35], [0.5, 15.94, -0.05], 50], [4.2, [0.98, 15.95, -0.02], [0.4, 15.95, -0.02], 50],
  [26.8, [1.3, 15.85, 0.5], [0.25, 15.95, -0.05], 50], [28.2, [2.0, 16.25, 1.35], [0.15, 16.15, -0.05], 50], [30.2, [2.7, 16.35, 0.9], [0.1, 16.15, -0.08], 50], [31.8, [2.9, 16.3, 0.3], [0.1, 16.1, -0.08], 50],
  [36.0, [1.6, 16.0, 1.6], [0.1, 15.9, 0], 50], [37.6, [1.2, 15.6, 4.6], [0.05, 15.2, 0], 50], [39.4, [0.6, 13.2, 10.2], [0, 12.6, 0], 50], [41.2, [0.2, 12.6, 12.6], [0, 12.0, 0], 50],
];
const Camara: React.FC<{t: number}> = ({t}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera, q = camaraEn(CAM, t);
  c.position.set(q[0] + 0.006 * Math.sin(t * 0.9), q[1] + 0.006 * Math.sin(t * 1.3 + 1), q[2]); c.lookAt(q[3], q[4], q[5]); c.fov = q[6]; c.near = 0.02; c.far = 90; c.updateProjectionMatrix();
  return null;
};
const NER = [[[0.28, 15.95, 0.0], [0.17, 15.9, -0.06], [0.07, 15.82, -0.12], [0.06, 15.95, -0.14], [0.09, 16.12, -0.12], [0.26, 16.2, -0.08], [0.5, 16.17, -0.04], [0.63, 16.13, 0.0]], [[0.28, 15.95, 0.0], [0.17, 15.9, -0.06], [0.05, 15.82, -0.12], [-0.05, 15.95, -0.14], [-0.09, 16.12, -0.12], [-0.26, 16.2, -0.08], [-0.5, 16.17, -0.04], [-0.63, 16.13, 0.0]]];
const limpia = (r: THREE.WebGLRenderer) => r.clearDepth();
const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const cer = sube(t, 27.2, 28.2), oye = t > 26 ? paso(t, 28.2, 30.0) : 0, fin = paso(t, 37.0, 38.6), L = lat(t), pu = t < 5 ? mod1(t / 2.4) * 1.25 : mod1(t / 1.6) * 1.25, tj = 0.72 + 0.28 * Math.sin(t * 4);
  const nervios = unaVez('nervO', () => NER.map((p) => curva(p))), av = t > 36 ? 1 : paso(t, 27.4, 29.0);
  return <>
    <Camara t={t} /><Ambiente i={0.42} />
    <ambientLight intensity={0.24} color="#9cc8ff" /><directionalLight position={[4, 19, 8]} intensity={2.6} color="#fff0de" /><directionalLight position={[-6, 15, -7]} intensity={2.6} color="#3fb2ff" />
    <pointLight position={[1.15, 16.25, 0.25]} intensity={2.6 * oye * tj} color="#ffb13a" distance={2} />
    <Cristal g={geo('piel')} f={0.95} barrido={t > 38.4 ? 17.6 - (t - 38.4) * 6 : -99} cerca={[0.2, 0.9]} />
    <Cristal g={G.craneo} f={(t < 27 ? 0.5 : 0.18) * (1 - 0.6 * fin)} color="#bcd4ff" pot={1.6} cerca={[0.2, 0.9]} orden={7} />
    <Tejido k="cerebro" e={{v: 0.45 + 0.55 * cer, holo: 0.75 * (1 - cer), luz: 0.15 + 0.55 * oye * tj, color: cer > 0.3 ? '#ffb13a' : '#3fa0ff', cerca: t < 5 ? 0.35 : 0}} brillo={0.5} poro={14} />
    {t > 36.5 && <><Tejido k="corazon" e={{v: 0.95, luz: 0.5 * L, color: '#ff3a2a', latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]}} brillo={0.85} poro={20} /><Tejido k="grandes" e={{v: 0.95}} brillo={0.6} /><Vaso g={vasosRojos()} color="#c4242a" f={0.7} />
      {['columna', 'costillas', 'esternon', 'cadera', 'resto'].map((k) => <mesh key={k} geometry={G[k]}><MatCarne bulto={0.42} poro={11} brillo={0.28} borde="#8fc0ff" bf={0.35} /></mesh>)}</>}
    {/* oreja y caracol de cada lado */}
    {[1, -1].map((s) => <group key={s} scale={[s, 1, 1]}>
      <mesh geometry={G.oreja} position={[0.665, 15.98, -0.06]} rotation={[0, Math.PI / 2 - 0.12, 0]} renderOrder={9}><MatCarne bulto={0.25} poro={26} brillo={0.35} borde="#7cc4ff" bf={1.0} op={t < 27 || t > 36 ? 0.82 : 0.4} tinte="#ffd9c4" /></mesh>
      {(s > 0 || t > 36 || t < 5) && <mesh geometry={G.laberinto} position={[OX, OY, OZ]} rotation={[0, Math.PI / 2, 0]} scale={0.02} renderOrder={20} onBeforeRender={limpia as never}><MatCaracol p={pu} f={0.8 + 0.3 * tj} v={1.1} /></mesh>}
    </group>)}
    {/* la señal va del caracol al cerebro */}
    {(t > 26 || t < 0) && nervios.map((c, i) => <React.Fragment key={i}>
      <mesh geometry={unaVez('nervG' + i, () => new THREE.TubeGeometry(c, 90, 0.011, 8))} renderOrder={21}><meshBasicMaterial color="#ffcf6a" transparent opacity={0.4 * Math.max(cer, fin)} depthTest={false} /></mesh>
      <Puntos n={170} tam={0.055} op={0.95 * Math.max(cer, 0.5 * fin)} color="#ffe08a" encima f={(j) => { const u = av * mod1(azar(j * 1.7) + t * 0.55), p = c.getPointAt(clamp(u)); return [p.x + (azar(j + 60) - 0.5) * 0.02, p.y + (azar(j + 160) - 0.5) * 0.02, p.z + (azar(j + 260) - 0.5) * 0.02]; }} brillo={(j) => 0.4 + 0.6 * azar(j)} /></React.Fragment>)}
    {oye > 0.01 && t < 34 && [1, -1].map((s) => <Puntos key={s} n={150} tam={0.075} op={0.85 * oye * (s > 0 ? 1 : 0.6)} color="#ffc24a" encima f={(j) => { const a = azar(j) * 6.283 + t * 0.4, r = 0.17 * Math.sqrt(azar(j + 9)) * (1 + 0.15 * Math.sin(t * 5)); return [s * (0.66 - 0.4 * r), 16.13 + r * 0.62 * Math.sin(a), r * 1.2 * Math.cos(a)]; }} brillo={(j) => 0.25 + 0.75 * azar(j + 4) * (0.6 + 0.4 * Math.sin(t * 9 + j))} />)}
    {/* ondas de sonido que llegan a la oreja */}
    {[0, 1, 2, 3, 4, 5].map((i) => { const u = mod1(i / 6 + t * 0.55), op = (t < 5 ? 1 : fin) * Math.sin(Math.PI * u) * 0.5; return op > 0.01 ? [1, -1].map((s) => (s < 0 && t < 5 ? null : <mesh key={s * (i + 1)} position={[s * (0.72 + 0.85 * (1 - u)), OY, OZ]} rotation={[0, Math.PI / 2, 0]} renderOrder={22}><torusGeometry args={[0.08 + 0.36 * (1 - u), 0.0042, 8, 80]} /><meshBasicMaterial color="#2fa8ff" transparent opacity={op * 1.5} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>)) : null; })}
    <Puntos n={240} tam={0.04} op={0.4} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 7, 9 + ((azar(i + 300) * 9 + t * 0.12) % 9), (azar(i + 700) - 0.5) * 7]} />
  </>;
};

// ---------- canal, tímpano y huesitos ----------
const ME: K[] = [
  [3.0, [1.0, -0.3, 16.5], [0.5, 0.2, 10], 56], [4.6, [0.55, 0.15, 12.0], [-0.1, 0.35, 6], 56], [6.0, [-0.1, 0.35, 7.6], [0, 0, 1], 54], [7.1, [-0.05, 0.1, 5.4], [0, 0.0, 0], 54], [7.75, [-0.6, 0.7, 1.6], [0.1, 1.2, -1.2], 58], [8.6, [-3.7, 1.8, -2.4], [0.75, 1.1, -1.95], 66],
  [10.3, [-4.15, 1.9, -3.0], [0.8, 0.95, -2.1], 66], [11.6, [-2.0, 2.7, -3.0], [1.05, 0.15, -3.0], 56], [13.8, [-1.25, 2.95, -3.02], [1.0, -0.05, -3.02], 56], [15.2, [-1.22, 2.92, -3.02], [0.98, -0.05, -3.02], 56], [15.8, [-1.2, 2.9, -3.02], [0.98, -0.05, -3.02], 56], [16.8, [-1.9, 2.0, 0.9], [-0.1, -0.8, -4.7], 60], [18.0, [-1.6, 1.3, 1.2], [-0.5, -1.1, -5.4], 60], [19.1, [-1.5, -0.1, -2.4], [-1.25, -0.4, -6.2], 56],
];
const canal = () => tubo('canalO', () => curva([[1.3, -0.8, 18], [0.8, 0.1, 13.5], [0.3, 0.35, 10], [-0.2, 0.35, 6], [-0.03, 0.03, 2.6], [0, 0, 1.2], [0, 0, -0.1]]), (u, a) => (1.75 + 1.5 * (1 - paso(u, 0, 0.35)) + 0.36 * paso(u, 0.78, 0.9)) * (1 + 0.03 * Math.sin(a * 3 + u * 17) + 0.022 * Math.sin(a * 7 - u * 41)), (u, a, c) => { const p = 0.5 + 0.5 * Math.sin(a * 5 + u * 31) * Math.sin(u * 47 + a); c.set('#b9715a').lerp(C('#efc0a2'), p * 0.75); }, 260, 90);
const disco = (tt: number) => { // tímpano: cono suave que vibra
  const g = unaVez('timp', () => { const h = new THREE.CircleGeometry(2.36, 120, 0, Math.PI * 2), n = 46, m = 120, P: number[] = [], X: number[] = [], K2: number[] = []; h.dispose(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const r = (i / n) * 2.38, a = (j / m) * 6.2832; P.push(r * Math.cos(a), r * Math.sin(a), 0); const x = r * Math.cos(a), y = r * Math.sin(a), rad = 0.5 + 0.5 * Math.sin(a * 60), va = Math.exp(-(((Math.abs(x) - 0.16) / 0.05) ** 2)) * (y > -0.3 ? 1 : 0) + 0.7 * Math.exp(-(((r - 2.1) / 0.06) ** 2)), c = C('#a8705f').lerp(C('#f0d3bd'), 0.25 + 0.5 * rad * (r / 2.4) + 0.25 * Math.exp(-((r - 1.1) ** 2))).lerp(C('#b0383a'), 0.55 * va); K2.push(c.r, c.g, c.b); if (i < n && j < m) { const k = i * (m + 1) + j; X.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(K2, 3)); q.setIndex(X); return q; });
  const p = g.attributes.position as THREE.BufferAttribute, d = vib(tt), A = sube(tt, 5.6, 6.6, 10.4, 11.4);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) / 2.38, e = Math.hypot(x, y + 0.3); p.setZ(i, 0.2 - 0.2 * r * r - 0.78 * Math.max(0, 1 - e / 2.5) ** 1.25 + (1 - r * r) * (0.11 * d + 0.07 * A * Math.sin(e * 6.5 - tt * 17))); }
  p.needsUpdate = true; g.computeVertexNormals(); return g;
};
const Medio: React.FC<{t: number}> = ({t}) => {
  const q = camaraEn(ME, t), d = vib(t), ang = 0.055 * d, eje = [0.1, 3.15, -1.0] as const, hero = sube(t, 11.0, 11.8, 15.6, 16.4), pared = 1 - paso(t, 15.95, 17.0), zE = 0.13 * d - 0.28 * sube(t, 16.7, 17.0, 17.3, 17.9), pasa = paso(t, 7.35, 7.95), pul = t < 16.7 ? 0 : (t - 16.75) * 0.62;
  const cad = (h: number) => <MatCarne bulto={0.22} poro={9} brillo={0.45} borde="#ffb04a" bf={0.25 + 0.9 * h} emis="#ff8a1a" ei={0.16 * h} tinte={C('#fff').lerp(C('#ffc873'), 0.45 * h).multiplyScalar(1 - 0.35 * hero * (1 - h)).getStyle()} />;
  return <Lienzo amb={0.36}>
    <Niebla color="#160605" d={t < 7.5 ? 0.06 : 0.045} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.16 + 0.24 * paso(t, 7.2, 8.4)} color="#ffdcc4" /><pointLight position={[q[0] - 0.5, q[1] + 1.1, q[2] + 0.6]} intensity={3.2 + 5.5 * paso(t, 7.2, 8.4)} color="#fff2e0" /><pointLight position={[-1.5, 3.6, -0.5]} intensity={paso(t, 7, 8.4) * 16} color="#ffd9b8" /><pointLight position={[2.5, -1.8, -2.4]} intensity={paso(t, 7, 8.4) * 10} color="#ff7a5a" /><pointLight position={[0, 0.6, 2.6]} intensity={9 * (1 - paso(t, 7.6, 8.6))} color="#ffe6c8" /><pointLight position={[-3.4, 1.8, -3.2]} intensity={9 * paso(t, 16.8, 17.8)} color="#ffd08a" />
    {t < 9.5 && <mesh geometry={canal()}><MatCarne dentro bulto={0.42} poro={3.4} brillo={0.4} borde="#ffc4a8" bf={0.3} /></mesh>}
    {/* pelos finos de la entrada del canal */}
    {t < 6 && <Instancias geo={unaVez('pelC', () => barrido(curva([[0, 0, 0], [0, 0.35, -0.12], [0, 0.62, -0.45]]), (u) => 0.016 * (1 - u) + 0.002, 10, 6))} n={120} f={(i) => { const a = azar(i) * 6.283, z = 15.5 - 5.0 * azar(i + 40), r = 1.75 + 1.5 * (1 - paso((18 - z) / 17.3, 0, 0.35)), x0 = 0.3 + (z - 10) * 0.13, y0 = 0.3 - Math.max(0, z - 12) * 0.12; return {p: [x0 + Math.cos(a) * r, y0 + Math.sin(a) * r, z], r: [0, 0, a + Math.PI / 2 + 0.05 * Math.sin(t * 6 + i)], s: 0.8 + 0.7 * azar(i + 9)}; }}><meshStandardMaterial color="#5a3a26" roughness={0.6} /></Instancias>}
    {t > 5.2 && pared > 0.01 && <mesh geometry={G.cavidad} renderOrder={5}><MatCarne bulto={0.42} poro={3.2} brillo={0.85} borde="#ff9a80" bf={0.3} op={pared} tinte={C('#fff').multiplyScalar(1 - 0.3 * hero).getStyle()} /></mesh>}
    {pasa < 0.99 && <mesh geometry={disco(t)} renderOrder={3}><meshPhysicalMaterial vertexColors side={THREE.DoubleSide} roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.25} transparent opacity={0.9 * (1 - pasa)} emissive="#a8503a" emissiveIntensity={0.1} /></mesh>}
    {t > 7.9 && <mesh geometry={disco(t)} renderOrder={3}><meshPhysicalMaterial vertexColors side={THREE.DoubleSide} roughness={0.35} clearcoat={0.6} transparent opacity={0.72 * paso(t, 8.3, 8.9) * (1 - paso(t, 16.2, 16.8))} /></mesh>}
    <group position={[...eje]} rotation={[ang, 0, 0]}><group position={[-eje[0], -eje[1], -eje[2]]}><mesh geometry={G.martillo}>{cad(sube(t, 8.6, 9.0, 10.0, 10.8))}</mesh><mesh geometry={G.yunque}>{cad(sube(t, 9.0, 9.4, 10.2, 11.0))}</mesh></group></group>
    <mesh geometry={G.estribo} position={[0, 0, zE]}>{cad(Math.max(hero * (0.8 + 0.2 * Math.sin(t * 4)), sube(t, 9.4, 9.8, 10.4, 11), 0.8 * sube(t, 16.4, 16.8)))}</mesh>
    {/* medida del estribo: tres milímetros */}
    {t > 14 && t < 16.5 && (() => { const k = paso(t, 14.4, 15.1), o = sube(t, 14.4, 14.7, 15.8, 16.2), z0 = -2.02, z1 = z0 - 1.78 * k; return <group position={[0.55, -0.12, 0]}>{[[0, 0, (z0 + z1) / 2, 0.018, 0.018, Math.abs(z1 - z0)], [0, 0, z0, 0.02, 0.17, 0.02], [0, 0, z1, 0.02, 0.17, 0.02]].map((b, i) => <mesh key={i} position={[b[0], b[1], b[2]]} renderOrder={30}><boxGeometry args={[b[3], b[4], Math.max(0.001, b[5])]} /><meshBasicMaterial color="#ffd02e" transparent opacity={o} depthTest={false} fog={false} /></mesh>)}</group>; })()}
    {t > 15.8 && <mesh geometry={G.laberinto} renderOrder={2}><MatCaracol es={0.96} p={pul} f={paso(t, 16.2, 17.2)} v={0.4 + 0.75 * paso(t, 16.2, 17.2)} /></mesh>}
    {/* ondas de aire que viajan por el canal hasta el tímpano */}
    {t < 8 && Array.from({length: 9}, (_, i) => { const u = mod1(i / 9 + t * 0.5), z = 15 - 14.6 * u, y0 = z > 6 ? 0.3 : 0.3 * z / 6, x0 = z > 6 ? (z - 7) * 0.11 : -0.1 * (z / 6), op = 0.55 * Math.sin(Math.PI * clamp(u * 1.02)) * paso(q[2] - z, 0.3, 1.6) * (1 - paso(t, 7.2, 7.7)); return op > 0.01 ? <mesh key={i} position={[x0, y0, z]} renderOrder={5}><torusGeometry args={[1.18 + 0.12 * Math.sin(t * 8 + i), 0.024, 10, 90]} /><meshBasicMaterial color="#1f9dff" transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></mesh> : null; })}
    <Puntos n={320} tam={0.05} op={0.6 * (1 - paso(t, 7.4, 8.4))} color="#9fe6ff" encima f={(i) => { const z = 15 * azar(i), a = azar(i + 5) * 6.283, r = 1.3 * Math.sqrt(azar(i + 90)); return [(z > 6 ? (z - 7) * 0.11 : 0) + r * Math.cos(a), 0.25 + r * Math.sin(a), z + 0.28 * Math.sin(z * 3.9 + t * 14)]; }} brillo={(i) => 0.3 + 0.7 * azar(i + 3)} />
  </Lienzo>;
};

// ---------- dentro del caracol: la ola y las células con pelitos ----------
type U = Record<'uT' | 'uA' | 'uBe' | 'uCz' | 'uD' | 'uG' | 'uR', {value: number}>;
const UN: U = {uT: {value: 0}, uA: {value: 0}, uBe: {value: 0}, uCz: {value: 0}, uD: {value: 0}, uG: {value: 0}, uR: {value: 0}};
const ondaJS = (z: number) => UN.uA.value * Math.sin(z * 1.05 + UN.uT.value * 5.2) * (0.6 + 0.4 * Math.sin(z * 0.31 + UN.uT.value * 1.5));
const GLO = `uniform float uT,uA,uBe,uCz,uD,uG,uR; float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float onda(float z){return uA*sin(z*1.05+uT*5.2)*(.6+.4*sin(z*.31+uT*1.5));}`;
type Modo = 'piso' | 'pelo' | 'cuerpo' | 'pared' | 'fibra';
const Mat: React.FC<{modo: Modo; brillo?: number; op?: number; emis?: string; ei?: number; dentro?: boolean; rug?: number}> = ({modo, brillo = 0.6, op = 1, emis = '#000', ei = 0, dentro, rug = 0.4}) => {
  const m = useMemo(() => {
    const q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: rug, clearcoat: brillo, clearcoatRoughness: 0.25, side: dentro ? THREE.BackSide : THREE.FrontSide, transparent: op < 1, depthWrite: op > 0.6});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, UN);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLO} varying float vD,vH; varying vec3 vW;`)
        .replace('#include <begin_vertex>', `vec3 transformed=position; vH=0.; vD=0.;
          #ifdef USE_INSTANCING
          vec3 ip=vec3(instanceMatrix[3]); float se=hh(vec2(floor(ip.x*10.+.5),floor(ip.z*20.+.5))); vD=smoothstep(se,se+.10,uD);
          #endif
          ${modo === 'pelo' ? `{ vH=clamp(position.y/.62,0.,1.); float w=onda(ip.z), v=onda(ip.z+.5)*1.; float h2=vH*vH; transformed.x+=h2*(v*1.5)*(1.-vD); transformed.y-=h2*abs(v)*.35*(1.-vD);
            float a=vD*(1.25+.6*hh(position.xz+ip.xz)), dir=hh(ip.zx+floor(position.xz*9.))*6.283, y=transformed.y*(1.-.94*vD); transformed.y=y*cos(a)+.02*vD; transformed.xz+=vec2(cos(dir),sin(dir))*y*sin(a); }` : ''}`)
        .replace('#include <project_vertex>', `vec4 wP=vec4(transformed,1.);
          #ifdef USE_INSTANCING
          wP=instanceMatrix*wP;
          #endif
          ${modo === 'pared' ? '' : 'wP.y+=onda(wP.z)*smoothstep(-4.5,-.6,wP.y);'} { float dz=wP.z-uCz; wP.x-=uBe*dz*dz; } vW=wP.xyz; vec4 mvPosition=viewMatrix*wP; gl_Position=projectionMatrix*mvPosition;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GLO} varying float vD,vH; varying vec3 vW;`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.13,.11),vD*${modo === 'pelo' ? '.8' : '.72'});`)
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.2); float w=onda(vW.z); float viva=1.-vD;
          ${modo === 'pelo' ? 'outgoingLight+=vec3(1.,.72,.30)*(pow(vH,2.)*(.18+1.1*uG*smoothstep(.02,.14,abs(w)))+fr*.35)*viva;' : modo === 'cuerpo' ? 'outgoingLight+=vec3(1.,.55,.38)*fr*.6*viva; outgoingLight+=vec3(1.,.68,.22)*uG*.35*viva*smoothstep(.02,.14,w);' : modo === 'piso' ? 'outgoingLight*=mix(vec3(.62,.26,.24),vec3(1.),smoothstep(-.34,-.06,vW.y-w)); outgoingLight+=mix(vec3(.12,.62,.75),vec3(.95,.12,.05),uR)*smoothstep(.35,1.,w/max(uA,.02))*.30*step(.01,uA); outgoingLight+=vec3(.9,.5,.4)*fr*.2;' : 'outgoingLight+=mix(vec3(.15,.6,.75),vec3(.9,.15,.08),uR)*fr*.35;'}
          #include <opaque_fragment>`); };
    q.customProgramCacheKey = () => 'cel' + modo; return q;
  }, [modo, brillo, op < 1, dentro, rug]);
  m.opacity = op; m.emissive.set(emis); m.emissiveIntensity = ei;
  return <primitive object={m} attach="material" />;
};
const une = (L: THREE.BufferGeometry[]) => { const p: number[] = [], n: number[] = [], c: number[] = [], x: number[] = []; for (const g of L) { const o = p.length / 3; p.push(...Array.from(g.attributes.position.array as Float32Array)); n.push(...Array.from(g.attributes.normal.array as Float32Array)); c.push(...Array.from(g.attributes.color.array as Float32Array)); x.push(...Array.from(g.index!.array).map((i) => i + o)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(x); return g; };
// penacho de pelitos: tres filas en escalera; en W las células externas, en línea las internas
const penacho = (int: boolean) => unaVez('pen' + int, () => { const L: THREE.BufferGeometry[] = [], n = int ? 8 : 9; for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, h = (int ? 0.62 : 0.5) * [1, 0.72, 0.46][f] * (0.94 + 0.1 * azar(i + f * 20)), r = int ? 0.0165 : 0.0135, z = u * (int ? 0.16 : 0.165), x = (int ? 0.03 * u * u : 0.15 * Math.abs(u) - 0.06) - f * (int ? 0.075 : 0.06), g = barrido(curva([[x, 0, z], [x, h * 0.5, z], [x, h, z]]), (k) => r * (1 - 0.25 * k) * (k < 0.06 ? 0.6 + 6 * k : k > 0.93 ? Math.sqrt(Math.max(0.02, 1 - ((k - 0.93) / 0.07) ** 2)) : 1), 28, 7); L.push(pintar(g, (v, c) => { c.set('#d98f5a').lerp(C('#fff0cf'), clamp(v.y / 0.5)); })); } return une(L); });
const tapa = () => unaVez('tapaC', () => pintar(new THREE.SphereGeometry(1, 28, 18), (v, c) => { c.set('#c7685c').lerp(C('#f4b89c'), clamp(0.5 + 0.5 * v.y)); }));
const frasco = (int: boolean) => unaVez('fra' + int, () => { const P = (int ? [[0, -1.5], [0.1, -1.47], [0.19, -1.35], [0.24, -1.1], [0.22, -0.8], [0.15, -0.5], [0.13, -0.25], [0.17, -0.02], [0.0, 0.02]] : [[0, -1.75], [0.08, -1.73], [0.14, -1.62], [0.155, -1.3], [0.145, -0.8], [0.15, -0.3], [0.165, -0.02], [0, 0.02]]).map(([x, y]) => new THREE.Vector2(x, y)); const g = new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(50), 26); return pintar(g, (v, c) => { c.set('#b8505a').lerp(C('#f2a48c'), clamp(1 + v.y / 1.6)); }); });
const FILAS = [-0.95, 0.55, 1.1, 1.65], PZ = 0.42;
const camino = (x: number): number[][] => [[x, 0.45, 0], [x, 0, 0], [x, -0.8, 0], [x, x < 0 ? -1.55 : -1.8, 0], [x * 0.5 - 0.75, -2.4, -0.35], [-1.55, -2.95, -1.2], [-1.75, -3.15, -2.6], [-1.75, -3.2, -6.5]];
const fibra = (k: number) => unaVez('fib' + k, () => pintar(barrido(curva(camino(FILAS[k]).slice(3)), (u) => 0.024 + 0.012 * u + 0.02 * Math.exp(-((u / 0.03) ** 2)), 40, 8), (v, c) => { c.set('#d8b070').lerp(C('#ffe9b8'), 0.5 + 0.5 * Math.sin(v.z * 9)); }));
const piso = () => unaVez('pisoC', () => { // mosaico de células de soporte alrededor de las filas
  const nx = 78, nz = 1900, W = 5.4, P: number[] = [], X: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -1.55 + (W * i) / nx, z = 12 - (84 * j) / nz; const ce = (a: number, b: number) => { const iz = Math.floor(b), ix = Math.floor(a); let m1 = 9, m2 = 9; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { const cx = ix + u + 0.5 + 0.34 * (azar((ix + u) * 7.1 + (iz + v) * 3.3 + 400) - 0.5), cz = iz + v + 0.5 + 0.34 * (azar((ix + u) * 2.7 + (iz + v) * 5.9 + 900) - 0.5), d = Math.hypot(a - cx, b - cz); if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; } return clamp((m2 - m1) / 0.35); }; const e = ce(x * 3.1 + 40, z * 3.1 + 200), borde = paso(x, 2.0, 3.8), izq = 1 - paso(x, -1.55, -1.3); P.push(x, 0.055 * Math.sqrt(e) - 0.04 + 0.9 * borde * borde - 0.35 * izq * izq + 0.12 * Math.exp(-(((x + 0.2) / 0.35) ** 2)), z); if (i < nx && j < nz) { const k = j * (nx + 1) + i; X.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(X); g.computeVertexNormals();
  return pintar(g, (v, c) => { const k = clamp((v.y + 0.04) / 0.055); c.set('#7a2f3a').lerp(C('#dd8f80'), Math.min(1, k)).lerp(C('#e8b48a'), 0.4 * clamp(v.x - 1.9)); });
});
const pared = () => tubo('parC', () => curva([[0.6, 0.6, 14], [0.6, 0.6, -10], [0.6, 0.6, -40], [0.6, 0.6, -80]]), (u, a) => 4.9 * (1 + 0.04 * Math.sin(a * 5 + u * 60) + 0.03 * Math.sin(a * 11 - u * 130) + 0.05 * Math.sin(u * 95)), (u, a, c) => { const p = 0.5 + 0.5 * Math.sin(a * 7 + u * 80) * Math.sin(u * 140 - a * 2); c.set('#4a1c30').lerp(C('#c4685e'), p * 0.7); }, 320, 90);
const tronco = () => tubo('troC', () => curva([[-1.75, -3.35, 14], [-1.75, -3.35, -20], [-1.75, -3.35, -80]]), (u, a) => 0.42 * (1 + 0.06 * Math.sin(a * 9 + u * 12)), (u, a, c) => { c.set('#b98a50').lerp(C('#ffe6b4'), 0.5 + 0.5 * Math.sin(a * 9 + u * 12)); }, 200, 50);
const DE: K[] = [
  [18.0, [0.5, 2.3, 7.5], [0.3, 0.4, -2], 56], [19.6, [0.3, 1.7, 2.0], [0.2, 0.1, -6], 56], [21.0, [0.35, 1.35, -3.4], [0.3, 0.05, -9.5], 54], [22.6, [0.5, 1.15, -8.2], [0.3, 0.1, -12.6], 52], [23.9, [-1.5, 1.35, -11.8], [-0.3, 0.2, -14.0], 48], [25.0, [-2.25, 1.25, -13.6], [-0.75, 0.12, -14.9], 42], [26.2, [-4.0, -0.3, -14.6], [-0.8, -0.95, -15.9], 46], [27.2, [-3.6, -1.9, -16.4], [-1.7, -2.9, -20], 52], [28.4, [-2.7, -2.5, -20.5], [-1.75, -3.2, -26], 54],
];
const DE2: K[] = [[30.8, [0.5, 2.4, -8.0], [0.3, 0.3, -15.0], 56], [32.4, [0.4, 1.7, -11.5], [0.35, 0.1, -18.0], 54], [33.8, [-0.6, 1.3, -15.2], [0.3, 0.1, -19.0], 50], [35.2, [-1.9, 1.05, -17.8], [-0.1, 0.05, -20.4], 46], [37.2, [-2.2, 1.15, -19.2], [-0.2, 0.0, -21.8], 46]];
const Dentro: React.FC<{t: number}> = ({t}) => {
  const mal = t > 30, q = camaraEn(mal ? DE2 : DE, t), golpe = sube(t, 31.0, 31.7, 33.2, 34.2);
  UN.uT.value = mal ? 31 + (t - 31) * 1.5 : t; UN.uA.value = mal ? 0.06 * (1 - paso(t, 33.4, 34.4)) + 0.3 * golpe : 0.13 * paso(t, 18.2, 19.2) + 0.05 * sube(t, 24.2, 25, 26, 27); UN.uBe.value = 0.0085; UN.uCz.value = q[2]; UN.uD.value = mal ? 0.86 * paso(t, 32.1, 34.0) : 0; UN.uG.value = mal ? 0.25 * (1 - paso(t, 32, 33)) : 0.25 + 0.9 * sube(t, 24.6, 25.4); UN.uR.value = mal ? sube(t, 31.0, 31.6, 33.6, 34.8) : 0;
  const k0 = Math.floor((q[2] + 3.5) / PZ), n = 74, id = (i: number) => { const f = i % 4, k = k0 - Math.floor(i / 4); return {f, k, x: FILAS[f], z: k * PZ + (f % 2 ? PZ / 2 : 0)}; };
  const luz = mal ? 1 - 0.35 * paso(t, 33.6, 35) : 1, rojo = UN.uR.value, sen = sube(t, 25.2, 25.7);
  const caminos = unaVez('camC', () => FILAS.map((x) => curva(camino(x)).getSpacedPoints(120)));
  return <Lienzo amb={0.3 * luz}>
    <Niebla color={C('#06222c').lerp(C('#2a0806'), rojo).getStyle()} d={0.085} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.34 * luz} color="#bfe4ee" /><pointLight position={[q[0] - 0.8, q[1] + 1.6, q[2] + 0.4]} intensity={13 * luz} color="#fff0dc" /><pointLight position={[2.6, 2.4, q[2] - 5]} intensity={26 * luz} color={C('#3fc4e0').lerp(C('#ff3a20'), rojo)} /><pointLight position={[-2.6, 1.4, q[2] - 8]} intensity={24 * luz} color={C('#ff9a5a').lerp(C('#ff2a10'), rojo)} />
    {!mal && t > 23 && <pointLight position={[-3.2, -1.6, q[2] - 1.5]} intensity={10} color="#ffc890" />}
    <mesh geometry={pared()} frustumCulled={false}><Mat modo="pared" dentro brillo={0.8} /></mesh>
    <mesh geometry={piso()} frustumCulled={false}><Mat modo="piso" brillo={0.85} /></mesh>
    <mesh geometry={tronco()} frustumCulled={false}><Mat modo="fibra" brillo={0.4} emis="#c88a2a" ei={0.12 + 0.35 * sen} /></mesh>
    {[true, false].map((int) => { const m = int ? n : n * 3, de = (i: number) => (int ? id(i * 4) : id(Math.floor(i / 3) * 4 + 1 + (i % 3))); return <React.Fragment key={String(int)}>
      <Instancias geo={penacho(int)} n={m} f={(i) => { const c = de(i); return {p: [c.x, 0.06, c.z]}; }}><Mat modo="pelo" brillo={0.5} rug={0.35} /></Instancias>
      <Instancias geo={tapa()} n={m} f={(i) => { const c = de(i); return {p: [c.x, 0.0, c.z], s: [0.2, 0.085, 0.2]}; }}><Mat modo="cuerpo" brillo={0.8} /></Instancias>
      {(t > 22.6 && t < 29) || t > 33 ? <><Instancias geo={frasco(int)} n={m} f={(i) => { const c = de(i); return {p: [c.x, 0, c.z]}; }}><Mat modo="cuerpo" brillo={0.7} op={0.8} /></Instancias>
        <Instancias geo={tapa()} n={m} f={(i) => { const c = de(i); return {p: [c.x, int ? -1.02 : -1.35, c.z], s: 0.1}; }}><Mat modo="cuerpo" brillo={0.4} emis="#7a2a8a" ei={0.5} /></Instancias></> : null}
    </React.Fragment>; })}
    {((t > 22.6 && t < 29) || t > 33) && FILAS.map((_, f) => <Instancias key={f} geo={fibra(f)} n={n} f={(i) => { const k = k0 - i; return {p: [0, 0, k * PZ + (f % 2 ? PZ / 2 : 0)]}; }}><Mat modo="fibra" brillo={0.3} emis="#c88a2a" ei={0.1 + 0.25 * sen} /></Instancias>)}
    {/* señal eléctrica: nace en los pelitos, baja por la célula y corre por el nervio */}
    {sen > 0.01 && !mal && <Puntos n={900} tam={0.13} op={sen} color="#ffe27a" encima f={(i) => { const c = id(i % 120), u = mod1(azar(i * 1.3) + t * 0.62) * paso(t, 25.2, 26.8), p = caminos[c.f][Math.min(120, Math.floor(u * 120))], z = c.z + p.z, dz = z - q[2]; return [c.x * 0 + p.x + 0.03 * Math.sin(t * 30 + i) - UN.uBe.value * dz * dz, p.y + ondaJS(z) * paso(p.y, -4.5, -0.6) + 0.02 * Math.cos(t * 27 + i), z]; }} brillo={(i) => 0.35 + 0.65 * azar(i + 4)} />}
    {/* pelitos rotos que se sueltan */}
    {mal && t > 32 && <Instancias geo={unaVez('pelR', () => pintar(new THREE.CapsuleGeometry(0.0125, 0.3, 5, 9), (_, c) => { c.set('#e8c49a'); }))} n={260} f={(i) => { const c = id((i * 5) % (n * 4)), t0 = 32.2 + 1.7 * azar(i + 7), u = Math.max(0, t - t0), dz = c.z - q[2]; return {p: [c.x + (azar(i) - 0.5) * 1.6 * (1 - Math.exp(-u)) - UN.uBe.value * dz * dz, 0.35 + 1.5 * (1 - Math.exp(-u * 0.9)) * azar(i + 30) - 0.12 * u * u * (0.4 + azar(i + 3)), c.z + (azar(i + 60) - 0.3) * 1.4 * (1 - Math.exp(-u))], r: [u * 2 * azar(i + 1) + i, u * 1.5, u * 2.2 * azar(i + 2)], s: u > 0 ? paso(Math.hypot(c.x - q[0], dz), 1.0, 1.9) * Math.min(1, u * 8) * (1 - paso(u, 2.2, 3.4)) + 1e-5 : 1e-5}; }}><meshPhysicalMaterial vertexColors roughness={0.5} emissive="#5a2a12" emissiveIntensity={0.3} /></Instancias>}
    {/* líquido: partículas que se mecen con la ola */}
    <Puntos n={420} tam={0.055} op={0.55 * luz} color={rojo > 0.4 ? '#ff9a7a' : '#8fe6ff'} f={(i) => { const z = q[2] + 1 - 16 * mod1(azar(i + 7) + q[2] * 0.02), x = (azar(i) - 0.45) * 6; return [x - UN.uBe.value * (z - q[2]) ** 2 + 0.12 * Math.sin(t * 2 + i), 0.5 + 3.6 * azar(i + 90) + 1.6 * ondaJS(z), z + 0.2 * Math.sin(t * 3 + z)]; }} brillo={(i) => 0.25 + 0.75 * azar(i + 9)} />
  </Lienzo>;
};

const TXT: [string, number, number][] = [
  ['EL AIRE *VIBRA*', 5.0, 6.5], ['TU *TÍMPANO*', 6.7, 7.9], ['TRES *HUESITOS*', 8.4, 10.3], ['EL *ESTRIBO*', 11.5, 12.5], ['EL MÁS *PEQUEÑO*', 12.6, 14.2], ['*3* MILÍMETROS', 14.6, 16.0], ['*EMPUJA* EL LÍQUIDO', 16.8, 18.4], ['FORMA UNA *OLA*', 18.6, 20.2],
  ['LOS PELITOS SE *DOBLAN*', 24.2, 25.4], ['NACE UNA *SEÑAL*', 25.5, 27.1], ['VIAJA A TU *CEREBRO*', 27.3, 28.9], ['*ESCUCHAS*', 29.6, 30.9], ['UN RUIDO *MUY FUERTE*', 31.3, 32.6], ['LAS *DAÑA*', 32.7, 34.2], ['NO VUELVEN A *CRECER*', 34.8, 36.5], ['¿QUÉ OTRA *PARTE*?', 36.8, 38.9], ['*COMÉNTALO* 👇', 39.05, 41.2],
];
export const ReelOido: React.FC = () => {
  LENTE.k = 1.3;
  useFuente();
  const o1 = useMallas(), o2 = useOido(), ok = o1 && o2, f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps;
  const m = sube(t, 3.2, 4.2, 19.1, 19.2), d = Math.max(sube(t, 18.1, 19.0, 27.3, 28.2), sube(t, 30.9, 31.7, 36.3, 37.2));
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 60%, rgba(0,2,6,.6) 100%)'}} />;
  const n = Math.round(15000 * paso(t, 20.6, 22.0)), cu = sube(t, 20.5, 20.8, 23.7, 24.0);
  return <AbsoluteFill style={{background: '#02060c'}}>
    {m < 1 && d < 1 && <><AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)'}} />{ok && <Lona><Mundo t={t} /></Lona>}{vi}</>}
    {ok && m > 0.002 && d < 1 && <Abre k={m}><AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #3a1409 0%, #100403 110%)'}} /><AbsoluteFill><Medio t={t} /></AbsoluteFill>{vi}</Abre>}
    {ok && d > 0.002 && <Abre k={d}><AbsoluteFill style={{background: t > 30 ? '#1c0705' : 'radial-gradient(ellipse at 50% 46%, #0a3440 0%, #020d14 110%)'}} /><AbsoluteFill><Dentro t={t} /></AbsoluteFill>{vi}</Abre>}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {t < 3.3 && <Texto s="HAY UN *CARACOL* EN TU OÍDO" t={t} dur={3.3} px={66} ya />}
    {TXT.map(([s, x, y]) => (t >= x && t < y ? <Texto key={s} s={s} t={t - x} dur={y - x} px={50} /> : null))}
    {cu > 0 && <div style={{position: 'absolute', left: 60, right: 60, top: 1400, transform: 'translateY(-50%)', textAlign: 'center', opacity: cu, fontFamily: "'Mont', sans-serif", fontWeight: 900, textShadow: '0 0 6px rgba(0,0,0,.95), 0 3px 16px rgba(0,0,0,.95), 0 0 40px rgba(0,0,0,.7)'}}><div style={{fontSize: 118, color: '#ffd02e', fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>{String(n).replace(/\B(?=(\d{3})+$)/g, ' ')}</div><div style={{fontSize: 46, color: '#fff', letterSpacing: '0.05em'}}>CÉLULAS EN CADA OÍDO</div></div>}
  </AbsoluteFill>;
};
