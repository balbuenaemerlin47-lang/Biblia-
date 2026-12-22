import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Dust} from './common';
import {rng} from '../core';

export type DnaP = {
  lit?: number; // fraction of gene regions lit (gold)
  open?: number; // 0 all closed .. 1 normal (some open)
  red?: number; // cancer-related region glows orange-red
  embryo?: number; // embryonic genes region glows violet-gold
  scan?: number; // x of a scanning light (-10 = none)
  burst?: number; // global flash
  dim?: number; // everything dims (closed forever)
  dust?: number;
};

const L = 14, R = 0.26, TURN = 1.15, NBP = 560;

export const DnaSet: React.FC<{P: DnaP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(17);
    // region per base pair: 0 closed, 1 open-gene, 2 cancer gene, 3 embryonic gene
    const regionOf = (x: number) => {
      const k = Math.floor((x + L / 2) / 0.9);
      const h = Math.abs(Math.sin(k * 91.7));
      if (k % 5 === 3) return 2;
      if (k % 7 === 2) return 3;
      return h > 0.45 ? 1 : 0;
    };
    const bpG = new THREE.CylinderGeometry(0.012, 0.012, 1, 6); bpG.rotateZ(Math.PI / 2);
    const bp = new THREE.InstancedMesh(bpG, undefined as any, NBP);
    const aX = new Float32Array(NBP), aReg = new Float32Array(NBP), aSeed = new Float32Array(NBP);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < NBP; i++) {
      const x = -L / 2 + (i / (NBP - 1)) * L;
      const a = (x / TURN) * Math.PI * 2;
      const p1 = new THREE.Vector3(x, Math.cos(a) * R, Math.sin(a) * R), p2 = new THREE.Vector3(x, -Math.cos(a) * R, -Math.sin(a) * R);
      const mid = p1.clone().add(p2).multiplyScalar(0.5), dir = p2.clone().sub(p1);
      q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());
      M.compose(mid, q, new THREE.Vector3(dir.length(), 1, 1));
      bp.setMatrixAt(i, M);
      aX[i] = x; aReg[i] = regionOf(x); aSeed[i] = r();
    }
    bpG.setAttribute('aX', new THREE.InstancedBufferAttribute(aX, 1));
    bpG.setAttribute('aReg', new THREE.InstancedBufferAttribute(aReg, 1));
    bpG.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));
    const common = /* glsl */ `
      uniform float uTime; uniform float uLit; uniform float uOpen; uniform float uRed; uniform float uEmb; uniform float uScan; uniform float uBurst; uniform float uDim;
      vec3 shade(float x, float reg, float seed, float f){
        float isGene = step(0.5, reg);
        float closed = 1.0 - step(0.5, reg);
        vec3 c = mix(vec3(0.25,0.45,0.95), vec3(0.12,0.16,0.35), closed*(1.0-0.0))*(0.35+0.8*f);
        c *= mix(0.45, 1.0, uOpen*isGene + closed*0.6);
        float g = fract(sin(floor((x+7.0)/0.9)*12.9898)*43758.5);
        float lit = isGene*(1.0-step(1.5,reg))*smoothstep(g-0.05, g+0.05, uLit);
        c *= 1.0 - 0.6*lit; c += vec3(1.0,0.6,0.12)*lit*(0.75+0.25*sin(uTime*5.0+x*3.0));
        c += vec3(1.0,0.3,0.1)*step(1.5,reg)*(1.0-step(2.5,reg))*uRed*(0.7+0.25*sin(uTime*7.0));
        c += vec3(0.75,0.45,1.0)*step(2.5,reg)*uEmb*(0.7+0.25*sin(uTime*4.0+x));
        c += vec3(0.9,0.95,1.0)*exp(-pow((x-uScan)*2.5,2.0))*0.9;
        c += vec3(1.0,0.85,0.5)*uBurst*1.5;
        c *= 1.0 - 0.8*uDim;
        return c*0.55;
      }`;
    const uniforms = () => ({uTime: {value: 0}, uLit: {value: 0}, uOpen: {value: 1}, uRed: {value: 0}, uEmb: {value: 0}, uScan: {value: -10}, uBurst: {value: 0}, uDim: {value: 0}});
    const bpMat = new THREE.ShaderMaterial({
      uniforms: uniforms(),
      vertexShader: `attribute float aX; attribute float aReg; attribute float aSeed; varying float vX; varying float vReg; varying float vSeed; varying vec3 vN; varying vec3 vV;
        void main(){ vX = aX; vReg = aReg; vSeed = aSeed; mat4 m = modelMatrix*instanceMatrix; vec4 w = m*vec4(position,1.0); vN = normalize(mat3(m)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying float vX; varying float vReg; varying float vSeed; varying vec3 vN; varying vec3 vV; ${common}
        void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(shade(vX, vReg, vSeed, f), 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    bp.material = bpMat; bp.frustumCulled = false; bp.instanceMatrix.needsUpdate = true;
    // backbones
    const strands: THREE.BufferGeometry[] = [];
    for (const ph of [0, Math.PI]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 900; i++) {
        const x = -L / 2 + (i / 900) * L, a = (x / TURN) * Math.PI * 2 + ph;
        pts.push(new THREE.Vector3(x, Math.cos(a) * R, Math.sin(a) * R));
      }
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1800, 0.03, 8, false);
      const pos = g.getAttribute('position') as THREE.BufferAttribute;
      const ax = new Float32Array(pos.count), reg = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) {ax[i] = pos.getX(i); reg[i] = regionOf(pos.getX(i));}
      g.setAttribute('aX', new THREE.BufferAttribute(ax, 1));
      g.setAttribute('aReg', new THREE.BufferAttribute(reg, 1));
      strands.push(g);
    }
    const bbMat = new THREE.ShaderMaterial({
      uniforms: uniforms(),
      vertexShader: `attribute float aX; attribute float aReg; varying float vX; varying float vReg; varying vec3 vN; varying vec3 vV;
        void main(){ vX = aX; vReg = aReg; vec4 w = modelMatrix*vec4(position,1.0); vN = normalize(mat3(modelMatrix)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying float vX; varying float vReg; varying vec3 vN; varying vec3 vV; ${common}
        void main(){ float f = pow(1.0-abs(dot(normalize(vN), normalize(vV))), 1.5); vec3 c = shade(vX, vReg, 0.5, 0.25+f)*0.8 + vec3(0.3,0.5,1.0)*f*0.25*(1.0-uDim); gl_FragColor = vec4(c, 1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    // histone beads around closed regions (compact)
    const beads: THREE.Vector3[] = [];
    for (let x = -L / 2; x < L / 2; x += 0.45) if (regionOf(x) === 0) beads.push(new THREE.Vector3(x, (r() - 0.5) * 0.1, (r() - 0.5) * 0.1));
    const bg = new THREE.IcosahedronGeometry(0.2, 3);
    const beadIM = new THREE.InstancedMesh(bg, undefined as any, beads.length);
    beads.forEach((b, i) => {M.compose(b, q.identity(), new THREE.Vector3(1, 0.85, 1)); beadIM.setMatrixAt(i, M);});
    const beadMat = new THREE.ShaderMaterial({
      uniforms: {uOpen: {value: 1}, uDim: {value: 0}},
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ mat4 m = modelMatrix*instanceMatrix; vec4 w = m*vec4(position,1.0); vN = normalize(mat3(m)*normal); vV = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; uniform float uOpen; uniform float uDim; void main(){ float f = pow(1.0-abs(dot(normalize(vN), normalize(vV))), 2.0); vec3 c = vec3(0.35,0.3,0.8)*(0.12+f*0.9)*(1.0-0.6*uDim); gl_FragColor = vec4(c*(0.55+0.45*(1.0-uOpen)),1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    beadIM.material = beadMat; beadIM.frustumCulled = false; beadIM.instanceMatrix.needsUpdate = true;
    return {bp, bpMat, strands, bbMat, beadIM, beadMat};
  }, []);
  for (const m of [obj.bpMat, obj.bbMat]) {
    const u = m.uniforms;
    u.uTime.value = t; u.uLit.value = P.lit ?? 0; u.uOpen.value = P.open ?? 1; u.uRed.value = P.red ?? 0; u.uEmb.value = P.embryo ?? 0;
    u.uScan.value = P.scan ?? -10; u.uBurst.value = P.burst ?? 0; u.uDim.value = P.dim ?? 0;
  }
  obj.beadMat.uniforms.uOpen.value = P.open ?? 1;
  obj.beadMat.uniforms.uDim.value = P.dim ?? 0;
  return (
    <group rotation={[0.25, 0, -0.12]}>
      <group rotation={[t * 0.35, 0, 0]}>
        <primitive object={obj.bp} renderOrder={3} />
        {obj.strands.map((g, i) => <mesh key={i} geometry={g} material={obj.bbMat} renderOrder={4} />)}
      </group>
      <primitive object={obj.beadIM} renderOrder={2} />
      <Dust t={t} spread={4} n={400} opacity={P.dust ?? 0.35} color="#9fb8ff" size={0.007} />
    </group>
  );
};
