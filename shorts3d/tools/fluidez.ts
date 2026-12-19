// Revisión numérica de fluidez (sección 5 de la skill), sin navegador:
// por cuadro, posición de la cadera y de los dos zapatos; marca un salto si un pie apoyado (y < 0,09: con el personaje levantado 4 cm el zapato quieto queda en 0,065)
// se mueve más de 1,5 cm entre cuadros o si la aceleración de la cadera pasa de 0,02.
import * as fs from 'fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const noop = new Proxy({}, {get: () => () => noop});
(globalThis as any).document = {createElement: () => ({width: 0, height: 0, getContext: () => noop, style: {}})};
(globalThis as any).self = globalThis;
import {buildCharacter} from '../src/Character';
import {charPos, DURATION, FPS} from '../src/timeline';
// el zapato apoyado queda en y ≈ 0,065 (el personaje va levantado 4 cm), así que "apoyado" = por debajo de 0,09
const APOYO = 0.09;
(async () => {
  await MeshoptDecoder.ready;
  const buf = fs.readFileSync('public/models/adventurer.glb');
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
  const gltf: any = await new Promise((res, rej) => l.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  const ch = buildCharacter(gltf);
  const hips = ch.group.getObjectByName('Hips')!;
  const shoes = ch.worldParts.children.filter((o) => (o as any).isGroup);
  let prev: THREE.Vector3[] | null = null, prevH: THREE.Vector3 | null = null, prevV: THREE.Vector3 | null = null;
  let malos = 0, maxPie = 0, maxAcc = 0;
  for (let f = 0; f < DURATION; f++) {
    const t = f / FPS, p = charPos(t);
    ch.update(t, p.x, p.z, p.yaw);
    const h = hips.getWorldPosition(new THREE.Vector3());
    const feet = shoes.map((s) => s.position.clone());
    if (prev) {
      feet.forEach((q, i) => {
        if (q.y < APOYO && prev![i].y < APOYO) {
          const d = Math.hypot(q.x - prev![i].x, q.z - prev![i].z);
          maxPie = Math.max(maxPie, d);
          if (d > 0.015) { malos++; console.log(`cuadro ${f} (${t.toFixed(2)} s): pie ${i ? 'R' : 'L'} patina ${(d * 100).toFixed(1)} cm`); }
        }
      });
    }
    if (prevH) {
      const v = h.clone().sub(prevH);
      if (prevV) { const a = v.clone().sub(prevV).length(); maxAcc = Math.max(maxAcc, a); if (a > 0.02) { malos++; console.log(`cuadro ${f} (${t.toFixed(2)} s): cadera acelera ${a.toFixed(3)}`); } }
      prevV = v;
    }

    prev = feet; prevH = h;
  }
  console.log(`\n${DURATION} cuadros · pie apoyado máx ${(maxPie * 100).toFixed(2)} cm · aceleración de cadera máx ${maxAcc.toFixed(3)} · saltos: ${malos}`);
})();
