// Corte anatómico plano en relieve (estilo del reel de la epiglotis): placa con órganos reales y líquidos que SOLO existen dentro del canal.
import React, {useMemo} from 'react';
import {continueRender, delayRender, staticFile, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import L from './lamina.json';
import {azar, clamp, coser, Instancias, paso, unaVez} from './Base2';
import {Ambiente, useUnDibujo} from './Muestra';
import {RUIDO} from './Piezas';

type Placa = {placa: THREE.BufferGeometry; canal: Float32Array; canalI: Uint32Array; ducto: Float32Array; ductoI: Uint32Array};
const P: Record<string, Placa> = {};
const cargar = async (k: 'a' | 'b') => {
  const b = await (await fetch(staticFile(`organos/lamina-${k}.bin`))).arrayBuffer(), o = [...(L as unknown as Record<string, number[][]>)[k]], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, ...(o[0] as [number, number])), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, ...(o[1] as [number, number])), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, ...(o[2] as [number, number])), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, ...(o[3] as [number, number])), 1)); g.computeBoundingSphere();
  g.setAttribute('asa', new THREE.BufferAttribute(new Float32Array(b, ...(o[4] as [number, number])), 1)); o.splice(4, 1);
  P[k] = {placa: g, canal: new Float32Array(b, ...(o[4] as [number, number])), canalI: new Uint32Array(b, ...(o[5] as [number, number])), ducto: new Float32Array(b, ...(o[6] as [number, number])), ductoI: new Uint32Array(b, ...(o[7] as [number, number]))};
};
export const useLamina = () => {
  const [ok, set] = React.useState(!!P.b);
  React.useEffect(() => { if (ok) return; const h = delayRender('lamina'); Promise.all([cargar('a'), cargar('b')]).then(() => { set(true); continueRender(h); }); }, [ok]);
  return ok;
};
// carne mate y suave con poro fino
export const Placa3D: React.FC<{k: 'a' | 'b'; poro?: number; t?: number; asa?: {av: number; bulto: number; mal: number; oro: number}}> = ({k, poro = 60, t = 0, asa}) => {
  const U = useMemo(() => ({uT: {value: 0}, uA: {value: 0}, uB: {value: 0}, uM: {value: 0}, uO: {value: 0}}), []);
  U.uT.value = t; if (asa) { U.uA.value = asa.av; U.uB.value = asa.bulto; U.uM.value = asa.mal; U.uO.value = asa.oro; }
  const m = useMemo(() => {
    const q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.42, sheen: 0.25, sheenColor: new THREE.Color('#ffc4ae'), sheenRoughness: 0.6});
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float asa; varying vec3 vO; varying float vP; varying float vK; uniform float uT,uA,uB,uM,uO;`)
        .replace('#include <begin_vertex>', `vO=position; vec3 transformed=position; vK=step(0.,asa); { float u=mod(asa-uA,3.2)/3.2; vP=vK*smoothstep(0.,.12,u)*smoothstep(.36,.2,u); float e=vK*smoothstep(-.05,.1,position.z);
          transformed.z+=e*(.05*uB*vP*uO+.018*sin(asa*7.-uT*2.4)); transformed.xy+=vK*uM*.012*vec2(sin(uT*17.+asa*3.),cos(uT*15.+asa*2.)); }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vP; varying float vK; uniform float uT,uM,uO; ${RUIDO}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance+=vec3(.95,.52,.05)*vP*uO*.42*(.7+.5*fb(vO*14.)); totalEmissiveRadiance+=vec3(.75,.05,.02)*vK*uM*.08;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 q=vO*${poro.toFixed(1)}; float a=fb(q),e=.35; vec3 g=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 v=(viewMatrix*vec4(g,0.)).xyz; normal=normalize(normal-.16*(v-normal*dot(v,normal))); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.93+.14*fb(vO*22.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.06,.05),vK*uM*(.72+.14*sin(uT*6.)));');
    };
    q.customProgramCacheKey = () => 'placa' + poro;
    return q;
  }, [poro]);
  return <mesh geometry={P[k].placa} material={m} />;
};
// líquido dentro del canal: f(s, d, x, y) = grosor (0 = no hay). Nunca puede salir porque solo existe donde hay canal.
export const Liquido: React.FC<{k: 'a' | 'b'; de?: 'canal' | 'ducto'; f: (s: number, d: number, x: number, y: number) => number; suave?: number; children: React.ReactNode}> = ({k, de = 'canal', f, suave, children}) => {
  const g = useMemo(() => { const A = P[k][de], n = A.length / 5, q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); if (suave) q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); q.setIndex(new THREE.BufferAttribute(P[k][de === 'canal' ? 'canalI' : 'ductoI'], 1)); return q; }, [k, de]);
  const cA = g.attributes.color as THREE.BufferAttribute | undefined;
  const A = P[k][de], p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0, j = 0; j < A.length; i++, j += 5) { const h = f(A[j + 3], A[j + 4], A[j], A[j + 1]); p.setXYZ(i, A[j], A[j + 1], A[j + 2] + (h > 0 ? h : suave ? 0 : -0.14)); if (cA && suave) { const z = clamp(h / suave); cA.setW(i, z * z * (3 - 2 * z)); } }
  if (cA) cA.needsUpdate = true;
  p.needsUpdate = true; g.computeVertexNormals();
  return <mesh geometry={g} frustumCulled={false}>{children}</mesh>;
};
const EJ = (L as unknown as {eje: number[][]}).eje;
// punto del canal a avance s (lado -1..1) con el piso cóncavo
export const enCanal = (s: number, lado: number, alto = 0): [number, number, number] => {
  const u = clamp((s - EJ[0][3]) / (EJ[EJ.length - 1][3] - EJ[0][3])) * (EJ.length - 1.001), i = Math.floor(u), k = u - i, a = EJ[i], b = EJ[i + 1], w = a[2] + (b[2] - a[2]) * k, tx = b[0] - a[0], ty = b[1] - a[1], n = Math.hypot(tx, ty) || 1, o = lado * w * 0.8, q = clamp((w - Math.abs(o)) / 0.17);
  return [a[0] + tx * k - (ty / n) * o, a[1] + ty * k + (tx / n) * o, 0.06 - 0.2 * Math.sqrt(1 - (1 - q) ** 2) + 0.02 + alto];
};
const Camara: React.FC<{q: number[]}> = ({q}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  c.position.set(q[0], q[1], q[2]); c.lookAt(q[3], q[4], 0); c.fov = 34; c.near = 0.05; c.far = 40; c.updateProjectionMatrix(); return null;
};
const Uno: React.FC<{children: React.ReactNode}> = ({children}) => { useUnDibujo(); return <>{children}</>; };
export const Escena: React.FC<{q: number[]; children: React.ReactNode}> = ({q, children}) => {
  const {width, height} = useVideoConfig();
  return <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true, preserveDrawingBuffer: true}}><Uno><Ambiente i={0.32} /><Camara q={q} />
    <ambientLight intensity={0.55} color="#ffe6da" /><directionalLight position={[-3.5, 5, 6]} intensity={2.1} color="#fff2e2" /><directionalLight position={[5, -1, 2.5]} intensity={0.55} color="#6fd0d8" />{children}</Uno></ThreeCanvas>;
};
export const Grasa: React.FC = () => <meshPhysicalMaterial color="#eda51c" roughness={0.3} clearcoat={0.8} clearcoatRoughness={0.22} emissive="#c47a08" emissiveIntensity={0.38} />;
export const Bilis: React.FC<{op?: number; suave?: boolean}> = ({op = 0.85, suave}) => <meshPhysicalMaterial vertexColors={!!suave} depthWrite={!suave} color="#b2c32a" roughness={0.18} clearcoat={1} clearcoatRoughness={0.12} emissive="#7f9210" emissiveIntensity={0.55} transparent opacity={op} />;
export const Gotas: React.FC<{n: number; f: (i: number) => {s: number; lado: number; r: number; alto?: number}; color?: string; emis?: string}> = ({n, f, color = '#f6bd35', emis = '#c47a08'}) => <Instancias geo={unaVez('gotaL', () => new THREE.SphereGeometry(1, 18, 12))} n={n} f={(i) => { const q = f(i); return {p: enCanal(q.s, q.lado, (q.alto ?? 0) + q.r * 0.6), s: Math.max(1e-6, q.r)}; }}><meshPhysicalMaterial color={color} roughness={0.25} clearcoat={0.9} emissive={emis} emissiveIntensity={0.42} /></Instancias>;
// bola de grasa: tamaño menor que el canal, un poco blanda
export const Bola: React.FC<{s: number; r: number; t: number; i: number}> = ({s, r, t, i}) => { const p = enCanal(s, 0), w = 0.05 * Math.sin(t * 1.7 + i * 2);
  return r < 0.012 ? null : <mesh geometry={unaVez('bolaL' + (i % 3), () => { const g = new THREE.IcosahedronGeometry(1, 40), q = g.attributes.position, v = new THREE.Vector3(); for (let j = 0; j < q.count; j++) { v.fromBufferAttribute(q, j); const n = 1 + 0.05 * Math.sin(v.x * 2.6 + i) * Math.sin(v.y * 2.9 + 1 + i) + 0.035 * Math.sin(v.z * 4 + v.x * 3 + i); q.setXYZ(j, v.x * n, v.y * n, v.z * n); } return coser(g); })} position={[p[0], p[1], -0.01]} rotation={[0.2 * Math.sin(t * 0.6 + i), 0.2 * Math.cos(t * 0.5 + i), t * 0.25 + i]} scale={[r * (1 + w), r * (1 - w), r]}><Grasa /></mesh>; };
export {azar, clamp, paso};
