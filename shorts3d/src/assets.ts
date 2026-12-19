import * as THREE from 'three';
import {GLTF, GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {staticFile} from 'remotion';
export const MODEL_NAMES = ['adventurer', 'tree_oak', 'tree_autumn', 'tree_fat', 'tree_pine', 'tree_pine_tall', 'bush', 'bush_large', 'fence', 'rock_large', 'rock_small', 'tent', 'log', 'stump', 'pumpkin', 'mushroom_red', 'campfire', 'barrels', 'flower_red'] as const;
export type Assets = Record<(typeof MODEL_NAMES)[number], GLTF>;
export async function loadAssets(): Promise<Assets> {
  const l = new GLTFLoader();
  l.setMeshoptDecoder(MeshoptDecoder);
  const out: any = {};
  await Promise.all(MODEL_NAMES.map(async (n) => { out[n] = await l.loadAsync(staticFile(`models/${n}.glb`)); }));
  return out;
}
