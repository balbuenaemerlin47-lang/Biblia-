import * as THREE from 'three';
import {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {outlineMat, toon} from './materials';
import {drawFace, FACE_H, FACE_W} from './face';
import {actWeights, charPos, Clip, face, headLook} from './timeline';

// Personaje: esqueleto y movimientos de un modelo gratis (CC0, Quaternius),
// con un cuerpo nuevo hecho con código: cabeza redonda blanca con cara de dibujo,
// brazos y piernas finitos, abrigo y gorro. El cuerpo original se oculta.
// Personaje del canal: gorra plana de tweed, abrigo verde oliva, corbata roja larguísima con rayas
// doradas (se mueve con física: sigue al cuerpo con retraso, se pasa de largo y se asienta), botas marrones.
export const PALETTE = {head: '#f6f3ec', coat: '#5f7d3a', coatDark: '#465e2a', legs: '#2a2a2e', shoes: '#7a4a2a', hands: '#f6f3ec', hat: '#7a7068', hatBand: '#5a524b', buttons: '#d8b04a', tie: '#d23a32', tieStripe: '#f2c84a', tieKnot: '#a82a24'};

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
  const mHead = toon(PALETTE.head), mHat = toon(PALETTE.hat), mBand = toon(PALETTE.hatBand), mHand = toon(PALETTE.hands), mBtn = toon(PALETTE.buttons);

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
  const coatMesh = part(coatGeo, mCoat, new THREE.Matrix4().makeTranslation(coatCenter.x, 0, coatCenter.z), bone('Torso'), 0.013);
  const coatProf = prof.slice(1, -1).map((v) => [v.y, v.x] as [number, number]); // [y, radio] de abajo arriba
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
    part(new THREE.SphereGeometry(0.022, 10, 8), mBtn, new THREE.Matrix4().makeTranslation(coatCenter.x, y, zFront(y)), bone('Torso'), 0.006);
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
  // gorra plana de tweed con visera (diseño propio)
  const capQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.16, 0, 0));
  const crown = new THREE.SphereGeometry(R * 1.07, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.4);
  crown.scale(1.1, 0.92, 1.18);
  part(crown, mHat, new THREE.Matrix4().compose(hc.clone().add(new THREE.Vector3(0, 0.035, 0.05)), capQ, new THREE.Vector3(1, 1, 1)), headB, 0.014);
  const capRim = R * 1.07 * Math.sin(Math.PI * 0.4), capY = R * 1.07 * Math.cos(Math.PI * 0.4);
  const rim = new THREE.TorusGeometry(capRim * 1.02, 0.022, 10, 40).rotateX(Math.PI / 2).scale(1.1, 1, 1.18).translate(0, capY * 0.92, 0);
  part(rim, mBand, new THREE.Matrix4().compose(hc.clone().add(new THREE.Vector3(0, 0.035, 0.05)), capQ, new THREE.Vector3(1, 1, 1)), headB, 0.01);
  const visor = new THREE.CylinderGeometry(0.23, 0.23, 0.03, 32, 1, false, -Math.PI / 2, Math.PI);
  visor.scale(1.15, 1, 0.8);
  const visorAt = new THREE.Vector3(0, capY * 0.92 + 0.03, capRim * 1.18 * 0.9 + 0.05).applyQuaternion(capQ).add(hc);
  part(visor, mBand, new THREE.Matrix4().compose(visorAt, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.34, 0, 0)), new THREE.Vector3(1, 1, 1)), headB, 0.012);
  const capBtn = new THREE.Vector3(0, R * 1.07 * 0.92 + 0.035, 0.05).applyQuaternion(capQ).add(hc);
  part(new THREE.SphereGeometry(0.035, 14, 10), mBand, new THREE.Matrix4().makeTranslation(capBtn.x, capBtn.y - 0.005, capBtn.z + 0.015), headB, 0.01);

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
  // ---- corbata larga con física ----
  // Una cadena de puntos (Verlet) colgada del nudo, en espacio del mundo. Cada cuadro se simula desde
  // 1,2 s antes, siempre igual: el resultado depende solo de t (cuadros sueltos y render en paralelo dan lo mismo).
  const TIE_N = 11, TIE_SEG = 0.052, TIE_T = 0.016;
  const knotMark = new THREE.Object3D();
  knotMark.position.set(coatCenter.x, top - 0.035, coatCenter.z + 0.135);
  model.add(knotMark); knotMark.updateMatrixWorld(true); bone('Chest').attach(knotMark);
  const tieTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = PALETTE.tie; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = PALETTE.tieStripe; g.lineWidth = 9;
    for (const o of [-64, 0, 64]) { g.beginPath(); g.moveTo(o - 8, 72); g.lineTo(o + 72, -8); g.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1 / 0.075, 1 / 0.075); tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  const mTie = toon('#ffffff', {map: tieTex}), mKnot = toon(PALETTE.tieKnot);
  const slab = (sh: THREE.Shape) => { const g = new THREE.ExtrudeGeometry(sh, {depth: TIE_T, bevelEnabled: false}); g.translate(0, 0, -TIE_T / 2); return g; };
  const tieW = (i: number) => 0.05 + 0.055 * Math.min(1, i / (TIE_N - 3));
  const tieSegs: THREE.Mesh[] = [];
  for (let i = 0; i < TIE_N - 1; i++) {
    const w0 = tieW(i) / 2, w1 = tieW(i + 1) / 2, L = TIE_SEG * 1.08;
    const sh = i < TIE_N - 2 ? new THREE.Shape([new THREE.Vector2(-w0, 0.004), new THREE.Vector2(w0, 0.004), new THREE.Vector2(w1, -L), new THREE.Vector2(-w1, -L)])
      : new THREE.Shape([new THREE.Vector2(-w0, 0.004), new THREE.Vector2(w0, 0.004), new THREE.Vector2(w0, -L * 0.55), new THREE.Vector2(0, -L * 1.25), new THREE.Vector2(-w0, -L * 0.55)]);
    const g = slab(sh);
    const m = new THREE.Mesh(g, mTie); m.castShadow = true; m.add(new THREE.Mesh(g, outlineMat(0.008)));
    worldParts.add(m); tieSegs.push(m);
  }
  const knotG = slab(new THREE.Shape([new THREE.Vector2(-0.038, 0.03), new THREE.Vector2(0.038, 0.03), new THREE.Vector2(0.026, -0.03), new THREE.Vector2(-0.026, -0.03)]));
  knotG.translate(0, 0, 0.006);
  const knot = new THREE.Mesh(knotG, mKnot); knot.castShadow = true; knot.add(new THREE.Mesh(knotG, outlineMat(0.008))); worldParts.add(knot);
  const coatR = (y: number) => {
    if (y <= coatProf[0][0]) return coatProf[0][1];
    for (let i = 1; i < coatProf.length; i++) if (y <= coatProf[i][0]) { const [y0, r0] = coatProf[i - 1], [y1, r1] = coatProf[i]; return r0 + (r1 - r0) * ((y - y0) / Math.max(1e-6, y1 - y0)); }
    return coatProf[coatProf.length - 1][1];
  };
  const P = Array.from({length: TIE_N}, () => new THREE.Vector3()), Q = Array.from({length: TIE_N}, () => new THREE.Vector3());
  const anchor = new THREE.Vector3(), fwd = new THREE.Vector3(), down = new THREE.Vector3(), tv = new THREE.Vector3(), cq = new THREE.Quaternion();
  const coatInv = new THREE.Matrix4();
  const readAnchor = () => {
    knotMark.getWorldPosition(anchor);
    knotMark.getWorldQuaternion(cq);
    fwd.set(0, 0, 1).applyQuaternion(cq); down.set(0, -1, 0).applyQuaternion(cq);
  };
  const TIE_DT = 1 / 120, TIE_WARM = 1.2;
  function simulateTie(t: number) {
    const t0 = t - TIE_WARM, n = Math.round(TIE_WARM / TIE_DT);
    const at = (tk: number) => { const p = charPos(tk); pose(tk, p.x, p.z, p.yaw); readAnchor(); };
    at(t0 - TIE_DT); const a0 = anchor.clone();
    at(t0);
    const vel = anchor.clone().sub(a0);
    for (let i = 0; i < TIE_N; i++) { P[i].copy(anchor).addScaledVector(down, i * TIE_SEG).addScaledVector(fwd, 0.01 * i); Q[i].copy(P[i]).sub(vel); }
    for (let k = 1; k <= n; k++) {
      const tk = t0 + k * TIE_DT;
      at(tk);
      coatInv.copy(coatMesh.matrixWorld).invert();
      // viento suave para que nunca quede tiesa del todo
      const wx = 0.35 * Math.sin(tk * 1.7) + 0.2 * Math.sin(tk * 3.1 + 1), wz = 0.25 * Math.sin(tk * 1.3 + 2);
      for (let i = 1; i < TIE_N; i++) {
        const p = P[i], q = Q[i];
        tv.copy(p).sub(q).multiplyScalar(0.986);
        q.copy(p);
        p.add(tv);
        p.x += wx * TIE_DT * TIE_DT * (i / TIE_N); p.z += wz * TIE_DT * TIE_DT * (i / TIE_N); p.y -= 9.8 * TIE_DT * TIE_DT;
      }
      for (let it = 0; it < 8; it++) {
        P[0].copy(anchor);
        P[1].copy(anchor).addScaledVector(down, TIE_SEG * 0.92).addScaledVector(fwd, TIE_SEG * 0.3);
        for (let i = 1; i < TIE_N; i++) {
          const a = P[i - 1], b = P[i];
          tv.copy(b).sub(a); const d = tv.length() || 1e-6;
          const diff = (d - TIE_SEG) / d;
          if (i === 1) { b.addScaledVector(tv, -diff); } else { a.addScaledVector(tv, diff * 0.5); b.addScaledVector(tv, -diff * 0.5); }
        }
        // no atraviesa el abrigo (forma de campana, en el espacio del propio abrigo)
        for (let i = 2; i < TIE_N; i++) {
          tv.copy(P[i]).applyMatrix4(coatInv);
          const r = coatR(tv.y) + 0.022, ez = tv.z / 0.78;
          const rr = Math.hypot(tv.x, ez);
          if (rr < r && tv.y > coatProf[0][0] - 0.05) { const k2 = r / Math.max(rr, 1e-6); tv.x *= k2; tv.z = ez * k2 * 0.78; P[i].copy(tv.applyMatrix4(coatMesh.matrixWorld)); }
          if (P[i].y < 0.05) P[i].y = 0.05;
        }
      }
    }
  }
  const bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), bm = new THREE.Matrix4();
  function placeTie() {
    readAnchor();
    for (let i = 0; i < TIE_N - 1; i++) {
      by.copy(P[i]).sub(P[i + 1]).normalize();
      bz.copy(fwd).addScaledVector(by, -fwd.dot(by)).normalize();
      bx.crossVectors(by, bz);
      bm.makeBasis(bx, by, bz);
      tieSegs[i].quaternion.setFromRotationMatrix(bm);
      tieSegs[i].position.copy(P[i]).addScaledVector(bz, 0.002 * i);
    }
    bz.copy(fwd); by.copy(down).negate(); bx.crossVectors(by, bz); bm.makeBasis(bx, by, bz);
    knot.quaternion.setFromRotationMatrix(bm); knot.position.copy(anchor);
  }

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
      const a = clips[c];
      const d = a.getClip().duration;
      const tt = total[c];
      a.setEffectiveWeight(tt ? tt.w : 0);
      a.time = tt ? ((tt.time % d) + d) % d : 0;
    }
    for (const [o, p, q, sc] of bindPose) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); }
    mixer.update(0);
    // three.js no vuelve a escribir un hueso si su valor no cambió desde la última vez; como antes
    // restauramos la pose de reposo (y la corbata pide el mismo instante dos veces), se fuerza la escritura.
    { const mx = mixer as any, ai = mx._accuIndex; for (const pm of mx._bindings) pm.binding.setValue(pm.buffer, (ai + 1) * pm.valueSize); }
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
  }
  function update(t: number, x: number, z: number, yaw: number) {
    simulateTie(t);
    pose(t, x, z, yaw);
    placeTie();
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
