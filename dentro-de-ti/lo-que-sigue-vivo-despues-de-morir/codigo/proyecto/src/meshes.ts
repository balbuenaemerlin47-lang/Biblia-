import * as THREE from 'three';
import {staticFile} from 'remotion';

export const ORGANS = ['brain', 'heart', 'heartV', 'lungs', 'bronchi', 'liver', 'kidneys', 'gut', 'pancreas', 'eyes', 'skin', 'valves', 'bone'] as const;
export type MeshName = (typeof ORGANS)[number];
export type Meshes = Record<MeshName, THREE.BufferGeometry> & {
  center: Record<string, THREE.Vector3>;
  size: Record<string, number>;
};

let cache: Promise<Meshes> | null = null;
export const loadMeshes = () => {
  if (cache) return cache;
  cache = (async () => {
    const man = await (await fetch(staticFile('mesh/manifest.json'))).json();
    const out: any = {center: {}, size: {}};
    await Promise.all(
      ORGANS.map(async (g) => {
        const m = man[g];
        const buf = await (await fetch(staticFile(`mesh/${g}.bin`))).arrayBuffer();
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, 0, m.vertexCount * 3), 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(buf, m.normalsOffset, m.vertexCount * 3), 3, true));
        geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, m.indicesOffset, m.indexCount), 1));
        geo.computeBoundingSphere();
        out[g] = geo;
        out.center[g] = new THREE.Vector3((m.min[0] + m.max[0]) / 2, (m.min[1] + m.max[1]) / 2, (m.min[2] + m.max[2]) / 2);
        out.size[g] = Math.max(m.max[0] - m.min[0], m.max[1] - m.min[1], m.max[2] - m.min[2]);
      }),
    );
    // heart + great vessels share the heart's centre/size
    return out as Meshes;
  })();
  return cache;
};

// Body lying on its back, head to the left: world = (-(y-0.86), z, -x)
export const BODY_Y0 = 0.86;
export const bodyToWorld = (v: THREE.Vector3 | number[]): THREE.Vector3 => {
  const [x, y, z] = Array.isArray(v) ? v : [v.x, v.y, v.z];
  return new THREE.Vector3(-(y - BODY_Y0), z, -x);
};
// approximate organ centres in body coordinates (from manifest bounds), used by cameras before meshes load
export const ORGAN_C: Record<string, [number, number, number]> = {
  brain: [0, 1.623, -0.02],
  heart: [0.021, 1.305, 0.023],
  lungs: [0.002, 1.322, -0.005],
  liver: [-0.01, 1.183, 0.022],
  kidneys: [0.001, 1.107, -0.014],
  gut: [-0.005, 1.035, 0.004],
  pancreas: [0.012, 1.119, 0.02],
  eyes: [0, 1.596, 0.053],
};
export const organWorld = (o: string) => bodyToWorld(ORGAN_C[o]);
