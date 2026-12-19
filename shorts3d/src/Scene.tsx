import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, DepthOfField} from '@react-three/postprocessing';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Assets} from './assets';
import {buildCharacter} from './Character';
import {cameraAt} from './camera';
import {desaturable, outlineMat, toon, toonGradient, uSat} from './materials';
import {charPos, floatLift, FPS, POT_X, POT_Y0, POT_Z, potY, W_IMPACT, worldSat, worldTime, POT_DROP_W} from './timeline';

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function prop(a: Assets, name: keyof Assets, s: number, x: number, y: number, z: number, ry = 0) {
  const o = SkeletonUtils.clone(a[name].scene);
  o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = ry;
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    const old = m.material as THREE.MeshStandardMaterial;
    m.material = desaturable(toon(old.color, {map: old.map ?? null}));
    m.castShadow = true; m.receiveShadow = true;
  });
  return o;
}

function buildWorld(a: Assets) {
  const g = new THREE.Group();
  const flat = (w: number, d: number, color: string, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), desaturable(toon(color)));
    m.position.set(x, y - 0.05, z); m.receiveShadow = true; g.add(m); return m;
  };
  flat(200, 200, '#7fae5a', 0, -0.02, 0); // césped lejano
  flat(4.6, 120, '#d9d0c1', 0.1, 0.08, 0); // acera
  flat(0.18, 120, '#b9b0a2', 2.45, 0.12, 0); // bordillo
  flat(8.5, 120, '#4b4f58', 6.8, 0.0, 0); // calle
  flat(3.5, 120, '#d9d0c1', 12.8, 0.08, 0); // acera de enfrente
  for (let z = -60; z < 60; z += 4) flat(0.16, 1.8, '#f2e6b8', 6.8, 0.012, z); // líneas
  // losas de la acera
  for (let z = -40; z < 40; z += 1.5) flat(4.6, 0.03, '#c6bdae', 0.1, 0.09, z);
  // edificios de este lado (fachada mirando a la calle)
  const left: [keyof Assets, number][] = [['building_b', -14], ['building_d', -9.5], ['building_a', -5], ['building_f', 0], ['building_e', 5.5], ['building_b', 10.5], ['building_d', 15]];
  for (const [n, z] of left) g.add(prop(a, n, 5, -4.7, 0, z, Math.PI / 2));
  const right: [keyof Assets, number][] = [['building_c', -12], ['building_a', -7], ['building_f', -2], ['building_b', 3], ['building_d', 8], ['building_e', 13.5]];
  for (const [n, z] of right) g.add(prop(a, n, 5, 17.3, 0, z, -Math.PI / 2));
  // balcón de donde cae la maceta
  const bal = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 2.4), desaturable(toon('#e9e2d6')));
  bal.position.set(-0.85, POT_Y0 - 0.16 - 0.08, POT_Z + 0.1); bal.castShadow = bal.receiveShadow = true; g.add(bal);
  const balOl = new THREE.Mesh(bal.geometry, outlineMat(0.02)); bal.add(balOl);
  // árboles, coches y detalles
  for (const [n, z, s] of [['tree_autumn', -7, 3.2], ['tree_oak', 9.8, 3.4], ['tree_autumn', 13, 3.0], ['tree_oak', -16, 3.2]] as [keyof Assets, number, number][]) g.add(prop(a, n, s, 2.0, 0.1, z));
  g.add(prop(a, 'taxi', 1.55, 3.7, 0, -4.2, 0));
  g.add(prop(a, 'sedan', 1.55, 3.7, 0, 7.8, Math.PI));
  g.add(prop(a, 'sedan', 1.55, 10.2, 0, -14, 0));
  for (const z of [-3.2, -2.4, 8.6]) g.add(prop(a, 'bush', 3, -2.0, 0.08, z));
  for (const z of [-2.8, 9.2]) g.add(prop(a, 'flower_red', 2.5, -1.9, 0.08, z));
  const floaters: THREE.Object3D[] = [];
  for (const [n, x, z] of [['crate', -1.6, -9], ['barrel', -1.3, -1.8], ['crate', 3.0, 1.5]] as [keyof Assets, number, number][]) { const o = prop(a, n, 1.6, x, 0.08, z); o.userData.base = o.position.clone(); g.add(o); floaters.push(o); }
  g.userData.floaters = floaters;
  // faroles
  const poleMat = desaturable(toon('#2c3138'));
  for (const z of [-10, -4.5, 12]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), poleMat); p.position.set(2.2, 2.1, z); p.castShadow = true; g.add(p);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), desaturable(toon('#fff2c4', {emissive: new THREE.Color('#5a4a20')}))); l.position.set(2.2, 4.3, z); g.add(l);
  }
  return g;
}

function buildPot() {
  const g = new THREE.Group();
  const pts = [[0.0, 0], [0.11, 0], [0.13, 0.03], [0.17, 0.26], [0.19, 0.27], [0.19, 0.32], [0.16, 0.32], [0.155, 0.29], [0.0, 0.29]].map(([r, y]) => new THREE.Vector2(r, y - 0.16));
  const geo = new THREE.LatheGeometry(pts, 28);
  const pot = new THREE.Mesh(geo, toon('#cf6a3c'));
  pot.add(new THREE.Mesh(geo, outlineMat(0.012)));
  g.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 24), toon('#4a2f1e')); soil.position.y = 0.12; g.add(soil);
  const leaf = toon('#3f9a45');
  const plant = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8).scale(0.55, 1.4, 0.3), leaf);
    const a = (i / 6) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.06, 0.2, Math.sin(a) * 0.06); l.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    l.add(new THREE.Mesh(l.geometry, outlineMat(0.008)));
    plant.add(l);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), leaf); stem.position.y = 0.26; plant.add(stem);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), toon('#e8333f')); fl.position.y = 0.39; fl.add(new THREE.Mesh(fl.geometry, outlineMat(0.008))); plant.add(fl);
  const fc = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), toon('#ffd23f')); fc.position.set(0, 0.4, 0.05); plant.add(fc);
  g.add(plant);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return {g, plant, potMesh: pot};
}

function buildShards() {
  const r = rng(7);
  const g = new THREE.Group();
  const items: {m: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3}[] = [];
  const terra = toon('#cf6a3c'), soilM = toon('#4a2f1e');
  for (let i = 0; i < 22; i++) {
    const soil = i >= 15;
    const geo = soil ? new THREE.IcosahedronGeometry(0.035 + r() * 0.03, 0) : new THREE.BoxGeometry(0.05 + r() * 0.08, 0.025, 0.04 + r() * 0.07);
    const m = new THREE.Mesh(geo, soil ? soilM : terra);
    if (!soil) m.add(new THREE.Mesh(geo, outlineMat(0.006)));
    m.castShadow = true;
    const a = r() * Math.PI * 2, s = 0.8 + r() * 2.2;
    items.push({m, v: new THREE.Vector3(Math.cos(a) * s, 1.2 + r() * 2.4, Math.sin(a) * s), spin: new THREE.Vector3(r() * 14 - 7, r() * 14 - 7, r() * 14 - 7)});
    g.add(m);
  }
  return {g, items};
}

function buildLeaves() {
  const N = 110;
  const geo = new THREE.PlaneGeometry(0.11, 0.07);
  const mat = desaturable(toon('#ffffff', {side: THREE.DoubleSide}));
  const inst = new THREE.InstancedMesh(geo, mat, N);
  const r = rng(3);
  const cols = ['#f2a72b', '#e8742a', '#f5c842', '#d9552b'];
  const seeds = Array.from({length: N}, (_, i) => {
    inst.setColorAt(i, new THREE.Color(cols[i % 4]));
    return {x: -2 + r() * 6.5, y: r() * 7, z: -3.5 + r() * 7.5, p: r() * 10, s: 0.35 + r() * 0.3};
  });
  return {inst, seeds};
}

export const Scene: React.FC<{frame: number; assets: Assets}> = ({frame, assets}) => {
  const t = frame / FPS;
  const W = worldTime(t);
  const {camera, gl, scene} = useThree();
  const S = useMemo(() => {
    const root = new THREE.Group();
    const world = buildWorld(assets);
    root.add(world);
    const ch = buildCharacter(assets.adventurer);
    ch.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
    root.add(ch.group); root.add(ch.worldParts);
    const pot = buildPot(); root.add(pot.g);
    const shards = buildShards(); root.add(shards.g);
    const leaves = buildLeaves(); root.add(leaves.inst);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, depthWrite: false}));
    root.add(ring);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.25, depthWrite: false}));
    root.add(blob);
    // cielo degradado
    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uSat},
      vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uSat; varying vec3 vp; void main(){ float h = normalize(vp).y; vec3 c = mix(vec3(0.98,0.86,0.72), vec3(0.42,0.66,0.95), smoothstep(-0.05,0.45,h)); c = mix(vec3(dot(c, vec3(0.299,0.587,0.114))), c, uSat); gl_FragColor = vec4(c,1.0); }',
    }));
    root.add(sky);
    const hemi = new THREE.HemisphereLight('#dcecff', '#9a8a72', 2.1);
    const sun = new THREE.DirectionalLight('#fff1d8', 2.6);
    sun.position.set(7, 13, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40});
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    root.add(hemi, sun, sun.target);
    return {root, ch, pot, shards, leaves, ring, blob, sun, sky};
  }, [assets]);

  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.12;
    scene.fog = new THREE.Fog('#d8dfe8', 28, 85);
    scene.background = new THREE.Color('#9cc3ef');
  }, [gl, scene]);

  // ---- actualizar este cuadro ----
  const sat = worldSat(t);
  uSat.value = sat;
  if (scene.fog) {
    const fc = new THREE.Color('#d8dfe8'); const l = fc.r * 0.299 + fc.g * 0.587 + fc.b * 0.114;
    (scene.fog as THREE.Fog).color.setRGB(l + (fc.r - l) * sat, l + (fc.g - l) * sat, l + (fc.b - l) * sat);
  }
  const cp = charPos(t);
  S.ch.update(t, cp.x, cp.z, cp.yaw);
  S.sun.target.position.set(cp.x, 0, cp.z); S.sun.position.set(cp.x + 7, 13, cp.z + 9);

  // maceta
  const broken = W >= W_IMPACT;
  const py = potY(W);
  S.pot.g.visible = !broken;
  S.pot.g.position.set(POT_X, py, POT_Z);
  const fallT = Math.max(0, W - POT_DROP_W);
  S.pot.g.rotation.set(fallT * 0.9, 0, fallT * 1.4);
  // sombra que crece a medida que la maceta baja
  S.blob.visible = !broken;
  S.blob.position.set(POT_X, 0.115, POT_Z);
  const near = 1 - Math.min(1, (py - 0.2) / 8);
  S.blob.scale.setScalar(0.4 + near * 0.9);
  (S.blob.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.3 * near;
  // pedazos
  S.shards.g.visible = broken;
  if (broken) {
    const dt = W - W_IMPACT;
    for (const it of S.shards.items) {
      const tl = (it.v.y + Math.sqrt(it.v.y * it.v.y + 2 * 9.8 * 0.08)) / 9.8;
      const ta = Math.min(dt, tl);
      const slide = dt > tl ? (1 - Math.exp(-(dt - tl) * 5)) * 0.18 : 0;
      it.m.position.set(POT_X + it.v.x * (ta + slide), Math.max(0.11, 0.18 + it.v.y * ta - 4.9 * ta * ta), POT_Z + it.v.z * (ta + slide));
      it.m.rotation.set(it.spin.x * ta, it.spin.y * ta, it.spin.z * ta);
    }
  }
  // la planta sale volando y cae de lado
  if (broken) {
    const dt = W - W_IMPACT;
    S.pot.g.visible = true;
    S.pot.potMesh.visible = false;
    S.pot.g.children.forEach((c) => { if (c !== S.pot.plant) c.visible = false; });
    const tl = 0.62, ta = Math.min(dt, tl);
    S.pot.g.position.set(POT_X - 0.6 * ta, Math.max(0.12, 0.05 + 2.8 * ta - 4.9 * ta * ta), POT_Z + 0.4 * ta);
    S.pot.g.rotation.set(0, 0, Math.min(1, ta / tl) * 1.45);
  } else {
    S.pot.potMesh.visible = true;
    S.pot.g.children.forEach((c) => (c.visible = true));
  }
  // anillo de golpe
  const rt = (W - W_IMPACT) / 0.4;
  S.ring.visible = rt > 0 && rt < 1;
  S.ring.position.set(POT_X, 0.13, POT_Z);
  S.ring.scale.setScalar(0.2 + rt * 1.6);
  (S.ring.material as THREE.MeshBasicMaterial).opacity = (1 - rt) * 0.8;
  // hojas que caen (congeladas cuando el mundo para)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  S.leaves.seeds.forEach((s, i) => {
    const y = (((s.y - s.s * W) % 7) + 7) % 7 + 0.15 + floatLift(t) * 0.5;
    const x = s.x + 0.35 * Math.sin(W * 1.3 + s.p);
    const z = s.z + 0.25 * Math.cos(W * 1.1 + s.p);
    e.set(s.p + W * 2.1, s.p * 2 + W * 1.3, Math.sin(W * 2 + s.p));
    m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e), new THREE.Vector3(1, 1, 1));
    S.leaves.inst.setMatrixAt(i, m4);
  });
  S.leaves.inst.instanceMatrix.needsUpdate = true;
  // gravedad apagada: los objetos sueltos suben y giran (y las hojas suben también)
  const lift = floatLift(t);
  (S.root.children[0].userData.floaters as THREE.Object3D[]).forEach((o, i) => {
    o.position.y = o.userData.base.y + lift * (0.8 + 0.3 * i);
    o.rotation.set(lift * 0.4 * (i % 2 ? 1 : -1), lift * 0.3, lift * 0.25);
  });
  // cámara
  const cam = cameraAt(t);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.copy(cam.pos);
  pc.lookAt(cam.target);
  if (pc.fov !== cam.fov) { pc.fov = cam.fov; pc.updateProjectionMatrix(); }
  pc.near = 0.05; pc.far = 200; pc.updateProjectionMatrix();
  S.sky.position.copy(cam.pos);
  // desenfoque de fondo (como el video de referencia): enfoca al personaje
  const focusD = cam.pos.distanceTo(new THREE.Vector3(cp.x, 1.3, cp.z));

  return (
    <>
      <primitive object={S.root} />
      <EffectComposer multisampling={0}>
        <DepthOfField worldFocusDistance={focusD} worldFocusRange={2.2} bokehScale={5} height={960} />
        <Bloom intensity={0.35} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur radius={0.6} />
        <Vignette offset={0.25} darkness={0.55} />
      </EffectComposer>
    </>
  );
};
