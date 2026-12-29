// Piezas del reel lagrimal: agua, ojo de cerca con párpados y huequitos, y corte del saquito y el conducto.
import React, {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {staticFile} from 'remotion';
import * as THREE from 'three';
import {azar, clamp, Instancias, paso, unaVez, V} from './Base2';
import {camaraEn, K} from './Muestra';
import {RUIDO} from './Piezas';

export const SUMA = {blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor} as const;
export const H = (h: string) => new THREE.Color(h);
const vec = (h: string) => `vec3(${H(h).toArray().map((x) => x.toFixed(4)).join(',')})`;
export const Cam: React.FC<{C: K[]; t: number; bra?: number; near?: number}> = ({C: c, t, bra = 0.012, near = 0.03}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, q = camaraEn(c, t);
  cam.position.set(q[0] + bra * Math.sin(t * 0.9), q[1] + bra * Math.sin(t * 1.3 + 1), q[2] + bra * Math.cos(t * 0.7)); cam.up.set(0, 1, 0); cam.lookAt(q[3], q[4], q[5]); cam.fov = q[6]; cam.near = near; cam.far = 90; cam.updateProjectionMatrix(); return null;
};

// ---------- agua: transparente al centro, borde y brillos claros ----------
export const MatAgua: React.FC<{op?: number; t?: number; esc?: number; onda?: number; color?: string; turbio?: number}> = ({op = 1, t = 0, esc = 3, onda = 0.25, color = '#7fd0ff', turbio = 0}) => {
  const m = useMemo(() => { const u = {uT: {value: 0}, uE: {value: 3}, uW: {value: 0.2}, uC: {value: new THREE.Color()}, uTu: {value: 0}, uOp: {value: 1}};
    const q = new THREE.MeshPhysicalMaterial({color: '#0b2a3c', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, depthWrite: false});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uT,uE,uW,uTu,uOp; uniform vec3 uC; ${RUIDO}`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*uE+vec3(0.,uT*1.6,0.); float a=fb(q),e=.3; vec3 gr=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-uW*(gv-normal*dot(gv,normal))); nonPerturbedNormal=normal; }')
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.),2.2); outgoingLight+=uC*(fr*.75+.05); { vec3 h1=normalize(normalize((viewMatrix*vec4(-.45,.62,.66,0.)).xyz)+normalize(vViewPosition)), h2=normalize(normalize((viewMatrix*vec4(.7,.25,.6,0.)).xyz)+normalize(vViewPosition)); outgoingLight+=vec3(1.,.98,.95)*(pow(max(dot(normalize(normal),h1),0.),60.)*1.5+pow(max(dot(normalize(normal),h2),0.),40.)*.55); } outgoingLight=mix(outgoingLight,${vec('#c9b45a')}*(.5+.5*fb(vO*uE)),uTu*.75);
          #include <opaque_fragment>
          gl_FragColor.a=clamp(.05+fr*.55+dot(outgoingLight,vec3(.33))+uTu*.5,0.,.96)*uOp;`); };
    q.customProgramCacheKey = () => 'agua-l'; return Object.assign(q, {u}); }, []);
  m.u.uT.value = t; m.u.uE.value = esc; m.u.uW.value = onda; m.u.uC.value.set(color); m.u.uTu.value = turbio; m.u.uOp.value = op; return <primitive object={m} attach="material" />;
};
export const gota = () => unaVez('gotaL', () => { const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > 0 ? 1 - 0.55 * y ** 1.5 : 1; p.setXYZ(i, p.getX(i) * k, y * (y > 0 ? 1.45 : 1), p.getZ(i) * k); } g.computeVertexNormals(); return g; });

// ---------- ojo de cerca (1 unidad = 4 mm; +z afuera; la nariz queda hacia -x) ----------
export const TX: Record<string, THREE.Texture> = {};
export const cargarIris = async () => { const t = await new THREE.TextureLoader().loadAsync(staticFile('ojo/iris.jpg')); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; TX.iris = t; };
const NA = 420, SX = -3.75, SY = -0.42, CX = 3.45, CY = 0.12; // comisura interna y externa
// contorno de la abertura: a 0..1 arriba (de adentro hacia afuera) y 1..2 abajo (de afuera hacia adentro)
const borde = (a: number, cierre: number) => {
  const sup = a <= 1, u = sup ? a : 2 - a, w = 0.5 - 0.5 * Math.cos(Math.PI * u), x = SX + (CX - SX) * w, base = SY + (CY - SY) * w;
  const lago = Math.exp(-(((w - 0.0) / 0.16) ** 2)); // el rincón interno es más estrecho
  const f = (p: number, q: number) => (w ** p) * ((1 - w) ** q);
  const arr = 1.24 * f(0.72, 0.62) / f0(0.72, 0.62), aba = 0.98 * f(0.8, 0.6) / f0(0.8, 0.6);
  const yS = base + arr * (1 - 0.35 * lago), yI = base - aba * (1 - 0.35 * lago);
  return [x, sup ? yS + (yI + 0.05 - yS) * cierre : yI + 0.06 * cierre, w];
};
const f0 = (p: number, q: number) => { const m = p / (p + q); return m ** p * (1 - m) ** q; };
const esfera = (x: number, y: number, r: number) => Math.sqrt(Math.max(0.02, r * r - x * x - y * y));
const smax = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (a - b)) / k); return b + (a - b) * h + k * h * (1 - h); };
const cara = (x: number, y: number) => 1.42 + 0.62 * Math.max(0, -x - 3.7) ** 1.35 * (1 - 0.05 * y) - 0.05 * Math.max(0, x - 1.5) ** 1.8 + 0.34 * Math.max(0, y - 2.7) ** 1.05 + 0.10 * Math.max(0, -y - 3.2);
const frente = (x: number, y: number) => smax(esfera(x * 0.93, y * 0.93, 3.36), cara(x, y), 0.8);
export const supOjo = (x: number, y: number) => frente(x, y);
const NS = 74, pasoS = (j: number) => (j < 9 ? -1 + j / 8 : 0.045 * (j - 8) + 0.0031 * (j - 8) ** 2); // <0 = canto húmedo del párpado
export const margen = (a: number, cierre: number, m: number): THREE.Vector3 => { const [x, y] = borde(a, cierre), n = V(x * 0.62, borde(a, 0)[1] * 1.5, 0).normalize(), X = x + n.x * 0.15 * m, Y = y + n.y * 0.15 * m; return V(X, Y, frente(X, Y) - 0.02 - 0.34 * (1 - m) ** 1.4 * 1); };
export const lidA = (i: number) => (i / NA) * 2; export const LID = {NA, NS};
const parpG = () => unaVez('parpG', () => { const g = new THREE.BufferGeometry(), I: number[] = [], C: number[] = []; for (let i = 0; i <= NA; i++) for (let j = 0; j <= NS; j++) { const s = pasoS(j), a = (i / NA) * 2, w = borde(a, 0)[2]; // color por zona: canto rosado, párpado más oscuro, mejilla
    const c = H('#b9805e').lerp(H('#a06a4e'), Math.exp(-(((s - 0.5) / 0.8) ** 2)) * 0.8); if (s < 0.12) c.lerp(H('#c96a60'), clamp((0.12 - s) / 0.2) * 0.9); c.lerp(H('#c0705e'), 0.5 * Math.exp(-((w / 0.12) ** 2)) * Math.exp(-((s / 0.9) ** 2))); C.push(c.r, c.g, c.b);
    if (i < NA && j < NS) { const m = i * (NS + 1) + j; I.push(m, m + NS + 1, m + 1, m + 1, m + NS + 1, m + NS + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NA + 1) * (NS + 1) * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; });
const colocaLid = (g: THREE.BufferGeometry, cierre: number) => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i <= NA; i++) { const a = (i / NA) * 2, [x0, y0, w] = borde(a, cierre), ya = borde(a, 0)[1], sup = a <= 1, n = V(x0 * 0.62, ya * 1.5, 0).normalize();
      const an = 1 - Math.exp(-((Math.min(w, 1 - w) / 0.10) ** 2)); for (let j = 0; j <= NS; j++) { const s = pasoS(j); if (s <= 0) { const q = margen(a, cierre, 1 + s); p.setXYZ(i * (NS + 1) + j, q.x, q.y, q.z); continue; }
        const d = n.clone().lerp(V(x0, ya * 0.9, 0).normalize(), clamp(s / 3)).normalize(), x = x0 + n.x * 0.15 + d.x * s * 1.25, y = y0 + n.y * 0.15 + d.y * s * 1.25; let z = frente(x, y);
        z -= 0.02 * Math.exp(-((s / 0.06) ** 2)); if (sup) z -= (0.24 * (1 - 0.6 * cierre)) * an * Math.exp(-(((s - 0.95 - 0.5 * cierre) / 0.10) ** 2)) - 0.10 * an * Math.exp(-(((s - 1.25 - 0.5 * cierre) / 0.22) ** 2)); else z -= 0.07 * an * Math.exp(-(((s - 0.75) / 0.12) ** 2)) + 0.05 * an * Math.exp(-(((s - 1.6) / 0.2) ** 2));
        p.setXYZ(i * (NS + 1) + j, x, y, z); } } p.needsUpdate = true; g.computeVertexNormals(); };
export const lidP = (i: number, j: number): [number, number, number, number] => { const p = unaVez('lidFijo', () => { const g = parpG().clone(); colocaLid(g, 0); return g; }).attributes.position, m = i * (NS + 1) + j; return [p.getX(m), p.getY(m), p.getZ(m), pasoS(j)]; };
export const Parpados: React.FC<{cierre?: number; rojo?: number}> = ({cierre = 0, rojo = 0}) => {
  const g = parpG();
  useMemo(() => colocaLid(g, cierre), [g, cierre]);
  const m = useMemo(() => { const u = {uR: {value: 0}}, q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.52, clearcoat: 0.28, clearcoatRoughness: 0.4, side: THREE.DoubleSide, sheen: 0.25, sheenColor: H('#ff9a7a'), sheenRoughness: 0.6});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uR; ${RUIDO} float piel(vec3 p){ float a=abs(fb(p*vec3(3.2,7.,3.2))-.5)*2.; float b=abs(fb(p*vec3(9.,9.,9.)+5.)-.5)*2.; return .62*smoothstep(0.,.35,a)+.38*smoothstep(0.,.4,b)+.18*fb(p*34.); }`)
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.84+.32*fb(vO*2.2); diffuseColor.rgb*=.86+.14*piel(vO); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.13,.09),.16*smoothstep(.55,.75,fb(vO*1.3+9.))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.07,.05),uR*.55*exp(-pow(length((vO.xy-vec2(-4.2,-1.0))/vec2(1.5,1.6)),2.)));')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float e=.02,a=piel(vO); vec3 gr=vec3(piel(vO+vec3(e,0,0))-a,piel(vO+vec3(0,e,0))-a,piel(vO+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.022*(gv-normal*dot(gv,normal))); }')
        .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.4); outgoingLight+=vec3(.75,.22,.12)*fr*.14; \n#include <opaque_fragment>'); };
    q.customProgramCacheKey = () => 'parp'; return Object.assign(q, {u}); }, []);
  m.u.uR.value = rojo;
  const pes = useMemo(() => { const g2 = new THREE.CylinderGeometry(0.0025, 0.021, 1, 6, 12); g2.translate(0, 0.5, 0); const p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + 0.42 * y * y); } g2.computeVertexNormals(); return g2; }, []);
  const PS = useMemo(() => Array.from({length: 300}, (_, i) => { const sup = i < 175, k = sup ? i / 175 : (i - 175) / 125, w0 = 0.17 + 0.80 * k + 0.006 * (azar(i) - 0.5), u = Math.acos(1 - 2 * w0) / Math.PI, a = sup ? u : 2 - u, p = margen(a, cierre, 0.86 + 0.2 * azar(i + 9)), L = (sup ? 1.0 + 0.75 * Math.sin(Math.PI * (0.25 + 0.6 * k)) : 0.48 + 0.3 * k) * (0.75 + 0.4 * azar(i + 3)), ab = (w0 - 0.45) * 1.25 + 0.25 * (azar(i + 5) - 0.5);
    const dir = sup ? V(ab, 0.10 - 0.75 * cierre, 1).normalize() : V(ab, -0.42, 1).normalize(), cur = sup ? V(0, 1, 0) : V(0, -1, 0), z = cur.clone().addScaledVector(dir, -cur.dot(dir)).normalize(), x = dir.clone().cross(z), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, z)); return {p: p.toArray() as [number, number, number], r: [e.x, e.y, e.z] as [number, number, number], s: [1, L, L * (sup ? 1.25 : 0.8)] as [number, number, number]}; }), [cierre]);
  return <><mesh geometry={g} material={m} /><Instancias geo={pes} n={PS.length} f={(i) => PS[i]}><meshStandardMaterial color="#140b08" roughness={0.45} /></Instancias></>;
};
// globo con iris real, venitas y brillo húmedo
export const Globo: React.FC<{rojo?: number; mira?: [number, number]}> = ({rojo = 0, mira = [0, 0]}) => {
  const g = unaVez('gloL', () => { const q = new THREE.SphereGeometry(3, 180, 130), p = q.attributes.position; q.rotateX(Math.PI / 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, y); if (z > 0 && r < 1.55) p.setZ(i, z + 0.30 * (1 - (r / 1.55) ** 2) ** 1.4); } q.computeVertexNormals(); return q; });
  const m = useMemo(() => { const u = {uR: {value: 0}, uI: {value: TX.iris}}, q = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uR; uniform sampler2D uI; ${RUIDO}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          { float r=length(vO.xy); vec3 b=mix(${vec('#efe4da')},${vec('#d8b0a0')},smoothstep(1.7,3.,r)); float ve=abs(fb(vec3(vO.xy*vec2(1.1,2.6),1.))-.5)*2., v2=abs(fb(vec3(vO.xy*vec2(2.2,5.),4.))-.5)*2.; float k=smoothstep(1.6,2.6,r); b=mix(b,vec3(.55,.05,.04),(smoothstep(.07,.0,ve)*.55+smoothstep(.06,0.,v2)*.4)*k*(.55+uR)); b=mix(b,vec3(.75,.24,.2),uR*.35*k);
            if(vO.z>0.){ float a=atan(vO.y,vO.x)/6.283185; float pu=.52; vec3 ir=textureGrad(uI,vec2(a,1.-clamp((r-pu)/(1.42-pu),0.,1.)),dFdx(vO.xy)*.2,dFdy(vO.xy)*.2).rgb; ir=pow(ir,vec3(1.1))*vec3(1.05,.72,.45)*1.25; float il=dot(ir,vec3(.35,.5,.15)); ir=mix(vec3(.020,.006,.002),vec3(.50,.225,.075),smoothstep(.0,.55,il*1.6)); ir*=1.-.8*smoothstep(1.18,1.42,r); ir=mix(vec3(.004),ir,smoothstep(pu-.02,pu+.05,r)); b=mix(ir,b,smoothstep(1.36,1.50,r)); }
            diffuseColor.rgb=b; }`); };
    q.customProgramCacheKey = () => 'gloL'; return Object.assign(q, {u}); }, []);
  m.u.uR.value = rojo; return <mesh geometry={g} material={m} rotation={[-mira[1], mira[0], 0]} />;
};
// rincón interno: carúncula rosada y pliegue
export const Rincon: React.FC = () => { const mat = (c: string) => <Mucosa color={c} />;
  return <><mesh position={[-3.5, -0.36, 0.98]} scale={[0.36, 0.30, 0.34]}><sphereGeometry args={[1, 60, 40]} />{mat('#c4524a')}</mesh><mesh position={[-3.02, -0.32, 0.88]} rotation={[0, 0, 0.12]} scale={[0.20, 0.72, 0.3]}><sphereGeometry args={[1, 50, 40]} />{mat('#d0746a')}</mesh><mesh position={[-3.05, -0.35, 0.1]} scale={[0.85, 1.0, 0.7]}><sphereGeometry args={[1, 40, 30]} />{mat('#b04a42')}</mesh><mesh position={[3.0, 0.05, 0.35]} scale={[1.0, 1.1, 0.75]}><sphereGeometry args={[1, 40, 30]} />{mat('#c0645a')}</mesh></>; };
const Mucosa: React.FC<{color: string}> = ({color}) => { const m = useMemo(() => { const q = new THREE.MeshPhysicalMaterial({color, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12}); q.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.75+.5*fb(vO*9.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*11.; float a=fb(q),e=.3; vec3 gr=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.55*(gv-normal*dot(gv,normal))); }'); }; q.customProgramCacheKey = () => 'mucL'; return q; }, [color]); return <primitive object={m} attach="material" />; };
// huequito: volcancito rosado con el agujero oscuro. sup = párpado de arriba
export const A_HUECO = (sup: boolean) => { const w = 0.112, u = Math.acos(1 - 2 * w) / Math.PI; return sup ? u : 2 - u; };
export const Hueco: React.FC<{sup: boolean; cierre: number; luz: number}> = ({sup, cierre, luz}) => {
  const p = margen(A_HUECO(sup), cierre, 0.42), n = V(0.12, sup ? -0.45 : 0.45, 0.86).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n);
  const g = unaVez('volcan', () => { const P = [[0.0, -0.10], [0.030, -0.09], [0.040, -0.02], [0.046, 0.030], [0.062, 0.046], [0.085, 0.040], [0.112, 0.008], [0.145, -0.05], [0.17, -0.14]].map((k) => new THREE.Vector2(k[0], k[1])); return new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(40), 50); });
  return <group position={p} quaternion={q}><mesh geometry={g}><meshPhysicalMaterial color="#d87468" roughness={0.35} clearcoat={1} clearcoatRoughness={0.15} side={THREE.DoubleSide} /></mesh><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 0]}><circleGeometry args={[0.042, 30]} /><meshBasicMaterial color="#120203" /></mesh>
    {luz > 0.01 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} renderOrder={20}><ringGeometry args={[0.165, 0.182, 80]} /><meshBasicMaterial color="#ffc93a" transparent opacity={luz} {...SUMA} depthWrite={false} depthTest={false} toneMapped={false} /></mesh>}</group>;
};

// ---------- corte del saquito y el conducto (1 unidad = 2 mm; nariz hacia -x, ojo hacia +x) ----------
export const CAJA = [-12.5, 13.5, -21, 8.5];
const SDF = `
uniform float uHin,uTap; float sg(vec2 p,vec2 a,vec2 b,float r1,float r2){ vec2 q=p-a,d=b-a; float h=clamp(dot(q,d)/dot(d,d),0.,1.); return length(q-d*h)-mix(r1,r2,h); }
float sn(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float lago(vec2 p){ float x=p.x-4.75,h=max(0.,x)*.42+.02*x*x; return max(abs(p.y-1.35-.05*x)-h,-x*.8)*.85; }
float vias(vec2 p){ float c=sg(p,vec2(6.1,1.9),vec2(6.1,2.75),.17,.20); c=sn(c,sg(p,vec2(6.1,2.75),vec2(5.2,3.15),.21,.21),.10); c=sn(c,sg(p,vec2(5.2,3.15),vec2(.5,1.75),.21,.26),.10);
  float e=sg(p,vec2(6.1,.85),vec2(6.1,.0),.17,.20); e=sn(e,sg(p,vec2(6.1,.0),vec2(5.2,-.38),.21,.21),.10); e=sn(e,sg(p,vec2(5.2,-.38),vec2(.5,1.05),.21,.26),.10); return min(c,e); }
float tubo(vec2 p){ float w=.10*sin(p.y*1.3)+.05*sin(p.y*3.1+1.); float s=sg(p,vec2(.05,3.3),vec2(-.1,-1.4),1.12+uHin*.95,.80+uHin*.75)+w*.5; float ta=1.-.97*uTap*exp(-pow((p.y+4.6)/1.15,2.)); float d=sg(p,vec2(-.1,-1.6),vec2(-.25,-5.6),.62*ta,.60*ta); d=min(d,sg(p,vec2(-.25,-5.6),vec2(-1.0,-10.2),.60,.66)); d=min(d,sg(p,vec2(-1.0,-10.2),vec2(-2.1,-11.4),.66,.80)); return sn(s,d+w*.45,.55); }
float nariz(vec2 p){ vec2 q=abs(p-vec2(-6.2,-17.6))-vec2(4.1,10.0); float b=length(max(q,0.))+min(max(q.x,q.y),0.)-1.1; b+=.22*sin(p.y*.8)+.10*sin(p.y*2.1); float c=sg(p,vec2(-.4,-8.6),vec2(-3.3,-8.1),1.0,.80); c=sn(c,sg(p,vec2(-3.3,-8.1),vec2(-5.1,-9.6),.80,.95),.5); c=sn(c,sg(p,vec2(-5.1,-9.6),vec2(-4.9,-11.9),.95,.85),.5); c=sn(c,sg(p,vec2(-4.9,-11.9),vec2(-3.9,-12.4),.85,.6),.4); return max(b,-c); }
float hu(vec2 p){ return min(min(sn(vias(p),tubo(p),.22),lago(p)),sn(tubo(p),nariz(p),.25)); }
float hon(vec2 p){ float s=hu(p); if(s>0.) return .07*smoothstep(.22,0.,s); float D=mix(1.15,3.2,smoothstep(-8.,-12.,p.y)); return -D*(1.-exp(s*2.3/mix(1.,1.7,smoothstep(-8.,-12.,p.y)))); }`;
const corteG = () => unaVez('corteG', () => { const [x0, x1, y0, y1] = CAJA, h = 0.05, nx = Math.round((x1 - x0) / h), ny = Math.round((y1 - y0) / h), g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, nx, ny); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); return g; });
export type EC = {hin: number; tap: number; rojo: number; agua: number; nivel: number; turbio: number; t: number};
const usoU = () => ({uHin: {value: 0}, uTap: {value: 0}, uRo: {value: 0}, uA: {value: 0}, uN: {value: -99}, uTu: {value: 0}, uT: {value: 0}});
type UU = ReturnType<typeof usoU>;
const pon = (u: UU, e: EC) => { u.uHin.value = e.hin; u.uTap.value = e.tap; u.uRo.value = e.rojo; u.uA.value = e.agua; u.uN.value = e.nivel; u.uTu.value = e.turbio; u.uT.value = e.t; };
export const Corte: React.FC<{e: EC}> = ({e}) => {
  const m = useMemo(() => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#fff', roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${SDF}`).replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.z=hon(position.xy); vO=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uRo,uA,uN,uTu,uT; ${RUIDO} ${SDF}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 p=vO.xy; float s0=hu(p), dt=min(tubo(p),vias(p)), dn=nariz(p); float n1=fb(vec3(p*1.4,1.)), n2=fb(vec3(p*5.,2.)), n3=fb(vec3(p*16.,3.));
          vec3 muc=mix(${vec('#c9564f')},${vec('#ee9a8c')},n2), sub=mix(${vec('#8c2a2a')},${vec('#b84a44')},n2);
          float cel=abs(rn(vec3(p*2.3+.5*n2,7.))-.5)*2.; vec3 hue=mix(${vec('#a0583c')},${vec('#e2c698')},smoothstep(.06,.46,cel+.10*(n3-.5))); hue*=.80+.28*n1;
          float fi=.5+.5*sin(p.y*9.+n1*9.+p.x*1.2); vec3 mus=mix(${vec('#7a1f20')},${vec('#c05a4e')},fi*.6+.4*n2);
          float gr=1.-smoothstep(.0,.30,abs(fb(vec3(p*2.2,11.))-.5)*2.); vec3 gra=mix(${vec('#e8b85c')},${vec('#a86a24')},gr);
          vec3 co=mix(hue,mix(mus,gra,smoothstep(.45,.6,fb(vec3(p*.7,5.)))),smoothstep(2.0,3.4,p.x+1.4*(n1-.5)-.12*min(0.,p.y+2.)));
          float cap=min(dt-.55-.25*n1,dn-1.0-.5*n1); cap=min(cap,lago(p)-.55); co=mix(sub,co,smoothstep(-.05,.10,cap)); co=mix(muc,co,smoothstep(.16,.24,s0)); co=mix(${vec('#ffd0c0')},co,smoothstep(.0,.075,abs(s0-.03)));
          if(s0<0.){ float pro=clamp(-vO.z/2.6,0.,1.); co=mix(${vec('#ea8a7c')},${vec('#8a2824')},pro)*(.78+.45*n2); float ve=abs(fb(vec3(p*1.9,vO.z*2.+4.))-.5)*2.; co=mix(co,${vec('#7a0f14')},smoothstep(.08,.0,ve)*.55); }
          float inf=uRo*exp(-pow(max(0.,dt)/(.9+uHin),2.))*smoothstep(-6.5,-4.,p.y); co=mix(co,vec3(.72,.035,.025)*(.7+.6*n2),inf*.8);
          vec2 q0=(p-vec2(.5,-5.))/vec2(13.5,15.); co*=mix(1.,.25,smoothstep(.65,1.05,length(q0)));
          diffuseColor.rgb=co;`)
        .replace('#include <normal_fragment_maps>', `{ vec2 p=vO.xy; float e=.03; float a=hon(p+vec2(e,0.))-hon(p-vec2(e,0.)), b=hon(p+vec2(0.,e))-hon(p-vec2(0.,e)); vec3 N=vec3(-a/(2.*e),-b/(2.*e),1.); float l=length(N.xy); N.xy*=min(1.,3./max(l,1e-3));
          float am=hu(p)<0.?.13:.08; float k=fb(vec3(p*4.,1.)),d=.05; N.xy-=am*vec2(fb(vec3((p+vec2(d,0.))*4.,1.))-k,fb(vec3((p+vec2(0.,d))*4.,1.))-k)/d*.5; normal=normalize((viewMatrix*vec4(normalize(N),0.)).xyz); nonPerturbedNormal=normal; }`)
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.4); outgoingLight+=vec3(1.,.42,.3)*fr*.10; outgoingLight+=vec3(1.,.10,.05)*uRo*(.5+.5*sin(uT*7.))*.22*exp(-pow(max(0.,abs(tubo(vO.xy))-.1)/1.1,2.))*smoothstep(-6.5,-4.,vO.y);
          #include <opaque_fragment>`); };
    q.customProgramCacheKey = () => 'corteL'; return Object.assign(q, {u}); }, []);
  pon(m.u, e); return <mesh geometry={corteG()} material={m} />;
};
// el agua dentro del corte: entra por los huequitos, llena el saco y baja por el conducto hasta la nariz
export const AguaCorte: React.FC<{e: EC}> = ({e}) => {
  const m = useMemo(() => { const u = usoU(), q = new THREE.MeshPhysicalMaterial({color: '#08202e', roughness: 0.16, clearcoat: 0.55, clearcoatRoughness: 0.2, transparent: true, depthWrite: false});
    q.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${SDF}`).replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.z=-.34*(1.-exp(hon(position.xy)*.8))-.02; vO=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; uniform float uRo,uA,uN,uTu,uT; ${RUIDO} ${SDF}
        float cam(vec2 p){ if(p.y>-1.6) return p.x>.6&&vias(p)<.1?clamp((6.2-p.x)/5.6,0.,1.):1.+clamp((2.2-p.y)/3.8,0.,1.); if(p.y>-10.4) return 2.+(-1.6-p.y)/8.8; return 3.+clamp((-10.4-p.y)/9.5,0.,1.); }
        float cho(vec2 p){ vec2 q=p+vec2(.11*sin(p.y*1.9+uT*2.3)+.05*sin(p.y*4.3+uT*5.),.05*sin(p.x*3.-uT*3.));
          float a=sg(q,vec2(1.6,2.05),vec2(.35,1.35),.24,.30); a=sn(a,sg(q,vec2(1.6,.85),vec2(.35,.75),.24,.30),.25); a=sn(a,sg(q,vec2(.35,1.2),vec2(-.25,-.6),.32,.30),.3); a=sn(a,sg(q,vec2(-.25,-.6),vec2(-.12,-1.8),.30,.30),.2); a=min(a,sg(q,vec2(-.12,-1.8),vec2(-.25,-5.6),.30,.32)); a=min(a,sg(q,vec2(-.25,-5.6),vec2(-1.0,-10.2),.32,.34)); a=sn(a,sg(q,vec2(-1.0,-10.2),vec2(-2.0,-11.8),.34,.36),.2); a=sn(a,sg(q,vec2(-2.0,-11.8),vec2(-2.5,-15.),.36,.30),.2); return min(a,sg(q,vec2(-2.5,-15.),vec2(-3.1,-23.),.30,.40)); }
        // 1 = hay agua
        float hay(vec2 p){ float s=hu(p); if(s>-.012) return 0.; if(lago(p)<0.) return 1.; float av=smoothstep(uA+.03,uA-.06,cam(p)+.04*sin(p.y*5.+p.x*3.+uT*5.));
          float c=smoothstep(.07,-.07,cho(p)); c=max(c,smoothstep(.05,-.02,vias(p))*smoothstep(1.0,1.5,p.x)); float ni=smoothstep(.07,-.07,p.y-uN-.05*sin(p.x*4.+uT*4.)-.03*sin(p.x*9.-uT*6.))*smoothstep(-4.95,-4.65,p.y); c*=1.-uTap*smoothstep(-4.2,-4.8,p.y);
          return max(c*av,ni); }`)
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float ag=hay(vO.xy); if(ag<.03) discard;')
        .replace('#include <normal_fragment_maps>', `{ vec2 p=vO.xy; float e=.05; float g0=-.4*exp(2.5*hu(p)); vec2 g=vec2(-.4*exp(2.5*hu(p+vec2(e,0.)))-g0,-.4*exp(2.5*hu(p+vec2(0.,e)))-g0)/e; vec2 gh=vec2(hay(p+vec2(e,0.))-ag,hay(p+vec2(0.,e))-ag)/e*.16; vec2 fl=p.x>1.&&p.y>-1.2?vec2(3.,0.):vec2(0.,3.); vec3 q=vec3(p*1.5+fl*uT*.6,uT*.3); float k=fb(q),d=.12; vec2 ri=vec2(fb(q+vec3(d,0.,0.))-k,fb(q+vec3(0.,d,0.))-k)/d; normal=normalize((viewMatrix*vec4(normalize(vec3(-g*.9-gh-ri*.30,1.)),0.)).xyz); nonPerturbedNormal=normal; }`)
        .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),1.6); vec3 az=${vec('#1f9dff')}; outgoingLight=outgoingLight*.7+az*(.42+fr*1.1); vec2 pf=vO.xy; float br=fb(vec3(pf*vec2(3.,1.6)+(pf.x>1.&&pf.y>-1.2?vec2(uT*3.,0.):vec2(0.,uT*3.2)),1.)); outgoingLight+=vec3(.75,.93,1.)*smoothstep(.50,.95,br)*.55*(1.-uTu); float tu=uTu*smoothstep(-6.,-4.5,vO.y)*smoothstep(3.4,1.2,vO.x); outgoingLight=mix(outgoingLight,mix(${vec('#8a7a2a')},${vec('#e6d684')},fb(vec3(vO.xy*2.4+vec2(0.,uT*.2),3.)))*.85+outgoingLight*.25,tu*.85);
          #include <opaque_fragment>
          gl_FragColor.a=ag*clamp(.66+fr*.35+.3*smoothstep(.5,.95,br)+tu*.4,0.,.95);`); };
    q.customProgramCacheKey = () => 'aguaCorteL'; return Object.assign(q, {u}); }, []);
  pon(m.u, e); return <mesh geometry={corteG()} material={m} renderOrder={6} />;
};
export {paso};

// bacilo: cápsula algo curva, rugosa y apagada
export const bacilo = () => unaVez('baciL', () => { const g = new THREE.CapsuleGeometry(0.36, 1.15, 14, 26), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.30 * y * y); } g.computeVertexNormals(); return g; });
export const MatBacilo: React.FC = () => { const m = useMemo(() => { const q = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: H('#d8e08a')});
  q.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=mix(vec3(.16,.20,.045),vec3(.44,.46,.14),fb(vO*5.));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 q=vO*8.; float a=fb(q),e=.3; vec3 gr=vec3(fb(q+vec3(e,0,0))-a,fb(q+vec3(0,e,0))-a,fb(q+vec3(0,0,e))-a)/e; vec3 gv=(viewMatrix*vec4(gr,0.)).xyz; normal=normalize(normal-.8*(gv-normal*dot(gv,normal))); }')
      .replace('#include <opaque_fragment>', 'float fr=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.); outgoingLight+=vec3(.55,.62,.25)*fr*.5;\n#include <opaque_fragment>'); };
  q.customProgramCacheKey = () => 'baciL'; return q; }, []); return <primitive object={m} attach="material" />; };
