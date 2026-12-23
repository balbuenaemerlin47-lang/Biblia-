// Reel vertical "Sin vesícula, ¿a dónde va la grasa?": órganos reales a su tamaño y la grasa siempre DENTRO del estómago y del intestino.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from '../Reel';
import {azar, C, camaraEn, clamp, curva, Instancias, K, LENTE, Lienzo, MatCarne, mod1, Ojo, paso, pintar, Puntos, unaVez} from './Base2';
import {Lona} from './Completo';
import {Ambiente, lat, PIEZAS, useUnDibujo} from './Muestra';
import {Cristal, esqueleto, Est, geo, Pieza, RUIDO, Tejido, useMallas, Vaso, vasosAzules, vasosRojos} from './Piezas';

// grasa que llena un órgano real: la misma malla metida hacia adentro y cortada en el nivel del líquido
const Relleno: React.FC<{k: Pieza; mete: number; nivel: number; t: number}> = ({k, mete, nivel, t}) => {
  const m = useMemo(() => {
    const u = {uN: {value: 0}, uM: {value: 0}, uT: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#dca11c', roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.22, emissive: '#7a4a04', emissiveIntensity: 0.22, side: THREE.DoubleSide});
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform float uM;').replace('#include <begin_vertex>', 'vec3 transformed=position-normal*uM; vO=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uN,uT; ${RUIDO}`)
        .replace('#include <clipping_planes_fragment>', 'if(vO.y>uN+.018*sin(vO.x*9.+uT*2.)+.012*sin(vO.z*13.-uT*2.6)) discard;')
        .replace('#include <normal_fragment_maps>', 'if(!gl_FrontFacing) normal=normalize((viewMatrix*vec4(.12*sin(vO.x*9.+uT*2.),1.,.12*sin(vO.z*13.-uT*2.6),0.)).xyz);')
        .replace('#include <color_fragment>', 'diffuseColor.rgb*=.8+.4*fb(vO*7.+vec3(0.,-uT*.2,0.)); if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.72,.26),.5);');
    };
    return Object.assign(q, {u});
  }, []);
  m.u.uN.value = nivel; m.u.uM.value = mete; m.u.uT.value = t;
  return <mesh geometry={geo(k)} material={m} />;
};

export const CuerpoGrasa: React.FC<{t: number; q: number[]}> = ({t, q}) => {
  useUnDibujo();
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera, L = lat(t);
  c.position.set(q[0], q[1], q[2]); c.lookAt(q[3], q[4], q[5]); c.fov = q[6]; c.near = 0.02; c.far = 90; c.updateProjectionMatrix();
  const est = {} as Record<Pieza, Est>; for (const k of PIEZAS) est[k] = {v: 0.92};
  est.corazon = {v: 0.8, latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]};
  const ducto = unaVez('ductoG', () => curva([[-0.3, 11.62, 0.42], [-0.22, 11.45, 0.42], [-0.2, 11.28, 0.42], [-0.24, 11.12, 0.44]]));
  return <>
    <Ambiente i={0.45} /><ambientLight intensity={0.25} color="#9cc8ff" /><directionalLight position={[-4, 17, 8]} intensity={2.8} color="#fff0de" /><directionalLight position={[6, 14, -7]} intensity={2.4} color="#3fb2ff" /><pointLight position={[2.5, 8.6, 4]} intensity={16} color="#ff9a55" /><pointLight position={[0.5, 11.6, 1.7]} intensity={0.5} color="#ffd070" />
    <Cristal g={geo('piel')} f={0.95} /><Cristal g={esqueleto()} f={0.32} color="#6fb4e8" pot={1.5} cerca={[0.8, 2.4]} orden={5} /><Cristal g={geo('pulmones')} color="#ff8fa0" f={0.5} pot={1.7} cerca={[0.15, 0.9]} orden={6} />
    <Vaso g={vasosRojos()} color="#c4242a" f={0.85} /><Vaso g={vasosAzules()} color="#2d4fb8" f={0.85} />
    <Tejido k="corazon" e={est.corazon} brillo={0.85} poro={20} /><Tejido k="grandes" e={est.grandes} brillo={0.6} /><Tejido k="higado" e={est.higado} brillo={0.8} poro={16} bulto={0.32} />
    <Tejido k="esofago" e={est.esofago} /><Tejido k="bazo" e={est.bazo} brillo={0.75} poro={18} bulto={0.35} /><Tejido k="pancreas" e={est.pancreas} poro={22} bulto={0.24} /><Tejido k="rinones" e={est.rinones} brillo={0.8} poro={18} bulto={0.3} />
    <Tejido k="delgado" e={est.delgado} brillo={0.8} onda={[0.012, t * 2.6]} /><Tejido k="colon" e={est.colon} onda={[0.008, t * 1.6]} />
    {/* estómago transparente con la grasa adentro */}
    <Relleno k="estomago" mete={0.045} nivel={11.86} t={t} />
    <Cristal g={geo('estomago')} color="#ff7a66" f={0.85} pot={1.7} cerca={[0.1, 0.5]} orden={6} />
    <mesh geometry={unaVez('ductoGeo', () => new THREE.TubeGeometry(ducto, 40, 0.035, 14))}><meshPhysicalMaterial color="#b9c431" roughness={0.35} clearcoat={0.8} emissive="#7d8a10" emissiveIntensity={0.5} /></mesh>
  </>;
};

// ---------- intestino en corte: media caña con pared gruesa, pliegues y vellosidades; todo pasa entre las dos paredes ----------
const RI = 2.15, eje = (x: number) => 0.22 * Math.sin(x * 0.42 + 0.5), pliegue = (x: number) => 0.34 * Math.pow(0.5 + 0.5 * Math.sin(x * 2.35 + 0.35 * Math.sin(x * 1.1)), 3);
const media = () => unaVez('mediaCania', () => {
  const nx = 420, A0 = 0.44 * Math.PI, arco = 90, cara = 14, ext = 40, X: number[] = [], N: number[] = [], Cc: number[] = [], I: number[] = [], m = arco + 1 + cara * 2 + ext;
  const col = new THREE.Color();
  for (let i = 0; i <= nx; i++) { const x = -9 + (18 * i) / nx, yc = eje(x);
    for (let j = 0; j < m; j++) { let a: number, r: number; const ri = RI - pliegue(x), ro = RI + 0.62 + 0.05 * Math.sin(x * 1.7);
      if (j <= arco) { a = A0 + (2 * Math.PI - 2 * A0) * (j / arco); r = ri - 0.03 * Math.sin(a * 23 + x * 9) * Math.sin(x * 17); col.set('#c9625a').lerp(C('#8d2c33'), clamp(1 - pliegue(x) * 3)); }
      else if (j <= arco + cara) { const k = (j - arco) / cara; a = 2 * Math.PI - A0; r = ri + (ro - ri) * k; col.set(k < 0.3 ? '#e58d80' : k < 0.52 ? '#f3c9b2' : k < 0.86 ? '#b8453f' : '#d98a78'); }
      else if (j <= arco + cara + ext) { const k = (j - arco - cara) / ext; a = 2 * Math.PI - A0 - (2 * Math.PI - 2 * A0) * k; r = ro; col.set('#a8443f'); }
      else { const k = 1 - (j - arco - cara - ext) / cara; a = A0; r = ri + (ro - ri) * k; col.set(k < 0.3 ? '#e58d80' : k < 0.52 ? '#f3c9b2' : k < 0.86 ? '#b8453f' : '#d98a78'); }
      // a = 0 mira a la cámara (+z)
      X.push(x, yc + Math.sin(a) * r, Math.cos(a) * r); Cc.push(col.r, col.g, col.b);
    } }
  for (let i = 0; i < nx; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals(); void N;
  return g;
});
const vello = () => unaVez('velloG', () => pintar(new THREE.CapsuleGeometry(0.055, 0.2, 6, 12).translate(0, 0.12, 0), (v, c) => { c.set('#8d2c33').lerp(C('#f0a294'), clamp(v.y / 0.26)); }));
const bola = () => unaVez('bolaG', () => pintar(new THREE.IcosahedronGeometry(1, 28), (v, c) => { c.set('#ffffff'); void v; }));
const GOTAS = 620, BL: [number, number, number, number][] = [[-1.55, 0.35, 0.15, 0.92], [0.75, -0.55, 0.35, 1.02], [2.7, 0.55, 0, 0.8], [-3.5, -0.4, 0.1, 0.85], [4.6, -0.3, 0.1, 0.85]];
const PAP: [number, number, number] = [0.35, 1.62, -0.75];
// k: 0 = grasa en bolas grandes … 1 = todo en gotitas; bilis 0..1
export const Corte: React.FC<{t: number; q: number[]; k: number; bilis: number}> = ({t, q, k, bilis}) => {
  const ks = (i: number) => clamp(k * 1.5 - [0.1, 0, 0.3, 0.42, 0.5][i]);
  const chorro = unaVez('chorroG', () => curva([PAP, [0.4, 1.15, -0.35], [0.55, 0.7, 0.35], [0.65, 0.35, 0.95]]));
  const V0 = useMemo(() => Array.from({length: 5200}, (_, i) => ({x: -8 + 16 * azar(i * 1.3), a: Math.PI * (0.47 + 1.06 * azar(i + 7000)), s: 0.75 + 0.6 * azar(i + 90)})), []);
  return <Lienzo amb={0.4}>
    <Ojo q={q} t={t} /><fogExp2 attach="fog" args={['#0a1a2c', 0.022]} />
    <ambientLight intensity={0.35} color="#ffdcc8" /><directionalLight position={[-5, 7, 8]} intensity={2.3} color="#fff0d8" /><directionalLight position={[6, -2, 5]} intensity={0.9} color="#4aa8ff" /><pointLight position={[0.5, 0.3, -0.6]} intensity={5} color="#ffc060" /><pointLight position={[0, 5, -2]} intensity={14} color="#3fa8ff" />
    <mesh geometry={media()}><MatCarne bulto={0.35} poro={5} brillo={0.9} borde="#ff9a80" bf={0.25} /></mesh>
    <Instancias geo={vello()} n={V0.length} f={(i) => { const {x, a, s} = V0[i], r = RI - pliegue(x) + 0.02, w = 0.25 * Math.sin(t * 1.7 + x * 2 + a * 3); return {p: [x, eje(x) + Math.sin(a) * r, Math.cos(a) * r], ...(() => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(w, -Math.sin(a), -Math.cos(a)).normalize())); return {r: [e.x, e.y, e.z] as [number, number, number], s}; })()}; }}><MatCarne bulto={0.2} poro={10} brillo={0.8} borde="#ffb0a0" bf={0.5} /></Instancias>
    {/* papila por donde entra la bilis */}
    <mesh position={PAP} rotation={[0.9, 0, 0]} scale={[1, 1, 1]}><torusGeometry args={[0.2, 0.12, 18, 36]} /><meshPhysicalMaterial color="#e08a7a" roughness={0.4} clearcoat={0.8} /></mesh>
    {bilis > 0.01 && <><mesh geometry={unaVez('chorroGeo', () => new THREE.TubeGeometry(chorro, 60, 0.13, 18))}><meshPhysicalMaterial color="#a9c21e" roughness={0.2} clearcoat={1} transparent opacity={0.6 * bilis} emissive="#6f8a08" emissiveIntensity={0.7} depthWrite={false} /></mesh>
      <Puntos n={520} tam={0.3} op={0.55 * bilis} color="#b8d62a" f={(i) => { const b = BL[i % 3], a = azar(i) * 6.28 + t * 0.5, h = Math.acos(2 * azar(i + 40) - 1), r = b[3] * (1.05 + 0.3 * azar(i + 80)); return [b[0] + Math.sin(h) * Math.cos(a) * r, eje(b[0]) + b[1] + Math.cos(h) * r * 0.9, b[2] + Math.sin(h) * Math.sin(a) * r]; }} brillo={(i) => 0.15 + 0.3 * azar(i)} /></>}
    {BL.map(([x, y, z, r], i) => { const s = r * (1 - 0.86 * paso(ks(i), 0, 1)); return s < 0.16 ? null : <mesh key={i} geometry={bola()} position={[x + 0.12 * Math.sin(t * 0.5 + i), eje(x) + y * (1 - 0.1 * Math.sin(t * 0.6 + i)), z]} scale={[s * (1.12 + 0.05 * Math.sin(t * 1.3 + i)), s * (0.92 - 0.04 * Math.sin(t * 1.3 + i)), s]} rotation={[0, t * 0.2 + i, 0.2 * Math.sin(t * 0.4 + i)]}>
      <meshPhysicalMaterial color="#f5c02f" roughness={0.22} clearcoat={1} clearcoatRoughness={0.12} emissive="#b87408" emissiveIntensity={0.42} /></mesh>; })}
    <Instancias geo={unaVez('gotaG', () => new THREE.SphereGeometry(1, 20, 14))} n={GOTAS} f={(i) => { const j = i % 5, b = BL[j], u = clamp((ks(j) - 0.85 * azar(i + 3)) / 0.35), a = azar(i) * 6.283, h = Math.acos(2 * azar(i + 40) - 1), r = b[3] * (0.95 + (0.25 + 1.5 * azar(i + 70)) * paso(u, 0, 1));
      let y = b[1] + Math.cos(h) * r, z = b[2] + Math.sin(h) * Math.sin(a) * r * 0.8; const m = Math.hypot(y, z), M = RI - 0.62; if (m > M) { y *= M / m; z *= M / m; } const x = b[0] + Math.sin(h) * Math.cos(a) * r * 1.25 + 0.08 * Math.sin(t * 0.7 + i);
      return {p: [x, eje(x) + y + 0.05 * Math.sin(t * 0.9 + i * 2), z], s: (0.05 + 0.075 * azar(i + 20) ** 2) * paso(u, 0, 0.3) + 1e-5, c: azar(i + 9) > 0.5 ? '#ffcb3a' : '#f7b52a'}; }}><meshPhysicalMaterial roughness={0.2} clearcoat={1} emissive="#b87408" emissiveIntensity={0.5} /></Instancias>
  </Lienzo>;
};

const Fondo = () => <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)'}} />;
const CUERPO: K[] = [[0, [0.7, 12.1, 7.2], [0.05, 11.95, 0], 50], [3, [0.75, 11.85, 3.1], [0.25, 11.7, 0.3], 50]];
const CORTE: K[] = [[4, [-0.3, 0.35, 5.9], [0.1, 0, 0], 50], [10, [0.5, 0.2, 5.0], [0.6, -0.1, 0], 50]];
export const MuestraGrasa: React.FC = () => {
  LENTE.k = 1.45; useFuente();
  const ok = useMallas(), f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps;
  return <AbsoluteFill style={{background: '#02060c'}}><Fondo />
    {ok && t < 4 && <Lona><CuerpoGrasa t={t} q={camaraEn(CUERPO, t)} /></Lona>}
    {ok && t >= 4 && <Corte t={t} q={camaraEn(CORTE, t)} k={paso(t, 5.4, 9.4)} bilis={paso(t, 4.8, 5.6)} />}
  </AbsoluteFill>;
};
void mod1;
