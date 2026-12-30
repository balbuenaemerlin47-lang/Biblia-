// Disco de la columna por dentro (1 unidad = 1 cm): vértebras lumbares, disco con anillo y gelatina, nervios y hernia. x = lado, y = arriba, z = adelante.
import React, {useMemo} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import MAN from './discos.json';
import {azar, clamp, Instancias, paso, unaVez, V} from './Base2';
import {H} from './LagrimalPiezas';
import {RUIDO} from './Piezas';

const vec = (h: string) => `vec3(${H(h).toArray().map((x) => x.toFixed(4)).join(',')})`;
let G: THREE.BufferGeometry | null = null, carga: Promise<void> | null = null;
export const cargarV = () => (carga ??= (async () => { const b = await (await fetch(staticFile('discos/vertebra.bin'))).arrayBuffer(), n = MAN.v, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, n * 12, n * 3), 3)); g.setAttribute('aO', new THREE.BufferAttribute(new Float32Array(b, n * 24, n), 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, n * 28, MAN.i), 1)); G = g; })());
export const useVertebra = () => { const [ok, set] = React.useState(!!G); React.useEffect(() => { if (ok) return; const h = delayRender('vertebra'); cargarV().then(() => { set(true); continueRender(h); }); }, [ok]); return ok; };

// alt = alto del disco · bul = cuánto se abomba · hid = agua en la gelatina · her = hernia · corte = plano x que se quitó
export type ED = {alt: number; bul: number; hid: number; her: number; corte: number; rojo: number; flujo: number; t: number; luz: number};
export const ALTO_V = 2.7;
const usoU = () => ({uH: {value: 1.1}, uB: {value: 0.05}, uW: {value: 1}, uHe: {value: 0}, uCo: {value: 9}, uRo: {value: 0}, uFl: {value: 0}, uT: {value: 0}, uLu: {value: 0}});
type UU = ReturnType<typeof usoU>;
const pon = (u: UU, e: ED) => { u.uH.value = e.alt; u.uB.value = e.bul; u.uW.value = e.hid; u.uHe.value = e.her; u.uCo.value = e.corte; u.uRo.value = e.rojo; u.uFl.value = e.flujo; u.uT.value = e.t; u.uLu.value = e.luz; };
const UNI = 'uniform float uH,uB,uW,uHe,uCo,uRo,uFl,uT,uLu;';
const SDF = `${UNI} ${RUIDO}
float sn(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float rho(vec3 p){ return pow(pow(abs(p.x)/2.35,2.4)+pow(abs(p.z)/(p.z>0.?1.65:1.45),2.4),1./2.4); }
float cp(vec3 q,vec3 a,vec3 b,float r1,float r2){ q.x=abs(q.x); vec3 d=b-a; float t=clamp(dot(q-a,d)/dot(d,d),0.,1.); return length(q-a-d*t)-mix(r1,r2,t); }
float cue(vec3 q){ float w=1.-.10*(1.-min(1.,q.y*q.y/1.8225)); return -sn(-(rho(q)/w-1.)*1.5,-(abs(q.y)-1.35),.16); }
float hueso(vec3 q){ float A=cp(q,vec3(1.2,.42,-1.),vec3(1.25,.36,-2.6),.52,.46); A=sn(A,cp(q,vec3(1.2,.1,-2.7),vec3(0.,-.35,-3.55),.42,.40),.2);
  A=sn(A,cp(q,vec3(1.45,.4,-2.8),vec3(1.55,1.45,-3.),.42,.36),.2); A=sn(A,cp(q,vec3(.95,-.3,-3.2),vec3(1.1,-1.75,-3.4),.38,.36),.2);
  float t=clamp((-q.z-3.3)/2.9,0.,1.); vec3 e=vec3(abs(q.x)-(.20+.12*t*t),abs(q.y+.35+.35*t)-(.62+.18*t),abs(q.z+4.75)-1.45); A=sn(A,length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-.14,.25); return sn(cue(q),A,.18); }
vec3 enV(vec3 p){ float P=2.7+uH; return vec3(p.x,p.y-(floor(p.y/P)+.5)*P,p.z); }
float yd(float y){ float P=2.7+uH; return y-floor(y/P+.5)*P; }
float ce(float y){ return abs(y)<1.5?1.:0.; }
float disco(vec3 p){ float y=yd(p.y),k=2.*y/uH; float r=rho(p)/(1.+uB*(1.-min(1.,k*k))-.02); return max((r-1.)*1.5,abs(y)-uH*.5); }
// la gelatina (y por donde se escapa)
float nuc(vec3 p){ float y=yd(p.y),h=uH*.5; vec3 q=vec3(p.x/1.30,y/(h*.80),(p.z+.12)/(.80+.05*uW)); float d=(pow(pow(abs(q.x),3.)+pow(abs(q.y),3.)+pow(abs(q.z),3.),1./3.)-1.)*.42; return d; }
float fuga(vec3 p){ if(uHe<.004||abs(p.y)>1.5) return 9.; float a=smoothstep(0.,.35,uHe),b=smoothstep(.25,1.,uHe); float zf=mix(-.8,-1.55,a); vec3 q=p; q.y+=.05+.06*sin(p.z*7.)+.05*sin(p.z*17.); vec3 A=vec3(0.,0.,-.7),B=vec3(0.,0.,zf); float t=clamp((q.z-A.z)/(B.z-A.z),0.,1.); float d=length(vec3(q.x*.8,q.y,q.z)-vec3(0.,0.,mix(A.z,B.z,t)))-(.05+.13*a);
  vec3 g=(p-vec3(0.,-.14*b,-1.50-.34*b))/vec3(.62,.60,.44); float gl=(length(g)-b*(.62+.62*fb(vec3(p.x*2.+1.,p.y*2.3,p.z*2.3+4.))+.10*sin(p.y*7.+1.)))*.36; return sn(d,b>.02?gl:9.,.12); }`;

// hueso por fuera, con poros y surcos; se quita lo que pasa del plano de corte
const matHueso = () => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4, side: THREE.DoubleSide});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO; varying float vA; varying vec3 vO,vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vA=aO; vM=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vA; varying vec3 vO,vM; ${UNI} ${RUIDO}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(vM.x>uCo) discard;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n float n1=fb(vO*1.6),n2=fb(vO*7.),po=smoothstep(.36,.24,fb(vO*13.)); vec3 c=mix(${vec('#9c7848')},${vec('#d6bd8e')},smoothstep(.25,.7,n1*.6+n2*.4)); c=mix(c,${vec('#a8584a')},.30*smoothstep(.52,.72,fb(vO*2.4+9.))); c=mix(c,${vec('#6a3a26')},po*.55); c*=mix(.34,1.,vA); diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*7.; float a=fb(q)+.5*fb(q*2.6),e=.25; vec3 gr=vec3(fb(q+vec3(e,0,0))+.5*fb((q+vec3(e,0,0))*2.6)-a,fb(q+vec3(0,e,0))+.5*fb((q+vec3(0,e,0))*2.6)-a,fb(q+vec3(0,0,e))+.5*fb((q+vec3(0,0,e))*2.6)-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.38*(gv-normal*dot(gv,normal))); nonPerturbedNormal=normal; }')
      .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),3.); outgoingLight+=vec3(.25,.55,.85)*fr*.22;\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'huesoD'; return Object.assign(q, {u}); };
export const Vertebras: React.FC<{e: ED; de?: number; a?: number}> = ({e, de = -3, a = 2}) => { const m = useMemo(matHueso, []); pon(m.u, e); return <>{Array.from({length: a - de + 1}, (_, i) => <mesh key={i} geometry={G!} material={m} position={[0, (de + i + 0.5) * (ALTO_V + e.alt), 0]} />)}</>; };

// disco por fuera: fibras cruzadas, como un tejido trenzado
const geoDisco = (h: number, b: number) => { const na = 160, ny = 26, P: number[] = [], I: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= na; i++) { const a = (i / na) * Math.PI * 2, k = (j / ny) * 2 - 1, c = Math.cos(a), s = Math.sin(a), R = 1 / Math.pow(Math.pow(Math.abs(c) / 2.35, 2.4) + Math.pow(Math.abs(s) / (s > 0 ? 1.65 : 1.45), 2.4), 1 / 2.4), r = R * (1 + b * (1 - k * k) - 0.02); P.push(c * r, (k * h) / 2, s * r); if (i < na && j < ny) { const m = j * (na + 1) + i, n = m + na + 1; I.push(m, n, m + 1, m + 1, n, n + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
const matDisco = () => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.4, clearcoat: 0.75, clearcoatRoughness: 0.2, side: THREE.DoubleSide});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vM; ${SDF} float fib(vec3 p){ float a=atan(p.z,p.x)*2.1,y=yd(p.y); float n=.35*fb(p*2.); return .55*sin((a+y*.62+n)*27.)+.45*sin((a-y*.62+n*.8)*27.); }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(vM.x>uCo) discard; if(fuga(vM)<-.02) discard;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n float f=fib(vM),n2=fb(vM*5.); vec3 c=mix(${vec('#8d7354')},${vec('#e6d6b6')},.5+.42*f+.35*(n2-.5)); float bo=smoothstep(uH*.5,uH*.5-.16,abs(yd(vM.y))); c*=mix(.45,1.,bo); c=mix(c,${vec('#ffb347')},uLu*.45); diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float e=.012,a=fib(vM); vec3 gr=vec3(fib(vM+vec3(e,0,0))-a,fib(vM+vec3(0,e,0))-a,fib(vM+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.020*(gv-normal*dot(gv,normal))); nonPerturbedNormal=normal; }')
      .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.2); outgoingLight+=mix(vec3(.3,.6,.9)*.3,vec3(1.,.62,.15)*1.3,uLu)*fr+vec3(1.,.5,.1)*uLu*.10;\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'discoD'; return Object.assign(q, {u}); };
export const Discos: React.FC<{e: ED}> = ({e}) => { const m = useMemo(matDisco, []), g = useMemo(() => geoDisco(e.alt, e.bul), [e.alt, e.bul]); pon(m.u, e); return <>{[-2, -1, 0, 1, 2].map((k) => <mesh key={k} geometry={g} material={m} position={[0, k * (ALTO_V + e.alt), 0]} />)}</>; };

// cara del corte: hueso esponjoso, anillo en capas, gelatina con agua
const CZ = [-7.0, 2.4], CY = [-7.6, 7.6];
const tapaG = () => unaVez('tapaD', () => { const h = 0.036, g = new THREE.PlaneGeometry(CZ[1] - CZ[0], CY[1] - CY[0], Math.round((CZ[1] - CZ[0]) / h), Math.round((CY[1] - CY[0]) / h)); g.rotateY(Math.PI / 2); g.translate(0, 0, (CZ[0] + CZ[1]) / 2); return g; });
const REL = `
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float celda(vec3 p){ vec2 q=p.zy*vec2(6.6,5.2)+.35*vec2(rn(p*2.),rn(p*2.+7.)),i=floor(q),f=fract(q); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)),o=vec2(h2(i+g),h2(i+g+19.)); float d=length(g+o*.85-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return smoothstep(.05,.24,b-a+.10*(rn(p*21.)-.5)); }
float rel(vec3 p){ float dh=hueso(enV(p)),dd=disco(p),dn=nuc(p),df=fuga(p); float z=0.; float gel=min(dn,df);
  if(gel<0.) z=(.10+.20*uW)*(1.-exp(gel*7.))+.03*(fb(p*vec3(1.,5.,5.))-.5);
  else if(dd<0.){ float r=rho(p); z=.009*sin(r*74.+4.*fb(p*2.2))*smoothstep(.0,.06,gel)-.05*smoothstep(.12,.0,gel)+.03*(fb(p*7.)-.5); }
  else if(dh<0.){ float sp=smoothstep(.10,.22,-dh); z=-.085*sp*celda(p); }
  return z; }`;
const matTapa = () => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.38, clearcoat: 0.85, clearcoatRoughness: 0.16, side: THREE.DoubleSide});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${SDF} ${REL}`).replace('#include <begin_vertex>', 'vP=vec3(uCo,position.y,position.z); vec3 transformed=position; transformed.x=uCo+rel(vP);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${SDF} ${REL} float agua=0.;`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float dh=hueso(enV(vP)),dd=disco(vP),df=fuga(vP),dn=nuc(vP); if(min(min(dh,dd),df)>0.) discard; float gel=min(dn,df);')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 p=vP; float n1=fb(p*1.5),n2=fb(p*6.),n3=fb(p*17.); vec3 c;
        if(gel<0.&&(dd<0.||df<0.)){ float pr=1.-exp(gel*5.); float hi=smoothstep(.50,.62,fb(vec3(1.,p.y*5.+1.2*n1,p.z*2.2))); vec3 se=mix(${vec('#b99a62')},${vec('#dcc89a')},n2), ag=mix(${vec('#1f7fb8')},${vec('#7cc9e8')},.15+.6*n2); c=mix(se,ag,.12+.80*uW); c=mix(c,vec3(.93,.97,.96),hi*.30); c*=.72+.40*pr; agua=uW; }
        else if(dd<0.){ float r=rho(p); float la=.5+.5*sin(r*74.+4.*fb(p*2.2)); c=mix(${vec('#a57f5e')},${vec('#ead9b8')},la*.55+.45*n2); c=mix(c,${vec('#d08a78')},.25*smoothstep(.55,.7,n1)); c*=mix(.62,1.,smoothstep(.0,.14,gel)); float ca=smoothstep(.085,.05,uH*.5-abs(yd(p.y))); c=mix(c,${vec('#c4d2d2')},ca*.9); float tz=smoothstep(1.3,.6,abs(p.z+.15)),wy=smoothstep(uH*.28,uH*.42,abs(yd(p.y))); agua=.55*abs(uFl)*tz*wy*smoothstep(.46,.72,fb(vec3(p.z*5.,yd(p.y)*3.*sign(yd(p.y))-uT*1.9*sign(uFl),3.))); c=mix(c,${vec('#1b86d6')},clamp(agua,0.,.8)); if(uHe>0.&&abs(p.y)<1.5&&p.z<-.7) c=mix(c,${vec('#7a1512')},smoothstep(.16,.0,df)*.75); }
        else { float co=smoothstep(.10,.22,-dh); float po=celda(p); vec3 cor=mix(${vec('#d9c49a')},${vec('#f3e6c8')},n2), med=mix(${vec('#6e1512')},${vec('#b8453a')},n3); med=mix(med,${vec('#c98a4a')},.45*smoothstep(.46,.62,n1)); c=mix(cor,mix(${vec('#d9b98c')},med,po),co); float yy=abs(yd(p.y))-uH*.5,av=exp(-yy*yy*1.1)*smoothstep(1.35,.5,abs(p.z+.15)); float w=smoothstep(.44,.58,fb(vec3(p.z*4.5,sign(yd(p.y))*yy*2.6-uT*1.9*sign(uFl),3.))); agua=abs(uFl)*av*co*po*(.12+1.1*w); c=mix(c,${vec('#0a5fb4')},smoothstep(.10,.62,agua)*.96); }
        if(abs(p.y)<1.5&&gel>0.){ float ir=uRo*exp(-pow(length((p-vec3(p.x,-.1,-1.6)).yz)/.75,2.)); c=mix(c,vec3(.70,.05,.03),ir*.45); }
        diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', '{ float e=.012; float a=rel(vP+vec3(0.,e,0.))-rel(vP-vec3(0.,e,0.)),b=rel(vP+vec3(0.,0.,e))-rel(vP-vec3(0.,0.,e)); vec3 N=vec3(1.,-a/(2.*e),-b/(2.*e)); float l=length(N.yz); N.yz*=min(1.,1.6/max(l,1e-3)); float k=fb(vP*9.),d=.03; N.yz-=.10*vec2(fb((vP+vec3(0.,d,0.))*9.)-k,fb((vP+vec3(0.,0.,d))*9.)-k)/d*.4; normal=normalize((viewMatrix*vec4(normalize(N),0.)).xyz); nonPerturbedNormal=normal; }')
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),1.8); if(gel<0.){ outgoingLight+=mix(vec3(.5,.35,.15)*.15,vec3(.20,.62,.95)*(.75*fr+.10),uW)+vec3(.10,.45,.85)*uW*.12; } else if(dd>0.) outgoingLight+=vec3(.05,.42,.95)*smoothstep(.10,.62,agua)*.42; else if(dd<0.) outgoingLight+=vec3(1.,.62,.2)*uLu*(.10+.5*fr);
        #include <opaque_fragment>`); };
  q.customProgramCacheKey = () => 'tapaD'; return Object.assign(q, {u}); };
export const Tapa: React.FC<{e: ED}> = ({e}) => { const m = useMemo(matTapa, []); pon(m.u, e); return e.corte < 2.6 ? <mesh geometry={tapaG()} material={m} /> : null; };

// bulto de la hernia del lado que no se cortó
export const Bulto: React.FC<{e: ED}> = ({e}) => { const b = paso(e.her, 0.25, 1), g = unaVez('bultoD', () => { const q = new THREE.IcosahedronGeometry(1, 24), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(y * 4 + 1) * Math.cos(z * 3) + 0.08 * Math.sin(x * 6 + y * 5); p.setXYZ(i, Math.min(0, x * k) - 0.02, y * k, z * k); } q.computeVertexNormals(); return q; }); return b > 0.02 ? <mesh geometry={g} position={[0, -0.14 * b, -1.5 - 0.34 * b]} scale={[0.6 * b, 0.5 * b, 0.37 * b]}><meshPhysicalMaterial color="#4a9cc0" roughness={0.3} clearcoat={1} emissive="#0f4a6a" emissiveIntensity={0.3} /></mesh> : null; };

// tejido con hebras a lo largo (nervios y pared del canal)
const Hebra: React.FC<{a: string; b: string; rojo?: number; late?: number; f?: number; fondo?: boolean}> = ({a, b, rojo = 0, late = 0, f = 9, fondo}) => { const m = useMemo(() => { const u = {uR: {value: 0}, uL: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.28, side: fondo ? THREE.DoubleSide : THREE.FrontSide});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = '#define USE_UV\n' + s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vW=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying vec2 vW; uniform float uR,uL; ${RUIDO} float he(vec2 w,float y){ float n=rn(vec3(w.y*3.,y*.9,1.))*1.3; return .5+.5*sin(w.y*6.2832*${f.toFixed(1)}+n*5.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n float h=${fondo ? 'fb(vec3(vO.x*4.,vO.y*1.2,vO.z*4.))' : 'he(vW,vO.y)'},n2=fb(vO*6.); vec3 c=mix(${vec(a)},${vec(b)},h*.55+n2*.45); float ve=smoothstep(.07,.0,abs(fb(vec3(vO.x*3.,vO.y*1.6,vO.z*3.+2.))-.5)); c=mix(c,vec3(.50,.06,.05),ve*.45); c=mix(c,vec3(.62,.03,.015)*(.55+.7*h),uR); diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*vec3(9.,2.5,9.); float a=fb(q),e=.3; vec3 gr=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.55*(gv-normal*dot(gv,normal))); nonPerturbedNormal=normal; }')
      .replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.85,.05,.02)*uR*(.18+.35*uL);\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'hebra' + a + f; return Object.assign(q, {u}); }, []); m.u.uR.value = rojo; m.u.uL.value = late; return <primitive object={m} attach="material" />; };
// nervios dentro del canal; la hernia empuja al que tiene al lado
export const Nervios: React.FC<{e: ED}> = ({e}) => {
  const em = paso(e.her, 0.35, 1), late = 0.5 + 0.5 * Math.sin(e.t * 9);
  const L = Array.from({length: 9}, (_, i) => { const he = i === 0, x0 = he ? -0.10 : -0.16 - 0.5 * azar(i + 3), z0 = he ? -1.93 : -2.12 - 0.62 * ((i - 1) / 7), P: THREE.Vector3[] = []; for (let j = 0; j <= 44; j++) { const y = -8 + (16 * j) / 44, em2 = Math.exp(-(((y + 0.14) / 0.72) ** 2)) * em * Math.max(0, 1 - (-1.93 - z0) / 0.85); P.push(V(x0 + 0.05 * Math.sin(y * 0.8 + i * 2), y, z0 + 0.035 * Math.sin(y * 1.1 + i * 1.7 + e.t * 0.6) - 0.46 * em2)); } return {he, g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 150, he ? 0.125 : 0.075 + 0.03 * azar(i + 9), 14)}; });
  const fondo = unaVez('fondoN', () => { const g = new THREE.CylinderGeometry(0.80, 0.80, 16, 40, 1, true, Math.PI, Math.PI); return g; });
  return <><mesh geometry={fondo} position={[0, 0, -2.36]} scale={[1.15, 1, 1]}><Hebra a="#4a1518" b="#8a3a36" fondo /></mesh>
    {L.map(({he, g}, i) => <mesh key={i} geometry={g}><Hebra a={he ? '#b8924a' : '#a88a58'} b={he ? '#f4dc9a' : '#e2cc9c'} f={he ? 7 : 4} rojo={he ? e.rojo * Math.exp(0) : 0} late={late} /></mesh>)}</>;
};

// gotitas de agua: del centro de la gelatina al hueso esponjoso (sale) o al revés (entra); siempre dentro del tejido
export const Agua: React.FC<{e: ED; sale: number; entra: number}> = ({e, sale, entra}) => { const op = Math.max(sale, entra), h = e.alt / 2;
  return op > 0.01 ? <Instancias geo={unaVez('gotD', () => new THREE.IcosahedronGeometry(1, 3))} n={420} f={(i) => { const u0 = (azar(i) + e.t * (0.34 + 0.14 * azar(i + 8))) % 1, u = entra > sale ? 1 - u0 : u0, s = azar(i + 1) > 0.5 ? 1 : -1, z0 = -0.15 + 1.25 * (azar(i + 2) - 0.5), z1 = z0 * 1.5 + 0.16 * Math.sin(u * 9 + i), y = s * (h * 0.2 + u * (h * 0.8 + 1.0)), dentro = paso(u, 0.0, 0.15) * (1 - paso(u, 0.8, 1)); return {p: [e.corte + (Math.abs(y) < h * 0.8 ? 0.27 : 0.03), y, z0 + (z1 - z0) * u], r: [0, 0, 0], s: ((k: number): [number, number, number] => [k * 0.8, k * 3.6, k * 0.8])((0.008 + 0.008 * azar(i + 5)) * dentro * op + 1e-5)}; }}><meshPhysicalMaterial color="#2aa8ff" emissive="#1a8cf0" emissiveIntensity={0.7} roughness={0.1} clearcoat={1} /></Instancias> : null; };
export {clamp};
