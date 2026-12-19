import * as THREE from 'three';
import {GLTF, GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {staticFile} from 'remotion';
export const MODEL_NAMES = ['adventurer', 'building_a', 'building_b', 'building_c', 'building_d', 'building_e', 'building_f', 'tree_oak', 'tree_autumn', 'bush', 'taxi', 'sedan', 'flower_red', 'crate', 'barrel'] as const;
export type Assets = Record<(typeof MODEL_NAMES)[number], GLTF>;
export async function loadAssets(): Promise<Assets> {
  const l = new GLTFLoader();
  l.setMeshoptDecoder(MeshoptDecoder);
  const out: any = {};
  await Promise.all(MODEL_NAMES.map(async (n) => { out[n] = await l.loadAsync(staticFile(`models/${n}.glb`)); }));
  return out;
}
