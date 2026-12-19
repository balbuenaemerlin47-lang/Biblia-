import * as THREE from 'three';
import {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {outlineMat, toon} from './materials';
import {drawFace, FACE_H, FACE_W} from './face';
import {actWeights, Clip, face, headLook} from './timeline';

// Personaje: esqueleto y movimientos de un modelo gratis (CC0, Quaternius),
// con un cuerpo nuevo hecho con código: cabeza redonda blanca con cara de dibujo,
// brazos y piernas finitos, abrigo y gorro. El cuerpo original se oculta.
export const PALETTE = {head: '#f6f3ec', coat: '#2f58a8', coatDark: '#22427f', legs: '#2a2a2e', shoes: '#c9352b', hands: '#f6f3ec', hat: '#f28a1e', hatBand: '#d46f0f'};

export type Character = {
  group: THREE.Group;
  worldParts: THREE.Group;
  update: (t: number, x: number, z: number, yaw: number) => void;
};

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function buildCharacter(gltf: GLTF): Character {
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

  const parts: THREE.Mesh[] = [];
  function part(geo: THREE.BufferGeometry, mat: THREE.Material, at: THREE.Matrix4, parent: THREE.Object3D, ol = 0.012) {
    const m = new THREE.Mesh(geo, mat);
    at.decompose(m.position, m.quaternion, m.scale);
    m.castShadow = true;
    if (ol > 0) { const o = new THREE.Mesh(geo, outlineMat(ol)); m.add(o); }
    model.add(m);
    m.updateMatrixWorld(true);
    parent.attach(m);
    parts.push(m);
    return m;
  }
  const capsuleBetween = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D, ol = 0.011) => {
    const len = a.distanceTo(b);
    const geo = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
    const mtx = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    return part(geo, mat, mtx, parent, ol);
  };

  const mCoat = toon(PALETTE.coat), mCoatD = toon(PALETTE.coatDark), mLegs = toon(PALETTE.legs), mShoe = toon(PALETTE.shoes);
  const mHead = toon(PALETTE.head), mHat = toon(PALETTE.hat), mBand = toon(PALETTE.hatBand), mHand = toon(PALETTE.hands);

  // brazos (mangas del abrigo) y piernas
  for (const s of ['L', 'R']) {
    capsuleBetween(wp('UpperArm' + s), wp('LowerArm' + s), 0.05, mCoat, bone('UpperArm' + s));
    capsuleBetween(wp('LowerArm' + s), wp('Wrist' + s), 0.045, mCoat, bone('LowerArm' + s));
    // puño de la manga
    const w = wp('Wrist' + s), mid = wp('Middle1' + s);
    const dir = mid.clone().sub(w).normalize();
    const cuffAt = w.clone().addScaledVector(dir, -0.01);
    part(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 16), mCoatD, new THREE.Matrix4().compose(cuffAt, new THREE.Quaternion().setFromUnitVectors(UP, dir), new THREE.Vector3(1, 1, 1)), bone('LowerArm' + s), 0.01);
    // mano redonda tipo guante
    const hand = new THREE.SphereGeometry(0.068, 20, 14);
    hand.scale(1, 1.15, 0.85);
    part(hand, mHand, new THREE.Matrix4().compose(w.clone().addScaledVector(dir, 0.07), new THREE.Quaternion().setFromUnitVectors(UP, dir), new THREE.Vector3(1, 1, 1)), bone('Wrist' + s), 0.012);
    capsuleBetween(wp('UpperLeg' + s), wp('LowerLeg' + s), 0.042, mLegs, bone('UpperLeg' + s));
  }

  // abrigo: forma de campana del cuello a la cadera
  const neck = wp('Neck'), hips = wp('Hips');
  const top = neck.y + 0.02, bottom = hips.y - 0.17;
  const prof: THREE.Vector2[] = [];
  const pts: [number, number][] = [[0.0, 1.0], [0.1, 1.0], [0.155, 0.95], [0.185, 0.85], [0.185, 0.6], [0.2, 0.35], [0.235, 0.08], [0.24, 0.0], [0.0, 0.0]];
  for (const [r, f] of pts.reverse()) prof.push(new THREE.Vector2(r, bottom + (top - bottom) * f));
  const coatGeo = new THREE.LatheGeometry(prof, 28);
  coatGeo.scale(1, 1, 0.78);
  coatGeo.computeVertexNormals();
  const coatCenter = new THREE.Vector3((neck.x + hips.x) / 2, 0, (neck.z + hips.z) / 2 - 0.005);
  part(coatGeo, mCoat, new THREE.Matrix4().makeTranslation(coatCenter.x, 0, coatCenter.z), bone('Torso'), 0.013);
  // cuello del abrigo y botones
  part(new THREE.TorusGeometry(0.11, 0.035, 10, 24).rotateX(Math.PI / 2).scale(1, 1, 0.85), mCoatD, new THREE.Matrix4().makeTranslation(coatCenter.x, top - 0.005, coatCenter.z), bone('Chest'), 0.01);
  const zFront = (y: number) => {
    const f = (y - bottom) / (top - bottom);
    let r = 0.185;
    for (let i = 0; i < pts.length - 1; i++) { /* aproximado */ }
    if (f < 0.35) r = 0.2 + (0.35 - f) * 0.12;
    return coatCenter.z + r * 0.78 + 0.004;
  };
  for (const f of [0.72, 0.5, 0.28]) {
    const y = bottom + (top - bottom) * f;
    part(new THREE.SphereGeometry(0.022, 10, 8), mBand, new THREE.Matrix4().makeTranslation(coatCenter.x, y, zFront(y)), bone('Torso'), 0.006);
  }

  // cabeza grande y redonda
  const headB = bone('Head');
  const hp = wp('Head');
  const R = 0.35;
  const hc = new THREE.Vector3(hp.x, hp.y + R * 0.78, hp.z + 0.02);
  part(new THREE.SphereGeometry(R, 48, 32), mHead, new THREE.Matrix4().makeTranslation(hc.x, hc.y, hc.z), headB, 0.015);
  // cara: lámina curva pegada al frente de la cabeza, con textura dibujada en canvas
  const canvas = document.createElement('canvas');
  canvas.width = FACE_W; canvas.height = FACE_H;
  const ctx = canvas.getContext('2d')!;
  const faceTex = new THREE.CanvasTexture(canvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  const PHI = 1.9, TH0 = 0.36 * Math.PI, TH = 0.5 * Math.PI;
  const faceGeo = new THREE.SphereGeometry(R * 1.004, 40, 32, Math.PI / 2 - PHI / 2, PHI, TH0, TH);
  const faceMat = new THREE.MeshBasicMaterial({map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.copy(hc);
  faceMesh.renderOrder = 2;
  model.add(faceMesh); faceMesh.updateMatrixWorld(true); headB.attach(faceMesh);
  // gorro de lana con pompón (diseño propio)
  const hatGeo = new THREE.SphereGeometry(R * 1.035, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.36);
  part(hatGeo, mHat, new THREE.Matrix4().compose(hc.clone().add(new THREE.Vector3(0, 0.0, -0.01)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.18, 0, 0)), new THREE.Vector3(1, 1, 1)), headB, 0.014);
  const bandR = R * 1.035 * Math.sin(Math.PI * 0.36);
  const bandY = R * 1.035 * Math.cos(Math.PI * 0.36);
  const band = new THREE.TorusGeometry(bandR, 0.045, 12, 40).rotateX(Math.PI / 2).translate(0, bandY, 0);
  band.rotateX(-0.18);
  part(band, mBand, new THREE.Matrix4().makeTranslation(hc.x, hc.y, hc.z - 0.01), headB, 0.012);
  const pom = new THREE.Vector3(0, R * 1.08, 0).applyEuler(new THREE.Euler(-0.18, 0, 0)).add(hc);
  part(new THREE.SphereGeometry(0.075, 18, 12), mBand, new THREE.Matrix4().makeTranslation(pom.x, pom.y, pom.z - 0.01), headB, 0.012);

  // zapatos y pierna de abajo: siguen al hueso del pie (como el modelo original) para que el pie
  // apoyado no salte; la pierna se estira de la rodilla al tobillo cada cuadro.
  const LEG0 = 0.45;
  const shoes = ['L', 'R'].map((s) => {
    const lower = bone('LowerLeg' + s), foot = bone('Foot' + s);
    const footQ = foot.getWorldQuaternion(new THREE.Quaternion());
    const offQ = footQ.clone().invert();
    const geo = new THREE.SphereGeometry(0.08, 20, 14);
    geo.scale(0.95, 0.7, 1.55); geo.translate(0, 0.055, 0.05);
    const m = new THREE.Mesh(geo, mShoe);
    m.castShadow = true;
    m.add(new THREE.Mesh(geo, outlineMat(0.012)));
    worldParts.add(m);
    const legGeo = new THREE.CapsuleGeometry(0.038, LEG0, 6, 14);
    const leg = new THREE.Mesh(legGeo, mLegs);
    leg.castShadow = true;
    leg.add(new THREE.Mesh(legGeo, outlineMat(0.011)));
    worldParts.add(leg);
    return {m, leg, lower, foot, offQ};
  });
  // movimientos
  const mixer = new THREE.AnimationMixer(model);
  const clips: Record<Clip, THREE.AnimationAction> = {} as any;
  for (const c of ['Walk', 'Idle', 'Wave', 'Interact'] as Clip[]) {
    const clip = gltf.animations.find((a) => a.name.endsWith('|' + c))!;
    const act = mixer.clipAction(clip);
    act.play(); act.setEffectiveWeight(0);
    clips[c] = act;
  }
  // pose de reposo de cada hueso: se restaura antes de cada cuadro para que nada se acumule
  const bindPose: [THREE.Object3D, THREE.Vector3, THREE.Quaternion, THREE.Vector3][] = [];
  model.traverse((o) => { if ((o as THREE.Bone).isBone) bindPose.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), charQ = new THREE.Quaternion();

  function update(t: number, x: number, z: number, yaw: number) {
    group.position.set(x, 0.042, z);
    group.rotation.set(0, yaw, 0);
    const ws = actWeights(t);
    const total: Record<string, {w: number; time: number}> = {};
    for (const w of ws) {
      if (!total[w.clip] || w.w > total[w.clip].w) total[w.clip] = {w: (total[w.clip]?.w ?? 0) + w.w, time: w.time};
      else total[w.clip].w += w.w;
    }
    for (const c of Object.keys(clips) as Clip[]) {
      const a = clips[c];
      const d = a.getClip().duration;
      const tt = total[c];
      a.setEffectiveWeight(tt ? tt.w : 0);
      a.time = tt ? ((tt.time % d) + d) % d : 0;
    }
    for (const [o, p, q, sc] of bindPose) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); }
    mixer.update(0);
    group.updateMatrixWorld(true);
    // mirar hacia arriba / girar la cabeza
    const look = headLook(t);
    if (look.up || look.turn) {
      charQ.setFromEuler(new THREE.Euler(0, yaw, 0));
      const off = new THREE.Quaternion().setFromEuler(new THREE.Euler(-look.up, look.turn, 0, 'YXZ'));
      const offW = charQ.clone().multiply(off).multiply(charQ.clone().invert());
      const neckB = bone('Neck');
      for (const [b, k] of [[neckB, 0.4], [headB, 0.6]] as [THREE.Object3D, number][]) {
        const partial = new THREE.Quaternion().slerp(offW, k);
        b.getWorldQuaternion(tmpQ);
        b.parent!.getWorldQuaternion(tmpQ2);
        b.quaternion.copy(tmpQ2.invert().multiply(partial.multiply(tmpQ)));
        b.updateMatrixWorld(true);
      }
    }
    group.updateMatrixWorld(true);
    for (const s of shoes) {
      s.foot.getWorldPosition(s.m.position);
      s.foot.getWorldQuaternion(tmpQ);
      s.m.quaternion.copy(tmpQ.multiply(s.offQ));
      const knee = s.lower.getWorldPosition(new THREE.Vector3());
      const ankle = s.m.position.clone().add(new THREE.Vector3(0, 0.06, 0));
      const len = knee.distanceTo(ankle);
      s.leg.position.copy(knee).add(ankle).multiplyScalar(0.5);
      s.leg.quaternion.setFromUnitVectors(UP, ankle.clone().sub(knee).normalize());
      s.leg.scale.set(1, len / LEG0, 1);
    }
    const f = face(t);
    drawFace(ctx, f.eyes, f.mouth, f.talk, f.pupil, t);
    faceTex.needsUpdate = true;
  }
  return {group, worldParts, update};
}
