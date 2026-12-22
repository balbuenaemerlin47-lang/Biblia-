import React, {useMemo} from 'react';
import * as THREE from 'three';
import {organMat, pointsMat} from '../mats';
import {Dust} from './common';
import {rng} from '../core';

export type MuscleP = {
  slide?: number; // 0 relaxed .. 1 contracted
  cycle?: number; // head cycling speed (needs ATP)
  atp?: number; // fraction of ATP left (orbs)
  lock?: number; // heads locked onto actin (rigor)
  fray?: number; // filaments falling apart
  dust?: number;
};

const HEX: [number, number][] = [[0, 0], [0.34, 0], [-0.34, 0], [0.17, 0.295], [-0.17, 0.295], [0.17, -0.295], [-0.17, -0.295]];

export const MuscleSet: React.FC<{P: MuscleP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(9);
    const thickMat = organMat('#c79a4e', {noise: 30});
    const thinMat = organMat('#c4546a', {noise: 40});
    const headMat = organMat('#e3b25e', {noise: 60});
    const discMat = organMat('#5a7bd6', {noise: 20, opacity: 0.18});
    discMat.depthWrite = false;
    const thick = new THREE.CylinderGeometry(0.028, 0.028, 1.5, 12); thick.rotateZ(Math.PI / 2);
    const thin = new THREE.CylinderGeometry(0.014, 0.014, 1.05, 8, 24); thin.rotateZ(Math.PI / 2);
    // twist the thin filament (actin double strand look)
    {
      const p = thin.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const a = x * 40;
        p.setXYZ(i, x, y + Math.sin(a) * 0.006, z + Math.cos(a) * 0.006);
      }
      thin.computeVertexNormals();
    }
    // thin filament positions: between thick ones (triangle centres)
    const thinPos: [number, number][] = [];
    for (let i = 0; i < HEX.length; i++) for (let j = i + 1; j < HEX.length; j++) {
      const a = HEX[i], b = HEX[j];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.36) {
        const m: [number, number] = [(a[0] + b[0]) / 2 + (r() - 0.5) * 0.02, (a[1] + b[1]) / 2 + (r() - 0.5) * 0.02];
        thinPos.push(m);
      }
    }
    const thinIM = new THREE.InstancedMesh(thin, thinMat, thinPos.length * 2);
    thinIM.frustumCulled = false;
    const headG = new THREE.CapsuleGeometry(0.014, 0.06, 3, 8); headG.translate(0, 0.045, 0);
    const heads: {fil: number; x: number; ang: number; seed: number}[] = [];
    HEX.forEach((_, fi) => {
      for (let k = 0; k < 44; k++) {
        const x = -0.7 + (k / 43) * 1.4;
        if (Math.abs(x) < 0.1) continue;
        heads.push({fil: fi, x, ang: k * 1.05 + fi, seed: r()});
      }
    });
    const headIM = new THREE.InstancedMesh(headG, headMat, heads.length);
    headIM.frustumCulled = false;
    // ATP orbs
    const N = 260, pos: number[] = [], sd: number[] = [], lf: number[] = [];
    for (let i = 0; i < N; i++) {pos.push(-1.1 + r() * 2.2, (r() - 0.5) * 1.0, (r() - 0.5) * 1.0); sd.push(r()); lf.push(r());}
    const ag = new THREE.BufferGeometry();
    ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    ag.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(sd), 1));
    ag.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(lf), 1));
    const am = pointsMat('#ffd25a', 0.022);
    const disc = new THREE.CylinderGeometry(0.42, 0.42, 0.015, 6); disc.rotateZ(Math.PI / 2);
    return {thickMat, thinMat, headMat, discMat, thick, thinIM, thinPos, headIM, heads, ag, am, disc};
  }, []);
  const slide = P.slide ?? 0, lock = P.lock ?? 0, fray = P.fray ?? 0;
  for (const m of [obj.thickMat, obj.thinMat, obj.headMat, obj.discMat]) {m.uniforms.uTime.value = t;}
  obj.headMat.uniforms.uGlow.value = 0.15 + 0.5 * lock;
  obj.headMat.uniforms.uDead.value = 0;
  obj.thinMat.uniforms.uGlow.value = 0.08;
  obj.thickMat.uniforms.uGlow.value = 0.1;
  const shift = 0.17 * slide; // thin filaments move toward the centre
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const r2 = rng(31);
  obj.thinPos.forEach(([y, z], i) => {
    for (const side of [-1, 1]) {
      const k = i * 2 + (side > 0 ? 1 : 0);
      const fr = fray * (r2() - 0.5);
      const x = side * (0.72 - shift) + fr * 0.6;
      e.set(fray * (r2() - 0.5) * 0.8, fray * (r2() - 0.5) * 0.8, fray * (r2() - 0.5) * 0.4);
      q.setFromEuler(e);
      M.compose(new THREE.Vector3(x, y + fray * (r2() - 0.5) * 0.5, z + fray * (r2() - 0.5) * 0.5), q, new THREE.Vector3(1, 1, 1));
      obj.thinIM.setMatrixAt(k, M);
    }
  });
  obj.thinIM.instanceMatrix.needsUpdate = true;
  const cyc = P.cycle ?? 1;
  obj.heads.forEach((h, i) => {
    const [y, z] = HEX[h.fil];
    const ph = t * 6 * cyc + h.seed * 6.28;
    const swing = lock > 0.5 ? 0.9 : 0.55 + 0.45 * Math.sin(ph) * Math.min(1, cyc);
    const tilt = (h.x < 0 ? -1 : 1) * (0.5 + 0.5 * swing) * (1 - lock) + (h.x < 0 ? -1 : 1) * 1.1 * lock;
    e.set(h.ang, 0, tilt, 'XYZ');
    q.setFromEuler(e);
    const reach = 1 + 0.35 * lock;
    M.compose(new THREE.Vector3(h.x * (1 - 0.02 * slide), y, z), q, new THREE.Vector3(1, reach, 1));
    obj.headIM.setMatrixAt(i, M);
  });
  obj.headIM.instanceMatrix.needsUpdate = true;
  obj.am.uniforms.uTime.value = t;
  obj.am.uniforms.uFade.value = 1 - (P.atp ?? 1);
  return (
    <group rotation={[0.35, -0.5, 0.05]}>
      {HEX.map(([y, z], i) => <mesh key={i} geometry={obj.thick} material={obj.thickMat} position={[0, y, z]} renderOrder={1} />)}
      <primitive object={obj.thinIM} renderOrder={1} />
      <primitive object={obj.headIM} renderOrder={1} />
      <mesh geometry={obj.disc} material={obj.discMat} position={[-(1.24 - shift), 0, 0]} renderOrder={4} />
      <mesh geometry={obj.disc} material={obj.discMat} position={[1.24 - shift, 0, 0]} renderOrder={4} />
      <points geometry={obj.ag} material={obj.am} renderOrder={6} />
      <Dust t={t} spread={3} n={300} opacity={P.dust ?? 0.35} color="#ffd9b0" size={0.006} />
    </group>
  );
};
