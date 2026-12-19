import * as THREE from 'three';
import {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {outlineMat} from './materials';
import type {Assets} from './assets';
import {drawFace, FACE_H, FACE_W, FaceExtra, faceKey, Brows} from './face';
import {actWeights, armGesture, charPos, Arm, Eyes, Mouth, face, headLook} from './timeline';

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

// ---- vestuario: el mismo cuerpo sirve para cualquier historia cambiando ropa, sombrero y objetos ----
export type Hat = 'chullo' | 'shako' | 'bicorne' | 'kasket' | 'turban' | 'widehat' | 'bowler' | 'boater' | 'beret' | 'cap' | 'ladyhat' | 'none';
export type Prop = 'musket' | 'musketBack' | 'saber' | 'cup' | 'lantern' | 'bottle' | 'apple' | 'pistol';
export type Costume = {
  coat: string; coatDark: string; collar: string; seam: string; buttons: string;
  gloves?: string; boots?: string; hat: Hat; hatColor?: string; hatTrim?: string; plume?: string;
  scarf?: [string, string] | null; crossbelts?: string | null; frogging?: string | null; sash?: string | null;
  mustache?: string | null; beard?: string | null; coatLen?: number; props?: Prop[];
  bib?: string; pants?: string; shorts?: string; tie?: string; flowers?: string; // dorsal, pantalón largo, pantalón corto, corbata, flores del sombrero
};
export const CHANNEL_COSTUME: Costume = {coat: PALETTE.coat, coatDark: PALETTE.coatDark, collar: PALETTE.collar, seam: PALETTE.seam, buttons: PALETTE.buttons, hat: 'chullo', scarf: [PALETTE.scarfA, PALETTE.scarfB]};
export type ClipName = 'Walk' | 'Idle' | 'Wave' | 'Interact' | 'Run' | 'Punch_Left' | 'Punch_Right' | 'HitRecieve' | 'HitRecieve_2' | 'Death' | 'Gun_Shoot' | 'Idle_Gun' | 'Idle_Gun_Pointing' | 'Idle_Gun_Shoot' | 'Run_Shoot' | 'Sword_Slash' | 'Idle_Sword' | 'Run_Back' | 'Kick_Right' | 'Idle_Neutral';
const ALL_CLIPS: ClipName[] = ['Walk', 'Idle', 'Wave', 'Interact', 'Run', 'Punch_Left', 'Punch_Right', 'HitRecieve', 'HitRecieve_2', 'Death', 'Gun_Shoot', 'Idle_Gun', 'Idle_Gun_Pointing', 'Idle_Gun_Shoot', 'Run_Shoot', 'Sword_Slash', 'Idle_Sword', 'Run_Back', 'Kick_Right', 'Idle_Neutral'];
export type FaceState = {eyes: Eyes; mouth: Mouth; talk: number; pupil: [number, number]; brows?: Brows};
// guion de un actor: todo depende solo del tiempo (render en paralelo da lo mismo)
export type ActorScript = {
  pos: (t: number) => {x: number; z: number; yaw: number; y?: number};
  acts: (t: number) => {clip: ClipName; w: number; time: number}[];
  arms: (t: number) => {L: Arm; R: Arm};
  look: (t: number) => {up: number; turn: number; tilt: number};
  face: (t: number) => FaceState;
  props?: (t: number) => Partial<Record<Prop, boolean>>;
  lean?: (t: number) => {fwd: number; side: number};
  start?: (t: number) => number; // inicio del tramo actual (la tela se simula solo desde ahí: tras un corte no arrastra el lugar anterior)
};
export const DEFAULT_SCRIPT: ActorScript = {pos: charPos, acts: actWeights as any, arms: armGesture, look: headLook, face};
export type CharOpts = {costume?: Costume; cloth?: boolean};
export type Character = {
  group: THREE.Group;
  worldParts: THREE.Group;
  update: (t: number, x: number, z: number, yaw: number, script?: ActorScript) => void;
  setVisible: (v: boolean) => void;
  setNight: (k: number) => void;
  muzzle: () => THREE.Vector3 | null; // boca del mosquete (para el fogonazo)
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
function lacesTex(boots: string = PALETTE.boots) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = boots; g.fillRect(0, 0, 64, 128);
  g.strokeStyle = PALETTE.laces; g.lineWidth = 5; g.lineCap = 'round';
  for (let y = 14; y < 120; y += 22) { g.beginPath(); g.moveTo(20, y); g.lineTo(44, y + 14); g.moveTo(44, y); g.lineTo(20, y + 14); g.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

export function buildCharacter(gltf: GLTF, assets?: Assets, opts: CharOpts = {}): Character {
  const C = opts.costume ?? CHANNEL_COSTUME;
  const cloth = opts.cloth ?? true;
  let script: ActorScript = DEFAULT_SCRIPT;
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
  const mCoat = T(C.coat, {...wool, roughness: 0.85}), mCoatD = T(C.coatDark, wool), mCollar = T(C.collar, wool), mSeam = T(C.seam), mBtn = T(C.buttons, {metalness: 0.8, roughness: 0.3});
  const gloves = C.gloves ?? PALETTE.gloves, boots = C.boots ?? PALETTE.boots;
  const mLimb = T(PALETTE.limbs, {roughness: 0.5}), mGlove = T(gloves, {...leather, roughness: 0.6}), mCuff = T(new THREE.Color(gloves).multiplyScalar(0.8), leather), mSole = T(PALETTE.bootSole);
  const mBoot = T('#ffffff', {map: lacesTex(boots), ...leather}), mBootPlain = T(boots, {...leather, roughness: 0.55});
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
    const pc = C.pants ?? C.shorts;
    capsuleBetween(wp('UpperLeg' + s), wp('LowerLeg' + s), pc ? 0.075 : 0.026, pc ? T(pc, wool) : mLimb, bone('UpperLeg' + s));
  }

  // ---- abrigo: túnica larga en A, sin cuello visible (la cabeza va encima) ----
  const neck = wp('Neck'), hips = wp('Hips');
  const top = neck.y + 0.03, bottom = hips.y - 0.3 - (C.coatLen ?? 0);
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

  // ---- correas, cordones dorados y fajas pintados sobre la superficie del abrigo ----
  // f = altura relativa en el abrigo (0 abajo, 1 arriba), ang = ángulo alrededor (0 = frente, + = izquierda del personaje)
  const surf = (f: number, ang: number, out = 0.012) => { const y = bottom + (top - bottom) * f, r = coatR(y) + out; return new THREE.Vector3(cc.x + Math.sin(ang) * r, y, cc.z + Math.cos(ang) * r * 0.8); };
  function strip(path: [number, number][], w: number, mat: THREE.Material, n = 24) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * (path.length - 1), k = Math.min(path.length - 2, Math.floor(u)), fr = u - k;
      pts.push(surf(path[k][0] + (path[k + 1][0] - path[k][0]) * fr, path[k][1] + (path[k + 1][1] - path[k][1]) * fr));
    }
    const pos: number[] = [], idx: number[] = [];
    const side = V(), tg = V(), nrmV = V();
    pts.forEach((p, i) => {
      tg.copy(pts[Math.min(n, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
      nrmV.set(p.x - cc.x, 0, (p.z - cc.z) / 0.8).normalize();
      side.crossVectors(nrmV, tg).normalize().multiplyScalar(w / 2);
      for (const sg of [-1, 1]) { const q = p.clone().addScaledVector(side, sg); pos.push(q.x, q.y, q.z); }
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return part(g, mat, new THREE.Matrix4(), bone('Torso'), 0);
  }
  const stripMat = (c: string, metal = 0) => T(c, {side: THREE.DoubleSide, roughness: metal ? 0.35 : 0.7, metalness: metal, polygonOffset: true, polygonOffsetFactor: -2});
  if (C.crossbelts) { const m = stripMat(C.crossbelts); strip([[0.97, 0.75], [0.6, 0.1], [0.3, -0.45]], 0.055, m); strip([[0.97, -0.75], [0.6, -0.1], [0.3, 0.45]], 0.055, m); }
  if (C.frogging) { const m = stripMat(C.frogging, 0.7); for (const f of [0.84, 0.76, 0.68, 0.6, 0.52]) strip([[f, -0.55], [f - 0.015, 0], [f, 0.55]], 0.022, m, 10); }
  if (C.tie) strip([[0.98, 0], [0.62, 0.0]], 0.06, stripMat(C.tie), 8);
  if (C.bib) {
    // dorsal de tela con el número, cosido sobre el pecho
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d')!;
    g.fillStyle = '#f6f2e6'; g.fillRect(0, 0, 128, 96); g.strokeStyle = '#222'; g.lineWidth = 5; g.strokeRect(4, 4, 120, 88);
    g.fillStyle = '#151515'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(C.bib, 64, 52);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const p = surf(0.6, 0, 0.016), y = p.y;
    const bm = part(new THREE.PlaneGeometry(0.24, 0.18), T('#ffffff', {map: tx, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3}), new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.06, 0, 0)), new THREE.Vector3(1, 1, 1)), bone('Torso'), 0);
    void bm; void y;
  }
  if (C.sash) { const m = stripMat(C.sash); strip(Array.from({length: 13}, (_, i) => [0.42, -Math.PI + (i * Math.PI * 2) / 12] as [number, number]), 0.13, m, 48); }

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
  const hatC = hc.clone().add(new THREE.Vector3(0, 0.01, -0.01));
  const atHead = (geo: THREE.BufferGeometry, mat: THREE.Material, p: THREE.Vector3, e = new THREE.Euler(), ol = 0.012) => part(geo, mat, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(1, 1, 1)), headB, ol);
  const hatCol = C.hatColor ?? '#1d1d22', trim = C.hatTrim ?? '#e2b33c';
  const mHat = T(hatCol, {roughness: 0.6, ...leather}), mTrim = T(trim, {metalness: 0.75, roughness: 0.35});
  if (C.hat === 'shako') {
    // húsar: cilindro alto que se abre arriba, cordones dorados, visera y pluma
    const y0 = hatC.y + R * 0.6, H = 0.5;
    const tilt = new THREE.Euler(-0.14, 0, 0);
    const base = (dy: number) => hatC.clone().add(new THREE.Vector3(0, y0 - hatC.y + dy, -dy * 0.14));
    atHead(new THREE.CylinderGeometry(0.31, 0.27, H, 32), mHat, base(H / 2), tilt, 0.014);
    atHead(new THREE.CylinderGeometry(0.315, 0.315, 0.05, 32), mTrim, base(H - 0.03), tilt, 0.008);
    atHead(new THREE.CylinderGeometry(0.275, 0.275, 0.04, 32), mTrim, base(0.03), tilt, 0.008);
    atHead(new THREE.TorusGeometry(0.29, 0.012, 6, 40, Math.PI).rotateZ(Math.PI).rotateX(Math.PI / 2 - 0.5), mTrim, base(0.22), tilt, 0);
    const visor = new THREE.CylinderGeometry(0.29, 0.29, 0.02, 32, 1, false, -0.9, 1.8); visor.scale(1, 1, 1.25);
    atHead(visor, T('#111113', {roughness: 0.3}), base(0.0).add(new THREE.Vector3(0, 0, 0.02)), new THREE.Euler(0.12, 0, 0), 0.008);
    atHead(new THREE.SphereGeometry(0.045, 12, 8), mTrim, base(H - 0.1).add(new THREE.Vector3(0, 0, 0.28)), tilt, 0.006);
    const pl = new THREE.SphereGeometry(0.07, 14, 10); pl.scale(0.8, 2.2, 0.8);
    atHead(pl, T(C.plume ?? '#f4f1ea', knit), base(H + 0.12).add(new THREE.Vector3(0, 0, 0.2)), new THREE.Euler(0.2, 0, 0), 0.01);
  } else if (C.hat === 'bicorne') {
    // oficial: sombrero de dos picos puesto de lado a lado, borde dorado y escarapela
    const sh = new THREE.Shape(); sh.moveTo(-0.62, 0); sh.quadraticCurveTo(-0.3, 0.06, 0, 0.36); sh.quadraticCurveTo(0.3, 0.06, 0.62, 0); sh.quadraticCurveTo(0, 0.12, -0.62, 0);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.2, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 18}); g.translate(0, 0, -0.1);
    atHead(g, mHat, hatC.clone().add(new THREE.Vector3(0, R * 0.78, -0.02)), new THREE.Euler(-0.08, 0, 0), 0.014);
    const sh2 = new THREE.Shape(); sh2.moveTo(-0.64, 0); sh2.quadraticCurveTo(-0.3, 0.07, 0, 0.38); sh2.quadraticCurveTo(0.3, 0.07, 0.64, 0); sh2.quadraticCurveTo(0.3, 0.05, 0, 0.33); sh2.quadraticCurveTo(-0.3, 0.05, -0.64, 0);
    const g2 = new THREE.ExtrudeGeometry(sh2, {depth: 0.27, bevelEnabled: false, curveSegments: 18}); g2.translate(0, 0, -0.135);
    atHead(g2, mTrim, hatC.clone().add(new THREE.Vector3(0, R * 0.78, -0.02)), new THREE.Euler(-0.08, 0, 0), 0);
    atHead(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20).rotateX(Math.PI / 2), T('#151515'), hatC.clone().add(new THREE.Vector3(0.18, R * 0.78 + 0.12, 0.13)), new THREE.Euler(-0.08, 0, 0), 0.006);
    atHead(new THREE.CylinderGeometry(0.04, 0.04, 0.024, 16).rotateX(Math.PI / 2), mTrim, hatC.clone().add(new THREE.Vector3(0.18, R * 0.78 + 0.12, 0.14)), new THREE.Euler(-0.08, 0, 0), 0);
    if (C.plume) { const pl = new THREE.SphereGeometry(0.1, 14, 10); pl.scale(2.6, 0.7, 0.9); atHead(pl, T(C.plume, knit), hatC.clone().add(new THREE.Vector3(0, R * 0.78 + 0.36, -0.02)), new THREE.Euler(), 0.01); }
  } else if (C.hat === 'kasket') {
    // infantería: casco de cuero con placa de latón al frente
    atHead(new THREE.SphereGeometry(R * 1.04, 40, 18, 0, Math.PI * 2, 0, Math.PI * 0.44), mHat, hatC.clone(), new THREE.Euler(-0.12, 0, 0), 0.014);
    atHead(new THREE.TorusGeometry(R * 1.04 * Math.sin(Math.PI * 0.44), 0.025, 8, 44).rotateX(Math.PI / 2), mTrim, hatC.clone().add(new THREE.Vector3(0, R * 1.04 * Math.cos(Math.PI * 0.44), 0)), new THREE.Euler(-0.12, 0, 0), 0.008);
    const ps = new THREE.Shape(); ps.moveTo(-0.17, 0); ps.lineTo(0.17, 0); ps.lineTo(0.15, 0.2); ps.quadraticCurveTo(0, 0.36, -0.15, 0.2); ps.lineTo(-0.17, 0);
    const pg = new THREE.ExtrudeGeometry(ps, {depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2});
    atHead(pg, mHat, hatC.clone().add(new THREE.Vector3(0, R * 0.62, R * 0.62)), new THREE.Euler(-0.6, 0, 0), 0.01);
    const em = new THREE.CircleGeometry(0.08, 20); em.scale(0.8, 1, 1);
    atHead(em, mTrim, hatC.clone().add(new THREE.Vector3(0, R * 0.62 + 0.13 * Math.cos(0.6), R * 0.62 + 0.045 - 0.13 * Math.sin(0.6) + 0.01)), new THREE.Euler(-0.6, 0, 0), 0);
    atHead(new THREE.CylinderGeometry(R * 1.05, R * 1.05, 0.02, 40, 1, false, -0.9, 1.8).scale(1, 1, 1.15), mHat, hatC.clone().add(new THREE.Vector3(0, R * 0.32, 0.03)), new THREE.Euler(0.15, 0, 0), 0.008);
  } else if (C.hat === 'turban') {
    // turbante enrollado con copa roja y pluma
    const mT = T(C.hatColor ?? '#f1ece0', knit);
    for (let k = 0; k < 4; k++) atHead(new THREE.TorusGeometry(R * (0.86 - k * 0.1), 0.075, 12, 40).rotateX(Math.PI / 2).rotateZ(k % 2 ? 0.08 : -0.08), mT, hatC.clone().add(new THREE.Vector3(0, R * (0.55 + k * 0.17), -0.01)), new THREE.Euler(-0.1, 0, 0), 0.01);
    atHead(new THREE.SphereGeometry(R * 0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), T(C.hatTrim ?? '#b8282a', knit), hatC.clone().add(new THREE.Vector3(0, R * 1.08, -0.02)), new THREE.Euler(), 0.01);
    atHead(new THREE.OctahedronGeometry(0.05), T('#3fbf7f', {metalness: 0.4, roughness: 0.2}), hatC.clone().add(new THREE.Vector3(0, R * 0.95, R * 0.74)), new THREE.Euler(), 0.005);
    if (C.plume) { const pl = new THREE.SphereGeometry(0.06, 12, 8); pl.scale(0.7, 2.6, 0.7); atHead(pl, T(C.plume), hatC.clone().add(new THREE.Vector3(0, R * 1.25, R * 0.6)), new THREE.Euler(0.4, 0, 0), 0.008); }
  } else if (C.hat === 'widehat') {
    // comerciante: sombrero de fieltro de ala ancha
    const mF = T(C.hatColor ?? '#5a3f2a', {...knit, roughness: 0.95});
    atHead(new THREE.CylinderGeometry(0.62, 0.62, 0.035, 40), mF, hatC.clone().add(new THREE.Vector3(0, R * 0.7, 0)), new THREE.Euler(-0.1, 0, 0.05), 0.01);
    atHead(new THREE.CylinderGeometry(0.25, 0.29, 0.24, 30), mF, hatC.clone().add(new THREE.Vector3(0, R * 0.7 + 0.13, -0.01)), new THREE.Euler(-0.1, 0, 0.05), 0.012);
    atHead(new THREE.CylinderGeometry(0.292, 0.292, 0.05, 30), T(C.hatTrim ?? '#2a1d14'), hatC.clone().add(new THREE.Vector3(0, R * 0.7 + 0.05, -0.005)), new THREE.Euler(-0.1, 0, 0.05), 0);
  }
  else if (C.hat === 'bowler' || C.hat === 'boater') {
    // bombín (copa redonda) o canotié de paja (copa plana con cinta)
    const straw = C.hat === 'boater';
    const mF = T(C.hatColor ?? (straw ? '#e8cf8a' : '#1c1c20'), straw ? {...knit, roughness: 0.9} : {roughness: 0.45, ...leather});
    const by = hatC.clone().add(new THREE.Vector3(0, R * 0.74, -0.01)), e = new THREE.Euler(-0.08, 0, 0);
    atHead(new THREE.CylinderGeometry(straw ? 0.48 : 0.42, straw ? 0.48 : 0.42, 0.03, 40), mF, by, e, 0.01);
    if (straw) atHead(new THREE.CylinderGeometry(0.27, 0.28, 0.16, 32), mF, by.clone().add(new THREE.Vector3(0, 0.09, 0)), e, 0.012);
    else atHead(new THREE.SphereGeometry(0.29, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 1.05, 1), mF, by.clone().add(new THREE.Vector3(0, 0.01, 0)), e, 0.012);
    atHead(new THREE.CylinderGeometry(straw ? 0.283 : 0.293, straw ? 0.283 : 0.293, 0.05, 32), T(C.hatTrim ?? (straw ? '#2a3f7a' : '#3a2a20')), by.clone().add(new THREE.Vector3(0, 0.045, 0)), e, 0);
  } else if (C.hat === 'beret') {
    // boina ladeada
    const g = new THREE.SphereGeometry(0.36, 32, 14); g.scale(1, 0.32, 1);
    atHead(g, T(C.hatColor ?? '#1e2430', knit), hatC.clone().add(new THREE.Vector3(0.04, R * 0.86, -0.02)), new THREE.Euler(-0.12, 0, -0.18), 0.012);
    atHead(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 8), T(C.hatColor ?? '#1e2430'), hatC.clone().add(new THREE.Vector3(0.06, R * 0.86 + 0.13, -0.02)), new THREE.Euler(0, 0, -0.18), 0.004);
  } else if (C.hat === 'cap') {
    // gorra corta de corredor con visera
    const mC = T(C.hatColor ?? '#f2efe6', knit);
    atHead(new THREE.SphereGeometry(R * 1.03, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.36), mC, hatC.clone(), new THREE.Euler(-0.18, 0, 0), 0.012);
    const v = new THREE.CylinderGeometry(0.3, 0.3, 0.018, 28, 1, false, -0.85, 1.7); v.scale(1, 1, 1.3);
    atHead(v, T(C.hatTrim ?? '#2a2a2e'), hatC.clone().add(new THREE.Vector3(0, R * 0.55, 0.05)), new THREE.Euler(0.2, 0, 0), 0.008);
  } else if (C.hat === 'ladyhat') {
    // sombrero de dama: ala muy ancha, cinta y flores
    const mF = T(C.hatColor ?? '#f3ece0', {...knit, roughness: 0.9});
    const by = hatC.clone().add(new THREE.Vector3(0, R * 0.72, -0.02)), e = new THREE.Euler(-0.14, 0, 0.06);
    atHead(new THREE.CylinderGeometry(0.7, 0.66, 0.03, 44), mF, by, e, 0.01);
    atHead(new THREE.CylinderGeometry(0.27, 0.3, 0.18, 30), mF, by.clone().add(new THREE.Vector3(0, 0.1, 0)), e, 0.012);
    atHead(new THREE.CylinderGeometry(0.305, 0.305, 0.06, 30), T(C.hatTrim ?? '#c94a6a'), by.clone().add(new THREE.Vector3(0, 0.05, 0)), e, 0);
    const fl = T(C.flowers ?? '#e8577a', {roughness: 0.6});
    for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.42; atHead(new THREE.IcosahedronGeometry(0.06, 1), k % 2 ? T('#f6d04d') : fl, by.clone().add(new THREE.Vector3(Math.sin(a) * 0.3, 0.1, Math.cos(a) * 0.3)), e, 0.006); }
  }
  const mHatK = T('#ffffff', {map: hatTex, ...knit});
  const mCuffB = T(PALETTE.scarfA, knit), mPom = T(PALETTE.hatFur, knit);
  const hatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, 0, 0));
  if (C.hat === 'chullo') {
  part(new THREE.SphereGeometry(R * 1.05, 44, 22, 0, Math.PI * 2, 0, Math.PI * 0.5), mHatK, new THREE.Matrix4().compose(hatC, hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.016);
  part(new THREE.TorusGeometry(R * 1.05, 0.04, 12, 48).rotateX(Math.PI / 2), mCuffB, new THREE.Matrix4().compose(hatC, hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.012);
  part(new THREE.IcosahedronGeometry(0.1, 2), mPom, new THREE.Matrix4().compose(hatC.clone().add(new THREE.Vector3(0, R * 1.05 + 0.06, -0.035)), hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.012);
  for (const s of [-1, 1]) {
    const flap = new THREE.SphereGeometry(R * 1.06, 18, 10, (s > 0 ? Math.PI + 0.14 : -0.14) - 0.3, 0.6, Math.PI * 0.5, Math.PI * 0.24); // tapa la oreja, un poco hacia atrás
    part(flap, mHatK, new THREE.Matrix4().compose(hatC, hatQ, new THREE.Vector3(1, 1, 1)), headB, 0.012);
  }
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
  if (C.scarf) {
  const scarfTex = stripes(C.scarf[0], C.scarf[1], true, 1); scarfTex.repeat.set(1 / 0.12, 1 / 0.12);
  const mScarf = T('#ffffff', {map: scarfTex, side: THREE.DoubleSide, ...knit});
  // vuelta de la bufanda alrededor del cuello
  const wrapTex = stripes(C.scarf[0], C.scarf[1], false, 6);
  part(new THREE.TorusGeometry(0.165, 0.06, 14, 36).rotateX(Math.PI / 2).scale(1, 1.15, 0.88), T('#ffffff', {map: wrapTex, ...knit}), new THREE.Matrix4().makeTranslation(cc.x, top + 0.01, cc.z + 0.012), bone('Chest'), 0.013);
  const scarfW = (i: number) => 0.1 + 0.012 * Math.sin(i * 1.3);
  if (cloth) chain(mark(new THREE.Vector3(cc.x + 0.07, top - 0.03, cc.z + 0.17), bone('Chest')), 14, 0.055, scarfW, 0.02, mScarf, new THREE.Vector3(0.12, -1, 0.25), 0.9, 0.986, 'coat', 'fringe');
  if (cloth) chain(mark(new THREE.Vector3(cc.x - 0.05, top - 0.02, cc.z + 0.16), bone('Chest')), 11, 0.055, scarfW, 0.02, mScarf, new THREE.Vector3(-0.05, -1, 0.3), 0.9, 0.986, 'coat', 'fringe');
  }
  // cordones de las orejeras (salen de la punta de cada orejera)
  if (C.hat === 'chullo' && cloth) for (const s of [-1, 1]) {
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
    const legGeo = new THREE.CapsuleGeometry(C.pants ? 0.068 : 0.026, LEG0, 6, 12);
    const leg = new THREE.Mesh(legGeo, C.pants ? T(C.pants, wool) : mLimb); leg.castShadow = true; leg.add(new THREE.Mesh(legGeo, outlineMat(0.009)));
    worldParts.add(leg);
    return {m: g, leg, lower, foot, offQ};
  });

  // ---- movimientos ----
  const mixer = new THREE.AnimationMixer(model);
  const clips: Record<ClipName, THREE.AnimationAction> = {} as any;
  for (const c of ALL_CLIPS) {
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

  function pose(t: number, x: number, z: number, yaw: number, y = 0) {
    group.position.set(x, 0.042 + y, z);
    group.rotation.set(0, yaw, 0);
    const ws = script.acts(t);
    const total: Record<string, {w: number; time: number}> = {};
    for (const w of ws) {
      if (!total[w.clip] || w.w > total[w.clip].w) total[w.clip] = {w: (total[w.clip]?.w ?? 0) + w.w, time: w.time};
      else total[w.clip].w += w.w;
    }
    for (const c of ALL_CLIPS) {
      const a = clips[c], d = a.getClip().duration, tt = total[c];
      a.enabled = !!tt; a.setEffectiveWeight(tt ? tt.w : 0);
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
    const g = script.arms(t);
    for (const s of ['L', 'R'] as const) {
      const a = g[s], side = s === 'L' ? 1 : -1;
      turnBone(bone('UpperArm' + s), -a.fwd, side * a.twist, side * a.lift);
      turnBone(bone('LowerArm' + s), -a.bend, 0, side * a.bend * 0.25);
    }
    // cabeza: mirar arriba / girar / inclinar
    const ln = script.lean?.(t);
    if (ln) turnBone(bone('Torso'), ln.fwd, 0, ln.side);
    const look = script.look(t);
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
    const t0 = Math.max(t - SIM_WARM, Math.min(t, script.start?.(t) ?? -1e9)), n = Math.round((t - t0) / SIM_DT);
    const at = (tk: number) => { const p = script.pos(tk); pose(tk, p.x, p.z, p.yaw, p.y); };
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

  // ---- objetos en las manos y a la espalda ----
  const props: Partial<Record<Prop, THREE.Object3D>> = {};
  const wood = assets ? {map: assets.tex.weathered_planks.map, normalMap: assets.tex.weathered_planks.normalMap} : {};
  const mWood = T('#7a4a2a', {...wood, roughness: 0.6}), mIron = T('#4a4c52', {metalness: 0.85, roughness: 0.35}), mBrass = T('#d4a23a', {metalness: 0.8, roughness: 0.3});
  const musketGeo = () => {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], ol = 0.006) => { const k = new THREE.Mesh(geo, m); k.position.set(...p); k.castShadow = true; if (ol) k.add(new THREE.Mesh(geo, outlineMat(ol))); g.add(k); return k; };
    add(new THREE.BoxGeometry(0.05, 0.1, 0.42).translate(0, -0.02, 0), mWood, [0, 0, -0.32]); // culata
    add(new THREE.BoxGeometry(0.04, 0.05, 0.75), mWood, [0, 0.01, 0.25]);
    add(new THREE.CylinderGeometry(0.016, 0.018, 1.05, 10).rotateX(Math.PI / 2), mIron, [0, 0.045, 0.42]);
    add(new THREE.BoxGeometry(0.03, 0.05, 0.06), mBrass, [0, 0.03, 0.0], 0.004);
    add(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6).rotateX(Math.PI / 2), mIron, [0, 0.045, 1.08], 0); // bayoneta
    return g;
  };
  const handPose = (clip: ClipName, tm: number, s: 'L' | 'R', worldQ: THREE.Quaternion, along = 0.07) => {
    // pone el muñeco en esa pose, mide la muñeca y devuelve dónde va el objeto en el espacio del hueso
    for (const [o, p, q, sc] of bindPose) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); }
    for (const c of ALL_CLIPS) { clips[c].enabled = c === clip; clips[c].setEffectiveWeight(c === clip ? 1 : 0); clips[c].time = c === clip ? tm : 0; }
    mixer.update(0); { const mx = mixer as any, ai = mx._accuIndex; for (const pm of mx._bindings) pm.binding.setValue(pm.buffer, (ai + 1) * pm.valueSize); }
    group.position.set(0, 0, 0); group.rotation.set(0, 0, 0); group.updateMatrixWorld(true);
    const w = bone('Wrist' + s), mid = bone('Middle1' + s).getWorldPosition(V()), wpos = w.getWorldPosition(V());
    const center = wpos.clone().addScaledVector(mid.sub(wpos).normalize(), along);
    const o = new THREE.Object3D(); w.add(o);
    o.position.copy(w.worldToLocal(center));
    o.quaternion.copy(w.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(worldQ));
    const ws = w.getWorldScale(V()); o.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); // los huesos vienen escalados: el objeto conserva su tamaño real
    return o;
  };
  for (const pr of C.props ?? []) {
    let o: THREE.Object3D;
    if (pr === 'musket') { o = handPose('Idle_Gun_Pointing', 0.5, 'R', new THREE.Quaternion()); o.add(musketGeo()); }
    else if (pr === 'musketBack') {
      // al hombro, cruzado a la espalda
      o = new THREE.Object3D(); const ch = bone('Chest'); ch.add(o);
      const p = new THREE.Vector3(cc.x - 0.05, top - 0.25, cc.z - 0.26);
      o.position.copy(ch.worldToLocal(p.clone()));
      o.quaternion.copy(ch.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.25, 0, 0.45))));
      const ws = ch.getWorldScale(V()); o.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
      o.add(musketGeo());
    } else if (pr === 'saber') {
      o = handPose('Idle_Sword', 0.5, 'R', new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, 0)));
      const g = new THREE.Group();
      const blade = new THREE.Shape(); blade.moveTo(-0.022, 0); blade.lineTo(0.022, 0); blade.quadraticCurveTo(0.05, 0.4, -0.01, 0.82); blade.quadraticCurveTo(0.01, 0.4, -0.022, 0);
      const bg = new THREE.ExtrudeGeometry(blade, {depth: 0.008, bevelEnabled: false}); bg.translate(0, 0.06, -0.004);
      const b = new THREE.Mesh(bg, T('#d9dde2', {metalness: 0.95, roughness: 0.15})); b.castShadow = true; b.add(new THREE.Mesh(bg, outlineMat(0.005))); g.add(b);
      const gd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.04), mBrass); gd.position.y = 0.05; g.add(gd);
      g.rotation.x = -Math.PI / 2; o.add(g);
    } else if (pr === 'cup') {
      o = handPose('Idle', 0.5, 'L', new THREE.Quaternion(), 0.09);
      const cg = new THREE.CylinderGeometry(0.06, 0.05, 0.13, 16); const cm = new THREE.Mesh(cg, T('#b9bcc2', {metalness: 0.8, roughness: 0.35})); cm.position.set(0, 0.02, 0.06); cm.add(new THREE.Mesh(cg, outlineMat(0.006))); o.add(cm);
      const liq = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16).rotateX(-Math.PI / 2), T('#c98a2a', {roughness: 0.1})); liq.position.set(0, 0.078, 0.06); o.add(liq);
    } else if (pr === 'bottle') {
      o = handPose('Idle', 0.5, 'L', new THREE.Quaternion(), 0.09);
      const bg = new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.065, 0.14], [0.03, 0.2], [0.022, 0.28], [0.024, 0.3], [0, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 16);
      const bm = new THREE.Mesh(bg, T('#2f6b3a', {roughness: 0.15, metalness: 0.1})); bm.position.set(0, -0.06, 0.07); bm.add(new THREE.Mesh(bg, outlineMat(0.005))); o.add(bm);
    } else if (pr === 'apple') {
      o = handPose('Idle', 0.5, 'L', new THREE.Quaternion(), 0.1);
      const ag = new THREE.SphereGeometry(0.075, 16, 12); ag.scale(1, 0.9, 1);
      const am = new THREE.Mesh(ag, T('#8a7a2a', {roughness: 0.5})); am.position.set(0, 0.03, 0.06); am.add(new THREE.Mesh(ag, outlineMat(0.006))); o.add(am);
      const sp = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), T('#4a3a1a')); sp.position.set(0.05, 0.05, 0.11); sp.lookAt(0.2, 0.1, 0.5); o.add(sp); // mancha podrida
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 5), T('#4a3020')); st.position.set(0, 0.11, 0.06); o.add(st);
    } else if (pr === 'pistol') {
      o = handPose('Idle_Gun_Pointing', 0.5, 'R', new THREE.Quaternion());
      const g = new THREE.Group();
      const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], r = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(...p); k.rotation.x = r; k.castShadow = true; k.add(new THREE.Mesh(geo, outlineMat(0.005))); g.add(k); };
      add(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 10).rotateX(Math.PI / 2), mIron, [0, 0.05, 0.1]);
      add(new THREE.BoxGeometry(0.04, 0.12, 0.06), mWood, [0, -0.01, -0.01], 0.3);
      o.add(g);
    } else {
      // farol que cuelga de la mano
      o = handPose('Idle', 0.5, 'L', new THREE.Quaternion(), 0.06);
      const lg = new THREE.Group(); lg.position.y = -0.2; o.add(lg);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.14), T('#2a2a2e', {metalness: 0.7, roughness: 0.4, transparent: true, opacity: 0.35})); lg.add(frame);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({color: '#ffd27a'})); glow.name = 'glow'; lg.add(glow);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.07, 4).rotateY(Math.PI / 4), T('#2a2a2e', {metalness: 0.7})); cap.position.y = 0.135; lg.add(cap);
      const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 6, 12, Math.PI), mIron); hnd.position.y = 0.17; lg.add(hnd);
    }
    o.visible = false; props[pr] = o;
  }
  for (const [o, p, q, sc] of bindPose) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); }

  // la cabeza brilla un poco de día (como la referencia); de noche se apaga para no parecer una lámpara
  const headGlow = 0.28;
  function setNight(k: number) { mHead.emissiveIntensity = headGlow * (1 - k * 0.85); }
  function setVisible(v: boolean) { group.visible = v; worldParts.visible = v; }
  const muzzleV = V();
  function muzzle() { const o = props.musket; if (!o || !o.visible) return null; return o.localToWorld(muzzleV.set(0, 0.045, 0.96)); }
  let lastFace = '';

  function update(t: number, x: number, z: number, yaw: number, sc?: ActorScript) {
    if (sc) script = sc;
    const pr = script.props?.(t) ?? {};
    for (const k of Object.keys(props) as Prop[]) props[k]!.visible = !!pr[k];
    if (chains.length) simulate(t);
    const pp = script.pos(t);
    pose(t, x, z, yaw, pp.y);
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
    const f = script.face(t);
    const ex: FaceExtra = {brows: f.brows, mustache: C.mustache, beard: C.beard};
    const key = faceKey(f.eyes, f.mouth, f.talk, f.pupil, t, ex);
    if (key !== lastFace) { drawFace(ctx, f.eyes, f.mouth, f.talk, f.pupil, t, ex); faceTex.needsUpdate = true; lastFace = key; }
  }
  return {group, worldParts, update, setVisible, setNight, muzzle};
}
