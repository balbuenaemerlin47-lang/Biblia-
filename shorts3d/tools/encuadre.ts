// Revisa el encuadre de cada toma sin renderizar: dónde cae cada actor en la pantalla vertical, distancia y carpas cercanas.
import './_shim';
import * as THREE from 'three';
import {karansebes} from '../src/film/karansebes';
import {maraton} from '../src/film/maraton';
import {tools} from '../src/film/engine';
const story = process.argv[2] === 'karansebes' ? karansebes : maraton;
const {SHOTS, SCRIPTS} = story;
const {safeCam, castOf} = tools(story);
const cam = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.08, 900);
for (const [i, s] of SHOTS.entries()) {
  const out: string[] = [];
  for (const f of [0.1, 0.5, 0.9]) {
    const t = s.t0 + (s.t1 - s.t0) * f, c = safeCam(s, t, s.cam(t, f));
    cam.position.copy(c.pos); cam.lookAt(c.target); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const parts = castOf(s).map((id) => {
      const p = SCRIPTS[id].pos(t);
      const head = new THREE.Vector3(p.x, 1.95 + (p.y ?? 0), p.z).project(cam), foot = new THREE.Vector3(p.x, 0, p.z).project(cam);
      const d = c.pos.distanceTo(new THREE.Vector3(p.x, 1.95, p.z));
      const inF = Math.abs(head.x) < 1 && head.z < 1 ? '' : '✗';
      return `${id}${inF}(${head.x.toFixed(2)},${head.y.toFixed(2)}→${foot.y.toFixed(2)} d${d.toFixed(1)})`;
    });
    const tents: string[] = [];
    out.push(`  u${f} cam(${c.pos.x.toFixed(1)},${c.pos.y.toFixed(1)},${c.pos.z.toFixed(1)}): ${parts.join(' ')} ${tents.join(' ')}`);
  }
  console.log(`#${i + 1} ${s.t0}-${s.t1} oculto: ${s.cast.filter((x) => !castOf(s).includes(x)).join(',')}\n${out.join('\n')}`);
}
