import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Assets, TexSet} from './assets';
import {EXP, TANK} from './timeline';

// Mundo REALISTA (como la referencia): solo el personaje es de dibujo. Paso fronterizo en el campo, otoño, tarde dorada.
// Todo lo que se mueve en el mundo depende del reloj del mundo W (se congela, va atrás, etc.).
export function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const roadX = (z: number) => 0.3 + 0.9 * Math.sin(z * 0.045 + 0.3);
export const ROAD_W = 3.4;
export const uW = {value: 0};

export function pbr(ts: TexSet, repeat: [number, number], extra: THREE.MeshStandardMaterialParameters = {}) {
  const c = (t: THREE.Texture) => { const k = t.clone(); k.repeat.set(repeat[0], repeat[1]); k.needsUpdate = true; return k; };
  const arm = c(ts.arm);
  return new THREE.MeshStandardMaterial({map: c(ts.map), normalMap: c(ts.normalMap), aoMap: arm, roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 0, ...extra});
}
// relieve de ruido para rocas, nubes de hojas y humo
export function lumpy(detail: number, amp: number, seed: number) {
  // se unen los vértices para que las normales salgan suaves (si no, se ve facetado)
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, detail).deleteAttribute('normal').deleteAttribute('uv'));
  const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  const s = seed * 1.7;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 3.1 + s) * Math.sin(v.y * 2.7 + s * 1.3) * Math.sin(v.z * 3.3 + s * 0.7) + 0.5 * Math.sin(v.x * 7.3 + v.z * 5.1 + s) * Math.sin(v.y * 6.1 + s);
    v.multiplyScalar(1 + amp * n); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const stripeTex = (a: string, b: string, n: number, vertical = false) => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; if (vertical) g.fillRect(0, (i * 256) / n, 256, 256 / n + 1); else g.fillRect((i * 256) / n, 0, 256 / n + 1, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

// old = mundo de época (sin tanque, barrera, caseta, postes ni banderas modernas); clear = claros sin árboles [x, z, radio]
export function buildWorld(a: Assets, opts: {old?: boolean; clear?: [number, number, number][]; dry?: boolean; gaps?: [number, number, number][]} = {}) {
  const old = !!opts.old, clear = opts.clear ?? [];
  const inClear = (x: number, z: number) => clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr);
  const g = new THREE.Group();
  const r = rng(21);
  const T = a.tex;
  const shadow = (m: THREE.Object3D, cast = true) => { m.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = cast; o.receiveShadow = true; } }); return m; };
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // ---------- terreno: pasto con textura real, ondulado lejos ----------
  const ground = new THREE.PlaneGeometry(500, 500, 200, 200).rotateX(-Math.PI / 2);
  { const p = ground.attributes.position as THREE.BufferAttribute;
    const col: number[] = []; const cA = new THREE.Color('#ffffff'), cB = new THREE.Color('#d9e6a6'), cC = new THREE.Color('#c8b98a'), tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z + 10);
      const n = Math.sin(x * 0.05) * Math.cos(z * 0.04) + 0.5 * Math.sin(x * 0.11 + z * 0.07);
      p.setY(i, Math.max(0, d - 35) * 0.08 * (1 + n * 0.8));
      const k = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.cos(z * 0.17) * 2.3);
      tmp.copy(cA).lerp(cB, k * 0.5).lerp(cC, Math.max(0, -n) * 0.35); col.push(tmp.r, tmp.g, tmp.b);
    }
    ground.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ground.computeVertexNormals();
    ground.setAttribute('uv1', ground.attributes.uv); }
  mesh(ground, pbr(T.leafy_grass, [140, 140], {vertexColors: true, color: '#b9d17a'}));

  // ---------- camino de grava con bordes de tierra ----------
  const ribbon = (w: number, y: number, mat: THREE.Material, uScale: number, z0 = -150, z1 = 40) => {
    const pts: number[] = [], uv: number[] = [], idx: number[] = []; const N = 240;
    for (let i = 0; i <= N; i++) {
      const z = z0 + (i / N) * (z1 - z0), x = roadX(z);
      pts.push(x - w / 2, y, z, x + w / 2, y, z); uv.push(0, z / uScale, 1, z / uScale);
      if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('uv1', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    return mesh(geo, mat);
  };
  // borde: tierra con canto suave (alpha en degradé)
  const edge = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 4; const x = c.getContext('2d')!; const gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.18, '#fff'); gr.addColorStop(0.82, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 4); return new THREE.CanvasTexture(c); })();
  const dirtM = pbr(T.stony_dirt_path, [2, 1], {alphaMap: edge, transparent: true, depthWrite: false, color: '#cbb59a', polygonOffset: true, polygonOffsetFactor: -1});
  dirtM.alphaMap!.repeat.set(1, 1);
  ribbon(ROAD_W + 1.6, 0.012, dirtM, 4).renderOrder = 1;
  const roadM = pbr(T.grass_path_2, [1.4, 1], {alphaMap: edge, transparent: true, depthWrite: false, color: '#e8dccb', polygonOffset: true, polygonOffsetFactor: -2});
  ribbon(ROAD_W, 0.02, roadM, 4).renderOrder = 2;
  // charcos que reflejan el cielo
  const puddleM = new THREE.MeshStandardMaterial({color: '#2a2a2a', metalness: 1, roughness: 0.06, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -4});
  if (!opts.dry) for (const [z, ox, s] of [[-7.5, 0.6, 1.0], [-13, -0.7, 1.4], [-22, 0.3, 1.8], [3.5, -0.8, 0.8], [-32, 0.8, 1.6]] as [number, number, number][]) {
    const p = mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), puddleM, roadX(z) + ox, 0.03, z);
    p.scale.set(s * 0.8, 1, s * 0.45); p.rotation.y = r(); p.castShadow = false; p.renderOrder = 3;
  }
  const offRoad = (x: number, z: number, m = 0.3) => Math.abs(x - roadX(z)) > ROAD_W / 2 + m;

  // ---------- pasto: hojas sueltas que se mecen con el viento del mundo ----------
  const blade = (() => {
    const geo = new THREE.BufferGeometry(); const pts: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [];
    const S = 4;
    for (let i = 0; i <= S; i++) { const f = i / S, w = 0.035 * (1 - f * 0.92), y = f, bend = f * f * 0.25;
      pts.push(-w, y, bend, w, y, bend); const c = 0.35 + 0.65 * f; col.push(c, c, c, c, c, c); nor.push(0, 0.6, 0.8, 0, 0.6, 0.8);
      if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    return geo;
  })();
  const grassM = new THREE.MeshStandardMaterial({vertexColors: true, side: THREE.DoubleSide, roughness: 0.85});
  grassM.onBeforeCompile = (s) => {
    s.uniforms.uW = uW;
    s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
      float sway = sin(uW * 1.7 + ip.x * 0.35 + ip.z * 0.27) * 0.5 + sin(uW * 3.1 + ip.x * 0.9) * 0.2;
      transformed.z += sway * position.y * position.y * 0.35; transformed.x += sway * position.y * position.y * 0.15;`);
  };
  const NG = 42000;
  const grass = new THREE.InstancedMesh(blade, grassM, NG);
  const gc = ['#6f9a2e', '#8fae3a', '#a7b94a', '#5f8a2a', '#b9b257', '#7fa236'].map((c) => new THREE.Color(c));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3();
  for (let i = 0; i < NG;) {
    const x = (r() - 0.5) * 34, z = -26 + r() * 34;
    if (!offRoad(x, z, -0.1)) continue;
    const nearRoad = Math.abs(x - roadX(z)) - ROAD_W / 2;
    if (nearRoad > 5 && r() < 0.35) continue;
    const h = (0.22 + r() * 0.35) * (nearRoad < 0.6 ? 0.6 : 1);
    m4.compose(sv.set(x, 0, z), q.setFromEuler(e.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3)), new THREE.Vector3(1, h, 1));
    grass.setMatrixAt(i, m4); grass.setColorAt(i, gc[Math.floor(r() * gc.length)]); i++;
  }
  grass.receiveShadow = true; grass.castShadow = false; g.add(grass);

  // ---------- árboles de otoño (copas abultadas con hojas) y pinos ----------
  const leafN = a.tex.knitted_fleece.normalMap; // relieve fino
  const clumpGeos = [lumpy(4, 0.18, 1), lumpy(4, 0.22, 2), lumpy(3, 0.2, 3)];
  const leafM = new THREE.MeshStandardMaterial({roughness: 0.8});
  // copas: puntitos de hojas (ruido en el color) para que no se vean lisas
  leafM.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position * 9.0;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;\nfloat hh(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898,78.233,37.719))) * 43758.5453); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lf = hh(vLp) * 0.6 + hh(vLp * 2.3) * 0.4; diffuseColor.rgb *= 0.72 + 0.5 * lf;');
  };
  void leafN;
  const autumn = ['#d9661c', '#e88a24', '#f0b02e', '#c9481a', '#e0a23a', '#b8521c', '#f2c443'].map((c) => new THREE.Color(c));
  const clumps: {geo: number; m: THREE.Matrix4; c: THREE.Color}[] = [];
  const barkM = pbr(T.bark_brown_02, [1, 3], {color: '#8a7a6a'});
  const trunks: THREE.Mesh[] = [];
  const addTree = (x: number, z: number, h: number, kind: 'autumn' | 'round') => {
    const tr = mesh(new THREE.CylinderGeometry(0.12 * h / 6, 0.22 * h / 6, h * 0.62, 10), barkM, x, h * 0.31, z); trunks.push(tr);
    for (let b = 0; b < 3; b++) { const br = mesh(new THREE.CylinderGeometry(0.05, 0.09, h * 0.3, 6), barkM, x, h * 0.55, z); br.rotation.set(0.7, b * 2.1 + r(), 0, 'YXZ'); br.position.add(new THREE.Vector3(Math.sin(b * 2.1) * 0.3, 0, Math.cos(b * 2.1) * 0.3)); }
    const n = kind === 'autumn' ? 22 + Math.floor(r() * 10) : 14;
    const R = h * 0.33;
    for (let i = 0; i < n; i++) {
      const u = r() * Math.PI * 2, v = Math.acos(1 - r() * 1.6), rr = R * (0.45 + r() * 0.55);
      const p = new THREE.Vector3(x + Math.sin(v) * Math.cos(u) * rr, h * 0.7 + Math.cos(v) * rr * 0.75, z + Math.sin(v) * Math.sin(u) * rr);
      const s = R * (0.38 + r() * 0.3);
      const c = autumn[Math.floor(r() * autumn.length)].clone().multiplyScalar(0.75 + 0.35 * (p.y - h * 0.4) / (h * 0.6));
      clumps.push({geo: Math.floor(r() * 3), m: new THREE.Matrix4().compose(p, q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3)).clone(), new THREE.Vector3(s, s * 0.85, s)), c});
    }
  };
  const pines: THREE.Matrix4[] = [];
  const addPine = (x: number, z: number, h: number) => {
    mesh(new THREE.CylinderGeometry(0.08, 0.16, h * 0.4, 8), barkM, x, h * 0.2, z);
    for (let k = 0; k < 5; k++) { const f = k / 5; pines.push(new THREE.Matrix4().compose(new THREE.Vector3(x, h * (0.25 + f * 0.62), z), q.setFromEuler(e.set(0, r() * 6, 0)).clone(), new THREE.Vector3(h * 0.23 * (1 - f * 0.75), h * 0.24, h * 0.23 * (1 - f * 0.75)))); }
  };
  // filas a los lados del camino (dejan libre el centro para ver el fondo)
  for (let i = 0; i < 70; i++) {
    const side = r() < 0.5 ? -1 : 1, z = -70 + r() * 75;
    const x = roadX(z) + side * (ROAD_W / 2 + 6 + r() * 18);
    if (Math.hypot(x - EXP.x, z - EXP.z) < 4 || Math.hypot(x - TANK.x, z - TANK.z) < 5) continue;
    if (z > -6 && Math.abs(x) < 11) continue;
    if (z > -30 && Math.abs(x - roadX(z)) < 8.5) continue;
    if (inClear(x, z)) continue;
    if (r() < 0.72) addTree(x, z, 6 + r() * 4, 'autumn'); else addPine(x, z, 8 + r() * 6);
  }
  // bosque lejano
  for (let i = 0; i < 160; i++) {
    const ang = -Math.PI * 0.98 + r() * Math.PI * 0.96, d = 55 + r() * 60;
    const x = Math.cos(ang) * d, z = Math.sin(ang) * d - 10;
    if (r() < 0.5) addPine(x, z, 10 + r() * 8); else addTree(x, z, 8 + r() * 5, 'round');
  }
  for (let k = 0; k < 3; k++) {
    const list = clumps.filter((c) => c.geo === k);
    const im = new THREE.InstancedMesh(clumpGeos[k], leafM, list.length);
    list.forEach((c, i) => { im.setMatrixAt(i, c.m); im.setColorAt(i, c.c); });
    im.castShadow = true; im.receiveShadow = true; g.add(im);
  }
  { const pineGeo = new THREE.ConeGeometry(1, 1, 9, 2); const pp = pineGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); if (y < 0.4) { pp.setX(i, pp.getX(i) * (1 + 0.15 * Math.sin(i * 7.1))); pp.setZ(i, pp.getZ(i) * (1 + 0.15 * Math.cos(i * 5.3))); } }
    pineGeo.computeVertexNormals();
    const im = new THREE.InstancedMesh(pineGeo, new THREE.MeshStandardMaterial({color: '#2e5233', roughness: 0.9, normalMap: leafM.normalMap}), pines.length);
    pines.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; g.add(im); }

  // ---------- tanque (detallado, metal con desgaste) ----------
  const tank = buildTank(a);
  tank.g.position.set(TANK.x, 0, TANK.z);
  tank.g.rotation.y = Math.atan2(EXP.x - TANK.x, EXP.z - TANK.z);
  if (!old) g.add(tank.g);
  const woodM = pbr(T.weathered_planks, [0.3, 3], {color: '#8b7a66'});
  const metalW = new THREE.MeshStandardMaterial({color: '#e9e6df', roughness: 0.5, metalness: 0.3});
  if (!old) {

  // ---------- barrera de paso (roja y blanca, levantada) ----------
  const bz = -9.5, bx = roadX(bz) - ROAD_W / 2 - 0.6;
  mesh(new RoundedBoxGeometry(0.35, 1.1, 0.35, 2, 0.04), new THREE.MeshStandardMaterial({color: '#3c3f44', roughness: 0.6, metalness: 0.5}), bx, 0.55, bz);
  const arm = new THREE.Group(); arm.position.set(bx, 1.0, bz); arm.rotation.z = -1.25; g.add(arm);
  const armTex = stripeTex('#d8261e', '#f4f1ea', 12); armTex.rotation = Math.PI / 2; armTex.center.set(0.5, 0.5);
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 7, 12).rotateZ(Math.PI / 2).translate(3.4, 0, 0), new THREE.MeshStandardMaterial({map: armTex, roughness: 0.45, metalness: 0.2}), 0, 0, 0, arm);
  mesh(new RoundedBoxGeometry(0.6, 0.35, 0.3, 2, 0.05), metalW, -0.35, 0, 0, arm);
  // ---------- caseta de guardia con poste a rayas ----------
  const hx = roadX(-11) + ROAD_W / 2 + 2.2, hz = -11;
  const planks = pbr(T.weathered_planks, [1.5, 1.5], {color: '#a89a8a'});
  mesh(new THREE.BoxGeometry(1.8, 2.3, 1.8), planks, hx, 1.15, hz);
  const roof = mesh(new THREE.ConeGeometry(1.6, 0.8, 4), new THREE.MeshStandardMaterial({color: '#4b3a2e', roughness: 0.8}), hx, 2.7, hz); roof.rotation.y = Math.PI / 4;
  mesh(new THREE.BoxGeometry(0.9, 0.7, 0.05), new THREE.MeshStandardMaterial({color: '#1c2530', roughness: 0.1, metalness: 0.8}), hx, 1.5, hz + 0.91);
  const postTex = stripeTex('#d8261e', '#f4f1ea', 10, true); postTex.repeat.set(1, 1);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 14), new THREE.MeshStandardMaterial({map: postTex, roughness: 0.5}), hx - 1.4, 1.2, hz + 1.2);
  // ---------- postes de telégrafo con cables ----------
  const insM = new THREE.MeshStandardMaterial({color: '#f2efe6', roughness: 0.3});
  const tops: THREE.Vector3[][] = [];
  for (let z = -130; z <= 20; z += 13) {
    const x = roadX(z) + ROAD_W / 2 + 4.2;
    mesh(new THREE.CylinderGeometry(0.11, 0.15, 8, 10), woodM, x, 4, z);
    mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), woodM, x, 7.4, z);
    const row: THREE.Vector3[] = [];
    for (const dx of [-0.65, 0, 0.65]) { mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8), insM, x + dx, 7.55, z); row.push(new THREE.Vector3(x + dx, 7.6, z)); }
    tops.push(row);
  }
  const cableM = new THREE.MeshStandardMaterial({color: '#1d1d1d', roughness: 0.6});
  for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k < 3; k++) {
    const p0 = tops[i][k], p1 = tops[i + 1][k];
    const pts = Array.from({length: 13}, (_, j) => { const f = j / 12; return p0.clone().lerp(p1, f).add(new THREE.Vector3(0, -0.6 * 4 * f * (1 - f), 0)); });
    const c = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 4), cableM); c.castShadow = false;
  }
  // ---------- banderas que ondean (diseño propio) ----------
  const flagTex = (() => { const c = document.createElement('canvas'); c.width = 384; c.height = 240; const x = c.getContext('2d')!;
    x.fillStyle = '#1f4fa8'; x.fillRect(0, 0, 384, 80); x.fillStyle = '#f4f1ea'; x.fillRect(0, 80, 384, 80); x.fillStyle = '#e8731f'; x.fillRect(0, 160, 384, 80);
    x.fillStyle = '#f2c84a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a2 = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 22 : 52; x.lineTo(110 + Math.cos(a2) * rr, 120 + Math.sin(a2) * rr); } x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const flagM = new THREE.MeshStandardMaterial({map: flagTex, side: THREE.DoubleSide, roughness: 0.75});
  flagM.onBeforeCompile = (s) => {
    s.uniforms.uW = uW;
    s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float f = uv.x; float w = sin(f * 7.0 - uW * 6.0) * 0.22 + sin(f * 13.0 - uW * 9.0 + uv.y * 3.0) * 0.07;
      transformed.z += w * f; transformed.y -= f * f * 0.15;`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      objectNormal = normalize(vec3(-cos(uv.x * 7.0 - uW * 6.0) * 0.5 * uv.x, 0.0, 1.0));`);
  };
  for (const [fx, fz, ry] of [[roadX(-14) - ROAD_W / 2 - 2.5, -14, 0.3], [roadX(-19) + ROAD_W / 2 + 3, -19, -0.4]] as [number, number, number][]) {
    mesh(new THREE.CylinderGeometry(0.05, 0.06, 7, 10), metalW, fx, 3.5, fz);
    const fl = mesh(new THREE.PlaneGeometry(2.6, 1.6, 30, 12).translate(1.3, 0, 0), flagM, fx + 0.05, 6.1, fz); fl.rotation.y = ry; fl.castShadow = true;
  }
  }
  // ---------- cerca de madera y rocas ----------
  for (let z = -40; z < -4; z += 2.2) {
    const x = roadX(z) - ROAD_W / 2 - 1.6;
    if ((opts.gaps ?? []).some(([cx, cz, cr]) => Math.hypot(x - cx, z + 1.1 - cz) < cr)) continue;
    mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), woodM, x, 0.55, z);
    for (const y of [0.45, 0.9]) mesh(new THREE.BoxGeometry(0.06, 0.1, 2.25), woodM, x, y, z + 1.1);
  }
  const rockM = pbr(T.stony_dirt_path, [1, 1], {color: '#9a948c'});
  for (let i = 0; i < 26; i++) {
    const z = -30 + r() * 34, side = r() < 0.5 ? -1 : 1, x = roadX(z) + side * (ROAD_W / 2 + 0.4 + r() * 6);
    if (z > -3 && Math.abs(x) < 3) continue;
    const s = 0.12 + r() ** 2 * 0.55;
    const m = mesh(lumpy(2, 0.25, i), rockM, x, s * 0.3, z); m.scale.set(s * 1.3, s * 0.7, s);
  }
  // ---------- hojas que caen (se congelan con el mundo) ----------
  const NL = 450;
  const leafGeo = new THREE.CircleGeometry(0.035, 6).scale(1.5, 0.8, 1);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({side: THREE.DoubleSide, roughness: 0.7}), NL);
  const lc = ['#f2c12e', '#e89a24', '#f5d34a', '#d9661c', '#c9a227'].map((c) => new THREE.Color(c));
  const leafSeeds = Array.from({length: NL}, (_, i) => { leaves.setColorAt(i, lc[i % lc.length]); return {x: -6 + r() * 12, y: r() * 7, z: -12 + r() * 16, p: r() * 10, s: 0.25 + r() * 0.35}; });
  leaves.castShadow = false; g.add(leaves);

  let lcx = 0, lcz = 0;
  function update(W: number, cx = 0, cz = 0) {
    uW.value = W; lcx = cx; lcz = cz;
    tank.update(W);
    leafSeeds.forEach((s, i) => {
      const y = (((s.y - s.s * W) % 7) + 7) % 7 + 0.05;
      e.set(s.p + W * 2.6, s.p * 2 + W * 1.7, Math.sin(W * 2.2 + s.p) * 1.5);
      m4.compose(sv.set(lcx + s.x + 0.5 * Math.sin(W * 1.1 + s.p) + W * 0.15, y, lcz + s.z + 0.35 * Math.cos(W * 0.9 + s.p)), q.setFromEuler(e), new THREE.Vector3(1, 1, 1));
      leaves.setMatrixAt(i, m4);
    });
    leaves.instanceMatrix.needsUpdate = true;
  }
  return {g, update, tank, leaves, grassM: grassM, leafM};
}

// Tanque hecho con piezas: casco con bordes redondeados, orugas, ruedas, torreta, cañón con freno de boca, escotilla, antena, cajas.
export function buildTank(a: Assets) {
  const g = new THREE.Group();
  const steel = pbr(a.tex.green_metal_rust, [1.5, 1.5], {color: '#8a9080', metalness: 0.35, roughness: 0.8});
  const dark = pbr(a.tex.rusty_painted_metal, [2, 1], {color: '#3a3a3a', metalness: 0.5});
  const rubber = new THREE.MeshStandardMaterial({color: '#262626', roughness: 0.9});
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(0.75, 1.05, 6.6, 3, 0.45), dark, s * 1.55, 0.55, 0);
    for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(0.4, 0.4, 0.22, 18).rotateZ(Math.PI / 2), steel, s * 1.95, 0.5, -2.5 + i * 0.83);
    add(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 12).rotateZ(Math.PI / 2), dark, s * 1.95, 0.75, 3.05);
    add(new THREE.BoxGeometry(0.95, 0.06, 6.8), steel, s * 1.55, 1.12, 0); // guardabarros
    for (let i = 0; i < 3; i++) add(new RoundedBoxGeometry(0.4, 0.35, 0.55, 2, 0.04), steel, s * 1.55, 1.32, -2.2 + i * 0.7); // cajas
  }
  add(new RoundedBoxGeometry(2.7, 1.1, 6.2, 3, 0.1), steel, 0, 1.0, 0);
  const glacis = add(new RoundedBoxGeometry(2.7, 0.1, 1.6, 2, 0.04), steel, 0, 1.25, 3.35); glacis.rotation.x = 0.55;
  add(new RoundedBoxGeometry(3.4, 0.45, 5.4, 3, 0.12), steel, 0, 1.6, -0.2);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({color: '#fff6d8', emissive: '#4a4030', roughness: 0.2}), s * 1.0, 1.45, 3.75);
  const turret = new THREE.Group(); turret.position.set(0, 1.85, -0.4); g.add(turret);
  add(new THREE.CylinderGeometry(1.35, 1.5, 0.3, 28), steel, 0, 0.05, 0, turret);
  add(new RoundedBoxGeometry(2.4, 0.75, 2.8, 3, 0.25), steel, 0, 0.45, 0.1, turret);
  add(new THREE.CylinderGeometry(0.4, 0.45, 0.25, 18), steel, 0.6, 0.95, -0.4, turret); // escotilla
  add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 18), dark, 0.6, 1.1, -0.4, turret);
  add(new THREE.CylinderGeometry(0.015, 0.02, 2.4, 6), dark, -0.8, 1.9, -1.0, turret); // antena
  const gun = new THREE.Group(); gun.position.set(0, 0.45, 1.5); turret.add(gun);
  add(new RoundedBoxGeometry(0.9, 0.6, 0.5, 2, 0.12), steel, 0, 0, 0, gun);
  add(new THREE.CylinderGeometry(0.12, 0.15, 3.6, 16).rotateX(Math.PI / 2).translate(0, 0, 1.9), steel, 0, 0, 0, gun);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.45, 16).rotateX(Math.PI / 2), dark, 0, 0, 3.75, gun);
  function update(W: number) {
    const ft = W - 0.95;
    const recoil = ft > 0 ? Math.exp(-ft * 6) * Math.min(1, ft / 0.04) : 0;
    gun.position.z = 1.5 - 0.45 * recoil;
    g.rotation.x = -0.03 * recoil;
  }
  return {g, gun, update};
}
