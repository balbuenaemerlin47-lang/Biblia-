import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Meshes, BODY_Y0} from '../meshes';
import {organMat, glassMat, pointsMat} from '../mats';
import {Dust} from './common';
import {rng} from '../core';

export type Org = 'brain' | 'heart' | 'lungs' | 'liver' | 'kidneys' | 'gut' | 'pancreas';
export const ORG_LIST: Org[] = ['brain', 'heart', 'lungs', 'liver', 'kidneys', 'gut', 'pancreas'];
export const ORG_COLOR: Record<string, string> = {
  brain: '#d98c97', heart: '#a3202e', heartV: '#8a1b2a', lungs: '#d98088', liver: '#86301f', kidneys: '#8e2230', gut: '#d48a78', pancreas: '#d9a56a', eyes: '#c9d8e8', valves: '#e8d2b0', bone: '#e9dcc2',
};

export type BodyP = {
  glow?: Partial<Record<Org, number>>;
  dead?: Partial<Record<Org, number>>;
  spark?: Partial<Record<Org, number>>;
  beat?: number;
  skin?: number; // glass intensity
  warm?: number; // glass warm tint (alive heat)
  cold?: number;
  sweep?: number; // world x of a light sweep
  ring?: number; // -1 hidden, else fill 0..1
  ringOpacity?: number;
  settle?: number; // blood settling 0..1 (-1 hidden)
  dust?: number;
  stiff?: number; // x of the stiffness front (-1 head .. 1 feet)
  stiffAmt?: number;
  livor?: number;
  stream?: number; // oxygen stream heart->brain
  out?: Partial<Record<Org, number>>; // organs rising out (donation)
};

export const BodySet: React.FC<{m: Meshes; P: BodyP; t: number}> = ({m, P, t}) => {
  const mats = useMemo(() => {
    const o: Record<string, THREE.ShaderMaterial> = {};
    for (const k of ORG_LIST) o[k] = organMat(ORG_COLOR[k], {opacity: k === 'lungs' ? 0.55 : 1});
    o.heartV = organMat(ORG_COLOR.heartV);
    o.skin = glassMat('#3aa0ff');
    o.lungs.depthWrite = false;
    return o;
  }, []);
  for (const k of ORG_LIST) {
    const u = mats[k].uniforms;
    u.uGlow.value = P.glow?.[k] ?? 0;
    u.uDead.value = P.dead?.[k] ?? 0;
    u.uSpark.value = P.spark?.[k] ?? 0;
    u.uTime.value = t;
    u.uSweep.value = P.sweep ?? -10;
  }
  mats.heartV.uniforms.uGlow.value = (P.glow?.heart ?? 0) * 0.6;
  mats.heartV.uniforms.uDead.value = P.dead?.heart ?? 0;
  const s = mats.skin.uniforms;
  s.uIntensity.value = P.skin ?? 1;
  s.uWarmAmt.value = P.warm ?? 0;
  s.uCold.value = P.cold ?? 0;
  s.uSweep.value = P.sweep ?? -10;
  s.uStiff.value = P.stiff ?? -10;
  s.uStiffAmt.value = P.stiffAmt ?? 0;
  s.uLivor.value = P.livor ?? 0;
  const o = (k: Org): [number, number, number] => [0, 0, 0.45 * (P.out?.[k] ?? 0)];
  const beat = P.beat ?? 0;
  const hs = 1 - 0.05 * beat;
  const hc = m.center.heart;

  return (
    <group>
      <group rotation={[0, Math.PI / 2, 0]}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <group position={[0, -BODY_Y0, 0]}>
            <mesh geometry={m.brain} material={mats.brain} renderOrder={1} />
            <group position={[hc.x, hc.y, hc.z + o('heart')[2]]} scale={[hs, hs, hs]}>
              <group position={[-hc.x, -hc.y, -hc.z]}>
                <mesh geometry={m.heart} material={mats.heart} renderOrder={1} />
                <mesh geometry={m.heartV} material={mats.heartV} renderOrder={1} />
              </group>
            </group>
            <mesh geometry={m.liver} material={mats.liver} renderOrder={1} position={o('liver')} />
            <mesh geometry={m.kidneys} material={mats.kidneys} renderOrder={1} position={o('kidneys')} />
            <mesh geometry={m.gut} material={mats.gut} renderOrder={1} />
            <mesh geometry={m.pancreas} material={mats.pancreas} renderOrder={1} />
            <mesh geometry={m.lungs} material={mats.lungs} renderOrder={3} position={o('lungs')} />
            <mesh geometry={m.skin} material={mats.skin} renderOrder={6} />
          </group>
        </group>
      </group>
      {(P.ring ?? -1) >= 0 && <ClockRing fill={P.ring!} opacity={P.ringOpacity ?? 1} t={t} />}
      {(P.settle ?? -1) >= 0 && <Settle k={P.settle!} t={t} />}
      {(P.stream ?? 0) > 0.001 && <Stream k={P.stream!} t={t} />}
      <Dust t={t} spread={2.2} n={420} opacity={P.dust ?? 0.5} />
    </group>
  );
};

const ClockRing: React.FC<{fill: number; opacity: number; t: number}> = ({fill, opacity, t}) => {
  const {geo, mat} = useMemo(() => {
    const g = new THREE.TorusGeometry(0.42, 0.006, 8, 256);
    const mt = new THREE.ShaderMaterial({
      uniforms: {uFill: {value: 0}, uOpacity: {value: 1}, uTime: {value: 0}},
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uFill; uniform float uOpacity; uniform float uTime;
        void main(){ float a = 1.0 - vUv.x; float on = step(a, uFill); float head = exp(-pow((a-uFill)*60.0,2.0));
          float tick = step(0.92, fract(a*24.0));
          vec3 c = mix(vec3(0.25,0.45,0.75)*(0.35+0.4*tick), vec3(1.0,0.72,0.25)*1.4, on) + vec3(1.0,0.9,0.6)*head*3.0;
          gl_FragColor = vec4(c*uOpacity,1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    return {geo: g, mat: mt};
  }, []);
  mat.uniforms.uFill.value = fill;
  mat.uniforms.uOpacity.value = opacity;
  mat.uniforms.uTime.value = t;
  return <mesh geometry={geo} material={mat} position={[-0.1, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={8} />;
};

// Blood (red particles) slowly sinking to the lowest side of the body.
const Settle: React.FC<{k: number; t: number}> = ({k, t}) => {
  const {geo, mat, base} = useMemo(() => {
    const r = rng(41), n = 2600;
    const pos = new Float32Array(n * 3), sd = new Float32Array(n), life = new Float32Array(n), base = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = -0.8 + r() * 1.62;
      const half = x < -0.62 ? 0.06 : 0.13;
      const z = (r() - 0.5) * 2 * (x < -0.62 ? 0.07 : 0.15);
      const y = (r() - 0.5) * 2 * 0.1;
      base[i * 3] = x; base[i * 3 + 1] = y; base[i * 3 + 2] = z * (half / 0.13);
      sd[i] = r(); life[i] = 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
    g.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
    return {geo: g, mat: pointsMat('#ff3b3b', 0.006), base};
  }, []);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const n = pos.count;
  for (let i = 0; i < n; i++) {
    const sd = (geo.getAttribute('aSeed') as THREE.BufferAttribute).getX(i);
    const yy = base[i * 3 + 1];
    const kk = Math.min(1, Math.max(0, k * 1.25 - sd * 0.25));
    pos.setXYZ(i, base[i * 3], yy + (-0.11 - yy) * kk + 0.004 * Math.sin(t * 2 + sd * 30), base[i * 3 + 2]);
  }
  pos.needsUpdate = true;
  mat.uniforms.uTime.value = t;
  mat.uniforms.uOpacity.value = 0.9;
  return <points geometry={geo} material={mat} renderOrder={7} />;
};

// Oxygen (blue) particles flowing from the heart up to the brain
const Stream: React.FC<{k: number; t: number}> = ({k, t}) => {
  const {geo, mat, seeds} = useMemo(() => {
    const r = rng(53), n = 700;
    const pos = new Float32Array(n * 3), sd = new Float32Array(n), life = new Float32Array(n);
    for (let i = 0; i < n; i++) {sd[i] = r(); life[i] = 2;}
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
    g.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
    return {geo: g, mat: pointsMat('#62b8ff', 0.0055), seeds: sd};
  }, []);
  const A = new THREE.Vector3(-0.44, 0.03, -0.01), C = new THREE.Vector3(-0.62, 0.05, 0.0), B = new THREE.Vector3(-0.76, 0.0, 0.0);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const curve = new THREE.QuadraticBezierCurve3(A, C, B);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const s = seeds[i];
    const u = (t * 0.45 + s) % 1;
    curve.getPoint(u, v);
    const j = Math.sin(s * 91) * 0.018, jz = Math.cos(s * 57) * 0.018;
    pos.setXYZ(i, v.x, v.y + j * (1 - Math.abs(u - 0.5)), v.z + jz);
  }
  pos.needsUpdate = true;
  mat.uniforms.uTime.value = t;
  mat.uniforms.uOpacity.value = k;
  return <points geometry={geo} material={mat} renderOrder={9} />;
};
