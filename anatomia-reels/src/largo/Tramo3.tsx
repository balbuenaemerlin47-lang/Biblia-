// 7:05,5 – 8:25,1 · xenobots, antrobots y el "tercer estado"
import React from 'react';
import * as THREE from 'three';
import {geoPulmon} from '../Suprarrenales';
import {Agua, azar, barrido, Borde, Bot, Cam, CALIDO, clamp, curva, ease, esfera, fib, formaBot, geoGlobulo, Humedo, Instancias, Luz, mez, NOCHE, P, pielCelular, pintar, Plano, paso, Puntos, ruido, unaVez, V} from './Kit';

const Silueta: React.FC<P> = ({t, a, k}) => {
  const v = paso(t, a + 2.2, a + 4.6);
  return (
    <>
      <Cam pos={mez([1.4, -0.3, 6.6], [-0.5, 0.3, 4.6], ease(k))} fov={40} />
      <ambientLight intensity={0.05 + 0.25 * v} color="#a8d4de" />
      <directionalLight position={[1.5, 2.5, -5]} intensity={5} color="#6fe0ff" />
      <directionalLight position={[-3, 5, 4]} intensity={2.2 * v} color="#fff0dc" />
      <pointLight position={[2, -3, 3]} intensity={7 * v} color="#ff9a4a" />
      <Puntos n={1} tam={11} op={0.38} color="#3fb8d8" f={() => [0.2, 0.3, -3]} />
      <group rotation={[0.1 * t, 0.12 * t, 0.1]}><Bot t={t} oscuro={0.93 * (1 - v)} /></group>
      <Agua avance={t * 0.4} />
    </>
  );
};
const MasExtrano: React.FC<P> = ({t, k}) => (
  <>
    <Cam pos={mez([-2.6, 0.5, 1.6], [1.5, 1.0, 2.7], ease(k))} mira={mez([-0.6, 0.1, 0], [0.2, 0, 0], ease(k))} fov={42} giro={mez([0.25], [-0.05], ease(k))[0]} />
    <Luz />
    <Bot t={t} />
    <Agua avance={t * 0.4} />
  </>
);

// ---- rana ----
const verrugas = (x: number, y: number, z: number) => { let s = 0; for (let i = 0; i < 46; i++) { const d = V(azar(i) * 3.4 - 1.4, azar(i + 60) * 1.6 - 0.3, azar(i + 120) * 2.8 - 1.4); const r = 0.07 + 0.09 * azar(i + 9); s = Math.max(s, Math.exp(-(((x - d.x) ** 2 + (y - d.y) ** 2 + (z - d.z) ** 2) / (r * r)))); } return s; };
const geoRana = () => unaVez('rana', () => pintar(new THREE.SphereGeometry(1, 300, 200), (p, c) => {
  const d = p.clone();
  const f = clamp(d.x); // morro
  p.set(d.x * (1.75 + 0.15 * f), d.y * (0.78 - 0.2 * f), d.z * (1.25 - 0.32 * f));
  const boca = Math.exp(-(((d.y + 0.16 - 0.1 * Math.abs(d.z)) / 0.03) ** 2)) * clamp((d.x - 0.05) * 5);
  const v = verrugas(p.x, p.y, p.z), n = ruido(p.x * 3, p.y * 3, p.z * 3);
  const arriba = clamp(d.y * 2.2 + 0.75);
  const cuenca = Math.exp(-((p.x - 0.72) ** 2 + (p.y - 0.42) ** 2 + (Math.abs(p.z) - 0.6) ** 2) / 0.13);
  p.multiplyScalar(1 + 0.16 * cuenca + 0.075 * v * arriba - 0.045 * boca + 0.01 * ruido(p.x * 14, p.y * 14, p.z * 14) + 0.0055 * Math.sin(p.x * 62 + 3 * ruido(p.x * 5, p.z * 5, p.y * 5)) * Math.sin(p.z * 58 + p.y * 52 + 3 * ruido(p.z * 5, p.x * 5, p.y * 4)));
  const mancha = clamp((ruido(p.x * 2.2 + 4, p.z * 2.4, p.y * 2) - 0.12) * 5);
  c.set('#d8cda0').lerp(new THREE.Color('#6f8a42'), arriba).lerp(new THREE.Color('#33401f'), 0.8 * mancha * arriba).lerp(new THREE.Color('#a5a868'), 0.5 * v * arriba);
  c.multiplyScalar((0.9 + 0.12 * n) * (1 - 0.65 * boca));
}));
const Ojo: React.FC<{s: number; t: number}> = ({s, t}) => {
  const par = Math.exp(-(((t - 436.6) / 0.09) ** 2)); // parpadeo
  return (
    <group position={[0.78, 0.45, s * 0.66]} rotation={[0, s > 0 ? 0.75 : Math.PI - 0.75, 0]} scale={0.3}>
      <mesh geometry={unaVez('ojoR', () => pintar(new THREE.SphereGeometry(1, 260, 180).rotateX(Math.PI / 2), (p, c) => {
        const r = Math.hypot(p.x, p.y), a = Math.atan2(p.y, p.x);
        const pup = Math.hypot(p.x / 0.5, p.y / 0.24);
        c.set('#e0a828').lerp(new THREE.Color('#5a3408'), clamp(0.45 + 0.45 * Math.sin(a * 83 + 6 * Math.sin(a * 11 + r * 9)) * Math.min(1, r * 1.3) * 0.8 + 0.2 * Math.sin(r * 40 + 4 * Math.sin(a * 23)) + (r - 0.55)));
        if (r > 0.9 || p.z < 0) c.set('#1c1408');
        if (p.z > 0) c.lerp(new THREE.Color('#ffe070'), Math.exp(-(((pup - 1.12) / 0.09) ** 2)));
        if (p.z > 0) c.lerp(new THREE.Color('#020202'), clamp((1.03 - pup) / 0.05));
      }))}><meshPhysicalMaterial vertexColors roughness={0.08} clearcoat={1} clearcoatRoughness={0.02} /></mesh>
      <mesh scale={1.07} rotation={[-0.75 + 1.35 * par, 0, 0]} geometry={unaVez('parp', () => new THREE.SphereGeometry(1, 60, 30, 0, Math.PI * 2, 0, Math.PI * 0.42))}><Humedo color="#4a6b2c" side={THREE.DoubleSide} roughness={0.4} /></mesh>
    </group>
  );
};
const Rana: React.FC<P> = ({t, k}) => (
  <>
    <Cam pos={mez([2.05, 0.9, 1.95], [1.75, 0.85, 1.6], ease(k))} mira={mez([0.82, 0.2, 0.5], [0.78, 0.42, 0.62], ease(k))} fov={36} />
    <Luz borde="#8fe8ff" abajo="#d8e070" />
    <group rotation={[0, -0.05, 0.08]}>
      <mesh geometry={geoRana()}><Humedo vertexColors roughness={0.5} clearcoat={0.55} clearcoatRoughness={0.3} /></mesh>
      <Ojo s={1} t={t} /><Ojo s={-1} t={t} />
      {[-1, 1].map((s) => <mesh key={s} position={[1.72, 0.17, s * 0.14]} scale={[0.03, 0.025, 0.035]} geometry={esfera()}><meshBasicMaterial color="#1a2a10" /></mesh>)}
      <mesh position={[0.75, -0.36 + 0.025 * Math.sin(t * 7), 0]} scale={[0.7, 0.3, 0.72]} geometry={esfera(40, 30)}><Humedo color="#d8cda0" roughness={0.3} clearcoat={0.9} /></mesh>
    </group>
    <Puntos n={70} tam={0.05} op={0.7} f={(i) => [(azar(i) - 0.5) * 8, (azar(i + 9) - 0.5) * 5 + 0.1 * Math.sin(t + i), (azar(i + 19) - 0.5) * 5]} />
  </>
);

// ---- célula suelta y placa de laboratorio ----
const Sueltas: React.FC<{n: number; f: (i: number) => {p: [number, number, number]; s: number}; op?: number; color?: string}> = ({n, f, color = '#e8a47c'}) => (
  <>
    <Instancias geo={esfera(20, 14)} n={n} f={(i) => { const q = f(i); return {...q, s: q.s * 0.42}; }}><Humedo color="#a8472f" /></Instancias>
    <Instancias geo={esfera(20, 14)} n={n} f={f}><meshPhysicalMaterial color={color} transparent opacity={0.62} roughness={0.25} clearcoat={0.8} depthWrite={false} emissive="#7a2c10" emissiveIntensity={0.2} /></Instancias>
  </>
);
const vidrio = () => unaVez('vidrio', () => new THREE.LatheGeometry([[0, -0.32], [2.55, -0.32], [2.62, -0.28], [2.62, 0.34], [2.55, 0.36], [2.5, 0.32], [2.5, -0.2], [0, -0.22]].map((p) => new THREE.Vector2(p[0], p[1])), 120));
const Placa: React.FC<{color?: string}> = ({color = '#d8406a'}) => (
  <>
    <mesh position={[0, -0.05, 0]}><cylinderGeometry args={[2.48, 2.48, 0.3, 100]} /><meshPhysicalMaterial color={color} transparent opacity={0.6} roughness={0.12} clearcoat={1} depthWrite={false} /></mesh>
    <mesh geometry={vidrio()}><meshPhysicalMaterial color="#d8f2ff" transparent opacity={0.24} roughness={0.03} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.56, 0.035, 10, 120]} /><meshPhysicalMaterial color="#e8fbff" roughness={0.05} clearcoat={1} emissive="#8fdcff" emissiveIntensity={0.3} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.36, 0]}><circleGeometry args={[14, 64]} /><meshPhysicalMaterial color="#06222b" roughness={0.75} envMapIntensity={0.3} /></mesh>
    <pointLight position={[0, -0.25, 0]} intensity={2.5} color="#ffd0e0" />
  </>
);
const EnPlaca: React.FC<P> = ({t, k}) => (
  <>
    <Cam pos={mez([0.6, 2.9, 5.0], [0.2, 1.7, 2.9], ease(k))} mira={[0, -0.05, 0]} fov={42} />
    <Luz borde="#8fe8ff" />
    <Placa />
    <Sueltas n={190} f={(i) => { const r = 2.2 * Math.sqrt(azar(i)), q = azar(i + 300) * 6.28 + t * 0.03; return {p: [r * Math.cos(q), 0.06 + 0.02 * Math.sin(t * 2 + i), r * Math.sin(q)], s: 0.075 + 0.03 * azar(i + 7)}; }} />
  </>
);

// ---- las células se juntan ----
const NCEL = 330;
const DIR = fib(NCEL);
const SeUnen: React.FC<P> = ({t, a, k}) => {
  const listo = paso(t, 445.2, 445.7);
  return (
    <>
      <Cam pos={mez([0.6, 0.8, 7.4], [0.6, 0.35, 4.7], ease(k))} fov={40} />
      <Luz />
      <group rotation={[0, 0.16 * (t - a), 0.05]}>
        {listo < 1 && <Sueltas n={NCEL} f={(i) => {
          const dest = formaBot(DIR[i].clone()).multiplyScalar(0.93);
          const r = 2.4 + 3.6 * azar(i + 4), o = V(azar(i) - 0.5, (azar(i + 70) - 0.5) * 0.75, azar(i + 140) - 0.5).normalize().multiplyScalar(r);
          const v = ease(clamp((t - a - 0.7 - 1.3 * azar(i + 33)) / 1.7));
          const giro = (1 - v) * 1.1;
          const p = o.lerp(dest, v).applyAxisAngle(V(0, 1, 0), giro);
          p.y += 0.06 * (1 - v) * Math.sin(t * 2 + i);
          return {p: p.toArray() as [number, number, number], s: (0.125 + 0.03 * azar(i + 8)) * (1 - 0.35 * listo)};
        }} />}
        {listo > 0 && <group scale={0.9 + 0.1 * listo}><Bot t={t} brillo={0.28 + 0.9 * (1 - paso(t, 445.6, 446.6)) * listo} /></group>}
      </group>
      <Agua avance={t * 0.4} />
    </>
  );
};
const tejido = () => unaVez('tejido', () => pielCelular('tejidoB', (d) => V(d.x * 4.2, d.y * 0.42, d.z * 2.4), {n: 420, u: 220, v: 150, surco: '#3a5a34', piel: '#8fae6a', claro: '#d8e0a0', nucleo: '#3a5a34', semilla: 5}));
const Separado: React.FC<P> = ({t, a, k}) => {
  const e = ease(clamp((t - a - 0.2) / 4.6));
  return (
    <>
      <Cam pos={mez([0.8, 0.3, 6.8], [0.9, 0.9, 6.0], k)} mira={mez([0, -0.4, 0], [0.4, 0.1, 0], ease(k))} fov={42} />
      <Luz abajo="#c8e070" />
      <group position={[-0.6 - 0.6 * e, -2.0 - 0.5 * e, -0.6]} rotation={[0.1, 0.2, 0.08]}><mesh geometry={tejido()}><Humedo vertexColors clearcoat={0.8} /></mesh></group>
      <group position={mez([-0.5, -0.75, 0], [0.9, 0.55, 0.4], e) as [number, number, number]} rotation={[t * 0.5, 0.2, 0.35 * (1 - e)]} scale={0.95}><Bot t={t} cilios={4000} /></group>
      <Agua avance={t * 0.8} />
    </>
  );
};

// ---- los tres planos de la muestra aprobada ----
const Nombre: React.FC<P> = ({t, a, k}) => {
  const e = 1 - (1 - k) ** 3, x = t - a;
  return <><Cam pos={mez([0.9, 0.5, 7.6], [0.35, 0.25, 4.5], e)} /><Luz /><Agua avance={t * 0.5} /><group rotation={[0.1 * x, -0.35 + 0.12 * x, 0.12]}><Bot t={t} /></group></>;
};
const Cilios: React.FC<P> = ({t, k}) => (
  <><Cam pos={mez([-0.95, 1.62, 1.35], [0.75, 1.5, 1.3], ease(k))} mira={mez([-0.5, 0.92, 0], [0.45, 0.9, 0], ease(k))} fov={36} giro={0.08} /><Luz /><Agua avance={t * 0.5} /><Bot t={t} /></>
);
const Nadan: React.FC<P> = ({t, a, k}) => (
  <><Cam pos={mez([-1.0, 0.7, 5.3], [0.6, 0.3, 4.9], k)} mira={mez([-0.8, 0, 0], [0.55, -0.05, 0], k)} fov={40} /><Luz /><Agua avance={t * 1.1} />
    <group position={[-2.2 + 3.7 * k, 0.02 + 0.22 * Math.sin(k * 3.2), 0]} rotation={[(t - a) * 0.8 + 1, 0.1, 0.16 * Math.cos(k * 3.2)]}><Bot t={t} /></group></>
);
const Recogen: React.FC<P> = ({t, a, k}) => {
  const bx = -2.6 + 3.9 * k;
  return (
    <>
      <Cam pos={mez([-0.6, 1.5, 5.4], [1.3, 1.0, 5.0], k)} mira={mez([-0.6, -0.1, 0], [1.1, 0, 0], k)} fov={42} />
      <Luz />
      <group position={[bx, 0, 0]} rotation={[t * 0.9, 0, 0]}><Bot t={t} cilios={4000} /></group>
      <Instancias geo={unaVez('grano', () => new THREE.IcosahedronGeometry(1, 1))} n={260} f={(i) => {
        const x0 = -1.2 + 4.6 * azar(i), y0 = (azar(i + 40) - 0.5) * 2.3, z0 = (azar(i + 80) - 0.5) * 2.3;
        const frente = bx + 1.38 + 0.4 * azar(i + 7), v = clamp((frente - x0) / 0.8);
        return {p: [Math.max(x0, frente), y0 * (1 - 0.62 * v), z0 * (1 - 0.62 * v)], r: [i + t * v, i * 2 + t * v, 0], s: 0.055 + 0.045 * azar(i + 3), c: ['#4fd0e8', '#f0c84a', '#e86a9a'][i % 3]};
      }}><Humedo roughness={0.3} clearcoat={0.8} emissive="#ffffff" emissiveIntensity={0.04} /></Instancias>
      <Agua avance={t * 1.0} />
    </>
  );
};
const SeCura: React.FC<P> = ({t, a, k}) => {
  const h = 1 - paso(t, a + 0.85, a + 1.9);
  return (
    <>
      <Cam pos={mez([0.9, 0.7, 3.4], [0.2, 0.45, 2.7], ease(k))} mira={[0, 0.12, 0.5]} fov={44} />
      <Luz />
      <Bot t={t} herida={h} />
      <Puntos n={70} tam={0.2} op={0.9 * Math.sin(Math.PI * clamp((t - a - 0.7) / 1.4))} color="#ffd080" f={(i) => [(azar(i) - 0.5) * 0.4 + 0.08 * Math.sin(i), 0.23 + (azar(i + 20) - 0.5) * 0.9, 1.0 + 0.1 * azar(i + 50)]} brillo={(i) => 0.5 + 0.5 * Math.sin(t * 9 + i)} />
      <Agua avance={t * 0.4} />
    </>
  );
};
const Copias: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([0.4, 0.9, 5.4], [-0.3, 1.0, 8.0], ease(k))} fov={42} />
    <Luz />
    <group rotation={[t * 0.4, 0.2, 0.1]}><Bot t={t} cilios={4000} /></group>
    {[[-2.7, 0.75, 0.2], [2.7, 0.5, -0.4], [-2.1, -1.15, 0.7], [2.2, -1.1, 0.6]].map((c, j) => {
      const ini = 469.0 + 0.4 * j, v = paso(t, ini, ini + 1.0), l = paso(t, ini + 0.75, ini + 1.15);
      return (
        <group key={j} position={c as [number, number, number]}>
          {l < 1 && <Sueltas n={60} f={(i) => { const d = fib(60)[i], r = 0.45 * v + (0.75 + 0.7 * azar(i + j * 60)) * (1 - v); return {p: [d.x * r * 1.2, d.y * r, d.z * r], s: 0.1 * (1 - 0.4 * l)}; }} />}
          {l > 0 && <group scale={0.5 * (0.85 + 0.15 * l)} rotation={[t * 0.8 + j, j, 0]}><Bot t={t + j} cilios={1800} brillo={0.28 + 0.8 * (1 - paso(t, ini + 1, ini + 1.8))} /></group>}
        </group>
      );
    })}
    <Agua avance={t * 0.4} />
  </>
);

// ---- pulmón humano → antrobot ----
const arbol = () => unaVez('arbolP', () => {
  const o: THREE.BufferGeometry[] = [];
  const rama = (p: THREE.Vector3, d: THREE.Vector3, r: number, L: number, n: number, s: number) => {
    const q = p.clone().addScaledVector(d, L), m = p.clone().addScaledVector(d, L / 2).add(V((azar(s) - 0.5) * 0.08, 0, (azar(s + 1) - 0.5) * 0.08));
    o.push(barrido(new THREE.CatmullRomCurve3([p, m, q]), (u) => r * (1 - 0.25 * u), 8, 8));
    if (n < 5) for (const g of [-1, 1]) rama(q, d.clone().applyAxisAngle(V(0, 0, 1), g * (0.45 + 0.25 * azar(s + 3))).applyAxisAngle(V(0, 1, 0), (azar(s + 5) - 0.5) * 1.6).normalize(), r * 0.68, L * 0.74, n + 1, s * 2 + (g > 0 ? 1 : 2));
  };
  for (const g of [-1, 1]) rama(V(0, 0.75, 0), V(g * 0.85, -0.6, 0).normalize(), 0.12, 0.54, 0, g > 0 ? 3 : 7);
  o.push(barrido(curva([[0, 2.1, 0], [0, 1.4, 0], [0, 0.72, 0]]), (u) => 0.17 + 0.016 * Math.sin(u * 75), 120, 18));
  return o;
});
const Pulmones: React.FC<P> = ({t, a, k}) => {
  const v = ease(clamp((t - 474.6) / 1.0)), aire = 1 + 0.03 * Math.sin((t - a) * 2.6);
  return (
    <>
      <Cam pos={mez([0.8, 0.2, 5.4], [0.75, 0.05, 1.7], v)} mira={mez([0, 0.15, 0], [0.75, 0, 0], v)} fov={42} />
      <Luz borde="#8fe0ff" abajo="#ff9a8a" amb={0.5} />
      <group rotation={[0, -0.25 + 0.1 * (t - a), 0]}>
        {arbol().map((g, i) => <mesh key={i} geometry={g}><Humedo color="#f0c0b0" emissive="#c84a3a" emissiveIntensity={0.25} /></mesh>)}
        {[-1, 1].map((s) => <group key={s} position={[s * 0.92, -0.05, 0]} scale={[-s * 1.75 * aire, 1.45 * aire, 1.2 * aire]}>
          <mesh geometry={geoPulmon}><meshPhysicalMaterial color="#f08a90" transparent opacity={0.3} roughness={0.35} clearcoat={0.7} depthWrite={false} side={THREE.DoubleSide} /></mesh>
          <Borde geo={geoPulmon} color="#ffd0d0" color2="#ff7a80" f={0.8} pot={2} escala={1} />
        </group>)}
      </group>
      <Agua avance={t * 0.3} color="#ffd8d8" op={0.6} />
    </>
  );
};
const Antrobot: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([-0.6, 0.4, 3.0], [0.6, 0.5, 4.9], ease(clamp(k * 1.4)))} fov={42} />
    <Luz borde="#8fe0ff" abajo="#ff8a9a" />
    <group position={[-0.4 + 0.25 * (t - a), 0, 0]} rotation={[t * 0.6, 0.2, 0.1]}><Bot t={t} humano /></group>
    <Agua avance={t * 1.0} />
  </>
);

// ---- neuronas que se reconectan ----
const NEUR = unaVez('neur', () => {
  const o: Array<{g: THREE.BufferGeometry; cruza: boolean; c?: THREE.CatmullRomCurve3}> = [], somas: number[][] = [];
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = s * (1.75 + 2.6 * azar(i + 10 * s + 30)), z = (i - 3) * 0.75 + (azar(i + 5) - 0.5) * 0.4, y = -0.05 + 0.12 * azar(i);
    somas.push([x, y, z]);
    for (let j = 0; j < 6; j++) {
      const q = (j / 6) * 6.28 + azar(i * 6 + j), L = 0.8 + 0.8 * azar(i * 7 + j + s);
      const X = x + Math.cos(q) * L;
      if (Math.abs(X) < 0.85) continue;
      o.push({cruza: false, g: barrido(curva([[x, y, z], [x + Math.cos(q + 0.2) * L * 0.45, y + 0.12, z + Math.sin(q + 0.2) * L * 0.45], [X, y - 0.02, z + Math.sin(q) * L]]), (u) => 0.085 * (1 - u) ** 1.4 + 0.02, 26, 8)});
    }
  }
  for (let i = 0; i < 8; i++) {
    const z = (i - 3.5) * 0.55, c = curva([[-2.0, 0, z], [-1.0, 0.1, z + 0.25 * (azar(i) - 0.5)], [0, 0.12 + 0.1 * azar(i + 4), z * 0.85], [1.0, 0.1, z + 0.4 * (azar(i + 8) - 0.5)], [2.0, 0, z + 0.2]]);
    o.push({cruza: true, c, g: barrido(c, (u) => 0.032 + 0.008 * Math.sin(u * 60), 90, 8)});
  }
  return {o, somas};
});
const Neuronas: React.FC<P> = ({t, a, k}) => {
  const llega = ease(clamp((t - a) / 1.9)), crece = ease(clamp((t - 479.9) / 2.2));
  return (
    <>
      <Cam pos={mez([1.8, 3.3, 5.4], [-0.8, 2.3, 4.4], ease(k))} mira={[0, 0.1, 0]} fov={42} />
      <Luz borde="#7f9bff" abajo="#5fe0a0" amb={0.45} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}><circleGeometry args={[14, 64]} /><meshPhysicalMaterial color="#051c25" roughness={0.8} envMapIntensity={0.3} /></mesh>
      {NEUR.o.map((n, i) => {
        if (n.cruza) { // crece desde los dos lados hacia el centro
          const total = n.g.index!.count, mitad = Math.floor((total / 2) * crece / 48) * 48;
          return crece > 0.02 && [0, 1].map((l) => <mesh key={`${i}${l}`} geometry={unaVez(`neu${i}${l}`, () => n.g.clone())} onUpdate={(m) => m.geometry.setDrawRange(l ? total - mitad : 0, mitad)}><Humedo color="#6ff0b0" emissive="#20d080" emissiveIntensity={0.7} /></mesh>);
        }
        return <mesh key={i} geometry={n.g}><Humedo color="#58c890" emissive="#108050" emissiveIntensity={0.35} /></mesh>;
      })}
      <Instancias geo={esfera(28, 20)} n={NEUR.somas.length} f={(i) => ({p: NEUR.somas[i] as [number, number, number], s: [0.24, 0.19, 0.22]})}><Humedo color="#7fe0a8" emissive="#18a060" emissiveIntensity={0.4} /></Instancias>
      <Puntos n={48} tam={0.3} op={crece} color="#b0ffd8" f={(i) => NEUR.o[NEUR.o.length - 8 + (i % 8)].c!.getPoint((azar(i) + t * 0.5) % 1).toArray() as [number, number, number]} />
      <group position={mez([0.6, 1.9, 2.4], [0, 0.66, 0.1], llega) as [number, number, number]} rotation={[t * 0.4 * (1 - 0.6 * llega), 0.3, 0]} scale={0.62}><Bot t={t} humano cilios={3000} /></group>
      <Agua avance={t * 0.3} op={0.7} />
    </>
  );
};

// ---- tercer estado: vida | algo en medio | muerte ----
const Celula: React.FC<{x: number; viva: number; t: number; esc: number}> = ({x, viva, t, esc}) => {
  const g = unaVez('celG', () => pintar(new THREE.SphereGeometry(1, 80, 60), (p) => { p.multiplyScalar(1 + 0.035 * ruido(p.x * 3, p.y * 3, p.z * 3)); }));
  const c = new THREE.Color('#5a6268').lerp(new THREE.Color('#3fd8c0'), viva);
  return (
    <group position={[x, 0, 0]} scale={Math.max(0.001, esc) * (1 + 0.02 * viva * Math.sin(t * 3))} rotation={[0.2, t * 0.2 * viva, 0]}>
      <mesh geometry={g}><meshPhysicalMaterial color={c} transparent opacity={0.3} roughness={0.2} clearcoat={0.8} depthWrite={false} /></mesh>
      <Borde geo={g} color={viva ? '#9ffff0' : '#8a969c'} f={0.25 + 0.75 * viva} pot={2} escala={1} />
      <mesh geometry={esfera(40, 30)} scale={0.38} position={[0.1, 0.05, 0]}><Humedo color={viva ? '#ffb84a' : '#4a4f54'} emissive="#ff9a20" emissiveIntensity={0.7 * viva} /></mesh>
      <Instancias geo={unaVez('mito', () => new THREE.CapsuleGeometry(0.055, 0.14, 6, 12))} n={22} f={(i) => { const d = fib(22)[i], r = 0.68 + 0.12 * azar(i); return {p: [d.x * r, d.y * r, d.z * r], r: [azar(i) * 6 + t * viva, azar(i + 4) * 6, 0]}; }}><Humedo color={viva ? '#ff8a6a' : '#565b60'} emissive="#ff5a30" emissiveIntensity={0.35 * viva} /></Instancias>
    </group>
  );
};
const Tercer: React.FC<P> = ({t, a, k}) => {
  const lados = paso(t, 488.4, 489.0);
  return (
    <>
      <Cam pos={mez([0.4, 0.3, 4.4], [0, 0.2, 7.4], ease(clamp((t - a) / 5.6)))} fov={42} />
      <Luz borde="#5fb8ff" i={0.95} />
      <group rotation={[t * 0.3, 0.2 * t, 0.1]} scale={0.9}><Bot t={t} /></group>
      <Celula x={-3.1} viva={1} t={t} esc={lados * 1.02} />
      <Celula x={3.1} viva={0} t={t} esc={paso(t, 489.6, 490.2) * 1.02} />
      <Agua avance={t * 0.3} op={0.7} />
    </>
  );
};
const domTercer: React.FC<P> = ({t}) => (
  <>
    {([['VIDA', 488.9, 24, '#7ff5e0'], ['MUERTE', 489.9, 76, '#a8b4ba'], ['¿?', 491.0, 50, '#ffd02e']] as Array<[string, number, number, string]>).map(([s, i, x, c]) => (
      <div key={s} style={{position: 'absolute', top: 190, left: `${x - 15}%`, width: '30%', textAlign: 'center', fontFamily: "'Mont', 'Montserrat', sans-serif", fontWeight: 800, fontSize: 60, letterSpacing: 4, color: c, opacity: clamp((t - i) / 0.25), textShadow: '0 4px 20px rgba(0,0,0,.9)'}}>{s}</div>
    ))}
  </>
);

const Laboratorio: React.FC<P> = ({t, k}) => {
  const n = paso(t, 496.3, 496.8), o = paso(t, 497.2, 497.7), s = paso(t, 498.1, 498.6);
  return (
    <>
      <Cam pos={mez([-1.0, 2.7, 5.4], [0.7, 1.5, 3.7], ease(k))} mira={[0, 0.15, 0]} fov={42} />
      <Luz borde="#8fe8ff" />
      <Placa color="#e8869a" />
      {[[0, 0, 0.42], [-1.35, 0.6, 0.24], [1.3, 0.75, 0.27], [0.8, -1.2, 0.22], [-1.0, -1.1, 0.2]].map((q, i) => <group key={i} position={[q[0] + 0.12 * Math.sin(t + i), 0.16 + q[2] * 0.4, q[1]]} rotation={[t * 0.6, t * 0.35 + i, 0]} scale={q[2]}><Bot t={t + i} cilios={i ? 1300 : 3000} /></group>)}
      <Puntos n={110} tam={0.15} op={n} color="#ffc84a" f={(i) => { const v = (azar(i) + t * 0.45) % 1; return [(azar(i + 9) - 0.5) * 3.4, 2.2 - 2.0 * v, (azar(i + 19) - 0.5) * 3]; }} />
      <Instancias geo={esfera(16, 12)} n={60} f={(i) => { const v = (azar(i + 2) + t * 0.3) % 1; return {p: [(azar(i + 29) - 0.5) * 3.8, 0 + 1.6 * v, (azar(i + 39) - 0.5) * 3.4], s: 0.045 * o * (1 - v) + 0.001}; }}><meshPhysicalMaterial color="#a8f0ff" transparent opacity={0.6} roughness={0.05} clearcoat={1} emissive="#5fd8ff" emissiveIntensity={0.4} /></Instancias>
      {s > 0 && [0, 1, 2].map((i) => { const v = (t * 0.8 + i / 3) % 1; return <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]} scale={0.4 + 2 * v}><ringGeometry args={[0.97, 1, 80]} /><meshBasicMaterial color="#8fffe0" transparent opacity={0.8 * s * (1 - v)} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>; })}
    </>
  );
};

// ---- medicina: el bot lleva una cápsula dentro de un vaso ----
const tunel = () => unaVez('tunel3', () => pintar(new THREE.CylinderGeometry(2.5, 2.5, 34, 90, 180, true).rotateZ(Math.PI / 2), (p, c) => {
  const a = Math.atan2(p.y, p.z), n = ruido(a * 4, p.x * 0.7) * 0.5 + ruido(a * 9, p.x * 2.5) * 0.25;
  p.y *= 1 + 0.05 * n; p.z *= 1 + 0.05 * n;
  c.set('#7e1b26').lerp(new THREE.Color('#d9605c'), 0.5 + 0.5 * n);
}));
const Medicina: React.FC<P> = ({t, a, k}) => {
  const bx = -3.2 + 6.2 * ease(clamp((t - a) / 4.4)), deja = paso(t, 503.6, 504.5);
  return (
    <>
      <Cam pos={mez([bx - 2.6, 0.9, 1.9], [bx - 1.4, 0.7, 2.1], k)} mira={[bx + 1.0, -0.1, -0.3]} fov={58} />
      <ambientLight intensity={0.55} color="#ffb8a8" />
      <pointLight position={[bx - 1.6, 1.4, 1.6]} intensity={14} color="#ffe6d0" />
      <pointLight position={[4.6, 0, 0]} intensity={16 + 20 * deja} color={deja > 0.4 ? '#7fffd0' : '#ff7a5a'} />
      <mesh geometry={tunel()} position={[3, 0, 0]}><Humedo vertexColors side={THREE.BackSide} roughness={0.5} /></mesh>
      <group position={[bx, -0.1, -0.2]} rotation={[t * 0.8, 0, 0]} scale={0.62}><Bot t={t} humano cilios={3000} /></group>
      <group position={mez([bx + 1.05, 0.0, 0.05], [5.0, -0.1, -0.1], deja) as [number, number, number]} rotation={[0.2, 0.3, Math.PI / 2 + 0.2]} scale={1.35}>
        <mesh position={[0, 0.13, 0]}><capsuleGeometry args={[0.16, 0.24, 12, 28]} /><meshPhysicalMaterial color="#f4fbff" roughness={0.15} clearcoat={1} /></mesh>
        <mesh position={[0, -0.12, 0]}><capsuleGeometry args={[0.168, 0.2, 12, 28]} /><meshPhysicalMaterial color="#20c8b0" emissive="#10e0c0" emissiveIntensity={0.5} roughness={0.15} clearcoat={1} /></mesh>
      </group>
      <Instancias geo={geoGlobulo()} n={120} f={(i) => { const r = 0.9 + 1.25 * Math.sqrt(azar(i)), q = azar(i + 300) * 6.28; const X = ((azar(i + 60) * 18 + t * 0.9) % 18) - 5, Y = r * Math.cos(q), Z = r * Math.sin(q) - 0.2; const tapa = Z > -0.1 && Math.abs(Y) < 1.5 && X < bx + 2.2; return {p: [X, Y, tapa ? -1.2 - azar(i) : Z], r: [azar(i) * 6 + t * 0.6, azar(i + 6) * 6, azar(i + 8) * 6 + t * 0.4], s: 0.22}; }}><Humedo color="#c81e28" emissive="#5a0508" emissiveIntensity={0.45} /></Instancias>
      <Puntos n={90} tam={0.35} op={deja} color="#7fffd0" f={(i) => { const d = fib(90)[i], r = 0.2 + 1.8 * deja * azar(i + 5); return [5.0 + d.x * r, d.y * r, d.z * r]; }} />
    </>
  );
};

export const TRAMO3: Plano[] = [
  {a: 425.5, fondo: NOCHE, C: Silueta, txt: [['¿QUÉ ES ESTAR *VIVO*?', 427.8]]},
  {a: 430.5, C: MasExtrano, txt: [['LO MÁS *EXTRAÑO*', 431.7]]},
  {a: 434.7, C: Rana, txt: [['AÑO *2021*', 435.4, 437.7], ['CÉLULAS DE *RANA*', 437.8]]},
  {a: 439.0, C: EnPlaca, txt: [['VIVAS EN EL *LABORATORIO*', 439.5]]},
  {a: 441.4, C: SeUnen, txt: [['SE UNIERON *SOLAS*', 443.8, 445.2], ['UN SER *NUEVO*', 445.3]]},
  {a: 446.6, C: Separado, txt: [['LEJOS DE *SU CUERPO*', 447.6, 450.5], ['OTRA FORMA DE *VIVIR*', 450.6]]},
  {a: 452.25, C: Nombre, txt: [['*XENOBOT*', 453.0]]},
  {a: 454.15, C: Cilios, txt: [['*CILIOS*: PELITOS QUE LO MUEVEN', 455.2]]},
  {a: 457.85, C: Nadan, txt: [['ANTES: *MOVER MOCO*', 458.9, 460.7], ['AHORA: *NADAR*', 460.8]]},
  {a: 462.5, C: Recogen, txt: [['RECOGEN *PARTÍCULAS*', 463.3]]},
  {a: 465.55, C: SeCura, txt: [['SE CURAN *SOLOS*', 465.9]]},
  {a: 467.75, C: Copias, txt: [['GUARDAN *INFORMACIÓN*', 468.4, 469.6], ['CONTROLAN SUS *COPIAS*', 469.7]]},
  {a: 472.35, fondo: CALIDO, C: Pulmones, txt: [['DE *PULMÓN HUMANO*', 474.0]]},
  {a: 475.5, C: Antrobot, txt: [['*ANTROBOTS*', 475.9]]},
  {a: 477.95, C: Neuronas, txt: [['SE *REPARAN* A SÍ MISMOS', 478.4, 480.1], ['Y AYUDAN A LAS *NEURONAS*', 480.2]]},
  {a: 482.7, fondo: NOCHE, C: Tercer, dom: domTercer, txt: [['UN *TERCER ESTADO*', 487.1]]},
  {a: 493.3, C: Laboratorio, txt: [['SOLO EN EL *LABORATORIO*', 494.4, 496.4], ['*NUTRIENTES*', 496.5, 497.3], ['*OXÍGENO*', 497.35, 498.1], ['*SEÑALES* CORRECTAS', 498.2]]},
  {a: 499.5, fondo: CALIDO, C: Medicina, txt: [['¿*MEDICINA* DEL FUTURO?', 501.0]]},
];
