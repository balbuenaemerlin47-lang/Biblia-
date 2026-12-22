import React, {useMemo} from 'react';
import * as THREE from 'three';
import {organMat, pointsMat} from '../mats';
import {Dust} from './common';
import {rng} from '../core';

const NOISE = `
float hash3(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vnoise(p)*0.55 + vnoise(p*2.13)*0.3 + vnoise(p*4.7)*0.15; }`;

// ================= skin cross-section with a hair =================
export type SkinP = {retract?: number; water?: number; expose?: number; base?: number; dust?: number};
export const SkinSet: React.FC<{P: SkinP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(3);
    const block = new THREE.BoxGeometry(3.2, 1.6, 1.6, 64, 32, 32);
    const mat = new THREE.ShaderMaterial({
      uniforms: {uTop: {value: 0.8}, uTime: {value: 0}},
      vertexShader: `uniform float uTop; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW; ${NOISE}
        void main(){ vec3 p = position; float k = (p.y + 0.8)/1.6; p.y = -0.8 + k*(uTop+0.8);
          if (position.y > 0.79) p.y += (fbm(vec3(p.xz*3.0, 0.0))-0.5)*0.05;
          vP = p; vec4 w = modelMatrix*vec4(p,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTop; varying vec3 vP; varying vec3 vN; varying vec3 vV; varying vec3 vW; ${NOISE}
        void main(){
          float depth = uTop - vP.y;
          float n = fbm(vP*6.0);
          vec3 epi = mix(vec3(0.78,0.52,0.44), vec3(0.88,0.64,0.54), n);
          vec3 der = mix(vec3(0.82,0.38,0.42), vec3(0.95,0.55,0.55), fbm(vP*vec3(4.0,14.0,4.0)));
          float fib = smoothstep(0.55,0.7,fbm(vec3(vP.x*3.0, vP.y*22.0, vP.z*3.0)));
          der = mix(der, vec3(1.0,0.82,0.8), fib*0.35);
          float glob = smoothstep(0.35,0.2,length(fract(vP*vec3(5.0,5.0,5.0))-0.5));
          vec3 fat = mix(vec3(0.98,0.85,0.45), vec3(0.85,0.65,0.3), glob);
          vec3 c = depth < 0.12 ? epi : (depth < 0.95 ? der : fat);
          c = mix(c, epi*0.9, smoothstep(0.14,0.1,depth)*smoothstep(0.08,0.12,depth));
          vec3 n3 = normalize(vN); vec3 L = normalize(vec3(0.4,0.9,0.6));
          float dif = 0.35 + 0.75*max(dot(n3,L),0.0);
          float fr = pow(1.0-max(dot(n3,normalize(vV)),0.0), 3.0);
          c = c*dif + vec3(0.4,0.6,1.0)*fr*0.25;
          gl_FragColor = vec4(c*0.9,1.0);
        }`,
    });
    // hair shaft
    const hairPts = [new THREE.Vector3(0, -0.55, 0), new THREE.Vector3(0.02, 0.2, 0), new THREE.Vector3(0.09, 0.9, 0.0), new THREE.Vector3(0.22, 1.7, 0.02)];
    const hair = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hairPts), 80, 0.03, 10, false);
    const hairMat = new THREE.ShaderMaterial({
      uniforms: {uTop0: {value: 0.8}, uTop: {value: 0.8}, uExpose: {value: 0}},
      vertexShader: `varying vec3 vW; varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = position; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uTop0; uniform float uTop; uniform float uExpose; varying vec3 vW; varying vec3 vN; varying vec3 vV;
        void main(){ vec3 n = normalize(vN); float d = 0.35 + 0.7*max(dot(n, normalize(vec3(0.4,0.9,0.6))),0.0);
          float spec = pow(max(dot(n, normalize(normalize(vec3(0.4,0.9,0.6))+normalize(vV))),0.0), 30.0);
          vec3 c = vec3(0.22,0.13,0.08)*d + spec*0.4;
          float band = step(uTop, vW.y)*step(vW.y, uTop0);
          c = mix(c, vec3(1.0,0.75,0.25)*1.4, band*uExpose);
          gl_FragColor = vec4(c,1.0); }`,
    });
    // follicle (bulb + sheath) and dividing cells at the base
    const bulb = new THREE.SphereGeometry(0.09, 24, 16); bulb.scale(1, 1.3, 1);
    const sheath = new THREE.CylinderGeometry(0.06, 0.08, 0.9, 16, 1, true);
    const fMat = organMat('#f0b6a8', {noise: 20, opacity: 0.55}); fMat.depthWrite = false;
    const bMat = organMat('#e48a6e', {noise: 30});
    // water droplets leaving the skin
    const N = 220, pos: number[] = [], sd: number[] = [], lf: number[] = [];
    for (let i = 0; i < N; i++) {pos.push((r() - 0.5) * 3, 0.7 + r() * 0.1, (r() - 0.5) * 1.5); sd.push(r()); lf.push(2);}
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    wg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(sd), 1));
    wg.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(lf), 1));
    const wm = pointsMat('#6fc3ff', 0.02);
    return {block, mat, hair, hairMat, bulb, sheath, fMat, bMat, wg, wm, base: pos.slice()};
  }, []);
  const top = 0.8 - 0.28 * (P.retract ?? 0);
  obj.mat.uniforms.uTop.value = top;
  obj.mat.uniforms.uTime.value = t;
  obj.hairMat.uniforms.uTop.value = top + 0.02;
  obj.hairMat.uniforms.uExpose.value = P.expose ?? 0;
  for (const m of [obj.fMat, obj.bMat]) m.uniforms.uTime.value = t;
  obj.bMat.uniforms.uGlow.value = P.base ?? 0;
  obj.bMat.uniforms.uDead.value = 0.5 * (1 - (P.base ?? 0));
  // droplets rise
  const p = obj.wg.getAttribute('position') as THREE.BufferAttribute;
  const sd = obj.wg.getAttribute('aSeed') as THREE.BufferAttribute;
  const w = P.water ?? 0;
  for (let i = 0; i < p.count; i++) {
    const s = sd.getX(i);
    const k = ((t * 0.25 + s) % 1);
    p.setY(i, top + k * 0.9);
  }
  p.needsUpdate = true;
  obj.wm.uniforms.uTime.value = t;
  obj.wm.uniforms.uOpacity.value = w;
  return (
    <group rotation={[0.1, -0.3, 0]}>
      <mesh geometry={obj.block} material={obj.mat} />
      <group position={[0, 0, 0.8]}>
        <mesh geometry={obj.hair} material={obj.hairMat} />
        <mesh geometry={obj.sheath} material={obj.fMat} position={[0.01, -0.12, 0]} renderOrder={3} />
        <mesh geometry={obj.bulb} material={obj.bMat} position={[0, -0.58, 0]} />
      </group>
      {w > 0.01 && <points geometry={obj.wg} material={obj.wm} renderOrder={6} />}
      <Dust t={t} spread={3.5} n={300} opacity={P.dust ?? 0.3} color="#ffe0c8" size={0.006} />
    </group>
  );
};

// ================= eye with cornea =================
export type EyeP = {cornea?: number; lift?: number; glow?: number; dust?: number};
export const EyeSet: React.FC<{P: EyeP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const sclera = new THREE.SphereGeometry(1, 96, 64);
    const sMat = new THREE.ShaderMaterial({
      uniforms: {uTime: {value: 0}},
      vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP = position; vec4 w = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV; ${NOISE}
        void main(){ vec3 n = normalize(vN); vec3 v = normalize(vV);
          float r = length(vP.xy); float front = vP.z;
          vec3 c = vec3(0.93,0.9,0.88);
          float vein = smoothstep(0.62,0.7,fbm(vec3(vP.xy*5.0, vP.z*2.0))) * smoothstep(0.2,0.9,-front+0.6);
          c = mix(c, vec3(0.85,0.3,0.3), vein*0.45);
          // iris + pupil on the front
          float ir = smoothstep(0.47,0.45,r)*step(0.0,front);
          float ang = atan(vP.y, vP.x);
          vec3 iris = mix(vec3(0.15,0.35,0.55), vec3(0.35,0.6,0.75), fbm(vec3(ang*6.0, r*14.0, 0.0)));
          iris *= 0.7 + 0.4*smoothstep(0.2,0.45,r);
          c = mix(c, iris, ir);
          float pu = smoothstep(0.19,0.17,r)*step(0.0,front);
          c = mix(c, vec3(0.02), pu);
          float dif = 0.3 + 0.8*max(dot(n, normalize(vec3(0.4,0.8,0.7))),0.0);
          float fr = pow(1.0-max(dot(n,v),0.0), 2.5);
          c = c*dif + vec3(0.35,0.6,1.0)*fr*0.5;
          gl_FragColor = vec4(c*0.62,1.0); }`,
    });
    const cornea = new THREE.SphereGeometry(0.62, 64, 32, 0, Math.PI * 2, 0, 0.95);
    cornea.rotateX(Math.PI / 2);
    const cMat = new THREE.ShaderMaterial({
      uniforms: {uHi: {value: 0}, uTime: {value: 0}},
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform float uHi; uniform float uTime; varying vec3 vN; varying vec3 vV;
        void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; float f = pow(1.0-abs(dot(n, normalize(vV))), 2.0);
          float spec = pow(max(dot(n, normalize(normalize(vec3(0.5,0.8,0.6))+normalize(vV))),0.0), 80.0);
          vec3 c = vec3(0.5,0.8,1.0)*f*0.6 + spec*1.2 + vec3(1.0,0.78,0.35)*uHi*(0.06+f*1.2)*(0.85+0.15*sin(uTime*4.0));
          gl_FragColor = vec4(c,1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const nerve = new THREE.CylinderGeometry(0.16, 0.2, 0.9, 24); nerve.rotateX(Math.PI / 2);
    const nMat = organMat('#e9cfa8', {noise: 20});
    return {sclera, sMat, cornea, cMat, nerve, nMat};
  }, []);
  obj.cMat.uniforms.uHi.value = P.cornea ?? 0;
  obj.cMat.uniforms.uTime.value = t;
  obj.nMat.uniforms.uTime.value = t;
  const lift = P.lift ?? 0;
  return (
    <group rotation={[0.08 * Math.sin(t * 0.5), -0.5 + 0.1 * Math.sin(t * 0.3), 0]}>
      <mesh geometry={obj.sclera} material={obj.sMat} />
      <mesh geometry={obj.nerve} material={obj.nMat} position={[0, 0, -1.25]} />
      <mesh geometry={obj.cornea} material={obj.cMat} position={[0, 0, 0.43 + lift * 0.9]} rotation={[0, lift * 0.5, 0]} renderOrder={5} />
      <Dust t={t} spread={3.5} n={350} opacity={P.dust ?? 0.4} />
    </group>
  );
};
