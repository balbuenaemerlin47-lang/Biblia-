// Recortes para miniaturas: cada fotograma es un órgano suelto con fondo transparente, o el torso preparado.
import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {Ambiente, PIEZAS} from './Muestra';
import {Cristal, esqueleto, Est, geo, Pieza, Tejido, useMallas, Vaso, vasosAzules, vasosRojos} from './Piezas';

type C = [Pieza[], [number, number, number], number, Est?];
// órganos, dirección de cámara, margen
const SUELTO: C[] = [
  [['estomago'], [0.05, 0.05, 1], 1.0], [['corazon', 'grandes'], [0.1, 0.05, 1], 1.0], [['corazon'], [0.15, 0.1, 1], 1.0], [['higado'], [0.05, 0.02, 1], 1.0], [['rinones'], [0, 0.05, -1], 1.0], [['bazo'], [1, 0.15, -0.5], 1.0], [['vesicula'], [0.5, 0, 1], 1.0],
  [['pancreas'], [0.1, 0, 1], 1.0], [['cerebro'], [0.75, 0.25, 0.75], 1.0], [['pulmones'], [0, 0.05, 1], 1.0], [['delgado'], [0, 0, 1], 1.0], [['colon'], [0, 0, 1], 1.0], [['apendice'], [0.1, -0.2, 1], 1.0], [['higado'], [0.05, 0.02, 1], 1.0, {cic: 1, grasa: 0.5}],
];
const FOV = 14;
const Cam: React.FC<{p: THREE.Vector3; m: THREE.Vector3; fov: number}> = ({p, m, fov}) => { const c = useThree((s) => s.camera) as THREE.PerspectiveCamera; c.position.copy(p); c.lookAt(m); c.fov = fov; c.near = 0.05; c.far = 200; c.updateProjectionMatrix(); return null; };
const Luces: React.FC<{m: THREE.Vector3; d: THREE.Vector3}> = ({m, d}) => {
  const r = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), d).normalize(), L = (a: number, b: number, c: number) => m.clone().addScaledVector(r, a).addScaledVector(d, c).add(new THREE.Vector3(0, b, 0));
  const T = ({p, i, c}: {p: THREE.Vector3; i: number; c: string}) => { const o = React.useMemo(() => new THREE.Object3D(), []); o.position.copy(m); return <><primitive object={o} /><directionalLight position={p} target={o} intensity={i} color={c} /></>; };
  return <><T p={L(-6, 7, 8)} i={3.6} c="#fff4e6" /><T p={L(8, 2, 3)} i={1.1} c="#ffd9c2" /><T p={L(5, 5, -7)} i={3.4} c="#ffffff" /><T p={L(-7, 0, -5)} i={2.0} c="#cfe6ff" /></>;
};
const Suelto: React.FC<{c: C}> = ({c: [ks, dir, mg, e]}) => {
  const b = new THREE.Box3(); ks.forEach((k) => { geo(k).computeBoundingBox(); b.union(geo(k).boundingBox!); });
  const m = b.getCenter(new THREE.Vector3()), d = new THREE.Vector3(...dir).normalize(), R = b.getSize(new THREE.Vector3()).length() / 2;
  return <><Cam p={m.clone().addScaledVector(d, (R * 1.02 * mg) / Math.sin((FOV * Math.PI) / 360))} m={m} fov={FOV} /><Ambiente i={0.62} /><ambientLight intensity={0.35} /><Luces m={m} d={d} />
    {ks.map((k) => <Tejido key={k} k={k} e={{v: 1.3, ...e}} brillo={0.95} poro={k === 'cerebro' ? 30 : 18} bulto={0.35} />)}</>;
};
// torso de frente; quita los órganos de `sin`
const Torso: React.FC<{sin: Pieza[]; solo?: Pieza; luz?: Partial<Record<Pieza, Est>>; apaga?: number}> = ({sin, solo, luz = {}, apaga = 1}) => {
  const m = new THREE.Vector3(0.05, 12.25, 0);
  return <><Cam p={new THREE.Vector3(0.3, 12.6, 13.5)} m={m} fov={17.5} /><Ambiente i={0.55} /><ambientLight intensity={0.3} color="#9cc8ff" /><Luces m={m} d={new THREE.Vector3(0, 0, 1)} />
    {!solo && <><color attach="background" args={['#02060c']} /><Cristal g={geo('piel')} f={1.25} pot={1.9} /><Cristal g={esqueleto()} f={0.4} color="#6fb4e8" pot={1.5} /><Cristal g={geo('pulmones')} color="#ff8fa0" f={0.75} pot={1.6} />
    <Vaso g={vasosRojos()} color="#d42a30" /><Vaso g={vasosAzules()} color="#2d59d0" /></>}
    {PIEZAS.filter((k) => (solo ? k === solo : k !== 'pulmones' && !sin.includes(k))).map((k) => <Tejido key={k} k={k} e={{v: 1.2 * apaga, ...luz[k]}} brillo={0.9} bulto={0.35} poro={18} />)}</>;
};
export const Mini: React.FC = () => {
  const f = useCurrentFrame(), ok = useMallas();
  if (!ok) return null;
  const t = f >= SUELTO.length;
  return <AbsoluteFill><ThreeCanvas key={f} width={1920} height={1920} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}>
    {!t ? <Suelto c={SUELTO[f]} /> : f === 14 ? <Torso sin={[]} /> : f === 15 ? <Torso sin={['estomago']} /> : f === 16 ? <Torso sin={['higado', 'vesicula']} /> : <Torso sin={[]} solo="estomago" />}
  </ThreeCanvas></AbsoluteFill>;
};
