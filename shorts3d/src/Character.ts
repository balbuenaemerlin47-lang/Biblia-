import * as THREE from 'three';
import {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {outlineMat} from './materials';
import type {Assets} from './assets';
import {drawFace, FACE_H, FACE_W} from './face';
import {actWeights, armGesture, charPos, Clip, face, headLook} from './timeline';

// Personaje del canal. Cuerpo como el del video de referencia (ver ANALISIS_REFERENCIA.md):
// cabeza blanca enorme apoyada directo sobre el abrigo, túnica larga en forma de A, brazos y piernas
// de palito negro muy finos, guantes grandes y botas gruesas con cordones.
// Ropa propia: abrigo rojo con cuello crema, bufanda larga a rayas azul y blanco (dos puntas con física),
// gorro de piel con orejeras que se mecen (también con física), guantes gris oscuro y botas marrones.
// Esqueleto y movimientos: "Adventurer" de Quaternius (CC0). El cuerpo original se oculta.
export const PALETTE = {
  head: '#f7f4ee', coat: '#d23f2f', coatDark: '#9c2a20', collar: '#f3e6c8', seam: '#7e1f18', buttons: '#f2c84a',
  limbs: '#1e1e22', gloves: '#3a3d48', gloveCuff: '#2b2d36', boots: '#6b4226', bootSole: '#3a2516', laces: '#f0e2c0',
  hatFur: '#fbf3e2', scarfA: '#2f6fd6', scarfB: '#f6f6f2',
};

export type Character = {
  group: THREE.Group;
  worldParts: THREE.Group;
  update: (t: number, x: number, z: number, yaw: number) => void;
};

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function stripes(a: string, b: string, horizontal: boolean, n = 2) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!;
  for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? b : a; if (horizontal) g.fillRect(0, (i * 64) / (n * 2), 64, 64 / (n * 2) + 1); else g.fillRect((i * 64) / (n * 2), 0, 64 / (n * 2) + 1, 64); }
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}
function lacesTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = PALETTE.boots; g.fillRect(0, 0, 64, 128);
  g.strokeStyle = PALETTE.laces; g.lineWidth = 5; g.lineCap = 'round';
  for (let y = 14; y < 120; y += 22) { g.beginPath(); g.moveTo(20, y); g.lineTo(44, y + 14); g.moveTo(44, y); g.lineTo(20, y + 14); g.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

export function buildCharacter(gltf: GLTF, assets?: Assets): Character {
  const model = SkeletonUtils.clone(gltf.scene) as THREE.Group;
  const group = new THREE.Group();
  group.add(model);
  const worldParts = new THREE.Group();
  model.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.visible = false; });
  model.updateMatrixWorld(true);
  const bone = (n: string) => {
    const b = model.getObjectByName(n);
    if (!b) throw new Error('falta hueso ' + n);
    return b;
  };
  const wp = (n: string) => bone(n).getWorldPosition(V());

  function part(geo: THREE.BufferGeometry, mat: THREE.Material, at: THREE.Matrix4, parent: THREE.Object3D, ol = 0.012) {
    const m = new THREE.Mesh(geo, mat);
    at.decompose(m.position, m.quaternion, m.scale);
    m.castShadow = true; m.receiveShadow = true;
    if (ol > 0) m.add(new THREE.Mesh(geo, outlineMat(ol)));
    model.add(m);
    m.updateMatrixWorld(true);
    parent.attach(m);
    return m;
  }
  const along = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
  const capsuleBetween = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D, ol = 0.009) =>
    part(new THREE.CapsuleGeometry(r, Math.max(0.001, a.distanceTo(b)), 6, 12), mat, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), along(a, b), new THREE.Vector3(1, 1, 1)), parent, ol);
  const mark = (p: THREE.Vector3, parent: THREE.Object3D) => { const o = new THREE.Object3D(); o.position.copy(p); model.add(o); o.updateMatrixWorld(true); parent.attach(o); return o; };

  // Materiales físicos: el muñeco recibe la luz real del mundo (sol, cielo, sombras), como en la referencia.
  const T = (color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.78, metalness: 0, ...extra});
  const nrm = (k: 'knitted_fleece' | 'fabric_leather_01', rep: number) => { const t0 = assets?.tex[k].normalMap; if (!t0) return {}; const t = t0.clone(); t.repeat.set(rep, rep); t.needsUpdate = true; return {normalMap: t}; };
  const knit = nrm('knitted_fleece', 4), leather = nrm('fabric_leather_01', 2);
  const wool = knit.normalMap ? {normalMap: knit.normalMap, normalScale: new THREE.Vector2(0.35, 0.35)} : {};
  const mCoat = T(PALETTE.coat, {...wool, roughness: 0.85}), mCoatD = T(PALETTE.coatDark, wool), mCollar = T(PALETTE.collar, wool), mSeam = T(PALETTE.seam), mBtn = T(PALETTE.buttons, {metalness: 0.8, roughness: 0.3});
  const mLimb = T(PALETTE.limbs, {roughness: 0.5}), mGlove = T(PALETTE.gloves, {...leather, roughness: 0.6}), mCuff = T(PALETTE.gloveCuff, leather), mSole = T(PALETTE.bootSole);
  const mBoot = T('#ffffff', {map: lacesTex(), ...leather}), mBootPlain = T(PALETTE.boots, {...leather, roughness: 0.55});
  const mHead = T(PALETTE.head, {roughness: 0.55, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.28});

  // ---- brazos: palitos negros finos, con guante grande de puño ancho ----
  for (const s of ['L', 'R']) {
    capsuleBetween(wp('UpperArm' + s), wp('LowerArm' + s), 0.024, mLimb, bone('UpperArm' + s));
    capsuleBetween(wp('LowerArm' + s), wp('Wrist' + s), 0.022, mLimb, bone('LowerArm' + s));
    const w = wp('Wrist' + s), mid = wp('Middle1' + s);
    const dir = mid.clone().sub(w).normalize();
    const qd = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    // puño acampanado del guante
    part(new THREE.CylinderGeometry(0.072, 0.05, 0.1, 18, 1, true), mCuff, new THREE.Matrix4().compose(w.clone().addScaledVector(dir, -0.035), qd, new THREE.Vector3(1, 1, 1)), bone('LowerArm' + s), 0.01);
    const hand = new THREE.SphereGeometry(0.075, 20, 14); hand.scale(1.05, 1.2, 0.8);
    part(hand, mGlove, new THREE.Matrix4().compose(w.clone().addScaledVector(dir, 0.07), qd, new THREE.Vector3(1, 1, 1)), bone('Wrist' + s), 0.012);
    const side = s === 'L' ? 1 : -1;
    const thumb = new THREE.CapsuleGeometry(0.025, 0.04, 4, 10);
    part(thumb, mGlove, new THREE.Matrix4().compose(w.clone().addScaledVector(dir, 0.055).add(new THREE.Vector3(0, 0, 0.055)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0, side * 0.4)), new THREE.Vector3(1, 1, 1)), bone('Wrist' + s), 0.009);
    capsuleBetween(wp('UpperLeg' + s), wp('LowerLeg' + s), 0.026, mLimb, bone('UpperLeg' + s));
  }

  // ---- abrigo: túnica larga en A, sin cuello visible (la cabeza va encima) ----
  const neck = wp('Neck'), hips = wp('Hips');
  const top = neck.y + 0.03, bottom = hips.y - 0.3;
  // [radio, fracción de altura]: hombros redondos, cuerpo recto y vuelo abajo
  const pts: [number, number][] = [[0, 1], [0.12, 1], [0.19, 0.97], [0.225, 0.9], [0.235, 0.78], [0.24, 0.55], [0.27, 0.25], [0.3, 0.04], [0.3, 0], [0, 0]];
  const prof = pts.slice().reverse().map(([r, f]) => new THREE.Vector2(r, bottom + (top - bottom) * f));
  const coatGeo = new THREE.LatheGeometry(prof, 36); coatGeo.scale(1, 1, 0.8); coatGeo.computeVertexNormals();
  const cc = new THREE.Vector3((neck.x + hips.x) / 2, 0, (neck.z + hips.z) / 2 - 0.01);
  const coatMesh = part(coatGeo, mCoat, new THREE.Matrix4().makeTranslation(cc.x, 0, cc.z), bone('Torso'), 0.014);
  const coatProf = prof.slice(1, -1).map((v) => [v.y, v.x] as [number, number]);
  const coatR = (y: number) => {
    if (y <= coatProf[0][0]) return coatProf[0][1];
    for (let i = 1; i < coatProf.length; i++) if (y <= coatProf[i][0]) { const [y0, r0] = coatProf[i - 1], [y1, r1] = coatProf[i]; return r0 + (r1 - r0) * ((y - y0) / Math.max(1e-6, y1 - y0)); }
    return coatProf[coatProf.length - 1][1];
  };
  const frontZ = (y: number) => cc.z + coatR(y) * 0.8;
  // dobladillo oscuro, costura del frente, botones y bolsillos
  part(new THREE.TorusGeometry(0.3, 0.022, 8, 40).rotateX(Math.PI / 2).scale(1, 1, 0.8), mCoatD, new THREE.Matrix4().makeTranslation(cc.x, bottom + 0.02, cc.z), bone('Torso'), 0.008);
  for (let k = 0; k < 9; k++) {
    const y = bottom + 0.04 + ((top - 0.12 - bottom - 0.04) * k) / 8;
    part(new THREE.BoxGeometry(0.012, (top - bottom) / 8.4, 0.01), mSeam, new THREE.Matrix4().makeTranslation(cc.x, y, frontZ(y) + 0.003), bone('Torso'), 0);
  }
  for (const f of [0.7, 0.52, 0.34]) { const y = bottom + (top - bottom) * f; part(new THREE.SphereGeometry(0.02, 10, 8), mBtn, new THREE.Matrix4().makeTranslation(cc.x + 0.04, y, frontZ(y) + 0.006), bone('Torso'), 0.006); }
  for (const s of [-1, 1]) { const y = bottom + (top - bottom) * 0.22; part(new THREE.BoxGeometry(0.11, 0.08, 0.015), mCoatD, new THREE.Matrix4().compose(new THREE.Vector3(cc.x + s * 0.15, y, frontZ(y) - 0.015), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, s * 0.45, 0)), new THREE.Vector3(1, 1, 1)), bone('Torso'), 0.006); }
  // cuello vuelto color crema, en V
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(s * 0.13, 0.02), new THREE.Vector2(s * 0.03, -0.14)]);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.018, bevelEnabled: false});
    part(g, mCollar, new THREE.Matrix4().compose(new THREE.Vector3(cc.x + s * 0.012, top - 0.015, cc.z + 0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, 0)), new THREE.Vector3(1, 1, 1)), bone('Chest'), 0.008);
  }

  // ---- cabeza enorme, apoyada sobre el abrigo ----
  const headB = bone('Head');
  const hp = wp('Head');
  const R = 0.36;
  const hc = new THREE.Vector3(hp.x, hp.y + R * 0.62, hp.z + 0.02);
  const hcLocal = headB.worldToLocal(hc.clone());
  part(new THREE.SphereGeometry(R, 48, 32), mHead, new THREE.Matrix4().makeTranslation(hc.x, hc.y, hc.z), headB, 0.016);
  const canvas = document.createElement('canvas'); canvas.width = FACE_W; canvas.height = FACE_H;
  const ctx = canvas.getContext('2d')!;
  const faceTex = new THREE.CanvasTexture(canvas); faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.anisotropy = 4;
  const PHI = 1.9, TH0 = 0.38 * Math.PI, TH = 0.5 * Math.PI;
  const faceMesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.004, 40, 32, Math.PI / 2 - PHI / 2, PHI, TH0, TH), new THREE.MeshBasicMaterial({map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}));
  faceMesh.position.copy(hc); faceMesh.renderOrder = 2;
  model.add(faceMesh); faceMesh.updateMatrixWorld(true); headB.attach(faceMesh);

  // ---- gorro de lana con orejeras (chullo): rayas y zigzag, borde azul, pompón arriba ----
  // de las orejeras cuelgan dos cordones con pompón que se mecen con la física
  const hatTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f2b632'; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#e5483a'; g.fillRect(0, 34, 256, 16);
    g.fillStyle = '#2f6fd6'; g.beginPath(); g.moveTo(0, 82);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, x % 32 ? 66 : 92);
    g.lineTo(256, 104); g.lineTo(0, 104); g.fill();
    g.fillStyle = '#ffffff'; for (let x = 8; x < 256; x += 32) { g.beginPath(); g.arc(x, 18, 4, 0, Math.PI * 2); g.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(3, 1);
    return tx;
  })();
  const mHatK = T('#ffffff', {map: hatTex, ...knit});
  const mCuffB = T(PALETTE.scarfA, knit), mPom = T(PALETTE.hatFur, knit);
  const hatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0, 0));
  const hatC = hc.clone().add(new THREE.Vector3(0, 0.01, -0.01));
  part(new THREE.SphereGeometry(R * 1.05, 44, 22, 0, Math.PI * 2, 0, Math.PI * 0.5), mHatK, new THREE.Matrix4().compose(hatC, hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.016);
  part(new THREE.TorusGeometry(R * 1.05, 0.04, 12, 48).rotateX(Math.PI / 2), mCuffB, new THREE.Matrix4().compose(hatC, hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.012);
  part(new THREE.IcosahedronGeometry(0.1, 2), mPom, new THREE.Matrix4().compose(hatC.clone().add(new THREE.Vector3(0, R * 1.05 + 0.06, -0.035)), hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.012);
  for (const s of [-1, 1]) {
    const flap = new THREE.SphereGeometry(R * 1.06, 18, 10, (s > 0 ? Math.PI + 0.14 : -0.14) - 0.3, 0.6, Math.PI * 0.5, Math.PI * 0.24); // tapa la oreja, un poco hacia atrás
    part(flap, mHatK, new THREE.Matrix4().compose(hatC, hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.012);
  }

  // ---- telas con física: dos puntas de bufanda y dos orejeras ----
  // Cadenas de puntos (Verlet) en espacio del mundo, colgadas de marcas pegadas a los huesos. Cada cuadro se
  // simula desde 1,2 s antes, siempre igual: el resultado depende solo de t (render en paralelo da lo mismo).
  type Chain = {mk: THREE.Object3D; n: number; seg: number; P: THREE.Vector3[]; Q: THREE.Vector3[]; meshes: THREE.Mesh[]; hang: THREE.Vector3; stiff: number; drag: number; body: 'coat' | 'head'};
  const chains: Chain[] = [];
  const slab = (sh: THREE.Shape, d: number) => { const g = new THREE.ExtrudeGeometry(sh, {depth: d, bevelEnabled: false}); g.translate(0, 0, -d / 2); return g; };
  function chain(mk: THREE.Object3D, n: number, seg: number, w: (i: number) => number, thick: number, mat: THREE.Material, hang: THREE.Vector3, stiff: number, drag: number, body: 'coat' | 'head', tip: 'fringe' | 'ball' | '' = '') {
    const c: Chain = {mk, n, seg, P: Array.from({length: n}, V), Q: Array.from({length: n}, V), meshes: [], hang, stiff, drag, body};
    for (let i = 0; i < n - 1; i++) {
      const w0 = w(i) / 2, w1 = w(i + 1) / 2, L = seg * 1.1;
      const g = slab(new THREE.Shape([new THREE.Vector2(-w0, 0.006), new THREE.Vector2(w0, 0.006), new THREE.Vector2(w1, -L), new THREE.Vector2(-w1, -L)]), thick);
      const m = new THREE.Mesh(g, mat); m.castShadow = true; m.add(new THREE.Mesh(g, outlineMat(0.008)));
      worldParts.add(m); c.meshes.push(m);
      if (tip === 'ball' && i === n - 2) { const bg = new THREE.IcosahedronGeometry(0.055, 1); bg.translate(0, -L - 0.03, 0); const bm2 = new THREE.Mesh(bg, T(PALETTE.hatFur)); bm2.castShadow = true; bm2.add(new THREE.Mesh(bg, outlineMat(0.008))); m.add(bm2); }
      if (tip === 'fringe' && i === n - 2) for (let k = 0; k < 5; k++) {
        const fg = new THREE.BoxGeometry(0.012, 0.05, thick * 0.8); fg.translate(-w1 + 0.01 + (k * (2 * w1 - 0.02)) / 4, -L - 0.022, 0);
        const fm = new THREE.Mesh(fg, mat); fm.add(new THREE.Mesh(fg, outlineMat(0.004))); m.add(fm);
      }
    }
    chains.push(c);
  }
  const scarfTex = stripes(PALETTE.scarfA, PALETTE.scarfB, true, 1); scarfTex.repeat.set(1 / 0.12, 1 / 0.12);
  const mScarf = T('#ffffff', {map: scarfTex, side: THREE.DoubleSide, ...knit});
  // vuelta de la bufanda alrededor del cuello
  const wrapTex = stripes(PALETTE.scarfA, PALETTE.scarfB, false, 6);
  part(new THREE.TorusGeometry(0.165, 0.06, 14, 36).rotateX(Math.PI / 2).scale(1, 1.15, 0.88), T('#ffffff', {map: wrapTex, ...knit}), new THREE.Matrix4().makeTranslation(cc.x, top + 0.01, cc.z + 0.012), bone('Chest'), 0.013);
  const scarfW = (i: number) => 0.1 + 0.012 * Math.sin(i * 1.3);
  chain(mark(new THREE.Vector3(cc.x + 0.07, top - 0.03, cc.z + 0.17), bone('Chest')), 14, 0.055, scarfW, 0.02, mScarf, new THREE.Vector3(0.12, -1, 0.25), 0.9, 0.986, 'coat', 'fringe');
  chain(mark(new THREE.Vector3(cc.x - 0.05, top - 0.02, cc.z + 0.16), bone('Chest')), 11, 0.055, scarfW, 0.02, mScarf, new THREE.Vector3(-0.05, -1, 0.3), 0.9, 0.986, 'coat', 'fringe');
  // cordones de las orejeras (salen de la punta de cada orejera)
  for (const s of [-1, 1]) {
    const tip = new THREE.Vector3(s * Math.sin(Math.PI * 0.74) * R * 1.06 * Math.cos(0.14), Math.cos(Math.PI * 0.74) * R * 1.06, -Math.sin(Math.PI * 0.74) * R * 1.06 * Math.sin(0.14)).applyQuaternion(hatQ).add(hatC);
    chain(mark(tip, headB), 6, 0.045, () => 0.032, 0.03, mCuffB, new THREE.Vector3(s * 0.08, -1, 0), 0.7, 0.98, 'head', 'ball');
  }

  // ---- botas gruesas con cordones; la pierna de abajo se estira de la rodilla al tobillo cada cuadro ----
  const LEG0 = 0.45;
  const shoes = ['L', 'R'].map((s) => {
    const lower = bone('LowerLeg' + s), foot = bone('Foot' + s);
    const offQ = foot.getWorldQuaternion(new THREE.Quaternion()).invert();
    const g = new THREE.Group();
    const toe = new THREE.SphereGeometry(0.085, 20, 14); toe.scale(1.0, 0.72, 1.6); toe.translate(0, 0.06, 0.06);
    const sole = new THREE.CylinderGeometry(0.09, 0.09, 0.03, 20); sole.scale(1, 1, 1.75); sole.translate(0, 0.015, 0.045);
    const shaft = new THREE.CylinderGeometry(0.058, 0.07, 0.15, 16); shaft.translate(0, 0.15, -0.005);
    for (const [geo, mat, ol] of [[toe, mBootPlain, 0.012], [sole, mSole, 0.01], [shaft, mBoot, 0.011]] as [THREE.BufferGeometry, THREE.Material, number][]) {
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.add(new THREE.Mesh(geo, outlineMat(ol))); g.add(m);
    }
    worldParts.add(g);
    const legGeo = new THREE.CapsuleGeometry(0.026, LEG0, 6, 12);
    const leg = new THREE.Mesh(legGeo, mLimb); leg.castShadow = true; leg.add(new THREE.Mesh(legGeo, outlineMat(0.009)));
    worldParts.add(leg);
    return {m: g, leg, lower, foot, offQ};
  });

  // ---- movimientos ----
  const mixer = new THREE.AnimationMixer(model);
  const clips: Record<Clip, THREE.AnimationAction> = {} as any;
  for (const c of ['Walk', 'Idle', 'Wave', 'Interact', 'Run'] as Clip[]) {
    const clip = gltf.animations.find((a) => a.name.endsWith('|' + c))!;
    const act = mixer.clipAction(clip);
    act.play(); act.setEffectiveWeight(0);
    clips[c] = act;
  }
  const bindPose: [THREE.Object3D, THREE.Vector3, THREE.Quaternion, THREE.Vector3][] = [];
  model.traverse((o) => { if ((o as THREE.Bone).isBone) bindPose.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), charQ = new THREE.Quaternion(), offW = new THREE.Quaternion();
  // gira un hueso en el espacio del personaje (no se acumula: la pose de reposo se restaura antes)
  const turnBone = (b: THREE.Object3D, ex: number, ey: number, ez: number) => {
    if (!ex && !ey && !ez) return;
    offW.setFromEuler(new THREE.Euler(ex, ey, ez, 'YXZ'));
    const q = charQ.clone().multiply(offW).multiply(charQ.clone().invert());
    b.getWorldQuaternion(tmpQ); b.parent!.getWorldQuaternion(tmpQ2);
    b.quaternion.copy(tmpQ2.invert().multiply(q.multiply(tmpQ)));
    b.updateMatrixWorld(true);
  };

  function pose(t: number, x: number, z: number, yaw: number) {
    group.position.set(x, 0.042, z);
    group.rotation.set(0, yaw, 0);
    const ws = actWeights(t);
    const total: Record<string, {w: number; time: number}> = {};
    for (const w of ws) {
      if (!total[w.clip] || w.w > total[w.clip].w) total[w.clip] = {w: (total[w.clip]?.w ?? 0) + w.w, time: w.time};
      else total[w.clip].w += w.w;
    }
    for (const c of Object.keys(clips) as Clip[]) {
      const a = clips[c], d = a.getClip().duration, tt = total[c];
      a.setEffectiveWeight(tt ? tt.w : 0);
      a.time = tt ? ((tt.time % d) + d) % d : 0;
    }
    for (const [o, p, q, sc] of bindPose) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); }
    mixer.update(0);
    // three.js no vuelve a escribir un hueso si su valor no cambió desde la última vez; como antes
    // restauramos la pose de reposo (y las telas piden el mismo instante dos veces), se fuerza la escritura.
    { const mx = mixer as any, ai = mx._accuIndex; for (const pm of mx._bindings) pm.binding.setValue(pm.buffer, (ai + 1) * pm.valueSize); }
    group.updateMatrixWorld(true);
    charQ.setFromEuler(new THREE.Euler(0, yaw, 0));
    // gestos de brazos encima del movimiento (siempre se mueven, como en la referencia)
    const g = armGesture(t);
    for (const s of ['L', 'R'] as const) {
      const a = g[s], side = s === 'L' ? 1 : -1;
      turnBone(bone('UpperArm' + s), -a.fwd, side * a.twist, side * a.lift);
      turnBone(bone('LowerArm' + s), -a.bend, 0, side * a.bend * 0.25);
    }
    // cabeza: mirar arriba / girar / inclinar
    const look = headLook(t);
    turnBone(bone('Neck'), -look.up * 0.4, look.turn * 0.4, look.tilt * 0.4);
    turnBone(headB, -look.up * 0.6, look.turn * 0.6, look.tilt * 0.6);
    group.updateMatrixWorld(true);
  }

  // ---- simulación de las telas ----
  const anchor = V(), fwdV = V(), tv = V(), hangW = V(), cq = new THREE.Quaternion();
  const coatInv = new THREE.Matrix4(), headC = V();
  const SIM_DT = 1 / 120, SIM_WARM = 1.2;
  const readMark = (c: Chain) => { c.mk.getWorldPosition(anchor); c.mk.getWorldQuaternion(cq); fwdV.set(0, 0, 1).applyQuaternion(cq); hangW.copy(c.hang).normalize().applyQuaternion(cq); };
  function simulate(t: number) {
    const t0 = t - SIM_WARM, n = Math.round(SIM_WARM / SIM_DT);
    const at = (tk: number) => { const p = charPos(tk); pose(tk, p.x, p.z, p.yaw); };
    at(t0 - SIM_DT);
    const prevA = chains.map((c) => { readMark(c); return anchor.clone(); });
    at(t0);
    chains.forEach((c, ci) => {
      readMark(c);
      const vel = anchor.clone().sub(prevA[ci]);
      for (let i = 0; i < c.n; i++) { c.P[i].copy(anchor).addScaledVector(hangW, i * c.seg); c.Q[i].copy(c.P[i]).sub(vel); }
    });
    for (let k = 1; k <= n; k++) {
      const tk = t0 + k * SIM_DT;
      at(tk);
      coatInv.copy(coatMesh.matrixWorld).invert();
      headB.localToWorld(headC.copy(hcLocal));
      const wx = 0.5 * Math.sin(tk * 1.7) + 0.3 * Math.sin(tk * 3.3 + 1), wz = 0.35 * Math.sin(tk * 1.2 + 2);
      for (const c of chains) {
        readMark(c);
        for (let i = 1; i < c.n; i++) {
          const p = c.P[i], q = c.Q[i];
          tv.copy(p).sub(q).multiplyScalar(c.drag);
          q.copy(p); p.add(tv);
          const f = i / c.n;
          p.x += wx * SIM_DT * SIM_DT * f; p.z += wz * SIM_DT * SIM_DT * f; p.y -= 9.8 * SIM_DT * SIM_DT;
        }
        for (let it = 0; it < 8; it++) {
          c.P[0].copy(anchor);
          c.P[1].copy(anchor).addScaledVector(hangW, c.seg * c.stiff).addScaledVector(fwdV, c.seg * (1 - c.stiff) * 0.6);
          for (let i = 2; i < c.n; i++) {
            const a = c.P[i - 1], b = c.P[i];
            tv.copy(b).sub(a); const d = tv.length() || 1e-6; const diff = (d - c.seg) / d;
            if (i === 2) b.addScaledVector(tv, -diff); else { a.addScaledVector(tv, diff * 0.5); b.addScaledVector(tv, -diff * 0.5); }
          }
          for (let i = 1; i < c.n; i++) {
            const p = c.P[i];
            if (c.body === 'coat') {
              tv.copy(p).applyMatrix4(coatInv);
              const r = coatR(tv.y) + 0.03, ez = tv.z / 0.8, rr = Math.hypot(tv.x, ez);
              if (rr < r && tv.y > coatProf[0][0] - 0.05) { const k2 = r / Math.max(rr, 1e-6); tv.x *= k2; tv.z = ez * k2 * 0.8; p.copy(tv.applyMatrix4(coatMesh.matrixWorld)); }
            } else {
              tv.copy(p).sub(headC); const d = tv.length(), r = R + 0.03;
              if (d < r) p.copy(headC).addScaledVector(tv, r / Math.max(d, 1e-6));
            }
            if (p.y < 0.05) p.y = 0.05;
          }
        }
      }
    }
  }
  const bx = V(), by = V(), bz = V(), bm = new THREE.Matrix4(), outV = V();
  function placeCloth() {
    for (const c of chains) {
      readMark(c);
      for (let i = 0; i < c.n - 1; i++) {
        by.copy(c.P[i]).sub(c.P[i + 1]).normalize();
        if (c.body === 'head') { outV.copy(c.P[i]).sub(headC); bz.copy(outV).addScaledVector(by, -outV.dot(by)).normalize(); } // la orejera mira hacia afuera
        else bz.copy(fwdV).addScaledVector(by, -fwdV.dot(by)).normalize();
        bx.crossVectors(by, bz); bm.makeBasis(bx, by, bz);
        c.meshes[i].quaternion.setFromRotationMatrix(bm);
        c.meshes[i].position.copy(c.P[i]).addScaledVector(bz, 0.001 * i);
      }
    }
  }

  function update(t: number, x: number, z: number, yaw: number) {
    simulate(t);
    pose(t, x, z, yaw);
    headB.localToWorld(headC.copy(hcLocal));
    placeCloth();
    for (const s of shoes) {
      s.foot.getWorldPosition(s.m.position);
      s.foot.getWorldQuaternion(tmpQ);
      s.m.quaternion.copy(tmpQ.multiply(s.offQ));
      const knee = s.lower.getWorldPosition(V());
      const ankle = s.m.position.clone().add(new THREE.Vector3(0, 0.16, 0));
      const len = knee.distanceTo(ankle);
      s.leg.position.copy(knee).add(ankle).multiplyScalar(0.5);
      s.leg.quaternion.setFromUnitVectors(UP, ankle.clone().sub(knee).normalize());
      s.leg.scale.set(1, Math.max(0.05, len / LEG0), 1);
    }
    const f = face(t);
    drawFace(ctx, f.eyes, f.mouth, f.talk, f.pupil, t);
    faceTex.needsUpdate = true;
  }
  return {group, worldParts, update};
}
