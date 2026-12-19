import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, DepthOfField, HueSaturation, BrightnessContrast} from '@react-three/postprocessing';
import {Assets} from '../assets';
import {buildCharacter, Character} from '../Character';
import {buildWorld, roadX} from '../world';
import {buildArmy, buildProps, buildShots, buildSky, Shot} from './props';
import {ActorId, BANGS, CAMP, CARRY, CART_LOADED, CAST, FPS, GROUND_BARRELS, Light, SCRIPTS, shotAt, SHOTS, easeShot, safeCam, camAt, castOf, DURATION} from './story';

// luz de cada momento del día: atardecer de la marcha, noche del campamento y mañana de los turcos
type Preset = {hor: string; mid: string; zen: string; sunDir: [number, number, number]; sunCol: string; sunI: number; sunSize: number; glow: number; stars: number;
  hemiS: string; hemiG: string; hemiI: number; env: number; fog: string; fogN: number; fogF: number; exp: number; night: number; fires: number};
const PRESETS: Record<Light, Preset> = {
  dusk: {hor: '#f7a45a', mid: '#d48a78', zen: '#3e548e', sunDir: [-0.86, 0.13, -0.49], sunCol: '#ffb070', sunI: 2.8, sunSize: 0.018, glow: 1, stars: 0, hemiS: '#9aa8d8', hemiG: '#5a4030', hemiI: 0.55, env: 0.35, fog: '#d79f82', fogN: 28, fogF: 170, exp: 1.0, night: 0.3, fires: 0},
  night: {hor: '#2c3c66', mid: '#17254c', zen: '#050915', sunDir: [-0.38, 0.42, -0.82], sunCol: '#e9eeff', sunI: 1.15, sunSize: 0.006, glow: 0.22, stars: 1, hemiS: '#3a4e86', hemiG: '#120e0c', hemiI: 0.45, env: 0.1, fog: '#0f1834', fogN: 12, fogF: 85, exp: 1.25, night: 1, fires: 1},
  day: {hor: '', mid: '', zen: '', sunDir: [-0.82, 0.5, 0.28], sunCol: '#ffe2b8', sunI: 3.3, sunSize: 0, glow: 0, stars: 0, hemiS: '#bcd4f0', hemiG: '#6b5a3a', hemiI: 0.35, env: 0.9, fog: '#d6dde3', fogN: 35, fogF: 190, exp: 1.0, night: 0, fires: 0},
};
const ids = Object.keys(CAST) as ActorId[];
const V = new THREE.Vector3();

export const FilmScene: React.FC<{frame: number; assets: Assets}> = ({frame, assets}) => {
  const t = frame / FPS;
  const {camera, gl, scene} = useThree();
  const S = useMemo(() => {
    const root = new THREE.Group();
    // claros sin árboles en todo el recorrido de la cámara (nunca atraviesa un árbol)
    const clear: [number, number, number][] = [[9.5, -7, 14]];
    for (let f = 0; f < DURATION; f += 2) { const c = camAt(f / FPS).pos; const l = clear[clear.length - 1]; if (Math.hypot(c.x - l[0], c.z - l[1]) > 0.8) clear.push([c.x, c.z, 4.5]); }
    const world = buildWorld(assets, {old: true, clear});
    root.add(world.g);
    const P = buildProps(assets);
    const tents = CAMP.tents.map(([x, z, ry]) => { const tn = P.tent(); tn.position.set(x, 0, z); tn.rotation.y = ry; root.add(tn); return tn; });
    const fires = CAMP.fires.map(([x, z], i) => { const f = P.campfire(31 + i * 7, i === 1 ? 1.15 : 1); f.g.position.set(x, 0, z); root.add(f.g); return f; });
    const cart = P.cart(4); cart.g.position.set(CAMP.cart[0], 0, CAMP.cart[1]); cart.g.rotation.y = CAMP.cart[2]; root.add(cart.g);
    const barrels = Array.from({length: 5}, () => { const b = P.barrel(); root.add(b); return b; });
    for (const [x, z] of CAMP.flags) { const f = P.flag('austria', 4.6, 1.7); f.position.set(x, 0, z); f.rotation.y = 0.5; root.add(f); }
    const crate = P.crate(); crate.position.set(8.0, 0, -6.0); root.add(crate);
    const crate2 = P.crate(); crate2.position.set(13.5, 0, -9.7); crate2.rotation.y = 0.4; root.add(crate2);
    // lo que quedó tirado en el campo vacío (solo de día)
    const litter = new THREE.Group();
    ([[6.2, -8.0, 'hat', 0.3], [9.8, -6.6, 'musket', 1.2], [7.4, -12.4, 'musket', -0.4], [11.2, -9.0, 'hat', 2], [5.0, -5.2, 'hat', 1], [8.6, -10.9, 'musket', 2.6], [12.6, -5.4, 'musket', 0.2], [3.9, -12.2, 'hat', 0.6]] as [number, number, 'hat' | 'musket', number][])
      .forEach(([x, z, k, r]) => { const o = P.dropped(k); o.position.set(x, 0, z); o.rotation.y = r; litter.add(o); });
    root.add(litter);
    // ejército lejano (3 en fondo, detrás de la columna de actores)
    const army = buildArmy(3 * 110, (i) => ({lane: ((i % 3) - 1) * 1.05, z: -10.6 - Math.floor(i / 3) * 1.55 + 0.6 * 1.29}), (z) => roadX(z));
    root.add(army.g);
    const sky = buildSky(); root.add(sky.mesh);
    const shots = buildShots(3); root.add(shots.g);
    // reparto
    const chars = {} as Record<ActorId, Character>;
    for (const id of ids) { const c = buildCharacter(assets.adventurer, assets, {costume: CAST[id].costume, cloth: CAST[id].cloth ?? false}); root.add(c.group, c.worldParts); chars[id] = c; }
    const carried = CARRY.map(([id, kind, a, b]) => { const f = P.flag(kind, 3.2, 1.25); f.position.set(-0.4, 0, 0.22); f.rotation.y = -0.3; chars[id].group.add(f); return {f, a, b}; });
    // luces
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromEquirectangular(assets.skyHdr).texture;
    const sun = new THREE.DirectionalLight('#ffd9a8', 3);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90});
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    const hemi = new THREE.HemisphereLight('#bcd4f0', '#6b5a3a', 0.35);
    root.add(sun, sun.target, hemi);
    const tentHide = SHOTS.map((sh) => { const h = new Set<number>(); for (let tt = sh.t0; tt < sh.t1; tt += 1 / FPS) { const c = camAt(tt).pos; CAMP.tents.forEach(([x, z], i) => { if (c.y < 3 && Math.hypot(c.x - x, c.z - z) < 2.9) h.add(i); }); } return h; });
    return {tents, tentHide, root, world, fires, cart, barrels, litter, army, sky, shots, chars, carried, env, sun, hemi, crate};
  }, [assets, gl]);

  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    scene.environment = S.env;
    scene.environmentRotation.set(0, 2.2, 0);
    scene.backgroundRotation.set(0, 2.2, 0);
    scene.fog = new THREE.Fog('#d6dde3', 35, 190);
  }, [gl, scene, S]);

  const shot = shotAt(t);
  const L = PRESETS[shot.light];
  const u = easeShot(shot, t);
  // ---- cámara ----
  const cam = safeCam(shot, t, shot.cam(t, u));
  const sk = (shot.shake ?? 0.25) * 0.012;
  const hand = new THREE.Vector3(Math.sin(t * 1.7) + 0.6 * Math.sin(t * 4.3 + 1) + 0.25 * Math.sin(t * 11 + 2), Math.sin(t * 1.3 + 1) + 0.5 * Math.sin(t * 3.7) + 0.25 * Math.cos(t * 13), 0).multiplyScalar(sk * 2.2);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.copy(cam.pos).add(hand.clone().multiplyScalar(0.5));
  pc.lookAt(cam.target.clone().add(hand));
  pc.fov = cam.fov; pc.near = 0.08; pc.far = 900; pc.updateProjectionMatrix();
  const focusPt = shot.focus?.(t) ?? cam.target;
  const focusD = Math.max(0.5, cam.pos.distanceTo(focusPt));

  // ---- luz ----
  const day = shot.light === 'day';
  scene.background = day ? assets.skyBg : null;
  scene.environmentIntensity = L.env;
  gl.toneMappingExposure = L.exp;
  if (!scene.fog) scene.fog = new THREE.Fog('#d6dde3', 35, 190);
  (scene.fog as THREE.Fog).color.set(L.fog); (scene.fog as THREE.Fog).near = L.fogN; (scene.fog as THREE.Fog).far = L.fogF;
  S.sky.mesh.visible = !day;
  S.sky.mesh.position.copy(cam.pos);
  if (!day) {
    const su = S.sky.u;
    su.uHor.value.set(L.hor); su.uMid.value.set(L.mid); su.uZen.value.set(L.zen); su.uSun.value.set(...L.sunDir); su.uSunCol.value.set(L.sunCol); su.uSunSize.value = L.sunSize; su.uStars.value = L.stars; su.uGlow.value = L.glow;
  }
  const sd = V.set(...L.sunDir).normalize();
  S.sun.color.set(L.sunCol); S.sun.intensity = L.sunI;
  S.sun.target.position.copy(focusPt).setY(0);
  S.sun.position.copy(S.sun.target.position).addScaledVector(sd, 45);
  S.hemi.color.set(L.hemiS); S.hemi.groundColor.set(L.hemiG); S.hemi.intensity = L.hemiI;

  // ---- mundo y utilería ----
  const lc = shot.leaves ?? [focusPt.x, focusPt.z];
  S.world.update(t, lc[0], lc[1] + 4);
  S.world.leaves.visible = shot.light !== 'night' || !!shot.leaves;
  S.fires.forEach((f, i) => f.update(t, day ? 0 : L.fires * (shot.light === 'dusk' ? 0 : 1)));
  S.fires.forEach((f, i) => { f.g.visible = !day || i === 1; });
  S.cart.load.forEach((b) => (b.visible = CART_LOADED(t)));
  const gb = GROUND_BARRELS(t);
  S.barrels.forEach((b, i) => { const k = gb[i]; b.visible = !!k; if (k) { b.position.set(k[0], k[2] ? 0.27 : 0, k[1]); b.rotation.set(k[2] ? Math.PI / 2 : 0, k[3], 0, 'YXZ'); } });
  S.litter.visible = day;
  // una carpa pegada a la cámara en algún momento de la toma se quita durante toda la toma
  S.tents.forEach((tn, i) => { tn.visible = !S.tentHide[SHOTS.indexOf(shot)].has(i); });
  S.army.g.visible = !!shot.army;
  if (shot.army) S.army.update(t, 1.29, (z) => Math.atan2(roadX(z + 1) - roadX(z), 1));

  // ---- actores ----
  for (const id of ids) {
    const c = S.chars[id], on = castOf(shot).includes(id);
    c.setVisible(on);
    if (!on) continue;
    const sc = SCRIPTS[id], p = sc.pos(t);
    c.update(t, p.x, p.z, p.yaw, sc);
    c.setNight(L.night);
  }
  S.carried.forEach((k) => (k.f.visible = t >= k.a && t < k.b));

  // ---- fogonazos ----
  const live: Shot[] = [];
  for (const b of BANGS) {
    if (t < b.t || t > b.t + 3.5) continue;
    if (b.actor) {
      const sc = SCRIPTS[b.actor], p = sc.pos(b.t);
      const dir = new THREE.Vector3(Math.sin(p.yaw), 0.05, Math.cos(p.yaw));
      let pos = new THREE.Vector3(p.x, 1.4, p.z).addScaledVector(dir, 1.35);
      const c = S.chars[b.actor];
      if (t < b.t + 0.15 && shot.cast.includes(b.actor)) { const m = c.muzzle(); if (m) pos = m.clone(); }
      live.push({t: b.t, pos, dir, big: b.big});
    } else live.push({t: b.t, pos: new THREE.Vector3(...b.pos!), dir: new THREE.Vector3(...b.dir!).normalize(), big: b.big});
  }
  S.shots.update(t, live, L.night);

  const night = shot.light === 'night';
  return (
    <>
      <primitive object={S.root} />
      <EffectComposer multisampling={0}>
        <DepthOfField worldFocusDistance={focusD} worldFocusRange={focusD * 0.4} bokehScale={night ? 7 : 5} height={960} />
        <Bloom intensity={night ? 0.9 : 0.45} luminanceThreshold={night ? 0.55 : 0.85} luminanceSmoothing={0.3} mipmapBlur radius={0.75} />
        <HueSaturation saturation={night ? 0.08 : 0.16} />
        <BrightnessContrast contrast={night ? 0.12 : 0.08} />
        <Vignette offset={0.28} darkness={night ? 0.6 : 0.45} />
      </EffectComposer>
    </>
  );
};
