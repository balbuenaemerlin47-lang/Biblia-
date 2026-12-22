import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Meshes} from '../meshes';
import {organMat, strandMat} from '../mats';
import {Dust} from './common';
import {ORG_COLOR} from './Body';
import {V3} from '../core';

export type Slot = {
  o: 'brain' | 'heart' | 'lungs' | 'liver' | 'kidneys' | 'gut' | 'pancreas' | 'eyes' | 'valves' | 'bone';
  pos: V3; size: number; rot?: V3;
  glow?: number; dead?: number; spark?: number; beat?: number; hi?: number; opacity?: number; swell?: number;
};
export type OrgansP = {slots: Slot[]; threads?: {a: V3; b: V3; k: number}[]; dust?: number; dustSpread?: number};

const MESHES: Record<string, string[]> = {
  brain: ['brain'], heart: ['heart', 'heartV'], lungs: ['lungs', 'bronchi'], liver: ['liver'], kidneys: ['kidneys'], gut: ['gut'], pancreas: ['pancreas'], eyes: ['eyes'], valves: ['valves'], bone: ['bone'],
};

// a pool of materials so each slot has its own uniforms
const pool: Record<string, THREE.ShaderMaterial[]> = {};
const getMat = (key: string, i: number) => {
  const list = (pool[key] ||= []);
  while (list.length <= i) {
    const isL = key === 'lungs';
    const mt = organMat(ORG_COLOR[key] ?? '#ccc', {opacity: isL ? 0.8 : 1});
    if (key === 'bronchi') mt.uniforms.uColor.value = new THREE.Color('#e9c3bd');
    list.push(mt);
  }
  return list[i];
};

export const OrgansSet: React.FC<{m: Meshes; P: OrgansP; t: number}> = ({m, P, t}) => {
  const counters: Record<string, number> = {};
  return (
    <group>
      {P.slots.map((s, i) => {
        if ((s.opacity ?? 1) <= 0.001) return null;
        const c = m.center[s.o === 'heart' ? 'heart' : s.o];
        const sz = m.size[s.o === 'heart' ? 'heart' : s.o] * (s.o === 'heart' ? 1.25 : 1);
        const k = s.size / sz;
        const b = 1 - 0.06 * (s.beat ?? 0);
        return (
          <group key={i} position={s.pos} rotation={s.rot ?? [0, 0, 0]} scale={[k * b, k * b, k * b]}>
            <group position={[-c.x, -c.y, -c.z]}>
              {MESHES[s.o].map((g) => {
                const idx = (counters[g] = (counters[g] ?? -1) + 1);
                const mt = getMat(g, idx);
                const u = mt.uniforms;
                u.uGlow.value = (s.glow ?? 0) * (g === 'heartV' ? 0.6 : 1);
                u.uDead.value = s.dead ?? 0;
                u.uSpark.value = s.spark ?? 0;
                u.uTime.value = t;
                u.uHi.value = s.hi ?? 0;
                u.uSwell.value = (s.swell ?? 0) / k;
                const op = (s.opacity ?? 1) * (g === 'lungs' ? 0.8 : 1);
                u.uOpacity.value = op;
                mt.transparent = op < 0.999;
                mt.depthWrite = op > 0.95;
                return <mesh key={g} geometry={(m as any)[g]} material={mt} renderOrder={g === 'lungs' ? 3 : 1} />;
              })}
            </group>
          </group>
        );
      })}
      {(P.threads ?? []).map((th, i) => (
        <Thread key={i} a={th.a} b={th.b} k={th.k} t={t} i={i} />
      ))}
      <Dust t={t} spread={P.dustSpread ?? 3} n={500} opacity={P.dust ?? 0.55} />
    </group>
  );
};

const threadMats: THREE.ShaderMaterial[] = [];
const Thread: React.FC<{a: V3; b: V3; k: number; t: number; i: number}> = ({a, b, k, t, i}) => {
  const geo = useMemo(() => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const mid = A.clone().add(B).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.12, 0.1));
    const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
    return new THREE.TubeGeometry(curve, 80, 0.006, 6, false);
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  while (threadMats.length <= i) {
    const mt = strandMat();
    mt.uniforms.uSegs.value = 1;
    mt.fragmentShader = /* glsl */ `
      varying vec2 vUv; uniform float uTime; uniform float uLit; uniform vec3 uGold; uniform float uOpacity;
      void main(){ float on = step(vUv.x, uLit); float head = exp(-pow((vUv.x-uLit)*25.0,2.0));
        float pulse = 0.6+0.4*sin(vUv.x*40.0 - uTime*8.0);
        vec3 c = uGold*(on*pulse*1.3 + head*3.0);
        gl_FragColor = vec4(c*uOpacity,1.0); }`;
    threadMats.push(mt);
  }
  const mt = threadMats[i];
  mt.uniforms.uLit.value = k;
  mt.uniforms.uTime.value = t;
  return <mesh geometry={geo} material={mt} renderOrder={9} />;
};
