import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Meshes} from '../meshes';
import {Dust} from './common';

// Standing glass figures that light up (lives saved by one donor)
export type CrowdP = {n: number; lit: number; dust?: number};

export const CrowdSet: React.FC<{m: Meshes; P: CrowdP; t: number}> = ({m, P, t}) => {
  const obj = useMemo(() => {
    const make = (count: number) => {
      const geo = m.skin.clone();
      const idx = new Float32Array(count);
      for (let i = 0; i < count; i++) idx[i] = i;
      geo.setAttribute('aIdx', new THREE.InstancedBufferAttribute(idx, 1));
      const mat = new THREE.ShaderMaterial({
        uniforms: {uLit: {value: 0}, uTime: {value: 0}, uK: {value: count > 8 ? 0.32 : 1}},
        vertexShader: `attribute float aIdx; varying float vIdx; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){ vIdx = aIdx; vP = position; mat4 mm = modelMatrix*instanceMatrix; vec4 w = mm*vec4(position,1.0); vN = normalize(mat3(mm)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform float uLit; uniform float uTime; uniform float uK; varying float vIdx; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; float f = pow(1.0-abs(dot(n, normalize(vV))), 2.2);
            float on = smoothstep(vIdx, vIdx+0.6, uLit);
            vec3 col = mix(vec3(0.25,0.5,0.9), vec3(1.0,0.72,0.3), on);
            float heart = exp(-pow(length(vP - vec3(0.02,1.3,0.04))*14.0, 2.0))*on*(0.7+0.3*sin(uTime*7.0+vIdx));
            vec3 c = col*(f*(0.55+0.8*on) + 0.02) + vec3(1.0,0.6,0.25)*heart*2.0;
            gl_FragColor = vec4(c*uK, 1.0); }`,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      const im = new THREE.InstancedMesh(geo, mat, count);
      im.frustumCulled = false;
      const M = new THREE.Matrix4(), q = new THREE.Quaternion();
      for (let i = 0; i < count; i++) {
        let x: number, z: number, s = 1;
        if (count <= 8) {x = (i - (count - 1) / 2) * 0.62; z = -Math.abs(i - (count - 1) / 2) * 0.12;}
        else {const row = Math.floor(i / 15), col = i % 15; x = (col - 7) * 0.42 + (row % 2) * 0.21; z = -row * 0.55; s = 0.95;}
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(i * 7.3) * 0.25);
        M.compose(new THREE.Vector3(x, -0.86, z), q, new THREE.Vector3(s, s, s));
        im.setMatrixAt(i, M);
      }
      im.instanceMatrix.needsUpdate = true;
      return {im, mat};
    };
    return {few: make(8), many: make(75)};
  }, [m]);
  const g = P.n <= 8 ? obj.few : obj.many;
  g.mat.uniforms.uLit.value = P.lit;
  g.mat.uniforms.uTime.value = t;
  return (
    <group>
      <primitive object={g.im} renderOrder={5} />
      <Dust t={t} spread={4} n={400} opacity={P.dust ?? 0.45} color="#ffd9a0" />
    </group>
  );
};
