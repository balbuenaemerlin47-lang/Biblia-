import React, {useMemo} from 'react';
import * as THREE from 'three';
import {pointsMat} from '../mats';
import {rng} from '../core';

// Floating dust around a centre: gives depth and parallax to every shot.
export const Dust: React.FC<{t: number; center?: [number, number, number]; spread?: number; n?: number; color?: string; size?: number; opacity?: number; seed?: number}> = ({
  t, center = [0, 0, 0], spread = 2, n = 500, color = '#8fc4ff', size = 0.012, opacity = 0.55, seed = 3,
}) => {
  const {geo, mat} = useMemo(() => {
    const r = rng(seed);
    const pos = new Float32Array(n * 3), sd = new Float32Array(n), life = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const R = Math.cbrt(r()) * spread;
      const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
      pos[i * 3] = R * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = R * Math.cos(ph) * 0.7;
      pos[i * 3 + 2] = R * Math.sin(ph) * Math.sin(th);
      sd[i] = r(); life[i] = 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
    g.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
    return {geo: g, mat: pointsMat(color, size)};
  }, [n, spread, color, size, seed]);
  mat.uniforms.uTime.value = t;
  mat.uniforms.uOpacity.value = opacity;
  return <points geometry={geo} material={mat} position={center} renderOrder={20} />;
};

export const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.15} />
    <directionalLight position={[1.2, 1.6, 1.4]} intensity={2.0} color="#ffd9a8" />
    <directionalLight position={[-1.5, 0.4, -1.2]} intensity={2.5} color="#4c9dff" />
  </>
);
