// Muela por dentro (1 unidad = 1 mm): esmalte, dentina con tubitos, pulpa con sangre y nervio, encía y hueso. x = a lo largo, y = arriba, z = mejilla.
import React, {useMemo} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import * as THREE from 'three';
import {azar, curva, Instancias, paso, unaVez, V} from './Base2';
import {H} from './LagrimalPiezas';
import MAN from './muela.json';
import {RUIDO} from './Piezas';

export const vec = (h: string) => `vec3(${H(h).toArray().map((x) => x.toFixed(4)).join(',')})`;
type P = 'dientes' | 'encia' | 'boca';
export const GM: Partial<Record<P, THREE.BufferGeometry>> = {}; let vol: THREE.Data3DTexture, tub: THREE.Texture, carga: Promise<void> | null = null, listo = false;
const baja = async (n: string) => (await fetch(staticFile('muela/' + n))).arrayBuffer();
const cargar = () => (carga ??= (async () => {
  await Promise.all((['dientes', 'encia', 'boca'] as P[]).map(async (k) => { const b = await baja(k + '.bin'), n = MAN[k].v, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, n * 12, n * 3), 3)); g.setAttribute('aO', new THREE.BufferAttribute(new Float32Array(b, n * 24, n), 1)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, n * 28, MAN[k].i), 1)); g.computeBoundingSphere(); GM[k] = g; }));
  const [a, c, d] = MAN.vol.n; vol = new THREE.Data3DTexture(new Uint16Array(await baja('vol.bin')), a, c, d); vol.format = THREE.RGBAFormat; vol.type = THREE.HalfFloatType; vol.minFilter = vol.magFilter = THREE.LinearFilter; vol.unpackAlignment = 1; vol.needsUpdate = true;
  tub = await new THREE.TextureLoader().loadAsync(staticFile('muela/tubos.png')); tub.anisotropy = 8; listo = true;
})());
export const useMuela = () => { const [ok, set] = React.useState(listo); React.useEffect(() => { if (ok) return; const h = delayRender('muela'); cargar().then(() => { set(true); continueRender(h); }); }, [ok]); return ok; };

// corte = plano z que se quitó · hueco 0..1 (1 = llega a la pulpa) · rojo = inflamado · jarabe = altura hasta donde bajó el dulce · tubos = resalta la dentina
export type EM = {corte: number; hueco: number; rojo: number; ancho?: number; jarabe: number; tubos: number; esm: number; t: number};
const usoU = () => ({uCo: {value: 99}, uK: {value: 0}, uX: {value: 0}, uR: {value: 0}, uJ: {value: 99}, uD: {value: 0}, uE: {value: 0}, uT: {value: 0}, vol: {value: vol}, tub: {value: tub}});
type UU = ReturnType<typeof usoU>;
const pon = (u: UU, e: EM) => { u.uCo.value = e.corte; u.uK.value = e.hueco; u.uX.value = e.ancho ?? 0; u.uR.value = e.rojo; u.uJ.value = e.jarabe; u.uD.value = e.tubos; u.uE.value = e.esm; u.uT.value = e.t; };
const v3 = (a: number[]) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`;
export const Z0 = 1.3, FI = [-0.95, 4.75, Z0], PU = [-1.98, 1.95, Z0];
const UNI = `uniform float uCo,uK,uX,uR,uJ,uD,uE,uT; ${RUIDO}
float cav(vec3 p){ if(uK<.004) return 9.; vec3 A=${v3(FI)},B=${v3(PU)}; vec3 q=p; q+=(.16+.5*uX)*(vec3(fb(p*2.6),fb(p*2.6+5.),fb(p*2.6+9.))-.5); float d=9.; for(int i=0;i<8;i++){ float u=float(i)/7.*uK; float r=(.24+uX*1.75*(1.-u*.8)+.50*smoothstep(.15,.55,u)-.34*smoothstep(.62,1.,u))*min(1.,.35+(uK-u)*2.4)*min(1.,uK*4.); float e=length(q-mix(A,B,u))-r; float h=clamp(.5+.5*(d-e)/.22,0.,1.); d=mix(d,e,h)-.22*h*(1.-h); } return d; }`;
const RUG = (esc: number, f: number, fz: number) => `{ vec3 q=vO*${esc.toFixed(2)}; float a=fb(q)+.5*fb(q*2.7),e=${f.toFixed(2)}; vec3 gr=vec3(fb(q+vec3(e,0,0))+.5*fb((q+vec3(e,0,0))*2.7)-a,fb(q+vec3(0,e,0))+.5*fb((q+vec3(0,e,0))*2.7)-a,fb(q+vec3(0,0,e))+.5*fb((q+vec3(0,0,e))*2.7)-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-${fz.toFixed(2)}*(gv-normal*dot(gv,normal))); nonPerturbedNormal=normal; }`;

// dientes por fuera: esmalte brillante, algo translúcido; el dulce baja en capa; el hueco se hunde
const matDiente = () => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.07, side: THREE.DoubleSide});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aO; varying float vA; varying vec3 vO; ${UNI}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position; vA=aO;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vA; varying vec3 vO; ${UNI} float jm=0.,cv=9.; vec3 hoyo=vec3(0.); float jar(vec3 p){ return smoothstep(-.10,.35,p.y-uJ-2.2*(fb(vec3(p.x*.55,p.y*.05,p.z*.55))-.5)*2.); }`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(vO.z>uCo) discard; if(uCo<9.&&cav(vO)<.16) discard;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float n1=fb(vO*.7),n2=fb(vO*3.),est=fb(vec3(vO.x*5.,vO.y*.7,vO.z*5.)); vec3 c=mix(${vec('#b99a62')},${vec('#ddd0b0')},smoothstep(-.8,2.2,vO.y+.8*(n1-.5))); c=mix(c,${vec('#d9d6cc')},smoothstep(2.,5.8,vO.y)*.8); c*=.80; c=mix(c,${vec('#b9c6d2')},.35*smoothstep(5.2,6.8,vO.y)); c*=.90+.16*n2+.08*(est-.5); c=mix(c,${vec('#8f6a3c')},.55*smoothstep(.75,.30,vA)*smoothstep(3.2,4.4,vO.y)); c*=mix(.42,1.,smoothstep(.2,.95,vA));
        cv=cav(vO); c=mix(c,${vec('#efe9da')},smoothstep(.55,.2,cv)*.6); c=mix(c,${vec('#6b3d16')},smoothstep(.24+.3*uX,.02,cv)*.92); 
        if(cv<0.){ vec3 rd=normalize(vO-cameraPosition),q=vO+rd*.03; float z=.03; for(int i=0;i<34;i++){ float k=cav(q); if(k>-.012&&i>2) break; float st=max(-k*.7,.035); q+=rd*st; z+=st; } float e=.05,k0=cav(q); vec3 N=normalize(vec3(cav(q+vec3(e,0,0))-k0,cav(q+vec3(0,e,0))-k0,cav(q+vec3(0,0,e))-k0)+1e-4); float li=clamp(dot(-N,normalize(vec3(.35,.8,.45))),0.,1.),n5=fb(q*5.); vec3 w=mix(${vec('#7a4c1e')},${vec('#2a1206')},smoothstep(.2,2.2,z+n5*.8)); hoyo=w*(.16+.95*li)*(.65+.6*n5)*mix(1.,.45,smoothstep(.8,3.,z)); c=w; }
        jm=jar(vO); c=mix(c,mix(${vec('#2e0c01')},${vec('#8a3403')},fb(vO*1.3)*.75+.1),jm*(.90-.18*smoothstep(4.,7.,vO.y))); diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n if(jm<.5) ${RUG(2.4, 0.3, 0.045)} { float e=.05,a=jar(vO); if(uJ<20.){ vec3 gr=vec3(jar(vO+vec3(e,0,0))-a,jar(vO+vec3(0,e,0))-a,jar(vO+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.22*(gv-normal*dot(gv,normal))); nonPerturbedNormal=normal; } if(cv<-9.){ vec3 g=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); normal=normalize(mix(normal,g*sign(dot(g,vViewPosition)),.7)); } }`)
      .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.6); outgoingLight*=mix(vec3(1.),vec3(.95,.46,.12),jm*.85); if(cv<0.) outgoingLight=mix(outgoingLight*.3,hoyo,smoothstep(.0,-.05,cv)); else outgoingLight+=vec3(.45,.62,.85)*fr*.30*(1.-jm)+vec3(1.,.36,.03)*fr*jm*.35+vec3(1.,.72,.30)*uE*(.05+.55*fr);\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'dienteM'; return Object.assign(q, {u}); };
const matEncia = () => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.18, side: THREE.DoubleSide});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO; varying float vA; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vA=aO;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vA; varying vec3 vO; ${UNI}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(vO.z>uCo) discard;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n float n1=fb(vO*.8),n2=fb(vO*4.); vec3 c=mix(${vec('#8f2f34')},${vec('#d98482')},smoothstep(.3,.75,n1*.55+n2*.45)); float ve=smoothstep(.05,.0,abs(fb(vec3(vO.x*1.1,vO.y*.7,vO.z)+3.)-.5)); c=mix(c,${vec('#8a1a22')},ve*.55*smoothstep(-.5,-3.,vO.y)); c*=mix(.40,1.,vA); diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${RUG(4.2, 0.3, 0.16)}`)
      .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.4); outgoingLight+=vec3(.85,.28,.25)*fr*.30;\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'enciaM'; return Object.assign(q, {u}); };
export const Fuera: React.FC<{e: EM}> = ({e}) => { const a = useMemo(matDiente, []), b = useMemo(matEncia, []); pon(a.u, e); pon(b.u, e); return <><mesh geometry={GM.dientes!} material={a} /><mesh geometry={GM.encia!} material={b} /></>; };

// cara del corte
const tapaG = () => unaVez('tapaM', () => { const g = new THREE.PlaneGeometry(27, 28.6, 300, 318); g.translate(0, -6.3, 0); return g; });
const N3 = MAN.vol.n, O3 = MAN.vol.o, S3 = MAN.vol.s, YC = -17.35;
const REL = `precision highp sampler3D; uniform sampler3D vol; uniform sampler2D tub;
vec4 S(vec3 p){ return texture(vol,((p-${v3(O3)})/${S3.toFixed(4)}+.5)/${v3(N3)}); }
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float celda(vec3 p){ vec2 q=p.xy*vec2(1.25,1.05)+.45*vec2(rn(p*.6),rn(p*.6+7.)),i=floor(q),f=fract(q); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)),o=vec2(h2(i+g),h2(i+g+19.)); float d=length(g+o*.85-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return smoothstep(.05,.26,b-a+.10*(rn(p*4.)-.5)); }
float tu(vec3 p){ vec2 q=(p.xy+6.4)/12.8; float m=smoothstep(6.2,4.4,max(abs(p.x),abs(p.y))); return mix(fb(vec3(p.x*3.,p.y*9.,1.)),texture2D(tub,vec2(q.x,1.-q.y)).r,m); }
float hue(vec4 s,vec3 p){ return max(max(s.a+1.25+.4*(rn(p*.5)-.5),.30-s.r),p.y+1.75+.5*sin(p.x*.55+.6)); }
float can(vec3 p){ return length(vec2(0.,p.y-(${YC.toFixed(2)}+.12*sin(p.x*.5))))-1.35; }
float rel(vec3 p){ vec4 s=S(p); float z=0.;
  if(s.r<0.){ float c=cav(p); if(c<0.) return -1.0*(1.-exp(c*3.2))-.05*fb(p*4.); if(s.b<0.) return -.95*(1.-exp(s.b*2.2))+.05*fb(p*5.);
    if(s.g<0.) z=.020*(tu(p)-.5)-.05*smoothstep(.12,.0,s.b); else z=.05*smoothstep(0.,.25,s.g)+.010*(fb(vec3(p.x*2.,p.y*2.,1.)*6.)-.5); }
  else if(s.a<0.){ if(can(p)<0.) z=-1.0*(1.-exp(can(p)*1.8)); else { float b=hue(s,p); if(b<0.) z=.06-.34*smoothstep(.30,.7,-b)*celda(p); else z=.05*(fb(p*4.)-.5)-.05*smoothstep(.3,.1,s.r); } }
  return z; }`;
const matTapa = () => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.16, side: THREE.DoubleSide});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${UNI} ${REL}`).replace('#include <begin_vertex>', 'vP=vec3(position.xy,uCo); vec3 transformed=position; transformed.z=uCo+rel(vP);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; ${UNI} ${REL} float qe=0.;`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n vec4 sd=S(vP); if(min(sd.r,sd.a)>0.) discard;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 p=vP; float n1=fb(p*.8),n2=fb(p*3.2),n3=fb(p*9.); vec3 c;
        if(sd.r<0.){ float cv=cav(p);
          if(sd.b<0.){ float cap=smoothstep(.06,.0,abs(fb(p*2.6+4.)-.5)); c=mix(${vec('#8e2a2c')},${vec('#d9766c')},n2*.7+n3*.3); c=mix(c,${vec('#a01218')},cap*.7); c=mix(c,${vec('#c00d0a')},uR*.65); c*=.55+.6*(1.-exp(sd.b*3.)); qe=1.; }
          else if(sd.g<0.){ float a=tu(p); c=mix(${vec('#9a6d30')},${vec('#ecd49a')},clamp(.12+a*.95,0.,1.)); c=mix(c,${vec('#c99a55')},.25*n1); c*=mix(.72,1.,smoothstep(.0,.35,sd.b)); c=mix(c,${vec('#a97a3e')},smoothstep(-.28,-.05,sd.r)*step(p.y,-.2)*.6); c=mix(c,${vec('#ffbf4a')},uD*.30*a); c=mix(c,${vec('#5d2f0e')},exp(-max(cv,0.)*2.6)*.9*step(cv,3.)); qe=2.; }
          else { float pr=fb(vec3(p.x*9.,p.y*2.2,2.)); c=mix(${vec('#b4c4d0')},${vec('#f1f0ea')},.35+.45*n2+.2*pr); c=mix(c,${vec('#d9b878')},smoothstep(.22,.0,sd.g)*.5); c=mix(c,${vec('#fffdf2')},smoothstep(.55,.22,cv)*.75); c=mix(c,${vec('#7a4517')},smoothstep(.20,.02,cv)*.9); qe=3.; }
          if(cv<0.){ c=mix(${vec('#4a2609')},${vec('#0c0503')},smoothstep(.0,-.35,cv)); c=mix(c,${vec('#6b4a1c')},.45*smoothstep(.35,.75,n2)*smoothstep(-.7,-.05,cv)); qe=4.; } }
        else { float b=hue(sd,p),k=can(p);
          if(k<0.){ c=mix(${vec('#3a1210')},${vec('#7a3a2c')},n2); }
          else if(b<0.){ float co=smoothstep(.30,.65,-b),po=celda(p); vec3 med=mix(${vec('#7a1814')},${vec('#c2594a')},n3); med=mix(med,${vec('#cf9450')},.45*smoothstep(.46,.62,n1)); c=mix(mix(${vec('#d2ba8a')},${vec('#f0e2c2')},n2),mix(${vec('#dcc08e')},med,po),co); c*=mix(.6,1.,smoothstep(.0,.4,k)); }
          else if(sd.r<.32&&p.y<-1.2) c=mix(${vec('#9c3a36')},${vec('#cf8478')},.5+.28*sin(p.y*19.+9.*n1+p.x*3.)*n2*1.6);
          else { c=mix(${vec('#9c2f33')},${vec('#dd8a82')},n2*.6+n1*.4); c=mix(c,${vec('#efb0a4')},smoothstep(-.35,-.05,sd.a)*.7); } }
        diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', '{ float e=.022; vec3 N=vec3(-(rel(vP+vec3(e,0.,0.))-rel(vP-vec3(e,0.,0.)))/(2.*e),-(rel(vP+vec3(0.,e,0.))-rel(vP-vec3(0.,e,0.)))/(2.*e),1.); float l=length(N.xy); N.xy*=min(1.,1.7/max(l,1e-3)); normal=normalize((viewMatrix*vec4(normalize(N),0.)).xyz); nonPerturbedNormal=normal; }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if(qe==4.) roughnessFactor=.85;').replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n if(qe==4.) clearcoatNormal=normalize(vViewPosition+vec3(0.,.001,0.));')
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),1.8); if(qe==4.) outgoingLight=mix(outgoingLight,diffuseColor.rgb*(.35+.9*clamp(normal.y*.5+.5,0.,1.)),.75); if(qe==1.) outgoingLight+=vec3(1.,.10,.05)*uR*(.30+.25*sin(uT*9.)); else if(qe==2.) outgoingLight+=vec3(1.,.62,.18)*uD*(.05+.16*tu(vP)); else if(qe==3.) outgoingLight+=vec3(.45,.65,.9)*(.05+.30*fr)+vec3(1.,.72,.3)*uE*.12; else if(qe==4.) outgoingLight+=vec3(.55,.55,.08)*.10*fr;
        #include <opaque_fragment>`); };
  q.customProgramCacheKey = () => 'tapaM'; return Object.assign(q, {u}); };
export const Tapa: React.FC<{e: EM}> = ({e}) => { const m = useMemo(matTapa, []); pon(m.u, e); return e.corte < 8 ? <mesh geometry={tapaG()} material={m} frustumCulled={false} /> : null; };

// vasos y nervio de la pulpa: vienen del canal del hueso, suben por las raíces y se abren en ramitas
const raiz = (s: number, q: number): [number, number] => { const L = s < 0 ? 15.5 : 14.57; return [(s < 0 ? -2.55 : 2.45) + s * 0.54 * Math.sin(Math.min(q, 1) * 2.6) + 1.1 * q ** 2.2, -q * L]; };
type T = {tipo: 0 | 1 | 2; g: THREE.BufferGeometry};
const tubos = (): T[] => unaVez('tubosM', () => { const L: T[] = [], dz = [-0.10, -0.22, -0.20];
  const mete = (tipo: 0 | 1 | 2, P: number[][], r: number, n = 120) => { const g = new THREE.TubeGeometry(curva(P), n, r, 14), p = g.attributes.position, uv = g.attributes.uv, C = curva(P); for (let i = 0; i < p.count; i++) { const u = uv.getX(i), c = C.getPointAt(u), k = 1 - (r < 0.075 ? 0.82 : 0.45) * u + 0.10 * Math.sin(u * 40 + r * 90); p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k); } g.computeVertexNormals(); L.push({tipo, g}); };
  ([0, 1, 2] as const).forEach((tp) => { const o = [0.0, -0.20, 0.20][tp], r = [0.13, 0.10, 0.12][tp];
    for (const s of [-1, 1]) { const [ax, ay] = raiz(s, 1), P: number[][] = [[ax - 2.6, YC + [0.0, -0.55, 0.55][tp], -0.5], [ax - 0.9, YC + 0.5 + o * 0.6, -0.35], [ax - 0.05 + o * 0.5, ay - 0.3, -0.2]]; for (let i = 9; i >= 0; i--) { const q = i / 10, [x, y] = raiz(s, q); P.push([x + o * (1 - 0.45 * q) + 0.05 * Math.sin(i * 2.1 + tp), y, dz[tp]]); }
      const cu = s < 0 ? [[-2.15 + o, 2.35], [-1.1 + o, 2.0]] : [[2.3 + o, 2.3], [0.75 + o, 2.35]];
      mete(tp, [...P, [(s < 0 ? -2.35 : 2.3) + o, 0.9, dz[tp] - 0.1], [cu[0][0], cu[0][1], dz[tp] - 0.15]], r, 220);
      mete(tp, [[(s < 0 ? -2.5 : 2.4) + o, 0.1, dz[tp] - 0.05], [(s < 0 ? -1.9 : 1.7) + o, 0.85, dz[tp] - 0.15], [cu[1][0], cu[1][1] - 0.6, dz[tp] - 0.2], [cu[1][0], cu[1][1], dz[tp] - 0.2]], r * 0.8, 90);
      for (let j = 0; j < 5; j++) { const x0 = s * (0.5 + 0.42 * j) + o, y0 = 0.65 + 0.35 * azar(j + tp * 7 + s); mete(tp, [[x0, y0, dz[tp] - 0.18], [x0 + 0.45 * (azar(j + 3 + tp) - 0.5), y0 + 0.35, dz[tp] - 0.12], [x0 + 0.5 * (azar(j + 13 + tp) - 0.5), y0 + 0.7, dz[tp] - 0.14], [x0 + 1.1 * (azar(j + 9 + tp * 3) - 0.5), y0 + 0.95 + 0.35 * azar(j + 5), dz[tp] - 0.25]], r * 0.36, 60); } } 
    mete(tp, [[2.4 + o, 0.55, dz[tp] - 0.25], [0.9, 0.85 + o * 0.7, dz[tp] - 0.3], [-0.9, 0.8 + o * 0.7, dz[tp] - 0.3], [-2.4 + o, 0.55, dz[tp] - 0.25]], r * 0.7, 80);
    mete(tp, Array.from({length: 12}, (_, i) => [-15 + i * 2.8, YC + [0.0, -0.72, 0.72][tp] + 0.12 * Math.sin(i * 1.3 + tp), -0.55]), [0.50, 0.26, 0.28][tp], 200); });
  return L; });
const matTubo = (tp: number) => { const u = {...usoU(), uS: {value: 0}}, col = [['#c9a24e', '#fbe9ae'], ['#7a0a0c', '#e23a30'], ['#1c2c66', '#5a78c8']][tp], q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.15});
  q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = '#define USE_UV\n' + s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vW=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying vec2 vW; uniform float uS; ${UNI}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if(uK>.6&&cav(vec3(vO.xy,vO.z+1.3))<.10) discard;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n float h=${tp === 0 ? '.5+.5*sin(vW.y*6.2832*7.+4.*rn(vO*1.5))' : 'smoothstep(.35,.65,rn(vec3(vW.y*7.,vO.y*3.2+vO.x*2.-uT*' + (tp === 1 ? '4.5' : '-3.0') + ',2.)))'},n=fb(vO*4.); vec3 c=mix(${vec(col[0])},${vec(col[1])},h*.65+n*.35); ${tp === 0 ? 'c=mix(c,vec3(.72,.03,.015)*(.6+.6*h),uR);' : ''} diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>', tp === 0 ? 'float pu=pow(.5+.5*sin(vO.y*.9+vO.x*.4+uT*mix(2.2,13.,uR)),10.); outgoingLight+=mix(vec3(1.,.85,.35)*pu*.55*uS,vec3(1.,.12,.04)*(.35+1.2*pu),uR);\n#include <opaque_fragment>' : `outgoingLight+=${vec(col[1])}*(.10+.10*h);\n#include <opaque_fragment>`); };
  q.customProgramCacheKey = () => 'tuboM' + tp; return Object.assign(q, {u}); };
export const Vasos: React.FC<{e: EM}> = ({e}) => { const M = useMemo(() => [0, 1, 2].map(matTubo), []); M.forEach((m) => { m.u.uK.value = e.hueco; m.u.uT.value = e.t; m.u.uR.value = e.rojo; m.u.uS.value = 1; }); return e.corte < Z0 + 0.4 ? <group position={[0, 0, e.corte]}>{tubos().map(({tipo, g}, i) => <mesh key={i} geometry={g} material={M[tipo]} />)}</group> : null; };

// ---------- tubitos muy de cerca (1 unidad = 1 tubito) ----------
const COLS = 26, FIL = 12; const colX = (i: number, f: number) => i - COLS / 2 + (f % 2) * 0.5 + 0.22 * (azar(i * 3.1 + f * 7.7) - 0.5), filZ = (i: number, f: number) => -f * 0.88 + 0.2 * (azar(i * 5.3 + f * 1.9) - 0.5);
const RR = (i: number, f: number) => 0.27 + 0.06 * azar(i + f * 31);
const rugoso = (a: string, b: string, esc: number, fz: number, extra = '', k = '') => { const u = {uT: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.25, side: THREE.DoubleSide, vertexColors: false}); q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aO; varying float vA; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=(modelMatrix*vec4(position,1.)).xyz; vA=aO;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vA; varying vec3 vO; uniform float uT; float uE2=0.; ${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>\n float n1=fb(vO*1.1),n2=fb(vO*5.); vec3 c=mix(${vec(a)},${vec(b)},n1*.45+n2*.55); ${extra} diffuseColor.rgb=c;`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${RUG(esc, 0.3, fz)}`); }; q.customProgramCacheKey = () => 'rug' + a + k; return Object.assign(q, {u}); };
const bloque = () => unaVez('bloqueT', () => {
  // cara de arriba con bocas y cara del frente con los canales partidos
  const arr = new THREE.PlaneGeometry(COLS - 1, FIL * 0.88, 620, 250); arr.rotateX(-Math.PI / 2); arr.translate(0, 0, -FIL * 0.44); const p = arr.attributes.position, A = new Float32Array(p.count);
  for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); let d = 9, r0 = 0.3; const f0 = Math.round(-z / 0.88); for (let f = Math.max(0, f0 - 1); f <= Math.min(FIL, f0 + 1); f++) { const i0 = Math.round(x + COLS / 2 - (f % 2) * 0.5); for (let i = i0 - 1; i <= i0 + 1; i++) { const r = RR(i, f), e = Math.hypot(x - colX(i, f), z - filZ(i, f)) - r; if (e < d) { d = e; r0 = r; } } } p.setY(k, d < 0 ? -2.6 * (1 - Math.exp(d * 9)) : 0.10 * Math.exp(-(((d - 0.07) / 0.09) ** 2)) + 0.05 * Math.sin(x * 1.7) * Math.sin(z * 1.4)); A[k] = d < 0 ? Math.max(0, 0.45 + d * 4) : 1 + Math.exp(-(((d - 0.05) / 0.09) ** 2)); void r0; }
  arr.setAttribute('aO', new THREE.BufferAttribute(A, 1)); arr.computeVertexNormals();
  const fr = new THREE.PlaneGeometry(COLS - 1, 16, 700, 120); fr.translate(0, -8, 0); const q = fr.attributes.position, B = new Float32Array(q.count);
  for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), xx = x - 0.16 * Math.sin(y * 0.55) - 0.05 * Math.sin(y * 1.7 + x); let d = 9, r = 0.3; const i0 = Math.round(xx + COLS / 2); for (let i = i0 - 1; i <= i0 + 1; i++) { const e = Math.abs(xx - colX(i, 0)); if (e < d) { d = e; r = RR(i, 0); } } const m = d - r; q.setZ(k, m < 0 ? -Math.sqrt(Math.max(0, r * r - d * d)) * 1.5 : 0.09 * Math.exp(-(((m - 0.06) / 0.08) ** 2))); B[k] = m < 0 ? 0.35 + 0.35 * (d / r) : 1 + Math.exp(-(((m - 0.05) / 0.09) ** 2)); }
  fr.setAttribute('aO', new THREE.BufferAttribute(B, 1)); fr.computeVertexNormals(); return {arr, fr}; });
export const Tubitos: React.FC<{t: number}> = ({t}) => { const m = useMemo(() => rugoso('#8a5a26', '#e0b978', 3, 0.10, `c=mix(c,${vec('#f7e3b2')},clamp(vA-1.,0.,1.)*.75); c*=mix(.10,1.,clamp(vA,0.,1.));`, 'tubi'), []), g = bloque();
  const hilo = (i: number) => unaVez('hilo' + i, () => new THREE.TubeGeometry(curva(Array.from({length: 18}, (_, j) => { const y = 0.1 - j * 0.94; return [colX(i, 0) + 0.16 * Math.sin(y * 0.55) + 0.05 * Math.sin(y * 1.7 + colX(i, 0)) + 0.05 * Math.sin(y * 2.2 + i), y, -0.17]; })), 120, 0.085, 10));
  return <><mesh geometry={g.arr} material={m} /><mesh geometry={g.fr} material={m} />
    {Array.from({length: 20}, (_, k) => k + 3).map((i) => <mesh key={i} geometry={hilo(i)}><meshPhysicalMaterial color="#c9685c" roughness={0.35} clearcoat={1} emissive="#5a1410" emissiveIntensity={0.35} /></mesh>)}
    <Instancias geo={unaVez('gotT', () => new THREE.IcosahedronGeometry(1, 3))} n={300} f={(i) => { const c = 3 + (i % 20), u = (azar(i) + t * (0.28 + 0.15 * azar(i + 4))) % 1, y = -14 + 14 * u, s = (0.016 + 0.016 * azar(i + 7)) * paso(u, 0, 0.05) * (1 - paso(u, 0.96, 1)) + 1e-5; return {p: [colX(c, 0) + 0.16 * Math.sin(y * 0.55) + 0.05 * Math.sin(y * 1.7 + colX(c, 0)) + 0.16 * (azar(i + 5) > 0.5 ? 1 : -1), y, -0.08], r: [0, 0, 0], s: [s, s * 4.5, s]}; }}><meshPhysicalMaterial color="#9fdcff" emissive="#3aa8f0" emissiveIntensity={0.8} roughness={0.08} clearcoat={1} /></Instancias></>; };

// ---------- bacterias sobre el esmalte (muy de cerca) ----------
export const Placa: React.FC<{t: number; acido: number; hoyo: number}> = ({t, acido, hoyo}) => {
  const g = unaVez('placaG', () => { const q = new THREE.PlaneGeometry(22, 22, 360, 360); q.rotateX(-Math.PI / 2); q.setAttribute('aO', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(1), 1)); return q; });
  const m = useMemo(() => { const u = {uT: {value: 0}, uA: {value: 0}, uH: {value: 0}}, q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08});
    const F = `uniform float uT,uA,uH; ${RUIDO} float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
      float pri(vec2 q){ q*=2.6; vec2 i=floor(q),f=fract(q); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)),o=vec2(h2(i+g),h2(i+g+19.)); float d=length(g+o*.6-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return smoothstep(.0,.22,b-a); }
      float ac(vec2 q){ return uA*smoothstep(9.5*uA+.8,9.5*uA-1.6,length(q)+2.6*(fb(vec3(q*.55,2.))-.5)*2.); }
      float al(vec2 q){ float r=length(q*vec2(1.,1.15))+1.1*(fb(vec3(q*.9,5.))-.5)*2.; float pit=uH*(3.4*smoothstep(4.0*uH+.7,.0,r)); return .35*sin(q.x*.35)*cos(q.y*.3)+.25*fb(vec3(q*.6,1.))+(.07+.12*ac(q)*(1.-uH*.6))*pri(q)-pit-.16*ac(q)*fb(vec3(q*2.4,3.)); }`;
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${F}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; transformed.y=al(position.xz);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${F}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n vec2 q=vO.xz; float a=ac(q),p=pri(q),n=fb(vec3(q*2.,1.)),hy=-al(q); vec3 c=mix(${vec('#8f8a78')},${vec('#ece7d8')},p*.75+n*.35); c=mix(c,${vec('#7f7a1c')},a*.72); c=mix(c,${vec('#3a1c08')},min(1.,uH*2.5)*smoothstep(.15,1.7,hy)*.96); diffuseColor.rgb=c;`)
        .replace('#include <normal_fragment_maps>', '{ float e=.03; vec2 q=vO.xz; vec3 N=vec3(-(al(q+vec2(e,0.))-al(q-vec2(e,0.)))/(2.*e),1.,-(al(q+vec2(0.,e))-al(q-vec2(0.,e)))/(2.*e)); float l=length(N.xz); N.xz*=min(1.,2.4/max(l,1e-3)); normal=normalize((viewMatrix*vec4(normalize(N),0.)).xyz); nonPerturbedNormal=normal; }')
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.2); outgoingLight+=vec3(.72,.70,.08)*ac(vO.xz)*(1.-uH*.5)*(.07+.50*fr)+vec3(.4,.6,.85)*fr*.18;\n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'placaM'; return Object.assign(q, {u}); }, []); m.u.uT.value = t; m.u.uA.value = acido; m.u.uH.value = hoyo;
  const coco = unaVez('coco', () => { const q = new THREE.IcosahedronGeometry(1, 12), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.02 * Math.sin(x * 4 + 1) * Math.sin(y * 5) - 0.05 * Math.exp(-((y / 0.14) ** 2)); p.setXYZ(i, x * k, y * k * 1.12, z * k); } q.computeVertexNormals(); return q; });
  const B = unaVez('cadenas', () => { const L: [number, number, number, number, number][] = []; for (let c = 0; c < 40; c++) { let a = azar(c * 3.7) * 6.28, x = (azar(c + 1) - 0.5) * 13, z = (azar(c + 40) - 0.5) * 12; const n = 5 + Math.floor(azar(c + 9) * 7), r = 0.30 + 0.07 * azar(c + 70), y0 = azar(c + 21) > 0.72 ? 0.75 : 0; for (let j = 0; j < n; j++) { L.push([x, z, r * (0.92 + 0.16 * azar(c * 9 + j)), a, y0]); a += 0.75 * (azar(c * 17 + j * 5) - 0.5); x += Math.cos(a) * r * 1.72; z += Math.sin(a) * r * 1.72; } } return L; });
  const alt = (x: number, z: number) => 0.35 * Math.sin(x * 0.35) * Math.cos(z * 0.3) + 0.2 - hoyo * 3.2 * paso(1 - Math.hypot(x, z * 1.15) / (4.0 * hoyo + 0.7), 0, 1);
  const mb = useMemo(() => { const q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.45, clearcoat: 0.55, clearcoatRoughness: 0.3}); q.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position+instanceMatrix[3].xyz*2.;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb=mix(${vec('#5c4a2a')},${vec('#a89468')},fb(vO*1.6)); diffuseColor.rgb=mix(diffuseColor.rgb,${vec('#6a7a3a')},.55*fb(vO*.35));`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${RUG(7, 0.3, 0.12)}`).replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.); outgoingLight+=vec3(.85,.62,.25)*fr*.35;\n#include <opaque_fragment>'); }; q.customProgramCacheKey = () => 'cocoM'; return q; }, []);
  return <><mesh geometry={g} material={m} />
    <Instancias geo={coco} n={B.length} f={(i) => { const [x, z, r, a, y0] = B[i], w = 0.05 * Math.sin(t * 2.4 + i * 0.7); return {p: [x + w, alt(x, z) + r * 0.72 + y0 + 0.03 * Math.sin(t * 3 + i), z + w * 0.6], r: [Math.PI / 2, 0, -a + Math.PI / 2 + 0.1 * Math.sin(t + i)], s: [r, r, r]}; }}><primitive object={mb} attach="material" /></Instancias>
    <Instancias geo={unaVez('gotA', () => new THREE.IcosahedronGeometry(1, 4))} n={260} f={(i) => { const b = B[(i * 7) % B.length], u = (azar(i) + t * (0.7 + 0.4 * azar(i + 3))) % 1, an = azar(i + 5) * 6.28, d = b[2] * (0.9 + 1.1 * u), s = acido * (0.05 + 0.08 * azar(i + 8)) * Math.sin(Math.PI * u) + 1e-5; return {p: [b[0] + Math.cos(an) * d, alt(b[0], b[1]) + b[2] * (0.9 - 0.8 * u) + b[4] * (1 - u) + 0.05, b[1] + Math.sin(an) * d], r: [0, 0, 0], s: [s, s * 1.1, s]}; }}><meshPhysicalMaterial color="#b8c422" emissive="#7a8a08" emissiveIntensity={0.55} roughness={0.06} clearcoat={1} transparent opacity={0.8} /></Instancias></>; };
void V;
