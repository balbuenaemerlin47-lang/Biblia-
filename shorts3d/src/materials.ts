import * as THREE from 'three';
export const toonGradient = (() => {
  const d = new Uint8Array([120, 190, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();
export const toon = (color: THREE.ColorRepresentation, extra: Partial<THREE.MeshToonMaterialParameters> = {}) =>
  new THREE.MeshToonMaterial({color, gradientMap: toonGradient, ...extra});
// Contorno negro grueso (casco invertido): se infla el modelo por sus normales y se pinta solo por detrás.
const outlineCache = new Map<number, THREE.MeshBasicMaterial>();
export function outlineMat(thick: number) {
  const k = Math.round(thick * 10000);
  if (outlineCache.has(k)) return outlineCache.get(k)!;
  const m = new THREE.MeshBasicMaterial({color: '#141414', side: THREE.BackSide});
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${thick.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'outline' + k;
  outlineCache.set(k, m);
  return m;
}
// Mundo que pierde el color cuando el tiempo se para (uniforme compartido).
export const uSat = {value: 1};
export function desaturable<T extends THREE.Material>(m: T): T {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.uniforms.uSat = uSat;
    s.fragmentShader = 'uniform float uSat;\n' + s.fragmentShader.replace('#include <dithering_fragment>',
      'gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.97, 0.98, 1.02), gl_FragColor.rgb, uSat);\n#include <dithering_fragment>');
  };
  const key = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => (key ? key() : '') + 'desat';
  return m;
}
