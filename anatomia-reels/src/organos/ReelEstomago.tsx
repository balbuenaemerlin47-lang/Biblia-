// Reel vertical "Tu ácido se come el acero": estómago en corte → acero en el laboratorio → pocitos → glándula → moco → células nuevas → úlcera → cuerpo.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {azar, barrido, C, clamp, curva, Instancias, LENTE, Lienzo, MatCarne, mod1, Niebla, Ojo, paso, pintar, Puntos, sube, unaVez, V} from './Base2';
import {Abre, Lona} from './Completo';
import TIEMPOS from './estomago-voz.json';
import HUE from './huesos.json';
import {Ambiente, camaraEn, K, lat, useUnDibujo} from './Muestra';
import {Cristal, geo, RUIDO, Tejido, useMallas, Vaso, vasosRojos} from './Piezas';
import {Texto} from './ReelIntestino';

// tiempo de la voz → tiempo del diseño (se ajusta cuando llega la grabación)
const VOZ = TIEMPOS.voz as [number, number][];
export const FIN_ESTOMAGO = VOZ[VOZ.length - 1][0];
const aDiseno = (t: number) => { let i = 0; while (i < VOZ.length - 2 && t >= VOZ[i + 1][0]) i++; const [a, x] = VOZ[i], [b, y] = VOZ[i + 1]; return x + ((t - a) / (b - a)) * (y - x); };

const G: Record<string, THREE.BufferGeometry> = {}, HU = ['columna', 'costillas', 'esternon', 'resto', 'cadera', 'craneo'];
type M = {v: number; i: number; n: number; c: number; t: number};
let carga: Promise<void> | null = null;
const cargar = () => (carga ??= Promise.all(HU.map(async (k) => {
  const m = (HUE as unknown as Record<string, M>)[k], b = await (await fetch(staticFile(`organos/${k}.bin`))).arrayBuffer(), g = new THREE.BufferGeometry(), p = new Float32Array(b.slice(0, m.v * 12)); for (let i = 0; i < p.length; i++) p[i] *= 10;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, m.n, m.v * 3), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, m.c, m.v * 3), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, m.t, m.i), 1)); g.computeBoundingSphere(); G[k] = g;
})).then(() => undefined));
const useHuesos = () => { const [ok, set] = React.useState(!!G.craneo); React.useEffect(() => { if (ok) return; const h = delayRender('huesos'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]); return ok; };

// ---------- estómago en corte, con el ácido adentro ----------
// plano de corte inclinado que sigue la forma del órgano: s(p) > 0 queda fuera
const PLANO = 'float pl(vec3 p){return p.z+.55*(p.y-11.7)-uC+.012*(fb(p*9.)-.5);}';
const MatEst: React.FC<{capa: 'fuera' | 'dentro'; c: number; oro?: number; onda?: number}> = ({capa, c, oro = 0, onda = 0}) => {
  const den = capa === 'dentro';
  const m = useMemo(() => {
    const u = {uC: {value: 9}, uO: {value: 0}, uW: {value: 0}};
    const q = new THREE.MeshPhysicalMaterial({vertexColors: !den, color: den ? '#c8503f' : '#f0b8ac', roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25, side: THREE.DoubleSide});
    q.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform float uW;').replace('#include <begin_vertex>', `vec3 transformed=position+normal*(${den ? '-.052' : '0.'}+.012*sin(position.y*6.+position.x*4.-uW)); vO=transformed;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uC,uO; ${RUIDO} ${PLANO}
          float pli(vec3 p){ float w=p.x*13.+p.z*9.-p.y*3.+5.5*fb(p*2.6); return pow(abs(sin(w)),.55)+.25*fb(p*26.); }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(pl(vO)>0.) discard;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float e=.012; vec3 gr=${den ? 'vec3(pli(vO+vec3(e,0,0))-pli(vO),pli(vO+vec3(0,e,0))-pli(vO),pli(vO+vec3(0,0,e))-pli(vO))/e*.075' : 'vec3(fb(vO*26.+vec3(.35,0,0))-fb(vO*26.),fb(vO*26.+vec3(0,.35,0))-fb(vO*26.),fb(vO*26.+vec3(0,0,.35))-fb(vO*26.))/.35*.42'}; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-gv+normal*dot(gv,normal)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n ${den ? 'float pp=pli(vO); diffuseColor.rgb*=mix(vec3(.30,.10,.09),vec3(1.10,1.0,.95),smoothstep(.15,1.,pp));' : ''}`)
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); outgoingLight+=vec3(1.,.62,.30)*fr*(.35+uO);
          if(${den ? 'gl_FrontFacing' : '!gl_FrontFacing'}){ float d=-pl(vO); float st=fb(vO*vec3(30.,30.,30.)); outgoingLight=mix(vec3(.50,.13,.11),vec3(.80,.36,.29),st)*(.8+.2*sin(d*260.))+vec3(.25,.12,.04)*uO; }
          #include <opaque_fragment>`);
    };
    q.customProgramCacheKey = () => 'est' + capa; return Object.assign(q, {u});
  }, [capa]);
  m.u.uC.value = c; m.u.uO.value = oro; m.u.uW.value = onda; return <primitive object={m} attach="material" />;
};
const MatAcido: React.FC<{c: number; nivel: number; t: number}> = ({c, nivel, t}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({side: THREE.BackSide, transparent: true, uniforms: {uC: {value: 0}, uN: {value: 0}, uT: {value: 0}, uW: {value: 0}},
    vertexShader: 'uniform float uW; varying vec3 vO; void main(){ vO=position+normal*(-.060+.012*sin(position.y*6.+position.x*4.-uW)); gl_Position=projectionMatrix*modelViewMatrix*vec4(vO,1.); }',
    fragmentShader: `varying vec3 vO; uniform float uC,uN,uT; ${RUIDO} float pl(vec3 p){return p.z+.55*(p.y-11.7)-uC;}
      float niv(vec3 p){ return uN+.012*sin(p.x*13.+uT*4.)+.009*sin(p.x*23.-uT*5.3+p.z*9.)+.010*sin(p.z*17.+uT*3.); }
      float burb(vec2 p,float e,float v){ p.y-=uT*v; vec2 q=p*e,i=floor(q),f=fract(q)-.5; float h=h31(vec3(i,e)); vec2 o=vec2(h-.5,h31(vec3(i,e+3.))-.5)*.55; float r=.07+.20*h*h,d=length(f-o); return h>.42?smoothstep(r,r-.05,d)*(.35+.65*smoothstep(r*.45,r,d))+.9*smoothstep(r*.3,0.,length(f-o-vec2(-.3,.35)*r)):0.; }
      void main(){ if(pl(vO)>0.) discard; vec3 o=cameraPosition,d=vO-o; float a=pl(o),b=pl(vO),k=a/(a-b); vec3 e=o+d*k; if(uC>1.2) e=vO;
        float n=niv(e); vec3 col; float al=.93;
        if(e.y<n){ float pr=clamp((n-e.y)/.75,0.,1.); col=mix(vec3(.72,.74,.03),vec3(.20,.29,.0),pr); col*=.72+.55*fb(vec3(e.xy*6.,uT*.7)); col+=vec3(.55,.60,.20)*(burb(e.xy,15.,.16)+.7*burb(e.xy+3.,26.,.24)+.6*burb(e.xy+7.,42.,.3)); col+=vec3(1.,.95,.45)*exp(-(n-e.y)*55.)*.8; }
        else if(vO.y<uN){ float h=(uN-e.y)/(vO.y-e.y); vec3 s=mix(e,vO,h); float w=fb(vec3(s.xz*16.,uT*1.2)); col=mix(vec3(.62,.70,.05),vec3(1.,.98,.55),smoothstep(.42,.72,w)); col*=.85; }
        else discard;
        gl_FragColor=vec4(pow(col,vec3(1.1)),al); }`}), []);
  const u = m.uniforms; u.uC.value = c; u.uN.value = nivel; u.uT.value = t; u.uW.value = t * 2.2; return <primitive object={m} attach="material" />;
};
const CAM: K[] = [
  [0, [0.55, 12.7, 3.55], [0.42, 11.42, 0.4], 50], [1.8, [0.1, 12.6, 3.2], [0.4, 11.45, 0.4], 50], [3.4, [0.35, 12.5, 2.75], [0.45, 11.5, 0.4], 50], [5.4, [0.75, 12.2, 1.75], [0.6, 11.55, 0.3], 50],
  [35.4, [0.7, 12.3, 2.0], [0.55, 11.5, 0.4], 50], [37.2, [0.4, 12.7, 4.4], [0.3, 11.5, 0.3], 50], [39.4, [0.25, 12.6, 9.6], [0, 12.0, 0], 50], [41.4, [0.1, 12.5, 12.4], [0, 11.9, 0], 50],
];
const Camara: React.FC<{t: number}> = ({t}) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera, q = camaraEn(CAM, t);
  c.position.set(q[0] + 0.006 * Math.sin(t * 0.9), q[1] + 0.006 * Math.sin(t * 1.3 + 1), q[2]); c.lookAt(q[3], q[4], q[5]); c.fov = q[6]; c.near = 0.05; c.far = 90; c.updateProjectionMatrix(); return null;
};
const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const fin = t > 30, cierra = fin ? paso(t, 37.0, 38.6) : 0, c = 0.42 + 1.9 * cierra, L = lat(t), am = fin ? paso(t, 36.6, 38.4) : 0, ni = 11.86 + 0.02 * Math.sin(t * 1.3), e = geo('estomago');
  return <>
    <Camara t={t} /><Ambiente i={0.42} />
    <ambientLight intensity={0.25} color="#9cc8ff" /><directionalLight position={[4, 19, 8]} intensity={2.5} color="#fff0de" /><directionalLight position={[-6, 13, -5]} intensity={2.6} color="#3fb2ff" /><pointLight position={[0.5, 12.1, 0.9]} intensity={0.9 * (1 - cierra)} color="#fff2c0" distance={3} />
    <mesh geometry={e}><MatEst capa="fuera" c={c} oro={0.5 + 0.4 * am} onda={t * 2.2} /></mesh>
    {cierra < 1 && <><mesh geometry={e}><MatEst capa="dentro" c={c} onda={t * 2.2} /></mesh><mesh geometry={e} renderOrder={2}><MatAcido c={c} nivel={ni} t={t} /></mesh></>}
    <Tejido k="esofago" e={{v: 0.95}} brillo={0.6} /><Cristal g={geo('higado')} f={0.35 + 0.1 * am} color="#ff7a5a" pot={2} cerca={[3.3, 4.6]} orden={5} /><Cristal g={geo('delgado')} f={0.3} color="#ff9a7a" pot={2} cerca={[1, 2]} orden={5} /><Cristal g={geo('colon')} f={0.22} color="#ff9a7a" pot={2} cerca={[1, 2]} orden={5} />
    <Cristal g={geo('piel')} f={0.9} cerca={[1.2, 3]} />
    {fin ? <><Tejido k="corazon" e={{v: 0.95, luz: 0.4 * L, color: '#ff3a2a', latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]}} brillo={0.85} poro={20} /><Tejido k="grandes" e={{v: 0.95}} brillo={0.6} /><Vaso g={vasosRojos()} color="#c4242a" f={0.7} /></> : null}
    {HU.map((k) => <Cristal key={k} g={G[k]} f={(k === 'costillas' || k === 'esternon' ? 0.42 : 0.5) * (fin ? 0.35 + 0.75 * am : 0.6)} color="#bcd8ff" pot={1.5} cerca={[2.4, 4]} orden={6} />)}
    <Puntos n={200} tam={0.04} op={0.4} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 7, 7 + ((azar(i + 300) * 9 + t * 0.12) % 9), (azar(i + 700) - 0.5) * 7 - 1]} />
  </>;
};

// ---------- laboratorio: una hoja de acero dentro de jugo como el del estómago ----------
const Vid: React.FC<{c?: string; f?: number; pot?: number; base?: number}> = ({c = '#bfe6ff', f = 1, pot = 2.4, base = 0.02}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: {c: {value: new THREE.Color()}, f: {value: 1}, p: {value: 2}, b: {value: 0}},
    vertexShader: 'varying vec3 n,v; void main(){ mat4 im=mat4(1.);\n#ifdef USE_INSTANCING\n im=instanceMatrix;\n#endif\n vec4 m=modelViewMatrix*im*vec4(position,1.); n=normalize(normalMatrix*mat3(im)*normal); v=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 c; uniform float f,p,b; varying vec3 n,v; void main(){ vec3 N=normalize(n),Vv=normalize(v); if(dot(N,Vv)<0.) N=-N; float a=clamp(dot(N,Vv),0.,1.); float s=pow(max(dot(N,normalize(vec3(-.5,.6,.7))),0.),90.),s2=pow(max(dot(N,normalize(vec3(.75,.1,.55))),0.),40.); gl_FragColor=vec4((c*(pow(1.-a,p)+b)+vec3(1.)*s*.8+vec3(.7,.85,1.)*s2*.3)*f,1.); }'}), []);
  const u = m.uniforms; u.c.value.set(c); u.f.value = f; u.p.value = pot; u.b.value = base; return <primitive object={m} attach="material" />;
};
const MatAcero: React.FC<{g: number}> = ({g}) => {
  const m = useMemo(() => {
    const u = {uG: {value: 0}}, q = new THREE.MeshStandardMaterial({color: '#a9b4be', metalness: 0.9, roughness: 0.32, side: THREE.DoubleSide});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uG; ${RUIDO} float des(vec3 p){ vec2 d=vec2(.62,.95)-abs(p.xy); return min(d.x,d.y)*.95+.42*(rn(vec3(p.xy*3.2,1.))*.6+rn(vec3(p.xy*7.5,4.))*.3+rn(vec3(p.xy*17.,7.))*.1); }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float dE=des(vO)-uG; if(dE<0.) discard;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n float ox=smoothstep(.13,.0,dE)*smoothstep(.05,.14,uG), oz=smoothstep(.50,.80,fb(vO*vec3(9.,9.,9.)))*smoothstep(.12,.38,uG); diffuseColor.rgb*=.86+.14*sin(vO.y*420.+6.*rn(vO*30.)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.10,.05,.03),vec3(.62,.26,.07),fb(vO*21.)),clamp(ox+.55*oz,0.,1.));')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.85,clamp(ox+.6*oz,0.,1.));').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,.15,clamp(ox+.6*oz,0.,1.));')
        .replace('#include <opaque_fragment>', '{ vec3 Vv=normalize(vViewPosition),rf=reflect(-Vv,normalize(normal+vec3(0.,.05*(rn(vec3(vO.y*90.,vO.x*2.,1.))-.5),0.))); float lm=1.-clamp(ox+.75*oz,0.,1.); float b=.30+.55*smoothstep(-.25,.55,rf.x+.55*rf.y+vO.x*.35+vO.y*.22)-.35*smoothstep(.35,.9,rf.x+.5*rf.y+vO.x*.5+vO.y*.35)+.75*exp(-pow((vO.x*.8+vO.y*.45+rf.x*1.4-.25)/.10,2.)); outgoingLight=outgoingLight*.30+vec3(.34,.41,.47)*b*lm*(.86+.14*rn(vec3(vO.y*160.,vO.x*3.,2.))); } outgoingLight+=vec3(.95,.90,.25)*exp(-dE*26.)*.30*smoothstep(.05,.14,uG);\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'acero'; return Object.assign(q, {u});
  }, []);
  m.u.uG.value = g; return <primitive object={m} attach="material" />;
};
const LAB: K[] = [[4.4, [0.9, 1.0, 5.6], [0, 0.05, 0], 46], [6.4, [0.35, 0.55, 4.3], [0, -0.1, 0], 46], [9, [-0.75, 0.35, 3.7], [0, -0.1, 0], 46], [12.2, [-1.5, 0.15, 3.1], [0.05, -0.1, 0], 46]];
const Lab: React.FC<{t: number}> = ({t}) => {
  const q = camaraEn(LAB, t), g = 0.09 + 0.297 * paso(t, 6.2, 10.4), ac = sube(t, 5.4, 6.4), R = 1.18;
  return <Lienzo amb={0.55}>
    <Ojo q={q} t={t} near={0.05} /><ambientLight intensity={0.1} color="#cfe4ff" /><directionalLight position={[-4, 6, 5]} intensity={1.7} color="#fff4e2" /><directionalLight position={[5, 2, -4]} intensity={3} color="#4fb4ff" /><pointLight position={[0.9, -0.9, 1.4]} intensity={0.8} color="#e8ff9a" /><pointLight position={[1.5, 1.5, 1.5]} intensity={3} color="#ffffff" />
    <mesh position={[0, -1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[9, 90]} /><meshPhysicalMaterial color="#04090e" roughness={0.45} metalness={0.2} clearcoat={0.5} clearcoatRoughness={0.3} transparent opacity={0.92} /></mesh>
    <mesh position={[0, -1.61, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.4, 60]} /><shaderMaterial transparent depthWrite={false} vertexShader="varying vec2 u; void main(){u=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}" fragmentShader="varying vec2 u; void main(){float d=length(u)*2.; gl_FragColor=vec4(.45,.52,.05,.30*smoothstep(1.,.2,d));}" /></mesh>
    {/* hoja de acero */}
    <group rotation={[0.04, 0.34 + 0.05 * Math.sin(t * 0.8), 0.09]} position={[0, -0.3 + 0.015 * Math.sin(t * 1.4), 0]}><mesh geometry={unaVez('hojaA', () => new THREE.BoxGeometry(1.24, 1.9, 0.035, 2, 2, 1))}><MatAcero g={g} /></mesh></group>
    {/* líquido */}
    <mesh position={[0, -0.32, 0]} renderOrder={3}><cylinderGeometry args={[R - 0.05, R - 0.05, 2.42, 90, 1, true]} /><meshPhysicalMaterial color="#c9d63a" roughness={0.1} transparent opacity={0.34} depthWrite={false} side={THREE.BackSide} emissive="#5a6a04" emissiveIntensity={0.35} /></mesh>
    <mesh position={[0, -0.32, 0]} renderOrder={6}><cylinderGeometry args={[R - 0.05, R - 0.05, 2.42, 90, 1, true]} /><meshPhysicalMaterial color="#d6e24a" roughness={0.05} transparent opacity={0.10} depthWrite={false} emissive="#8a9a08" emissiveIntensity={0.25} /></mesh>
    <mesh position={[0, 0.89, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}><circleGeometry args={[R - 0.05, 90]} /><meshPhysicalMaterial color="#dfe86a" roughness={0.08} transparent opacity={0.4} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} emissive="#a8b428" emissiveIntensity={0.3} /></mesh>
    {/* vaso de vidrio */}
    <mesh geometry={unaVez('vasoLab', () => new THREE.LatheGeometry([[0.001, -1.6], [1.05, -1.6], [1.16, -1.55], [1.18, -1.42], [1.18, 1.5], [1.24, 1.6], [1.27, 1.6], [1.25, 1.52], [1.21, 1.46], [1.21, -1.45], [1.18, -1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 120))} renderOrder={8}><Vid pot={4.2} f={0.62} base={0.004} /></mesh>
    {/* burbujas que salen del metal */}
    <Instancias geo={unaVez('bolLab', () => new THREE.SphereGeometry(1, 14, 10))} n={420} f={(i) => { const u = mod1(azar(i) + t * (0.35 + 0.3 * azar(i + 5))), lado = azar(i + 9) * 4, k = azar(i + 11) * 2 - 1, enc = 1 - 0.75 * (g - 0.09), x0 = lado < 1 ? -0.6 * enc : lado < 2 ? 0.6 * enc : 0.55 * k, y0 = lado < 2 ? -0.3 + 0.9 * k : lado < 3 ? -1.05 : 0.45, y = y0 + (0.88 - y0) * u; return {p: [x0 * 0.94 + 0.05 * Math.sin(u * 14 + i), y, -x0 * 0.33 + 0.12 * (azar(i + 21) - 0.5) + 0.05], s: ac * (0.008 + 0.03 * azar(i + 3) ** 3) * (0.5 + 0.8 * u) + 1e-5}; }}><Vid c="#eaff9a" f={0.7} pot={2.2} base={0.05} /></Instancias>
    <Instancias geo={unaVez('bolLab', () => new THREE.SphereGeometry(1, 14, 10))} n={260} f={(i) => { const a = azar(i) * 6.283, r = 1.1 * Math.sqrt(azar(i + 7)); return {p: [r * Math.cos(a), 0.9, r * Math.sin(a)], s: ac * (0.015 + 0.03 * azar(i + 2)) * (0.8 + 0.2 * Math.sin(t * 6 + i)) + 1e-5}; }}><Vid c="#eaff9a" f={0.4} pot={2.4} base={0.03} /></Instancias>
    <Puntos n={500} tam={0.035} op={0.5 * ac} color="#c98a4a" f={(i) => { const u = mod1(azar(i) + t * 0.16); return [(azar(i + 3) - 0.5) * 1.3, 0.3 - 1.7 * u, (azar(i + 5) - 0.5) * 0.7]; }} brillo={(i) => 0.3 + 0.7 * azar(i + 2)} />
  </Lienzo>;
};

// ---------- la pared del estómago por dentro ----------
const PA = 3.1, suave = (x: number, a: number, b: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const centro = (i: number, j: number) => { const o = i === 0 && j === 0 ? 0 : 0.42; return [(i + (j & 1 ? 0.5 : 0)) * PA + o * 2 * (azar(i * 7.1 + j * 13.7 + 400) - 0.5), j * PA * 0.866 + o * 2 * (azar(i * 3.3 + j * 5.9 + 800) - 0.5)]; };
const pozo = (x: number, z: number) => { let m = 9; const j0 = Math.round(z / (PA * 0.866)); for (let j = j0 - 1; j <= j0 + 1; j++) { const of = j & 1 ? 0.5 : 0, i0 = Math.round(x / PA - of); for (let i = i0 - 1; i <= i0 + 1; i++) { const o = i === 0 && j === 0 ? 0 : 0.42, px = (i + of) * PA + o * 2 * (azar(i * 7.1 + j * 13.7 + 400) - 0.5), pz = j * PA * 0.866 + o * 2 * (azar(i * 3.3 + j * 5.9 + 800) - 0.5); m = Math.min(m, Math.hypot(x - px, z - pz)); } } return m; };
const alto = (x: number, z: number, d = pozo(x, z)) => (0.16 + 1.5 * suave(Math.abs(x), 6, 13) + 0.9 * suave(-z, 15, 22)) * Math.sin(x * 0.42 + 1.4 * Math.sin(z * 0.2 + 0.5) + z * 0.1) - 2.7 * Math.exp(-((d / 0.62) ** 2.4)) + 0.2 * Math.exp(-(((d - 1.05) / 0.36) ** 2));
const UL = V(0.3, 0, -10.6), CRA = 'float cra(vec2 p){ vec2 d=p-vec2(.3,-10.6); float r=length(d)+.42*(rn(vec3(p*1.3,2.))-.5); return smoothstep(2.5,1.3,r); }';
const UP = {uU: {value: 0}, uT: {value: 0}, uM: {value: 9}, uMf: {value: 0}};
const MatPared: React.FC = () => {
  const m = useMemo(() => {
    const q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.25});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, UP);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vU; uniform float uU; ${RUIDO} ${CRA}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vU=cra(position.xz)*uU; objectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),smoothstep(0.,.6,vU)));').replace('#include <begin_vertex>', '#include <begin_vertex>\n vO=position; transformed.y=mix(transformed.y,-1.15+.22*fb(position*2.),vU);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vU; uniform float uT,uM,uMf; ${RUIDO}
          vec2 vor(vec2 p){ vec2 g=floor(p),f=fract(p); float a=9.,b=9.; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 o=vec2(i,j); vec2 c=o+.5+.42*(vec2(h31(vec3(g+o,1.)),h31(vec3(g+o,5.)))-.5)*2.-f; float d=dot(c,c); if(d<a){b=a;a=d;}else if(d<b)b=d; } return sqrt(vec2(a,b)); }
          float rel(vec2 p){ vec2 v=vor(p*4.2); return smoothstep(0.,.45,v.y-v.x)*.75-.25*v.x; }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { float e=.02,cer=clamp(9./length(vViewPosition),.25,1.); float a=rel(vO.xz); vec3 gr=vec3(rel(vO.xz+vec2(e,0.))-a,0.,rel(vO.xz+vec2(0.,e))-a)/e*.16*cer*(1.-vU); vec3 q=vO*5.; float fa=fb(q); gr+=vU*vec3(fb(q+vec3(.3,0,0))-fa,0.,fb(q+vec3(0,0,.3))-fa)/.3*.9; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-gv+normal*dot(gv,normal)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { vec2 v=vor(vO.xz*4.2); diffuseColor.rgb*=.62+.5*smoothstep(.02,.35,v.y-v.x); diffuseColor.rgb*=.85+.35*fb(vO*1.1); float ve=smoothstep(.10,.0,abs(fb(vec3(vO.xz*1.6,3.))-.5)); vec3 ro=mix(vec3(.30,.015,.012),vec3(.62,.09,.05),fb(vO*4.)); ro=mix(ro,vec3(.86,.70,.42),smoothstep(.55,.72,fb(vec3(vO.xz*2.3,8.)))*.75); ro=mix(ro,vec3(.35,.0,.01),ve*.6); diffuseColor.rgb=mix(diffuseColor.rgb,ro,smoothstep(.12,.55,vU)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.16,.08),.7*smoothstep(.0,.12,vU)*smoothstep(.55,.12,vU)); }`)
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.6); outgoingLight+=vec3(1.,.52,.38)*fr*.35; { float dz=vO.z-uM+.5*sin(vO.x*1.3+uT); outgoingLight+=vec3(.25,.75,1.)*(exp(-dz*dz*3.)*.9+step(0.,dz)*(fr*.8+.05))*uMf; } outgoingLight+=vec3(.75,.80,.08)*(1.-vU)*smoothstep(-.9,-2.6,vO.y)*(.35+.25*sin(uT*3.+vO.x));\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'paredE'; return q;
  }, []);
  return <primitive object={m} attach="material" />;
};
const paredG = () => unaVez('paredEst', () => {
  const n = 440, A = 58, P = new Float32Array((n + 1) ** 2 * 3), K2 = new Float32Array((n + 1) ** 2 * 3), X = new Uint32Array(n * n * 6), a = C('#b8483c'), b = C('#2a0405'), c = C('#d0604c'), q = new THREE.Color(); let w = 0;
  // más detalle cerca del centro
  const s = (u: number) => { const v = u * 2 - 1; return (0.42 * v + 0.58 * v * v * v) * A * 0.5; };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = (j * (n + 1) + i) * 3, x = s(i / n), z = -5 + s(j / n), d = pozo(x, z), y = alto(x, z, d); P[k] = x; P[k + 1] = y; P[k + 2] = z; q.copy(a).lerp(c, suave(Math.abs(d - 1.05), 0.45, 0)).lerp(b, suave(d, 0.85, 0.25)); K2[k] = q.r; K2[k + 1] = q.g; K2[k + 2] = q.b; if (i < n && j < n) { const m = j * (n + 1) + i; X.set([m, m + n + 1, m + 1, m + 1, m + n + 1, m + n + 2], w); w += 6; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K2, 3)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.computeVertexNormals(); return g;
});
type Cel = {x: number; y: number; z: number; r: [number, number, number]; d: number; h: number; u: number};
const celulas = () => unaVez('celE', () => { const L: Cel[] = [], S = 0.235, eu = new THREE.Euler(), qq = new THREE.Quaternion(); for (let j = 0; j < 100; j++) for (let i = -21; i <= 21; i++) { const h = azar(i * 7.7 + j * 3.1), x = (i + (j & 1 ? 0.5 : 0)) * S + 0.05 * (h - 0.5), z = 4.2 - j * S * 0.866 + 0.05 * (azar(i * 1.7 + j * 9.1) - 0.5), d = pozo(x, z), y = alto(x, z, d), e = 0.05, n = V(-(alto(x + e, z) - y) / e, 1, -(alto(x, z + e) - y) / e).normalize(); if (d < 1.02) continue; qq.setFromUnitVectors(V(0, 1, 0), n); eu.setFromQuaternion(qq); L.push({x, y, z, r: [eu.x, eu.y, eu.z], d, h, u: Math.hypot(x - UL.x, z - UL.z)}); }
  for (let j = -6; j <= 2; j++) for (let i = -2; i <= 2; i++) { const [px, pz] = centro(i, j); let r = 1.0; while (r > 0.1) { const m = Math.max(5, Math.round((6.283 * r) / 0.21)), y0 = alto(px + r, pz), pend = Math.abs((alto(px + r + 0.03, pz) - y0) / 0.03); for (let k = 0; k < m; k++) { const h = azar(k * 3.7 + r * 91 + i * 7 + j * 13), a = ((k + 0.5 * (Math.round(r * 40) & 1) + 0.2 * h) / m) * 6.283, x = px + r * Math.cos(a), z = pz + r * Math.sin(a), d = r, y = alto(x, z), n = V(Math.cos(a) * -Math.min(3, pend), 1, Math.sin(a) * -Math.min(3, pend)).normalize(); qq.setFromUnitVectors(V(0, 1, 0), n); eu.setFromQuaternion(qq); L.push({x, y, z, r: [eu.x, eu.y, eu.z], d, h, u: Math.hypot(x - UL.x, z - UL.z)}); } r -= 0.19 / Math.sqrt(1 + pend * pend); } }
  return L; });
const domo = () => unaVez('domoE', () => pintar(new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), (v, c) => { v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 9) * Math.sin(v.z * 8 + 1)); c.set('#7a2420').lerp(C('#ffffff'), suave(v.y, -0.2, 0.75)); }));
const MatCel: React.FC<{op?: number; oro?: string}> = ({op = 1, oro = '#ffd070'}) => {
  const m = useMemo(() => { const u = {uG: {value: new THREE.Color(oro)}}, q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.2, transparent: op < 1, opacity: op});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, UP);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vW; varying float vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vW=(instanceMatrix*vec4(position,1.)).xyz; vS=fract(sin(dot(floor(vec3(instanceMatrix[3]).xz*20.+.5),vec2(12.9898,78.233)))*43758.5453);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vW; varying float vS; uniform vec3 uG; uniform float uT,uM,uMf; ${RUIDO}`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*7.+vS*50.; float a=fb(q); vec3 gr=vec3(fb(q+vec3(.35,0,0))-a,fb(q+vec3(0,.35,0))-a,fb(q+vec3(0,0,.35))-a)/.35*.45; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-gv+normal*dot(gv,normal)); }')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.78+.42*fb(vO*3.+vS*30.); { float nu=smoothstep(.42,.30,length(vO.xz-vec2(.12,-.1)*sin(vS*20.))); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.38,.55),nu*.55*step(.2,vO.y)); }')
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.2); outgoingLight+=(diffuseColor.rgb*.9+uG*.14)*fr*1.1; { float dz=vW.z-uM+.5*sin(vW.x*1.3+uT); outgoingLight+=vec3(.25,.75,1.)*(exp(-dz*dz*3.)*.9+step(0.,dz)*(fr*.8+.05))*uMf; }\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'celEst'; return q; }, [op < 1, oro]);
  return <primitive object={m} attach="material" />;
};
// frontera entre el moco (abajo) y el ácido (arriba)
const TECHO = 2.35;
const MatTecho: React.FC<{t: number; hoyo: number; op: number}> = ({t, hoyo, op}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: {uT: {value: 0}, uH: {value: 0}, uO: {value: 1}},
    vertexShader: `uniform float uT,uH; varying vec3 w; varying float vD; ${RUIDO}
      float alt(vec2 p){ float r=length(p-vec2(.3,-10.6)); return .20*sin(p.x*.9+uT*.7+1.5*sin(p.y*.5))+.14*sin(p.y*1.3-uT*.9)+.22*(rn(vec3(p*.8,uT*.35))-.5)-uH*3.15*exp(-pow(r/1.75,3.)); }
      varying vec3 vN; void main(){ vec4 p=modelMatrix*vec4(position,1.); float e=.06,a=alt(p.xz); vN=normalize(vec3(a-alt(p.xz+vec2(e,0.)),e,a-alt(p.xz+vec2(0.,e)))); vD=uH*exp(-pow(length(p.xz-vec2(.3,-10.6))/1.75,3.)); p.y+=a; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `uniform float uT,uO; varying vec3 w,vN; varying float vD; ${RUIDO}
      void main(){ vec3 V=normalize(cameraPosition-w),N=normalize(vN); if(dot(N,V)<0.) N=-N; float a=abs(dot(N,V)),f=pow(1.-a,2.2); vec3 q=vec3(w.xz*1.1,uT*.25); float n=fb(q+1.4*fb(q*1.7)); float ca=pow(1.-abs(2.*fb(vec3(w.xz*1.7+n,uT*.5))-1.),7.);
        vec3 c=mix(vec3(.07,.10,.0),vec3(.52,.54,.01),smoothstep(.25,.85,n)); c+=vec3(.80,.74,.10)*ca*.20; c+=vec3(.35,.75,.80)*f*.45; float s=pow(max(dot(reflect(-V,N),normalize(vec3(.3,-.5,-.7))),0.),30.); c+=vec3(1.)*s*.35;
        float d=length(cameraPosition-w); c=mix(c,vec3(.05,.13,.15),smoothstep(4.,17.,d)*.85); gl_FragColor=vec4(pow(c,vec3(1./1.35)),uO*mix(.97,.05,smoothstep(.08,.42,vD))); }`}), []);
  const u = m.uniforms; u.uT.value = t; u.uH.value = hoyo; u.uO.value = op; return <primitive object={m} attach="material" />;
};
// gota de líquido: transparente, con borde y reflejo
const GotaMat: React.FC = () => { const m = useMemo(() => { const q = new THREE.MeshPhysicalMaterial({roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, depthWrite: false}); q.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float a0=clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),fr=pow(1.-a0,2.); outgoingLight=outgoingLight*.55+diffuseColor.rgb*(fr*1.1+.10); diffuseColor.a=.30+.65*fr;\n#include <opaque_fragment>'); }; q.customProgramCacheKey = () => 'gotaM'; return q; }, []); return <primitive object={m} attach="material" />; };
const vieja = () => unaVez('viejaE', () => pintar(new THREE.SphereGeometry(1, 18, 14), (v, c) => { v.y *= 0.62 + 0.14 * Math.sin(v.x * 5); v.multiplyScalar(1 + 0.10 * Math.sin(v.x * 7) * Math.sin(v.z * 6 + 1)); c.set('#ffffff'); }));
const pylori = () => unaVez('pylori', () => pintar(barrido(curva(Array.from({length: 22}, (_, i) => { const u = i / 21, a = u * 9.5; return [0.075 * Math.cos(a), 0.075 * Math.sin(a), (u - 0.5) * 0.95]; })), (u) => 0.075 * Math.sqrt(Math.max(0.02, 1 - Math.abs(2 * u - 1) ** 5)), 90, 18), (v, c) => { c.set('#1f6a78').lerp(C('#8fe0d0'), 0.5 + 3 * v.y); }));
const flagelo = (i: number) => unaVez('flag' + i, () => new THREE.TubeGeometry(curva(Array.from({length: 26}, (_, k) => { const u = k / 25, a = u * 13 + i * 1.6; return [0.05 * Math.cos(i * 1.6) + 0.07 * u * Math.cos(a), 0.05 * Math.sin(i * 1.6) + 0.07 * u * Math.sin(a), 0.44 + 0.75 * u]; })), 70, 0.006, 6));
const PC: K[] = [
  [10.9, [2.2, 12.5, 12], [0, 0, -4], 56], [12.6, [1.1, 8.0, 7.6], [0, 0, -1.6], 56], [14.2, [0.3, 3.9, 3.2], [0, -0.4, -0.1], 56], [15.3, [0.05, 1.3, 0.95], [0, -1.6, -0.05], 60], [16.1, [0, -0.3, 0.32], [0, -3.2, 0], 62],
  [18.3, [-0.7, 1.0, 5.2], [0.1, 1.15, -2], 62], [20.2, [-1.0, 1.35, 4.2], [0.7, 1.75, -1.5], 62], [21.9, [0.4, 1.5, 3.2], [-0.2, 0.55, -1.5], 62], [23.4, [0.95, 1.0, 1.9], [-0.5, 1.25, -2.8], 62], [25.0, [0.35, 1.35, 0.2], [0.2, -0.1, -3.4], 60], [27.8, [0.35, 1.25, -1.8], [0.1, -0.05, -5.6], 60], [29.6, [0.0, 1.3, -3.5], [0.2, 0.9, -8.6], 60], [31.8, [-0.4, 1.45, -5.0], [0.3, 0.5, -10.4], 60], [33.8, [-0.35, 1.8, -6.6], [0.3, -0.75, -10.4], 60], [36.4, [0.0, 1.7, -7.7], [0.3, -1.1, -10.6], 60],
];
const Pared: React.FC<{t: number}> = ({t}) => {
  const q = camaraEn(PC, t), abajo = t > 17, ul = paso(t, 32.0, 34.6), hoyo = 0.35 * paso(t, 30.6, 32.0) + 0.65 * paso(t, 31.8, 33.6), L = celulas(), nv = (c: Cel) => 24.9 + 0.55 * Math.min(2.2, c.d) + 1.6 * c.h + 0.10 * Math.max(0, 1 - c.z); UP.uU.value = ul; UP.uT.value = t; UP.uM.value = 4.6 - 13 * clamp((t - 20.9) / 3.4); UP.uMf.value = abajo ? sube(t, 20.6, 21, 24.2, 25.4) : 0;
  const viva = (c: Cel) => { const r0 = 2.35 + 0.3 * (azar(c.h * 91) - 0.5); return c.u < r0 ? 1 - paso(t, 31.7 + 0.75 * c.u + 0.5 * c.h, 32.3 + 0.75 * c.u + 0.5 * c.h) : 1; }, rn = (c: Cel) => c.z < 1.6 && c.z > -8, neb = abajo ? '#24424c' : '#1a0806';
  const pal = ['#d9705c', '#cc5c4c', '#e2826a', '#c8604e'];
  return <Lienzo amb={0.28}>
    <Niebla color={neb} d={abajo ? 0.075 : 0.032} /><Ojo q={q} t={t} near={0.02} />
    <ambientLight intensity={abajo ? 0.22 : 0.15} color="#ffe6d8" /><directionalLight position={[-5, 9, 4]} intensity={abajo ? 0.9 : 1.5} color={abajo ? '#e8f88a' : '#fff2de'} /><pointLight position={[q[0] - 0.7, q[1] + 0.5, q[2] + 0.3]} intensity={abajo ? 1.9 : 7} color="#fff0e2" /><pointLight position={[2.5, 1.7, q[2] - 5]} intensity={abajo ? 8 : 0} color="#d8ff5a" />{abajo ? <pointLight position={[UL.x, 0.8, UL.z + 0.6]} intensity={9 * ul} color="#ff7a4a" /> : <directionalLight position={[8, 3, -8]} intensity={1.6} color="#ff9a5a" />}
    <mesh geometry={paredG()}><MatPared /></mesh>
    <Instancias geo={domo()} n={L.length} f={(i) => { const c = L[i], ok = viva(c), lib = paso(Math.hypot(c.x - q[0], c.y - q[1], c.z - q[2]), 0.45, 0.8); let s = 1, col = C(pal[Math.floor(c.h * 399) % 4]); if (abajo && rn(c)) { const a = nv(c); col = col.lerp(C('#8a5a48'), 0.6 * paso(t, a - 1.6, a - 0.3) * (t < a ? 1 : 0)); if (t >= a) { s = 0.15 + 0.85 * paso(t, a, a + 0.7); col = C('#ffb48c').lerp(col, paso(t, a + 0.7, a + 2.4)); } } if (c.y < -0.3) col.lerp(C('#3a0508'), 0.85 * suave(-c.y, 0.3, 2.2)); if (ok < 1) col.lerp(C('#4a120c'), 1 - ok); const w = 0.138 * s * (0.25 + 0.75 * ok) * lib + 1e-5; return {p: [c.x, c.y - 0.035 - 0.25 * (1 - ok) - (ok < 0.02 ? 9 : 0), c.z], r: c.r, s: [w, w * (0.95 + 0.25 * c.h), w], c: col}; }}><MatCel /></Instancias>
    {/* ácido que brota de los pocitos */}
    {!abajo && <Puntos n={2400} tam={0.2} op={sube(t, 11.4, 12.4)} color="#e8f03a" f={(i) => { const j = Math.floor(azar(i) * 9) - 4, k = Math.floor(azar(i + 50) * 9) - 5, o = k === 0 && j === 0 ? 0 : 0.42, of = j & 1 ? 0.5 : 0, u = mod1(azar(i + 100) + t * 0.33), a = azar(i + 150) * 6.283 + u * 3, r = 0.12 + 0.55 * u * u + 0.1 * azar(i + 170); return [(k + of) * PA + o * 2 * (azar(k * 7.1 + j * 13.7 + 400) - 0.5) + r * Math.cos(a), -2 + 4.6 * u, j * PA * 0.866 + o * 2 * (azar(k * 3.3 + j * 5.9 + 800) - 0.5) + r * Math.sin(a)]; }} brillo={(i) => (0.35 + 0.65 * azar(i + 5)) * Math.sin(Math.PI * mod1(azar(i + 100) + t * 0.33))} />}
    {abajo && <>
      <mesh position={[0, TECHO, -8]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}><planeGeometry args={[44, 44, 260, 260]} /><MatTecho t={t} hoyo={hoyo} op={1} /></mesh>
      {/* gotas de ácido que intentan bajar y se apagan en el moco */}
      <Instancias geo={unaVez('gotaE', () => new THREE.SphereGeometry(1, 20, 14))} n={170} f={(i) => { const u = mod1(azar(i) + t * (0.2 + 0.12 * azar(i + 7))), x = (azar(i + 11) - 0.5) * 9, z = q[2] - 0.8 - 11 * azar(i + 13), y = TECHO - 0.05 - 1.35 * u ** 0.8, s = (0.05 + 0.09 * azar(i + 17)) * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7 * paso(Math.hypot(x - q[0], y - q[1], z - q[2]), 0.8, 1.6); return {p: [x + 0.05 * Math.sin(t + i), y, z], s: [s, s * (1 + 0.5 * (1 - u)), s].map((v) => v + 1e-5) as [number, number, number], c: C('#e6ee20').lerp(C('#bfe8ff'), suave(u, 0.25, 0.75))}; }}><GotaMat /></Instancias>
      {/* gotas grandes: caen, chocan con el moco y se apagan en burbujas */}
      {t < 25.5 && (() => { const N = 16, gota = (i: number) => { const T = 2.3, k = (t - 18.9) / T + i / N, c = Math.floor(k), u = k - c, h = i * 5.7 + c * 13.1; const e = camaraEn(PC, Math.max(19, 18.9 + (c + 0.55 - i / N) * T)), dz = 1.7 + 2.6 * azar(h + 3), dir = (e[3] - e[0]) / (e[2] - e[5]); return {u, x: e[0] + dir * dz + (azar(h) - 0.5) * 0.85 * dz, z: e[2] - dz, s: 0.11 + 0.10 * azar(h + 7), op: sube(t, 19, 19.5, 24.4, 25.4)}; }, y = (u: number) => TECHO + 0.1 - 1.25 * Math.min(1, u / 0.55) ** 1.5; return <>
        <Instancias geo={unaVez('gotaH', () => new THREE.SphereGeometry(1, 28, 20))} n={N} f={(i) => { const g = gota(i), v = g.u < 0.55 ? 1 : Math.max(0, 1 - (g.u - 0.55) / 0.08), s = g.s * v * g.op * paso(g.u, 0, 0.12) * paso(q[2] - g.z, 0.8, 1.4) + 1e-5; return {p: [g.x, y(g.u), g.z], s: [s, s * (1.35 - 0.5 * paso(g.u, 0.4, 0.55)), s], c: C('#f0f21a').lerp(C('#9fe4ff'), paso(g.u, 0.42, 0.58))}; }}><GotaMat /></Instancias>
        <Instancias geo={unaVez('burH', () => new THREE.SphereGeometry(1, 14, 10))} n={N * 22} f={(j) => { const g = gota(j % N), k = clamp((g.u - 0.54) / 0.46), a = azar(j * 1.9) * 6.283, e = (azar(j + 77) - 0.3) * 2, r = (0.12 + 0.5 * azar(j + 31)) * (1 - (1 - k) ** 3), s = k > 0 ? (0.014 + 0.03 * azar(j + 5)) * Math.sin(Math.PI * k ** 0.6) * g.op * paso(q[2] - g.z, 0.8, 1.4) + 1e-5 : 1e-5; return {p: [g.x + r * Math.cos(a), y(0.55) + 0.35 * r * e + 0.22 * k * k, g.z + r * Math.sin(a)], s}; }}><Vid c="#8fdcff" f={0.75} pot={1.9} base={0.05} /></Instancias>
        <Puntos n={N} tam={0.95} color="#8fe6ff" op={0.6} f={(i) => { const g = gota(i); return [g.x, y(0.55), g.z]; }} brillo={(i) => { const g = gota(i); return q[2] - g.z < 1.0 ? 0 : g.op * Math.exp(-(((g.u - 0.57) / 0.035) ** 2)); }} /></>; })()}
      {/* hebras y brillo del moco */}
      {Array.from({length: 26}, (_, i) => { const x = (azar(i + 5) - 0.5) * 8, z = 2 - i * 0.72, y = 0.75 + 0.9 * azar(i + 9); return z > q[2] - 2.6 ? null : <mesh key={i} position={[0, 0.04 * Math.sin(t * 0.8 + i), 0]} renderOrder={6} geometry={unaVez('hebra' + i, () => new THREE.TubeGeometry(curva([[x - 3, y + 0.3, z], [x - 1.2, y - 0.1, z - 0.4], [x + 0.6, y + 0.12, z + 0.2], [x + 3, y + 0.4 * azar(i), z - 0.3]]), 60, 0.008 + 0.016 * azar(i + 31), 8))}><Vid c="#cfe9ff" f={0.2 * (1 - 0.8 * hoyo) * paso(q[2] - z, 2.6, 4.2)} pot={1.7} base={0.02} /></mesh>; })}
      <Puntos n={520} tam={0.05} op={0.55} color="#d8efff" f={(i) => [(azar(i) - 0.5) * 8 + 0.1 * Math.sin(t * 0.5 + i), 0.15 + 1.8 * azar(i + 3), q[2] - 9 * mod1(azar(i + 7) + t * 0.01)]} brillo={(i) => 0.2 + 0.8 * azar(i + 5) ** 2} />
      {/* células viejas que se sueltan */}
      {t > 24.6 && t < 32 && <Instancias geo={vieja()} n={L.length} f={(i) => { const c = L[i], a = nv(c), k = t - a; if (!rn(c) || k <= 0 || k > 2.2) return {p: [0, -50, 0], s: 1e-5}; const s = 0.115 * (1 - paso(k, 0.7, 2.2)) * paso(Math.hypot(c.x - q[0], c.y + 0.62 * k - q[1], c.z - q[2]), 0.9, 1.7) + 1e-5; return {p: [c.x + 0.25 * k * (c.h - 0.5), c.y + 0.05 + 0.62 * k, c.z + 0.2 * k * (azar(c.h * 50) - 0.5)], r: [c.r[0] + k * (c.h - 0.5) * 3, c.h * 6, c.r[2] + k * (azar(c.h * 33) - 0.5) * 3], s: [s, s * 0.8, s], c: C('#c98a72').lerp(C('#8a6a5c'), clamp(k / 2))}; }}><MatCel /></Instancias>}
      {/* bacterias */}
      {t > 28.4 && Array.from({length: 17}, (_, i) => { const k = t - 28.6 - 0.12 * i, a = azar(i + 3) * 6.283, r = 1.0 + 1.7 * azar(i + 8), dest = V(UL.x + r * Math.cos(a), 0.35 + 1.0 * azar(i + 21), UL.z + 1.8 + r * Math.sin(a)), ini = V((azar(i + 31) - 0.5) * 7, 1.7, -4.5 - 1.5 * azar(i + 33)), u = 1 - Math.exp(-Math.max(0, k) * 0.62), p = ini.clone().lerp(dest, u); p.x += 0.35 * Math.sin(t * 1.1 + i * 2) * (1 - 0.5 * u); p.y += 0.16 * Math.sin(t * 1.7 + i); const dir = dest.clone().sub(ini); dir.x += 1.2 * Math.cos(t * 1.1 + i * 2); dir.y += 0.5 * Math.cos(t * 1.7 + i); const qu = new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), dir.normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -t * 7 - i)), s = 0.62 * paso(k, 0, 0.6) * paso(p.distanceTo(V(q[0], q[1], q[2])), 1.5, 2.3); return s < 0.01 ? null : <group key={i} position={p} quaternion={qu} scale={s}><mesh geometry={pylori()}><MatCarne bulto={0.35} poro={22} brillo={0.9} borde="#9fffe8" bf={0.6} emis="#0a4a50" ei={0.4} /></mesh>{[0, 1, 2, 3].map((f) => <mesh key={f} geometry={flagelo(f)}><meshStandardMaterial color="#a8e8dc" emissive="#4aa89a" emissiveIntensity={0.4} /></mesh>)}</group>; })}
      {/* ácido que entra en la herida */}
      {hoyo > 0.3 && <Puntos n={420} tam={0.09} op={paso(t, 31.6, 33)} color="#f2f04a" f={(i) => { const u = mod1(azar(i) + t * 0.4), a = azar(i + 3) * 6.283 + u * 2, r = (1.5 - 0.5 * u) * Math.sqrt(azar(i + 5)); return [UL.x + r * Math.cos(a), 2.0 - 3.0 * u * hoyo, UL.z + r * Math.sin(a)]; }} brillo={(i) => 0.3 + 0.7 * azar(i + 9)} />}
    </>}
  </Lienzo>;
};

// ---------- dentro de un pocito: las células que bombean el ácido ----------
type Gl = {p: THREE.Vector3; n: THREE.Vector3; r: [number, number, number]; tipo: number; h: number; s: number};
const radioG = (z: number, a: number) => 1.45 + 0.16 * Math.sin(z * 0.8 + a) + 0.12 * Math.sin(a * 3 + z * 0.5), ejeG = (z: number) => V(0.55 * Math.sin(z * 0.23), 0.4 * Math.sin(z * 0.19 + 1) - 0.34, z);
const glandula = () => unaVez('glandE', () => { const L: Gl[] = [], eu = new THREE.Euler(), qq = new THREE.Quaternion(); for (let j = 0; j < 62; j++) for (let i = 0; i < 17; i++) { const h = azar(i * 5.3 + j * 11.9), a = ((i + (j & 1 ? 0.5 : 0) + 0.25 * (h - 0.5)) / 17) * 6.283, z = 4 - j * 0.46, e = ejeG(z), dir = V(Math.cos(a), Math.sin(a), 0), tipo = azar(i * 3.1 + j * 7.7 + 60) < 0.23 ? 1 : azar(i * 9.1 + j * 2.7) < 0.35 ? 2 : 0; qq.setFromUnitVectors(V(0, 1, 0), dir.clone().negate()); eu.setFromQuaternion(qq); L.push({p: e.addScaledVector(dir, radioG(z, a) + (tipo === 1 ? 0.02 : 0.08)), n: dir.negate(), r: [eu.x, eu.y, eu.z], tipo, h, s: tipo === 1 ? 0.42 : 0.29}); } return L; });
const parietal = () => unaVez('parE', () => { const g = new THREE.SphereGeometry(1, 40, 28); return pintar(g, (v, c) => { const y = v.y, ap = Math.exp(-(((Math.hypot(v.x, v.z)) / 0.3) ** 2)) * (y > 0 ? 1 : 0); v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 11) * Math.sin(v.z * 10) - 0.30 * ap); v.x *= 1 - 0.22 * y; v.z *= 1 - 0.22 * y; c.set('#8a1c40').lerp(C('#d85a78'), clamp(0.5 + 0.5 * y)).lerp(C('#f4ff5a'), ap); }); });
const MatPar: React.FC<{t: number}> = ({t}) => {
  const m = useMemo(() => { const u = {uT: {value: 0}}, q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.2});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vS; uniform float uT;').replace('#include <begin_vertex>', 'vO=position; vS=fract(sin(dot(vec3(instanceMatrix[3]),vec3(12.9898,78.233,37.7)))*43758.5453); float pu=pow(.5+.5*sin(uT*3.4+vS*6.283),3.); vec3 transformed=position*(1.+.09*pu*vec3(-.6,1.,-.6));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying float vS; uniform float uT; ${RUIDO}`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*8.+vS*50.; float a=fb(q); vec3 gr=vec3(fb(q+vec3(.35,0,0))-a,fb(q+vec3(0,.35,0))-a,fb(q+vec3(0,0,.35))-a)/.35*.5; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-gv+normal*dot(gv,normal)); }')
        .replace('#include <opaque_fragment>', 'float pu=pow(.5+.5*sin(uT*3.4+vS*6.283),3.),ap=smoothstep(.42,.05,length(vO.xz))*step(0.,vO.y),ca=smoothstep(.09,.0,abs(fb(vO*3.2+vS*9.)-.5))*smoothstep(-.3,.6,vO.y); float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.2); outgoingLight*=.8+.4*fb(vO*5.+vS*20.); outgoingLight+=vec3(1.,.5,.6)*fr*.5+vec3(.95,1.,.15)*(ap*(.25+1.1*pu)+ca*(.04+.32*pu));\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'parietal'; return Object.assign(q, {u}); }, []);
  m.u.uT.value = t; return <primitive object={m} attach="material" />;
};
const Glandula: React.FC<{t: number}> = ({t}) => {
  const z = 3.2 - (t - 15.2) * 2.3, e = ejeG(z), f = ejeG(z - 4), q = [e.x, e.y, e.z, f.x, f.y, f.z, 64], L = glandula(), P = unaVez('soloPar', () => L.filter((c) => c.tipo === 1)), O = unaVez('noPar', () => L.filter((c) => c.tipo !== 1));
  return <Lienzo amb={0.24}>
    <Niebla color="#1c050a" d={0.13} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.12} color="#ffd8d0" /><pointLight position={[e.x + 0.3, e.y + 0.6, z + 0.2]} intensity={2.4} color="#fff0e2" /><pointLight position={[f.x, f.y, z - 3.4]} intensity={5} color="#e8f04a" /><pointLight position={[f.x, f.y, z - 8]} intensity={16} color="#ff8a4a" />
    <mesh geometry={unaVez('funda', () => pintar(barrido(curva(Array.from({length: 24}, (_, i) => ejeG(6 - i * 1.4).toArray())), () => 1.75, 160, 48), (_, c) => { c.set('#7a2a30'); }))}><MatCarne dentro bulto={0.6} poro={5} brillo={0.6} /></mesh>
    <Instancias geo={domo()} n={O.length} f={(i) => { const c = O[i]; return {p: c.p.toArray() as [number, number, number], r: c.r, s: [c.s, c.s * 1.15, c.s], c: c.tipo === 2 ? ['#5a48b0', '#6a50b8'][i % 2] : ['#d07058', '#d88468', '#c46250'][i % 3]}; }}><MatCel /></Instancias>
    <Instancias geo={parietal()} n={P.length} f={(i) => { const c = P[i]; return {p: c.p.toArray() as [number, number, number], r: c.r, s: c.s}; }}><MatPar t={t} /></Instancias>
    {/* chorros de ácido: salen de la boca de cada célula y corren hacia la salida */}
    <Puntos n={2600} tam={0.085} color="#eef23c" f={(i) => { const c = P[(i * 7) % P.length], u = mod1(azar(i) + t * 0.85), r = 0.24 + 0.85 * Math.min(1, u * 1.9) ** 0.7, s = Math.max(0, u - 0.3) * 2.6; return [c.p.x + c.n.x * r + 0.12 * u * (azar(i + 3) - 0.5), c.p.y + c.n.y * r + 0.12 * u * (azar(i + 5) - 0.5), c.p.z + s + 0.1 * u * (azar(i + 7) - 0.5)]; }} brillo={(i) => (0.4 + 0.6 * azar(i + 9)) * (1 - 0.8 * mod1(azar(i) + t * 0.85))} />
  </Lienzo>;
};

// textos en segundos de la voz
const TXT = TIEMPOS.textos as [string, number, number][];
export const ReelEstomago: React.FC = () => {
  LENTE.k = 1.3;
  useFuente();
  const o1 = useMallas(), o2 = useHuesos(), ok = o1 && o2, f = useCurrentFrame(), {fps} = useVideoConfig(), tv = f / fps, t = aDiseno(tv);
  const lab = sube(t, 4.6, 5.5), p1 = paso(t, 10.9, 11.9), gl = paso(t, 15.3, 16.1), p2 = sube(t, 18.4, 19.3, 35.6, 36.6);
  const vi = <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 60%, rgba(0,2,6,.6) 100%)'}} />, azul = 'radial-gradient(ellipse at 50% 46%, #0f3a5c 0%, #072036 50%, #020812 100%)';
  const n = Math.round(37 * paso(t, 6.2, 10.4)), cu = sube(t, 6.2, 6.6, 11.0, 11.4);
  return <AbsoluteFill style={{background: '#02060c'}}>
    {ok && (t < 5.5 || t > 35.6) && <><AbsoluteFill style={{background: azul}} /><Lona><Mundo t={t} /></Lona>{vi}</>}
    {ok && lab > 0.002 && t < 11.9 && <Abre k={lab}><AbsoluteFill style={{background: 'radial-gradient(circle at 22% 24%, rgba(120,190,230,.30) 0%, transparent 26%), radial-gradient(circle at 82% 34%, rgba(255,210,150,.20) 0%, transparent 22%), radial-gradient(circle at 66% 14%, rgba(120,170,220,.22) 0%, transparent 16%), linear-gradient(#14384c 0%, #0b2536 55%, #050f18 100%)'}} /><AbsoluteFill><Lab t={t} /></AbsoluteFill>{vi}</Abre>}
    {ok && p1 > 0.002 && t < 16.1 && <Abre k={p1}><AbsoluteFill style={{background: '#2a1408'}} /><AbsoluteFill><Pared t={t} /></AbsoluteFill>{vi}</Abre>}
    {ok && gl > 0.002 && t < 19.3 && <Abre k={gl}><AbsoluteFill style={{background: '#2a0a12'}} /><AbsoluteFill><Glandula t={t} /></AbsoluteFill>{vi}</Abre>}
    {ok && t > 18.4 && p2 > 0.002 && <Abre k={p2}><AbsoluteFill style={{background: '#24424c'}} /><AbsoluteFill><Pared t={t} /></AbsoluteFill>{vi}</Abre>}
    <AbsoluteFill style={{background: 'linear-gradient(transparent 62%, rgba(0,4,10,.5) 74%, rgba(0,4,10,.35) 100%)'}} />
    {TXT.map(([s, x, y], i) => (tv >= x && tv < y ? <Texto key={s} s={s} t={tv - x} dur={y - x} px={i ? 50 : 66} ya={!i} /> : null))}
    {cu > 0 && <div style={{position: 'absolute', left: 40, right: 40, top: 1400, transform: 'translateY(-50%)', textAlign: 'center', opacity: cu, fontFamily: "'Mont', sans-serif", fontWeight: 900, textShadow: '0 0 6px rgba(0,0,0,.95), 0 3px 16px rgba(0,0,0,.95), 0 0 40px rgba(0,0,0,.7)'}}><div style={{fontSize: 140, color: '#ffd02e', fontVariantNumeric: 'tabular-nums', lineHeight: 1.05}}>{n} %</div><div style={{fontSize: 44, color: '#fff', letterSpacing: '0.04em'}}>DEL ACERO, DESHECHO EN 24 H</div></div>}
  </AbsoluteFill>;
};
