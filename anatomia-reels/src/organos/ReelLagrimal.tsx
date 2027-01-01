// Reel vertical "Conducto lagrimal": rostro con ventana → rincón del ojo y sus dos huequitos → saquito y conducto en corte → nariz → desborde → tapón → bacterias → cierre.
import React, {useMemo} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, clamp, curva, Instancias, Lienzo, mod1, Niebla, paso, Puntos, sube, unaVez, V} from './Base2';
import {Abre, Lona} from './Completo';
import CUE from './cuerdas.json';
import HUE from './huesos.json';
import LAG from './lagrimal.json';
import CARA from './lagrimal-cara.json';
import TIEMPOS from './lagrimal-voz.json';
import {A_HUECO, AguaCorte, bacilo, MatBacilo, Cam, cargarIris, Corte as Tajo, EC, Globo, gota, H, Hueco, LID, lidP, MatAgua, margen, Parpados, Rincon, SUMA, supOjo} from './LagrimalPiezas';
import {Ambiente, K, useUnDibujo} from './Muestra';
import {Cristal, RUIDO, useMallas} from './Piezas';
import {Texto} from './ReelIntestino';

const VOZ = TIEMPOS.voz as [number, number][];
export const FIN_LAGRIMAL = VOZ[VOZ.length - 1][0];
const aDiseno = (t: number) => { let i = 0; while (i < VOZ.length - 2 && t >= VOZ[i + 1][0]) i++; const [a, x] = VOZ[i], [b, y] = VOZ[i + 1]; return x + ((t - a) / (b - a)) * (y - x); };
const TXT = TIEMPOS.textos as [string, number, number][];

const G: Record<string, THREE.BufferGeometry> = {}, LA = ['via', 'cornetes', 'nariz'];
type M = {v: number; i: number; n: number; c: number; t: number};
let carga: Promise<void> | null = null;
const cargar = () => (carga ??= Promise.all([cargarIris(), ...[...LA, 'craneo', 'columna', 'piel2', 'labios'].map(async (k) => {
  const la = LA.includes(k), cu = k === 'piel2' || k === 'labios', m = ((la ? LAG : cu ? CUE : HUE) as unknown as Record<string, M>)[k], b = await (await fetch(staticFile(`${la ? 'lagrimal' : cu ? 'cuerdas' : 'organos'}/${k}.bin`))).arrayBuffer(), g = new THREE.BufferGeometry(), p = new Float32Array(b.slice(0, m.v * 12)); for (let i = 0; i < p.length; i++) p[i] *= 10;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1)); g.computeBoundingSphere(); G[k] = g;
})]).then(() => undefined));
const usePiezas = () => { const [ok, set] = React.useState(!!G.piel2); React.useEffect(() => { if (ok) return; const h = delayRender('lagrimal'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]); return ok; };

// ---------- 1. rostro con ventana (1 unidad = 10 cm) ----------
// recorrido real: huequito → saquito → conducto → piso de la nariz → orificio
const RUTA = (s: number) => unaVez('rutaL' + s, () => curva([[0.188, 15.955, 0.642], [0.168, 15.950, 0.641], [0.147, 15.940, 0.634], [0.141, 15.920, 0.622], [0.143, 15.888, 0.617], [0.147, 15.845, 0.606], [0.148, 15.795, 0.603], [0.146, 15.735, 0.594], [0.130, 15.675, 0.560], [0.100, 15.625, 0.60], [0.082, 15.597, 0.69], [0.074, 15.582, 0.78], [0.068, 15.562, 0.86], [0.066, 15.535, 0.90]].map((p) => [s > 0 ? p[0] : -p[0] - 0.0125, p[1], p[2]])));
// el conducto real, como un tubito ámbar translúcido: se ve el agua por dentro
const Via: React.FC<{op: number}> = ({op}) => { const m = useMemo(() => { const u = {uO: {value: 1}}, q = new THREE.MeshPhysicalMaterial({color: '#c8590e', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uO;').replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),1.3); outgoingLight=outgoingLight*.8+vec3(1.,.50,.08)*(fr*1.05+.07);\n#include <opaque_fragment>\n gl_FragColor.a=uO*clamp(.46+fr*.7,0.,.98);'); };
  q.customProgramCacheKey = () => 'viaL'; return Object.assign(q, {u}); }, []); m.u.uO.value = op; return op > 0.01 ? <mesh geometry={G.via} material={m} renderOrder={2.5} /> : null; };
// piel real; ven = cuánto se transparenta junto a la nariz. El parche cose los párpados finos al rostro
const EX = 0.2965, EY = 15.958, EZ = 0.548, EE = 0.0425;
const zPiel = (izq: boolean, x: number, y: number) => { const Z = izq ? CARA.izq : CARA.der, u = clamp((x - CARA.x0) / CARA.h, 0, CARA.nx - 1.001), v = clamp((y - CARA.y0) / CARA.h, 0, CARA.ny - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m: number, n: number) => Z[n * CARA.nx + m]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
const alCuerpo = (izq: boolean, x: number) => (izq ? x : -x - 0.0145);
const parcheG = (izq: boolean) => unaVez('parche' + izq, () => { const g = new THREE.BufferGeometry(), P: number[] = [], S: number[] = [], I: number[] = []; let NJ = 0; for (let j = 0; j <= LID.NS; j++) if (lidP(0, j)[3] < 1.75) NJ = j;
  for (let i = 0; i <= LID.NA; i++) for (let j = 0; j <= NJ; j++) { const [x, y, z, s] = lidP(i, j), X = EX + EE * x, Y = EY + EE * y, w = Math.max(paso(s, 0.25, 1.25), paso(Math.hypot((X - 0.285) / 0.195, (Y - EY) / 0.110), 0.80, 0.99)), Z = (EZ + EE * z) * (1 - w) + (zPiel(izq, X, Y) + 0.001) * w; P.push(alCuerpo(izq, X), Y, Z); S.push(s); if (i < LID.NA && j < NJ) { const m = i * (NJ + 1) + j, n = m + NJ + 1; if (izq) I.push(m, n, m + 1, m + 1, n, n + 1); else I.push(m, m + 1, n, m + 1, n + 1, n); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g; });
const Piel: React.FC<{ven: number; parche?: 'i' | 'd'}> = ({ven, parche}) => {
  const m = useMemo(() => { const u = {uV: {value: 0}}, pa = !!parche, q = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.45, sheen: 0.3, sheenColor: H('#ff9a7a'), sheenRoughness: 0.6, transparent: true, side: pa ? THREE.DoubleSide : THREE.FrontSide});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${pa ? 'attribute float aS; varying float vS;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; ${pa ? 'vS=aS;' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${pa ? 'varying float vS;' : ''} uniform float uV; ${RUIDO} float por(vec3 p){ return .5*abs(fb(p*70.)-.5)*2.+.5*abs(fb(p*150.+4.)-.5)*2.; }
          float vent(vec3 p){ vec2 a=vec2(.166,15.930),b=vec2(.158,15.72),c=vec2(.085,15.60); vec2 q=p.xy-a,d=b-a; float h=clamp(dot(q,d)/dot(d,d),0.,1.); float r=length(q-d*h)-mix(.034,.056,h); q=p.xy-b; d=c-b; h=clamp(dot(q,d)/dot(d,d),0.,1.); r=min(r,length(q-d*h)-mix(.056,.062,h)); return smoothstep(.0,.030,r+.12*(1.-uV)+.010*(fb(p*30.)-.5)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float ve=vent(vO); float fz=pow(1.-clamp(abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),1.6); float al=mix(.10+.55*fz,1.,ve); ${pa ? 'al*=smoothstep(1.74,1.5,vS);' : ''}
          ${pa ? '' : 'if(vO.z<.40) al*=smoothstep(.05,.40,vO.z); { vec2 oj=(vO.xy-vec2(vO.x>0.?.285:-.2995,15.958))/vec2(.195,.110); if(dot(oj,oj)<1.&&vO.z>.4) discard; }'} if(al<.02) discard;
          float n1=fb(vO*9.),n2=fb(vO*34.); vec3 pi=mix(vec3(.46,.235,.145),vec3(.60,.335,.215),n1); pi*=.90+.2*n2; pi*=.84+.16*smoothstep(0.,.35,por(vO));
          float ro=exp(-pow(length((vO.xy-vec2(sign(vO.x)*.40,15.62))/vec2(.24,.17)),2.))+.9*exp(-pow(length((vO.xy-vec2(0.,15.63))/vec2(.13,.10)),2.)); pi=mix(pi,vec3(.60,.20,.14),.28*ro);
          float oj=exp(-pow(length((vO.xy-vec2(vO.x>0.?.31:-.325,15.955))/vec2(.185,.095)),4.)); pi=mix(pi,vec3(.42,.19,.13),.40*oj);
          float la=smoothstep(.05,.0,length(vec2(max(0.,abs(vO.x)-.14)*.8,(vO.y-15.345+.22*vO.x*vO.x)))-.040)*step(.7,vO.z); pi=mix(pi,vec3(.46,.13,.11),la*.7);
          ${pa ? 'pi=mix(pi,vec3(.56,.17,.13),smoothstep(.14,-.02,vS)*.85);' : ''}
          diffuseColor.rgb=pi; diffuseColor.a*=al; float bo=smoothstep(.0,.6,ve)*smoothstep(1.,.6,ve);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float e=.0016,a=por(vO); vec3 gr=vec3(por(vO+vec3(e,0,0))-a,por(vO+vec3(0,e,0))-a,por(vO+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.0014*(gv-normal*dot(gv,normal))); }')
        .replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.25,.65,1.)*bo*.28; float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6); outgoingLight+=vec3(.7,.25,.14)*fr*.12+vec3(.10,.30,.55)*fr*.35;\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'pielL' + pa; return Object.assign(q, {u}); }, [parche]);
  m.u.uV.value = ven; return <mesh geometry={parche ? parcheG(parche === 'i') : G.piel2} material={m} renderOrder={parche ? 4 : 3} />;
};
// cejas y pestañas pelo a pelo, sobre la piel
const PES = () => unaVez('pesM', () => { const g = new THREE.CylinderGeometry(0.00025, 0.0011, 1, 5, 7); g.translate(0, 0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + 0.35 * y * y); } g.computeVertexNormals(); return g; });
type Pelo = {p: [number, number, number]; r: [number, number, number]; s: [number, number, number]};
const pelo = (izq: boolean, p: THREE.Vector3, d: THREE.Vector3, c: THREE.Vector3, L: number, gr = 1): Pelo => { const y = d.clone().normalize(), z = c.clone().addScaledVector(y, -c.dot(y)).normalize(); if (!izq) { p = V(alCuerpo(false, p.x), p.y, p.z); y.x *= -1; z.x *= -1; } const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); return {p: [p.x, p.y, p.z], r: [e.x, e.y, e.z], s: [gr, L, L]}; };
const pelos = (izq: boolean) => unaVez('pelos' + izq, () => { const O: Pelo[] = [];
  for (let i = 0; i < 620; i++) { const u = azar(i + 1), w = azar(i + 2) - 0.5, x = 0.15 + 0.37 * u, gr = 0.042 * (1 - 0.75 * u ** 2.2) * (0.6 + 0.4 * Math.min(1, u * 8)), y = 16.165 + 0.075 * Math.sin(Math.PI * Math.min(1, u * 0.86)) - 0.045 * u ** 3 + w * gr, z = zPiel(izq, x, y); O.push(pelo(izq, V(x, y, z - 0.001), V(0.25 + 0.9 * u + 0.25 * (azar(i + 3) - 0.5), 0.75 - 1.1 * u - 0.5 * w, 0.22), V(0.3, -0.4, -0.6), 0.030 + 0.018 * azar(i + 4), 0.8)); }
  for (let i = 0; i < 190; i++) { const sup = i < 115, k = sup ? i / 115 : (i - 115) / 75, w0 = 0.17 + 0.8 * k, u = Math.acos(1 - 2 * w0) / Math.PI, q = margen(sup ? u : 2 - u, 0, 0.9), L = EE * (sup ? 1.0 + 0.75 * Math.sin(Math.PI * (0.25 + 0.6 * k)) : 0.5 + 0.25 * k) * (0.75 + 0.4 * azar(i + 3)); O.push(pelo(izq, V(EX + EE * q.x, EY + EE * q.y, EZ + EE * q.z), V((w0 - 0.45) * 1.25, sup ? 0.15 : -0.42, 1), V(0, sup ? 1 : -1, 0), L, 0.9)); }
  return O; });
const menisco = (izq: boolean) => unaVez('men' + izq, () => { const h = 2 - A_HUECO(true); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length: 40}, (_, i) => { const q = margen(1.05 + (h - 1.05) * (i / 39), 0, 0.3); return V(alCuerpo(izq, EX + EE * q.x), EY + EE * q.y, EZ + EE * q.z); })), 120, 0.0062, 10); });
const LAGR = [[0.268, 15.918], [0.262, 15.87], [0.268, 15.81], [0.285, 15.73], [0.292, 15.65], [0.284, 15.55]];
const Lagrima: React.FC<{izq: boolean; L: number; t: number}> = ({izq, L, t}) => { const nu = 110, nv = 10, g = useMemo(() => { const C = curva(LAGR.map((p) => [p[0], p[1], 0])), P: number[] = [], I: number[] = []; for (let i = 0; i <= nu; i++) { const k = i / nu, u = k * Math.max(0.001, L), c = C.getPointAt(u), d = C.getTangentAt(u), ca = Math.min(1, (1 - k) / 0.05), W = 0.0082 * Math.sqrt(Math.max(0, 1 - (1 - ca) ** 2)) * (0.66 + 0.14 * Math.sin(u * 17 - t * 2) + 0.7 * Math.exp(-(((1 - k) / 0.07) ** 2))); for (let j = 0; j <= nv; j++) { const v = (j / nv) * 2 - 1, x = c.x - d.y * v * W, y = c.y + d.x * v * W; P.push(alCuerpo(izq, x), y, zPiel(izq, x, y) + 0.0015 + 0.75 * W * Math.sqrt(Math.max(0, 1 - v * v))); if (i < nu && j < nv) { const m = i * (nv + 1) + j; if (izq) I.push(m, m + nv + 1, m + 1, m + 1, m + nv + 1, m + nv + 2); else I.push(m, m + 1, m + nv + 1, m + 1, m + nv + 2, m + nv + 1); } } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; }, [L, t]); return L > 0.01 ? <mesh geometry={g} renderOrder={9}><MatAgua t={t} esc={50} onda={0.1} /></mesh> : null; };
// misma cámara del ojo de cerca, en medidas del rostro: así el paso de una escena a otra no salta
const enOjo = (x: number, y: number, z: number) => [EX + EE * x, EY + EE * y, EZ + EE * z];
const MUA: K[] = [[0, [0.95, 15.98, 2.95], [0.06, 15.74, 0.60], 38], [1.6, [0.74, 15.93, 2.45], [0.085, 15.75, 0.64], 38], [3.2, [0.56, 15.86, 1.95], [0.11, 15.76, 0.68], 38], [4.4, enOjo(-0.2, 0.6, 23), enOjo(-0.2, -0.3, 1), 38], [5.5, enOjo(-1.2, 0.4, 17.5), enOjo(-1.2, -0.3, 1), 38]];
const MUB: K[] = [[19.0, [0.95, 15.62, 2.1], [0.09, 15.70, 0.72], 38], [21.0, [0.72, 15.48, 1.95], [0.08, 15.66, 0.76], 38], [22.2, [0.62, 15.52, 2.0], [0.09, 15.68, 0.74], 38], [23.3, enOjo(0, 0.2, 21), enOjo(-0.2, -0.5, 1), 38], [24.4, enOjo(0.9, -0.5, 14.5), enOjo(-0.4, -1.0, 1.2), 38]];
const MUC: K[] = [[34.2, [0.62, 15.86, 1.75], [0.12, 15.82, 0.70], 38], [35.6, [0.55, 15.80, 2.6], [0.04, 15.74, 0.65], 38], [38.4, [0.30, 15.78, 3.5], [0.0, 15.72, 0.5], 38]];
const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const e = t < 8 ? 0 : t < 28 ? 1 : 2, ven = e === 2 ? 1 - paso(t, 36.4, 37.6) : 1, mira = [0.05 * Math.sin(t * 0.7), 0.03 * Math.sin(t * 0.5 + 1)] as [number, number], gn = e === 1 ? paso(t, 20.2, 21.5) : 0, cae = e === 1 ? paso(t, 21.9, 22.9) : 0;
  return <>
    <Cam C={[MUA, MUB, MUC][e]} t={t} bra={0.004} near={0.05} /><Ambiente i={0.5} />
    <ambientLight intensity={0.3} color="#cfe0ff" /><directionalLight position={[3, 19, 8]} intensity={2.3} color="#fff0de" /><directionalLight position={[-6, 16, 1]} intensity={1.6} color="#4fb0ff" /><pointLight position={[0.3, 15.8, 1.1]} intensity={0.12} color="#ffd9a0" distance={2} />
    <Via op={paso(ven, 0.4, 0.9)} /><Cristal g={G.cornetes} f={0.5} color="#ff8a86" pot={1.3} cerca={[0.2, 0.5]} orden={2} />
    {[[EX, 1], [-0.311, -1]].map(([x, s]) => <group key={s} position={[x, EY, EZ]} scale={EE}><Globo mira={mira} rojo={0.35} /><group scale={[s, 1, 1]}><Rincon /></group></group>)}
    {[true, false].map((z) => <React.Fragment key={String(z)}><Piel ven={ven} parche={z ? 'i' : 'd'} /><Instancias geo={PES()} n={810} f={(i) => pelos(z)[i]}><meshStandardMaterial color="#150c08" roughness={0.5} /></Instancias></React.Fragment>)}
    <Piel ven={ven} /><Cristal g={G.piel2} f={0.5} cerca={[0.6, 1.6]} orden={2} />
    <Cristal g={G.craneo} f={0.06} color="#bcd8ff" pot={1.5} cerca={[0.3, 0.9]} orden={2} /><Cristal g={G.nariz} f={0.10} color="#bcd8ff" pot={1.4} cerca={[0.2, 0.6]} orden={2} />
    {[1, -1].map((s) => { const P = unaVez('ptsL' + s, () => RUTA(s).getSpacedPoints(240)); return <Puntos key={s} n={520} tam={0.030} color="#2f9cff" op={(s > 0 ? 1 : 0.5) * paso(ven, 0.4, 0.9)} encima f={(i) => { const u = mod1(azar(i) + t * 0.34) * 0.985, x = u * 240, j = Math.floor(x), p = P[j], q = P[j + 1], h = x - j, r = (u < 0.12 ? 0.002 : 0.0075) * Math.sqrt(azar(i + 6)), a = azar(i + 5) * 6.283; return [p.x + (q.x - p.x) * h + r * Math.cos(a), p.y + (q.y - p.y) * h, p.z + (q.z - p.z) * h + r * Math.sin(a)]; }} brillo={(i) => { const u = mod1(azar(i) + t * 0.34); return Math.min(1, u * 10) * Math.min(1, (1 - u) * 10) * (0.35 + 0.65 * azar(i + 9)); }} />; })}
    {[true, false].map((z) => <React.Fragment key={'l' + z}><mesh geometry={menisco(z)} renderOrder={8}><MatAgua t={t} esc={60} onda={0.2} /></mesh>{e < 2 && <Lagrima izq={z} t={t} L={e === 0 ? (z ? 0.34 + 0.62 * paso(t, 0, 3.4) : 0.15 + 0.6 * paso(t, 0.3, 4)) : 0.95} />}</React.Fragment>)}
    {gn > 0 && cae < 1 && <group position={[0.066, 15.532 - 0.012 * gn - 0.34 * cae * cae, 0.905]} scale={0.021 * Math.cbrt(gn)}><mesh geometry={gota()} renderOrder={12}><MatAgua op={1 - paso(cae, 0.8, 1)} t={t} /></mesh></group>}
  </>;
};

// ---------- 2. rincón del ojo de cerca (1 unidad = 4 mm) ----------
// chorro pegado a la piel: cinta abombada que avanza
const Chorro: React.FC<{P: number[][]; L: number; w: number; t: number}> = ({P, L, w, t}) => {
  const nu = 130, nv = 12, g = useMemo(() => { const q = new THREE.BufferGeometry(), I: number[] = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const m = i * (nv + 1) + j; I.push(m, m + nv + 1, m + 1, m + 1, m + nv + 1, m + nv + 2); } q.setAttribute('position', new THREE.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3)); q.setIndex(I); return q; }, []);
  const C = useMemo(() => curva(P.map((p) => [p[0], p[1], 0])), [P]);
  useMemo(() => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i <= nu; i++) { const u = (i / nu) * Math.max(0.001, L), c = C.getPointAt(u), d = C.getTangentAt(u), k = i / nu, ca = Math.min(1, (1 - k) / 0.045), pu = Math.sqrt(Math.max(0, 1 - (1 - ca) ** 2)), W = w * pu * (0.72 + 0.16 * Math.sin(u * 23 - t * 2) + 0.55 * Math.exp(-(((1 - k) / 0.07) ** 2)));
      for (let j = 0; j <= nv; j++) { const v = (j / nv) * 2 - 1, x = c.x - d.y * v * W, y = c.y + d.x * v * W; p.setXYZ(i * (nv + 1) + j, x, y, supOjo(x, y) + 0.012 + 0.75 * W * Math.sqrt(Math.max(0, 1 - v * v))); } } p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); }, [g, C, L, w, t]);
  return L > 0.004 ? <mesh geometry={g} renderOrder={8}><MatAgua t={t} esc={2.2} onda={0.12} /></mesh> : null;
};
const PA = [[-1.35, -1.12], [-1.55, -2.0], [-1.5, -3.2], [-1.15, -4.8], [-0.9, -6.4], [-1.0, -8.2], [-0.7, -10.5]], PB = [[1.1, -1.12], [1.25, -2.2], [1.7, -3.6], [1.95, -5.2], [1.8, -7.2], [2.1, -10]], PC = [[-3.1, -0.85], [-3.35, -1.8], [-3.3, -3.0], [-2.95, -4.6], [-2.9, -6.6], [-2.5, -9.5]];
const filo = (sup: boolean, c: number) => { const h = A_HUECO(sup), a0 = sup ? 0.93 : 1.07; return Array.from({length: 40}, (_, i) => margen(a0 + (h - a0) * (i / 39), c, 0.22)); };
const CEA: K[] = [[4.4, [-0.2, 0.6, 23], [-0.2, -0.3, 1], 38], [5.5, [-1.2, 0.4, 17.5], [-1.2, -0.3, 1], 38], [6.8, [-2.5, 0.2, 8.6], [-2.6, -0.25, 1.4], 38], [8.6, [-2.2, -0.1, 7.2], [-2.7, -0.30, 1.4], 38], [10.4, [-2.5, -0.5, 6.0], [-2.85, -0.45, 1.4], 38], [12.0, [-2.95, -0.55, 3.9], [-2.93, -0.80, 1.4], 38]];
const CEB: K[] = [[23.3, [0, 0.2, 21], [-0.2, -0.5, 1], 38], [24.4, [0.9, -0.5, 14.5], [-0.4, -1.0, 1.2], 38], [27.4, [-0.4, -2.6, 22], [-0.3, -2.8, 1.2], 38]];
const CEC: K[] = [[28.8, [-3.2, 0.1, 15], [-0.6, -0.9, 1.2], 38], [30.2, [-1.6, -0.6, 17], [-0.6, -1.7, 1.2], 38], [32.0, [-0.6, -0.6, 15], [-1.4, -1.0, 1.2], 38]];
const Cerca: React.FC<{t: number}> = ({t}) => {
  const e = t < 15 ? 0 : t < 28.3 ? 1 : 2, pes = (a: number) => Math.exp(-(((t - a) / 0.085) ** 2)), cierre = Math.round(100 * clamp((e === 0 ? pes(5.5) : e === 1 ? 0.10 + 0.85 * pes(24.15) : 0.05 + 0.9 * pes(29.9)))) / 100;
  const lleno = e === 0 ? 0.25 + 0.15 * paso(t, 7.6, 9) : e === 1 ? 0.5 + 0.8 * paso(t, 23.2, 25) : 0.6 + 0.4 * paso(t, 29, 30), rojo = e === 0 ? 0.15 : 0.55, luz = e === 0 ? sube(t, 6.1, 6.5, 10.6, 11.4) : 0, rx = e === 0 ? sube(t, 8.2, 8.9, 10.5, 11.1) : 0;
  const Fi = useMemo(() => [filo(true, cierre), filo(false, cierre)], [cierre]), men = useMemo(() => Fi.map((f, i) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(f), 120, (i ? 0.075 : 0.045) * (0.7 + 1.1 * lleno), 10)), [Fi, lleno]);
  const cer = 1 - cierre;
  return <><Cam C={[CEA, CEB, CEC][e]} t={t} bra={0.03} near={0.05} />
    <hemisphereLight intensity={0.45} color="#e8f0ff" groundColor="#5a2a1a" /><directionalLight position={[-6, 9, 12]} intensity={2.5} color="#fff2e2" /><directionalLight position={[10, 3, 5]} intensity={1.0} color="#6ab8ff" /><pointLight position={[-3, 1, 6]} intensity={9} color="#ffe6c8" distance={14} />
    <Globo rojo={rojo} mira={[0.05 * Math.sin(t * 0.8) + (e === 0 ? 0.10 : 0), 0.03 * Math.sin(t * 0.6)]} /><Rincon /><Parpados cierre={cierre} rojo={rojo * 0.6} />
    {[true, false].map((s) => <Hueco key={String(s)} sup={s} cierre={cierre} luz={luz * (0.65 + 0.35 * Math.sin(t * 6 + (s ? 0 : 1.5)))} />)}
    {men.map((g, i) => <mesh key={i} geometry={g} renderOrder={7}><MatAgua t={t * 2} esc={2.5} onda={0.35} op={0.95 * cer} /></mesh>)}
    {/* agüita que corre por el filo del párpado hasta cada huequito */}
    {e === 0 && <Puntos n={240} tam={0.13} color="#9fe0ff" op={(0.35 + 0.65 * paso(t, 7.6, 8.4)) * cer} encima f={(i) => { const f = Fi[i % 2], u = mod1(azar(i) + t * 0.42), x = (1 - (1 - u) ** 1.0) * 38.9, j = Math.floor(x), h = x - j, p = f[j], q = f[j + 1], r = 0.05 * (1 - u); return [p.x + (q.x - p.x) * h, p.y + (q.y - p.y) * h + (azar(i + 4) - 0.5) * r, p.z + (q.z - p.z) * h + 0.05]; }} brillo={(i) => { const u = mod1(azar(i) + t * 0.42); return Math.min(1, u * 6) * (0.25 + 0.75 * azar(i + 9)); }} />}
    {/* por dentro de la piel: de cada huequito al saquito */}
    {rx > 0.01 && [true, false].map((s) => { const a = margen(A_HUECO(s), cierre, 0.42), y = s ? 1 : -1, C = curva([[a.x, a.y, a.z], [a.x - 0.02, a.y + 0.42 * y, a.z - 0.1], [a.x - 0.35, a.y + 0.52 * y, a.z - 0.1], [-4.0, -0.38 + 0.35 * y, 1.3], [-4.7, -0.42, 1.2]]), g = new THREE.TubeGeometry(C, 60, 0.032, 10); return <group key={'r' + s}><mesh geometry={g} renderOrder={18}><meshBasicMaterial color="#d08a1c" transparent opacity={rx * 0.42} {...SUMA} depthTest={false} depthWrite={false} toneMapped={false} /></mesh><Puntos n={34} tam={0.075} color="#bfeaff" op={rx} encima f={(i) => { const p = C.getPointAt(mod1(i / 34 + azar(i) * 0.02 + t * 0.55)); return [p.x, p.y, p.z + 0.05]; }} brillo={() => 0.8} /></group>; })}
    {e === 1 && <><Chorro P={PA} L={0.10 * paso(t, 24.2, 25.0) + 0.9 * paso(t, 25.0, 27.0)} w={0.20} t={t} /><Chorro P={PB} L={paso(t, 25.6, 27.6)} w={0.17} t={t} /><Chorro P={PC} L={paso(t, 25.3, 27.5)} w={0.14} t={t} /></>}
    {e === 2 && <Chorro P={PA} L={0.75 * paso(t, 29.3, 31.8)} w={0.18} t={t} />}
  </>;
};

// ---------- 3. corte del saquito y el conducto (1 unidad = 2 mm) ----------
const COA: K[] = [[11.2, [5.6, 1.5, 5.2], [5.4, 1.4, 0], 42], [12.0, [2.6, 1.2, 10.5], [1.8, 1.1, 0], 42], [12.9, [0.9, 0.3, 14], [0.3, 0.3, 0], 42], [14.0, [0.4, -3.8, 14], [-0.2, -3.6, 0], 42], [15.0, [0.2, -6.0, 19], [-0.6, -5.6, 0], 42], [16.4, [0.3, -5.6, 26], [-0.6, -5.4, 0], 42], [17.6, [-1.6, -9.5, 18], [-2.2, -9.6, 0], 42], [19.6, [-3.4, -12.2, 16.5], [-3.6, -12.4, 0], 42]];
const COB: K[] = [[27.0, [1.0, -1.5, 22], [0.6, -1.6, 0], 42], [28.2, [0.4, -3.3, 14.5], [0.0, -3.0, 0], 42], [29.4, [1.6, -0.4, 17], [1.4, -0.4, 0], 42]];
const COC: K[] = [[31.2, [1.4, 0.6, 13], [0.3, 0.6, 0], 42], [32.4, [0.4, 0.6, 9.0], [0.0, 0.7, 0], 42], [33.3, [0.4, 0.4, 11.5], [0.1, 0.5, 0], 42], [35.0, [0.6, -0.2, 20], [0.3, -0.3, 0], 42]];
const Corte: React.FC<{t: number}> = ({t}) => {
  const e = t < 22 ? 0 : t < 30.5 ? 1 : 2, tr = (x: number[], y: number[]) => { let v = y[0]; for (let i = 0; i < x.length - 1; i++) v += (y[i + 1] - y[i]) * paso(t, x[i], x[i + 1]); return v; };
  const c: EC = e === 0 ? {hin: 0, tap: 0, rojo: 0, t, turbio: 0, agua: tr([11.2, 12.3, 13.1, 14.9, 17.3, 18.4, 19.4], [0.25, 1.15, 1.95, 2.75, 3.0, 3.6, 4.1]), nivel: tr([12.1, 12.9, 13.2, 14.4], [-2.2, 0.2, 0.2, -1.4])}
    : e === 1 ? {hin: 0.15 * paso(t, 28.4, 29.3), tap: paso(t, 27.7, 28.4), rojo: 0.35 * paso(t, 28, 29), t, turbio: 0, agua: 4.2, nivel: tr([27.6, 29.3], [-4.0, 3.6])}
      : {hin: 0.15 + 0.85 * paso(t, 33.2, 34.2), tap: 1, rojo: 0.35 + 0.65 * paso(t, 33.0, 34.0), t, turbio: paso(t, 31.6, 33.2), agua: 4.2, nivel: 8};
  const nb = e === 2 ? Math.floor(12 + 58 * paso(t, 31.5, 33.4)) : 0;
  return <><Cam C={[COA, COB, COC][e]} t={t} bra={0.05} />
    <hemisphereLight intensity={0.5} color="#ffeadc" groundColor="#4a1410" /><directionalLight position={[-9, 12, 14]} intensity={2.6} color="#fff0de" /><directionalLight position={[12, -4, 8]} intensity={0.9} color="#5ab4ff" /><pointLight position={[-0.5, -2, 6]} intensity={14} color="#ffd8b8" distance={16} />
    <Tajo e={c} /><AguaCorte e={c} />
    {nb > 0 && <Instancias geo={bacilo()} n={nb} f={(i) => { const y = -2.6 + 5.6 * azar(i), an = (y > -1.4 ? 0.85 : 0.5) + c.hin * 0.6, x = (azar(i + 50) - 0.5) * 2 * an + 0.12 * Math.sin(t * 1.7 + i), s = 0.20 * (0.75 + 0.45 * azar(i + 7)) * paso(t, 31.3 + 1.7 * azar(i + 2) * (i < 12 ? 0 : 1), 31.7 + 1.7 * azar(i + 2) * (i < 12 ? 0 : 1)); return {p: [x, y + 0.1 * Math.sin(t * 1.3 + i * 2), -0.55 + 0.75 * azar(i + 20)], r: [azar(i + 1) * 6 + t * 0.5, azar(i + 11) * 6 + t * 0.7, azar(i + 12) * 6], s: [s, s, s]}; }}><MatBacilo /></Instancias>}
    <Niebla color="#1a0606" d={0.012} />
  </>;
};

export const ReelLagrimal: React.FC = () => {
  useFuente();
  const o1 = useMallas(), o2 = usePiezas(), ok = o1 && o2, f = useCurrentFrame(), {fps} = useVideoConfig(), tv = f / fps, t = aDiseno(tv);
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(2,0,4,.6) 100%)'}} />, azul = 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)', carne = '#1c0807';
  const CAP: [React.FC<{t: number}>, number, number, number, string, boolean][] = [[Mundo, -2, -1, 5.3, azul, true], [Cerca, 4.45, 5.15, 12.0, carne, false], [Corte, 11.2, 11.9, 20.0, carne, false], [Mundo, 19.2, 19.9, 24.0, azul, true], [Cerca, 23.2, 23.9, 27.9, carne, false], [Corte, 27.1, 27.8, 29.7, carne, false], [Cerca, 28.95, 29.6, 32.0, carne, false], [Corte, 31.25, 31.9, 35.4, carne, false], [Mundo, 34.6, 35.3, 99, azul, true]];
  return <AbsoluteFill style={{background: '#02060c'}}>
    {ok && CAP.map(([Q, a, b, z, fo, lona], i) => { const k = paso(t, a, b); return t >= a && t < z && k > 0.002 ? <Abre key={i} k={k}><AbsoluteFill style={{background: fo}} /><AbsoluteFill>{lona ? <Lona><Q t={t} /></Lona> : <Lienzo amb={0.5}><Q t={t} /></Lienzo>}</AbsoluteFill>{vi}</Abre> : null; })}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(6,2,6,.5) 74%, rgba(6,2,6,.35) 100%)'}} />
    {TXT.map(([s, x, y], i) => (tv >= x && tv < y ? <Texto key={s} s={s} t={tv - x} dur={y - x} px={i ? 50 : 60} ya={!i} /> : null))}
  </AbsoluteFill>;
};
// rostro completo y sano, sin ventana, para otros reels: se le da la cámara
export const usePiezasRostro = usePiezas;
export const Rostro: React.FC<{t: number; c: K[]; mira?: [number, number]}> = ({t, c, mira = [0, 0]}) => { useUnDibujo();
  return <><Cam C={c} t={t} bra={0.004} near={0.05} /><Ambiente i={0.5} />
    <ambientLight intensity={0.3} color="#cfe0ff" /><directionalLight position={[3, 19, 8]} intensity={2.3} color="#fff0de" /><directionalLight position={[-6, 16, 1]} intensity={1.6} color="#4fb0ff" /><pointLight position={[0.3, 15.8, 1.1]} intensity={0.12} color="#ffd9a0" distance={2} />
    {[[EX, 1], [-0.311, -1]].map(([x, s]) => <group key={s} position={[x, EY, EZ]} scale={EE}><Globo mira={mira} rojo={0.05} /><group scale={[s, 1, 1]}><Rincon /></group></group>)}
    {[true, false].map((z) => <React.Fragment key={String(z)}><Piel ven={0} parche={z ? 'i' : 'd'} /><Instancias geo={PES()} n={810} f={(i) => pelos(z)[i]}><meshStandardMaterial color="#150c08" roughness={0.5} /></Instancias></React.Fragment>)}
    <Piel ven={0} /><Cristal g={G.piel2} f={0.5} cerca={[0.6, 1.6]} orden={2} />
  </>; };
