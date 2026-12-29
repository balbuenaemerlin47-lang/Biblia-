// Reel vertical "Cuerdas vocales": cuello → laringe vista desde arriba → se abren → se cierran → aire de los pulmones → corte → aguda/grave → boca → nódulos → cuerpo.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, clamp, curva, Instancias, Lienzo, mod1, paso, Puntos, sube, unaVez, V} from './Base2';
import {Abre, Lona} from './Completo';
import CUE from './cuerdas.json';
import TIEMPOS from './cuerdas-voz.json';
import HUE from './huesos.json';
import {Ambiente, camaraEn, K, lat, useUnDibujo} from './Muestra';
import {Cristal, geo, RUIDO, Tejido, useMallas, Vaso, vasosRojos} from './Piezas';
import {Texto} from './ReelIntestino';

const VOZ = TIEMPOS.voz as [number, number][];
export const FIN_CUERDAS = VOZ[VOZ.length - 1][0];
const aDiseno = (t: number) => { let i = 0; while (i < VOZ.length - 2 && t >= VOZ[i + 1][0]) i++; const [a, x] = VOZ[i], [b, y] = VOZ[i + 1]; return x + ((t - a) / (b - a)) * (y - x); };
const TXT = TIEMPOS.textos as [string, number, number][];

const G: Record<string, THREE.BufferGeometry> = {}, HU = ['columna', 'costillas', 'esternon', 'resto', 'cadera', 'craneo'], LA = ['cartilagos', 'epiglotis', 'hioides', 'traquea', 'lengua', 'labios', 'cuerdas', 'piel2', 'musculos'];
type M = {v: number; i: number; n: number; c: number; t: number};
let carga: Promise<void> | null = null;
const cargar = () => (carga ??= Promise.all([...HU, ...LA].map(async (k) => {
  const la = LA.includes(k), m = ((la ? CUE : HUE) as unknown as Record<string, M>)[k], b = await (await fetch(staticFile(`${la ? 'cuerdas' : 'organos'}/${k}.bin`))).arrayBuffer(), g = new THREE.BufferGeometry(), p = new Float32Array(b.slice(0, m.v * 12)); for (let i = 0; i < p.length; i++) p[i] *= 10;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1)); g.computeBoundingSphere(); G[k] = g;
})).then(() => undefined));
const useHuesos = () => { const [ok, set] = React.useState(!!G.musculos); React.useEffect(() => { if (ok) return; const h = delayRender('huesos'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]); return ok; };

// ---------- laringe por dentro: un solo tejido continuo (faringe → borde → cuerdas falsas → cuerdas → tráquea). 1 unidad = 1 cm; x lados, y arriba, z adelante ----------
// nivel: [y, medio ancho, medio largo, centro z]
const NIV: number[][] = [
  [4.6, 2.3, 1.9, -0.35], [3.0, 2.1, 1.75, -0.35], [1.6, 1.8, 1.6, -0.3], [0.75, 1.5, 1.5, -0.25], [0.5, 1.22, 1.38, -0.2], [0.85, 1.0, 1.24, -0.12], [1.25, 0.86, 1.1, -0.06], [1.2, 0.7, 0.98, -0.03], [0.85, 0.55, 0.9, 0], [0.5, 0.36, 0.86, 0],
  [0.36, 0.30, 0.84, 0], [0.25, 0.42, 0.84, 0], [0.18, 0.50, 0.84, 0], [0.15, 0.34, 0.84, 0], [0.125, 0.13, 0.83, 0], [0.08, 0.02, 0.82, 0], [0.01, 0.0, 0.82, 0], [-0.07, 0.05, 0.82, 0], [-0.27, 0.34, 0.8, 0], [-0.8, 0.62, 0.76, -0.02], [-1.4, 0.76, 0.74, -0.05], [-2.6, 0.8, 0.74, -0.12], [-4.2, 0.8, 0.74, -0.25], [-7, 0.8, 0.74, -0.5],
];
const NV = 184, NT = 192, BOR = 16; // BOR: nivel del borde de la cuerda
const VS = Array.from({length: NV + 1}, (_, i) => { const u = i / NV; return u < 0.22 ? (u / 0.22) * 6 : u < 0.40 ? 6 + ((u - 0.22) / 0.18) * 5 : u < 0.76 ? 11 + ((u - 0.40) / 0.36) * 7 : 18 + ((u - 0.76) / 0.24) * 5; });
const cr = (a: number, b: number, c: number, d: number, u: number) => b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
const nivel = (v: number, k: number) => { const i = Math.min(NIV.length - 2, Math.floor(v)), q = (j: number) => NIV[Math.max(0, Math.min(NIV.length - 1, j))][k]; return cr(q(i - 1), q(i), q(i + 1), q(i + 2), v - i); };
const ca = (x: number, a: number, b: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
// suma luz sin tocar la transparencia del lienzo (si no, los aros tenues salen negros sobre el fondo)
const SUMA = {blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor} as const;
export type Lar = {ab: number; fase: number; amp: number; nod: number; ten: number; ola?: number};
const punto = (v: number, th: number, p: Lar, o: number[]) => {
  const s0 = Math.sin(th), c0 = Math.cos(th), as = Math.abs(s0), sg = s0 < 0 ? -1 : 1;
  let y = nivel(v, 0), a = nivel(v, 1), b = nivel(v, 2); const zc = nivel(v, 3);
  // la zona de las cuerdas se alarga o se acorta
  const kc = ca(v, 9, 13) * (1 - ca(v, 18, 20)); b *= 1 + 0.2 * p.ten * kc;
  // al cerrar se juntan los pliegues y el borde
  const ci = 1 - p.ab; a *= 1 - 0.20 * ci * ca(v, 4.5, 7) * (1 - ca(v, 9, 11)) - (v > 8.5 && v < 11.5 ? 0.18 * ci * Math.exp(-(((v - 10) / 0.8) ** 2)) : 0);
  // borde: epiglotis delante, montículos de los aritenoides detrás
  const bo = Math.exp(-(((v - 6.2) / 1.35) ** 2)), ad = Math.pow(Math.max(0, c0), 2.6), at = Math.max(0, -c0);
  const ep = Math.exp(-((s0 / 0.62) ** 2)) * (c0 > 0 ? 1 : 0);
  let x = a * s0, z = zc + b * c0;
  y += bo * (1.15 * ep - 0.12 * at); z += bo * ep * (0.10 + 0.30 * ca(v, 7.4, 5.2)) - ad * 0.0;
  if (ep > 0.01) { const w = bo * ep; z -= w * 0.22 * (1 - as) * 0.6; y += w * 0.12 * Math.cos(as * 5); }
  const am = 0.36 + 0.42 * p.ab, d1 = Math.PI - Math.abs(th > Math.PI ? 2 * Math.PI - th : th), mo = Math.exp(-(((d1 - am) / 0.2) ** 2)) * Math.exp(-(((v - 6.7) / 1.5) ** 2)), mo2 = Math.exp(-(((d1 - am - 0.42) / 0.16) ** 2)) * Math.exp(-(((v - 6.6) / 1.2) ** 2));
  y += 0.34 * mo + 0.16 * mo2; z += 0.20 * mo; x -= sg * 0.10 * mo * (1 - p.ab);
  y -= 0.22 * Math.exp(-((d1 / 0.16) ** 2)) * bo;
  // cuerdas: s = 0 adelante, 1 atrás
  const g = kc > 0 ? Math.exp(-(((v - BOR) / 1.9) ** 2)) + (v > 13 && v < 18 ? 0 : 0) : 0;
  if (kc > 0) {
    const s = clamp((1 - c0) / 2), fo = Math.pow(Math.sin(Math.PI * clamp(s * 1.0)), 0.75);
    const V0 = 0.52 * p.ab * Math.pow(s, 0.85) * Math.min(1, Math.pow(Math.max(0, 1 - s), 0.32) * 1.25);
    const lab = (BOR - v) * 0.55; // el labio de abajo se abre primero
    const onda = Math.sin(p.fase - (lab + 0.8) * 0.9), aire = p.amp * fo * Math.max(-0.12, onda);
    const nb = Math.exp(-(((s - 0.40) / 0.06) ** 2)), hueco = p.nod * 0.055 * (1 - nb) * fo;
    const w = Math.max(0.004, V0 + aire + hueco) - 0.004;
    const pf = ca(v, 13.2, 15.2) * (1 - ca(v, 17, 18.6)); // cuánto manda el borde
    const lados = Math.abs(a) * Math.pow(as, 0.55);
    const ancho = pf * (w + Math.max(0, lados - 0.03) * 0.55) + (1 - pf) * Math.max(lados, w * 0.9 + 0.02);
    x = x * (1 - kc) + sg * ancho * kc;
    y += kc * g * (0.75 * p.amp * fo * Math.sin(p.fase - 0.5) + 0.05 * p.ab * s) + (p.ten < 0 ? 0.10 * p.ten * ca(v, 15.5, 17.5) * (1 - ca(v, 18, 20)) * fo - 0.06 * p.ten * Math.exp(-(((v - 14) / 1.4) ** 2)) * fo : 0.05 * p.ten * ca(v, 15.5, 17.2) * (1 - ca(v, 18, 20)) * fo);
    // nódulos
    const nn = p.nod * Math.exp(-(((s - 0.40) / 0.040) ** 2)) * Math.exp(-(((v - 14.9) / 0.62) ** 2)); y += 0.105 * nn;
  }
  // anillos de la tráquea
  if (v > 19) { const r = 0.045 * Math.cos((y / 0.42) * 2 * Math.PI) * ca(v, 19, 20.3) * (c0 > -0.75 ? 1 : 0.2); x -= r * s0; z -= r * c0; }
  o[0] = x; o[1] = y; o[2] = z;
};
const mezC = (a: THREE.Color, b: THREE.Color, k: number) => a.lerp(b, clamp(k));
const H = (h: string) => new THREE.Color(h);
const REP: Lar = {ab: 0.35, fase: 0, amp: 0, nod: 0, ten: 0};
const crear = () => {
  const n = (NV + 1) * NT, g = new THREE.BufferGeometry(), idx: number[] = [], P = new Float32Array(n * 3), R = new Float32Array(n * 3), q = new Float32Array(n * 3), o = [0, 0, 0];
  for (let i = 0; i <= NV; i++) for (let j = 0; j < NT; j++) {
    const m = i * NT + j, th = ((j + 0.5) / NT) * 2 * Math.PI; punto(VS[i], th, REP, o); R.set(o, m * 3); q[m * 3] = VS[i]; q[m * 3 + 1] = Math.cos(th); q[m * 3 + 2] = Math.sin(th);
    if (i < NV) { const j2 = (j + 1) % NT, a = m, b = i * NT + j2, c = m + NT, d = b + NT; idx.push(a, b, c, b, d, c); }
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('rep', new THREE.BufferAttribute(R, 3)); g.setAttribute('niv', new THREE.BufferAttribute(q, 3)); g.setIndex(idx); return g;
};
const poner = (g: THREE.BufferGeometry, p: Lar) => {
  const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array, o = [0, 0, 0];
  for (let i = 0; i <= NV; i++) for (let j = 0; j < NT; j++) { punto(VS[i], ((j + 0.5) / NT) * 2 * Math.PI, p, o); P.set(o, (i * NT + j) * 3); }
  for (let i = 0; i <= NV; i++) for (let j = 0; j < NT; j++) {
    const m = (i * NT + j) * 3, a = (i * NT + ((j + 1) % NT)) * 3, b = (i * NT + ((j + NT - 1) % NT)) * 3, c = (Math.min(NV, i + 1) * NT + j) * 3, d = (Math.max(0, i - 1) * NT + j) * 3;
    const ax = P[a] - P[b], ay = P[a + 1] - P[b + 1], az = P[a + 2] - P[b + 2], bx = P[c] - P[d], by = P[c + 1] - P[d + 1], bz = P[c + 2] - P[d + 2];
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; N[m] = x / l; N[m + 1] = y / l; N[m + 2] = z / l;
  }
  g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
};
const MUC = `
 vec3 muc(vec3 p,vec3 q,float rojo,float nod){ // color de la mucosa según el nivel
  float v=q.x; vec3 rosa=mix(vec3(.50,.11,.09),vec3(.80,.32,.25),fb(p*3.1)); vec3 hondo=vec3(.42,.085,.075);
  vec3 c=mix(rosa,hondo,.45*smoothstep(6.5,9.,v)*(1.-smoothstep(9.,10.,v))+.75*exp(-pow((v-11.9)/.75,2.)));
  float cu=smoothstep(12.5,13.7,v)*(1.-smoothstep(17.2,18.4,v)); vec3 per=mix(vec3(.74,.47,.38),vec3(.93,.77,.67),smoothstep(.22,.72,fb(vec3(q.x*2.6,p.y*2.,p.z*1.7))*.7+.3*fb(vec3(q.x*9.,1.,p.z*2.4)))); per*=mix(vec3(.62,.42,.38),vec3(1.),smoothstep(12.6,14.3,v));
  per=mix(per,mix(vec3(.58,.07,.055),vec3(.84,.27,.20),fb(p*5.)),rojo*(.62+.30*smoothstep(13.4,14.8,v))); c=mix(c,per,cu);
  c=mix(c,vec3(.80,.40,.33),smoothstep(18.,19.5,v)*.7); float an=.5+.5*cos(p.y/.42*6.2832); c=mix(c,vec3(.93,.74,.66),smoothstep(19.4,20.4,v)*smoothstep(.35,.8,an)*.8);
  // capilares finos
  vec3 w=p*2.2+.5*vec3(fb(p*2.),fb(p*2.+5.),fb(p*2.+9.)); float r=1.-abs(2.*rn(w*2.1+21.)-1.), r2=1.-abs(2.*rn(w*4.6+37.)-1.); float gz=smoothstep(.35,.62,fb(p*1.7+3.)); float ve=smoothstep(.945,.995,r)*.50*gz+smoothstep(.94,.995,r2)*.42*smoothstep(.4,.65,fb(p*2.4+8.))+smoothstep(.90,.99,1.-abs(2.*rn(w*10.5+2.)-1.))*.20*gz; c=mix(c,vec3(.50,.03,.04),ve*(.75-.35*cu+.35*rojo*cu));
  float s=(1.-q.y)*.5; float n=nod*exp(-pow((s-.40)/.045,2.))*exp(-pow((v-14.9)/.75,2.)); c=mix(c,vec3(.98,.86,.66),clamp(n*1.9,0.,1.)*.92);
  return c; }`;
const MatLar: React.FC<{rojo?: number; nod?: number; corte?: number; oro?: number}> = ({rojo = 0, nod = 0, corte = 0, oro = 0}) => {
  const m = useMemo(() => {
    const u = {uR: {value: 0}, uN: {value: 0}, uK: {value: 0}, uO: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.18, side: THREE.DoubleSide});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rep,niv; varying vec3 vR,vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=rep; vQ=niv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vR,vQ; uniform float uR,uN,uK,uO; ${RUIDO} ${MUC}`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(uK>.5 && uK<1.5 && vQ.y>0.) discard; if(uK>1.5 && vQ.x<12.3) discard;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb=muc(vR,vQ,uR,uN);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float cu=smoothstep(12.5,13.7,vQ.x)*(1.-smoothstep(17.2,18.4,vQ.x)); vec3 q=vR*mix(vec3(9.),vec3(16.,8.,3.),cu); float a=fb(q),e=.35; vec3 gr=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-mix(.34,.14,cu)*(gv-normal*dot(gv,normal))); }')
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); outgoingLight+=vec3(1.,.46,.34)*fr*.16; { float cu=smoothstep(13.,14.4,vQ.x)*(1.-smoothstep(16.6,17.8,vQ.x)); outgoingLight+=vec3(1.,.70,.22)*uO*cu*(.18+fr*.9); }\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'laringe'; return Object.assign(q, {u});
  }, []);
  m.u.uR.value = rojo; m.u.uN.value = nod; m.u.uK.value = corte; m.u.uO.value = oro; return <primitive object={m} attach="material" />;
};
// cara del corte: tejido macizo alrededor del canal, con músculo, ligamento y cartílagos
const MatCorte: React.FC = () => {
  const m = useMemo(() => { const q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide});
    q.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${RUIDO} float cap(vec2 p,vec2 a,vec2 b,float r){ vec2 q=p-a,d=b-a; float h=clamp(dot(q,d)/dot(d,d),0.,1.); return length(q-d*h)-r; } float eli(vec2 p,vec2 c,vec2 r){ return (length((p-c)/r)-1.)*min(r.x,r.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 p=vec2(abs(vO.x),vO.y); p+=.03*(vec2(fb(vO*4.),fb(vO*4.+9.))-.5);
          vec3 c=mix(vec3(.46,.13,.10),vec3(.70,.32,.24),fb(vO*7.)); c=mix(c,vec3(.78,.52,.26),.45*smoothstep(.52,.75,fb(vO*3.2+4.)));
          float mu=eli(p,vec2(.50,-.07),vec2(.40,.23)); float fi=smoothstep(.25,.6,rn(vec3(p*24.,1.))*.65+.35*rn(vec3(p*50.,3.))); c=mix(c,mix(vec3(.70,.34,.26),vec3(.52,.07,.06),fi)*(.85+.3*fb(vO*5.)),smoothstep(.03,-.02,mu));
          float ti=cap(p,vec2(1.12,-.45),vec2(1.34,1.9),.115), cr=cap(p,vec2(1.0,-1.55),vec2(1.02,-.86),.15); float k=min(ti,cr); vec3 ca=mix(vec3(.62,.74,.78),vec3(.88,.94,.95),fb(vO*9.)); c=mix(c,vec3(.93,.80,.70),smoothstep(.05,.02,k)); c=mix(c,ca,smoothstep(.012,-.012,k));
          float mx=cap(p,vec2(1.06,-.82),vec2(1.12,-.5),.07); c=mix(c,mix(vec3(.45,.06,.05),vec3(.70,.16,.12),.5+.5*sin(p.x*90.)),smoothstep(.02,-.02,max(mx,-k)));
          diffuseColor.rgb=c;`); };
    q.customProgramCacheKey = () => 'cortelar'; return q; }, []);
  return <primitive object={m} attach="material" />;
};
const cara = (p: Lar) => { const W: number[][] = [], fr2 = (i: number, k: number) => fr[i * 3 + k] ?? 0; // polígono del tejido a cada lado, más una franja de mucosa
  const o = [0, 0, 0], R: number[][] = [], gs: THREE.BufferGeometry[] = [], fr: number[] = [], fc: number[] = [];
  for (const sg of [1, -1]) {
    const L: THREE.Vector2[] = []; for (let i = 0; i <= NV; i++) { punto(VS[i], sg > 0 ? Math.PI / 2 : 1.5 * Math.PI, p, o); L.push(new THREE.Vector2(o[0], o[1])); R.push([o[2]]); }
    const S = new THREE.Shape([...L, new THREE.Vector2(sg * 4.5, -7), new THREE.Vector2(sg * 4.5, 4.6)]); gs.push(new THREE.ShapeGeometry(S));
    const b = fr.length / 3;
    L.forEach((q, i) => { const a = L[Math.max(0, i - 1)], c = L[Math.min(NV, i + 1)], d = c.clone().sub(a); const n = new THREE.Vector2(-d.y, d.x).normalize().multiplyScalar(sg); const v = VS[i], g = 0.04; fr.push(q.x - n.x * 0.02, q.y - n.y * 0.02, 0.004, q.x + n.x * g, q.y + n.y * g, 0.004); const cu = Math.exp(-(((v - 15.8) / 1.6) ** 2)), k = [0.90 + 0.08 * cu, 0.50 + 0.40 * cu, 0.44 + 0.36 * cu]; fc.push(...k, ...k.map((x, j) => x * [0.95, 0.72, 0.7][j] + cu * 0.12)); });
    for (let i = 0; i < NV; i++) { const A = b + 2 * i, T = [[A, A + 1, A + 2], [A + 1, A + 3, A + 2]]; for (const [q0, q1, q2] of T) { const ar = (fr2(q1, 0) - fr2(q0, 0)) * (fr2(q2, 1) - fr2(q0, 1)) - (fr2(q2, 0) - fr2(q0, 0)) * (fr2(q1, 1) - fr2(q0, 1)); W.push(ar > 0 ? [q0, q1, q2] : [q0, q2, q1]); } }
  }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(fr, 3)); f.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); f.setIndex(W.flat()); f.setAttribute('normal', new THREE.Float32BufferAttribute(fr.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  return {gs, f};
};
const Laringe: React.FC<{p: Lar; rojo?: number; corte?: boolean; oro?: number; plano?: boolean}> = ({p, rojo = 0, corte = false, oro = 0, plano = false}) => {
  const g = useMemo(crear, []); poner(g, p); const c = corte ? cara(p) : null;
  return <><mesh geometry={g} frustumCulled={false}><MatLar rojo={rojo} nod={p.nod} corte={plano ? 2 : corte ? 1 : 0} oro={oro} /></mesh>
    {c && <>{c.gs.map((q, i) => <mesh key={i} geometry={q}><MatCorte /></mesh>)}<mesh geometry={c.f}><meshPhysicalMaterial vertexColors roughness={0.35} clearcoat={0.8} side={THREE.DoubleSide} /></mesh></>}</>;
};
const Aire: React.FC<{n: number; r: number; f: (i: number) => [number, number, number]; b: (i: number) => number; c?: string; ojo?: number[]}> = ({n, r, f, b, c = '#7fdcff', ojo}) => <Instancias geo={unaVez('aireG', () => new THREE.SphereGeometry(1, 8, 6))} n={n} f={(i) => { const p = f(i), e = Math.max(1e-5, r * b(i) * (ojo ? paso(Math.hypot(p[0] - ojo[0], p[1] - ojo[1], p[2] - ojo[2]), 0.9, 2.0) : 1)); return {p, s: [e * 0.42, e * 3.4, e * 0.42]}; }}><meshBasicMaterial color={c} transparent opacity={0.5} depthWrite={false} toneMapped={false} /></Instancias>;
// lámina de atlas: corte horizontal del cuello a la altura de las cuerdas (cartílago tiroides en V, músculos, aritenoides)
const CONT = [[0, 1.62], [0.5, 1.3], [1.12, 0.6], [1.68, -0.25], [1.98, -1.05], [1.9, -1.62], [1.15, -1.82], [0, -1.78], [-1.15, -1.82], [-1.9, -1.62], [-1.98, -1.05], [-1.68, -0.25], [-1.12, 0.6], [-0.5, 1.3]];
const NR = 26, NP = 5;
const contorno = () => unaVez('contL', () => { const c = new THREE.CatmullRomCurve3(CONT.map(([x, z]) => V(x, 0, z)), true, 'centripetal'), P = c.getPoints(2000), out: number[] = []; for (let j = 0; j < NT; j++) { const th = ((j + 0.5) / NT) * 2 * Math.PI; let m = -9, q = P[0]; for (const a of P) { const l = Math.hypot(a.x, a.z), k = (a.x * Math.sin(th) + a.z * Math.cos(th)) / l; if (k > m) { m = k; q = a; } } out.push(q.x, q.z); } return out as unknown as THREE.BufferGeometry; }) as unknown as number[];
const crearPlano = () => { const n = (NR + 1 + NP) * NT, g = new THREE.BufferGeometry(), idx: number[] = []; for (let i = 0; i < NR + NP; i++) for (let j = 0; j < NT; j++) { const j2 = (j + 1) % NT, a = i * NT + j, b = i * NT + j2, c = a + NT, d = b + NT; if (i !== NR) idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('rad', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(idx); return g; };
const Plano: React.FC<{p: Lar}> = ({p}) => {
  const g = useMemo(crearPlano, []), P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array, D = g.attributes.rad.array as Float32Array, o = [0, 0, 0], O = contorno();
  for (let j = 0; j < NT; j++) { punto(12.32, ((j + 0.5) / NT) * 2 * Math.PI, p, o); const X = O[j * 2], Z = O[j * 2 + 1], L = Math.hypot(X, Z);
    for (let i = 0; i <= NR; i++) { const k = i / NR, m = i * NT + j; P[m * 3] = o[0] + (X - o[0]) * k; P[m * 3 + 1] = o[1] + (0.2 - o[1]) * Math.min(1, k * 6) - 0.05 * Math.max(0, (k - 0.93) / 0.07) ** 2; P[m * 3 + 2] = o[2] + (Z - o[2]) * k; const e = Math.max(0, (k - 0.93) / 0.07); N[m * 3] = (X / L) * e; N[m * 3 + 1] = 1; N[m * 3 + 2] = (Z / L) * e; D[m] = Math.hypot(X - o[0], Z - o[2]) * k; }
    for (let i = 0; i < NP; i++) { const m = (NR + 1 + i) * NT + j, q = i / (NP - 1), f = 1 - 0.10 * q; P[m * 3] = X * f; P[m * 3 + 1] = 0.15 - 1.5 * q; P[m * 3 + 2] = Z * f; N[m * 3] = X / L; N[m * 3 + 1] = 0.1; N[m * 3 + 2] = Z / L; D[m] = -1; } }
  for (const k of ['position', 'normal', 'rad']) g.attributes[k].needsUpdate = true;
  const mat = useMemo(() => { const u = {uA: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide});
    q.onBeforeCompile = (h) => { Object.assign(h.uniforms, u);
      h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute float rad; varying float vD; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vD=rad;');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vD; varying vec3 vO; uniform float uA; ${RUIDO}
          float cap(vec2 p,vec2 a,vec2 b,float r){ vec2 q=p-a,d=b-a; float h=clamp(dot(q,d)/dot(d,d),0.,1.); return length(q-d*h)-r; }
          float tri(vec2 p,vec2 a,vec2 b,vec2 c,float r){ return min(min(cap(p,a,b,r),cap(p,b,c,r)),min(cap(p,c,a,r),length(p-(a+b+c)/3.)-r*1.5)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 cart=mix(vec3(.26,.42,.52),vec3(.66,.80,.86),fb(vO*vec3(5.,2.,5.))*.75+.25*fb(vO*17.));
          if(vD<0.){ diffuseColor.rgb=mix(cart*.9,vec3(.55,.12,.09),smoothstep(-1.0,-1.35,vO.y)); } else {
          vec2 p=vec2(abs(vO.x),vO.z); p+=.035*(vec2(fb(vO*3.5),fb(vO*3.5+9.))-.5);
          float lam=min(cap(p,vec2(0.,1.40),vec2(.98,.52),.115),min(cap(p,vec2(.98,.52),vec2(1.62,-.50),.115),cap(p,vec2(1.62,-.50),vec2(1.78,-1.42),.12)));
          vec3 grasa=mix(vec3(.62,.32,.10),vec3(.84,.56,.24),fb(vO*9.));
          float fi=smoothstep(.3,.7,rn(vec3(p.x*34.+3.*fb(vO*3.),p.y*3.,1.))*.7+.3*rn(vec3(p*22.,3.)));
          vec3 mus=mix(vec3(.55,.115,.08),vec3(.30,.018,.02),fi)*(.7+.6*fb(vO*4.));
          vec3 c=mix(mus,grasa,smoothstep(.20,.12,lam)*.85);
          // detrás: músculos que juntan las cuerdas, con fibras cruzadas
          float at=smoothstep(-1.12,-1.24,p.y); float f2=smoothstep(.3,.7,rn(vec3(p.x*3.,p.y*36.,5.))); c=mix(c,mix(vec3(.55,.125,.085),vec3(.30,.02,.022),f2),at*smoothstep(.10,.16,lam));
          c=mix(c,vec3(.93,.80,.72),smoothstep(.045,.02,lam)); c=mix(c,cart,smoothstep(.012,-.012,lam));
          // aritenoides: giran y se separan al abrir
          vec2 a0=vec2(.13+.36*uA,-.80),b0=vec2(.20+.34*uA,-1.16),c0=vec2(.56+.22*uA,-1.04); float ar=tri(p,a0,b0,c0,.085); c=mix(c,vec3(.93,.80,.72),smoothstep(.04,.015,ar)); c=mix(c,cart*1.04,smoothstep(.012,-.012,ar));
          // forro húmedo del canal
          c=mix(vec3(.66,.20,.15),c,smoothstep(.05,.09,vD));
          diffuseColor.rgb=c; }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*11.; float a=fb(q),e=.35; vec3 gr=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.28*(gv-normal*dot(gv,normal))); }')
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); outgoingLight+=vec3(.35,.65,1.)*fr*(vD<0.?.55:.10);\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'planol'; return Object.assign(q, {u}); }, []);
  mat.u.uA.value = p.ab; return <mesh geometry={g} frustumCulled={false}><primitive object={mat} attach="material" /></mesh>;
};
// cámara con "arriba" propio: en la vista desde arriba, el frente del cuello queda arriba
const Cam: React.FC<{C: K[]; t: number; up?: [number, number, number]; bra?: number; near?: number}> = ({C: c, t, up = [0, 1, 0], bra = 0.012, near = 0.03}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, q = camaraEn(c, t);
  cam.position.set(q[0] + bra * Math.sin(t * 0.9), q[1] + bra * Math.sin(t * 1.3 + 1), q[2] + bra * Math.cos(t * 0.7)); cam.up.set(...up); cam.lookAt(q[3], q[4], q[5]); cam.fov = q[6]; cam.near = near; cam.far = 90; cam.updateProjectionMatrix(); return null;
};

// ---------- vista desde arriba ----------
// velocidad visible del choque (cámara lenta), integrada para que nunca salte
const VEL: [number, number][] = [[0, 2.6], [9, 2.6], [10, 1.6], [17.5, 1.6], [18.5, 2.4], [22.4, 2.4], [23.2, 5.2], [24.6, 5.2], [25.4, 1.35], [27, 1.35], [27.8, 2.4], [32, 2.4], [33, 4.2], [35, 4.2], [36, 2.2], [60, 2.2]];
const FASE = (() => { const F = [0]; for (let i = 1; i < 6000; i++) { const t = i / 100; let j = 0; while (j < VEL.length - 2 && t >= VEL[j + 1][0]) j++; const k = clamp((t - VEL[j][0]) / (VEL[j + 1][0] - VEL[j][0])); F.push(F[i - 1] + (VEL[j][1] + k * (VEL[j + 1][1] - VEL[j][1])) * 0.01 * 2 * Math.PI); } return F; })();
const faseEn = (t: number) => { const x = Math.max(0, t) * 100, i = Math.min(5998, Math.floor(x)); return FASE[i] + (x - i) * (FASE[i + 1] - FASE[i]); };
const estado = (t: number): Lar => {
  const abre = sube(t, 13.4, 14.7, 16.9, 17.9), vib = clamp(sube(t, -1, -0.5, 13.2, 13.7) + paso(t, 18.0, 18.6)), ag = sube(t, 22.5, 23.2, 24.7, 25.3), gr = sube(t, 24.8, 25.5, 27.0, 27.7), gri = sube(t, 32.3, 33.0, 35.0, 36.0), nod = paso(t, 34.6, 36.6);
  return {ab: 0.03 + 0.97 * abre, fase: faseEn(t), amp: vib * (0.062 - 0.030 * ag + 0.040 * gr + 0.022 * gri - 0.012 * nod), nod, ten: ag - gr};
};
const ARR: K[] = [
  [4.4, [0, 8.6, -4.6], [0, 0, -0.55], 46], [6.2, [0.2, 6.2, -3.2], [0, 0, -0.45], 46], [9.0, [0.1, 4.3, -2.0], [0, 0, -0.35], 46], [10.6, [1.2, 3.7, -2.7], [0, 0, -0.38], 46], [11.8, [0.3, 4.1, -1.8], [0, 0.05, -0.36], 46], [13.0, [0, 4.2, -1.6], [0, 0, -0.35], 46], [14.8, [-0.3, 4.6, -2.2], [0, 0, -0.42], 46], [16.4, [0, 3.4, -1.3], [0, -0.3, -0.34], 46], [17.6, [0.2, 4.2, -2.0], [0, 0, -0.40], 46], [19.2, [0, 3.6, -1.7], [0, 0, -0.35], 46],
];
const ARR2: K[] = [[22.2, [-0.9, 4.3, -2.4], [0, 0, -0.38], 46], [23.6, [-0.2, 3.7, -1.6], [0, 0, -0.35], 46], [24.8, [0.4, 3.7, -1.7], [0, 0, -0.35], 46], [26.0, [0.6, 3.6, -1.9], [0, 0, -0.35], 46], [27.2, [0.1, 4.3, -2.1], [0, 0, -0.40], 46], [29.6, [0, 7.2, -3.6], [0, 0.2, -0.5], 46]];
const ARR3: K[] = [[31.8, [0.4, 5.4, -2.8], [0, 0, -0.42], 46], [33.6, [0.3, 3.9, -1.9], [0, 0, -0.34], 46], [35.4, [1.1, 3.25, -2.1], [0, 0, -0.28], 46], [37.2, [-0.9, 3.2, -2.1], [0, 0, -0.28], 46], [38.6, [0, 3.7, -1.8], [0, 0, -0.32], 46], [40.2, [0, 7.0, -3.4], [0, 0, -0.5], 46]];
const Anillos: React.FC<{t: number; a: number; z: number; cada: number; color?: string}> = ({t, a, z, cada, color = '#1f8fe0'}) => { // ondas de sonido que suben desde las cuerdas
  const k = sube(t, a, a + 0.4, z - 0.4, z), v = 1.5; if (k <= 0) return null;
  return <Instancias geo={unaVez('aro', () => new THREE.TorusGeometry(1, 0.012, 8, 72).rotateX(Math.PI / 2))} n={16} f={(i) => { const u = mod1(t * (v / (cada * 16)) + i / 16) * cada * 16, y = 0.15 + u, r = 0.10 + 0.42 * Math.pow(u, 0.8); return {p: [0, y, -0.02 - 0.1 * u], s: u < 2.2 ? [r * 0.8, 1 + r, r * 1.3] : 1e-5, c: H(color).multiplyScalar(k * paso(u, 0, 0.15) * (1 - paso(u, 0.6, 1.8)) * 0.42)}; }}><meshBasicMaterial transparent {...SUMA} depthWrite={false} depthTest={false} toneMapped={false} /></Instancias>;
};
const Arriba: React.FC<{t: number}> = ({t}) => {
  const p = estado(t), C1 = t < 20.6 ? ARR : t < 30.6 ? ARR2 : ARR3, q = camaraEn(C1, t), rojo = paso(t, 32.2, 34.0), aire = sube(t, 13.8, 14.6, 16.6, 17.2), med = sube(t, 11.3, 11.9, 12.8, 13.3), fuga = sube(t, 37.2, 38, 40, 41), ch = Math.pow(Math.max(0, -Math.sin(p.fase - 0.72)), 6) * (p.ab < 0.1 ? 1 : 0) * clamp(p.amp / 0.05);
  const dq = Math.hypot(q[0] - q[3], q[1] - q[4], q[2] - q[5]), largo = 0.83 * 2 * paso(t, 11.4, 12.2);
  return <Lienzo amb={0.20}>
    <Cam C={C1} t={t} up={[0, 0.25, 1]} />
    <ambientLight intensity={0.08} color="#cfe4ff" /><directionalLight position={[4.5, 5, 4]} intensity={1.15} color="#ffeedd" /><directionalLight position={[-6, 2, -4]} intensity={0.9} color="#3fb2ff" /><pointLight position={[q[0] * 0.6, 1.9, -0.9]} intensity={0.7} color="#fff3e6" distance={5} /><pointLight position={[0, -1.6, 0]} intensity={2.4 * p.ab} color="#ff9a80" distance={3.4} />
    <Laringe p={p} plano rojo={rojo} oro={sube(t, 4.9, 5.4, 6.2, 6.9) * 0.8 + med * 0.5} /><Plano p={p} />
    {/* el cuello alrededor */}
    <group scale={10} position={[0.65, -148.25, -0.85]}><Cristal g={G.piel2} f={0.75} cerca={[dq * 1.0, dq * 1.35]} orden={6} /><Cristal g={G.columna} f={0.4} color="#bcd8ff" pot={1.5} cerca={[dq * 0.9, dq * 1.25]} orden={5} /></group>
    {/* el aire entra y sale entre las cuerdas abiertas */}
    {aire > 0.01 && <Aire ojo={q} n={620} r={0.020 * aire} f={(i) => { const u = mod1(azar(i) - (t - 13.8) * (0.42 + 0.2 * azar(i + 9))), y = -5 + 6.4 * u, an = azar(i + 40) * 6.283, r = Math.sqrt(azar(i + 80)), g = Math.exp(-((y / 0.55) ** 2)); return [r * Math.cos(an) * (y > 0 ? 0.20 + 0.10 * y : 0.55 - 0.36 * g), y, -0.12 - 0.16 * g + r * Math.sin(an) * (y > 0 ? 0.46 : 0.6 - 0.12 * g)]; }} b={(i) => (0.35 + 0.65 * azar(i + 7)) * (1 - paso(mod1(azar(i) - (t - 13.8) * (0.42 + 0.2 * azar(i + 9))), 0.86, 1))} />}
    {fuga > 0.01 && <Aire ojo={q} n={260} r={0.013 * fuga} f={(i) => { const u = mod1(azar(i) + t * (0.7 + 0.4 * azar(i + 9))), lado = i % 2, an = azar(i + 40) * 6.283; return [0.02 * Math.cos(an) + u * u * 0.10 * Math.cos(an), 0.05 + 0.55 * u, (lado ? -0.36 : 0.40) + 0.2 * (azar(i + 3) - 0.5) + u * u * 0.08 * Math.sin(an)]; }} b={(i) => (0.3 + 0.7 * azar(i + 7)) * (1 - paso(mod1(azar(i) + t * (0.7 + 0.4 * azar(i + 9))), 0.6, 1))} />}
    {/* chispa al chocar */}
    {ch > 0.02 && <Puntos n={70} tam={0.09} color={rojo > 0.4 ? '#ff8a5a' : '#ffe2a0'} op={ch * 0.22} f={(i) => [0, 0.10, 0.72 - 1.36 * (i / 69)]} brillo={(i) => Math.sin((Math.PI * i) / 69) * (p.nod > 0.5 ? Math.exp(-(((i / 69 - 0.42) / 0.12) ** 2)) : 1)} />}
    {/* medida */}
    {med > 0.01 && <group position={[0.34, 0.44, 0]}><mesh position={[0, 0, 0.83 - largo / 2]}><boxGeometry args={[0.022, 0.006, Math.max(0.001, largo)]} /><meshBasicMaterial color="#ffd23a" transparent opacity={med} toneMapped={false} /></mesh>{Array.from({length: 17}, (_, i) => i / 16).map((u) => (u * 1.66 <= largo + 1e-3 ? <mesh key={u} position={[0.045, 0, 0.83 - u * 1.66]}><boxGeometry args={[u === 0 || u === 1 ? 0.16 : Math.round(u * 16) % 5 ? 0.05 : 0.09, 0.006, 0.016]} /><meshBasicMaterial color="#ffd23a" transparent opacity={med} toneMapped={false} /></mesh> : null))}</group>}
    <Anillos t={t} a={22.9} z={24.9} cada={0.24} color="#1f8fe0" /><Anillos t={t} a={25.2} z={27.1} cada={0.55} color="#e07a18" /><Anillos t={t} a={27.3} z={29.9} cada={0.3} color="#d89a20" />
  </Lienzo>;
};

// ---------- corte visto de frente: el aire empuja desde abajo ----------
const COR: K[] = [[19.9, [0.2, -1.5, 5.4], [0, -0.75, 0], 44], [21.0, [0.35, -0.5, 4.3], [0, -0.25, 0], 44], [23.4, [-0.3, 0.35, 3.3], [0, -0.15, 0], 44]];
const Corte: React.FC<{t: number}> = ({t}) => {
  const p0 = estado(t), vib = paso(t, 20.9, 21.5), emp = sube(t, 20.2, 20.9, 21.0, 21.5), p = {...p0, amp: 0.13 * vib}, ab = Math.max(0, Math.sin(p.fase - 0.9));
  return <Lienzo amb={0.3}>
    <Cam C={COR} t={t} />
    <ambientLight intensity={0.35} color="#ffe2d6" /><directionalLight position={[2.5, 4, 6]} intensity={1.35} color="#fff1e2" /><directionalLight position={[-5, 1, 2]} intensity={0.8} color="#7fc4ff" /><pointLight position={[0, -1.4, 0.4]} intensity={2.4 + 1.4 * emp} color="#7fdcff" distance={3.2} />
    <group position={[0, 0, 0]}><Laringe p={p} corte /></group>
    <Aire n={520} r={0.026} f={(i) => { // sube por la tráquea, se amontona bajo las cuerdas y pasa en soplos
      const abajo = i < 330; if (abajo) { const u = mod1(azar(i) + t * 0.55 * (0.8 + 0.4 * azar(i + 2))), y = -4.6 + 4.35 * (1 - (1 - u) ** 1.6), an = azar(i + 5) * 6.283, r = Math.sqrt(azar(i + 6)) * 0.66 * clamp((-0.06 - y) / 0.55, 0.05, 1) ** 0.6; return [r * Math.cos(an), y, -0.05 - 0.45 * azar(i + 8)]; }
      const u = mod1(p.fase / 6.283 - 0.1 + azar(i) * 0.35), y = -0.1 + 2.6 * u; return [(azar(i + 5) - 0.5) * (0.04 + 0.75 * u * u), y, -0.03 - 0.35 * azar(i + 8)]; }} b={(i) => (i < 330 ? 0.35 + 0.65 * azar(i + 7) : vib * (0.4 + 0.6 * azar(i + 7)) * (1 - paso(mod1(p.fase / 6.283 - 0.1 + azar(i) * 0.35), 0.55, 1)))} />
    <Puntos n={1} tam={1.1} color="#ff9a4a" op={0.35 * vib * (1 - ab)} f={() => [0, 0.02, 0.1]} />
  </Lienzo>;
};

// ---------- cuello, pulmones, cabeza y cuerpo ----------
const RUTA = () => unaVez('ruta', () => { const c = curva([[-0.06, 13.7, -0.12], [-0.06, 14.4, 0.0], [-0.06, 14.84, 0.05], [-0.04, 15.15, -0.02], [-0.02, 15.42, 0.0], [0, 15.56, 0.22], [0, 15.55, 0.5], [0, 15.42, 0.8], [0, 15.36, 1.05]]); return c as unknown as THREE.BufferGeometry; }) as unknown as THREE.CatmullRomCurve3;
const Pieza3: React.FC<{k: string; oro?: number; f?: number; def?: number; t?: number}> = ({k, oro = 0, def = 0, t = 0}) => {
  const m = useMemo(() => { const u = {uO: {value: 0}, uD: {value: 0}, uT: {value: 0}}, q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, side: k === 'labios' ? THREE.DoubleSide : THREE.FrontSide});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform float uD,uT;').replace('#include <begin_vertex>', k === 'lengua' ? '#include <begin_vertex>\nvO=position; float kz=smoothstep(.25,.62,position.z)*smoothstep(15.2,15.42,position.y); transformed.y+=uD*kz*(.085*sin(uT*9.)+.05*sin(uT*14.+position.z*9.)); transformed.z+=uD*kz*.05*sin(uT*7.);' : k === 'labios' ? '#include <begin_vertex>\nvO=position; float sl=position.y<15.345?-1.:1.; transformed.y+=uD*sl*(sl<0.?.085:.03)*(.5+.5*sin(uT*9.))*smoothstep(.26,.10,abs(position.x)); transformed.z+=uD*.03*sin(uT*7.);' : '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uO; ${RUIDO}`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + (k === 'labios' ? '\n if(vO.z<.85-1.3*vO.x*vO.x) discard;' : ''))
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec3 q=vO*${k === 'lengua' ? '95.' : '60.'}; float a=fb(q),e=.35; vec3 gr=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-${k === 'lengua' ? '.5' : '.25'}*(gv-normal*dot(gv,normal))); }`)
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.2); outgoingLight+=vec3(1.,.66,.22)*uO*(fr*1.1+.10)+vec3(.35,.6,.8)*fr*.18;\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'p3' + k; return Object.assign(q, {u}); }, [k]);
  m.u.uO.value = oro; m.u.uD.value = def; m.u.uT.value = t; return <mesh geometry={G[k]}><primitive object={m} attach="material" /></mesh>;
};
const CUA: K[] = [[0, [1.0, 15.1, 2.3], [0.0, 14.80, 0.08], 42], [2.3, [0.62, 15.0, 1.9], [-0.03, 14.76, 0.08], 42], [3.6, [0.30, 15.4, 1.6], [-0.05, 14.78, 0.08], 42], [5.4, [-0.05, 15.9, 0.7], [-0.06, 14.85, 0.05], 42]];
const CUB: K[] = [[18.4, [0.55, 13.0, 4.7], [0, 12.95, 0], 44], [19.6, [0.3, 13.6, 3.6], [0, 13.75, 0], 44], [20.8, [0.05, 14.5, 1.9], [-0.05, 14.75, 0.05], 44]];
const CUC: K[] = [[28.8, [2.3, 15.0, 1.3], [0, 14.98, 0.35], 46], [30.2, [2.75, 15.35, 1.45], [0, 15.12, 0.62], 46], [32.6, [2.35, 15.45, 2.3], [0, 15.12, 0.75], 46]];
const CUD: K[] = [[39.0, [0.6, 15.3, 2.2], [0, 14.9, 0.1], 46], [40.4, [0.4, 14.6, 5.2], [0, 14.1, 0], 48], [42.0, [0.2, 13.4, 10.2], [0, 12.6, 0], 50], [43.6, [0.1, 13.1, 12.2], [0, 12.3, 0], 50]];
const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const e = t < 8 ? 0 : t < 25 ? 1 : t < 35 ? 2 : 3, C1 = [CUA, CUB, CUC, CUD][e], voz = e === 0 ? sube(t, 2.35, 2.5, 3.2, 3.45) * 0.55 + 0.2 : e === 2 ? 1 : e === 3 ? paso(t, 39.6, 40.4) * 0.6 : 0, R = RUTA(), PT = useMemo(() => R.getSpacedPoints(200), [R]), TG = useMemo(() => Array.from({length: 201}, (_, i) => R.getTangentAt(i / 200)), [R]);
  const tem = e === 0 ? 0.004 * sube(t, 2.35, 2.5, 3.2, 3.45) * Math.sin(t * 95) : 0, am = e === 3 ? paso(t, 39.6, 41.2) : 0, L = lat(t), inh = e === 1 ? 1 - 0.05 * paso(t, 18.7, 20.6) : 1 + 0.012 * Math.sin(t * 1.6);
  return <>
    <Cam C={C1} t={t} bra={0.006} near={0.05} /><Ambiente i={0.42} />
    <ambientLight intensity={0.25} color="#9cc8ff" /><directionalLight position={[4, 20, 8]} intensity={2.4} color="#fff0de" /><directionalLight position={[-6, 15, -5]} intensity={2.6} color="#3fb2ff" /><pointLight position={[-0.05, 14.85, 0.6]} intensity={0.5 * voz} color="#ffd27a" distance={2} />
    <group position={[tem, 0, 0]}>
      <Pieza3 k="cartilagos" oro={0.55 * voz + (e === 1 ? 0.2 : 0)} /><Pieza3 k="epiglotis" /><Pieza3 k="hioides" />{e !== 1 && <Pieza3 k="traquea" />}<Pieza3 k="cuerdas" oro={2.2} />
      {e !== 2 && <Pieza3 k="musculos" />}
    </group>
    {e === 2 && <><Pieza3 k="lengua" oro={e === 2 ? 0.9 * sube(t, 29.2, 29.5, 29.9, 30.6) : 0} def={e === 2 ? sube(t, 29.1, 29.6, 32, 32.6) : 0} t={t} /><Pieza3 k="labios" oro={e === 2 ? 1.0 * sube(t, 29.8, 30.1, 30.7, 31.4) : 0} def={e === 2 ? sube(t, 29.6, 30.1, 32, 32.6) : 0} t={t} /></>}
    {e === 1 && <><group scale={[inh, 1, inh]}><Cristal g={geo('pulmones')} f={0.95} color="#ff7f8c" pot={1.5} cerca={[0.6, 1.6]} orden={4} /></group><Cristal g={geo('bronquios')} f={0.6} color="#ffb9a0" pot={1.3} cerca={[0.3, 0.9]} orden={5} /></>}
    {e === 3 && <><group scale={[inh, 1, inh]}><Cristal g={geo('pulmones')} f={0.8} color="#ff7f8c" pot={1.6} cerca={[0.6, 1.6]} orden={4} /></group><Tejido k="corazon" e={{v: 0.95, luz: 0.4 * L, color: '#ff3a2a', latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]}} brillo={0.85} poro={20} /><Tejido k="grandes" e={{v: 0.95}} brillo={0.6} /><Vaso g={vasosRojos()} color="#c4242a" f={0.7} /></>}
    <Cristal g={G.piel2} f={e === 0 ? 0.6 : 0.95} cerca={e === 2 ? [0.3, 1.0] : [0.35, 1.3]} />
    {HU.map((k) => <Cristal key={k} g={G[k]} f={(k === 'craneo' ? (e === 2 ? 0.30 : 0.42) : k === 'columna' ? 0.5 : 0.34) * (e === 3 ? 0.4 + 0.6 * am : 1)} color="#bcd8ff" pot={1.5} cerca={[0.7, 1.7]} orden={6} />)}
    {/* aire que sube desde los pulmones */}
    {e === 1 && <Puntos n={420} tam={0.10} color="#2fa8ff" op={sube(t, 18.6, 19.1)} f={(i) => { const u = mod1(azar(i) + (t - 18.6) * 0.5), an = azar(i + 5) * 6.283, r = azar(i + 6); if (u < 0.45) { const k = u / 0.45, s = i % 2 ? 1 : -1; return [s * (0.75 * (1 - k) * (0.5 + azar(i + 3)) + 0.02) - 0.04, 12.1 + 1.6 * k + (1 - k) * (azar(i + 4) * 2.0 - 0.4), -0.1 * k + (1 - k) * (azar(i + 8) - 0.5) * 0.9 - 0.05]; } const p = PT[Math.min(76, Math.floor(((u - 0.45) / 0.55) * 76))]; return [p.x + 0.07 * r * Math.cos(an), p.y, p.z + 0.07 * r * Math.sin(an)]; }} brillo={(i) => 0.4 + 0.6 * azar(i + 9)} encima />}
    {/* el sonido viaja por la garganta y sale por la boca */}
    {(e === 2 || e === 3) && voz > 0.02 && <Puntos n={620} tam={e === 2 ? 0.085 : 0.10} color="#ffb52e" op={voz * 0.9} encima f={(i) => { const u = mod1(azar(i) + t * 0.42), w = 0.42 + 0.58 * u, x = w * 200, j = Math.min(199, Math.floor(x)), p = PT[j], n = PT[j + 1], h = x - j, r = (0.055 + 0.05 * Math.sin(Math.PI * u)) * Math.sqrt(azar(i + 6)), an = azar(i + 5) * 6.283, d = TG[j]; return [p.x + (n.x - p.x) * h + r * 1.5 * Math.cos(an), p.y + (n.y - p.y) * h + r * Math.sin(an) * Math.abs(d.z), p.z + (n.z - p.z) * h + r * Math.sin(an) * Math.abs(d.y)]; }} brillo={(i) => { const u = mod1(azar(i) + t * 0.42); return Math.min(1, u * 8) * Math.min(1, (1 - u) * 12) * (0.12 + 0.88 * Math.pow(0.5 + 0.5 * Math.sin((u * 9 - t * 3.2) * 6.283), 3)); }} />}
    {e === 2 && <Instancias geo={unaVez('aroB', () => new THREE.TorusGeometry(1, 0.007, 8, 90))} n={5} f={(i) => { const u = mod1(t * 0.6 + i / 5), k = sube(t, 29.9, 30.7), r = 0.10 + 0.55 * u; return {p: [0, 15.35 + 0.04 * u, 0.95 + 0.75 * u], s: [r, r, 1], c: H('#d07a10').multiplyScalar(k * Math.sin(Math.PI * u) * 0.45)}; }}><meshBasicMaterial transparent {...SUMA} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} /></Instancias>}
    {/* vibración que se siente en el cuello */}
    {e === 0 && <Instancias geo={unaVez('aroN', () => new THREE.TorusGeometry(1, 0.009, 8, 90).rotateX(Math.PI / 2))} n={6} f={(i) => { const k = sube(t, 2.3, 2.6, 4.4, 5.0) + 0.45 * (1 - paso(t, 2.0, 2.4)), u = mod1(t * 1.1 + i / 6), r = 0.24 + 0.55 * u; return {p: [-0.05, 14.9, 0.02], s: [r, 1, r], c: H('#e08a18').multiplyScalar(k * (1 - u) * paso(u, 0, 0.1) * 0.5)}; }}><meshBasicMaterial transparent {...SUMA} depthWrite={false} toneMapped={false} /></Instancias>}
    <Puntos n={180} tam={0.03} op={0.35} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 7, 9 + ((azar(i + 300) * 8 + t * 0.12) % 8), (azar(i + 700) - 0.5) * 7 - 1]} />
  </>;
};

export const ReelCuerdas: React.FC = () => {
  useFuente();
  const o1 = useMallas(), o2 = useHuesos(), ok = o1 && o2, f = useCurrentFrame(), {fps} = useVideoConfig(), tv = f / fps, t = aDiseno(tv);
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 56%, rgba(2,0,4,.62) 100%)'}} />, azul = 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)', carne = '#2a0a0a';
  // capas: [componente, entra a..b, sale z, fondo]
  const CAP: [React.FC<{t: number}>, number, number, number, string, boolean][] = [[Mundo, -2, -1, 5.3, azul, true], [Arriba, 4.4, 5.2, 19.3, azul, false], [Mundo, 18.5, 19.2, 20.9, azul, true], [Corte, 20.0, 20.8, 23.1, carne, false], [Arriba, 22.3, 23.0, 29.7, azul, false], [Mundo, 28.9, 29.6, 32.8, azul, true], [Arriba, 32.0, 32.7, 40.1, azul, false], [Mundo, 39.3, 40.0, 99, azul, true]];
  const n = Math.round(100 * paso(t, 6.3, 7.7)), cu = sube(t, 6.45, 6.8, 9.0, 9.4);
  return <AbsoluteFill style={{background: '#02060c'}}>
    {ok && CAP.map(([Q, a, b, z, fo, lona], i) => { const k = paso(t, a, b); return t >= a && t < z && k > 0.002 ? <Abre key={i} k={k}><AbsoluteFill style={{background: fo}} /><AbsoluteFill>{lona ? <Lona><Q t={t} /></Lona> : <Q t={t} />}</AbsoluteFill>{vi}</Abre> : null; })}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(6,2,6,.55) 74%, rgba(6,2,6,.4) 100%)'}} />
    {TXT.map(([s, x, y], i) => (tv >= x && tv < y ? <Texto key={s} s={s} t={tv - x} dur={y - x} px={i ? 50 : 64} ya={!i} /> : null))}
    {cu > 0 && <div style={{position: 'absolute', left: 40, right: 40, top: 1400, transform: 'translateY(-50%)', textAlign: 'center', opacity: cu, fontFamily: "'Mont', sans-serif", fontWeight: 900, textShadow: '0 0 6px rgba(0,0,0,.95), 0 3px 16px rgba(0,0,0,.95), 0 0 40px rgba(0,0,0,.7)'}}><div style={{fontSize: 150, color: '#ffd02e', fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>+{n}</div><div style={{fontSize: 44, color: '#fff', letterSpacing: '0.04em'}}>CHOQUES POR SEGUNDO</div></div>}
  </AbsoluteFill>;
};
