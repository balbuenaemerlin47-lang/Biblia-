import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, DepthOfField, HueSaturation} from '@react-three/postprocessing';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Assets} from './assets';
import {buildCharacter} from './Character';
import {cameraAt} from './camera';
import {outlineMat, toon} from './materials';
import {charPos, EXP, FPS, TANK, W_EXP, W_FIRE, worldTime} from './timeline';

// Mundo de la prueba: un camino de tierra en el campo, a todo color y todo en 3D (como la referencia):
// pasto con matas y flores, cerca de madera, árboles de otoño y pinos, colinas, nubes de bolitas,
// un tanque de juguete que dispara y una explosión que se congela en el aire.
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const roadX = (z: number) => 0.35 + 0.7 * Math.sin(z * 0.13 + 0.4);
const ROAD_W = 2.6;

function prop(a: Assets, name: keyof Assets, h: number, x: number, z: number, ry = 0, ol = 0) {
  const o = SkeletonUtils.clone(a[name].scene);
  const size = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
  o.scale.setScalar(h / size.y); o.position.set(x, 0, z); o.rotation.y = ry;
  const meshes: THREE.Mesh[] = [];
  o.traverse((c) => { if ((c as THREE.Mesh).isMesh) meshes.push(c as THREE.Mesh); });
  meshes.forEach((m) => {
    const old = m.material as THREE.MeshStandardMaterial;
    // colores más vivos que los originales
    const col = old.color.clone(); const hsl = {h: 0, s: 0, l: 0}; col.getHSL(hsl); col.setHSL(hsl.h, Math.min(1, hsl.s * 1.12), hsl.l);
    m.material = toon(col, {map: old.map ?? null});
    m.castShadow = true; m.receiveShadow = true;
    if (ol > 0) m.add(new THREE.Mesh(m.geometry, outlineMat(ol / o.scale.x)));
  });
  return o;
}

function buildWorld(a: Assets) {
  const g = new THREE.Group();
  const r = rng(11);
  // ---- suelo: pasto con colinas lejos y manchas de color ----
  const ground = new THREE.PlaneGeometry(320, 320, 160, 160).rotateX(-Math.PI / 2);
  const pos = ground.attributes.position as THREE.BufferAttribute;
  const cols: number[] = [];
  const c1 = new THREE.Color('#5fbf3f'), c2 = new THREE.Color('#9bd64a'), c3 = new THREE.Color('#3f9e3a'), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const n = Math.sin(x * 0.11) * Math.cos(z * 0.09) + 0.5 * Math.sin(x * 0.23 + z * 0.17);
    const y = Math.max(0, d - 16) * 0.12 * (1.2 + n) ;
    pos.setY(i, y);
    const k = 0.5 + 0.5 * Math.sin(x * 0.35 + Math.cos(z * 0.3) * 2);
    tmp.copy(c1).lerp(c2, k * 0.6).lerp(c3, Math.max(0, n) * 0.35);
    cols.push(tmp.r, tmp.g, tmp.b);
  }
  ground.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  ground.computeVertexNormals();
  const gm = new THREE.Mesh(ground, toon('#ffffff', {vertexColors: true}));
  gm.receiveShadow = true; g.add(gm);
  // ---- camino de tierra (cinta con bordes de pasto y surcos) ----
  const ribbon = (w: number, y: number, color: string, off = 0) => {
    const pts: number[] = [], idx: number[] = [];
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const z = -60 + (i / N) * 90, x = roadX(z) + off;
      pts.push(x - w / 2, y, z, x + w / 2, y, z);
      if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, toon(color)); m.receiveShadow = true; g.add(m);
  };
  ribbon(ROAD_W + 0.3, 0.012, '#c98f4f');
  ribbon(ROAD_W, 0.02, '#e2ad6a');
  ribbon(0.32, 0.026, '#c8904f', -0.55);
  ribbon(0.32, 0.026, '#c8904f', 0.55);
  // piedritas del camino
  const peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), toon('#bfa38a'), 260);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 260; i++) { const z = -30 + r() * 45; m4.compose(new THREE.Vector3(roadX(z) + (r() - 0.5) * ROAD_W * 0.9, 0.03, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, 0)), new THREE.Vector3(1, 0.5, 1).multiplyScalar(0.5 + r())); peb.setMatrixAt(i, m4); }
  peb.receiveShadow = true; g.add(peb);
  const offRoad = (x: number, z: number, m = 0.4) => Math.abs(x - roadX(z)) > ROAD_W / 2 + m;
  // ---- matas de pasto (tres hojas en cono) ----
  const NT = 3200;
  const tuft = new THREE.ConeGeometry(0.045, 0.32, 4).translate(0, 0.16, 0);
  const tufts = new THREE.InstancedMesh(tuft, toon('#ffffff'), NT);
  const tc = ['#4fae34', '#77c93d', '#3d932e', '#a6d84a', '#5cb83a'];
  let k = 0;
  while (k < NT) {
    const ang = r() * Math.PI * 2, rad = 1.2 + r() ** 0.7 * 26;
    const cx = Math.cos(ang) * rad, cz = Math.sin(ang) * rad - 3;
    if (!offRoad(cx, cz, 0.1)) continue;
    const col = new THREE.Color(tc[Math.floor(r() * tc.length)]);
    for (let j = 0; j < 3 && k < NT; j++, k++) {
      const s = 0.7 + r() * 0.9;
      m4.compose(new THREE.Vector3(cx + (r() - 0.5) * 0.12, 0, cz + (r() - 0.5) * 0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7)), new THREE.Vector3(s, s * (0.8 + r() * 0.6), s));
      tufts.setMatrixAt(k, m4); tufts.setColorAt(k, col);
    }
  }
  tufts.castShadow = false; tufts.receiveShadow = true; g.add(tufts);
  // ---- flores de colores ----
  const NF = 700;
  const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), toon('#ffffff'), NF);
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4).translate(0, 0.1, 0), toon('#3f8f2a'), NF);
  const fc = ['#ff4d6d', '#ffd23f', '#ffffff', '#b06cff', '#ff8c3a', '#4fc3ff'];
  for (let i = 0; i < NF; ) {
    const ang = r() * Math.PI * 2, rad = 1.0 + r() ** 0.8 * 18;
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad - 3;
    if (!offRoad(x, z, 0.05)) continue;
    const h = 0.14 + r() * 0.14;
    m4.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(1, h / 0.2, 1)); stem.setMatrixAt(i, m4);
    m4.compose(new THREE.Vector3(x, h, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.7, 1).multiplyScalar(0.8 + r() * 0.6)); fl.setMatrixAt(i, m4);
    fl.setColorAt(i, new THREE.Color(fc[Math.floor(r() * fc.length)]));
    i++;
  }
  g.add(fl, stem);
  // ---- cerca de madera a la izquierda del camino ----
  for (let z = -16; z < 8; z += 1.15) { const x = roadX(z) - ROAD_W / 2 - 0.7; const dz = 0.01, ang = Math.atan2(roadX(z + dz) - roadX(z), dz); g.add(prop(a, 'fence', 0.95, x, z, Math.PI / 2 + ang, 0.012)); }
  // ---- árboles: otoño, redondos y pinos, en grupos ----
  const trees: [keyof Assets, number][] = [['tree_autumn', 5.5], ['tree_fat', 4.2], ['tree_pine', 6.5], ['tree_oak', 4.8], ['tree_pine_tall', 7.5]];
  let placed = 0, guard = 0;
  while (placed < 70 && guard++ < 2000) {
    const x = (r() - 0.5) * 80, z = -55 + r() * 70;
    if (!offRoad(x, z, 1.8)) continue;
    if (Math.hypot(x - 0.5, z) < 6.5) continue; // espacio para la cámara alrededor del personaje
    if (z > -2 && Math.abs(x) < 14) continue; // nada tapa la cámara de frente
    if (Math.hypot(x - EXP.x, z - EXP.z) < 4 || Math.hypot(x - TANK.x, z - TANK.z) < 4.5) continue;
    const [n, h] = trees[Math.floor(r() * trees.length)];
    g.add(prop(a, n, h * (0.8 + r() * 0.45), x, z, r() * 6, 0.02));
    placed++;
  }
  // arbustos, piedras, troncos, calabazas y hongos cerca (lo que pasa junto a la cámara)
  const near: [keyof Assets, number, number, number][] = [
    ['bush_large', 1.0, -2.3, -1.5], ['bush', 0.8, 2.4, -3.5], ['bush_large', 1.1, 3.1, 1.6], ['bush', 0.7, -2.8, 2.6], ['bush_large', 1.2, -4.2, -6.5], ['bush', 0.9, 3.6, -8.5],
    ['rock_large', 0.75, 2.9, -1.2], ['rock_small', 0.4, -2.0, 1.2], ['rock_large', 0.9, -3.6, -10.5], ['rock_small', 0.35, 2.2, 3.2],
    ['log', 0.55, 3.4, -5.6], ['stump', 0.45, -3.0, -3.6], ['stump', 0.4, 4.4, 0.4],
    ['pumpkin', 0.42, 2.3, -0.2], ['pumpkin', 0.35, 2.7, 0.4], ['pumpkin', 0.5, -2.4, -4.8],
    ['mushroom_red', 0.32, -1.9, 0.3], ['mushroom_red', 0.25, -2.1, 0.55], ['mushroom_red', 0.3, 2.6, -2.4],
    ['flower_red', 0.45, -1.8, -0.6], ['flower_red', 0.4, 2.15, 1.1], ['barrels', 0.75, -4.0, -8.0],
    ['tent', 2.0, 6.0, -7.5], ['campfire', 0.35, 4.6, -6.3],
  ];
  near.forEach(([n, h, x, z], i) => g.add(prop(a, n, h, x, z, i * 1.7, 0.014)));
  // ---- colinas lejanas y montañas ----
  const hillC = ['#4fae3a', '#6cc244', '#3f9a3a', '#85cf4a'];
  for (let i = 0; i < 16; i++) {
    const ang = -Math.PI * 0.95 + (i / 15) * Math.PI * 0.9 + r() * 0.1, d = 70 + r() * 40;
    const hm = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), toon(hillC[i % 4]));
    hm.scale.set(22 + r() * 18, 9 + r() * 10, 18 + r() * 10); hm.position.set(Math.cos(ang) * d, -3, Math.sin(ang) * d); g.add(hm);
  }
  for (let i = 0; i < 7; i++) {
    const ang = -Math.PI * 0.85 + (i / 6) * Math.PI * 0.7, d = 135;
    const h = 30 + r() * 22;
    const mm = new THREE.Mesh(new THREE.ConeGeometry(h * 0.8, h, 7), toon('#7fa6c9')); mm.position.set(Math.cos(ang) * d, h / 2 - 4, Math.sin(ang) * d); g.add(mm);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 0.8 * 0.3, h * 0.3, 7), toon('#f4f8ff')); cap.position.set(mm.position.x, h - 4 - h * 0.15 + 0.2, mm.position.z); g.add(cap);
  }
  // ---- nubes de bolitas ----
  const clouds = new THREE.Group();
  const cm = toon('#ffffff', {emissive: new THREE.Color('#9fb4cc')});
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Group();
    const n = 4 + Math.floor(r() * 4);
    for (let j = 0; j < n; j++) { const s = 2.2 + r() * 2.6; const b = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), cm); b.position.set((j - n / 2) * 2.6 + r(), r() * 1.5, r() * 2); b.scale.y = 0.75; c.add(b); }
    const ang = -Math.PI + r() * Math.PI * 2, d = 55 + r() * 45;
    c.position.set(Math.cos(ang) * d, 22 + r() * 16, Math.sin(ang) * d - 10); c.lookAt(0, c.position.y, 0);
    clouds.add(c);
  }
  g.add(clouds);
  g.userData.clouds = clouds;
  return g;
}

// tanque de juguete (hecho con piezas: orugas, cuerpo, torreta y cañón)
function buildTank() {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, parent: THREE.Object3D = g, ol = 0.03) => {
    const m = new THREE.Mesh(geo, toon(color)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (ol) m.add(new THREE.Mesh(geo, outlineMat(ol))); parent.add(m); return m;
  };
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.38, 2.6, 6, 14).rotateX(Math.PI / 2).scale(1, 1, 1), '#3c3f46', s * 1.05, 0.42, 0);
    for (let i = 0; i < 5; i++) add(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14).rotateZ(Math.PI / 2), '#8a8f99', s * 1.42, 0.42, -1.2 + i * 0.6, g, 0.015);
  }
  add(new THREE.BoxGeometry(1.9, 0.6, 3.1), '#6f8f3a', 0, 0.95, 0);
  add(new THREE.BoxGeometry(1.6, 0.25, 1.0), '#5f7d30', 0, 1.3, 1.1);
  const turret = new THREE.Group(); turret.position.set(0, 1.45, -0.15); g.add(turret);
  add(new THREE.SphereGeometry(0.85, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1.1), '#7d9d42', 0, 0, 0, turret);
  const gun = new THREE.Group(); gun.position.set(0, 0.25, 0.6); turret.add(gun);
  add(new THREE.CylinderGeometry(0.11, 0.13, 2.2, 14).rotateX(Math.PI / 2).translate(0, 0, 1.1), '#5f7d30', 0, 0, 0, gun);
  add(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 14).rotateX(Math.PI / 2), '#4a6326', 0, 0, 2.15, gun, 0.02);
  add(new THREE.SphereGeometry(0.18, 12, 8), '#f2c84a', 0.45, 0.55, -0.3, turret, 0.015); // escotilla
  // estrella amarilla en el costado
  for (const s of [-1, 1]) add(new THREE.CircleGeometry(0.28, 5).rotateY(s * Math.PI / 2), '#ffd23f', s * 0.955, 0.98, 0.2, g, 0);
  return {g, gun};
}

// explosión de dibujo animado: bolas de fuego, humo, tierra, chispas y onda en el suelo (todo según W)
function buildExplosion() {
  const r = rng(5);
  const g = new THREE.Group();
  const fire = ['#fff6b0', '#ffd23f', '#ffa020', '#ff6a1f', '#f2452b'].map((c) => toon(c, {emissive: new THREE.Color(c).multiplyScalar(0.55)}));
  const smokeM = [toon('#6d6672'), toon('#8a8290'), toon('#4f4a55')];
  const balls = Array.from({length: 34}, (_, i) => {
    const dir = new THREE.Vector3(r() - 0.5, r() * 0.9 + 0.15, r() - 0.5).normalize();
    const geo = new THREE.SphereGeometry(1, 18, 12);
    const m = new THREE.Mesh(geo, fire[Math.min(4, Math.floor((i / 34) * 5))]);
    m.add(new THREE.Mesh(geo, outlineMat(0.04)));
    g.add(m);
    return {m, dir, dist: 0.5 + r() * 1.7, size: 0.4 + r() * 0.55, k: i / 34};
  });
  const smoke = Array.from({length: 16}, (_, i) => {
    const geo = new THREE.SphereGeometry(1, 16, 12);
    const m = new THREE.Mesh(geo, smokeM[i % 3]); m.castShadow = true;
    m.add(new THREE.Mesh(geo, outlineMat(0.035)));
    g.add(m);
    return {m, dir: new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(2.4), rise: 2.2 + r() * 3.2, size: 0.7 + r() * 0.8, delay: r() * 0.25};
  });
  const dirt = Array.from({length: 34}, () => {
    const geo = new THREE.IcosahedronGeometry(0.09 + r() * 0.13, 0);
    const m = new THREE.Mesh(geo, toon(r() < 0.5 ? '#8a5a32' : '#6b4226')); m.castShadow = true;
    m.add(new THREE.Mesh(geo, outlineMat(0.012)));
    g.add(m);
    const a = r() * Math.PI * 2, s = 2 + r() * 5;
    return {m, v: new THREE.Vector3(Math.cos(a) * s, 4 + r() * 7, Math.sin(a) * s), spin: new THREE.Vector3(r() * 12, r() * 12, r() * 12)};
  });
  const sparks = Array.from({length: 40}, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({color: r() < 0.5 ? '#fff3a0' : '#ffb020'}));
    g.add(m);
    return {m, v: new THREE.Vector3(r() - 0.5, r() * 0.8 + 0.2, r() - 0.5).normalize().multiplyScalar(6 + r() * 8)};
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#fff1c4', transparent: true, depthWrite: false}));
  g.add(ring);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#3a2a1e', transparent: true, opacity: 0.55, depthWrite: false}));
  scorch.position.y = 0.03; g.add(scorch);
  const light = new THREE.PointLight('#ffa040', 0, 30, 1.6); light.position.set(0, 2, 0); g.add(light);
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.25, 4, 10), toon('#3c3f46')); shell.add(new THREE.Mesh(shell.geometry, outlineMat(0.015)));
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({color: '#fff3a0'}));
  return {g, balls, smoke, dirt, sparks, ring, scorch, light, shell, flash};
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
    root.add(ch.group); root.add(ch.worldParts);
    const tank = buildTank();
    tank.g.position.set(TANK.x, 0, TANK.z);
    tank.g.rotation.y = Math.atan2(EXP.x - TANK.x, EXP.z - TANK.z) + 0.25;
    root.add(tank.g);
    const ex = buildExplosion();
    ex.g.position.set(EXP.x, 0, EXP.z);
    root.add(ex.g, ex.shell, ex.flash);
    // hojas de otoño en el aire (se congelan con el mundo)
    const N = 90;
    const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.12, 0.08), toon('#ffffff', {side: THREE.DoubleSide}), N);
    const rr = rng(3); const lc = ['#f2a72b', '#e8742a', '#f5c842', '#d9552b'];
    const seeds = Array.from({length: N}, (_, i) => { leaves.setColorAt(i, new THREE.Color(lc[i % 4])); return {x: -4 + rr() * 8, y: rr() * 6, z: -6 + rr() * 9, p: rr() * 10, s: 0.3 + rr() * 0.3}; });
    root.add(leaves);
    // cielo: azul intenso arriba, claro y cálido en el horizonte
    const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vp; void main(){ float h = normalize(vp).y; vec3 c = mix(vec3(1.0,0.9,0.72), vec3(0.62,0.84,1.0), smoothstep(-0.02,0.12,h)); c = mix(c, vec3(0.22,0.52,0.98), smoothstep(0.12,0.7,h)); gl_FragColor = vec4(c,1.0); }',
    }));
    root.add(sky);
    const hemi = new THREE.HemisphereLight('#cfe8ff', '#7fae4a', 1.7);
    const sun = new THREE.DirectionalLight('#fff0cf', 3.1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60});
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    root.add(hemi, sun, sun.target);
    return {root, world, ch, tank, ex, leaves, seeds, sun, sky};
  }, [assets]);

  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    scene.fog = new THREE.Fog('#cfe6ff', 45, 220);
    scene.background = new THREE.Color('#8cc4ff');
  }, [gl, scene]);

  // ---- este cuadro ----
  const cp = charPos(t);
  S.ch.update(t, cp.x, cp.z, cp.yaw);
  S.sun.target.position.set(cp.x - 1, 0, cp.z - 2); S.sun.position.set(cp.x + 6, 14, cp.z + 7);
  (S.world.userData.clouds as THREE.Group).children.forEach((c, i) => { c.position.x += 0; c.rotation.z = 0; c.position.y += Math.sin(W * 0.3 + i) * 0.002; });

  // tanque: retroceso al disparar, fogonazo y proyectil
  const fireT = W - W_FIRE;
  const recoil = fireT > 0 ? Math.exp(-fireT * 6) * Math.min(1, fireT / 0.04) : 0;
  S.tank.gun.position.z = 0.6 - 0.35 * recoil;
  S.tank.g.rotation.x = -0.04 * recoil;
  S.tank.g.updateMatrixWorld(true);
  const muzzle = new THREE.Vector3(0, 0, 2.35).applyMatrix4(S.tank.gun.matrixWorld);
  S.ex.flash.visible = fireT > 0 && fireT < 0.14;
  S.ex.flash.position.copy(muzzle); S.ex.flash.scale.setScalar(0.4 + 3 * fireT);
  const fl = (W - W_FIRE) / (W_EXP - W_FIRE);
  S.ex.shell.visible = fl > 0 && fl < 1;
  if (S.ex.shell.visible) {
    const tgt = new THREE.Vector3(EXP.x, 0.5, EXP.z);
    const p = muzzle.clone().lerp(tgt, fl); p.y += Math.sin(fl * Math.PI) * 1.6;
    const p2 = muzzle.clone().lerp(tgt, fl + 0.01); p2.y += Math.sin((fl + 0.01) * Math.PI) * 1.6;
    S.ex.shell.position.copy(p); S.ex.shell.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.sub(p).normalize());
  }
  // explosión
  const d = W - W_EXP;
  const E = S.ex;
  E.g.visible = d > 0;
  if (d > 0) {
    const grow = 1 - Math.exp(-d * 7);
    E.balls.forEach((b) => {
      const fade = Math.max(0, 1 - Math.max(0, d - 0.55 - b.k * 0.4) / 0.5);
      b.m.visible = fade > 0.02;
      b.m.position.copy(b.dir).multiplyScalar(b.dist * grow * (1 + d * 0.3)).add(new THREE.Vector3(0, 0.9 + d * 1.2 * b.k, 0));
      b.m.scale.setScalar(b.size * (0.25 + 1.1 * grow) * (1 - b.k * 0.25) * fade);
    });
    E.smoke.forEach((s) => {
      const u = Math.max(0, d - s.delay);
      const gr = 1 - Math.exp(-u * 3);
      s.m.visible = u > 0;
      s.m.position.set(s.dir.x * gr, 0.8 + s.rise * gr + u * 0.4, s.dir.z * gr);
      s.m.scale.setScalar(s.size * (0.3 + gr * 1.2));
    });
    E.dirt.forEach((o) => {
      const tl = (o.v.y + Math.sqrt(o.v.y * o.v.y + 2 * 9.8 * 0.3)) / 9.8, ta = Math.min(d, tl);
      o.m.position.set(o.v.x * ta, Math.max(0.06, 0.3 + o.v.y * ta - 4.9 * ta * ta), o.v.z * ta);
      o.m.rotation.set(o.spin.x * ta, o.spin.y * ta, o.spin.z * ta);
    });
    E.sparks.forEach((s) => {
      const ta = Math.min(d, 0.6);
      s.m.visible = d < 0.6;
      s.m.position.copy(s.v).multiplyScalar(ta).add(new THREE.Vector3(0, 1 - 4.9 * ta * ta, 0));
    });
    const rt = d / 0.45;
    E.ring.visible = rt < 1; E.ring.position.y = 0.05; E.ring.scale.setScalar(0.5 + rt * 7);
    (E.ring.material as THREE.MeshBasicMaterial).opacity = (1 - rt) * 0.9;
    E.light.intensity = 60 * Math.exp(-Math.max(0, d - 0.3) * 2) * Math.min(1, d / 0.05);
  }
  // hojas (se congelan cuando el mundo para)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  S.seeds.forEach((s, i) => {
    const y = (((s.y - s.s * W) % 6) + 6) % 6 + 0.1;
    e.set(s.p + W * 2.1, s.p * 2 + W * 1.3, Math.sin(W * 2 + s.p));
    m4.compose(new THREE.Vector3(s.x + 0.35 * Math.sin(W * 1.3 + s.p), y, s.z + 0.25 * Math.cos(W * 1.1 + s.p)), q.setFromEuler(e), new THREE.Vector3(1, 1, 1));
    S.leaves.setMatrixAt(i, m4);
  });
  S.leaves.instanceMatrix.needsUpdate = true;
  // cámara
  const cam = cameraAt(t);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.copy(cam.pos);
  pc.lookAt(cam.target);
  pc.fov = cam.fov; pc.near = 0.05; pc.far = 400; pc.updateProjectionMatrix();
  S.sky.position.copy(cam.pos);
  // enfoque: al personaje, salvo en los planos de la explosión
  const focusPt = cam.target.distanceTo(new THREE.Vector3(EXP.x, 2, EXP.z)) < 1 ? cam.target : new THREE.Vector3(cp.x, 1.5, cp.z);
  const focusD = cam.pos.distanceTo(focusPt);

  return (
    <>
      <primitive object={S.root} />
      <EffectComposer multisampling={0}>
        <DepthOfField worldFocusDistance={focusD} worldFocusRange={2.6} bokehScale={4} height={960} />
        <Bloom intensity={0.35} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur radius={0.6} />
        <HueSaturation saturation={0.1} />
        <Vignette offset={0.3} darkness={0.4} />
      </EffectComposer>
    </>
  );
};
