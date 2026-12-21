// Piezas comunes del video largo 16:9: escena con texto, materiales húmedos, células, cilios/pelo, glóbulos, agua.
import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {azar, clamp, ease} from '../Plano';

export {azar, clamp, ease};
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const mez = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k);
export const paso = (t: number, a: number, b: number) => ease(clamp((t - a) / (b - a)));
export const fib = (n: number) => Array.from({length: n}, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  return V(Math.cos(a) * r, y, Math.sin(a) * r);
});
// ruido suave barato
export const ruido = (x: number, y: number, z = 0) =>
  (Math.sin(x * 1.7 + 1.3 * Math.sin(y * 1.1 + z)) + Math.sin(y * 2.3 + 1.7 * Math.sin(x * 0.9 - z * 1.3)) + Math.sin((x + y) * 1.3 + z * 2.1)) / 3;

const cache = new Map<string, unknown>();
export const unaVez = <T,>(k: string, f: () => T): T => {
  if (!cache.has(k)) cache.set(k, f());
  return cache.get(k) as T;
};

export type P = {t: number; k: number; a: number; b: number}; // t absoluto, k 0..1 dentro del plano
export type Plano = {a: number; fondo?: string; C: React.FC<P>; txt?: Array<[string, number, number?]>; dom?: React.FC<P>};
export const TEAL = 'radial-gradient(ellipse at 50% 38%, #11505c 0%, #08303b 42%, #031218 100%)';
export const NOCHE = 'radial-gradient(ellipse at 50% 42%, #14304a 0%, #081626 45%, #02060c 100%)';
export const CALIDO = 'radial-gradient(ellipse at 50% 42%, #5a2a22 0%, #2a1115 48%, #0b0407 100%)';

const Ambiente: React.FC<{i: number}> = ({i}) => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const g = new THREE.PMREMGenerator(gl);
    scene.environment = g.fromScene(new RoomEnvironment(), 0.04).texture;
    g.dispose();
  }, [gl, scene]);
  (scene as unknown as {environmentIntensity: number}).environmentIntensity = i;
  return null;
};
export const Cam: React.FC<{pos: number[]; mira?: number[]; fov?: number; giro?: number}> = ({pos, mira = [0, 0, 0], fov = 38, giro = 0}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.up.set(Math.sin(giro), Math.cos(giro), 0);
  cam.lookAt(mira[0], mira[1], mira[2]);
  cam.fov = fov;
  cam.near = 0.05;
  cam.updateProjectionMatrix();
  return null;
};
export const Luz: React.FC<{key1?: string; borde?: string; abajo?: string; i?: number; amb?: number}> = ({key1 = '#fff0dc', borde = '#38c6e8', abajo = '#ff9a4a', i = 1, amb = 0.35}) => (
  <>
    <ambientLight intensity={amb * i} color="#a8d4de" />
    <directionalLight position={[-3, 5, 4]} intensity={2.6 * i} color={key1} />
    <directionalLight position={[4, 1, -4]} intensity={1.6 * i} color={borde} />
    <pointLight position={[2, -3, 3]} intensity={8 * i} color={abajo} />
  </>
);

// texto pequeño estilo teclado; *palabra* sale en amarillo
export const Letras: React.FC<{texto: string; t: number}> = ({texto, t}) => {
  let n = Math.floor(t / 0.04);
  return (
    <div style={{position: 'absolute', bottom: 80, width: '100%', textAlign: 'center', fontFamily: "'Mont', 'Montserrat', sans-serif", fontWeight: 800, fontSize: 64, letterSpacing: 3, color: '#fff', textShadow: '0 3px 6px rgba(0,0,0,.9), 0 4px 26px rgba(0,0,0,.95)'}}>
      {texto.split('*').map((s, i) => {
        const x = s.slice(0, Math.max(0, n));
        n -= s.length;
        return <span key={i} style={{color: i % 2 ? '#ffd02e' : '#fff'}}>{x}</span>;
      })}
    </div>
  );
};

// calidad: aa = antialias, dpr = resolución del 3D, simple = sin doble capa de barniz
export const CAL = {aa: true, dpr: 1, simple: false};
export const Escena: React.FC<{p: Plano; t: number; b: number; primero: boolean; ultimo: boolean}> = ({p, t, b, primero, ultimo}) => {
  const {width, height} = useVideoConfig();
  const k = clamp((t - p.a) / (b - p.a));
  const dc = Math.min(primero ? 9 : t - p.a, ultimo ? 9 : b - t);
  const g = clamp(1 - dc / 0.12);
  const args = {t, k, a: p.a, b};
  return (
    <AbsoluteFill style={{background: p.fondo ?? TEAL}}>
      <AbsoluteFill style={{filter: g > 0.02 ? `blur(${g * 14}px)` : undefined, transform: `scale(${1 + 0.1 * g})`}}>
        <ThreeCanvas width={width} height={height} dpr={CAL.dpr} gl={{antialias: CAL.aa, alpha: true}}>
          <Ambiente i={0.35} />
          <p.C {...args} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 55%, rgba(0,4,8,.7) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(0,4,8,.55) 0%, transparent 24%)'}} />
      {p.dom && <p.dom {...args} />}
      {(p.txt ?? []).map(([s, a, z], i) => (t >= a && t < (z ?? p.txt?.[i + 1]?.[1] ?? b) ? <Letras key={i} texto={s} t={t - a} /> : null))}
    </AbsoluteFill>
  );
};

// ---------- geometría ----------
export const pintar = (g: THREE.BufferGeometry, f: (v: THREE.Vector3, c: THREE.Color, i: number) => void) => {
  const p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set('#ffffff');
    f(v, c, i);
    p.setXYZ(i, v.x, v.y, v.z);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  coser(g);
  return g;
};
// normales suaves también en la costura de la malla (vértices repetidos en el mismo punto)
export function coser(g: THREE.BufferGeometry) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, grupos = new Map<string, number[]>();
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e4)).join();
    const e = grupos.get(k); if (e) e.push(i); else grupos.set(k, [i]);
  }
  for (const e of grupos.values()) {
    if (e.length < 2) continue;
    const ns = e.map((i) => new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)));
    e.forEach((i, j) => {
      const m = new THREE.Vector3();
      for (const q of ns) if (q.dot(ns[j]) > 0.5) m.add(q);
      if (m.lengthSq() > 0) { m.normalize(); n.setXYZ(i, m.x, m.y, m.z); }
    });
  }
  return g;
}
export type Forma = (d: THREE.Vector3) => THREE.Vector3;
// superficie cubierta de células redondeadas
export const pielCelular = (key: string, forma: Forma, o: {n?: number; u?: number; v?: number; amp?: number; ancho?: number; surco?: string; piel?: string; claro?: string; nucleo?: string; semilla?: number; jitter?: number} = {}) => unaVez(key, () => {
  const {n = 330, u = 300, v = 190, amp = 0.05, ancho = 0.13, surco = '#93452f', piel = '#dd9468', claro = '#ffd9ae', nucleo = '#a8472f', semilla = 0, jitter = 0.075} = o;
  const cel = fib(n).map((p, i) => p.add(V(azar(i + semilla) - 0.5, azar(i + 400 + semilla) - 0.5, azar(i + 800 + semilla) - 0.5).multiplyScalar(jitter)).normalize());
  const [cs, cp, cc, cn] = [surco, piel, claro, nucleo].map((x) => new THREE.Color(x));
  const esc = Math.sqrt(330 / n);
  const d = new THREE.Vector3();
  return pintar(new THREE.SphereGeometry(1, u, v), (p, c) => {
    d.copy(p).normalize();
    let a = 9, b = 9, k = 0;
    for (let j = 0; j < n; j++) {
      const e = cel[j], q = (d.x - e.x) ** 2 + (d.y - e.y) ** 2 + (d.z - e.z) ** 2;
      if (q < a) { b = a; a = q; k = j; } else if (q < b) b = q;
    }
    a = Math.sqrt(a); b = Math.sqrt(b);
    const domo = Math.sin((clamp((b - a) / (ancho * esc)) * Math.PI) / 2) ** 1.3;
    p.copy(forma(d.clone())).multiplyScalar(1 - amp * 0.7 + amp * domo);
    c.copy(cs).lerp(cp, domo).lerp(cc, 0.4 * azar(k + 50) * domo).lerp(cn, 0.6 * Math.exp(-((a / (0.022 * esc)) ** 4)));
  });
});
// tubo con radio variable
export const barrido = (c: THREE.Curve<THREE.Vector3>, r: (u: number, a: number) => number, nu = 120, nv = 28, aplana = 1) => {
  const f = c.computeFrenetFrames(nu, false), pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const p = c.getPointAt(i / nu);
    for (let j = 0; j <= nv; j++) {
      const a = (j / nv) * Math.PI * 2, R = r(i / nu, a);
      const q = p.clone().addScaledVector(f.normals[i], Math.cos(a) * R).addScaledVector(f.binormals[i], Math.sin(a) * R * aplana);
      pos.push(q.x, q.y, q.z);
      if (i < nu && j < nv) { const m = i * (nv + 1) + j; idx.push(m, m + 1, m + nv + 1, m + 1, m + nv + 2, m + nv + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  coser(g);
  return g;
};
export const curva = (pts: number[][]) => new THREE.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])));

const simple = ({clearcoat, clearcoatRoughness, sheen, sheenColor, roughness = 0.42, ...r}: Record<string, unknown>) => ({...r, roughness: (roughness as number) * (1 - 0.35 * ((clearcoat as number) ?? 0.45))});
export const Humedo: React.FC<Record<string, unknown>> = (p) => (CAL.simple ? <meshStandardMaterial {...simple(p)} /> : <meshPhysicalMaterial roughness={0.42} clearcoat={0.45} clearcoatRoughness={0.35} {...p} />);

// contorno luminoso
export const Borde: React.FC<{geo: THREE.BufferGeometry; color?: string; color2?: string; f?: number; pot?: number; escala?: number | [number, number, number]; suave?: boolean}> = ({geo, color = '#4dd8ff', color2, f = 1, pot = 2.6, escala = 1.004, suave}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {c1: {value: new THREE.Color(color2 ?? color)}, c2: {value: new THREE.Color(color)}, f: {value: 1}},
    vertexShader: `varying vec3 n; varying vec3 v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*${suave ? 'position' : 'normal'}); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform vec3 c1; uniform vec3 c2; uniform float f; varying vec3 n; varying vec3 v; void main(){ float k=pow(1.-abs(dot(normalize(n),normalize(v))),${pot.toFixed(2)}); gl_FragColor=vec4(mix(c1,c2,smoothstep(-.4,.6,n.y)),k*f); }`,
  }), [color, color2, pot, suave]);
  m.uniforms.f.value = f;
  return <mesh geometry={geo} scale={escala} material={m} />;
};

// ---------- cilios / pelo ----------
type Pelo = {n: number; largo: number; grosor?: number; raiz: string; punta: string; op?: number; quieto?: boolean};
export const Pelaje: React.FC<{k: string; forma: Forma; t: number; o: Pelo; filtro?: (d: THREE.Vector3) => boolean; vel?: number}> = ({k, forma, t, o, filtro, vel = 9}) => {
  const geo = useMemo(() => unaVez('pelo' + k, () => {
    const base = new THREE.CylinderGeometry(0.0018, 0.0042, 1, 3, o.quieto ? 3 : 6, true).translate(0, 0.5, 0);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    const r: number[] = [], dd: number[] = [], s: number[] = [];
    fib(o.n).forEach((d, i) => {
      d.add(V(azar(i + 3) - 0.5, azar(i + 9e3) - 0.5, azar(i + 2e4) - 0.5).multiplyScalar(0.03)).normalize();
      if (filtro && !filtro(d)) return;
      const p = forma(d.clone()), e = 0.02;
      const l = Math.abs(d.y) < 0.9 ? V(0, 1, 0).cross(d).normalize() : V(1, 0, 0).cross(d).normalize();
      const m = d.clone().cross(l).normalize();
      const q1 = forma(d.clone().addScaledVector(l, e).normalize()).sub(p), q2 = forma(d.clone().addScaledVector(m, e).normalize()).sub(p);
      const nn = q1.cross(q2).normalize();
      if (nn.dot(d) < 0) nn.negate();
      r.push(...p.multiplyScalar(0.985).toArray()); dd.push(...nn.toArray()); s.push(azar(i + 77));
    });
    g.setAttribute('raiz', new THREE.InstancedBufferAttribute(new Float32Array(r), 3));
    g.setAttribute('dir', new THREE.InstancedBufferAttribute(new Float32Array(dd), 3));
    g.setAttribute('sem', new THREE.InstancedBufferAttribute(new Float32Array(s), 1));
    g.instanceCount = s.length;
    return g;
  }), [k]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {uT: {value: 0}, cR: {value: new THREE.Color(o.raiz)}, cP: {value: new THREE.Color(o.punta)}},
    transparent: !o.quieto, depthWrite: !!o.quieto, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 raiz; attribute vec3 dir; attribute float sem; uniform float uT; varying float vH; varying float vL; varying float vS;
      void main(){ float h=position.y; vec3 at=vec3(-1.,0.,0.); at=normalize(at-dir*dot(at,dir)+1e-4); vec3 la=cross(dir,at);
        float fa=uT+raiz.x*7.+raiz.y*2.5+sem*.9; float ang=${o.quieto ? '1.5+.5*sin(sem*40.)' : '.35+.85*(sin(fa)+.35*sin(2.*fa))'};
        float L=${o.largo.toFixed(3)}*(.75+.5*sem); float c=h*h*ang;
        vec3 e=raiz+dir*(h*L*(1.-.28*abs(c)))+at*(c*L*.85)+la*(.12*L*h*sin(fa*.5+sem*6.));
        vec4 m=modelViewMatrix*vec4(e+(la*position.x+at*position.z)*${(o.grosor ?? 1).toFixed(2)},1.); vH=h; vS=sem;
        vL=.35+.65*clamp(dot(normalize(normalMatrix*dir),normalize(vec3(-.5,.8,.4))),0.,1.); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform vec3 cR; uniform vec3 cP; varying float vH; varying float vL; varying float vS; void main(){ vec3 c=mix(cR,cP,smoothstep(.1,.8,vH))*(.45+vL)*(.8+.4*vS); gl_FragColor=vec4(c,${o.quieto ? '1.' : `${(o.op ?? 0.8).toFixed(2)}*(1.-.55*vH)`}); }`,
  }), [k]);
  mat.uniforms.uT.value = t * vel;
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
};

// ---------- xenobot ----------
export const formaBot: Forma = (d) => {
  const h = 1 + 0.05 * Math.sin(d.x * 3 + 1) * Math.sin(d.y * 4) - 0.22 * Math.exp(-d.distanceToSquared(V(0.75, -0.35, 0.55).normalize()) / 0.12);
  return V(d.x * 1.22, d.y * 0.92, d.z).multiplyScalar(h);
};
const HERIDA = V(0.0, 0.25, 1).normalize();
const geoBot = (humano: boolean, conHerida: boolean) => {
  const g0 = pielCelular(humano ? 'antro' : 'xeno', formaBot, humano ? {n: 210, surco: '#8a3550', piel: '#e58f9e', claro: '#ffd6d8', nucleo: '#8a2f5a', semilla: 9} : {});
  if (!conHerida) return g0;
  const g = unaVez('herida' + humano, () => g0.clone());
  if (!g.morphAttributes.position) { // herida que se cierra
    const p = g.attributes.position, m = new Float32Array(p.count * 3), v = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      d.set(v.x / 1.22, v.y / 0.92, v.z).normalize();
      const x = d.x - HERIDA.x - 0.08 * Math.sin(d.y * 9), y = (d.y - HERIDA.y) / 0.55;
      const h = d.z > 0 ? Math.exp(-((x / 0.13) ** 2) - y ** 4) : 0;
      v.multiplyScalar(1 - 0.5 * h + (d.z > 0 ? 0.05 * Math.exp(-(((Math.abs(x) - 0.2) / 0.07) ** 2) - y ** 4) : 0)).toArray(m, i * 3);
    }
    g.morphAttributes.position = [new THREE.BufferAttribute(m, 3)];
  }
  return g;
};
export const Bot: React.FC<{t: number; humano?: boolean; herida?: number; brillo?: number; cilios?: number; oscuro?: number}> = ({t, humano = false, herida, brillo = 0.28, cilios = 5200, oscuro = 0}) => {
  const g = useMemo(() => geoBot(humano, herida !== undefined), [humano, herida !== undefined]);
  const vivo = 1 - oscuro;
  return (
    <group>
      <mesh geometry={g} key={herida === undefined ? 'n' : 'h'} {...(herida === undefined ? {} : {morphTargetInfluences: [herida]})}>
        <Humedo vertexColors color={new THREE.Color(vivo, vivo, vivo)} roughness={0.5} clearcoat={0.35} sheen={0.6} sheenColor="#ffb27a" emissive={humano ? '#7a1c30' : '#7a2c10'} emissiveIntensity={brillo * vivo} />
      </mesh>
      {herida === undefined && <Borde geo={g} suave color="#4dd8ff" color2="#ff8c33" f={0.7} pot={3} />}
      {cilios > 0 && <Pelaje k={'bot' + cilios + humano + (herida === undefined ? '' : 'h')} forma={formaBot} t={t} filtro={herida === undefined ? undefined : (d) => d.z < 0 || Math.abs(d.x - HERIDA.x) > 0.24 || Math.abs(d.y - HERIDA.y) > 0.6} o={{n: cilios, largo: humano ? 0.27 : 0.2, raiz: humano ? '#f0a0a8' : '#d9804d', punta: '#c0f2ff'}} />}
    </group>
  );
};

// ---------- partículas ----------
const texPunto = () => unaVez('punto', () => {
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) d.set([255, 255, 255, 255 * clamp(1 - Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 32) ** 2], i * 4);
  const t = new THREE.DataTexture(d, n, n);
  t.needsUpdate = true;
  return t;
});
export const Puntos: React.FC<{n: number; tam: number; op?: number; color?: string; f: (i: number) => [number, number, number]; brillo?: (i: number) => number; encima?: boolean}> = ({n, tam, op = 1, color = '#bfeaf2', f, brillo, encima}) => {
  const g = useMemo(() => {
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    return q;
  }, [n]);
  const p = g.attributes.position as THREE.BufferAttribute, c = g.attributes.color as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    p.setXYZ(i, ...f(i));
    if (brillo) { const b = brillo(i); c.setXYZ(i, b, b, b); }
  }
  p.needsUpdate = true; c.needsUpdate = true;
  return (
    <points geometry={g} frustumCulled={false}>
      <pointsMaterial map={texPunto()} size={tam} vertexColors transparent opacity={op} depthWrite={false} depthTest={!encima} color={color} blending={THREE.AdditiveBlending} />
    </points>
  );
};
export const Agua: React.FC<{avance: number; color?: string; op?: number}> = ({avance, color, op = 1}) => {
  const f = (s: number, z: number) => (i: number): [number, number, number] => [((((azar(i + s) * 18 - avance) % 18) + 18) % 18) - 9, (azar(i + s + 500) - 0.5) * 10, (azar(i + s + 900) - 0.5) * z - 1];
  return <><Puntos n={420} tam={0.045} op={0.75 * op} color={color} f={f(1, 9)} /><Puntos n={45} tam={0.32} op={0.12 * op} color={color} f={f(3000, 8)} /></>;
};

// ---------- instancias (glóbulos, células sueltas) ----------
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S1 = new THREE.Vector3(), P1 = new THREE.Vector3();
export type Inst = {p: [number, number, number]; r?: [number, number, number]; s?: number | [number, number, number]; c?: THREE.Color | string};
export const Instancias: React.FC<{geo: THREE.BufferGeometry; n: number; f: (i: number) => Inst; children: React.ReactNode}> = ({geo, n, f, children}) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < n; i++) {
      const o = f(i), s = o.s ?? 1;
      M.compose(P1.set(...o.p), Q.setFromEuler(E.set(...(o.r ?? [0, 0, 0]))), typeof s === 'number' ? S1.setScalar(s) : S1.set(...s));
      m.setMatrixAt(i, M);
      if (o.c) m.setColorAt(i, new THREE.Color(o.c));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, undefined, n]} frustumCulled={false}>{children}</instancedMesh>;
};
export const geoGlobulo = () => unaVez('globulo', () => {
  const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const r = Math.min(1, Math.hypot(p.getX(i), p.getZ(i))), s = Math.sign(p.getY(i));
    p.setY(i, s * 0.5 * Math.sqrt(1 - r * r) * (0.35 + 1.45 * r * r) );
  }
  coser(g);
  return g;
});
export const esfera = (u = 24, v = 16) => unaVez(`esf${u}-${v}`, () => new THREE.SphereGeometry(1, u, v));

// placa de piel vista de cerca: poros, arrugas y color por vértice
export const placaPiel = (key: string, w: number, h: number, nu: number, nv: number, color: (x: number, y: number, c: THREE.Color) => void, ola = 0.16) => unaVez(key, () => {
  const g = new THREE.PlaneGeometry(w, h, nu, nv);
  const cel: number[][] = [];
  const paso1 = 0.17;
  for (let y = -h / 2; y < h / 2 + paso1; y += paso1) for (let x = -w / 2; x < w / 2 + paso1; x += paso1) cel.push([x + (azar(cel.length) - 0.5) * 0.15, y + (azar(cel.length + 5e3) - 0.5) * 0.15]);
  const cols = Math.ceil((w + paso1) / paso1 - 1e-6);
  return pintar(g, (p, c) => {
    const ix = Math.round((p.x + w / 2) / paso1), iy = Math.round((p.y + h / 2) / paso1);
    let a = 9, b = 9;
    for (let j = iy - 2; j <= iy + 2; j++) for (let i = ix - 2; i <= ix + 2; i++) {
      const e = i >= 0 && i < cols ? cel[j * cols + i] : undefined;
      if (!e) continue;
      const q = Math.hypot(p.x - e[0], p.y - e[1]);
      if (q < a) { b = a; a = q; } else if (q < b) b = q;
    }
    const domo = Math.sin((clamp((b - a) / 0.09) * Math.PI) / 2);
    color(p.x, p.y, c);
    c.multiplyScalar(0.88 + 0.12 * domo);
    p.z = 0.013 * domo + ola * ruido(p.x * 0.8, p.y * 0.8) + 0.02 * ruido(p.x * 4, p.y * 5);
  });
});
