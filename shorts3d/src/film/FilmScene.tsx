import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, DepthOfField, HueSaturation, BrightnessContrast} from '@react-three/postprocessing';
import {Assets} from '../assets';
import {buildCharacter, Character} from '../Character';
import {buildWorld} from '../world';
import {buildProps, buildShots, buildSky, Shot} from './props';
import {PRESETS, Story, tools} from './engine';

const V = new THREE.Vector3();

export const FilmScene: React.FC<{frame: number; assets: Assets; story: Story}> = ({frame, assets, story}) => {
  const {FPS, DURATION, CAST, SCRIPTS, SHOTS, BANGS} = story;
  const {shotAt, easeShot, safeCam, camAt, castOf} = useMemo(() => tools(story), [story]);
  const ids = Object.keys(CAST);
  const t = frame / FPS;
  const {camera, gl, scene} = useThree();
  const S = useMemo(() => {
    const root = new THREE.Group();
    // claros sin árboles en todo el recorrido de la cámara (nunca atraviesa un árbol)
    const clear: [number, number, number][] = [...story.clear];
    for (let f = 0; f < DURATION; f += 2) { const c = camAt(f / FPS).pos; const l = clear[clear.length - 1]; if (Math.hypot(c.x - l[0], c.z - l[1]) > 0.8) clear.push([c.x, c.z, 4.5]); }
    const world = buildWorld(assets, {old: story.old ?? true, clear, dry: story.dry, gaps: story.gaps});
    root.add(world.g);
    const P = buildProps(assets);
    const dressing = story.dress({P, assets, root});
    const sky = buildSky(); root.add(sky.mesh);
    const shots = buildShots(3); root.add(shots.g);
    // reparto
    const chars = {} as Record<string, Character>;
    for (const id of ids) { const c = buildCharacter(assets.adventurer, assets, {costume: CAST[id].costume, cloth: CAST[id].cloth ?? false}); root.add(c.group, c.worldParts); chars[id] = c; }
    const carried = (story.CARRY ?? []).map(([id, kind, a, b]) => { const f = P.flag(kind, 3.2, 1.25); f.position.set(-0.4, 0, 0.22); f.rotation.y = -0.3; chars[id].group.add(f); return {f, a, b}; });
    // luces
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromEquirectangular(assets.skyHdr).texture;
    const sun = new THREE.DirectionalLight('#ffd9a8', 3);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, {left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90});
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    const hemi = new THREE.HemisphereLight('#bcd4f0', '#6b5a3a', 0.35);
    root.add(sun, sun.target, hemi);
    // un objeto del decorado pegado a la cámara en algún momento de la toma se quita durante toda la toma
    const near = dressing.hideNear ?? [];
    const hideIn = SHOTS.map((sh) => { const h = new Set<number>(); for (let tt = sh.t0; tt < sh.t1; tt += 1 / FPS) { const c = camAt(tt).pos; near.forEach((o, i) => { if (c.y < 3 && Math.hypot(c.x - o.position.x, c.z - o.position.z) < 2.9) h.add(i); }); } return h; });
    return {root, world, dressing, near, hideIn, sky, shots, chars, carried, env, sun, hemi};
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
  const day = !L.hor;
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
  S.near.forEach((o, i) => { o.visible = !S.hideIn[SHOTS.indexOf(shot)].has(i); });
  S.dressing.update(t, shot, L);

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
      if (t < b.t + 0.15 && castOf(shot).includes(b.actor)) { const m = c.muzzle(); if (m) pos = m.clone(); }
      live.push({t: b.t, pos, dir, big: b.big, kind: b.kind});
    } else live.push({t: b.t, pos: new THREE.Vector3(...b.pos!), dir: new THREE.Vector3(...(b.dir ?? [0, 1, 0])).normalize(), big: b.big, kind: b.kind});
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
