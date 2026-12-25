// Reel vertical "Tu ojo ve el mundo al revés": ojo en corte → córnea → pupila → cristalino → retina → conos y bastones → nervio óptico → cerebro → punto ciego → cuerpo.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, barrido, C, clamp, curva, Instancias, LENTE, Lienzo, MatCarne, mod1, Niebla, Ojo, paso, pintar, Puntos, sube, unaVez, V} from './Base2';
import {Abre, Lona} from './Completo';
import HUE from './huesos.json';
import OJO from './ojo.json';
import TIEMPOS from './ojo-voz.json';
import {Ambiente, camaraEn, K, lat, useUnDibujo} from './Muestra';
import {Cristal, geo, RUIDO, Tejido, useMallas, Vaso, vasosRojos} from './Piezas';
import {Texto} from './ReelIntestino';

// tiempo de la voz → tiempo del diseño (se ajusta cuando llega la grabación)
const VOZ = TIEMPOS as [number, number][];
export const FIN_OJO = VOZ[VOZ.length - 1][0];
const aDiseno = (t: number) => { let i = 0; while (i < VOZ.length - 2 && t >= VOZ[i + 1][0]) i++; const [a, x] = VOZ[i], [b, y] = VOZ[i + 1]; return x + ((t - a) / (b - a)) * (y - x); };

const G: Record<string, THREE.BufferGeometry> = {}, TX: Record<string, THREE.Texture> = {};
let carga: Promise<void> | null = null;
type M = {v: number; i: number; n: number; c: number; t: number};
const leer = async (k: string, m: M, url: string) => {
  const b = await (await fetch(staticFile(url))).arrayBuffer(), g = new THREE.BufferGeometry(), p = new Float32Array(b.slice(0, m.v * 12)); for (let i = 0; i < p.length; i++) p[i] *= 10;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1)); g.computeBoundingSphere(); G[k] = g;
};
const foto = async (k: string, color: boolean) => { const t = await new THREE.TextureLoader().loadAsync(staticFile(`ojo/${k}.jpg`)); if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = k.startsWith('iris') ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; TX[k] = t; };
const HU = ['craneo', 'columna', 'costillas', 'esternon', 'resto', 'cadera'], PO = ['esclera', 'cornea', 'iris', 'musculos', 'nervio'];
const cargar = () => (carga ??= Promise.all([...PO.map((k) => leer(k, (OJO as unknown as Record<string, M>)[k], `ojo/${k}.bin`)), ...HU.map((k) => leer(k, (HUE as unknown as Record<string, M>)[k], `organos/${k}.bin`)), ...['iris', 'retina', 'esclera', 'paisaje'].map((k) => foto(k, true)), foto('iris-h', false), foto('retina-h', false)]).then(() => undefined));
const useOjo = () => {
  const [ok, set] = React.useState(!!TX.paisaje && !!G.resto);
  React.useEffect(() => { if (ok) return; const h = delayRender('ojo'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]);
  return ok;
};

// ---------- el ojo por dentro (1 unidad = 4 mm; +z = hacia afuera) ----------
const R = 2.9, RE = 3.12, DIS = V(1.086, 0.1, -2.69);
const RUI = 'float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}';
type PMat = {map?: string; bump?: string; bs?: number; rug?: number; capa?: number; corte?: number; borde?: string; bf?: number; img?: number; blur?: number; hueco?: number; lleno?: number; cel?: number; vc?: boolean; doble?: boolean; emis?: string; ei?: number; op?: number; reves?: string; solo?: boolean};
const MatO: React.FC<PMat> = ({map, bump, bs = 1, rug = 0.5, capa = 0.6, corte = 99, borde = '#ff9a7a', bf = 0.2, img = -1, blur = 0, hueco = 0, lleno = 0, cel = 0, vc, doble, emis = '#000', ei = 0, op = 1, reves, solo}) => {
  const ret = img >= 0;
  const m = useMemo(() => {
    const u = {uX: {value: 99}, uB: {value: new THREE.Color()}, uBf: {value: 0}, uI: {value: 0}, uBl: {value: 0}, uH: {value: 0}, uL: {value: 0}, uC: {value: 0}, uP: {value: TX.paisaje}, uD: {value: DIS}, uT: {value: 0}, uO: {value: 1}};
    const q = new THREE.MeshPhysicalMaterial({vertexColors: !!vc, map: map ? TX[map] : null, bumpMap: bump ? TX[bump] : null, bumpScale: bs, roughness: rug, clearcoat: capa, clearcoatRoughness: 0.22, side: doble ? THREE.DoubleSide : THREE.FrontSide, transparent: op < 1 || !!solo});
    if (solo) { q.depthWrite = false; }
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uX,uBf,uI,uBl,uH,uL,uC,uO; uniform vec3 uB,uD; uniform sampler2D uP; ${RUI}`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vO.x>uX) discard;')
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); outgoingLight+=uB*fr*uBf;
          ${reves ? `if(!gl_FrontFacing) outgoingLight=vec3(${C(reves).toArray().map((x) => x.toFixed(4)).join(',')})*(.35+.65*dot(outgoingLight,vec3(.8)));` : ''}
          ${ret ? `float an=acos(clamp(-vO.z/${R.toFixed(2)},-1.,1.)); outgoingLight=mix(outgoingLight,outgoingLight*vec3(.32,.20,.16),smoothstep(1.9,2.15,an));
            vec3 d=vO-vec3(0.,0.,1.5); vec2 q=d.xy/max(.05,-d.z); float bo=length(q*vec2(1.,1.)); float ma=smoothstep(.86,.66+.04*nn(q*9.),bo)*step(d.z,-.2);
            vec2 iu=vec2(.5+q.x*.60,.5-q.y*.60); vec3 im=vec3(0.); for(int i=0;i<16;i++){ float a=float(i)*2.4,r=sqrt(float(i)/16.)*uBl*.085; im+=textureLod(uP,iu+r*vec2(cos(a),sin(a)),uBl*4.2).rgb; } im/=16.;
            float lu=clamp(dot(diffuseColor.rgb,vec3(1.1,.8,.6)),0.,1.); vec3 pr=im*(1.0+.18*uBl)*mix(1.,clamp(lu*2.6,.35,1.15),.55)+outgoingLight*.10; float kk=ma*uI;
            float hd=length(vO-uD); float ne=.05*(nn(vO.xy*7.+3.)-.5); float hr=.50*(1.-uL); float ho=uH*smoothstep(hr+.05,hr-.05,hd+ne)*step(.012,hr);
            vec3 ba=outgoingLight; outgoingLight=mix(outgoingLight,pr,kk); outgoingLight=mix(outgoingLight,vec3(.004,.004,.008),ho*.97); outgoingLight+=vec3(1.,.72,.2)*exp(-pow((hd+ne-hr)/.03,2.))*uH*(.35+.9*step(.01,uL)*(1.-uL))*step(.012,hr);
            vec2 g=vO.xy*23.; vec2 gi=floor(g); float m1=9.; vec2 id=vec2(0.); for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ vec2 c=gi+vec2(a,b); vec2 o=c+.5+.36*(vec2(hh(c),hh(c+7.))-.5)*2.; float e=length(g-o); if(e<m1){m1=e;id=c;} }
            float ce=smoothstep(.34,.12,m1)*uC*smoothstep(.27,.33,hd)*smoothstep(1.55,1.1,an); outgoingLight=mix(outgoingLight,outgoingLight*.25,uC*.8*smoothstep(1.6,1.2,an)); outgoingLight+=ce*mix(vec3(.25,.75,1.),vec3(1.,.55,.95),step(.8,hh(id+3.)))*(.55+.45*sin(hh(id)*40.+uO*6.));` : ''}
          #include <opaque_fragment>
          ${solo ? 'gl_FragColor.a=ma*.80*uI;' : ''}`);
    };
    q.customProgramCacheKey = () => `ojo${ret}${reves ?? ''}${!!solo}`; return Object.assign(q, {u});
  }, [map, bump, rug, capa, vc, doble, ret, op < 1, reves, solo]);
  const u = m.u; u.uX.value = corte; u.uB.value.set(borde); u.uBf.value = bf; u.uI.value = Math.max(0, img); u.uBl.value = blur; u.uH.value = hueco; u.uL.value = lleno; u.uC.value = cel; u.uO.value = useCurrentFrame() / 30; m.emissive.set(emis); m.emissiveIntensity = ei; m.opacity = op;
  return <primitive object={m} attach="material" />;
};
// casquete: polo en -z (retina) o +z (esclera), con textura acimutal; ab = grados al borde de la textura
const casquete = (k: string, r: number, signo: number, a0: number, a1: number, ab: number, x0?: boolean) => unaVez(k, () => {
  const na = 130, nf = 220, P: number[] = [], U: number[] = [], N: number[] = [], X: number[] = [];
  for (let i = 0; i <= na; i++) for (let j = 0; j <= nf; j++) { const a = ((a0 + ((a1 - a0) * i) / na) * Math.PI) / 180, f = (j / nf) * 6.283185, s = Math.sin(a), n = [s * Math.cos(f), s * Math.sin(f), signo * Math.cos(a)], q = Math.min(1, (a * 180) / Math.PI / ab) * 0.5; N.push(...n); P.push(...n.map((v) => v * r)); U.push(0.5 + q * Math.cos(f), 0.5 + q * Math.sin(f)); if (i < na && j < nf) { const m = i * (nf + 1) + j, t = [m, m + 1, m + nf + 1, m + 1, m + nf + 2, m + nf + 1]; X.push(...(signo < 0 ? t : [t[0], t[2], t[1], t[3], t[5], t[4]])); } }
  void x0; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); return g;
});
// borde del corte: capas retina, coroides y esclera en el plano x = 0
const anillo = () => unaVez('anilloO', () => { const P: number[] = [], K2: number[] = [], X: number[] = [], n = 260, L = [[2.9, '#ffb08a'], [2.935, '#f0906a'], [2.945, '#5a0f12'], [2.985, '#7a1a18'], [2.995, '#fff2e6'], [3.12, '#e2d2c6']] as [number, string][]; for (let i = 0; i <= n; i++) { const a = 0.50 + ((6.2832 - 1.0) * i) / n; L.forEach(([r, c], j) => { const q = C(c).multiplyScalar(0.9 + 0.2 * azar(i * 3 + j)); P.push(0, r * Math.sin(a), r * Math.cos(a)); K2.push(q.r, q.g, q.b); if (i < n && j < 5) { const m = i * 6 + j; X.push(m, m + 1, m + 6, m + 1, m + 7, m + 6); } }); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K2, 3)); g.setIndex(X); g.computeVertexNormals(); return g; });
const irisG = () => unaVez('irisO', () => { const g = new THREE.BufferGeometry(), nr = 44, nf = 256, U: number[] = [], X: number[] = []; for (let i = 0; i <= nr; i++) for (let j = 0; j <= nf; j++) { U.push(j / nf, 1 - i / nr); if (i < nr && j < nf) { const m = i * (nf + 1) + j; X.push(m, m + nf + 1, m + 1, m + 1, m + nf + 1, m + nf + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((nr + 1) * (nf + 1) * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); return g; });
const iris = (p: number) => { const g = irisG(), a = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i <= 44; i++) for (let j = 0; j <= 256; j++) { const u = i / 44, f = (j / 256) * 6.283185, r = p + (1.47 - p) * u; a.setXYZ(i * 257 + j, r * Math.cos(f), r * Math.sin(f), 2.58 + 0.13 * (1 - u) * (1 - 0.9 * Math.exp(-((u / 0.06) ** 2))) - 0.05 * Math.exp(-((u / 0.05) ** 2)) + 0.035 * Math.exp(-(((u - 0.27) / 0.07) ** 2))); } a.needsUpdate = true; g.computeVertexNormals(); return g; };
const lente = (k: number) => { const q = Math.round(k * 40) / 40; return unaVez('lente' + q, () => { const P: THREE.Vector2[] = [], re = 1.12 - 0.08 * q, f = 0.34 + 0.2 * q, b = 0.5 + 0.24 * q; for (let i = 0; i <= 60; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 60; P.push(new THREE.Vector2(Math.max(1e-4, re * Math.cos(a) ** 0.92), (a < 0 ? b : f) * Math.sin(a))); } const g = new THREE.LatheGeometry(P, 90); g.rotateX(Math.PI / 2); return g; }); };
const ciliar = () => unaVez('ciliar', () => { const P: number[] = [], K2: number[] = [], X: number[] = [], nf = 720, ns = 26; for (let i = 0; i <= nf; i++) for (let j = 0; j <= ns; j++) { const f = (i / nf) * 6.283185, s = j / ns, d = Math.abs(Math.sin(f * 36)) ** 0.6, den = 0.30 * Math.sin(Math.PI * s) ** 0.8 * (0.35 + 0.65 * d) * (0.85 + 0.3 * azar(Math.floor((i / nf) * 72))), z = 2.45 - 1.15 * s, r = Math.sqrt(R * R - z * z) - 0.02 - (1.35 * (1 - s) ** 1.6 * 0.2 + den) * (z > 2.3 ? 0.6 : 1), c = C('#3a1c16').lerp(C('#c48468'), clamp(0.15 + d * Math.sin(Math.PI * s) * 0.95)); P.push(r * Math.cos(f), r * Math.sin(f), z); K2.push(c.r, c.g, c.b); if (i < nf && j < ns) { const m = i * (ns + 1) + j; X.push(m, m + 1, m + ns + 1, m + 1, m + ns + 2, m + ns + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K2, 3)); g.setIndex(X); g.computeVertexNormals(); return g; });
// vidrio: córnea (con el paisaje reflejado) y cristalino
const Vidrio: React.FC<{c?: string; f?: number; base?: number; pot?: number; corte?: number; refle?: number; ambar?: number}> = ({c = '#9fdcff', f = 1, base = 0.03, pot = 2.4, corte = 99, refle = 0, ambar = 0}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: {c: {value: new THREE.Color()}, f: {value: 1}, b: {value: 0}, p: {value: 2}, x: {value: 99}, r: {value: 0}, am: {value: 0}, pa: {value: TX.paisaje}},
    vertexShader: 'varying vec3 n,v,o,w; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=-m.xyz; o=position; w=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 c; uniform float f,b,p,x,r,am; uniform sampler2D pa; varying vec3 n,v,o,w; void main(){ if(o.x>x) discard; vec3 N=normalize(n),Vv=normalize(v); if(dot(N,Vv)<0.) N=-N; float a=clamp(dot(N,Vv),0.,1.),k=pow(1.-a,p); vec3 h=normalize(vec3(-.45,.75,.8)); float s=pow(max(dot(N,h),0.),120.),s2=pow(max(dot(N,normalize(vec3(.6,-.35,.75))),0.),60.); vec3 q=c*(k+b)+vec3(1.)*s*.9+vec3(.5,.75,1.)*s2*.25+vec3(1.,.66,.25)*am*(.25+.75*a); if(r>0.){ vec3 e=reflect(-Vv,N); vec2 u=vec2(.5+e.x*.62,.5+e.y*.62); q+=pow(texture2D(pa,u).rgb,vec3(2.2))*r*smoothstep(.75,.45,length(e.xy))*(.4+.6*k); } gl_FragColor=vec4(q*f,1.); }'}), []);
  const u = m.uniforms; u.c.value.set(c); u.f.value = f; u.b.value = base; u.p.value = pot; u.x.value = corte; u.r.value = refle; u.am.value = ambar;
  return <primitive object={m} attach="material" />;
};
// rayos de luz: lo de arriba cae abajo y al revés
const HAZ = [[-0.02, 4.4, 11, '#ffcf4a'], [-0.02, -4.4, 11, '#4fd8ff']] as [number, number, number, string][];
const MatRayo: React.FC<{c: string; op: number; t: number; a: number; b: number; p: number}> = ({c, op, t, a, b, p}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: {c: {value: new THREE.Color()}, o: {value: 1}, t: {value: 0}, l: {value: new THREE.Vector3()}}, vertexShader: 'varying float y; varying vec3 n,v; void main(){ y=position.y+.5; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform vec3 c,l; uniform float o,t; varying float y; varying vec3 n,v; void main(){ float s=mix(l.x,l.y,y),k=pow(abs(dot(n,v)),1.5); float g=.45+.55*pow(.5+.5*sin((s-t*4.)*3.2),3.); gl_FragColor=vec4(c*k*g*o*smoothstep(l.z,l.z-.6,s),1.); }'}), []);
  m.uniforms.c.value.set(c); m.uniforms.o.value = op; m.uniforms.t.value = t; m.uniforms.l.value.set(a, b, p); return <primitive object={m} attach="material" />;
};
const Rayos: React.FC<{t: number; op: number; p: number; foco: number; pup: number; grosor?: number}> = ({t, op, p, foco, pup, grosor = 0.02}) => op < 0.01 ? null : <>{HAZ.flatMap(([sx, sy, sz, c], h) => [[0, 0], [0, 0.8], [0, -0.8], [-0.7, 0.35], [-0.7, -0.35]].map(([ox, oy], i) => {
  const S = V(sx, sy, sz), N = V(0, 0, 1.5), dir = N.clone().sub(S).normalize(), b = N.dot(dir), T = N.clone().addScaledVector(dir, -b + Math.sqrt(b * b - N.lengthSq() + (R - 0.03) ** 2)), of = V(ox, oy, 0).multiplyScalar(pup), co = V(0, sy * 0.055, 3.3).add(of.clone().multiplyScalar(1.25)), le = V(0, 0, 1.75).add(of.clone().multiplyScalar(0.8)), fi = T.clone().add(of.clone().multiplyScalar(0.75 * (1 - foco)));
  let ac = 0; return [S, co, le, fi].slice(0, 3).map((A, j) => { const B = [S, co, le, fi][j + 1], d = B.clone().sub(A), l = d.length(), a0 = ac; ac += l; return a0 > p ? null : <mesh key={`${h}${i}${j}`} position={A.clone().addScaledVector(d, 0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())} scale={[grosor, l, grosor]} renderOrder={14}><cylinderGeometry args={[1, 1, 1, 10, 1, true]} /><MatRayo c={c} op={op * (i ? 0.6 : 1.1)} t={t} a={a0} b={a0 + l} p={p} /></mesh>; });
}))}</>;

const BC: K[] = [
  [0, [4.7, 1.6, 6.3], [0.55, -0.8, -0.5], 56], [1.7, [3.9, 1.2, 4.7], [0.45, -0.65, -1.0], 56], [3.2, [3.9, 1.1, 6.8], [0, -0.55, 0.5], 56], [4.9, [2.4, 0.8, 7.9], [0, -0.35, 2.0], 54], [6.5, [0.95, 0.35, 6.9], [0, -0.2, 2.5], 50], [8.0, [0.2, 0.12, 5.7], [0, -0.12, 2.5], 50], [9.1, [0.02, 0.02, 4.6], [0, -0.03, 2.0], 52],
  [9.8, [0, 0, 2.5], [0, 0, 0], 62], [10.35, [0.12, 0.05, 0.7], [-0.4, 0, -1.6], 64], [10.85, [0.9, 0.3, -0.35], [-1.6, 0.05, 0.2], 64], [11.5, [1.75, 0.6, -0.95], [0.1, -0.25, 1.6], 62], [12.6, [1.95, 0.55, -0.75], [0.1, -0.25, 1.7], 60], [13.6, [1.8, 0.35, -0.7], [0.05, -0.2, 1.6], 60], [14.35, [1.05, 0.2, 0.2], [-1.9, -0.1, -0.7], 62], [15.1, [0.1, 0.1, 1.15], [-0.05, -0.55, -2.9], 70], [16.4, [0, 0.05, 1.2], [0, -0.55, -2.9], 70], [17.8, [0, 0.05, 0.9], [0, -0.45, -2.9], 68], [19.2, [-0.05, 0, -2.0], [0, 0, -2.9], 56],
];
const BC2: K[] = [[30.6, [-0.9, 0.6, 0.6], [0.7, -0.15, -2.7], 60], [32.2, [0.45, 0.25, -0.9], [1.0, -0.05, -2.7], 58], [33.6, [0.75, 0.15, -1.25], [1.06, -0.02, -2.69], 56], [35.0, [0.2, 0.1, 0.6], [0.4, -0.5, -2.8], 66], [36.6, [0.05, 0.1, 1.15], [0.12, -0.55, -2.9], 70], [38.4, [0.05, 0.1, 0.95], [0.15, -0.55, -2.9], 68], [40, [0, 0.1, 1.1], [0, -0.3, -2.9], 58]];
const Globo: React.FC<{t: number}> = ({t}) => {
  const dos = t > 30, q = camaraEn(dos ? BC2 : BC, t), fuera = !dos && t < 9.7, cx = dos ? 99 : t < 3.0 ? 0 : 3.4 * paso(t, 2.9, 4.0), cortado = cx < 0.02;
  // la pupila se cierra con luz y se abre sin ella
  const pup = 0.5 + 0.34 * sube(t, 6.9, 7.6, 7.9, 8.5) - 0.24 * sube(t, 7.9, 8.5, 8.8, 9.3) + 0.3 * paso(t, 8.9, 9.5) + 0.015 * Math.sin(t * 5), luzP = 1 + 0.7 * sube(t, 7.9, 8.4, 8.8, 9.4) - 0.45 * sube(t, 6.9, 7.6, 7.9, 8.4);
  const aco = dos ? 0.5 : 0.15 + 0.85 * sube(t, 11.9, 12.7, 12.9, 13.3) + 0.35 * paso(t, 13.2, 13.7) + 0.35 * paso(t, 15.1, 16.2), bl = dos ? 0 : t < 5 ? 0 : 1 - paso(t, 14.9, 16.3), entra = dos ? 0 : t < 3.6 ? 99 : 9 * paso(t, 4.0, 5.2) + 20 * paso(t, 5.2, 6.4);
  const img = dos ? sube(t, 34.0, 35.0) : 1, cel = dos ? sube(t, 32.0, 33.2, 34.0, 34.9) : 0, hue = dos ? paso(t, 34.6, 35.2) : 0, lle = dos ? paso(t, 36.9, 38.2) : 0, zo = lente(aco), fu = dos ? 0 : 1 - paso(t, 9.2, 9.95);
  return <Lienzo amb={0.4 + 0.15 * fu}>
    <Niebla color={fuera ? '#041426' : '#1a0604'} d={0.012} /><Ojo q={q} t={t} near={0.02} />
    <ambientLight intensity={0.7 - 0.44 * fu} color={C('#ffd8c0').lerp(C('#d6e8ff'), fu).getStyle()} />
    {fu > 0 ? <><directionalLight position={[-4, 6, 9]} intensity={1.35 * luzP * fu} color="#fff2de" /><directionalLight position={[6, 1, 3]} intensity={0.6 * fu} color="#ffe2cc" /><directionalLight position={[-6, -2, -6]} intensity={2.2 * fu} color="#3f9cff" /></> : null}
    <pointLight position={cx < 3 ? [2.4, 1.2, 0.4] : [q[0] * 0.8, q[1] * 0.8 + 0.5, clamp(q[2], -1.6, 0.9)]} intensity={dos ? 7 : 8} color="#fff0e0" /><pointLight position={[-1.2, -0.8, 1.0]} intensity={4} color="#ffb48a" />
    {/* paredes */}
    <mesh geometry={casquete('retO', R, -1, 0, 148, 150)}><MatO map="retina" bump="retina-h" bs={2.2} rug={0.42} capa={0.4} doble corte={cx} img={img} blur={bl} hueco={hue} lleno={lle} cel={cel} borde="#ff8a5a" bf={0.15} /></mesh>
    {!dos && t < 10.4 && <mesh geometry={casquete('escO', RE, 1, 28.5, 180, 170)}><MatO map="esclera" rug={0.45} capa={0.9} corte={cx} borde="#6fb8ff" bf={0.75} doble reves="#8a2a1c" /></mesh>}
    {!dos && t < 3.5 && <>{t < 3.03 && <mesh geometry={anillo()}><MatO vc rug={0.6} capa={0.5} doble bf={0.1} emis="#ffffff" ei={0.0} /></mesh>}
      <mesh geometry={casquete('retO', R, -1, 0, 148, 150)} renderOrder={10}><MatO map="retina" img={1 - paso(t, 2.5, 3.2)} doble solo capa={0} /></mesh><mesh geometry={casquete('escO', RE, 1, 28.5, 180, 170)} renderOrder={9}><Vidrio c="#3fa8ff" f={0.75 * (1 - paso(t, 2.5, 3.3))} pot={2.6} base={0.012} /></mesh></>}
    {!dos && <><mesh geometry={ciliar()}><MatO vc rug={0.5} capa={0.7} doble corte={cx} borde="#ff9a7a" bf={0.3} /></mesh>
      <mesh geometry={iris(pup)}><MatO map="iris" bump="iris-h" bs={3} rug={0.38} capa={0.35} doble corte={cx} borde="#7fe0ff" bf={0.12} reves="#6a3524" emis="#ffffff" ei={0} /></mesh>
      {fuera && !cortado && <mesh position={[0, 0, 2.5]}><circleGeometry args={[1.3, 60]} /><meshBasicMaterial color="#010204" transparent opacity={paso(t, 3.0, 3.8) * (1 - paso(t, 9.25, 9.75))} /></mesh>}
      {/* cristalino, sus hilos y sus capas */}
      <Instancias geo={unaVez('hilo', () => new THREE.CylinderGeometry(0.0042, 0.0042, 1, 6))} n={260} f={(i) => { const a = (i / 260) * 6.283 + 0.012 * azar(i), re = 1.10 - 0.08 * aco, z0 = 1.75 + (i % 2 ? 0.12 : -0.12), A = V(re * Math.cos(a), re * Math.sin(a), z0), rc = 1.72 - 0.06 * aco, B = V(rc * Math.cos(a), rc * Math.sin(a), 1.85 + (i % 3) * 0.05), d = B.clone().sub(A), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())), m = A.clone().addScaledVector(d, 0.5); return {p: [m.x, m.y, m.z], r: [e.x, e.y, e.z], s: [1, m.x > cx ? 1e-5 : d.length(), 1]}; }}><meshStandardMaterial color="#d8b89a" emissive="#8a5a3a" emissiveIntensity={0.3} roughness={0.5} /></Instancias>
      <group position={[0, 0, 1.75]}>{[1, 0.78, 0.56, 0.34].map((s, i) => <mesh key={s} geometry={zo} scale={s} renderOrder={11 + i}><Vidrio c={i ? '#ffd9a0' : '#c8f0ff'} f={(i ? 0.30 : 0.62) * (t < 4 ? 0.7 : 1) * (1 - paso(t, 14.3, 14.9)) * (t > 9.4 && t < 10.6 ? 1 - 0.75 * sube(t, 9.4, 9.8, 10.2, 10.6) : 1)} pot={i ? 3.4 : 2.0} base={i ? 0.005 : 0.03} ambar={i ? 0 : 0.10 + 0.16 * sube(t, 10.8, 11.6, 13.4, 14.2)} /></mesh>)}</group>
      <mesh geometry={unaVez('corO', () => { const g = new THREE.SphereGeometry(1.95, 90, 40, 0, Math.PI * 2, 0, 0.855); g.rotateX(Math.PI / 2); g.translate(0, 0, 1.47); return g; })} renderOrder={16}><Vidrio c="#8fd4ff" f={0.3 + 0.7 * fu} base={0.018} pot={2.6} refle={0.55 * paso(t, 3.2, 4.2) * fu} corte={cortado ? 99 : 99} /></mesh></>}
    {/* luz que entra por la pupila vista desde dentro */}
    {!dos && t > 10 && <mesh position={[0, 0, 2.62]}><circleGeometry args={[1.2, 60]} /><meshBasicMaterial color="#fff0cf" /></mesh>}
    {!dos && <Rayos t={t} op={t < 4 ? 0.8 : t < 9.6 ? sube(t, 4.0, 4.4, 6.2, 7.4) : sube(t, 10.8, 11.6, 16.6, 17.6)} p={entra} foco={t < 5 ? 1 : 1 - bl * (0.35 + 0.65 * (1 - aco))} pup={Math.min(0.8, pup)} grosor={t < 4 ? 0.022 : 0.026} />}
    {/* músculos y nervio */}
    {fuera && [0, 1, 2, 3].map((i) => { const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); return t < 3.7 && c > 0.5 ? null : <mesh key={i} geometry={unaVez('musO' + i, () => pintar(barrido(curva([[c * 2.55, s * 2.55, 1.85], [c * 3.1, s * 3.1, 0.7], [c * 3.2, s * 3.2, -0.6], [c * 2.7, s * 2.7, -2.6], [c * 1.5, s * 1.5, -5.4], [c * 0.6, s * 0.6, -8]]), (u, w) => (0.62 - 0.25 * u) * (1 + 0.05 * Math.sin(w * 14)) * (0.55 + 0.45 * Math.abs(Math.cos(w))) * (u < 0.02 ? 0.3 : 1), 90, 60, 0.32), (v, k) => { k.set('#8a1f1e').lerp(C('#d8685a'), 0.5 + 0.5 * Math.sin(Math.atan2(v.y, v.x) * 60 + v.z)); }))}><MatCarne bulto={0.3} poro={5} brillo={0.6} borde="#6fa8ff" bf={0.5} /></mesh>; })}
    {fuera && <mesh geometry={unaVez('nerO', () => pintar(barrido(curva([[1.0, 0.1, -2.75], [1.25, 0.1, -3.6], [1.3, 0.05, -5.4], [1.1, 0, -8.4]]), () => 0.42, 80, 40), (_, k) => { k.set('#f0d49a'); }))}><MatCarne bulto={0.25} poro={6} brillo={0.6} borde="#ffd98a" bf={0.4} /></mesh>}
    {/* fibras que se juntan en la salida del nervio */}
    {dos && <Puntos n={900} tam={0.05} op={sube(t, 30.8, 31.6, 33.2, 34.2)} color="#ffe07a" encima f={(i) => { const a = azar(i) * 6.283, u = 1 - mod1(azar(i + 9) + t * 0.32), an = 0.09 + 1.25 * u * (0.5 + 0.5 * azar(i + 40)), e = DIS.clone().normalize(), x = V(0, 1, 0).cross(e).normalize(), y = e.clone().cross(x), p = e.multiplyScalar(Math.cos(an)).addScaledVector(x, Math.sin(an) * Math.cos(a + 0.5 * u)).addScaledVector(y, Math.sin(an) * Math.sin(a + 0.5 * u)).multiplyScalar(R - 0.05); return [p.x, p.y, p.z - (an < 0.12 ? 0.2 : 0)]; }} brillo={(i) => 0.4 + 0.6 * azar(i + 3)} />}
    {!fuera && <Puntos n={160} tam={0.03} op={0.4} color="#ffe2c0" f={(i) => [(azar(i) - 0.5) * 4, (azar(i + 90) - 0.5) * 4, -2.4 + 3.6 * mod1(azar(i + 7) + t * 0.01)]} />}
  </Lienzo>;
};

// ---------- conos y bastones ----------
const DE: K[] = [[18.0, [0.2, 4.6, 5.0], [0.1, 0.4, 0], 62], [19.0, [0.1, 2.0, 2.2], [0.05, -1.0, -3.0], 64], [20.2, [0.25, -0.35, -0.8], [0.0, -1.35, -5.5], 66], [21.6, [-0.2, -0.75, -3.6], [0.2, -1.2, -8.6], 66], [22.8, [0.05, -0.3, -6.0], [0, 0.1, -10.5], 66], [24.6, [0.2, 0.9, -9.0], [0.05, 1.5, -15], 68]];
const flash = 'float fl(float s){ float p=fract(s*7.13+uT*(.35+.25*s)); return smoothstep(0.,.06,p)*exp(-p*5.)*uE; }';
const UC = {uT: {value: 0}, uE: {value: 0}};
const MatCel: React.FC<{brillo?: string; op?: number; disco?: boolean}> = ({brillo = '#ff9a1a', op = 1, disco}) => {
  const m = useMemo(() => { const q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, transparent: op < 1, opacity: op, depthWrite: op > 0.6});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, UC, {uG: {value: new THREE.Color(brillo)}});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vS; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vec3 ip=vec3(instanceMatrix[3]); vS=fract(sin(dot(floor(ip.xz*20.+.5),vec2(12.9898,78.233)))*43758.5453);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vS; varying vec3 vO; uniform float uT,uE; uniform vec3 uG; ${flash} ${RUIDO}`)
        .replace('#include <normal_fragment_maps>', disco ? '#include <normal_fragment_maps>\n if(vO.y<-.62){ float a=cos(vO.y*150.); normal=normalize(normal+.32*a*(viewMatrix*vec4(0.,1.,0.,0.)).xyz); diffuseColor.rgb*=.78+.22*sin(vO.y*150.); }' : '#include <normal_fragment_maps>')
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.2); float e=fl(vS); outgoingLight*=.82+.36*rn(vO*22.+vS*40.); outgoingLight+=diffuseColor.rgb*fr*1.3; outgoingLight+=uG*e*(.15+.95*${disco ? 'smoothstep(-.4,-1.2,vO.y)' : '.6'}+fr);\n#include <opaque_fragment>`); };
    q.customProgramCacheKey = () => 'cel' + !!disco; return q; }, [brillo, op, disco]);
  return <primitive object={m} attach="material" />;
};
const perfil = (k: string, P: number[][], col: (y: number, c: THREE.Color) => void, n = 90) => unaVez(k, () => pintar(new THREE.LatheGeometry(new THREE.SplineCurve(P.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n), 18), (v, c) => col(v.y, c)));
const baston = () => perfil('baston', [[0.001, -2.75], [0.07, -2.73], [0.093, -2.62], [0.095, -1.6], [0.095, -0.7], [0.05, -0.62], [0.05, -0.56], [0.1, -0.46], [0.105, 0], [0.05, 0.3], [0.04, 0.42], [0.098, 0.55], [0.1, 0.66], [0.04, 0.8], [0.03, 1.1], [0.06, 1.2], [0.001, 1.26]], (y, c) => { if (y < -0.6) c.set('#5a2bb8').lerp(C('#b05ae0'), 0.5 + 0.5 * Math.sin(y * 4)); else if (y > 0.46 && y < 0.78) c.set('#6a3f9a'); else c.set('#b04a48').lerp(C('#e88a68'), clamp(y + 0.6)); });
const cono = () => perfil('cono', [[0.001, -1.95], [0.05, -1.92], [0.08, -1.6], [0.125, -1.0], [0.15, -0.66], [0.09, -0.6], [0.09, -0.55], [0.18, -0.42], [0.2, 0.0], [0.13, 0.32], [0.08, 0.42], [0.16, 0.56], [0.165, 0.68], [0.06, 0.84], [0.05, 1.05], [0.1, 1.18], [0.001, 1.25]], (y, c) => { if (y < -0.6) c.set('#ffffff'); else if (y > 0.46 && y < 0.8) c.set('#5a3a90'); else c.set('#c06a3a').lerp(C('#f0a868'), clamp(y + 0.6)); });
const bipolar = () => perfil('bipolar', [[0.001, 1.3], [0.07, 1.33], [0.03, 1.42], [0.028, 1.7], [0.12, 1.84], [0.13, 1.95], [0.035, 2.1], [0.03, 2.35], [0.09, 2.45], [0.001, 2.5]], (y, c) => { c.set('#1a6a74').lerp(C('#6ac8b8'), clamp((y - 1.3) / 1.2)); }, 60);
const ganglio = () => unaVez('gangl', () => pintar(new THREE.IcosahedronGeometry(0.26, 12), (v, c) => { v.multiplyScalar(1 + 0.18 * Math.sin(v.x * 17) * Math.sin(v.z * 15 + 1)); c.set('#e09a3a').lerp(C('#ffe0a0'), 0.5 + v.y * 1.6); }));
const ES = 0.25, NX = 29;
const Celulas: React.FC<{t: number}> = ({t}) => {
  const q = camaraEn(DE, t); UC.uT.value = t * 1.35; UC.uE.value = paso(t, 19.6, 20.6);
  const nz = 58, n = NX * nz, z0 = Math.floor((q[2] + 1.6) / (ES * 0.87)), cel = (i: number) => { const iz = z0 - Math.floor(i / NX), ix = (i % NX) - (NX - 1) / 2, h = azar(ix * 7.13 + iz * 3.71 + 500), x = (ix + (iz & 1 ? 0.5 : 0)) * ES + 0.05 * (h - 0.5), z = iz * ES * 0.87 + 0.05 * (azar(ix * 3.3 + iz * 9.1 + 90) - 0.5), co = (((ix * 2 + iz * 3) % 13) + 13) % 13 === 0 || h > 0.955, d = Math.min(Math.hypot(x - q[0], z - q[2]), z < q[2] ? Math.abs(x - q[0]) * 1.9 + 0.22 * (q[2] - z) : 99); return {x, z, co, h, lib: q[1] < 1.4 && q[1] > -3 ? paso(d, 0.95, 1.35) : 1}; };
  const sale = paso(t, 21.4, 22.4);
  return <Lienzo amb={0.42}>
    <Niebla color="#0c0620" d={0.13} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.22} color="#d8ccff" /><pointLight position={[q[0] - 0.6, q[1] + 0.9, q[2] + 0.5]} intensity={4.5} color="#fff0e0" /><pointLight position={[1.8, 1.2, q[2] - 4.5]} intensity={18} color="#ffb25a" /><pointLight position={[-1.8, -2.4, q[2] - 5]} intensity={20} color="#6a5aff" />
    <Instancias geo={baston()} n={n} f={(i) => { const c = cel(i); return {p: [c.x, 0.08 * (c.h - 0.5), c.z], r: [0.04 * Math.sin(t * 1.2 + c.z * 2), c.h * 6, 0.04 * Math.sin(t * 1.1 + c.x * 2 + c.z)], s: c.co ? 1e-5 : Math.max(1e-5, c.lib)}; }}><MatCel disco /></Instancias>
    <Instancias geo={cono()} n={n} f={(i) => { const c = cel(i); return {p: [c.x, 0.05 * (c.h - 0.5), c.z], r: [0.04 * Math.sin(t * 1.2 + c.z * 2), c.h * 6, 0.04 * Math.sin(t * 1.1 + c.x * 2 + c.z)], s: c.co ? Math.max(1e-5, c.lib) : 1e-5, c: ['#ff6a5a', '#7af08a', '#5ab8ff'][Math.floor(c.h * 97) % 3]}; }}><MatCel disco brillo="#ffb03a" /></Instancias>
    <Instancias geo={bipolar()} n={Math.floor(n / 2)} f={(i) => { const c = cel(i * 2); return {p: [c.x, 0, c.z], s: Math.max(1e-5, c.lib * paso(Math.hypot(c.x - q[0], c.z - q[2]), q[1] > 1.2 && q[1] < 2.8 ? 0.35 : 0, 0.8))}; }}><MatCel op={0.85} /></Instancias>
    <Instancias geo={ganglio()} n={Math.floor(n / 12)} f={(i) => { const c = cel(i * 12 + 5); return {p: [c.x, 2.78 + 0.1 * c.h, c.z], r: [c.h * 6, 0, 0], s: Math.max(1e-5, paso(Math.hypot(c.x - q[0], 2.8 - q[1], c.z - q[2]), 1.5, 2.4))}; }}><MatCel op={0.9} /></Instancias>
    {/* fibras que forman el nervio */}
    <Instancias geo={unaVez('axO', () => pintar(barrido(curva([[0, 0, 1], [0.04, 0.03, 0.3], [-0.03, -0.02, -0.4], [0, 0, -1]]), () => 0.02, 20, 8), (_, c) => { c.set('#ffe2a0'); }))} n={150} f={(i) => { const z = q[2] + 3 - ((i * 1.7) % 20), x = (azar(i) - 0.5) * 6; return {p: [x, 3.16 + 0.22 * azar(i + 9), z], s: [1, 1, 2.2 * paso(Math.hypot(x - q[0], 3.2 - q[1], z - q[2]), 1.6, 2.6) + 1e-5]}; }}><MatCel /></Instancias>
    {/* piso de pigmento */}
    <Instancias geo={unaVez('epr', () => pintar(new THREE.CylinderGeometry(0.29, 0.29, 0.3, 6), (v, c) => { c.set('#2a1220').lerp(C('#7a3a4a'), clamp(v.y * 3 + 0.4)); }))} n={420} f={(i) => { const iz = Math.floor((q[2] + 1) / 0.46) - Math.floor(i / 14), ix = (i % 14) - 6.5; return {p: [(ix + (iz & 1 ? 0.5 : 0)) * 0.53, -3.0, iz * 0.46]}; }}><meshPhysicalMaterial vertexColors roughness={0.5} clearcoat={0.5} /></Instancias>
    {/* luz que baja */}
    <Instancias geo={unaVez('foton', () => new THREE.CapsuleGeometry(0.011, 0.34, 4, 8))} n={260} f={(i) => { const u = mod1(azar(i) + t * (0.5 + 0.3 * azar(i + 4))); return {p: [(azar(i + 20) - 0.5) * 5, 4.4 - 6.2 * u, q[2] + 0.4 - 11 * azar(i + 60)], s: Math.sin(Math.PI * u) * paso(t, 18.4, 19.4) + 1e-5}; }}><meshBasicMaterial color="#fff0b0" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} /></Instancias>
    {/* señal eléctrica: sube por las células y corre por las fibras */}
    <Puntos n={1500} tam={0.1} op={sale} color="#5fe8ff" encima f={(i) => { const c = cel((i * 7) % n), u = mod1(azar(i * 1.3) + t * 0.55); return u < 0.55 ? [c.x + 0.02 * Math.sin(t * 30 + i), -0.4 + 6.0 * u, c.z] : [c.x, 3.2 + 0.1 * azar(i), c.z - (u - 0.55) * 14]; }} brillo={(i) => 0.35 + 0.65 * azar(i + 5)} />
  </Lienzo>;
};

// ---------- cabeza y cuerpo ----------
const CAM: K[] = [
  [23.4, [0.95, 16.0, 1.55], [0.2, 15.88, 0.35], 50], [25.0, [2.0, 16.45, 1.15], [0.05, 15.95, 0.1], 50], [26.8, [2.65, 16.75, -0.9], [0, 16.0, -0.25], 50], [28.2, [1.4, 16.9, -3.6], [0, 16.0, -0.3], 50], [29.5, [0.15, 16.75, -5.4], [0, 16.85, 0], 50], [31.4, [0.05, 16.7, -5.0], [0, 16.8, 0], 50],
  [38.2, [0.8, 16.0, 2.3], [0.05, 15.85, 0.3], 50], [39.6, [0.9, 15.6, 4.6], [0.05, 15.2, 0], 50], [41.2, [0.6, 13.2, 10.2], [0, 12.6, 0], 50], [43, [0.2, 12.6, 12.6], [0, 12.0, 0], 50],
];
const Camara: React.FC<{t: number}> = ({t}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera, q = camaraEn(CAM, t);
  c.position.set(q[0] + 0.006 * Math.sin(t * 0.9), q[1] + 0.006 * Math.sin(t * 1.3 + 1), q[2]); c.lookAt(q[3], q[4], q[5]); c.fov = q[6]; c.near = 0.02; c.far = 90; c.updateProjectionMatrix(); return null;
};
const VIA = [1, -1].map((s) => [[0.3, 15.95, 0.4], [0.25, 15.99, 0.27], [0.15, 16.1, 0.13], [0.0, 16.18, 0.05], [-0.1, 16.18, -0.05], [-0.2, 16.17, -0.2], [-0.27, 16.2, -0.36], [-0.3, 16.24, -0.55], [-0.24, 16.2, -0.8], [-0.1, 16.12, -1.0]].map(([x, y, z]) => [x * s, y, z]));
const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const fin = paso(t, 38, 39.4), av = fin > 0 ? 1 : paso(t, 24.2, 27.4), ve = t < 36 ? paso(t, 27.0, 28.3) : 0.5, tj = 0.75 + 0.25 * Math.sin(t * 4), L = lat(t), pai = t < 36 ? paso(t, 28.4, 29.6) : 0, vias = unaVez('viaO', () => VIA.map((p) => curva(p)));
  return <>
    <Camara t={t} /><Ambiente i={0.42} />
    {pai > 0.01 && <mesh position={[0, 13.4, 7]} rotation={[0, Math.PI, 0]} renderOrder={-5}><planeGeometry args={[11, 22]} /><Valle op={pai} /></mesh>}
    <ambientLight intensity={0.24} color="#9cc8ff" /><directionalLight position={[4, 19, 8]} intensity={2.6} color="#fff0de" /><directionalLight position={[-6, 15, -7]} intensity={2.4} color="#3fb2ff" />
    <pointLight position={[0.25, 16.3, -1.45]} intensity={2.2 * ve * tj} color="#ffb13a" distance={2} />
    <Cristal g={geo('piel')} f={0.9 * (1 - 0.35 * pai)} barrido={t > 40.4 ? 17.6 - (t - 40.4) * 6 : -99} cerca={[0.2, 0.9]} />
    <Cristal g={G.craneo} f={0.22 * (1 - 0.6 * fin) * (1 - 0.7 * pai)} color="#bcd4ff" pot={1.6} cerca={[0.2, 0.9]} orden={7} />
    <Tejido k="cerebro" e={{v: 0.42 + 0.58 * Math.max(paso(t, 25.6, 27.2), 0), holo: 0.75 * (1 - paso(t, 25.6, 27.2)), luz: 0.12 + 0.3 * ve * tj, color: t > 26.4 ? '#ffb13a' : '#3fa0ff'}} brillo={0.5} poro={14} />
    <mesh geometry={G.esclera}><MatCarne bulto={0.12} poro={14} brillo={1} borde="#9fdcff" bf={0.5} /></mesh><mesh geometry={G.iris}><MatCarne bulto={0.3} poro={60} brillo={0.6} borde="#7fe0ff" bf={0.5} emis="#1a6a8a" ei={0.5} /></mesh>
    {[1, -1].map((s) => <mesh key={s} position={[0.303 * s, 15.955, 0.628]}><circleGeometry args={[0.024, 30]} /><meshBasicMaterial color="#020306" /></mesh>)}
    {[1, -1].map((s) => <group key={s} scale={[s, 1, 1]}><Cristal g={G.cornea} f={0.9} color="#bfe8ff" cerca={[0.05, 0.3]} /></group>)}
    <mesh geometry={G.musculos}><MatCarne bulto={0.35} poro={40} brillo={0.6} borde="#ff9a8a" bf={0.4} op={1} /></mesh>
    <mesh geometry={G.nervio} renderOrder={12}><MatCarne bulto={0.25} poro={40} brillo={0.6} borde="#ffd98a" bf={0.8} emis="#ffb43a" ei={0.25 + 0.25 * tj} /></mesh>
    {t > 36.5 && <><Tejido k="corazon" e={{v: 0.95, luz: 0.5 * L, color: '#ff3a2a', latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]}} brillo={0.85} poro={20} /><Tejido k="grandes" e={{v: 0.95}} brillo={0.6} /><Vaso g={vasosRojos()} color="#c4242a" f={0.7} />
      {['columna', 'costillas', 'esternon', 'cadera', 'resto'].map((k) => <mesh key={k} geometry={G[k]}><MatCarne bulto={0.42} poro={11} brillo={0.28} borde="#8fc0ff" bf={0.35} /></mesh>)}</>}
    {vias.map((c, i) => <React.Fragment key={i}>
      <mesh geometry={unaVez('viaG' + i, () => new THREE.TubeGeometry(c, 120, 0.012, 8))} renderOrder={21}><meshBasicMaterial color="#ffcf6a" transparent opacity={0.3 * paso(t, 24, 25)} depthTest={false} /></mesh>
      <Puntos n={260} tam={0.055} op={0.95 * (1 - 0.5 * fin)} color="#ffe08a" encima f={(j) => { const p = c.getPointAt(clamp(av * mod1(azar(j * 1.7) + t * 0.42))); return [p.x + (azar(j + 60) - 0.5) * 0.025, p.y + (azar(j + 160) - 0.5) * 0.025, p.z + (azar(j + 260) - 0.5) * 0.025]; }} brillo={(j) => 0.4 + 0.6 * azar(j)} /></React.Fragment>)}
    {ve > 0.01 && t < 36 && [1, -1].map((s) => <Puntos key={s} n={170} tam={0.07} op={0.85 * ve * (1 - 0.55 * pai)} color="#ffc24a" encima f={(j) => { const a = azar(j) * 6.283 + t * 0.4, r = 0.2 * Math.sqrt(azar(j + 9)) * (1 + 0.12 * Math.sin(t * 5)); return [s * (0.13 + r * 0.7 * Math.cos(a) * 0.8), 16.12 + r * Math.sin(a), -1.02 + 1.4 * r * r]; }} brillo={(j) => 0.25 + 0.75 * azar(j + 4) * (0.6 + 0.4 * Math.sin(t * 9 + j))} />)}
    <Puntos n={240} tam={0.04} op={0.4 * (1 - pai)} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 7, 9 + ((azar(i + 300) * 9 + t * 0.12) % 9), (azar(i + 700) - 0.5) * 7]} />
  </>;
};

// paisaje al derecho; por debajo de la foto sigue la hierba
const Valle: React.FC<{op: number}> = ({op}) => { const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {p: {value: TX.paisaje}, o: {value: 0}}, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D p; uniform float o; varying vec2 u; void main(){ float v=(u.y-.5)*2.; if(v<0.) v=.10-abs(mod(-v,.2)-.10); vec3 c=texture2D(p,vec2(u.x,v)).rgb; c*=1.-.55*smoothstep(.5,.2,u.y); gl_FragColor=vec4(pow(c,vec3(1./2.2)),o*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x)); }'}), []); m.uniforms.o.value = op; return <primitive object={m} attach="material" />; };

const TXT: [string, number, number][] = [
  ['LA *CÓRNEA*', 4.7, 5.9], ['LA *PUPILA*', 6.0, 7.3], ['SE *ABRE* Y SE CIERRA', 7.5, 9.3], ['EL *CRISTALINO*', 10.7, 11.9], ['CAMBIA DE *FORMA*', 12.1, 13.9], ['LA *RETINA*', 14.8, 16.1], ['CAE DE *CABEZA*', 16.5, 18.2], ['SEÑAL *ELÉCTRICA*', 22.2, 23.6],
  ['*NERVIO* ÓPTICO', 24.6, 26.0], ['ATRÁS DE TU *CEREBRO*', 26.4, 28.3], ['VES AL *DERECHO*', 28.9, 30.8], ['AQUÍ SALE EL *NERVIO*', 31.3, 32.7], ['SIN *CÉLULAS*', 32.9, 34.4], ['TU *PUNTO CIEGO*', 35.0, 36.7], ['TU CEREBRO LO *RELLENA*', 36.9, 38.6], ['¿QUÉ OTRA *PARTE*?', 39.1, 41.2], ['*COMÉNTALO* 👇', 41.4, 43.4],
];
export const ReelOjo: React.FC = () => {
  LENTE.k = 1.3;
  useFuente();
  const o1 = useMallas(), o2 = useOjo(), ok = o1 && o2, f = useCurrentFrame(), {fps} = useVideoConfig(), t = aDiseno(f / fps);
  const g = Math.max(t < 25 ? 1 - paso(t, 24.4, 24.5) : 0, sube(t, 30.6, 31.5, 38.3, 39.2)), c = sube(t, 18.2, 19.0, 23.4, 24.3), m0 = t >= 23.3 && g < 1, verG = t < 19.1 || t > 30.5;
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 60%, rgba(0,2,6,.6) 100%)'}} />, azul = 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)';
  const n = Math.round(97e6 * paso(t, 19.0, 20.5)), cu = sube(t, 18.9, 19.2, 21.7, 22.0);
  return <AbsoluteFill style={{background: '#02060c'}}>
    {(t > 23.3 && t < 31.6) || t > 38.2 ? <><AbsoluteFill style={{background: azul}} />{ok && <Lona><Mundo t={t} /></Lona>}{vi}</> : null}
    {ok && verG && g > 0.002 && <Abre k={t < 25 ? 1 : g}><AbsoluteFill style={{background: t < 9.8 ? azul : '#1a0805'}} /><AbsoluteFill><Globo t={t} /></AbsoluteFill>{vi}</Abre>}
    {ok && c > 0.002 && <Abre k={c}><AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #2a1a5c 0%, #0c0620 110%)'}} /><AbsoluteFill><Celulas t={t} /></AbsoluteFill>{vi}</Abre>}
    {m0 ? null : null}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {t < 3.5 && <Texto s="TU OJO VE EL MUNDO *AL REVÉS*" t={t} dur={3.5} px={66} ya />}
    {TXT.map(([s, x, y]) => (t >= x && t < y ? <Texto key={s} s={s} t={t - x} dur={y - x} px={50} /> : null))}
    {cu > 0 && <div style={{position: 'absolute', left: 40, right: 40, top: 1400, transform: 'translateY(-50%)', textAlign: 'center', opacity: cu, fontFamily: "'Mont', sans-serif", fontWeight: 900, textShadow: '0 0 6px rgba(0,0,0,.95), 0 3px 16px rgba(0,0,0,.95), 0 0 40px rgba(0,0,0,.7)'}}><div style={{fontSize: 118, color: '#ffd02e', fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>{String(n).replace(/\B(?=(\d{3})+$)/g, ' ')}</div><div style={{fontSize: 46, color: '#fff', letterSpacing: '0.05em'}}>CÉLULAS EN CADA OJO</div></div>}
  </AbsoluteFill>;
};
