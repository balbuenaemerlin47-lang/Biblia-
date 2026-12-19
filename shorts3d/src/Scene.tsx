import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette, DepthOfField, HueSaturation, BrightnessContrast} from '@react-three/postprocessing';
import {Assets} from './assets';
import {buildCharacter} from './Character';
import {cameraAt} from './camera';
import {buildWorld, lumpy, rng} from './world';
import {charPos, EXP, FPS, W_EXP, W_FIRE, worldTime} from './timeline';

// Explosión con volumen (como la referencia): bolas de fuego abultadas que se enfrían a humo gris,
// terrones de tierra, chispas, polvo bajo y anillo de choque. Todo según W.
function buildExplosion(a: Assets) {
  const r = rng(5);
  const g = new THREE.Group();
  const geos = [lumpy(3, 0.16, 11), lumpy(3, 0.2, 12), lumpy(2, 0.22, 13)];
  const balls = Array.from({length: 40}, (_, i) => {
    const k = i / 40;
    const mat = new THREE.MeshStandardMaterial({color: '#ff9a2a', emissive: new THREE.Color('#ff7a10'), emissiveIntensity: 1, roughness: 0.9});
    const m = new THREE.Mesh(geos[i % 3], mat); m.castShadow = true;
    g.add(m);
    const dir = new THREE.Vector3(r() - 0.5, r() * 0.9 + 0.1, r() - 0.5).normalize();
    return {m, mat, dir, dist: 0.4 + r() * 2.0, size: 0.45 + r() * 0.6, k, rot: new THREE.Euler(r() * 6, r() * 6, r() * 6)};
  });
  const smoke = Array.from({length: 22}, (_, i) => {
    const mat = new THREE.MeshStandardMaterial({color: i % 3 ? '#4a4648' : '#6a6466', roughness: 1});
    const m = new THREE.Mesh(geos[i % 3], mat); m.castShadow = true; g.add(m);
    return {m, dir: new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(3), rise: 2.5 + r() * 3.5, size: 0.8 + r() * 0.9, delay: 0.05 + r() * 0.3};
  });
  const dirtM = new THREE.MeshStandardMaterial({map: a.tex.stony_dirt_path.map, normalMap: a.tex.stony_dirt_path.normalMap, color: '#9a7a5a', roughness: 1});
  const dirt = Array.from({length: 70}, (_, i) => {
    const m = new THREE.Mesh(lumpy(1, 0.3, 30 + i), dirtM); m.castShadow = true; g.add(m);
    const s = 0.05 + r() ** 2 * 0.2; m.scale.setScalar(s);
    const ang = r() * Math.PI * 2, sp = 2 + r() * 7;
    return {m, v: new THREE.Vector3(Math.cos(ang) * sp, 3 + r() * 9, Math.sin(ang) * sp), spin: new THREE.Vector3(r() * 14, r() * 14, r() * 14)};
  });
  const sparkM = new THREE.MeshBasicMaterial({color: '#ffe9a0'});
  const sparks = Array.from({length: 60}, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), sparkM); g.add(m); return {m, v: new THREE.Vector3(r() - 0.5, r() * 0.8 + 0.15, r() - 0.5).normalize().multiplyScalar(7 + r() * 9)}; });
  // polvo: discos suaves (siempre de frente a la cámara)
  const dustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const dust = Array.from({length: 18}, () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: dustTex, color: '#cdb796', transparent: true, depthWrite: false, opacity: 0.6}));
    g.add(sp); const ang = r() * Math.PI * 2; return {sp, d: new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)).multiplyScalar(2 + r() * 3), s: 1.5 + r() * 2};
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#fff3d0', transparent: true, depthWrite: false}));
  g.add(ring);
  const scorch = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#2a2018', transparent: true, opacity: 0.6, depthWrite: false}));
  scorch.position.y = 0.04; g.add(scorch);
  const light = new THREE.PointLight('#ff9a40', 0, 40, 1.4); light.position.set(0, 2, 0); g.add(light);
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 10), new THREE.MeshStandardMaterial({color: '#3a3a3a', metalness: 0.7, roughness: 0.4}));
  const flash = new THREE.Mesh(lumpy(2, 0.2, 40), new THREE.MeshStandardMaterial({color: '#fff1b0', emissive: '#ffcc55', emissiveIntensity: 2}));
  return {g, balls, smoke, dirt, sparks, dust, ring, light, shell, flash};
}

const C1 = new THREE.Color('#ffd25a'), C2 = new THREE.Color('#ff8a1a'), C3 = new THREE.Color('#d8461a'), C4 = new THREE.Color('#4e4442');
// de blanco-amarillo (centro, recién nacido) a naranja y rojo oscuro al enfriarse
const fireCol = (k: number, cool: number, out: THREE.Color) => {
  const u = Math.min(1, k * 0.6 + cool);
  if (u < 0.33) out.copy(C1).lerp(C2, u / 0.33); else if (u < 0.66) out.copy(C2).lerp(C3, (u - 0.33) / 0.33); else out.copy(C3).lerp(C4, (u - 0.66) / 0.34);
  return out;
};

export const Scene: React.FC<{frame: number; assets: Assets}> = ({frame, assets}) => {
  const t = frame / FPS;
  const W = worldTime(t);
  const {camera, gl, scene} = useThree();
  const S = useMemo(() => {
    const root = new THREE.Group();
    const world = buildWorld(assets);
    root.add(world.g);
    const ch = buildCharacter(assets.adventurer, assets);
    root.add(ch.group); root.add(ch.worldParts);
    const ex = buildExplosion(assets);
    ex.g.position.set(EXP.x, 0, EXP.z);
    root.add(ex.g, ex.shell, ex.flash);
    // luz: cielo HDRI para el ambiente + sol bajo de tarde con sombras largas
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromEquirectangular(assets.skyHdr).texture;
    const sun = new THREE.DirectionalLight('#ffd9a8', 3.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    Object.assign(sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80});
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    const fill = new THREE.HemisphereLight('#bcd4f0', '#6b5a3a', 0.35);
    root.add(sun, sun.target, fill);
    return {root, world, ch, ex, sun, env};
  }, [assets, gl]);

  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.0;
    scene.background = assets.skyBg;
    scene.backgroundRotation.set(0, 2.2, 0);
    scene.environment = S.env;
    scene.environmentRotation.set(0, 2.2, 0);
    scene.environmentIntensity = 0.9;
    scene.fog = new THREE.Fog('#d6dde3', 35, 190);
  }, [gl, scene, S, assets]);

  // ---- este cuadro ----
  S.world.update(W);
  const cp = charPos(t);
  S.ch.update(t, cp.x, cp.z, cp.yaw);
  // sol de tarde, bajo, desde la izquierda y algo de frente: sombras largas hacia atrás a la derecha
  S.sun.target.position.set(cp.x - 1, 0, cp.z - 4);
  S.sun.position.set(cp.x - 1 - 22, 14, cp.z - 4 + 16);

  // proyectil y fogonazo del cañón
  const fireT = W - W_FIRE;
  S.world.tank.g.updateMatrixWorld(true);
  const muzzle = new THREE.Vector3(0, 0, 4.0).applyMatrix4(S.world.tank.gun.matrixWorld);
  const E = S.ex;
  E.flash.visible = fireT > 0 && fireT < 0.16;
  E.flash.position.copy(muzzle); E.flash.scale.setScalar(0.5 + 4 * fireT);
  const fl = (W - W_FIRE) / (W_EXP - W_FIRE);
  E.shell.visible = fl > 0 && fl < 1;
  if (E.shell.visible) {
    const tgt = new THREE.Vector3(EXP.x, 0.5, EXP.z);
    const p = muzzle.clone().lerp(tgt, fl); p.y += Math.sin(fl * Math.PI) * 1.4;
    const p2 = muzzle.clone().lerp(tgt, fl + 0.01); p2.y += Math.sin((fl + 0.01) * Math.PI) * 1.4;
    E.shell.position.copy(p); E.shell.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.sub(p).normalize());
  }
  const d = W - W_EXP;
  E.g.visible = d > 0;
  if (d > 0) {
    const grow = 1 - Math.exp(-d * 6);
    const col = new THREE.Color();
    E.balls.forEach((b) => {
      const cool = Math.max(0, d - 0.25) * 0.9;
      b.m.position.copy(b.dir).multiplyScalar(b.dist * grow * (1 + d * 0.25)).add(new THREE.Vector3(0, 1.1 + d * 1.4 * b.k, 0));
      b.m.scale.setScalar(b.size * (0.2 + 1.2 * grow) * (1 - b.k * 0.3) * (1 + d * 0.15));
      b.m.rotation.copy(b.rot);
      fireCol(b.k, cool, col); b.mat.color.copy(col);
      b.mat.emissive.copy(col).multiplyScalar(0.45 * Math.max(0, 1.0 - cool * 1.2 - b.k * 0.6));
    });
    E.smoke.forEach((s) => {
      const u = Math.max(0, d - s.delay), gr = 1 - Math.exp(-u * 2.5);
      s.m.visible = u > 0;
      s.m.position.set(s.dir.x * gr, 1.2 + s.rise * gr + u * 0.5, s.dir.z * gr);
      s.m.scale.setScalar(s.size * (0.3 + gr * 1.3));
    });
    E.dirt.forEach((o) => {
      const tl = (o.v.y + Math.sqrt(o.v.y * o.v.y + 2 * 9.8 * 0.3)) / 9.8, ta = Math.min(d, tl);
      o.m.position.set(o.v.x * ta, Math.max(0.05, 0.3 + o.v.y * ta - 4.9 * ta * ta), o.v.z * ta);
      o.m.rotation.set(o.spin.x * ta, o.spin.y * ta, o.spin.z * ta);
    });
    E.sparks.forEach((s) => { const ta = Math.min(d, 0.7); s.m.visible = d < 0.7; s.m.position.copy(s.v).multiplyScalar(ta).add(new THREE.Vector3(0, 1 - 4.9 * ta * ta, 0)); });
    E.dust.forEach((o) => { const gr = 1 - Math.exp(-d * 3); o.sp.position.copy(o.d).multiplyScalar(gr).add(new THREE.Vector3(0, 0.5 + gr * 0.6, 0)); o.sp.scale.setScalar(o.s * (0.3 + gr * 1.4)); });
    const rt = d / 0.4;
    E.ring.visible = rt < 1; E.ring.position.y = 0.06; E.ring.scale.setScalar(0.5 + rt * 9);
    (E.ring.material as THREE.MeshBasicMaterial).opacity = (1 - rt) * 0.8;
    E.light.intensity = 120 * Math.exp(-Math.max(0, d - 0.3) * 1.5) * Math.min(1, d / 0.05);
  }
  // cámara
  const cam = cameraAt(t);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.copy(cam.pos);
  pc.lookAt(cam.target);
  pc.fov = cam.fov; pc.near = 0.1; pc.far = 800; pc.updateProjectionMatrix();
  const focusPt = cam.target.distanceTo(new THREE.Vector3(EXP.x, 2.3, EXP.z)) < 1 ? cam.target : new THREE.Vector3(cp.x, 1.4, cp.z);
  const focusD = cam.pos.distanceTo(focusPt);

  return (
    <>
      <primitive object={S.root} />
      <EffectComposer multisampling={0}>
        <DepthOfField worldFocusDistance={focusD} worldFocusRange={focusD * 0.35} bokehScale={6} height={960} />
        <Bloom intensity={0.45} luminanceThreshold={0.85} luminanceSmoothing={0.25} mipmapBlur radius={0.7} />
        <HueSaturation saturation={0.18} />
        <BrightnessContrast contrast={0.08} />
        <Vignette offset={0.3} darkness={0.45} />
      </EffectComposer>
    </>
  );
};
