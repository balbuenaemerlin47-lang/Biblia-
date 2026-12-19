import * as THREE from 'three';
import type {Assets} from '../assets';
import {lumpy, pbr, rng} from '../world';
import {softDot} from './props';
// Utilería de 1904: automóvil, perros, manzano, meta, cámara de fuelle, puesto de agua, público y polvo.

const sh = <T extends THREE.Object3D>(o: T) => { o.traverse((c) => { if ((c as THREE.Mesh).isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const M = (color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.7, ...extra});
const outline = (_w: number) => new THREE.MeshBasicMaterial({color: '#111', side: THREE.BackSide});
// contorno negro como el de los personajes (malla agrandada por la normal, caras de atrás)
const olMat = (w: number) => { const m = outline(w); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${w.toFixed(4)};`); }; return m; };
const withOl = (m: THREE.Mesh, w = 0.012) => { m.add(new THREE.Mesh(m.geometry, olMat(w))); return m; };

export function buildProps1904(a: Assets) {
  const T = a.tex;
  const wood = pbr(T.weathered_planks, [1, 1], {color: '#a07a56'});
  const darkWood = pbr(T.weathered_planks, [0.5, 2], {color: '#5e4636'});
  const brass = M('#d9a43a', {metalness: 0.85, roughness: 0.28});
  const iron = M('#2a2b2e', {metalness: 0.7, roughness: 0.4});
  const rubber = M('#1a1a1a', {roughness: 0.9});
  const leather = M('#3a2418', {roughness: 0.55});

  // ---- automóvil de 1904: carrocería abierta roja, asientos de cuero, faros de latón, ruedas de rayos ----
  function car(color = '#9e1f1f') {
    const g = new THREE.Group();
    const paint = M(color, {roughness: 0.32, metalness: 0.25});
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ol = 0.014) => { const k = withOl(new THREE.Mesh(geo, m), ol); k.position.set(x, y, z); g.add(k); return k; };
    add(new THREE.BoxGeometry(1.3, 0.12, 3.1), darkWood, 0, 0.55, 0, 0.01);               // chasis
    add(new THREE.BoxGeometry(1.2, 0.55, 1.05), paint, 0, 0.92, 1.0);                     // capó
    add(new THREE.BoxGeometry(1.3, 0.62, 1.9), paint, 0, 0.92, -0.45);                     // cuerpo
    const seat = new THREE.BoxGeometry(1.1, 0.18, 0.62);
    add(seat, leather, 0, 1.18, -0.05, 0.01); add(seat, leather, 0, 1.24, -0.95, 0.01);  // asientos delante y detrás
    add(new THREE.BoxGeometry(1.1, 0.5, 0.14), leather, 0, 1.45, -0.42, 0.01);            // respaldo delantero
    add(new THREE.BoxGeometry(1.2, 0.6, 0.16), leather, 0, 1.52, -1.32, 0.01);            // respaldo trasero
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8).rotateX(-0.5), iron, 0.28, 1.4, 0.38, 0.006); // columna del volante
    add(new THREE.TorusGeometry(0.17, 0.02, 8, 24).rotateX(-0.5 + Math.PI / 2), M('#2a1a10'), 0.28, 1.64, 0.25, 0.006);
    add(new THREE.BoxGeometry(1.0, 0.36, 0.08), brass, 0, 0.98, 1.55, 0.008);            // radiador
    for (const s of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 14).rotateX(Math.PI / 2), brass, s * 0.5, 1.15, 1.62, 0.008); // faros
      const fender = new THREE.TorusGeometry(0.46, 0.06, 6, 20, Math.PI); fender.rotateY(Math.PI / 2);
      add(fender, M('#151515', {roughness: 0.4}), s * 0.72, 0.5, 1.05, 0.008); add(fender, M('#151515', {roughness: 0.4}), s * 0.72, 0.5, -1.05, 0.008);
    }
    add(new THREE.CylinderGeometry(0.05, 0.08, 0.35, 10).rotateZ(0.2), brass, 0.72, 1.4, 0.5, 0.006); // bocina
    const wheels: THREE.Object3D[] = [];
    for (const [x, z] of [[-0.72, 1.05], [0.72, 1.05], [-0.72, -1.05], [0.72, -1.05]]) {
      const w = new THREE.Group();
      w.add(withOl(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.06, 10, 32), rubber), 0.008));
      w.add(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 6, 28), darkWood));
      for (let k = 0; k < 12; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.66, 5), darkWood); s.rotation.z = (k * Math.PI) / 12; w.add(s); }
      w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 12).rotateX(Math.PI / 2), brass));
      const pivot = new THREE.Group(); pivot.position.set(x, 0.46, z); pivot.rotation.y = Math.PI / 2; pivot.add(w); g.add(pivot);
      wheels.push(w);
    }
    sh(g);
    return {g, wheels};
  }

  // ---- perro de patas largas: cuerpo, cabeza con hocico, orejas, cola; galope procedural ----
  function dog(color = '#8a6a48', dark = '#4a3424') {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const fur = M(color, {roughness: 0.9}), furD = M(dark, {roughness: 0.9});
    const k = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], parent: THREE.Object3D = body, r?: [number, number, number]) => { const x = withOl(new THREE.Mesh(geo, m), 0.01); x.position.set(...p); if (r) x.rotation.set(...r); parent.add(x); return x; };
    k(new THREE.CapsuleGeometry(0.17, 0.5, 6, 12).rotateX(Math.PI / 2), fur, [0, 0.62, 0]);
    const head = new THREE.Group(); head.position.set(0, 0.84, 0.42); body.add(head);
    k(new THREE.SphereGeometry(0.16, 16, 12), fur, [0, 0, 0], head);
    k(new THREE.CapsuleGeometry(0.075, 0.14, 4, 10).rotateX(Math.PI / 2), fur, [0, -0.04, 0.16], head);
    k(new THREE.SphereGeometry(0.035, 8, 6), M('#111'), [0, -0.02, 0.3], head);
    for (const s of [-1, 1]) {
      k(new THREE.SphereGeometry(0.025, 8, 6), M('#111'), [s * 0.07, 0.05, 0.13], head);
      const ear = new THREE.ConeGeometry(0.06, 0.15, 6); k(ear, furD, [s * 0.09, 0.15, -0.02], head, [0, 0, s * -0.3]);
    }
    const mouth = k(new THREE.BoxGeometry(0.1, 0.02, 0.1), M('#7a1e2a'), [0, -0.11, 0.18], head);
    const tail = new THREE.Group(); tail.position.set(0, 0.7, -0.4); body.add(tail);
    k(new THREE.CapsuleGeometry(0.03, 0.28, 4, 8), furD, [0, 0.14, 0], tail);
    const legs: THREE.Group[] = [];
    for (const [x, z] of [[-0.1, 0.28], [0.1, 0.28], [-0.1, -0.3], [0.1, -0.3]]) {
      const L = new THREE.Group(); L.position.set(x, 0.55, z); body.add(L);
      k(new THREE.CapsuleGeometry(0.04, 0.42, 4, 8), fur, [0, -0.25, 0], L);
      k(new THREE.SphereGeometry(0.05, 8, 6), furD, [0, -0.5, 0.02], L);
      legs.push(L);
    }
    sh(g);
    // ph = fase del galope (sube con la distancia), run = 0 parado .. 1 galope, bark = boca abierta
    function pose(ph: number, run: number, bark: number) {
      const s = Math.sin(ph), c = Math.cos(ph);
      legs[0].rotation.x = s * 0.9 * run; legs[1].rotation.x = Math.sin(ph + 0.4) * 0.9 * run;
      legs[2].rotation.x = -s * 0.8 * run; legs[3].rotation.x = -Math.sin(ph + 0.4) * 0.8 * run;
      body.position.y = Math.abs(c) * 0.08 * run; body.rotation.x = c * 0.12 * run;
      tail.rotation.x = -0.9 + Math.sin(ph * 2) * 0.3; tail.rotation.z = Math.sin(ph * 1.3) * 0.4;
      head.rotation.x = -0.1 + c * 0.1 * run; mouth.position.y = -0.11 - bark * 0.06;
    }
    return {g, pose};
  }

  // ---- manzano con manzanas rojas y algunas caídas en el suelo ----
  function appleTree(seed = 5) {
    const r = rng(seed), g = new THREE.Group();
    const bark = pbr(T.bark_brown_02, [1, 2], {color: '#7a6250'});
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 2.2, 10), bark); trunk.position.y = 1.1; g.add(trunk);
    for (const [ax, az] of [[0.5, 0.2], [-0.4, 0.3], [0.1, -0.5]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.2, 7), bark); b.position.set(ax * 0.6, 2.3, az * 0.6); b.rotation.set(az, 0, -ax); g.add(b); }
    const leafM = M('#4f8a2e', {roughness: 0.85});
    const geos = [lumpy(4, 0.2, 7), lumpy(4, 0.22, 8)];
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, d = 0.4 + r() * 0.9, y = 2.6 + r() * 1.0;
      const c = new THREE.Mesh(geos[i % 2], leafM); c.position.set(Math.cos(a) * d, y, Math.sin(a) * d); c.scale.setScalar(0.9 + r() * 0.5); g.add(c);
    }
    const red = M('#c8281e', {roughness: 0.35}), rot = M('#7a5a22', {roughness: 0.8});
    const ag = new THREE.SphereGeometry(0.08, 12, 10);
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, d = 1.0 + r() * 0.9, y = 2.2 + r() * 1.5;
      const m = withOl(new THREE.Mesh(ag, red), 0.006); m.position.set(Math.cos(a) * d, y, Math.sin(a) * d); g.add(m);
    }
    for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2, d = 0.6 + r() * 1.6; const m = withOl(new THREE.Mesh(ag, r() < 0.6 ? rot : red), 0.006); m.position.set(Math.cos(a) * d, 0.07, Math.sin(a) * d); g.add(m); }
    return sh(g);
  }

  // ---- arco de meta: dos postes, cartel de tela y cinta ----
  function finishLine(text: string, w = 5.2) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const p = withOl(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 10), M('#f2efe6')), 0.012); p.position.set(s * w / 2, 2.1, 0); g.add(p);
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), brass); t.position.set(s * w / 2, 4.25, 0); g.add(t); }
    const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d')!;
    x.fillStyle = '#f4efe0'; x.fillRect(0, 0, 1024, 192);
    for (let i = 0; i < 3; i++) { x.fillStyle = ['#b3262a', '#f4efe0', '#24408a'][i]; x.fillRect(0, i * 10, 1024, 10); x.fillRect(0, 162 + i * 10, 1024, 10); }
    x.fillStyle = '#1a1a1a'; x.font = 'bold 110px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 98);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, 0.95, 20, 2), new THREE.MeshStandardMaterial({map: tx, roughness: 0.9}));
    { const p = ban.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.12 * (1 - (2 * p.getX(i) / w) ** 2)); ban.geometry.computeVertexNormals(); }
    ban.position.set(0, 3.55, 0.02); g.add(ban);
    const back = ban.clone(); back.rotation.y = Math.PI; back.position.z = -0.02; g.add(back); // se lee de los dos lados
    const tape = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.01), M('#d42a2a')); tape.position.y = 1.25; g.add(tape);
    return {g: sh(g), tape};
  }

  // ---- cámara de fotos de fuelle sobre trípode, con bandeja de magnesio ----
  function photoCamera() {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; const l = withOl(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.5, 6), darkWood), 0.006); l.position.set(Math.sin(a) * 0.25, 0.72, Math.cos(a) * 0.25); l.rotation.set(Math.cos(a) * 0.32, 0, -Math.sin(a) * 0.32); g.add(l); }
    const box = withOl(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.3), wood), 0.01); box.position.set(0, 1.55, -0.05); g.add(box);
    const bel = withOl(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.3, 4, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), M('#1a1a1a', {roughness: 0.8})), 0.008); bel.position.set(0, 1.55, 0.24); g.add(bel);
    const lens = withOl(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 14).rotateX(Math.PI / 2), brass), 0.006); lens.position.set(0, 1.55, 0.42); g.add(lens);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.35), M('#151515', {roughness: 0.95})); cloth.position.set(0, 1.6, -0.3); g.add(cloth);
    return sh(g);
  }

  // ---- puesto de agua: mesa, balde, vasos y un barril ----
  function waterStand() {
    const g = new THREE.Group();
    const top = withOl(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.7), wood), 0.01); top.position.y = 0.85; g.add(top);
    for (const [x, z] of [[-0.62, -0.28], [0.62, -0.28], [-0.62, 0.28], [0.62, 0.28]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), darkWood); l.position.set(x, 0.42, z); g.add(l); }
    const pail = withOl(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.26, 16), M('#9aa0a8', {metalness: 0.7, roughness: 0.35})), 0.008); pail.position.set(-0.35, 1.01, 0); g.add(pail);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16).rotateX(-Math.PI / 2), M('#6a9ac8', {roughness: 0.05, metalness: 0.3})); water.position.set(-0.35, 1.12, 0); g.add(water);
    for (let i = 0; i < 4; i++) { const c = withOl(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.11, 12), M('#c9ccd2', {metalness: 0.75, roughness: 0.3})), 0.006); c.position.set(0.1 + i * 0.15, 0.94, (i % 2) * 0.12 - 0.06); g.add(c); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.34), (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 108; const x = c.getContext('2d')!; x.fillStyle = '#efe6cc'; x.fillRect(0, 0, 256, 108); x.fillStyle = '#1a3a8a'; x.font = 'bold 52px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AGUA', 128, 56); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({map: t, roughness: 0.9}); })());
    sign.position.set(0, 0.55, 0.36); g.add(sign);
    return sh(g);
  }

  // ---- banderines de colores colgados entre postes ----
  function bunting(len: number, h = 2.4) {
    const g = new THREE.Group();
    for (const s of [0, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, h + 0.2, 8), darkWood); p.position.set(0, (h + 0.2) / 2, s * len); g.add(p); }
    const cols = ['#b3262a', '#f4efe0', '#24408a'].map((c) => M(c, {side: THREE.DoubleSide, roughness: 0.8}));
    const n = Math.floor(len / 0.35);
    for (let i = 0; i < n; i++) { const f = (i + 0.5) / n; const tri = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.13), new THREE.Vector3(0, 0, 0.13), new THREE.Vector3(0, -0.28, 0)]), cols[i % 3]); tri.geometry.computeVertexNormals(); tri.position.set(0, h - 0.35 * (1 - (2 * f - 1) ** 2), f * len); g.add(tri); }
    return sh(g);
  }

  return {car, dog, appleTree, finishLine, photoCamera, waterStand, bunting, wood, darkWood};
}

// ---- público de fondo: muñequitos simples con canotié que saltan y aplauden ----
export function buildCrowd(spots: [number, number, number][], seed = 3) {
  const r = rng(seed), n = spots.length;
  const body = new THREE.CylinderGeometry(0.2, 0.3, 0.95, 10).translate(0, 0.55, 0);
  const head = new THREE.SphereGeometry(0.3, 14, 10).translate(0, 1.33, 0);
  const hat = new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14).translate(0, 1.55, 0);
  const crown = new THREE.CylinderGeometry(0.2, 0.21, 0.12, 12).translate(0, 1.62, 0);
  const arm = new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5).translate(0, 0.25, 0);
  const coatCols = ['#2a3448', '#5a3f2a', '#3a3a3e', '#7a2a2a', '#ece6d6', '#2f4a36', '#d9cfb8', '#4a2f5a'].map((c) => new THREE.Color(c));
  const ms = [new THREE.MeshStandardMaterial({roughness: 0.85}), new THREE.MeshStandardMaterial({color: '#f6f3ec', roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.12}), new THREE.MeshStandardMaterial({color: '#e2c682', roughness: 0.9}), new THREE.MeshStandardMaterial({color: '#e2c682', roughness: 0.9}), new THREE.MeshStandardMaterial({color: '#111', roughness: 0.6})];
  const geos = [body, head, hat, crown];
  const meshes = geos.map((geo, i) => { const m = new THREE.InstancedMesh(geo, ms[i], n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m; });
  const arms = new THREE.InstancedMesh(arm, ms[4], n * 2); arms.frustumCulled = false;
  const g = new THREE.Group(); meshes.forEach((m) => g.add(m)); g.add(arms);
  const ph = spots.map(() => r() * 6.28), sp = spots.map(() => 0.8 + r() * 0.6);
  spots.forEach((_, i) => meshes[0].setColorAt(i, coatCols[Math.floor(r() * coatCols.length)]));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // cheer: 0 quietos .. 1 saltando con los brazos arriba
  function update(t: number, cheer: number) {
    spots.forEach(([x, z, yaw], i) => {
      const k = t * 7 * sp[i] + ph[i], j = Math.max(0, Math.sin(k)) * 0.12 * cheer;
      p.set(x, j, z); q.setFromEuler(e.set(0, yaw + Math.sin(t * 0.7 + ph[i]) * 0.2, 0)); m4.compose(p, q, one);
      meshes.forEach((m) => m.setMatrixAt(i, m4));
      for (const s of [-1, 1]) {
        const up = cheer * (2.4 + Math.sin(k * 1.3) * 0.4) + (1 - cheer) * 0.25;
        const lm = new THREE.Matrix4().compose(new THREE.Vector3(s * 0.26, 0.95, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * up)), one);
        arms.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), m4.clone().multiply(lm));
      }
    });
    meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true)); arms.instanceMatrix.needsUpdate = true;
  }
  return {g, update};
}

// ---- polvo: nubecitas que deja cada emisor (pies de los corredores, ruedas del auto) y se van disolviendo ----
const dustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const r = rng(9);
  for (let i = 0; i < 14; i++) { const gx = 40 + r() * 48, gy = 40 + r() * 48, rr = 18 + r() * 26; const gr = x.createRadialGradient(gx, gy, 0, gx, gy, rr); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c); })();
export type DustEmitter = {pos: (t: number) => {x: number; z: number} | null; rate: number; size: number; life?: number; on?: (t: number) => boolean};
export function buildDust(max = 260, color = '#d8c29a') {
  const g = new THREE.Group();
  const pool = Array.from({length: max}, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: dustTex, color, transparent: true, depthWrite: false})); s.visible = false; g.add(s); return s; });
  void softDot;
  // cada nube nace en un instante fijo (múltiplo de 1/rate) donde estaba el emisor: el resultado depende solo de t
  function update(t: number, ems: DustEmitter[], amount = 1) {
    let k = 0;
    pool.forEach((s) => (s.visible = false));
    if (amount <= 0) return;
    for (const [ei, e] of ems.entries()) {
      const life = e.life ?? 1.6, dt = 1 / e.rate;
      const n0 = Math.floor((t - life) / dt), n1 = Math.floor(t / dt);
      for (let n = n1; n > n0 && k < max; n--) {
        const tb = n * dt; if (e.on && !e.on(tb)) continue;
        const p = e.pos(tb); if (!p) continue;
        const age = (t - tb) / life, hs = Math.sin(n * 12.9898 + ei * 7.1) * 43758.5453, h = hs - Math.floor(hs);
        const s = pool[k++]; s.visible = true;
        s.position.set(p.x + (h - 0.5) * 0.5, 0.12 + age * 0.55 * e.size, p.z + (Math.cos(n * 3.1) - 0.0) * 0.25);
        s.scale.setScalar(e.size * (0.4 + age * 1.6));
        (s.material as THREE.SpriteMaterial).opacity = 0.5 * amount * (1 - age) * Math.min(1, age * 8);
        s.material.rotation = h * 6.28;
      }
    }
  }
  return {g, update};
}
