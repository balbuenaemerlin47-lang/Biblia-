import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Dust} from './common';
import {rng} from '../core';

export type NeuronsP = {
  act?: number; // electrical activity (pulses)
  energy?: number; // inner gold energy
  dark?: number; // fraction of branches that went dark
  dust?: number;
  bridge?: number; // a gap between two neurons being repaired (antrobots)
  gap?: number; // show the gap at all
};

type Branch = {pts: THREE.Vector3[]; d0: number; seed: number; r: number};

const growNeuron = (r: () => number, soma: THREE.Vector3, scale: number) => {
  const out: Branch[] = [];
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, d0: number, depth: number) => {
    const pts = [from.clone()];
    let p = from.clone(), d = dir.clone();
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      d.add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.5)).normalize();
      p = p.clone().addScaledVector(d, len / steps);
      pts.push(p);
    }
    out.push({pts, d0, seed: r(), r: rad});
    if (depth < 3) {
      const kids = depth === 0 ? 2 : 2;
      for (let k = 0; k < kids; k++) {
        const nd = d.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.2)).normalize();
        grow(p, nd, len * 0.68, rad * 0.62, d0 + len, depth + 1);
      }
    }
  };
  const nD = 6;
  for (let i = 0; i < nD; i++) {
    const dir = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
    grow(soma.clone().addScaledVector(dir, 0.05 * scale), dir, 0.32 * scale, 0.012 * scale, 0, 0);
  }
  // axon: long and straight-ish
  const ad = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.4, r() - 0.5).normalize();
  grow(soma.clone().addScaledVector(ad, 0.05 * scale), ad, 1.3 * scale, 0.014 * scale, 0, 2);
  return out;
};

const neuronGeo = (branches: Branch[], soma: THREE.Vector3, scale: number) => {
  const geos: THREE.BufferGeometry[] = [];
  for (const b of branches) {
    const curve = new THREE.CatmullRomCurve3(b.pts);
    const len = curve.getLength();
    const g = new THREE.TubeGeometry(curve, 24, b.r, 6, false);
    // taper
    const pos = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const n = pos.count, dist = new Float32Array(n), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = uv.getX(i);
      const c = curve.getPointAt(Math.min(1, u));
      const v = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(c).multiplyScalar(1 - 0.55 * u).add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
      dist[i] = b.d0 + u * len;
      seed[i] = b.seed;
    }
    g.setAttribute('aDist', new THREE.BufferAttribute(dist, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    g.deleteAttribute('uv');
    geos.push(g);
  }
  const s = new THREE.SphereGeometry(0.075 * scale, 24, 16);
  s.translate(soma.x, soma.y, soma.z);
  const sn = s.getAttribute('position').count;
  s.setAttribute('aDist', new THREE.BufferAttribute(new Float32Array(sn), 1));
  s.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(sn).fill(0.001), 1));
  s.deleteAttribute('uv');
  geos.push(s);
  return mergeGeometries(geos);
};

const neuronMat = () => new THREE.ShaderMaterial({
  uniforms: {uTime: {value: 0}, uAct: {value: 1}, uEnergy: {value: 1}, uDark: {value: 0}, uPhase: {value: 0}},
  vertexShader: `attribute float aDist; attribute float aSeed; varying float vD; varying float vS; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main(){ vD = aDist; vS = aSeed; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying float vD; varying float vS; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    uniform float uTime; uniform float uAct; uniform float uEnergy; uniform float uDark; uniform float uPhase;
    void main(){
      vec3 n = normalize(vN); float f = pow(1.0-abs(dot(n, normalize(vV))), 1.8);
      float dead = smoothstep(vS-0.04, vS+0.04, uDark);
      vec3 base = mix(vec3(0.45,0.38,0.95), vec3(0.25,0.27,0.33), dead);
      vec3 c = base*(0.18 + 0.9*f);
      float band = fract(vD*2.2 - uTime*1.1*(0.6+uAct) + uPhase + vS*0.3);
      float pulse = smoothstep(0.0,0.06,band)*smoothstep(0.22,0.06,band);
      c += vec3(1.0,0.78,0.3)*pulse*uAct*(1.0-dead)*1.8;
      float core = pow(1.0-f, 2.0)*(1.0 - smoothstep(0.0,0.6,vD));
      c += vec3(1.0,0.7,0.25)*core*uEnergy*(1.0-dead)*0.9;
      float d = distance(vW, cameraPosition);
      c *= exp(-0.25*max(d-1.5,0.0));
      gl_FragColor = vec4(c,1.0);
    }`,
  transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
});

export const NeuronsSet: React.FC<{P: NeuronsP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(77);
    const somas: [number, number, number, number][] = [[0, 0, 0, 1.0], [-1.2, 0.45, -0.9, 0.9], [1.3, -0.35, -1.1, 0.95], [-0.9, -0.7, -1.8, 0.85], [0.6, 0.8, -2.0, 0.9], [2.4, 0.5, -2.6, 0.9], [-2.3, -0.2, -2.4, 0.9], [0.2, -1.0, -3.2, 0.9]];
    const items = somas.map(([x, y, z, s], i) => {
      const soma = new THREE.Vector3(x, y, z);
      const g = neuronGeo(growNeuron(r, soma, s), soma, s);
      const m = neuronMat(); m.uniforms.uPhase.value = i * 0.37;
      return {g, m};
    });
    return items;
  }, []);
  for (const it of obj) {
    it.m.uniforms.uTime.value = t;
    it.m.uniforms.uAct.value = P.act ?? 1;
    it.m.uniforms.uEnergy.value = P.energy ?? 1;
    it.m.uniforms.uDark.value = P.dark ?? 0;
  }
  return (
    <group rotation={[0, t * 0.04, 0]}>
      {obj.map((it, i) => <mesh key={i} geometry={it.g} material={it.m} renderOrder={3} />)}
      <Dust t={t} spread={3.5} n={400} opacity={P.dust ?? 0.4} color="#b7a8ff" size={0.007} />
    </group>
  );
};
