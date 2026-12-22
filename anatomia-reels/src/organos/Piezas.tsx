// Cuerpo 3D continuo para el video "cada órgano": mallas reales (BodyParts3D), tejido húmedo, piel de cristal, esqueleto y vasos.
import React, {useMemo} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import MAN from './mallas.json';
import {azar, barrido, clamp, coser, curva, V} from '../largo/Kit';

export type Pieza = keyof typeof MAN;
export const PERF = {aa: true, ruido: true, capa: true, solo: '', std: false, zeta: true, mide: false};
export const E = 10; // 1 unidad = 10 cm
type M = {v: number; i: number; n: number; c?: number; t: number; min: number[]; max: number[]};
const geos: Partial<Record<Pieza, THREE.BufferGeometry>> = {};
export const geo = (k: Pieza) => geos[k]!;
let carga: Promise<void> | null = null;
export const cargar = () => (carga ??= Promise.all((Object.keys(MAN) as Pieza[]).map(async (k) => {
  const m = MAN[k] as M, b = await (await fetch(staticFile(`organos/${k}.bin`))).arrayBuffer(), g = new THREE.BufferGeometry();
  const p = new Float32Array(b.slice(0, m.v * 12)); for (let i = 0; i < p.length; i++) p[i] *= E;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true));
  if (m.c) g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1));
  g.computeBoundingSphere();
  geos[k] = g;
})).then(() => undefined));
export const useMallas = () => {
  const [ok, set] = React.useState(!!geos.piel);
  React.useEffect(() => {
    if (ok) return;
    const h = delayRender('mallas');
    cargar().then(() => { set(true); continueRender(h); });
  }, [ok]);
  return ok;
};
export const RUIDO = `
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return rn(p)*.6+rn(p*2.3+3.)*.3+rn(p*5.1+7.)*.1;}`;

// v: vida/brillo de color · dis: 0..1 se deshace · sil: 0..1 silueta negra · luz: halo de contorno · holo: 0..1 cristal azul
export type Est = {v?: number; dis?: number; sil?: number; luz?: number; color?: string; holo?: number; cerca?: number; corte?: number; latido?: [number, number, number, number]; hin?: number; grasa?: number; cic?: number};
export const Tejido: React.FC<{k: Pieza; e?: Est; brillo?: number; poro?: number; bulto?: number; pos?: [number, number, number]; esc?: number; onda?: [number, number]; orden?: number}> = ({k, e = {}, brillo = 0.5, poro = 26, bulto = 0.55, pos = [0, 0, 0], esc = 1, onda, orden = 0}) => {
  const {v = 1, dis = 0, sil = 0, luz = 0, color = '#ffb03a', holo = 0, cerca = 0, corte = 99, hin = 0, grasa = 0, cic = 0} = e;
  const corta = !PERF.zeta || dis > 0 || cerca > 0 || corte < 50;
  const m = useMemo(() => {
    const u = {uV: {value: 1}, uDis: {value: 0}, uSil: {value: 0}, uLuz: {value: 0}, uCol: {value: new THREE.Color()}, uHolo: {value: 0}, uCerca: {value: 0}, uCorte: {value: 99}, uOnda: {value: new THREE.Vector2()}, uEnf: {value: new THREE.Vector3()}, uCaja: {value: new THREE.Vector2((MAN[k] as M).min[1] * E, (MAN[k] as M).max[1] * E)}};
    const q = PERF.std ? new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.4}) : new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.5, clearcoat: PERF.capa ? brillo : 0, clearcoatRoughness: 0.3, sheen: 0.12, sheenColor: new THREE.Color('#ff9a80'), sheenRoughness: 0.5});
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform vec2 uOnda; uniform vec3 uEnf; ${RUIDO}`)
        .replace('#include <begin_vertex>', `vO=position; vec3 transformed=position; transformed+=normal*uOnda.x*sin(position.y*7.+position.x*4.-uOnda.y); transformed+=normal*uEnf.x; if(uEnf.z>0.) transformed+=normal*uEnf.z*.09*(rn(position*7.)-.45);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uV,uDis,uSil,uLuz,uHolo,uCerca,uCorte; uniform vec3 uCol,uEnf; uniform vec2 uCaja; ${RUIDO}`)
        .replace('#include <clipping_planes_fragment>', !corta ? '#include <clipping_planes_fragment>\n float nD=1.,cX=9.,eC=1.;' : `#include <clipping_planes_fragment>
          float nD=.02+.96*clamp(.90*(uCaja.y-vO.y)/(uCaja.y-uCaja.x)+.10*fb(vO*4.),0.,1.); if(nD<uDis) discard; float eC=${k === 'apendice' ? '.12' : '1.'}; float cX=(uCorte-vO.x)/eC+.12*fb(vO*8./eC); if(cX<0.) discard;
          float dC=length(vViewPosition); if(uCerca>0. && dC<uCerca*(.8+.4*h31(vec3(gl_FragCoord.xy,1.)))) discard;`)
        .replace('#include <normal_fragment_maps>', !PERF.ruido ? '' : `#include <normal_fragment_maps>
          { float d0=length(vViewPosition); float am=${bulto.toFixed(2)}*.55*clamp(2.6/d0,.12,1.); vec3 q=vO*${poro.toFixed(1)}; float a=fb(q); float ee=.35;
            vec3 gr=vec3(fb(q+vec3(ee,0,0))-a,fb(q+vec3(0,ee,0))-a,fb(q+vec3(0,0,ee))-a)/ee; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-am*(gv-normal*dot(gv,normal))); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          if(uEnf.y>0.){ float g=smoothstep(.62-.42*uEnf.y,.78-.30*uEnf.y,fb(vO*9.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.42,.13),uEnf.y*(.28+.6*g)); }
          if(uEnf.z>0.){ float c=abs(fb(vO*6.)-.5)*2.; vec3 no=mix(vec3(.30,.10,.06),vec3(.46,.20,.10),fb(vO*13.)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.60,.36,.27),no,smoothstep(.0,.13,c)),uEnf.z*.85); }`)
        .replace('#include <opaque_fragment>', `
          float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.4);
          { vec3 hV=normalize(normalize((viewMatrix*vec4(-.42,.62,.66,0.)).xyz)+normalize(vViewPosition)); float hs=max(dot(normalize(normal),hV),0.); outgoingLight+=vec3(1.,.95,.9)*(pow(hs,90.)*.55+pow(hs,18.)*.07)*${PERF.std ? brillo.toFixed(2) : '0.'}; }
          outgoingLight*=uV;
          outgoingLight+=vColor.rgb*vec3(1.,.36,.24)*fr*.32*uV;
          outgoingLight+=uCol*uLuz*(fr*fr*1.3+.05);
          vec3 az=vec3(.10,.42,.85)*(fr*1.6+.07+.12*vColor.r);
          outgoingLight=mix(outgoingLight,az,uHolo);
          outgoingLight=mix(outgoingLight,vec3(.004,.006,.010)+uCol*pow(fr,1.6)*uLuz*1.4,uSil);
          if(uDis>0.) outgoingLight=mix(outgoingLight,vec3(.04,.30,.75)*.8,pow(smoothstep(.05,0.,nD-uDis),2.));
          if(uCorte<50. && eC>.5) outgoingLight=mix(outgoingLight,vec3(.05,.42,1.)*.9,pow(smoothstep(.09,0.,cX),1.5));
          #include <opaque_fragment>`);
    };
    q.customProgramCacheKey = () => (k === 'apendice' || k === 'pancreas' ? k : 'organo') + corta;
    if (k === 'pancreas') q.color.setRGB(1.08, 0.96, 1.4);
    return Object.assign(q, {u});
  }, [k, corta]);
  const u = m.u;
  u.uV.value = v; u.uDis.value = dis >= 1 ? 2 : dis; u.uSil.value = sil; u.uLuz.value = luz; u.uCol.value.set(color); u.uHolo.value = holo; u.uCerca.value = cerca; u.uCorte.value = corte;
  u.uEnf.value.set(hin, grasa, cic);
  u.uOnda.value.set(onda?.[0] ?? 0, onda?.[1] ?? 0);
  if (dis >= 1 || (PERF.solo && PERF.solo !== k)) return null;
  const s = e.latido;
  const c = s ? [s[0], s[1], s[2]] : (geo(k).boundingSphere!.center.toArray() as number[]);
  const S = s ? s[3] : esc;
  return <mesh geometry={geo(k)} material={m} renderOrder={orden} scale={S} position={[pos[0] + c[0] * (1 - S), pos[1] + c[1] * (1 - S), pos[2] + c[2] * (1 - S)]} />;
};

// piel de cristal azul: solo contorno, desaparece cerca de la cámara para dejar entrar
export const Cristal: React.FC<{g: THREE.BufferGeometry; f?: number; color?: string; pot?: number; cerca?: [number, number]; orden?: number; barrido?: number; corteX?: number}> = ({g, f = 1, color = '#2f9dff', pot = 2.2, cerca = [0.6, 2.6], orden = 8, barrido = -99, corteX = 99}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.FrontSide,
    uniforms: {c: {value: new THREE.Color(color)}, f: {value: 1}, q: {value: new THREE.Vector2(...cerca)}, b: {value: -99}, x: {value: 99}, w: {value: 0}},
    vertexShader: `varying vec3 n; varying vec3 v; varying vec3 o; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=-m.xyz; o=position; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform vec3 c; uniform float f,b,x,w; uniform vec2 q; varying vec3 n,v,o; void main(){ if(o.x>x) discard; float d=length(v); float k=pow(1.-abs(dot(normalize(n),v/d)),${pot.toFixed(2)}); float l=exp(-pow((o.y-b)*2.2,2.)); vec3 r=c*(k*1.1+.018)+vec3(.6,.85,1.)*k*k*.5+vec3(.4,.8,1.)*l*(k+.12)+(x<9.&&x>.05?vec3(.1,.3,.5)*exp(-pow((o.x-x)*9.,2.)):vec3(0.)); if(w>.5) r*=smoothstep(.75,1.25,length((o-vec3(0.,7.95,.75))/vec3(.42,.5,.75))); gl_FragColor=vec4(r*f*smoothstep(q.x,q.y,d),1.); }`,
  }), [color, pot]);
  m.uniforms.f.value = f; m.uniforms.b.value = barrido; m.uniforms.x.value = corteX; m.uniforms.w.value = g === geos.piel ? 1 : 0; m.uniforms.q.value.set(...cerca);
  return f > 0.003 ? <mesh geometry={g} material={m} renderOrder={orden} /> : null;
};

const memo = new Map<string, THREE.BufferGeometry>();
const una = (k: string, f: () => THREE.BufferGeometry) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k)!; };
const unir = (gs: THREE.BufferGeometry[]) => {
  const p: number[] = [], n: number[] = [], x: number[] = [];
  for (const g of gs) { const o = p.length / 3; p.push(...Array.from(g.attributes.position.array as Float32Array)); n.push(...Array.from(g.attributes.normal.array as Float32Array)); x.push(...Array.from(g.index!.array).map((i) => i + o)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(x);
  return g;
};
// columna y costillas (forma simplificada) para dar profundidad
const lomo = curva([[0, 9.2, -0.2], [0, 10.6, -0.35], [0, 12, -0.85], [0, 13.4, -1.0], [0, 14.6, -0.62], [0, 15.4, -0.35]]);
export const esqueleto = () => una('hueso', () => {
  const v0 = geo('vertebra'), p0 = v0.attributes.position, idx = Array.from(v0.index!.array);
  // la vértebra del medio de las tres
  const usa = new Map<number, number>(), P: number[] = [], X: number[] = [];
  for (let i = 0; i < idx.length; i += 3) {
    const y = (p0.getY(idx[i]) + p0.getY(idx[i + 1]) + p0.getY(idx[i + 2])) / 3;
    if (y < 10.5 || y > 10.84) continue;
    for (let j = 0; j < 3; j++) { const a = idx[i + j]; if (!usa.has(a)) { usa.set(a, P.length / 3); P.push(p0.getX(a), p0.getY(a) - 10.67, p0.getZ(a) + 0.28); } X.push(usa.get(a)!); }
  }
  const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); base.setIndex(X); base.computeVertexNormals();
  const L: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 22; i++) { const u = i / 21, p = lomo.getPointAt(u), s = 1 - 0.42 * u; L.push(base.clone().scale(s, s * 0.92, s).translate(p.x, p.y, p.z)); }
  // cada costilla baja hacia el frente, cabe dentro del tórax y se afina en las puntas
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
    const y = 14.3 - i * 0.29, a = [0.7, 0.98, 1.16, 1.27, 1.32, 1.33, 1.31, 1.27, 1.2][i], cae = 0.55 + 0.07 * i, fin = [0.8, 0.82, 0.83, 0.82, 0.8, 0.76, 0.7, 0.62, 0.54][i], prof = [0.62, 0.8, 0.92, 0.98, 1, 1, 0.98, 0.95, 0.92][i];
    const q: number[][] = [];
    for (let j = 0; j <= 14; j++) { const f = (j / 14) * Math.PI * fin; q.push([s * (0.1 + (a - 0.1) * Math.sin(f) ** 0.85), y - cae * Math.sin(f / 2) ** 2 * 1.25, -0.92 + prof * (1 - Math.cos(f))]); }
    L.push(barrido(curva(q), (u) => 0.068 * Math.min(1, u * 12, (1 - u) * 5) + 0.004, 44, 9, 1.5));
  }
  return unir(L);
});
export const vasosRojos = () => una('rojo', () => unir([
  [[0.05, 13.55, -0.42], [0.08, 12.9, -0.55], [0.06, 12, -0.42], [0.03, 11, 0], [0.02, 9.9, 0.1]].map((x) => x),
].map((q) => new THREE.TubeGeometry(curva(q), 80, 0.095, 12) as THREE.BufferGeometry).concat([-1, 1].flatMap((s) => [
  new THREE.TubeGeometry(curva([[0.02, 9.95, 0.1], [s * 0.3, 9.4, 0.05], [s * 0.72, 8.7, 0.2], [s * 0.85, 7.4, 0.2]]), 50, 0.06, 10),
  new THREE.TubeGeometry(curva([[0.03, 11.1, 0], [s * 0.2, 11.12, -0.05], [s * 0.42, 11.08, -0.12]]), 20, 0.04, 8),
  new THREE.TubeGeometry(curva([s < 0 ? [-0.15, 13.7, 0.16] : [0.12, 13.55, 0.0], [s * 0.2, 14.45, 0.06], [s * 0.27, 14.95, -0.05], [s * 0.28, 15.4, -0.02], [s * 0.2, 15.95, -0.1]]), 60, 0.055, 10),
  barrido(curva([s < 0 ? [-0.17, 14.2, 0.12] : [0.78, 14.2, -0.05], [s * 0.95, 14.28, -0.12], [s * 1.5, 14.0, -0.25], [s * 1.95, 13.1, -0.3], [s * 2.2, 11.6, -0.2], [s * 2.45, 10, 0]]), (u) => 0.05 * (1 - u) ** 0.7 + 0.002, 70, 9),
]))));
export const vasosAzules = () => una('azul', () => unir([new THREE.TubeGeometry(curva([[-0.22, 12.5, 0], [-0.24, 11.9, -0.15], [-0.2, 11, -0.02], [-0.14, 9.8, 0.02]]), 60, 0.105, 12), ...[-1, 1].flatMap((s) => [
  new THREE.TubeGeometry(curva([[-0.14, 9.85, 0.02], [s * 0.28 - 0.06, 9.35, -0.03], [s * 0.62, 8.7, 0.12], [s * 0.75, 7.4, 0.12]]), 50, 0.065, 10),
  new THREE.TubeGeometry(curva([[-0.18, 11.0, -0.03], [s * 0.2, 11.0, -0.02], [s * 0.42, 10.98, -0.1]]), 20, 0.045, 8),
])]));
export const Vaso: React.FC<{g: THREE.BufferGeometry; color: string; f?: number}> = ({g, color, f = 1}) => <mesh geometry={g}><meshPhysicalMaterial color={color} roughness={0.4} clearcoat={0.5} emissive={color} emissiveIntensity={0.12 * f} transparent opacity={f} /></mesh>;

// apéndice por dentro: túnel de pared rosada con bacterias buenas
export const EJE_AP = curva([[-0.17, 9.485, -0.155], [-0.221, 9.488, -0.136], [-0.283, 9.502, -0.099], [-0.348, 9.506, -0.038], [-0.409, 9.49, 0.027], [-0.472, 9.507, 0.077], [-0.6, 9.555, 0.09], [-0.727, 9.518, 0.123], [-0.852, 9.561, 0.159]]);
export const bacteria = () => una('bac', () => { // bacilo curvo con superficie rugosa
  const g = new THREE.CapsuleGeometry(1, 3.4, 10, 18), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), r = 1 + 0.07 * Math.sin(y * 5 + x * 3) * Math.sin(z * 4 + y); q.setXYZ(i, x * r + 0.09 * y * y, y, z * r); }
  return coser(g);
});
export {azar, clamp, coser, V};
