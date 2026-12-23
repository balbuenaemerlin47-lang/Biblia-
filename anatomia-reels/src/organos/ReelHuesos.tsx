// Reel vertical "Tu sangre nace en tus huesos": esqueleto real → dentro del hueso → médula → glóbulos rojos → todo el cuerpo.
import React from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, C, clamp, curva, esferaR, fib, geoGlobulo, Globulos, Instancias, LENTE, Lienzo, MatCarne, mod1, Niebla, Ojo, paso, pintar, Puntos, sube, tubo, unaVez, V} from './Base2';
import {Abre, Lona} from './Completo';
import CEL from './huesos-celulas.json';
import MAN from './huesos.json';
import {Ambiente, camaraEn, K, lat, pulso, useUnDibujo} from './Muestra';
import {Cristal, geo, Tejido, useMallas, Vaso, vasosAzules, vasosRojos} from './Piezas';
import {Texto} from './ReelIntestino';

export const FIN_HUESOS = 47;
type H = keyof typeof MAN;
const G: Partial<Record<H, THREE.BufferGeometry>> = {};
let carga: Promise<void> | null = null;
const cargar = () => (carga ??= Promise.all((Object.keys(MAN) as H[]).map(async (k) => {
  const m = MAN[k], b = await (await fetch(staticFile(`organos/${k}.bin`))).arrayBuffer(), g = new THREE.BufferGeometry(), dentro = k === 'trabeculas' || k === 'medula';
  const p = new Float32Array(b.slice(0, m.v * 12)); if (!dentro) for (let i = 0; i < p.length; i++) p[i] *= 10;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1));
  g.computeBoundingSphere(); G[k] = g;
})).then(() => undefined));
const useHuesos = () => {
  const [ok, set] = React.useState(!!G.medula);
  React.useEffect(() => { if (ok) return; const h = delayRender('huesos'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]);
  return ok;
};

// ---------- cuerpo con esqueleto ----------
const CAM: K[] = [
  [0, [1.0, 12.5, 6.4], [0.05, 11.75, 0], 50], [2.0, [2.0, 11.6, 5.2], [0.2, 10.9, 0], 50], [3.8, [2.7, 10.7, 3.4], [0.75, 10.0, -0.1], 50], [5.6, [1.7, 10.45, 2.5], [0.95, 9.75, -0.1], 50], [6.7, [1.45, 10.1, 1.35], [1.05, 9.78, -0.1], 50], [7.8, [1.3, 9.95, 0.8], [1.08, 9.78, -0.1], 50],
  [28.9, [1.2, 9.9, 1.5], [0.9, 9.75, -0.1], 50], [30.2, [0.4, 9.7, 4.0], [0.0, 9.5, -0.2], 50], [31.5, [-1.5, 9.8, 4.4], [0, 9.5, -0.3], 50], [32.4, [-2.6, 11.2, 4.4], [0, 11.3, -0.4], 50], [33.3, [-1.6, 12.6, 4.8], [0, 12.6, 0], 50], [34.4, [0.5, 12.9, 4.0], [0, 12.6, 0.5], 50], [35.5, [1.2, 12.6, 5.6], [0, 12.4, 0.2], 50], [36.6, [0.35, 12.8, 2.6], [0, 12.7, 0.9], 50], [37.6, [0.12, 12.75, 1.7], [0, 12.7, 0.9], 50],
  [39.0, [-0.2, 12.7, 2.6], [0, 12.6, 0.5], 50], [40.6, [-1.7, 12.6, 6.0], [0, 12.4, 0], 50], [42.6, [-0.4, 12.2, 9.0], [0, 12.0, 0], 50], [45.2, [1.5, 11.6, 13.2], [0, 11.2, 0], 50], [47.2, [2.0, 11.3, 14.6], [0, 10.9, 0], 50],
];
const Camara: React.FC<{t: number}> = ({t}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera, q = camaraEn(CAM, t);
  c.position.set(q[0] + 0.01 * Math.sin(t * 0.9), q[1] + 0.01 * Math.sin(t * 1.3 + 1), q[2]); c.lookAt(q[3], q[4], q[5]); c.fov = q[6]; c.near = 0.02; c.far = 90; c.updateProjectionMatrix();
  return null;
};
// caminos de la sangre: del hueso al corazón y del corazón al cuerpo
const SALE = [[[1.15, 9.95, -0.2], [0.6, 9.7, 0.0], [-0.1, 10.2, 0.05], [-0.2, 11.4, -0.05], [-0.15, 12.6, 0.05]], [[-1.15, 9.95, -0.2], [-0.6, 9.7, 0.0], [-0.14, 10.2, 0.05], [-0.22, 11.4, -0.05], [-0.15, 12.6, 0.05]], [[0, 12.9, 0.95], [0.1, 13.1, 0.7], [0.1, 13.2, 0.4], [0.15, 13.0, 0.2]], [[1.25, 12.2, 0.1], [0.9, 12.6, -0.5], [0.3, 13.0, -0.6], [0.12, 13.1, 0.0]], [[-1.25, 12.2, 0.1], [-0.9, 12.6, -0.5], [-0.3, 13.0, -0.6], [0.0, 13.1, 0.0]], [[0.9, 8.0, 0.05], [0.7, 8.8, 0.1], [0.2, 9.6, 0.05], [-0.15, 10.6, 0.0], [-0.2, 12.0, -0.05]], [[-0.9, 8.0, 0.05], [-0.7, 8.8, 0.1], [-0.25, 9.6, 0.05], [-0.18, 10.6, 0.0], [-0.2, 12.0, -0.05]]];
const VA = [[[0.1, 13.4, -0.1], [0.08, 12.9, -0.45], [0.06, 12, -0.4], [0.03, 11, 0], [0.02, 9.95, 0.1], [0.72, 8.7, 0.2], [0.85, 7.4, 0.2], [0.9, 4.6, 0.0], [0.85, 1.2, -0.1]], [[0.1, 13.4, -0.1], [0.08, 12.9, -0.45], [0.06, 12, -0.4], [0.03, 11, 0], [0.02, 9.95, 0.1], [-0.72, 8.7, 0.2], [-0.85, 7.4, 0.2], [-0.9, 4.6, 0.0], [-0.85, 1.2, -0.1]], [[0.12, 13.9, 0], [0.95, 14.28, -0.12], [1.5, 14.0, -0.25], [1.95, 13.1, -0.3], [2.2, 11.6, -0.2], [2.6, 9.4, 0.2]], [[-0.15, 13.9, 0.1], [-0.95, 14.28, -0.12], [-1.5, 14.0, -0.25], [-1.95, 13.1, -0.3], [-2.2, 11.6, -0.2], [-2.6, 9.4, 0.2]], [[0.12, 13.8, 0.05], [0.27, 14.95, -0.05], [0.2, 15.95, -0.1], [0.25, 16.6, 0.1]], [[-0.15, 13.8, 0.1], [-0.27, 14.95, -0.05], [-0.2, 15.95, -0.1], [-0.25, 16.6, 0.1]]];
const pts = (id: string, P: number[][][]) => unaVez(id, () => P.map((p) => curva(p).getSpacedPoints(160)));
const Rojos: React.FC<{id: string; P: number[][][]; n: number; t: number; vel: number; op: number; s?: number; ancho?: number}> = ({id, P, n, t, vel, op, s = 0.07, ancho = 0.12}) => {
  const L = pts(id, P);
  return op > 0.01 ? <Instancias geo={geoGlobulo()} n={n} f={(i) => { const k = mod1(azar(i * 1.7) + t * vel * (0.8 + 0.4 * azar(i + 9))), p = L[i % L.length][Math.floor(k * 160)]; return {p: [p.x + (azar(i + 60) - 0.5) * ancho, p.y + (azar(i + 160) - 0.5) * ancho, p.z + (azar(i + 260) - 0.5) * ancho], r: [t * 1.6 + i, i, t + i * 2], s: s * op * (0.7 + 0.6 * azar(i + 31)) * Math.min(1, k * 9, (1 - k) * 9) + 1e-5, c: ['#ff2a22', '#e0141a', '#ff4a38'][i % 3]}; }}><meshPhysicalMaterial roughness={0.35} clearcoat={0.8} emissive="#d8100c" emissiveIntensity={0.75} /></Instancias> : null;
};
const NOMBRA: Partial<Record<H, [number, number, number, number]>> = {cadera: [31.0, 31.3, 32.0, 32.5], columna: [31.85, 32.15, 32.9, 33.4], costillas: [32.85, 33.15, 33.9, 34.4], esternon: [33.85, 34.15, 35.2, 35.9]};
const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const lista = sube(t, 30.4, 31.2, 35.0, 35.8), pierde = sube(t, 35.4, 36.4, 38.6, 39.6), vivo = paso(t, 39.4, 41.6), L = lat(t * (1 + 0.5 * pierde)), cerca = sube(t, 3.0, 4.4, 28.6, 29.6), hook = 1 - paso(t, 3.0, 4.2);
  return <>
    <Camara t={t} /><Ambiente i={0.42} />
    <ambientLight intensity={0.22} color="#9cc8ff" /><directionalLight position={[-4, 17, 8]} intensity={2.7} color="#fff0de" /><directionalLight position={[6, 13, -7]} intensity={2.6} color="#3fb2ff" /><pointLight position={[2.5, 8.6, 4]} intensity={14} color="#ff9a55" />
    <Cristal g={geo('piel')} f={0.95 - 0.45 * pierde} color={pierde > 0.4 ? '#7f9fc0' : '#2f9dff'} barrido={t > 41 && t < 47 ? 8.5 + (t - 41) * 2.0 : -99} />
    <Cristal g={geo('pulmones')} color="#ff8fa0" f={0.4 * (1 - lista)} pot={1.8} cerca={[0.4, 1.6]} orden={6} />
    <Tejido k="corazon" e={{v: 0.95 - 0.35 * pierde, dis: lista > 0.985 ? 1 : 0.98 * lista, luz: 0.5 * L + 0.3 * vivo, color: '#ff3a2a', latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]}} brillo={0.85} poro={20} />
    <Tejido k="grandes" e={{v: 0.95 - 0.35 * pierde, dis: lista > 0.985 ? 1 : 0.98 * lista}} brillo={0.6} />
    <Vaso g={vasosRojos()} color="#c4242a" f={(0.75 - 0.5 * pierde) * (1 - 0.55 * lista) * (1 - 0.8 * cerca)} /><Vaso g={vasosAzules()} color="#2d4fb8" f={(0.65 - 0.45 * pierde) * (1 - 0.55 * lista) * (1 - 0.8 * cerca)} />
    {(['craneo', 'cadera', 'esternon', 'columna', 'resto', 'discos', 'costillas', 'cartilago'] as H[]).map((k) => {
      const n = NOMBRA[k], on = n ? sube(t, ...n) : 0, base = 0.55 * hook * (0.75 + 0.25 * Math.sin(t * 3.4)) + 0.75 * vivo + (k === 'esternon' ? 0.7 * sube(t, 36.0, 36.6, 39.5, 40.5) : 0) + (k === 'cadera' ? 0.35 * sube(t, 5.8, 6.6, 9, 10) : 0), suave = k === 'discos' || k === 'cartilago';
      const luz = Math.max(on * (1 + 0.25 * pulso(t, (n?.[1] ?? 0), 0.25)), suave ? 0.35 * base : base);
      return <mesh key={k} geometry={G[k]!}><MatCarne bulto={0.42} poro={11} brillo={suave ? 0.5 : 0.28} borde="#ff9a1e" bf={0.1 + 1.1 * luz} emis="#ff7a0a" ei={0.08 * luz + 0.12 * on} tinte={C('#e9d6b4').lerp(C('#ffa62e'), Math.min(1, 0.9 * on + 0.35 * Math.min(1, base))).multiplyScalar(1 - 0.62 * lista * (1 - on)).getStyle()} /></mesh>;
    })}
    <Rojos id="sale" P={SALE} n={330} t={t} vel={0.32} op={hook + sube(t, 34.9, 35.6, 35.7, 36.4) + vivo} s={0.056} ancho={0.15} />
    <Rojos id="va" P={VA} n={760} t={t} vel={0.2} op={Math.max(vivo, 0.7 * hook) * (1 - pierde)} s={0.047} ancho={0.17} />
    <Puntos n={240} tam={0.05} op={0.45} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 9, 7 + ((azar(i + 300) * 11 + t * 0.12) % 11), (azar(i + 700) - 0.5) * 9]} />
  </>;
};

// ---------- dentro del hueso ----------
const IN: K[] = [
  [6.4, [0.05, 0.25, 7.6], [0.1, 0.1, 3], 56], [8.4, [0.2, 0.1, 5.4], [-0.3, 0.3, 1.2], 52], [10.4, [-0.4, 0.35, 2.2], [0.5, -0.3, -2], 52], [12.2, [0.0, 0.05, -0.2], [0.8, -0.6, -4], 52], [13.8, [0.42, -0.35, -2.4], [-0.7, 0.4, -6], 52], [15.3, [0.1, -0.05, -4.6], [0.0, 0.1, -9], 50], [17.0, [-0.2, 0.15, -5.6], [0.1, 0.0, -10], 48], [18.4, [0.0, 0.1, -6.6], [0.05, 0.05, -11.5], 50], [20.0, [0.15, 0.05, -9.4], [0.0, 0.1, -14.5], 52], [22.4, [-0.1, 0.15, -14], [0, 0, -20], 54], [25.2, [0, 0.05, -22.5], [0.05, 0, -29], 52], [27.6, [-0.2, 0.15, -27.5], [0.15, -0.05, -32], 48], [29.8, [-0.3, 0.1, -30.5], [0.35, -0.15, -35], 48],
];
const IN2: K[] = [[36.3, [-0.2, 0.2, 3.6], [0.4, -0.2, -1], 56], [38.0, [0.35, -0.3, -1.6], [-0.4, 0.3, -7], 54], [40, [-0.2, 0.15, -7.2], [0, 0, -13], 54]];
const celula = (k: number) => unaVez(`mad${k}`, () => { // de esfera a glóbulo rojo, en 40 pasos
  const e = new THREE.SphereGeometry(1, 34, 22), p = e.attributes.position, m = k / 40;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.min(1, Math.hypot(x, z)), y2 = Math.sign(y) * 0.5 * Math.sqrt(1 - r * r) * (0.35 + 1.45 * r * r), b = 1 + 0.05 * (1 - m) * Math.sin(x * 6 + 1) * Math.sin(y * 7) * Math.sin(z * 6 + 2); p.setXYZ(i, x * b, (y + (y2 - y) * m) * b, z * b); }
  e.computeVertexNormals(); return e;
});
const mac = () => unaVez('macH', () => pintar(new THREE.IcosahedronGeometry(1, 24), (v, c) => { const n = Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2), k = Math.sin(v.x * 13) * Math.sin(v.y * 12 + 1) * Math.sin(v.z * 14); v.multiplyScalar(1 + 0.3 * n + 0.06 * k); c.set('#d8b0e0').lerp(C('#7a4a9c'), clamp(0.5 - n)); }));
const viejo = () => unaVez('viejoH', () => pintar(new THREE.IcosahedronGeometry(1, 12), (v) => { const e = Math.max(0, Math.sin(v.x * 7) * Math.sin(v.y * 7 + 1) * Math.sin(v.z * 7)); v.multiplyScalar(0.86 + 0.5 * e); v.y *= 0.62; }));
const NIDO = fib(13).map((d, i) => { const a = i * 2.4, r = 0.6 + 0.5 * azar(i + 4); return [0.05 + Math.cos(a) * r * 0.85, 0.05 + Math.sin(a) * r * 1.25, -8.6 - 2.6 * azar(i + 9), 0.34 + 0.12 * Math.abs(d.y)]; });
const Dentro: React.FC<{t: number}> = ({t}) => {
  const seg = t > 33, q = camaraEn(seg ? IN2 : IN, t), FR = seg ? -60 : Math.max(-60, 4.5 - 7.2 * Math.max(0, t - 11.1)), fuerza = seg ? 0.55 + 0.45 * paso(t, 37, 38) : 0.45 * sube(t, 12.6, 13.6, 15, 16) + 0.5 * sube(t, 20.2, 21.6, 24.6, 26);
  const nace = seg ? 1 : sube(t, 19.4, 21.4, 25.2, 26.2), fase = seg ? t * 0.62 : t < 20 ? 0 : 0.34 * (t - 20) + 0.05 * (Math.min(t, 25) - 20) ** 2, vaso = !seg && t > 21;
  const Q = V(q[0], q[1], q[2]);
  const via = unaVez('viaH', () => curva([[0, 0, -5], [0.1, 0.1, -12], [0, 0, -20], [0, 0, -30], [0.2, -0.1, -48]]));
  const pared = tubo('vasoH', () => curva([[0, 0, -20.6], [0, 0, -25], [0.1, 0, -32], [0.3, -0.2, -40], [0.2, 0, -52]]), (u, a) => (1.75 + 0.75 * (1 - paso(u, 0, 0.08))) * (1 + 0.05 * Math.sin(a * 6 + u * 40) + 0.03 * Math.sin(a * 13 - u * 90)), (u, a, c) => { const p = 0.5 + 0.5 * Math.sin(a * 6 + u * 40); c.set('#7c1b24').lerp(C('#d86a62'), p * 0.8); }, 200, 80);
  // el glóbulo protagonista
  const edad = paso(t, 26.9, 28.2), come = paso(t, 28.0, 29.0), MA = V(0.75, -0.35, -35.2), hz = V(0.12 + 0.12 * Math.sin(t * 1.1), 0.02 + 0.1 * Math.sin(t * 1.5), q[2] - 3.0).lerp(MA, come * 0.86);
  const heroe = sube(t, 25.0, 25.9, 28.7, 29.4);
  return <Lienzo amb={0.34}>
    <Niebla color="#2b0906" d={vaso ? 0.075 : 0.105} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.35} color="#ffd2b0" /><pointLight position={[q[0] - 0.7, q[1] + 1.0, q[2] + 0.2]} intensity={11} color="#fff0da" /><pointLight position={[q[0] + 0.8, q[1] - 0.6, q[2] - 4.5]} intensity={20 + 26 * fuerza} color="#ff7a3a" /><pointLight position={[0, 1.6, q[2] - 8]} intensity={30 + 30 * fuerza} color="#ff3a2a" />
    {q[2] > -23.5 && <><mesh geometry={G.trabeculas!}><MatCarne bulto={0.42} poro={4.2} brillo={0.5} borde="#ffe2b0" bf={0.35} /></mesh>
    {FR < 4.4 && <mesh geometry={G.medula!}><MatCarne bulto={0.55} poro={5.5} brillo={0.95} borde="#ff8a6a" bf={0.5 + 0.5 * fuerza} frente={FR} emis="#c81410" ei={0.12 + 0.5 * fuerza} /></mesh>}
    {/* células de la médula */}
    {FR < 4.4 && <Instancias geo={unaVez('ico3', () => new THREE.IcosahedronGeometry(1, 3))} n={CEL.length} f={(i) => { const [x, y, z, a, b, c] = CEL[i], d = z - q[2], s = (0.085 + 0.1 * azar(i + 3)) * paso(z - FR, 1.6 + azar(i), 3.0 + 1.2 * azar(i)) * (d > 0.6 || d < -14 ? 0 : 1) * paso(Math.hypot(x - q[0], y - q[1], d), 0.55, 1.1); return {p: [x + a * 0.05, y + b * 0.05, z + c * 0.05], r: [i, i * 2, 0], s: s * (1 + 0.08 * Math.sin(t * 3 + i)) + 1e-5, c: ['#e8443c', '#c81e2a', '#f07a6a', '#b04a8a', '#f2b0a0'][i % 5]}; }}><meshPhysicalMaterial roughness={0.35} clearcoat={0.9} emissive="#7a0c10" emissiveIntensity={0.4 + 0.5 * fuerza} /></Instancias>}</>}
    {/* nido: células que pierden el núcleo y se vuelven glóbulos rojos */}
    {!seg && t > 13.4 && t < 21 && NIDO.map(([x, y, z, s0], i) => {
      const a = 15.2 + 0.13 * i, m = paso(t, a, a + 1.5), sale = paso(t, a + 0.25, a + 1.25), va = paso(t, 17.6 + 0.05 * i, 20.4), s = s0 * paso(t, 13.4 + 0.05 * i, 14.6), P: [number, number, number] = [x * (1 - 0.45 * va), y * (1 - 0.45 * va) + 0.05 * Math.sin(t * 1.4 + i), z - 7 * va * va], dir = [Math.cos(i * 1.9), Math.sin(i * 1.9), 0.6];
      return <group key={i} position={P} rotation={[0.9 + 0.35 * Math.sin(i) + 0.5 * t * va, i + t * 0.25, 0.3 * i]} scale={s + 1e-5}>
        <mesh geometry={celula(Math.round(m * 40))}><meshPhysicalMaterial color={C('#c98ac0').lerp(C('#d8161c'), m)} emissive={C('#5a1a5a').lerp(C('#8a0808'), m)} emissiveIntensity={0.4} roughness={0.3} clearcoat={0.9} transparent={m < 0.98} opacity={0.62 + 0.38 * m} depthWrite={m > 0.5} /></mesh>
        {sale < 0.99 && <mesh geometry={esferaR()} position={[dir[0] * 2.3 * sale, dir[1] * 2.3 * sale, dir[2] * 2.3 * sale]} scale={0.52 * (1 - 0.75 * sale)}><meshPhysicalMaterial color="#4a1a6a" emissive="#3a1060" emissiveIntensity={0.5} roughness={0.5} transparent opacity={1 - paso(sale, 0.7, 1)} /></mesh>}
      </group>;
    })}
    {/* oxígeno que se pega a los glóbulos */}
    {!seg && <Puntos n={420} tam={0.075} op={0.95 * sube(t, 17.0, 17.8, 19.6, 20.6)} color="#3fbcff" encima f={(i) => { const [x, y, z, s] = NIDO[i % NIDO.length], va = paso(t, 17.6 + 0.05 * (i % NIDO.length), 20.4), d = fib(420)[i], r = s * 0.95 + 1.6 * (1 - paso(t, 17.0 + 0.8 * azar(i), 18.0 + 0.8 * azar(i))); return [x * (1 - 0.45 * va) + d.x * r, y * (1 - 0.45 * va) + d.y * r, z - 7 * va * va + d.z * r]; }} brillo={(i) => 0.4 + 0.6 * azar(i)} />}
    {/* glóbulos que brotan de la médula y se unen a la corriente */}
    {nace > 0.01 && <Instancias geo={geoGlobulo()} n={330} f={(i) => { const [x, y, z, a, b, c] = CEL[(i * 3) % CEL.length], k = mod1(azar(i * 1.3) + fase * (0.8 + 0.4 * azar(i + 7))), e = paso(k, 0.05, 0.75), X = x + a * 0.3 + (0.35 * Math.cos(i * 2.4) * (0.4 + azar(i)) - x) * e, Y = y + b * 0.3 + (0.45 * Math.sin(i * 2.4) * (0.4 + azar(i + 5)) - y) * e, Z = z + c * 0.3 - 7 * k * k, d = Math.hypot(X - q[0], Y - q[1], Z - q[2]); return {p: [X, Y, Z], r: [t * 2 + i, i, t * 1.4], s: 0.2 * nace * Math.min(1, k * 6) * (1 - paso(k, 0.9, 1)) * paso(d, 0.7, 1.7) + 1e-5, c: ['#e01a1c', '#c3131a', '#f03a30', '#b51219'][i % 4]}; }}><meshPhysicalMaterial roughness={0.36} clearcoat={0.8} emissive="#8a0808" emissiveIntensity={0.5} /></Instancias>}
    {/* vaso: la sangre que recorre el cuerpo */}
    {vaso && <><mesh geometry={pared}><MatCarne dentro bulto={0.5} poro={3} brillo={0.8} borde="#ff9a80" bf={0.3} /></mesh>
      <Globulos ojo={q} c={via} n={260} s={0.24 * paso(t, 21, 23)} r={1.35} fase={0.09 * t} t={t} a={0.3} filtro={(i) => (Math.sqrt(azar(i + 900)) < 0.74 ? 1 - paso(t, 24.4, 25.6) : 1)} />
      {t > 26 && <mesh geometry={mac()} position={MA.toArray()} rotation={[t * 0.12, t * 0.15, 0]} scale={[1.0 * (1 + 0.05 * Math.sin(t * 2.2)) + 0.12 * come, 0.95, 1.0]}><MatCarne bulto={0.4} poro={4} borde="#ffe0ff" bf={0.6} /></mesh>}
      {heroe > 0.01 && <group position={hz.toArray()} rotation={[1.0 + 0.5 * Math.sin(t * 0.9), t * 0.5, 0.5]} scale={0.55 * heroe * (1 - 0.7 * come)}>
        {edad < 0.6 && <mesh geometry={celula(40)} scale={1 - 0.15 * edad}><meshPhysicalMaterial color={C('#e0181c').lerp(C('#7d4a1e'), edad)} emissive="#8a0a08" emissiveIntensity={0.5 * (1 - edad)} roughness={0.35} clearcoat={0.8} /></mesh>}
        {edad >= 0.6 && <mesh geometry={viejo()}><meshPhysicalMaterial color={C('#a03a20').lerp(C('#6a4220'), edad)} roughness={0.6} clearcoat={0.4} emissive="#3a1a06" emissiveIntensity={0.5} /></mesh>}</group>}
      {/* el hierro se aprovecha otra vez */}
      <Puntos n={260} tam={0.1} op={sube(t, 28.5, 28.9, 31, 32)} color="#ffc23a" encima f={(i) => { const d = fib(260)[i], k = clamp((t - 28.5 - 0.5 * azar(i)) / 1.4), r = 0.35 + 1.7 * k; return [MA.x + d.x * r, MA.y + d.y * r, MA.z + d.z * r + 1.2 * k]; }} brillo={(i) => 0.5 + 0.5 * azar(i)} /></>}
    <Puntos n={260} tam={0.045} op={0.5} color="#ffd2a0" f={(i) => { const z = Q.z + 1 - 12 * mod1(azar(i + 7) + Q.z * 0.02); return [(azar(i) - 0.5) * 4, (azar(i + 90) - 0.5) * 5, z]; }} />
  </Lienzo>;
};

const TXT: [string, number, number][] = [
  ['¿UNA *PIEDRA*?', 4.9, 6.45], ['*ESTÁ VIVO*', 7.4, 8.5], ['COMO UNA *ESPONJA*', 9.4, 11.4], ['*MÉDULA* ÓSEA', 13.1, 14.9], ['*GLÓBULOS* ROJOS', 15.7, 17.2], ['LLEVAN *OXÍGENO*', 17.4, 19.6],
  ['VIVEN *4 MESES*', 26.2, 27.6], ['TU CUERPO LO *RECICLA*', 27.8, 29.6], ['*CADERA*', 31.0, 31.85], ['*COLUMNA*', 31.9, 32.8], ['*COSTILLAS*', 32.85, 33.8], ['*ESTERNÓN*', 33.85, 35.0], ['SI *PIERDES* SANGRE', 35.4, 36.7], ['LA MÉDULA *ACELERA*', 36.9, 38.9], ['TE MANTIENEN *VIVO*', 41.2, 42.6], ['¿QUÉ OTRA *PARTE*?', 42.95, 45.2], ['*COMÉNTALO* 👇', 45.35, 47.3],
];
export const ReelHuesos: React.FC = () => {
  LENTE.k = 1.3;
  useFuente();
  const o1 = useMallas(), o2 = useHuesos(), ok = o1 && o2, f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps;
  const a = Math.max(sube(t, 6.6, 7.7, 29.1, 30.2), sube(t, 36.5, 37.4, 38.8, 39.8));
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 60%, rgba(0,2,6,.6) 100%)'}} />;
  const n = Math.round(2e6 * clamp((t - 22.75) / 1.0)), cu = sube(t, 22.5, 22.8, 25.1, 25.4);
  return <AbsoluteFill style={{background: '#02060c'}}>
    {a < 1 && <><AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)'}} />{ok && <Lona><Mundo t={t} /></Lona>}{vi}</>}
    {ok && a > 0.002 && <Abre k={a}><AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #4a1209 0%, #140403 110%)'}} /><AbsoluteFill><Dentro t={t} /></AbsoluteFill>{vi}</Abre>}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {t < 3.6 && <Texto s="TU SANGRE NACE *EN TUS HUESOS*" t={t} dur={3.6} px={66} ya />}
    {TXT.map(([s, x, y]) => (t >= x && t < y ? <Texto key={s} s={s} t={t - x} dur={y - x} px={50} /> : null))}
    {cu > 0 && <div style={{position: 'absolute', left: 60, right: 60, top: 1400, transform: 'translateY(-50%)', textAlign: 'center', opacity: cu, fontFamily: "'Mont', sans-serif", fontWeight: 900, textShadow: '0 0 6px rgba(0,0,0,.95), 0 3px 16px rgba(0,0,0,.95), 0 0 40px rgba(0,0,0,.7)'}}><div style={{fontSize: 118, color: '#ffd02e', fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>{String(n).replace(/\B(?=(\d{3})+$)/g, ' ')}</div><div style={{fontSize: 46, color: '#fff', letterSpacing: '0.05em'}}>CADA SEGUNDO</div></div>}
  </AbsoluteFill>;
};
