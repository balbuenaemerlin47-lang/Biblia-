// Mide duración de cada clip y velocidad del pie apoyado (para que el cuerpo avance lo mismo que las piernas).
import * as fs from 'fs';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
(globalThis as any).self = globalThis;
(async () => {
  await MeshoptDecoder.ready;
  const buf = fs.readFileSync('public/models/adventurer.glb');
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
  const gltf: any = await new Promise((res, rej) => l.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  const model = gltf.scene;
  for (const clip of gltf.animations) {
    const mixer = new THREE.AnimationMixer(model);
    const act = mixer.clipAction(clip); act.play();
    const d = clip.duration, N = 240;
    const fp: THREE.Vector3[][] = [[], []];
    for (let i = 0; i <= N; i++) {
      act.time = (i / N) * d; mixer.update(0); model.updateMatrixWorld(true);
      ['FootL', 'FootR'].forEach((n, k) => fp[k].push(model.getObjectByName(n).getWorldPosition(new THREE.Vector3())));
    }
    const vs: number[] = [];
    for (const f of fp) { const minY = Math.min(...f.map((p) => p.y)); for (let i = 1; i <= N; i++) if (f[i].y < minY + 0.03) vs.push(-(f[i].z - f[i - 1].z) / (d / N)); }
    vs.sort((a, b) => a - b);
    console.log(clip.name.padEnd(36), 'dur', d.toFixed(3), 'vel pie', vs.length ? vs[vs.length >> 1].toFixed(2) : '-');
  }
})();
