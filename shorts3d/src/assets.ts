import * as THREE from 'three';
import {GLTF, GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {EXRLoader} from 'three/examples/jsm/loaders/EXRLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {staticFile} from 'remotion';
// Modelos: solo el esqueleto del personaje (Quaternius, CC0). El mundo se construye con código y texturas reales.
export const MODEL_NAMES = ['adventurer'] as const;
// Texturas PBR de Poly Haven (CC0, 1k): color, normales y "arm" (oclusión, rugosidad, metal).
export const TEX_NAMES = ['grass_path_2', 'leafy_grass', 'sparse_grass', 'gravel_road', 'stony_dirt_path', 'bark_brown_02', 'green_metal_rust', 'weathered_planks', 'knitted_fleece', 'fabric_leather_01', 'rusty_painted_metal'] as const;
export type TexSet = {map: THREE.Texture; normalMap: THREE.Texture; arm: THREE.Texture};
export type Assets = Record<(typeof MODEL_NAMES)[number], GLTF> & {
  tex: Record<(typeof TEX_NAMES)[number], TexSet>;
  skyHdr: THREE.DataTexture; // luz del entorno (HDR)
  skyBg: THREE.Texture; // cielo visible en 4k
};
export async function loadAssets(): Promise<Assets> {
  const l = new GLTFLoader();
  l.setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  const out: any = {tex: {}};
  const tex = async (url: string, srgb: boolean) => { const t = await tl.loadAsync(staticFile(url)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  await Promise.all([
    ...MODEL_NAMES.map(async (n) => { out[n] = await l.loadAsync(staticFile(`models/${n}.glb`)); }),
    ...TEX_NAMES.map(async (n) => {
      const [map, normalMap, arm] = await Promise.all([tex(`tex/${n}_diff.jpg`, true), tex(`tex/${n}_nor_gl.jpg`, false), tex(`tex/${n}_arm.jpg`, false)]);
      out.tex[n] = {map, normalMap, arm};
    }),
    (async () => { out.skyHdr = await new EXRLoader().loadAsync(staticFile('hdri/sky_1k.exr')); out.skyHdr.mapping = THREE.EquirectangularReflectionMapping; })(),
    (async () => { out.skyBg = await tl.loadAsync(staticFile('hdri/sky_4k.jpg')); out.skyBg.mapping = THREE.EquirectangularReflectionMapping; out.skyBg.colorSpace = THREE.SRGBColorSpace; })(),
  ]);
  return out;
}
