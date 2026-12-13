// Instanced emu herd: thousands of moving billboards (one quad per bird) that pick a tile of a painted atlas (the
// same emu drawings as the close cards: run cycle, standing, pecking, front view). Positions, tiles, size and mirror
// are written every frame; a second instanced mesh lays a soft flat shadow under each bird.
import * as THREE from "three";
import { Pen } from "./toon";
import { NOINK } from "./ink";

const TW = 180, TH = 300, K = TW / 600;
export const herdAtlas = (draws: ((p: Pen) => void)[]) => {
  const cols = 4, rows = Math.ceil(draws.length / cols);
  const cv = document.createElement("canvas"); cv.width = cols * TW; cv.height = rows * TH;
  const g = cv.getContext("2d")!;
  draws.forEach((d, i) => { g.setTransform(K, 0, 0, K, (i % cols) * TW, Math.floor(i / cols) * TH); d(new Pen(g)); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { tex: t, cols, rows, n: draws.length };
};

export type Bird = { x: number; y?: number; z: number; tile: number; s: number; mirror: boolean };

const shadowTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const g = cv.getContext("2d")!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(40,24,30,0.55)"); gr.addColorStop(1, "rgba(40,24,30,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    t = new THREE.CanvasTexture(cv); return t;
  };
})();

export class Herd {
  mesh: THREE.InstancedMesh; shadow: THREE.InstancedMesh;
  private tiles: THREE.InstancedBufferAttribute; private sx: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4(); private at: ReturnType<typeof herdAtlas>;
  constructor(parent: THREE.Object3D, at: ReturnType<typeof herdAtlas>, max: number, tint = 0.9) {
    this.at = at;
    const h = 2.16, w = h * 0.6;
    const geo = new THREE.PlaneGeometry(w, h).translate(0, h * 0.475, 0);
    this.tiles = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.tiles.setUsage(THREE.DynamicDrawUsage);
    this.sx = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); this.sx.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("aTile", this.tiles); geo.setAttribute("aSx", this.sx);
    const mat = new THREE.MeshBasicMaterial({ map: at.tex, alphaTest: 0.4, alphaToCoverage: true, color: new THREE.Color(tint, tint, tint), side: THREE.DoubleSide });
    const tileSize = { value: new THREE.Vector2(1 / at.cols, 1 / at.rows) };
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTileSize = tileSize;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec2 aTile;\nattribute float aSx;\nuniform vec2 uTileSize;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = uv * uTileSize + aTile;\n#endif")
        .replace("#include <project_vertex>", `vec4 mvPosition = modelViewMatrix * (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0));
mvPosition.xy += position.xy * vec2(aSx, abs(aSx));
gl_Position = projectionMatrix * mvPosition;`);
    };
    mat.customProgramCacheKey = () => "herd1";
    this.mesh = new THREE.InstancedMesh(geo, mat, max);
    this.mesh.frustumCulled = false; this.mesh.layers.set(NOINK); this.mesh.count = 0;
    const sg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.shadow = new THREE.InstancedMesh(sg, new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }), max);
    this.shadow.frustumCulled = false; this.shadow.layers.set(NOINK); this.shadow.count = 0; this.shadow.renderOrder = 1;
    parent.add(this.mesh, this.shadow);
  }
  set(birds: Bird[]) {
    const n = Math.min(birds.length, this.tiles.count);
    for (let i = 0; i < n; i++) {
      const b = birds[i], k = b.tile % this.at.n;
      this.m.makeTranslation(b.x, b.y ?? 0, b.z); this.mesh.setMatrixAt(i, this.m);
      this.tiles.setXY(i, (k % this.at.cols) / this.at.cols, 1 - (Math.floor(k / this.at.cols) + 1) / this.at.rows);
      this.sx.setX(i, b.mirror ? -b.s : b.s);
      this.m.makeScale(0.9 * b.s, 1, 0.55 * b.s).setPosition(b.x, 0.03, b.z); this.shadow.setMatrixAt(i, this.m);
    }
    this.mesh.count = n; this.shadow.count = n;
    this.mesh.instanceMatrix.needsUpdate = true; this.shadow.instanceMatrix.needsUpdate = true;
    this.tiles.needsUpdate = true; this.sx.needsUpdate = true;
  }
  hide() { this.mesh.count = 0; this.shadow.count = 0; }
}
