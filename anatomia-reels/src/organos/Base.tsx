// Herramientas comunes de los interiores: carne húmeda, túneles, cámara y lienzo de un solo dibujo.
import React, {useMemo} from 'react';
import {useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {azar, barrido, clamp, coser, curva, fib, geoGlobulo, Instancias, mez, paso, pintar, Puntos, unaVez, V} from '../largo/Kit';
import {PERF, RUIDO} from './Piezas';
import {Ambiente, camaraEn, K, useUnDibujo} from './Muestra';
export {azar, barrido, clamp, coser, curva, fib, geoGlobulo, Instancias, mez, paso, pintar, Puntos, unaVez, V, camaraEn};
export type {K};

export type Carne = {bulto?: number; poro?: number; brillo?: number; dentro?: boolean; emis?: string; ei?: number; borde?: string; bf?: number; ola?: [number, number, number]; tinte?: string; op?: number; frente?: number};
// material húmedo con relieve; ola = [amplitud, frecuencia en z, fase]
export const MatCarne: React.FC<Carne> = ({bulto = 0.5, poro = 6, brillo = 0.7, dentro = false, emis = '#000', ei = 0, borde = '#ff8a6a', bf = 0.35, ola = [0, 1, 0], tinte = '#fff', op = 1, frente}) => {
  const conF = frente !== undefined; // solo se ve lo que ya pasó el frente (z mayor), con borde encendido
  const m = useMemo(() => {
    const u = {uOla: {value: new THREE.Vector3()}, uB: {value: new THREE.Color()}, uBf: {value: 0}, uFr: {value: 0}};
    const q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.46, clearcoat: brillo, clearcoatRoughness: 0.28, side: dentro ? THREE.BackSide : THREE.FrontSide, transparent: op < 1});
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform vec3 uOla;').replace('#include <begin_vertex>', 'vO=position; vec3 transformed=position+normal*uOla.x*sin(position.z*uOla.y-uOla.z);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform vec3 uB; uniform float uBf,uFr; ${RUIDO}`)
        .replace('#include <clipping_planes_fragment>', !conF ? '#include <clipping_planes_fragment>' : `#include <clipping_planes_fragment>
          float dF=vO.z-uFr+2.2*(fb(vO*.9)-.5)+.5*(fb(vO*4.)-.5); if(dF<0.) discard;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 q=vO*${poro.toFixed(2)}; float a=fb(q),ee=.35; vec3 gr=vec3(fb(q+vec3(ee,0,0))-a,fb(q+vec3(0,ee,0))-a,fb(q+vec3(0,0,ee))-a)/ee; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-${bulto.toFixed(2)}*(gv-normal*dot(gv,normal))); }`)
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); outgoingLight+=uB*fr*uBf;${conF ? ' outgoingLight+=vec3(1.,.30,.08)*exp(-dF*5.)*.9;' : ''}\n#include <opaque_fragment>`);
    };
    q.customProgramCacheKey = () => `carne${bulto}|${poro}${conF ? 'f' : ''}`;
    return Object.assign(q, {u});
  }, [bulto, poro, brillo, dentro, op < 1, conF]);
  m.u.uFr.value = frente ?? 0;
  m.u.uOla.value.set(...ola); m.u.uB.value.set(borde); m.u.uBf.value = bf; m.emissive.set(emis); m.emissiveIntensity = ei; m.color.set(tinte); m.opacity = op;
  return <primitive object={m} attach="material" />;
};
// gota o célula con borde de luz
export const Gel: React.FC<{color: string; emis?: number; op?: number; rug?: number}> = ({color, emis = 0.25, op = 1, rug = 0.35}) => <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={emis} roughness={rug} clearcoat={0.7} clearcoatRoughness={0.25} transparent={op < 1} opacity={op} depthWrite={op >= 1} />;
// abre el lente en formato vertical para no perder los lados (1 = normal)
export const LENTE = {k: 1};
export const Ojo: React.FC<{q: number[]; t: number; near?: number}> = ({q, t, near = 0.03}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const s = 0.014 * V(q[0] - q[3], q[1] - q[4], q[2] - q[5]).length();
  cam.position.set(q[0] + s * Math.sin(t * 0.8), q[1] + s * Math.sin(t * 1.15 + 1), q[2]);
  cam.up.set(Math.sin(0.04 * Math.sin(t * 0.3)), 1, 0); cam.lookAt(q[3], q[4], q[5]);
  cam.fov = LENTE.k === 1 ? q[6] : (Math.atan(Math.tan((q[6] * Math.PI) / 360) * LENTE.k) * 360) / Math.PI; cam.near = near; cam.far = 90; cam.updateProjectionMatrix();
  return null;
};
const Uno: React.FC<{children: React.ReactNode}> = ({children}) => { useUnDibujo(); return <>{children}</>; };
export const Lienzo: React.FC<{children: React.ReactNode; amb?: number}> = ({children, amb = 0.4}) => {
  const {width, height} = useVideoConfig();
  return <ThreeCanvas width={width} height={height} gl={{antialias: PERF.aa, alpha: true, preserveDrawingBuffer: true}}><Uno><Ambiente i={amb} />{children}</Uno></ThreeCanvas>;
};
export const Niebla: React.FC<{color: string; d: number}> = ({color, d}) => <fogExp2 attach="fog" args={[color, d]} />;
// túnel visto por dentro, con color por vértice
export const tubo = (k: string, c: () => THREE.Curve<THREE.Vector3>, r: (u: number, a: number) => number, col: (u: number, a: number, c: THREE.Color) => void, nu = 240, nv = 90) => unaVez(k, () => {
  const g = barrido(c(), r, nu, nv);
  return pintar(g, (_, q, i) => { const m = nv + 1; col(Math.floor(i / m) / nu, ((i % m) / nv) * Math.PI * 2, q); });
});
export const C = (h: string) => new THREE.Color(h);
export const sube = (t: number, a: number, b: number, c = 1e9, d = 1e9 + 1) => paso(t, a, b) * (1 - paso(t, c, d));
export const mod1 = (x: number) => ((x % 1) + 1) % 1;
// partículas que recorren una curva
export const Flujo: React.FC<{c: THREE.Curve<THREE.Vector3>; t: number; n?: number; vel?: number; ancho?: number; tam?: number; color?: string; op?: number; a?: number; b?: number; encima?: boolean}> = ({c, t, n = 60, vel = 0.2, ancho = 0.05, tam = 0.08, color = '#ffd27a', op = 1, a = 0, b = 1, encima = true}) => {
  const P = useMemo(() => c.getSpacedPoints(200), [c]);
  return op > 0.01 ? <Puntos n={n} tam={tam} op={op} color={color} encima={encima} f={(i) => { const u = a + (b - a) * mod1(azar(i * 1.7) + t * vel), p = P[Math.min(200, Math.floor(u * 200))]; return [p.x + (azar(i + 60) - 0.5) * ancho, p.y + (azar(i + 160) - 0.5) * ancho, p.z + (azar(i + 260) - 0.5) * ancho]; }} brillo={(i) => 0.4 + 0.6 * azar(i + 9)} /> : null;
};
// glóbulos rojos que avanzan por un túnel
export const Globulos: React.FC<{c: THREE.Curve<THREE.Vector3>; n: number; s: number; r: number; fase: number; t: number; a?: number; b?: number; color?: (i: number) => string; filtro?: (i: number, u: number) => number; ojo?: number[]}> = ({c, n, s, r, fase, t, a = 0, b = 1, color, filtro, ojo}) => {
  const {P, F} = useMemo(() => ({P: c.getSpacedPoints(300), F: c.computeFrenetFrames(300, false)}), [c]);
  const rojos = ['#c3131a', '#a80e16', '#d8262a', '#b51219'];
  return <Instancias geo={geoGlobulo()} n={n} f={(i) => {
    const u = a + (b - a) * mod1(azar(i * 1.31 + 5) + fase * (0.75 + 0.5 * azar(i + 77))), j = Math.min(300, Math.max(0, Math.round(u * 300))), p = P[j].clone(), g = azar(i + 500) * 6.283 + 0.3 * Math.sin(t * 0.7 + i), R = r * Math.sqrt(azar(i + 900));
    p.addScaledVector(F.normals[j], Math.cos(g) * R).addScaledVector(F.binormals[j], Math.sin(g) * R);
    return {p: [p.x, p.y, p.z], r: [azar(i) * 6 + t * (0.6 + azar(i + 3)), azar(i + 1) * 6 + t * 0.5, azar(i + 2) * 6], s: Math.max(1e-5, s * (0.85 + 0.3 * azar(i + 40)) * Math.min(1, mod1(azar(i * 1.31 + 5) + fase * (0.75 + 0.5 * azar(i + 77))) * 25) * (filtro ? filtro(i, u) : 1) * (ojo ? paso(Math.hypot(p.x - ojo[0], p.y - ojo[1], p.z - ojo[2]), 0.7, 1.5) : 1)), c: color ? color(i) : rojos[i % 4]};
  }}><meshPhysicalMaterial roughness={0.42} clearcoat={0.6} clearcoatRoughness={0.3} emissive="#5a0608" emissiveIntensity={0.35} /></Instancias>;
};
