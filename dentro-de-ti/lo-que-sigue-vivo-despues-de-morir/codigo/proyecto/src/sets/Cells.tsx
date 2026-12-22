import React, {useMemo} from 'react';
import * as THREE from 'three';
import {membraneMat, nucleusMat, pointsMat, strandMat} from '../mats';
import {Dust} from './common';
import {rng} from '../core';

const NOISE = `
float hash3(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vnoise(p)*0.55 + vnoise(p*2.13)*0.3 + vnoise(p*4.7)*0.15; }`;

const makeInst = (geo: THREE.BufferGeometry, mat: THREE.Material, items: {p: V; s: number; seed: number; life: number}[]) => {
  const g = geo.clone();
  const sd = new Float32Array(items.length), lf = new Float32Array(items.length);
  items.forEach((it, i) => {sd[i] = it.seed; lf[i] = it.life;});
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(sd, 1));
  g.setAttribute('aLife', new THREE.InstancedBufferAttribute(lf, 1));
  const im = new THREE.InstancedMesh(g, mat, items.length);
  const M = new THREE.Matrix4();
  items.forEach((it, i) => {
    M.compose(new THREE.Vector3(...it.p), new THREE.Quaternion(), new THREE.Vector3(it.s, it.s, it.s));
    im.setMatrixAt(i, M);
  });
  im.instanceMatrix.needsUpdate = true;
  im.frustumCulled = false;
  return im;
};
type V = [number, number, number];

const pointsGeo = (pts: V[], seeds: number[], lifes: number[]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(seeds), 1));
  g.setAttribute('aLife', new THREE.BufferAttribute(new Float32Array(lifes), 1));
  return g;
};

// ================= field of cells (tissue) =================
export type CellsP = {fade?: number; surface?: number; warm?: number; spark?: number; fog?: number; dust?: number};
export const CellsSet: React.FC<{P: CellsP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(11);
    const items: {p: V; s: number; seed: number; life: number}[] = [];
    const nuc: {p: V; s: number; seed: number; life: number}[] = [];
    const sp: V[] = [], sps: number[] = [], spl: number[] = [];
    const step = 0.27;
    for (let ix = -16; ix <= 16; ix++)
      for (let iy = -5; iy <= 5; iy++)
        for (let iz = 0; iz < 4; iz++) {
          const x = ix * step + (iy % 2) * step * 0.5 + (r() - 0.5) * 0.06;
          const y = iy * step * 0.88 + (r() - 0.5) * 0.06;
          const z = -iz * step * 0.9 + (r() - 0.5) * 0.06 + (iy % 2 ? 0.07 : 0);
          const s = 0.125 + r() * 0.03, seed = r(), life = 0.05 + r() * 0.9;
          items.push({p: [x, y, z], s, seed, life});
          const off: V = [x + (r() - 0.5) * 0.04, y + (r() - 0.5) * 0.04, z + 0.02];
          nuc.push({p: off, s: s * 0.38, seed, life});
          sp.push([off[0], off[1], off[2] + s * 0.25]); sps.push(seed); spl.push(life);
        }
    const mm = membraneMat(), nm = nucleusMat();
    mm.uniforms.uFill.value = 0.025; mm.uniforms.uColor.value = new THREE.Color('#3fa6d6'); nm.uniforms.uGlow.value = 0.35;
    const mem = makeInst(new THREE.IcosahedronGeometry(1, 3), mm, items);
    const nu = makeInst(new THREE.IcosahedronGeometry(1, 2), nm, nuc);
    const spm = pointsMat('#ffc451', 0.03);
    const spg = pointsGeo(sp, sps, spl);
    // tissue surface
    const sm = new THREE.ShaderMaterial({
      uniforms: {uOpacity: {value: 1}, uTime: {value: 0}},
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uOpacity; uniform float uTime; ${NOISE}
        void main(){ vec3 p = vec3(vUv*vec2(36.0,22.0), 0.0);
          float warp = fbm(p*0.35)*14.0;
          float ridge = pow(abs(sin(vUv.x*150.0 + vUv.y*40.0 + warp)), 0.6);
          float n = fbm(p*0.8);
          vec3 base = mix(vec3(0.42,0.16,0.2), vec3(0.92,0.58,0.56), n);
          base *= 0.62 + 0.38*ridge;
          float pore = smoothstep(0.78,0.86,vnoise(vec3(vUv*vec2(220.0,135.0),2.0)));
          float cellsBelow = smoothstep(0.55,0.75,fbm(vec3(vUv*vec2(90.0,55.0),1.0)));
          base += vec3(1.0,0.75,0.4)*cellsBelow*0.12;
          gl_FragColor = vec4(base, uOpacity); }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const sg = new THREE.PlaneGeometry(9, 5.5, 1, 1);
    return {mem, nu, mm, nm, spm, spg, sm, sg};
  }, []);
  for (const mt of [obj.mm, obj.nm]) {
    mt.uniforms.uTime.value = t;
    mt.uniforms.uFade.value = P.fade ?? 0;
    mt.uniforms.uFog.value = P.fog ?? 1.1;
  }
  obj.mm.uniforms.uWarmAmt.value = P.warm ?? 0;
  obj.spm.uniforms.uTime.value = t;
  obj.spm.uniforms.uFade.value = P.fade ?? 0;
  obj.spm.uniforms.uOpacity.value = P.spark ?? 1;
  obj.sm.uniforms.uOpacity.value = P.surface ?? 0;
  return (
    <group>
      <primitive object={obj.mem} renderOrder={4} />
      <primitive object={obj.nu} renderOrder={3} />
      <points geometry={obj.spg} material={obj.spm} renderOrder={6} />
      {(P.surface ?? 0) > 0.002 && <mesh geometry={obj.sg} material={obj.sm} position={[0, 0, 1.6]} renderOrder={10} />}
      <Dust t={t} spread={3} n={300} opacity={P.dust ?? 0.35} color="#9fd8ff" size={0.008} />
    </group>
  );
};

// ================= single cell with DNA =================
export type CellP = {lit?: number; glow?: number; nucleusOpacity?: number; dust?: number};
export const CellSet: React.FC<{P: CellP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(5);
    const mm = membraneMat(); mm.uniforms.uFill.value = 0.03; mm.uniforms.uWobble.value = 0.5;
    const nm = nucleusMat(); nm.uniforms.uColor.value = new THREE.Color('#7d62ff'); nm.uniforms.uGlow.value = 0.15;
    const mem = makeInst(new THREE.IcosahedronGeometry(1, 5), mm, [{p: [0, 0, 0], s: 1, seed: 0.3, life: 2}]);
    const nu = makeInst(new THREE.IcosahedronGeometry(1, 4), nm, [{p: [0, 0, 0], s: 0.42, seed: 0.6, life: 2}]);
    // organelles
    const om = membraneMat(); om.uniforms.uColor.value = new THREE.Color('#ff9b5a'); om.uniforms.uFill.value = 0.25;
    const org: {p: V; s: number; seed: number; life: number}[] = [];
    for (let i = 0; i < 26; i++) {
      let p: V;
      do { p = [(r() - 0.5) * 1.7, (r() - 0.5) * 1.7, (r() - 0.5) * 1.7]; } while (Math.hypot(...p) > 0.85 || Math.hypot(...p) < 0.55);
      org.push({p, s: 0.025 + r() * 0.02, seed: r(), life: 2});
    }
    const og = new THREE.CapsuleGeometry(0.6, 1.4, 4, 8);
    const orgM = makeInst(og, om, org);
    // chromatin coil
    const pts: THREE.Vector3[] = [];
    let p = new THREE.Vector3(0, 0, 0), d = new THREE.Vector3(1, 0, 0);
    for (let i = 0; i < 420; i++) {
      d.add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.9)).normalize();
      const np = p.clone().addScaledVector(d, 0.028);
      if (np.length() > 0.33) { d.add(np.clone().multiplyScalar(-6)).normalize(); np.copy(p).addScaledVector(d, 0.028); }
      p = np; pts.push(p.clone());
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tg = new THREE.TubeGeometry(curve, 3000, 0.011, 6, false);
    const sm = strandMat(); sm.uniforms.uSegs.value = 90;
    return {mem, nu, mm, nm, orgM, om, tg, sm};
  }, []);
  for (const mt of [obj.mm, obj.nm, obj.om]) mt.uniforms.uTime.value = t;
  obj.nm.uniforms.uOpacity.value = P.nucleusOpacity ?? 1;
  obj.sm.uniforms.uLit.value = P.lit ?? 0;
  obj.sm.uniforms.uTime.value = t;
  const rot = t * 0.06;
  return (
    <group rotation={[0.2, rot, 0]}>
      <primitive object={obj.mem} renderOrder={6} />
      <primitive object={obj.nu} renderOrder={4} />
      <primitive object={obj.orgM} renderOrder={5} />
      <mesh geometry={obj.tg} material={obj.sm} renderOrder={3} />
      <Dust t={t} spread={2.6} n={260} opacity={P.dust ?? 0.4} color="#a9d8ff" size={0.006} />
    </group>
  );
};

// ================= cluster with cilia (xenobot-like) =================
export type ClusterP = {
  cilia?: number; glow?: number; drift?: number; dust?: number;
  assemble?: number; // 0 scattered cells .. 1 compact cluster
  swim?: number; // forward motion with streaks
  heal?: number; // 0 wound open .. 1 healed (only if wound set)
  wound?: number;
  copies?: number; // small copies around
  blue?: number; // human lung cells (antrobot) tint
  half?: number; // third state: half light / half shadow
  feed?: number; // particles flowing in (nutrients)
  carry?: number; // gold cargo particles inside
};
const clusterCells = () => {
  const r = rng(23);
  const cells: {p: V; s: number; seed: number; life: number}[] = [];
  for (let i = 0; i < 600 && cells.length < 34; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.8);
    if (v.length() > 0.36) continue;
    if (cells.some((c) => v.distanceTo(new THREE.Vector3(...c.p)) < 0.15)) continue;
    cells.push({p: [v.x, v.y, v.z], s: 0.12 + r() * 0.025, seed: r(), life: 2});
  }
  const scat = cells.map((c) => {
    const d = new THREE.Vector3(r() - 0.5, (r() - 0.5) * 0.6, r() - 0.5).normalize().multiplyScalar(1.2 + r() * 1.3);
    return [c.p[0] * 2 + d.x, c.p[1] * 2 + d.y, c.p[2] * 2 + d.z] as V;
  });
  return {cells, scat};
};
export const ClusterSet: React.FC<{P: ClusterP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(29);
    const {cells, scat} = clusterCells();
    const mm = membraneMat(); mm.uniforms.uColor.value = new THREE.Color('#c98a3a'); mm.uniforms.uFill.value = 0.03; mm.uniforms.uOpacity.value = 0.55;
    const mem = makeInst(new THREE.IcosahedronGeometry(1, 3), mm, cells);
    const nm = nucleusMat(); nm.uniforms.uColor.value = new THREE.Color('#7a3a10');
    const nu = makeInst(new THREE.IcosahedronGeometry(1, 2), nm, cells.map((c) => ({...c, s: c.s * 0.35})));
    // cilia
    const N = 520;
    const cg = new THREE.CylinderGeometry(0.0022, 0.004, 1, 5, 8, true);
    cg.translate(0, 0.5, 0);
    const seeds = new Float32Array(N);
    const inst = new THREE.InstancedMesh(cg, undefined as any, N);
    const M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
    const ciliaM: THREE.Matrix4[] = [];
    for (let i = 0; i < N; i++) {
      const dir = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      const base = dir.clone().multiplyScalar(0.44 + r() * 0.03);
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
      const len = 0.07 + r() * 0.04;
      M.compose(base, q, new THREE.Vector3(1, len, 1));
      inst.setMatrixAt(i, M); ciliaM.push(M.clone());
      seeds[i] = r();
    }
    cg.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    const cm = new THREE.ShaderMaterial({
      uniforms: {uTime: {value: 0}, uAmp: {value: 0}, uColor: {value: new THREE.Color('#ffe3a0')}, uOp: {value: 1}},
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uAmp; varying float vH;
        void main(){ vec3 p = position; float h = p.y; vH = h;
          float w = sin(uTime*7.0 + aSeed*6.28 - h*3.5);
          p.x += uAmp*w*h*h*0.45; p.z += uAmp*0.4*cos(uTime*5.0+aSeed*9.0 - h*3.0)*h*h*0.3;
          gl_Position = projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.0); }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOp; varying float vH; void main(){ gl_FragColor = vec4(uColor*(0.25+0.5*vH)*0.35*uOp,1.0); }`,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    inst.material = cm; inst.instanceMatrix.needsUpdate = true; inst.frustumCulled = false;
    // streaks / feed / cargo particles
    const mkPts = (n: number, color: string, size: number, seed: number) => {
      const rr = rng(seed); const pos = new Float32Array(n * 3), sd = new Float32Array(n), lf = new Float32Array(n);
      for (let i = 0; i < n; i++) {sd[i] = rr(); lf[i] = 2; pos[i * 3] = (rr() - 0.5) * 6; pos[i * 3 + 1] = (rr() - 0.5) * 3; pos[i * 3 + 2] = (rr() - 0.5) * 6;}
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
      g.setAttribute('aLife', new THREE.BufferAttribute(lf, 1));
      return {g, m: pointsMat(color, size), base: pos.slice()};
    };
    const streak = mkPts(500, '#bfe6ff', 0.008, 3);
    const feed = mkPts(400, '#7fd8ff', 0.012, 4);
    const cargo = mkPts(40, '#ffcf4a', 0.03, 5);
    // copies: three small clusters
    const copy = makeInst(new THREE.IcosahedronGeometry(1, 2), mm, cells.slice(0, 12).map((c) => ({...c, p: [c.p[0] * 0.8, c.p[1] * 0.8, c.p[2] * 0.8] as V, s: c.s * 0.7})));
    return {cells, scat, mm, mem, nm, nu, inst, cm, ciliaM, streak, feed, cargo, copy};
  }, []);
  const A = P.assemble ?? 1, heal = P.heal ?? 1, wound = P.wound ?? 0;
  obj.mm.uniforms.uTime.value = t;
  obj.nm.uniforms.uTime.value = t;
  obj.nm.uniforms.uGlow.value = 0.35 * (P.glow ?? 0.8);
  const blue = P.blue ?? 0;
  obj.mm.uniforms.uColor.value.setRGB(0.79 - 0.5 * blue, 0.54 + 0.1 * blue, 0.23 + 0.6 * blue);
  obj.nm.uniforms.uColor.value.setRGB(0.48 - 0.3 * blue, 0.23 + 0.1 * blue, 0.06 + 0.5 * blue);
  obj.cm.uniforms.uColor.value.setRGB(1 - 0.3 * blue, 0.89, 0.63 + 0.37 * blue);
  // move cells: scattered -> cluster, wound pushes a wedge of cells outward
  const M = new THREE.Matrix4(), q = new THREE.Quaternion();
  const half = P.half ?? 0;
  obj.cells.forEach((c, i) => {
    const s = obj.scat[i];
    const e = Math.min(1, Math.max(0, A * 1.3 - c.seed * 0.3));
    let p = new THREE.Vector3(s[0] + (c.p[0] - s[0]) * e, s[1] + (c.p[1] - s[1]) * e, s[2] + (c.p[2] - s[2]) * e);
    if (wound > 0 && c.p[0] > 0.05 && c.p[1] > -0.05) p.addScaledVector(new THREE.Vector3(...c.p).normalize(), 0.35 * wound * (1 - heal));
    const sc = c.s * (1 + 0.04 * Math.sin(t * 2 + c.seed * 20));
    M.compose(p, q, new THREE.Vector3(sc, sc, sc)); obj.mem.setMatrixAt(i, M);
    M.compose(p, q, new THREE.Vector3(sc * 0.35, sc * 0.35, sc * 0.35)); obj.nu.setMatrixAt(i, M);
  });
  obj.mem.instanceMatrix.needsUpdate = true; obj.nu.instanceMatrix.needsUpdate = true;
  obj.cm.uniforms.uTime.value = t;
  obj.cm.uniforms.uAmp.value = P.cilia ?? 0;
  obj.cm.uniforms.uOp.value = Math.max(0, A * 2 - 1);
  const swim = P.swim ?? 0;
  // streaks rushing past when swimming
  const sp = obj.streak.g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) {
    const bx = obj.streak.base[i * 3];
    let x = ((bx + 3 - t * 1.6 * swim) % 6 + 6) % 6 - 3;
    sp.setX(i, x);
  }
  sp.needsUpdate = true;
  obj.streak.m.uniforms.uTime.value = t; obj.streak.m.uniforms.uOpacity.value = 0.3 + swim * 0.7;
  // feed: particles converge to the cluster
  const fd = P.feed ?? 0;
  const fp = obj.feed.g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) {
    const k = ((t * 0.3 + i * 0.0137) % 1);
    const bx = obj.feed.base[i * 3], by = obj.feed.base[i * 3 + 1], bz = obj.feed.base[i * 3 + 2];
    const f = 1 - k * 0.85;
    fp.setXYZ(i, bx * f, by * f, bz * f);
  }
  fp.needsUpdate = true;
  obj.feed.m.uniforms.uTime.value = t; obj.feed.m.uniforms.uOpacity.value = fd;
  const cg = P.carry ?? 0;
  const cp = obj.cargo.g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) cp.setXYZ(i, Math.sin(i * 2.1 + t) * 0.2, Math.cos(i * 1.7 + t * 0.8) * 0.2, Math.sin(i * 3.3 + t * 0.6) * 0.2);
  cp.needsUpdate = true;
  obj.cargo.m.uniforms.uTime.value = t; obj.cargo.m.uniforms.uOpacity.value = cg;
  const dr = P.drift ?? 0;
  const cpy = P.copies ?? 0;
  return (
    <group>
      <group position={[swim * 0.05 * Math.sin(t * 3), 0, dr * 0.25]} rotation={[0.2 + t * 0.03, t * 0.12, swim * 0.08 * Math.sin(t * 5)]}>
        <primitive object={obj.mem} renderOrder={4} />
        <primitive object={obj.nu} renderOrder={3} />
        <primitive object={obj.inst} renderOrder={5} />
        {cg > 0.01 && <points geometry={obj.cargo.g} material={obj.cargo.m} renderOrder={7} />}
      </group>
      {cpy > 0.01 && [[-0.95, 0.35, -0.4], [0.95, -0.3, -0.5], [0.1, 0.75, -0.9]].map((p, i) => (
        <group key={i} position={p as V} scale={0.5 * Math.min(1, Math.max(0, cpy * 2 - i * 0.4))} rotation={[t * 0.2 + i, t * 0.3, 0]}>
          <primitive object={i === 0 ? obj.copy : obj.copy.clone()} />
        </group>
      ))}
      {half > 0.01 && <mesh position={[0.9, 0, -0.6]} renderOrder={1}><planeGeometry args={[3.2, 6]} /><meshBasicMaterial color="#000000" transparent opacity={0.55 * half} depthWrite={false} /></mesh>}
      {swim > 0.01 && <points geometry={obj.streak.g} material={obj.streak.m} renderOrder={6} />}
      {fd > 0.01 && <points geometry={obj.feed.g} material={obj.feed.m} renderOrder={6} />}
      <Dust t={t} spread={2.4} n={300} opacity={P.dust ?? 0.35} color="#ffd9a0" size={0.006} />
    </group>
  );
};

// ================= tunnel of cells (closing shot) =================
export type TunnelP = {warm?: number; dust?: number};
export const TunnelSet: React.FC<{P: TunnelP; t: number}> = ({P, t}) => {
  const obj = useMemo(() => {
    const r = rng(61);
    const items: {p: V; s: number; seed: number; life: number}[] = [];
    for (let i = 0; i < 900; i++) {
      const z = -r() * 40, a = r() * Math.PI * 2, rad = 0.75 + r() * 0.5;
      items.push({p: [Math.cos(a) * rad, Math.sin(a) * rad, z], s: 0.14 + r() * 0.06, seed: r(), life: 2});
    }
    const mm = membraneMat(); mm.uniforms.uFill.value = 0.05;
    const nm = nucleusMat();
    const mem = makeInst(new THREE.IcosahedronGeometry(1, 2), mm, items);
    const nu = makeInst(new THREE.IcosahedronGeometry(1, 1), nm, items.map((it) => ({...it, s: it.s * 0.38})));
    return {mem, nu, mm, nm};
  }, []);
  for (const mt of [obj.mm, obj.nm]) {mt.uniforms.uTime.value = t; mt.uniforms.uFog.value = 0.12;}
  obj.mm.uniforms.uWarmAmt.value = P.warm ?? 0;
  return (
    <group rotation={[0, 0, t * 0.15]}>
      <primitive object={obj.mem} renderOrder={4} />
      <primitive object={obj.nu} renderOrder={3} />
      <Dust t={t} spread={6} center={[0, 0, -10]} n={700} opacity={P.dust ?? 0.5} color="#ffd9a0" size={0.01} />
    </group>
  );
};
