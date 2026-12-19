import * as THREE from 'three';
import type {Assets} from '../assets';
import {lumpy, pbr, rng, uW} from '../world';
// Utilería de época hecha con código y texturas reales (Poly Haven, CC0): barriles, carreta, tiendas,
// fogatas, banderas, cajas, el ejército lejano, el cielo de atardecer/noche y los fogonazos.

const sh = <T extends THREE.Object3D>(o: T, cast = true) => { o.traverse((k) => { if ((k as THREE.Mesh).isMesh) { k.castShadow = cast; k.receiveShadow = true; } }); return o; };
export const softDot = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const smokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const r = rng(3);
  for (let i = 0; i < 14; i++) { const px = 34 + r() * 60, py = 34 + r() * 60, rr = 18 + r() * 26; const gr = x.createRadialGradient(px, py, 0, px, py, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c); })();

export function buildProps(a: Assets) {
  const T = a.tex;
  const iron = new THREE.MeshStandardMaterial({color: '#3a3b3e', metalness: 0.8, roughness: 0.45});
  const staves = pbr(T.weathered_planks, [2, 0.6], {color: '#b48a62'});
  (staves.map as THREE.Texture).rotation = Math.PI / 2; (staves.normalMap as THREE.Texture).rotation = Math.PI / 2;
  const plankM = pbr(T.weathered_planks, [1, 1], {color: '#a8896a'});
  const darkWood = pbr(T.weathered_planks, [0.5, 2], {color: '#6e5440'});
  const barkM = pbr(T.bark_brown_02, [1, 1], {color: '#8a7462'});
  const canvasM = new THREE.MeshStandardMaterial({color: '#e2d8bf', roughness: 0.95, side: THREE.DoubleSide, normalMap: T.knitted_fleece.normalMap, normalScale: new THREE.Vector2(0.15, 0.15)});
  const stoneM = pbr(T.stony_dirt_path, [1, 1], {color: '#8d8780'});

  const barrelGeo = new THREE.LatheGeometry([[0, 0], [0.23, 0], [0.27, 0.18], [0.285, 0.38], [0.27, 0.58], [0.23, 0.76], [0, 0.76]].map(([r, y]) => new THREE.Vector2(r, y)), 24);
  function barrel() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(barrelGeo, staves));
    for (const [y, r] of [[0.07, 0.245], [0.26, 0.28], [0.5, 0.28], [0.69, 0.245]]) { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 28).rotateX(Math.PI / 2), iron); h.position.y = y; g.add(h); }
    const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8).rotateX(Math.PI / 2), darkWood); tap.position.set(0, 0.16, 0.27); g.add(tap);
    return sh(g);
  }
  function crate() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5).translate(0, 0.25, 0), plankM));
    return sh(g);
  }
  function wheel() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 32), darkWood));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 12).rotateX(Math.PI / 2), darkWood));
    for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.5, 6), darkWood); s.position.set(Math.cos((k * Math.PI) / 5) * 0.27, Math.sin((k * Math.PI) / 5) * 0.27, 0); s.rotation.z = (k * Math.PI) / 5 - Math.PI / 2; g.add(s); }
    return g;
  }
  // carreta de comerciante con barriles encima
  function cart(nBarrels = 4) {
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 2.6), plankM); bed.position.y = 0.75; g.add(bed);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 2.6), plankM); side.position.set(s * 0.72, 0.98, 0); g.add(side); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 0.06), plankM); back.position.set(0, 0.98, -1.27); g.add(back);
    for (const s of [-1, 1]) { const w = wheel(); w.rotation.y = Math.PI / 2; w.position.set(s * 0.86, 0.55, -0.3); g.add(w); }
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8).rotateZ(Math.PI / 2), darkWood); axle.position.set(0, 0.55, -0.3); g.add(axle);
    for (const s of [-1, 1]) { const sf = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8).rotateX(Math.PI / 2 - 0.25), darkWood); sf.position.set(s * 0.45, 0.45, 2.2); g.add(sf); }
    const load: THREE.Object3D[] = [];
    for (let i = 0; i < nBarrels; i++) { const b = barrel(); b.position.set(i % 2 ? 0.33 : -0.33, 0.81, -0.75 + Math.floor(i / 2) * 0.7); g.add(b); load.push(b); }
    sh(g);
    return {g, load};
  }
  // tienda de lona en A con palos y cuerdas
  function tent(w = 2.2, d = 2.8, h = 1.8) {
    const g = new THREE.Group();
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0.04, h), new THREE.Vector2(-0.04, h)]);
    const geo = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}); geo.translate(0, 0, -d / 2);
    g.add(new THREE.Mesh(geo, canvasM));
    const door = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.45, 0), new THREE.Vector2(0.45, 0), new THREE.Vector2(0, h * 0.72)])), new THREE.MeshBasicMaterial({color: '#0d0b08'}));
    door.position.z = d / 2 + 0.005; g.add(door);
    for (const z of [-d / 2 - 0.05, d / 2 + 0.05]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h + 0.3, 6), darkWood); p.position.set(0, (h + 0.3) / 2, z); g.add(p); }
    const ropeM = new THREE.MeshStandardMaterial({color: '#cbbf9e', roughness: 1});
    for (const z of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 4), ropeM); r.position.set(0, h * 0.62, z * (d / 2 + 0.55)); r.rotation.x = z * 0.9; g.add(r); }
    return sh(g);
  }
  // fogata: piedras, troncos, llamas que bailan, brasas que suben y luz cálida que parpadea
  const flameM = (c: string) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false});
  const flameGeo = (() => { const g = lumpy(3, 0.25, 77); g.scale(0.22, 0.55, 0.22); g.translate(0, 0.45, 0); return g; })();
  function campfire(seed: number, power = 1) {
    const r = rng(seed);
    const g = new THREE.Group();
    for (let k = 0; k < 9; k++) { const a2 = (k / 9) * Math.PI * 2; const st = new THREE.Mesh(lumpy(1, 0.3, seed + k), stoneM); st.scale.setScalar(0.13 + r() * 0.05); st.position.set(Math.cos(a2) * 0.55, 0.06, Math.sin(a2) * 0.55); g.add(st); }
    for (let k = 0; k < 4; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 8), barkM); lg.rotation.set(Math.PI / 2 - 0.35, (k * Math.PI) / 2 + 0.3, 0); lg.position.y = 0.18; g.add(lg); }
    sh(g);
    const embers = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ff6a1a'})); embers.position.y = 0.03; g.add(embers);
    const flames = [['#ff5a10', 1.0], ['#ff9a2a', 0.8], ['#ffd25a', 0.55], ['#fff0b0', 0.3]].map(([c, s], i) => { const m = new THREE.Mesh(flameGeo, flameM(c as string)); m.scale.setScalar((s as number) * power); m.position.y = 0.08; m.renderOrder = 3 + i; g.add(m); return m; });
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: softDot, color: '#ff8a30', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false})); glow.scale.setScalar(2.6 * power); glow.position.y = 0.6; g.add(glow);
    const light = new THREE.PointLight('#ff8a3a', 0, 14 * power, 1.6); light.position.y = 0.9; g.add(light);
    const sparkM = new THREE.SpriteMaterial({map: softDot, color: '#ffc070', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true});
    const sparks = Array.from({length: 16}, () => { const s = new THREE.Sprite(sparkM); s.scale.setScalar(0.05); g.add(s); return {s, p: r() * 10, x: (r() - 0.5) * 0.5, z: (r() - 0.5) * 0.5, sp: 0.8 + r() * 0.8}; });
    const smokeM = new THREE.SpriteMaterial({map: smokeTex, color: '#55504a', transparent: true, depthWrite: false, opacity: 0.25});
    const smoke = Array.from({length: 6}, (_, i) => { const s = new THREE.Sprite(smokeM.clone()); g.add(s); return {s, p: i / 6}; });
    let lit = 1;
    function update(t: number, intensity = 1) {
      lit = intensity;
      g.visible = true;
      flames.forEach((m, i) => { const f = 1 + 0.18 * Math.sin(t * (9 + i * 3) + seed) + 0.1 * Math.sin(t * 23 + i); m.scale.set(f * (1 - i * 0.18) * power * lit, (1.0 + 0.25 * Math.sin(t * (7 + i * 2) + i)) * (1 - i * 0.15) * power * lit, f * (1 - i * 0.18) * power * lit); m.rotation.y = t * (0.7 + i * 0.4) + i; m.visible = lit > 0.05; });
      light.intensity = (14 + 4 * Math.sin(t * 11 + seed) + 2.5 * Math.sin(t * 27)) * power * lit;
      (glow.material as THREE.SpriteMaterial).opacity = 0.5 * lit;
      sparks.forEach((k) => { const u = (t * k.sp * 0.6 + k.p) % 1; k.s.position.set(k.x + Math.sin(t * 3 + k.p) * 0.15 * u, 0.3 + u * 2.2 * power, k.z + Math.cos(t * 2.4 + k.p) * 0.15 * u); k.s.material.opacity = (1 - u) * lit; k.s.visible = lit > 0.05; });
      smoke.forEach((k) => { const u = (t * 0.18 + k.p) % 1; k.s.position.set(Math.sin(t * 0.3 + k.p * 6) * 0.3 * u + u * 0.6, 1.0 + u * 4.5, 0); k.s.scale.setScalar(0.6 + u * 2.2); (k.s.material as THREE.SpriteMaterial).opacity = 0.22 * Math.sin(u * Math.PI); });
    }
    return {g, update, light};
  }
  // banderas de época: Austria (amarilla con águila negra estilizada) y otomana (roja con media luna)
  const flagMat = (draw: (x: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas'); c.width = 384; c.height = 256; const x = c.getContext('2d')!; draw(x);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({map: t, side: THREE.DoubleSide, roughness: 0.8});
    m.onBeforeCompile = (s) => {
      s.uniforms.uW = uW;
      s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float f = uv.x; float w = sin(f * 7.0 - uW * 6.0) * 0.22 + sin(f * 13.0 - uW * 9.0 + uv.y * 3.0) * 0.07;
        transformed.z += w * f; transformed.y -= f * f * 0.15;`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = normalize(vec3(-cos(uv.x * 7.0 - uW * 6.0) * 0.5 * uv.x, 0.0, 1.0));`);
    };
    return m;
  };
  const austria = flagMat((x) => {
    x.fillStyle = '#f2c230'; x.fillRect(0, 0, 384, 256);
    x.fillStyle = '#1a1a1a'; for (let i = 0; i < 24; i++) { const k = i * 32; x.beginPath(); x.moveTo(k, 0); x.lineTo(k + 16, 14); x.lineTo(k + 32, 0); x.fill(); x.beginPath(); x.moveTo(k, 256); x.lineTo(k + 16, 242); x.lineTo(k + 32, 256); x.fill(); }
    x.save(); x.translate(192, 132); x.fillStyle = '#151515';
    x.beginPath(); x.ellipse(0, 10, 34, 46, 0, 0, Math.PI * 2); x.fill();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 20, -10); x.quadraticCurveTo(s * 95, -70, s * 110, 0); x.quadraticCurveTo(s * 80, 10, s * 70, 40); x.quadraticCurveTo(s * 50, 20, s * 25, 30); x.fill();
      x.beginPath(); x.arc(s * 22, -48, 15, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(s * 34, -50); x.lineTo(s * 50, -44); x.lineTo(s * 34, -40); x.fill(); }
    x.beginPath(); x.moveTo(-26, 50); x.lineTo(0, 92); x.lineTo(26, 50); x.fill();
    x.restore();
  });
  const ottoman = flagMat((x) => {
    x.fillStyle = '#b5221e'; x.fillRect(0, 0, 384, 256);
    x.fillStyle = '#f4efe2'; x.beginPath(); x.arc(170, 128, 62, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#b5221e'; x.beginPath(); x.arc(190, 128, 52, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#f4efe2'; x.beginPath(); for (let i = 0; i < 10; i++) { const a2 = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 11 : 28; x.lineTo(258 + Math.cos(a2) * rr, 128 + Math.sin(a2) * rr); } x.fill();
  });
  const poleM = new THREE.MeshStandardMaterial({color: '#5a4030', roughness: 0.7});
  function flag(kind: 'austria' | 'ottoman', h = 4.2, w = 1.6) {
    const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, h, 8), poleM); p.position.y = h / 2; g.add(p);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), new THREE.MeshStandardMaterial({color: '#d4a23a', metalness: 0.8, roughness: 0.3})); tip.position.y = h + 0.09; g.add(tip);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.66, 30, 12).translate(w / 2, 0, 0), kind === 'austria' ? austria : ottoman); fl.position.set(0.03, h - w * 0.36, 0); g.add(fl);
    return sh(g);
  }
  // objetos tirados en el campo vacío: gorros y mosquetes
  function dropped(kind: 'hat' | 'musket') {
    const g = new THREE.Group();
    if (kind === 'hat') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.44), new THREE.MeshStandardMaterial({color: '#1d1d22', roughness: 0.6})); m.rotation.x = Math.PI - 0.3; m.position.y = 0.2; g.add(m); }
    else { const s = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.2), darkWood); s.position.y = 0.04; g.add(s); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 8).rotateX(Math.PI / 2), iron); b.position.set(0, 0.08, 0.3); g.add(b); }
    return sh(g);
  }
  return {barrel, crate, cart, tent, campfire, flag, dropped, wheel};
}

// ---- ejército lejano: cientos de soldaditos simples marchando (para "cien mil") ----
export function buildArmy(n: number, place: (i: number) => {lane: number; z: number}, xAt: (z: number) => number) {
  const body = new THREE.CylinderGeometry(0.2, 0.3, 0.9, 8).translate(0, 0.55, 0);
  const head = new THREE.SphereGeometry(0.3, 10, 8).translate(0, 1.3, 0);
  const hat = new THREE.SphereGeometry(0.31, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45).translate(0, 1.33, 0);
  const gun = new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4).translate(0, 1.0, -0.2).rotateX(0.2);
  const ms = [new THREE.MeshStandardMaterial({color: '#ebe6d8', roughness: 0.8}), new THREE.MeshStandardMaterial({color: '#f4f1ea', roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.1}), new THREE.MeshStandardMaterial({color: '#1d1d22', roughness: 0.6}), new THREE.MeshStandardMaterial({color: '#3a3030'})];
  const meshes = [body, head, hat, gun].map((geo, i) => { const m = new THREE.InstancedMesh(geo, ms[i], n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m; });
  const g = new THREE.Group(); meshes.forEach((m) => g.add(m));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  function update(t: number, speed: number, yaw: (z: number) => number) {
    for (let i = 0; i < n; i++) {
      const b = place(i), z = b.z + t * speed, ph = t * 9.4 + i * 1.7;
      p.set(xAt(z) + b.lane, Math.abs(Math.sin(ph * 0.5)) * 0.06, z);
      q.setFromEuler(e.set(0, yaw(z) + Math.sin(ph * 0.5) * 0.05, Math.sin(ph * 0.5) * 0.06));
      m4.compose(p, q, s);
      meshes.forEach((m) => m.setMatrixAt(i, m4));
    }
    meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }
  return {g, update};
}

// ---- cielo de atardecer / noche (cúpula con degradé, sol o luna, estrellas) ----
export function buildSky() {
  const u = {
    uHor: {value: new THREE.Color('#f0a060')}, uZen: {value: new THREE.Color('#2a3c70')}, uMid: {value: new THREE.Color('#c07a80')},
    uSun: {value: new THREE.Vector3(0, 0.1, -1)}, uSunCol: {value: new THREE.Color('#ffd0a0')}, uSunSize: {value: 0.02}, uStars: {value: 0}, uGlow: {value: 1},
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uHor, uZen, uMid, uSunCol, uSun; uniform float uSunSize, uStars, uGlow; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vD); float e = max(d.y, 0.0);
        vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.18, e)); c = mix(c, uZen, smoothstep(0.12, 0.7, e));
        if (d.y < 0.0) c = uHor * 0.85;
        float sd = max(dot(d, normalize(uSun)), 0.0);
        c += uSunCol * (pow(sd, 8.0) * 0.35 * uGlow + pow(sd, 64.0) * 0.6 * uGlow);
        c = mix(c, uSunCol * 1.6, smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.7, sd));
        if (uStars > 0.0) { vec3 q = floor(d * 380.0); float s = h(q); float tw = step(0.9975, s) * smoothstep(0.02, 0.3, e); c += vec3(tw) * uStars * (0.5 + 0.5 * h(q + 1.0)); }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), m);
  mesh.renderOrder = -10; mesh.frustumCulled = false;
  return {mesh, u};
}

// ---- fogonazos de mosquete con humo (eventos con tiempo y lugar) ----
export type Shot = {t: number; pos: THREE.Vector3; dir: THREE.Vector3; big?: number; kind?: 'gun' | 'photo' | 'puff'};
export function buildShots(maxLights = 3) {
  const g = new THREE.Group();
  const flashM = new THREE.SpriteMaterial({map: softDot, color: '#ffe2a0', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true});
  const coreM = new THREE.MeshBasicMaterial({color: '#fff4c8', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false});
  const coneGeo = new THREE.ConeGeometry(0.12, 0.7, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.35);
  const N = 24;
  const flashes = Array.from({length: N}, () => { const s = new THREE.Sprite(flashM.clone()); const c = new THREE.Mesh(coneGeo, coreM.clone()); g.add(s, c); return {s, c}; });
  const puffs = Array.from({length: N * 5}, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: smokeTex, color: '#cfcac2', transparent: true, depthWrite: false})); g.add(s); return s; });
  const lights = Array.from({length: maxLights}, () => { const l = new THREE.PointLight('#ffc070', 0, 18, 1.5); g.add(l); return l; });
  function update(t: number, shots: Shot[], dark: number) {
    flashes.forEach((f) => { f.s.visible = false; f.c.visible = false; });
    puffs.forEach((p) => (p.visible = false));
    lights.forEach((l) => (l.intensity = 0));
    let fi = 0, pi = 0, li = 0;
    const live = shots.filter((s) => t >= s.t && t < s.t + 3.5).sort((a, b) => b.t - a.t);
    for (const s of live) {
      const d = t - s.t, big = s.big ?? 1;
      const kind = s.kind ?? 'gun';
      if (d < 0.1 && fi < N && kind !== 'puff') {
        const f = flashes[fi++], k = 1 - d / 0.1;
        f.s.visible = true; f.s.position.copy(s.pos).addScaledVector(s.dir, 0.25); f.s.scale.setScalar((1.2 + 1.4 * k) * big); (f.s.material as THREE.SpriteMaterial).opacity = k;
        if (kind === 'photo') { (f.s.material as THREE.SpriteMaterial).color.set('#ffffff'); f.s.scale.multiplyScalar(1.6); } else (f.s.material as THREE.SpriteMaterial).color.set('#ffe2a0');
        if (kind === 'gun') f.c.visible = true; f.c.position.copy(s.pos); f.c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), s.dir); f.c.scale.set(big * (0.8 + k), big * (0.8 + k), big * (0.6 + 1.2 * k)); (f.c.material as THREE.MeshBasicMaterial).opacity = k;
        if (li < lights.length) { const l = lights[li++]; l.position.copy(s.pos); l.color.set(kind === 'photo' ? '#ffffff' : '#ffc070'); l.intensity = (kind === 'photo' ? 140 : 60) * k * big * (0.4 + dark); }
      }
      for (let j = 0; j < 5 && pi < puffs.length; j++) {
        const p = puffs[pi++], u = Math.min(1, d / 3.5), gr = 1 - Math.exp(-d * 3.5);
        p.visible = true;
        p.position.copy(s.pos).addScaledVector(s.dir, (0.3 + j * 0.25) * gr * 1.6).add(new THREE.Vector3(Math.sin(j * 2.1) * 0.2 * gr, 0.15 * j * gr + d * 0.25, Math.cos(j * 1.7) * 0.2 * gr));
        p.scale.setScalar((0.35 + j * 0.12 + gr * 1.1) * big);
        (p.material as THREE.SpriteMaterial).opacity = 0.55 * (1 - u) * Math.min(1, d / 0.05);
        (p.material as THREE.SpriteMaterial).color.set(kind === 'puff' && !dark ? '#c9c3b8' : dark > 0.5 ? '#8e8a86' : '#d8d4cc');
      }
    }
  }
  return {g, update};
}
