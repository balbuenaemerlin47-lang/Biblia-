// 3:19,5 – 3:25,5 · el órgano que más aguanta, sin enseñarlo: una caja de trasplante cerrada
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Corazon3D} from '../Corazon';
import {azar, Cam, ease, Humedo, Instancias, Luz, mez, P, Plano, paso, pintar, Puntos, ruido, TEAL, unaVez} from './Kit';

const caja = (w: number, h: number, d: number, r: number) => unaVez(`caja${w}-${h}-${d}`, () => new RoundedBoxGeometry(w, h, d, 5, r));
const hielo = () => unaVez('hielo', () => pintar(new THREE.IcosahedronGeometry(1, 2), (p, c) => {
  p.multiplyScalar(1 + 0.18 * ruido(p.x * 2.3, p.y * 2.1, p.z * 2.7)); c.set('#a9cfe0');
}));
const Caja: React.FC<{t: number; abre?: number}> = ({t, abre = 0}) => {
  const cruz = '#d8283a', luz = 0.75 + 0.25 * Math.sin(t * 5);
  return (
    <group>
      <mesh geometry={caja(3, 1.7, 2, 0.16)}><Humedo color="#c3ccd0" roughness={0.62} clearcoat={0.15} /></mesh>
      <mesh geometry={caja(3.06, 0.2, 2.06, 0.08)} position={[0, -0.72, 0]}><Humedo color="#b8242f" roughness={0.45} /></mesh>
      {/* hielo que asoma y luz del interior */}
      <Instancias geo={hielo()} n={46} f={(i) => ({p: [(azar(i) - 0.5) * 2.5, 0.84 + 0.06 * azar(i + 9), (azar(i + 40) - 0.5) * 1.6], r: [azar(i + 2) * 6, azar(i + 3) * 6, 0], s: 0.13 + 0.07 * azar(i + 7)})}>
        <Humedo vertexColors roughness={0.1} clearcoat={1} emissive="#ffc23a" emissiveIntensity={0.05 + 0.14 * abre} transparent opacity={0.85} />
      </Instancias>
      <pointLight position={[0, 1.0, 0.7]} intensity={(1 + 7 * abre) * luz} color="#ffc23a" distance={6} />
      {/* tapa con bisagra atrás */}
      <group position={[0, 0.88, -1]} rotation={[-0.62 * abre, 0, 0]}>
        <mesh geometry={caja(3.14, 0.42, 2.14, 0.14)} position={[0, 0.2, 1]}><Humedo color="#c32a36" roughness={0.36} clearcoat={0.8} /></mesh>
        <mesh geometry={caja(1.3, 0.12, 0.26, 0.05)} position={[0, 0.5, 1]}><Humedo color="#2a3238" roughness={0.5} /></mesh>
      </group>
      {[-1, 1].map((s) => <mesh key={s} geometry={caja(0.24, 0.42, 0.1, 0.04)} position={[s * 1.05, 0.72, 1.03]}><Humedo color="#59656c" roughness={0.3} metalness={0.7} /></mesh>)}
      <mesh geometry={caja(0.62, 0.2, 0.05, 0.02)} position={[-1.0, -0.12, 1.01]}><Humedo color={cruz} /></mesh>
      <mesh geometry={caja(0.2, 0.62, 0.05, 0.02)} position={[-1.0, -0.12, 1.012]}><Humedo color={cruz} /></mesh>
      <Sombra />
      <Pregunta luz={luz} />
    </group>
  );
};
// signo de interrogación en relieve
const Pregunta: React.FC<{luz: number}> = ({luz}) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.27, 0.3], [-0.2, 0.5], [0, 0.58], [0.22, 0.5], [0.28, 0.28], [0.14, 0.08], [0.0, -0.06], [0, -0.22]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 60, 0.065, 14), []);
  const m = <meshStandardMaterial color="#f0a000" emissive="#ff8c00" emissiveIntensity={0.2 + 0.3 * luz} roughness={0.4} />;
  return <group position={[0.35, -0.06, 1.02]} scale={0.95}><mesh geometry={g}>{m}</mesh><mesh position={[0, -0.42, 0]}><sphereGeometry args={[0.085, 24, 16]} />{m}</mesh><mesh position={[0, -0.22, 0]}><sphereGeometry args={[0.065, 16, 12]} />{m}</mesh><mesh position={[-0.27, 0.3, 0]}><sphereGeometry args={[0.065, 16, 12]} />{m}</mesh></group>;
};
const Vaho: React.FC<{t: number; op?: number}> = ({t, op = 1}) => (
  <Puntos n={120} tam={1.1} op={0.07 * op} color="#cfeeff" f={(i) => { const v = (azar(i + 7) + t * (0.1 + 0.1 * azar(i))) % 1; return [(azar(i) - 0.5) * 4.4, 0.9 - 1.8 * v, 1.0 + 0.9 * v + azar(i + 3) * 0.3]; }} brillo={(i) => Math.sin(Math.PI * ((azar(i + 7) + t * (0.1 + 0.1 * azar(i))) % 1))} />
);
const sombra = () => unaVez('sombra', () => { const n = 128, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = ((i % n) / n - 0.5) * 2, y = (Math.floor(i / n) / n - 0.5) * 2; d[i * 4 + 3] = 215 * Math.max(0, 1 - Math.max(0, Math.hypot(Math.max(0, Math.abs(x) - 0.5), Math.max(0, Math.abs(y) - 0.5)) * 2.1)) ** 2; } const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
const Sombra = () => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.85, 0]}><planeGeometry args={[5.2, 3.7]} /><meshBasicMaterial map={sombra()} transparent depthWrite={false} /></mesh>;
const Suelo = () => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.86, 0]}><circleGeometry args={[14, 64]} /><Humedo color="#06222b" roughness={0.95} clearcoat={0} envMapIntensity={0.2} /></mesh>;

const Misterio: React.FC<P> = ({t, k}) => (
  <>
    <Cam pos={mez([-2.6, 1.5, 6.2], [-1.2, 1.2, 5.2], ease(k))} mira={[0, -0.05, 0]} fov={36} />
    <Luz /><Suelo /><Caja t={t} /><Vaho t={t} />
  </>
);
const SeisVeces: React.FC<P> = ({t, k}) => (
  <>
    <Cam pos={mez([0.2, 1.5, 8.6], [-0.2, 1.2, 7.8], k)} mira={[0, 0.2, 0]} fov={38} />
    <Luz /><Suelo />
    <group position={[-2.75, 0.15, 0.3]} rotation={[0, 0.25 + 0.2 * k, 0]} scale={0.92}><Corazon3D t={t} brillo={0.25} /></group>
    <group position={[2.35, 0, 0]} rotation={[0, -0.38, 0]} scale={0.98}><Caja t={t} /><Vaho t={t} /></group>
  </>
);
const Por6: React.FC<P> = ({t}) => {
  const e = paso(t, 201.2, 201.5);
  return <div style={{position: 'absolute', left: 0, right: 190, top: 380, textAlign: 'center', fontFamily: "'Mont','Montserrat',sans-serif", fontWeight: 800, fontSize: 170, color: '#ffd02e', opacity: e, transform: `scale(${1.6 - 0.6 * e})`, textShadow: '0 6px 30px rgba(0,0,0,.8)'}}>×6</div>;
};
const Cual: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([1.8, 2.0, 6.6], [0.6, 1.7, 5.7], ease(k))} mira={[0, 0.12, 0]} fov={38} />
    <Luz i={0.8} /><Suelo /><Caja t={t} abre={0.55 * paso(t, a + 0.3, a + 1.5)} /><Vaho t={t} op={1.4} />
    <Puntos n={90} tam={0.09} op={paso(t, a + 0.5, a + 1.2)} color="#ffd060" f={(i) => { const v = (azar(i + 5) + t * 0.35) % 1; return [(azar(i) - 0.5) * 2.6, 0.95 + v * 1.4, 1.0 + 0.5 * v]; }} brillo={(i) => Math.sin(Math.PI * ((azar(i + 5) + t * 0.35) % 1))} />
  </>
);
export const TRAMO4: Plano[] = [
  {a: 199.47, C: Misterio, fondo: TEAL, txt: [['HAY UN *ÓRGANO*…', 200.0]]},
  {a: 201.15, C: SeisVeces, fondo: TEAL, dom: Por6, txt: [['MÁS QUE EL *CORAZÓN*', 201.9]]},
  {a: 203.75, C: Cual, fondo: TEAL, txt: [['¿*CUÁL* SERÁ?', 204.0]]},
];
