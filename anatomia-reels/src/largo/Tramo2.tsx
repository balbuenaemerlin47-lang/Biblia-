// 4:46,3 – 5:51,3 · núcleo, ADN, genes que se abren, ratón, pez cebra, chip, gráfica, embrión, cáncer, transcriptoma
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Agua, azar, barrido, Borde, Cam, clamp, curva, ease, esfera, fib, Forma, Humedo, Instancias, Luz, mez, NOCHE, P, Pelaje, pielCelular, pintar, Plano, paso, Puntos, ruido, unaVez, V} from './Kit';

const MORADO = 'radial-gradient(ellipse at 50% 42%, #3a2560 0%, #170f33 46%, #05030f 100%)';
const ORO = '#ffc04a';

// ---- núcleo con cromatina ----
const HEBRAS = unaVez('hebras', () => Array.from({length: 9}).map((_, h) => {
  const pts: number[][] = [];
  let p = V(azar(h) - 0.5, azar(h + 20) - 0.5, azar(h + 40) - 0.5);
  const d = V(1, 0, 0);
  for (let i = 0; i < 26; i++) {
    d.add(V(azar(h * 99 + i) - 0.5, azar(h * 99 + i + 300) - 0.5, azar(h * 99 + i + 600) - 0.5).multiplyScalar(1.7)).normalize();
    p = p.clone().addScaledVector(d, 0.42);
    if (p.length() > 1.45) { p.setLength(1.45); d.addScaledVector(p, -0.8).normalize(); }
    pts.push(p.toArray());
  }
  return curva(pts);
}));
const geoHebras = () => unaVez('geoHebras', () => HEBRAS.map((c) => barrido(c, (u) => 0.045 + 0.02 * Math.sin(u * 420), 300, 7)));
const LUCES = unaVez('lucesN', () => Array.from({length: 130}).map((_, i) => HEBRAS[i % 9].getPointAt(azar(i + 5))));
const membrana = () => unaVez('membrana', () => pintar(new THREE.SphereGeometry(1.75, 120, 80), (p, c) => { c.set('#8d7be8'); p.multiplyScalar(1 + 0.012 * ruido(p.x * 4, p.y * 4, p.z * 4)); }));
const POROS = fib(240);
const Nucleo: React.FC<{t: number; luz: (i: number) => number; abierta?: number; tono?: string}> = ({t, luz, abierta = 0, tono = '#7f8fe8'}) => (
  <group rotation={[0.15, t * 0.14, 0]}>
    {geoHebras().map((g, i) => <mesh key={i} geometry={g}><Humedo color={new THREE.Color(tono).offsetHSL((azar(i) - 0.5) * 0.12, 0, (azar(i + 9) - 0.5) * 0.1)} roughness={0.35} /></mesh>)}
    <Puntos encima n={LUCES.length} tam={0.5} color={ORO} f={(i) => LUCES[i].toArray() as [number, number, number]} brillo={(i) => luz(i)} />
    <Puntos encima n={LUCES.length} tam={0.16} color="#fff6d8" f={(i) => LUCES[i].toArray() as [number, number, number]} brillo={(i) => luz(i)} />
    <mesh geometry={membrana()}><meshPhysicalMaterial color="#8d7be8" transparent opacity={0.1 * (1 - abierta)} roughness={0.2} clearcoat={0.8} depthWrite={false} /></mesh>
    <Borde geo={membrana()} color="#a9b8ff" color2="#c07bff" f={0.9 * (1 - abierta)} pot={2} escala={1} />
    <Instancias geo={unaVez('poro', () => new THREE.TorusGeometry(0.05, 0.018, 7, 14))} n={240} f={(i) => { const q = POROS[i].clone().multiplyScalar(1.76); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), POROS[i])); return {p: q.toArray() as [number, number, number], r: [e.x, e.y, e.z], s: 1 - abierta}; }}><Humedo color="#b9a8ff" transparent opacity={0.55} /></Instancias>
  </group>
);
const EnNucleo: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([1.2, 0.8, 7.5], [0.15, 0.15, 3.2], ease(k))} fov={42} />
    <Luz key1="#efe6ff" borde="#7f9bff" abajo="#c060ff" amb={0.6} />
    <Nucleo t={t} luz={(i) => 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + i))} abierta={paso(k, 0.55, 0.85)} />
    <Agua avance={t * 0.3} color="#c8baff" />
    {a < 0 && null}
  </>
);

// ---- doble hélice sólida ----
const helice = (f: number, R: number, L: number, vueltas: number) => new THREE.CatmullRomCurve3(Array.from({length: vueltas * 14 + 1}).map((_, i, o) => { const u = i / (o.length - 1), q = u * vueltas * Math.PI * 2 + f; return V((u - 0.5) * L, Math.cos(q) * R, Math.sin(q) * R); }));
const geoCadena = (f: number) => unaVez('cad' + f, () => barrido(helice(f, 0.8, 13, 5), (u) => 0.115 + 0.022 * Math.sin(u * 620), 620, 12));
const BASES = ['#e8574a', '#4a9be8', '#f0b53c', '#54c08a'];
const Adn: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([-3.0, 0.7, 3.3], [-0.6, 0.5, 4.4], ease(k))} mira={mez([-1.4, 0, 0], [0.3, 0, 0], ease(k))} fov={40} giro={0.12} />
    <Luz borde="#8f7bff" abajo="#ff8a5a" />
    <group rotation={[(t - a) * 0.6, 0, 0.12]}>
      {[0, 2.4].map((f, j) => <mesh key={f} geometry={geoCadena(f)}><Humedo color={j ? '#5a8fd8' : '#8a6fd8'} clearcoat={0.8} /></mesh>)}
      <Instancias geo={unaVez('base', () => new THREE.CapsuleGeometry(0.06, 1, 5, 12))} n={104} f={(i) => {
        const u = (Math.floor(i / 2) + 0.5) / 52, q = u * 5 * Math.PI * 2, m = i % 2;
        const p1 = V(0, Math.cos(q), Math.sin(q)).multiplyScalar(0.8), p2 = V(0, Math.cos(q + 2.4), Math.sin(q + 2.4)).multiplyScalar(0.8), mid = p1.clone().add(p2).multiplyScalar(0.5);
        const A = m ? p2 : p1, c = A.clone().lerp(mid, 0.5), d = mid.clone().sub(A), L = d.length();
        const par = Math.floor(azar(Math.floor(i / 2)) * 2) * 2;
        return {p: [(u - 0.5) * 13, c.y, c.z], r: [Math.atan2(d.z, d.y), 0, 0], s: [1.2, L * 0.86, 1.2], c: BASES[par + m]};
      }}><Humedo clearcoat={0.8} /></Instancias>
    </group>
    <Agua avance={t * 0.4} />
  </>
);

// ---- cromatina: cuentas que se cierran o se abren ----
const NB = 15;
const Cromatina: React.FC<{t: number; abre: number; cierra?: number; rot?: number}> = ({t, abre, cierra = 0, rot = 0}) => {
  // la zona central se estira y brilla; el resto se compacta
  const zona = (i: number) => Math.exp(-(((i - 7) / 1.7) ** 4)) * abre;
  const xs: number[] = [];
  let x = 0;
  for (let i = 0; i < NB; i++) { xs.push(x); x += 0.98 - 0.12 * cierra + 1.15 * (zona(i) + zona(i + 1)) * 0.5; }
  const cx = xs[7];
  const C = xs.map((v, i) => V(v - cx, (i % 2 ? 1 : -1) * (0.5 + 0.06 * cierra) * (1 - 0.85 * zona(i)) + 0.05 * Math.sin(t * 1.3 + i), 0.28 * Math.sin(i * 1.9) * (1 - zona(i))));
  const pts: THREE.Vector3[] = [], cal: number[] = [];
  C.forEach((c, i) => {
    const w = 1 - 0.95 * zona(i);
    for (let j = 0; j <= 14; j++) {
      const u = j / 14, q = (-0.25 + u * 1.7) * Math.PI * 2;
      const e = c.clone().add(V((u - 0.5) * 0.34, Math.cos(q) * 0.52, Math.sin(q) * 0.52));
      const l = V(c.x + (u - 0.5) * 1.6, 0.18 * Math.sin(u * 6 + i * 2 + t), 0.18 * Math.cos(u * 6 + i * 2 + t));
      pts.push(l.lerp(e, w)); cal.push(zona(i));
    }
  });
  const curv = new THREE.CatmullRomCurve3(pts);
  const g = useMemo(() => {
    const n = 640, q = new THREE.TubeGeometry(curv, n, 0.075, 8, false);
    const cc = new Float32Array(q.attributes.position.count * 3), A = new THREE.Color('#4f8fe0'), B = new THREE.Color('#ffb52e'), c = new THREE.Color();
    // TubeGeometry reparte por longitud de arco; se busca el índice real con getUtoTmapping
    for (let i = 0; i <= n; i++) {
      const tt = curv.getUtoTmapping(i / n, 0) * (cal.length - 1);
      const z = cal[Math.min(cal.length - 1, Math.round(tt))];
      c.copy(A).lerp(B, z);
      for (let j = 0; j <= 8; j++) c.toArray(cc, (i * 9 + j) * 3);
    }
    q.setAttribute('color', new THREE.BufferAttribute(cc, 3));
    return q;
  }, [t, abre, cierra]);
  return (
    <group rotation={[rot, 0, 0]}>
      <mesh geometry={g}><Humedo vertexColors clearcoat={0.8} emissive="#ff9a10" emissiveIntensity={0.12 * abre} /></mesh>
      <Instancias geo={esfera(24, 16)} n={NB * 8} f={(i) => {
        const b = Math.floor(i / 8), j = i % 8, c = C[b], z = zona(b), q = (j % 4) * (Math.PI / 2) + (j > 3 ? 0.78 : 0);
        return {p: [c.x + (j > 3 ? 0.13 : -0.13), c.y * (1 + 2.6 * z) + Math.cos(q) * 0.21 - 1.5 * z, c.z + Math.sin(q) * 0.21 - 0.8 * z], s: 0.235 * (1 - 0.35 * z), c: new THREE.Color(j % 2 ? '#c96a9a' : '#9a62c8').offsetHSL(0, 0, -0.08 * cierra)};
      }}><Humedo clearcoat={0.6} /></Instancias>
      {abre > 0.05 && <Puntos n={60} tam={0.5} op={0.5 * abre} color={ORO} f={(i) => [(azar(i) - 0.5) * 4, (azar(i + 8) - 0.5) * 0.7, (azar(i + 16) - 0.5) * 0.7]} brillo={(i) => 0.5 + 0.5 * Math.sin(t * 3 + i)} />}
    </group>
  );
};
const AbiertoCerrado: React.FC<P> = ({t, k}) => {
  const v = paso(t, 296.2, 297.4); // la cámara se va a lo cerrado
  return (
    <>
      <Cam pos={mez(mez([-1.2, 0.8, 5.2], [0.6, 0.5, 4.6], k), [6.6, 0.6, 4.2], v)} mira={mez([0, 0, 0], [6.2, 0, 0], v)} fov={42} />
      <Luz borde="#8f7bff" />
      <pointLight position={[0, 0.6, 1.4]} intensity={9 * paso(t, 294.2, 295.4) * (1 - v)} color={ORO} />
      <Cromatina t={t} abre={paso(t, 293.9, 295.4)} cierra={v} />
      <Agua avance={t * 0.3} />
    </>
  );
};
const SeCerraba: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([0.4, 0.4, 4.6], [-0.3, 0.3, 6.0], ease(k))} fov={42} />
    <Luz key1="#efe6ff" borde="#7f9bff" abajo="#c060ff" i={1 - 0.72 * paso(t, a + 2.2, a + 4.4)} amb={0.5} />
    <Nucleo t={t} tono="#6f7fd8" luz={(i) => 0.9 * (1 - paso(t, a + 1.4 + azar(i) * 2.3, a + 1.9 + azar(i) * 2.3))} />
  </>
);

// ---- microscopio ----
const Metal: React.FC<{c?: string; r?: number; m?: number}> = ({c = '#e4ebee', r = 0.35, m = 0.15}) => <meshPhysicalMaterial color={c} roughness={r} metalness={m} clearcoat={0.6} />;
const Cil: React.FC<{p: number[]; r: number; r2?: number; h: number; rot?: number[]; c?: string; m?: number}> = ({p, r, r2, h, rot = [0, 0, 0], c, m}) => <mesh position={p as [number, number, number]} rotation={rot as [number, number, number]}><cylinderGeometry args={[r, r2 ?? r, h, 48]} /><Metal c={c} m={m} /></mesh>;
const brazo = () => unaVez('brazo', () => barrido(curva([[-1.15, -1.5, 0], [-1.5, -0.5, 0], [-1.35, 0.7, 0], [-0.55, 1.35, 0], [0.1, 1.4, 0]]), () => 0.27, 70, 24, 1.15));
const Microscopio: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([3.6, 1.6, 7.0], [2.6, 1.0, 5.6], ease(k))} mira={mez([-0.1, -0.15, 0], [0.05, -0.2, 0], ease(k))} fov={42} />
    <Luz borde="#38c6e8" abajo="#ffb060" i={0.85} />
    <group rotation={[0, -0.35 + 0.07 * (t - a), 0]} position={[-0.2, -0.05, 0]}>
      <mesh position={[-0.35, -1.75, 0]} scale={[1.5, 0.2, 1]} geometry={esfera(48, 24)}><Metal /></mesh>
      <mesh geometry={brazo()}><Metal /></mesh>
      <mesh position={[0.1, -0.62, 0]}><boxGeometry args={[1.7, 0.11, 1.35]} /><Metal c="#22303a" r={0.5} /></mesh>
      <mesh position={[-0.85, -0.7, 0]}><boxGeometry args={[0.6, 0.35, 0.5]} /><Metal /></mesh>
      <Cil p={[0.2, 1.05, 0]} r={0.36} h={0.5} />
      <Cil p={[0.2, 0.72, 0]} r={0.42} r2={0.3} h={0.2} c="#22303a" />
      <Cil p={[0.2, 0.2, 0]} r={0.15} r2={0.09} h={0.85} c="#cfd8dc" m={0.85} />
      <Cil p={[-0.14, 0.35, 0.1]} r={0.13} r2={0.09} h={0.6} rot={[0.15, 0, -0.55]} c="#cfd8dc" m={0.85} />
      <Cil p={[0.52, 0.35, 0.1]} r={0.13} r2={0.09} h={0.6} rot={[0.15, 0, 0.55]} c="#cfd8dc" m={0.85} />
      {[-0.17, 0.17].map((z) => <group key={z}><Cil p={[0.72, 1.72, z]} r={0.15} h={1.1} rot={[0, 0, -0.85]} /><Cil p={[1.15, 2.1, z]} r={0.18} h={0.22} rot={[0, 0, -0.85]} c="#22303a" /></group>)}
      <Cil p={[-1.3, -0.95, 0]} r={0.3} h={1.05} rot={[Math.PI / 2, 0, 0]} c="#22303a" />
      <Cil p={[0.2, -1.15, 0]} r={0.26} r2={0.34} h={0.5} c="#22303a" />
      <mesh position={[0.2, -0.55, 0]}><boxGeometry args={[1.05, 0.025, 0.36]} /><meshPhysicalMaterial color="#d8f4ff" transparent opacity={0.5} roughness={0.05} /></mesh>
      <mesh position={[0.2, -0.53, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.14, 32]} /><meshBasicMaterial color="#ffe9b0" /></mesh>
      <mesh position={[0.2, -0.38, 0]}><coneGeometry args={[0.16, 0.34, 32, 1, true]} /><meshBasicMaterial color="#fff0c0" transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    </group>
    <pointLight position={[0.3, -0.2, 0.9]} intensity={3} color="#ffe0a0" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.97, 0]}><circleGeometry args={[14, 64]} /><meshPhysicalMaterial color="#06222b" roughness={0.75} envMapIntensity={0.3} /></mesh>
  </>
);

// ---- ratón ----
const cuerpoR: Forma = (d) => { const s = 0.5 - 0.5 * d.x; return V(d.x * 1.25, d.y * (0.52 + 0.3 * s) + 0.08 * s, d.z * (0.45 + 0.25 * s)); };
const cabezaR: Forma = (d) => { const f = clamp(d.x); return V(d.x * (0.55 + 0.25 * f), d.y * 0.43 * (1 - 0.62 * f * f) - 0.06 * f, d.z * 0.42 * (1 - 0.66 * f * f)); };
const geoForma = (k: string, f: Forma, c: string, c2: string) => unaVez(k, () => pintar(new THREE.SphereGeometry(1, 90, 60), (p, q) => { const y = p.y; p.copy(f(p.clone().normalize())); q.set(c2).lerp(new THREE.Color(c), clamp(y * 1.4 + 0.7)); }));
const oreja = () => unaVez('oreja', () => pintar(new THREE.SphereGeometry(1, 40, 24), (p, c) => { const r = Math.hypot(p.x, p.y); p.z = p.z * 0.12 + 0.35 * r * r; c.set('#e59a90').lerp(new THREE.Color('#8a6a58'), clamp((r - 0.72) * 4)); }));
const Raton: React.FC<P> = ({t, a, k}) => {
  const nariz = 0.012 * Math.sin(t * 34);
  return (
    <>
      <Cam pos={mez([2.6, 0.65, 3.9], [2.75, 0.5, 2.9], ease(k))} mira={mez([0.5, 0.05, 0], [0.95, 0.1, 0], ease(k))} fov={38} />
      <Luz borde="#8fe0ff" abajo="#ffb070" />
      <group position={[-0.2, -0.05 + 0.01 * Math.sin((t - a) * 9), 0]}>
        <mesh geometry={geoForma('ratC', cuerpoR, '#7a5a44', '#c0a48c')}><meshStandardMaterial vertexColors roughness={0.95} /></mesh>
        <Pelaje k="ratC" forma={cuerpoR} t={0} o={{n: 26000, largo: 0.15, grosor: 1.3, raiz: '#5a4030', punta: '#c09a78', quieto: true}} />
        <group position={[1.3, 0.2, 0]} rotation={[0, 0, -0.12]}>
          <mesh geometry={geoForma('ratH', cabezaR, '#7f5f48', '#cbb09a')}><meshStandardMaterial vertexColors roughness={0.95} /></mesh>
          <Pelaje k="ratH" forma={cabezaR} t={0} filtro={(d) => d.x < 0.9} o={{n: 14000, largo: 0.08, grosor: 1.0, raiz: '#5e4434', punta: '#c9a585', quieto: true}} />
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[0.26, 0.17, s * 0.27]} scale={0.092} geometry={esfera()}><meshPhysicalMaterial color="#050304" roughness={0.03} clearcoat={1} /></mesh>
              <mesh position={[-0.2, 0.48, s * 0.33]} rotation={[0.1 * s, 1.15 - (s < 0 ? 0.35 : 0), 0.15]} scale={0.32} geometry={oreja()}><Humedo vertexColors roughness={0.7} emissive="#a03a30" emissiveIntensity={0.18} side={THREE.DoubleSide} /></mesh>
              {Array.from({length: 7}).map((_, j) => <mesh key={j} geometry={unaVez(`big${s}${j}`, () => barrido(curva([[0.62, -0.08, s * 0.09], [0.62 - 0.05 * j, 0.0 + 0.07 * (j - 3), s * 0.45], [0.5 - 0.09 * j, -0.05 + 0.13 * (j - 3), s * 0.85]]), (u) => 0.005 * (1 - 0.85 * u), 14, 5))}><meshBasicMaterial color="#efe6dc" /></mesh>)}
            </group>
          ))}
          <mesh position={[0.79, -0.05 + nariz, 0]} scale={[0.055, 0.045, 0.065]} geometry={esfera()}><Humedo color="#e8848a" /></mesh>
        </group>
        <mesh geometry={unaVez('cola', () => barrido(curva([[-1.15, -0.1, 0], [-1.7, -0.45, 0.2], [-2.2, -0.5, 0.7], [-2.3, -0.5, 1.4], [-1.8, -0.52, 1.9]]), (u) => 0.075 * (1 - 0.8 * u) * (1 + 0.05 * Math.sin(u * 300)), 160, 12))}><Humedo color="#d99a90" roughness={0.6} /></mesh>
        {[[0.75, 0.3], [0.75, -0.3], [-0.6, 0.48], [-0.6, -0.48]].map(([x, z], i) => <mesh key={i} position={[x, -0.54, z]} scale={[i > 1 ? 0.3 : 0.17, 0.06, 0.09]} geometry={esfera()}><Humedo color="#e0a096" /></mesh>)}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.64, 0]}><circleGeometry args={[12, 64]} /><meshPhysicalMaterial color="#06222b" roughness={0.75} envMapIntensity={0.3} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -0.632, 0]} scale={[1.9, 0.9, 1]}><circleGeometry args={[1, 48]} /><meshBasicMaterial color="#020c10" transparent opacity={0.45} /></mesh>
    </>
  );
};
// ---- pez cebra ----
const pez: Forma = (d) => { const u = 0.5 - 0.5 * d.x, al = Math.sin(Math.PI * clamp(u * 0.86 + 0.06)) ** 0.75; const R = Math.hypot(d.y, d.z) || 1; return V(d.x * 1.75, (d.y / R) * 0.47 * al * Math.min(1, R * 3) - 0.03, (d.z / R) * 0.24 * al * Math.min(1, R * 3)); };
const geoPez = () => unaVez('pez', () => pintar(new THREE.SphereGeometry(1, 150, 220).rotateZ(Math.PI / 2), (p, c) => {
  p.copy(pez(p.clone().normalize()));
  const raya = Math.sin(p.y * 32 + 0.12 * Math.sin(p.x * 5) + 0.8);
  c.set('#e8d6a0').lerp(new THREE.Color('#1c3f86'), p.x < 1.15 ? clamp(raya * 3 + 0.4) * 0.95 : 0.25);
  c.lerp(new THREE.Color('#f4ead2'), clamp(-p.y * 4 - 0.7));
  c.multiplyScalar(0.92 + 0.08 * Math.sin(p.x * 60) * Math.sin(p.y * 60));
}));
const aleta = (k: string, pts: number[][]) => unaVez(k, () => { const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))); return new THREE.ShapeGeometry(s, 12); });
const Aleta: React.FC<{g: THREE.BufferGeometry; rayas?: number}> = ({g, rayas = 26}) => {
  const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: 'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 q; void main(){ float r=.5+.5*sin(atan(q.y,q.x+.25)*${rayas * 6}.); float b=smoothstep(-.2,.5,sin(q.y*32.)); vec3 c=mix(vec3(.95,.86,.62),vec3(.2,.36,.7),b*.8); gl_FragColor=vec4(c*(.7+.4*r),.5+.25*r); }`}), [rayas]);
  return <mesh geometry={g} material={m} />;
};
const Pez: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([1.6, 0.4, 4.4], [0.8, 0.2, 3.8], ease(k))} mira={[0.05, 0, 0]} fov={40} />
    <Luz borde="#5fd0ff" abajo="#8fe0c0" />
    {[0, 1, 2].map((i) => (
      <group key={i} position={[[0.1, -1.6, 1.9][i] + (t - a) * 0.35, [0, 0.95, -0.85][i] + 0.04 * Math.sin(t * 4 + i), [0, -1.9, -2.6][i]]} rotation={[0, 0.16 * Math.sin(t * 9 + i * 2), 0.04]}>
        <mesh geometry={geoPez()}><Humedo vertexColors roughness={0.25} metalness={0.25} clearcoat={1} /></mesh>
        {[-1, 1].map((s) => <group key={s} position={[1.36, 0.06, s * 0.135]}><mesh scale={[0.105, 0.105, 0.05]} geometry={esfera()}><Humedo color="#e8d9a0" metalness={0.5} roughness={0.2} /></mesh><mesh scale={[0.055, 0.055, 0.03]} position={[0, 0, s * 0.032]} geometry={esfera()}><meshPhysicalMaterial color="#04060a" roughness={0.05} clearcoat={1} /></mesh></group>)}
        <group position={[-1.6, -0.03, 0]} rotation={[0, 0.35 * Math.sin(t * 9 + i * 2 - 1), 0]}><Aleta g={aleta('cola2', [[0.05, 0.12], [-0.35, 0.36], [-0.85, 0.6], [-0.62, 0.15], [-0.55, 0], [-0.62, -0.15], [-0.85, -0.6], [-0.35, -0.36], [0.05, -0.12]])} /></group>
        <group position={[-0.45, 0.36, 0]}><Aleta g={aleta('dors', [[0.25, 0], [-0.1, 0.34], [-0.5, 0.3], [-0.42, 0.0]])} /></group>
        <group position={[-0.45, -0.38, 0]}><Aleta g={aleta('anal', [[0.35, 0], [0.0, -0.34], [-0.55, -0.26], [-0.45, 0.04]])} /></group>
        <group position={[0.95, -0.14, 0.2]} rotation={[0.7 + 0.3 * Math.sin(t * 14), 0.3, 0]}><Aleta g={aleta('pect', [[0, 0.05], [-0.45, 0.06], [-0.5, -0.12], [0, -0.05]])} /></group>
      </group>
    ))}
    <Agua avance={t * 1.4} />
  </>
);

// ---- chip de genes: cada punto es un gen ----
const NX = 44, NY = 24;
const Chip: React.FC<{t: number; on: (i: number) => number}> = ({t, on}) => {
  const pos = (i: number): [number, number, number] => [((i % NX) - NX / 2 + 0.5) * 0.2, 0.05, (Math.floor(i / NX) - NY / 2 + 0.5) * 0.2];
  return (
    <group>
      <mesh position={[0, -0.12, 0]}><boxGeometry args={[9.6, 0.2, 5.6]} /><meshPhysicalMaterial color="#0b2732" roughness={0.25} clearcoat={1} metalness={0.3} /></mesh>
      <Instancias geo={esfera(14, 10)} n={NX * NY} f={(i) => { const v = on(i); return {p: pos(i), s: [0.066, 0.03 + 0.03 * v, 0.066], c: new THREE.Color('#1d4a5a').lerp(new THREE.Color(azar(i + 4) > 0.25 ? '#ffb52e' : '#ff7a3a'), v)}; }}><meshPhysicalMaterial roughness={0.3} clearcoat={0.8} emissive="#ffffff" emissiveIntensity={0.02} /></Instancias>
      <Puntos n={NX * NY} tam={0.42} color={ORO} f={(i) => { const p = pos(i); return [p[0], 0.12, p[2]]; }} brillo={(i) => on(i) * (0.75 + 0.15 * Math.sin(t * 4 + i))} />
    </group>
  );
};
const orden = (i: number) => azar(i + 1234);
const Miden: React.FC<P> = ({t, a, k}) => {
  const x = -5 + 10 * clamp((t - a) / 2.2);
  return (
    <>
      <Cam pos={mez([-2.6, 2.3, 4.0], [-0.8, 2.9, 4.6], k)} mira={[0, 0, 0.2]} fov={42} />
      <Luz borde="#38c6e8" i={0.8} />
      <Chip t={t} on={(i) => { const q = ((i % NX) - NX / 2) * 0.2; return Math.exp(-(((q - x) / 0.35) ** 2)) * 0.6 + (q < x ? 0.12 * (azar(i) > 0.8 ? 1 : 0) : 0); }} />
      <mesh position={[x, 0.4, 0]}><boxGeometry args={[0.03, 0.9, 5.4]} /><meshBasicMaterial color="#8ff0ff" transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <pointLight position={[x, 0.7, 0]} intensity={8} color="#5fe8ff" />
    </>
  );
};
const NadieEsperaba: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([1.4, 1.6, 2.6], [0.5, 0.75, 1.35], ease(k))} mira={mez([0.2, 0, 0], [0.3, 0.02, 0.1], ease(k))} fov={42} />
    <Luz borde="#38c6e8" i={0.6} />
    <Chip t={t} on={(i) => { const c = Math.floor(NY / 2) * NX + NX / 2 + 1; const d = Math.hypot((i % NX) - (c % NX), Math.floor(i / NX) - Math.floor(c / NX)); return i === c ? paso(t, a + 0.9, a + 1.2) : d < 3 && azar(i) > 0.55 ? 0.8 * paso(t, a + 1.7 + 0.25 * d, a + 2.0 + 0.25 * d) : 0; }} />
  </>
);
const NGEN = (t: number) => Math.round(500 * ease(clamp((t - 317.7) / 2.0)));
const Quinientos: React.FC<P> = ({t, k}) => {
  const n = NGEN(t) / (NX * NY);
  return (
    <>
      <Cam pos={mez([0.4, 1.9, 3.2], [-0.8, 4.0, 5.4], ease(k))} mira={mez([0.2, 0, 0], [0, 0, 0.5], ease(k))} fov={42} />
      <Luz borde="#38c6e8" i={0.6} />
      <Chip t={t} on={(i) => clamp((n * 1.02 - orden(i)) * 40)} />
    </>
  );
};
const domQ: React.FC<P> = ({t}) => (
  <div style={{position: 'absolute', top: 120, width: '100%', textAlign: 'center', fontFamily: "'Mont', 'Montserrat', sans-serif", fontWeight: 800, fontSize: 210, color: '#ffd02e', textShadow: '0 6px 40px rgba(0,0,0,.95), 0 0 60px rgba(0,0,0,.7)'}}>
    {(NGEN(t) >= 500 ? '+' : '') + NGEN(t)}
  </div>
);

// ---- gráfica limpia ----
const Vacio: React.FC<P> = ({t}) => <><Cam pos={[0, 0, 5]} /><Agua avance={t * 0.35} op={0.5} /></>;
const X = (h: number) => 260 + h * 19.6, Y = (v: number) => 830 - v * 480;
const camp = (h: number, m: number, s: number) => Math.exp(-(((h - m) / s) ** 2));
const linea = (m: number, s: number, h0: number, hasta: number) => { let d = ''; for (let h = h0; h <= hasta; h += 0.5) d += `${d ? 'L' : 'M'}${X(h).toFixed(1)} ${Y(camp(h, m, s) * (m > 30 ? 0.82 : 1)).toFixed(1)} `; return d; };
const domGraf: React.FC<P> = ({t}) => {
  const h1 = 72 * clamp((t - 323.7) / 4.2) ** 0.9, h2 = 72 * clamp((t - 328.9) / 2.4);
  const f = {fontFamily: "'Mont', 'Montserrat', sans-serif", fontWeight: 800} as const;
  const marca = (h: number, m: number, v: number, c: string, s: string) => h > m && (
    <g opacity={clamp((h - m) / 4)}><line x1={X(m)} x2={X(m)} y1={Y(v)} y2={Y(0)} stroke={c} strokeWidth={3} strokeDasharray="4 12" strokeLinecap="round" /><circle cx={X(m)} cy={Y(v)} r={16} fill={c} />{[0, 0.5].map((q) => { const w = (t * 0.7 + q) % 1; return <circle key={q} cx={X(m)} cy={Y(v)} r={16 + 60 * w} fill="none" stroke={c} strokeWidth={4} opacity={0.8 * (1 - w)} />; })}<text x={X(m)} y={Y(v) - 52} textAnchor="middle" fill={c} style={{...f, fontSize: 60}}>{s}</text></g>
  );
  const chispas = (m: number, s: number, hasta: number, esc: number, c: string) => Array.from({length: 16}, (_, i) => { const h = ((i / 16 + t * 0.13) % 1) * 72; return h < hasta && <circle key={c + i} cx={X(h)} cy={Y(camp(h, m, s) * esc)} r={9 + 3 * Math.sin(t * 6 + i)} fill="#fff" stroke={c} strokeWidth={4} />; });
  const foco = mez([X(24)], [X(48)], paso(t, 328.7, 330.2))[0], zoom = 1 + 0.16 * paso(t, 323.4, 328.2);
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', transform: `scale(${zoom})`, transformOrigin: `${foco}px 890px`, filter: 'drop-shadow(0 0 18px rgba(255,190,60,.35))'}}>
      <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd02e" stopOpacity=".45" /><stop offset="1" stopColor="#ffd02e" stopOpacity="0" /></linearGradient><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fc8ff" stopOpacity=".45" /><stop offset="1" stopColor="#7fc8ff" stopOpacity="0" /></linearGradient></defs>
      <line x1={X(0)} x2={X(72)} y1={Y(0)} y2={Y(0)} stroke="#9fd0dc" strokeWidth={3} opacity={0.6} />
      {[0, 24, 48, 72].map((h) => <text key={h} x={X(h)} y={Y(0) + 54} textAnchor="middle" fill="#cfe9ef" style={{...f, fontSize: 36}}>{h === 0 ? 'MUERTE' : `${h} H`}</text>)}
      {h1 > 1 && <><path d={linea(24, 13, 0, h1) + `L${X(h1)} ${Y(0)} L${X(0)} ${Y(0)}Z`} fill="url(#g1)" /><path d={linea(24, 13, 0, h1)} stroke="#ffd02e" strokeWidth={9} fill="none" strokeLinecap="round" /></>}
      {h2 > 1 && <><path d={linea(48, 12, 0, h2) + `L${X(h2)} ${Y(0)} L${X(0)} ${Y(0)}Z`} fill="url(#g2)" /><path d={linea(48, 12, 0, h2)} stroke="#7fc8ff" strokeWidth={9} fill="none" strokeLinecap="round" /></>}
      {chispas(24, 13, h1, 1, '#ffd02e')}
      {chispas(48, 12, h2, 0.82, '#7fc8ff')}
      {marca(h1, 24, 1, '#ffd02e', '24 HORAS')}
      {marca(h2, 48, 0.82, '#7fc8ff', '2 DÍAS')}
    </svg>
  );
};

// ---- embrión ----
const EJE = curva([[0.62, 0.42, 0], [0.42, 0.86, 0], [-0.12, 0.98, 0], [-0.62, 0.62, 0], [-0.82, 0, 0], [-0.66, -0.58, 0], [-0.2, -0.9, 0], [0.26, -0.8, 0.04], [0.44, -0.48, 0.08]]);
const geoEmb = () => unaVez('emb', () => {
  const rad = (u: number) => 0.40 * Math.exp(-(((u - 0.13) / 0.12) ** 2)) + 0.30 * Math.exp(-(((u - 0.42) / 0.24) ** 2)) + 0.05;
  return barrido(EJE, (u, a) => rad(u) * Math.min(1, Math.sqrt(u * 14) + 0.02) * Math.min(1, Math.sqrt((1 - u) * 9) + 0.02) * (1 + (u > 0.3 ? 0.06 * Math.sin(u * 230) * (0.35 + 0.65 * Math.abs(Math.cos(a))) : 0.03 * Math.sin(u * 40))), 260, 44, 0.8);
});
const Embrion: React.FC<P> = ({t, a, k}) => {
  const lat = Math.exp(-((((t * 2.2) % 1) - 0.2) ** 2) / 0.02);
  return (
    <>
      <Cam pos={mez([1.6, 0.4, 5.4], [-0.3, 0.1, 3.9], ease(k))} fov={42} />
      <Luz key1="#ffe6d8" borde="#ff9a8a" abajo="#ff7a6a" amb={0.5} />
      <pointLight position={[-0.5, 0.2, -1.4]} intensity={16} color="#ff8a6a" />
      <group rotation={[0.08 * Math.sin(t), -0.35 + 0.14 * (t - a), 0.06 * Math.sin(t * 0.8)]}>
        <mesh geometry={geoEmb()}><Humedo color="#f2b0a0" roughness={0.35} clearcoat={0.8} emissive="#c8402e" emissiveIntensity={0.2} transparent opacity={0.94} /></mesh>
        <Borde geo={geoEmb()} color="#ffd8c8" color2="#ff8a70" f={0.6} pot={2.4} />
        {[-1, 1].map((s) => <group key={s}>
          <mesh position={[0.5, 0.68, s * 0.31]} scale={[0.1, 0.1, 0.07]} geometry={esfera()}><meshPhysicalMaterial color="#1c1420" roughness={0.15} clearcoat={1} /></mesh>
          <mesh position={[-0.32, 0.2, s * 0.27]} rotation={[0, 0, -0.5]} scale={[0.23, 0.1, 0.09]} geometry={esfera()}><Humedo color="#f2b0a0" emissive="#c8402e" emissiveIntensity={0.2} /></mesh>
          <mesh position={[-0.22, -0.52, s * 0.22]} rotation={[0, 0, 0.5]} scale={[0.22, 0.1, 0.09]} geometry={esfera()}><Humedo color="#f2b0a0" emissive="#c8402e" emissiveIntensity={0.2} /></mesh>
        </group>)}
        <mesh position={[-0.2, 0.2, 0]} scale={0.21 * (1 + 0.09 * lat)} geometry={esfera()}><Humedo color="#d8303a" emissive="#ff2a20" emissiveIntensity={0.4 + 0.6 * lat} /></mesh>
        <mesh geometry={unaVez('cordon', () => barrido(curva([[-0.62, -0.25, 0], [-0.1, -0.12, 0.12], [0.5, -0.2, 0.45], [1.0, -0.75, 0.3], [1.35, -1.25, -0.4], [1.3, -1.6, -1.1]]), (u) => 0.075 + 0.015 * Math.sin(u * 60), 120, 14))}><Humedo color="#e8a098" /></mesh>
      </group>
      <Borde geo={unaVez('saco', () => pintar(new THREE.SphereGeometry(1.9, 80, 60), (p) => { p.multiplyScalar(1 + 0.02 * ruido(p.x * 2, p.y * 2, p.z * 2)); }))} color="#ffc8b8" color2="#ff7a6a" f={0.8} pot={2.2} escala={1} />
      <Agua avance={t * 0.2} color="#ffd8c8" />
    </>
  );
};
const LosEncendio: React.FC<P> = ({t, k}) => {
  const v = paso(t, 340.9, 342.2);
  return (
    <>
      <Cam pos={mez([1.6, 0.9, 4.2], [-0.9, 0.5, 4.9], ease(k))} fov={42} giro={0.1} />
      <Luz borde="#8f7bff" i={0.45 + 0.55 * v} />
      <pointLight position={[0, 0.6, 1.4]} intensity={14 * v} color={ORO} />
      <Cromatina t={t} abre={v} rot={0.3} />
      <Agua avance={t * 0.3} />
    </>
  );
};

// ---- célula de cáncer ----
const bola = (k: number): Forma => (d) => d.clone().multiplyScalar(1 + 0.07 * ruido(d.x * 3 + k, d.y * 3, d.z * 3));
const mala: Forma = (d) => d.clone().multiplyScalar(1 + 0.22 * Math.max(0, ruido(d.x * 5, d.y * 5, d.z * 5)) + 0.05 * ruido(d.x * 11, d.y * 11, d.z * 11));
const Cancer: React.FC<P> = ({t, a, k}) => {
  const crece = ease(clamp((t - a) / 3));
  const sana = geoForma('sana', bola(1), '#f0c8b4', '#d08a78');
  return (
    <>
      <Cam pos={mez([2.2, 0.9, 6.0], [0.4, 0.3, 4.2], ease(k))} fov={42} />
      <Luz borde="#c060ff" abajo="#ff7a5a" />
      <pointLight position={[0.6, 0.9, 2]} intensity={8 * crece} color="#d060ff" />
      <Instancias geo={sana} n={46} f={(i) => { const d = fib(46)[i], r = 2.1 + 0.35 * azar(i) + 0.35 * crece; return {p: [d.x * r * 1.5, d.y * r, d.z * r - 0.5 - (d.z > 0.45 ? 3.6 : 0)], r: [azar(i) * 6, azar(i + 5) * 6, 0], s: 0.62 + 0.12 * azar(i + 6)}; }}><Humedo vertexColors clearcoat={0.7} /></Instancias>
      {[[0, 0, 0.1, 0.8], [0.95, 0.4, 0.3, 0.55], [-0.7, -0.72, 0.4, 0.5], [0.15, 0.95, 0.2, 0.45]].map((q, i) => { const s = i ? ease(clamp((t - a - 0.4 * i) / 1.2)) : 1; return <group key={i} position={[q[0] * s, q[1] * s, q[2]]} rotation={[t * 0.25 + i, t * 0.2, i]} scale={Math.max(0.001, q[3] * (i ? s : 0.8 + 0.2 * crece))}><mesh geometry={geoForma('mala', mala, '#9a3fb0', '#4a1a6a')}><Humedo vertexColors clearcoat={0.9} emissive="#7a10a0" emissiveIntensity={0.35} /></mesh><Pelaje k="mala" forma={mala} t={t} vel={3} o={{n: 900, largo: 0.22, grosor: 2.4, raiz: '#b050d0', punta: '#f0b0ff', op: 0.9}} /></group>; })}
      <Agua avance={t * 0.3} color="#e8c0ff" />
    </>
  );
};
const RNAs = unaVez('rnas', () => Array.from({length: 26}).map((_, i) => { const d = fib(26)[i], pts: number[][] = []; for (let j = 0; j < 9; j++) pts.push([0.13 * (j - 4), 0.11 * Math.sin(j * 1.7 + i), 0.11 * Math.cos(j * 1.4 + i * 2)]); return {d, g: barrido(curva(pts), (u) => 0.02 + 0.006 * Math.sin(u * 90), 60, 7)}; }));
const Transcriptoma: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([0.3, 0.3, 3.6], [-0.6, 0.5, 6.2], ease(k))} fov={42} />
    <Luz key1="#fff0dc" borde="#7f9bff" abajo="#ffa040" amb={0.5} />
    <Nucleo t={t} luz={(i) => 0.85 * paso(t, a + azar(i) * 1.6, a + 0.4 + azar(i) * 1.6) * (0.75 + 0.25 * Math.sin(t * 3 + i))} />
    {RNAs.map((r, i) => { const v = (azar(i + 3) + (t - a) * 0.22) % 1, q = 0.9 + 2.3 * v; return <mesh key={i} geometry={r.g} position={r.d.clone().multiplyScalar(q)} rotation={[i + t * 0.4, i * 2 + t * 0.3, i]} scale={Math.sin(v * Math.PI) * 1.3 + 0.001}><Humedo color="#ffc04a" emissive="#ff8a10" emissiveIntensity={0.7} /></mesh>; })}
    <Agua avance={t * 0.3} color="#ffe0b0" />
  </>
);

export const TRAMO2: Plano[] = [
  {a: 286.3, fondo: MORADO, C: EnNucleo, txt: [['EN SU *NÚCLEO*', 288.4]]},
  {a: 291.6, C: Adn, txt: [['TU *ADN*', 291.8]]},
  {a: 293.1, C: AbiertoCerrado, txt: [['UNAS PARTES *ABIERTAS*', 294.4, 296.5], ['EL RESTO *CERRADO*', 296.7]]},
  {a: 298.4, fondo: MORADO, C: SeCerraba, txt: [['¿SE CERRABA *PARA SIEMPRE*?', 301.0]]},
  {a: 303.4, C: Microscopio, txt: [['*PETER NOBLE*', 305.5, 306.5], ['*ALEX POZHITKOV*', 306.55]]},
  {a: 308.7, C: Raton, txt: [['*RATONES*', 309.6]]},
  {a: 310.55, C: Pez, txt: [['*PECES CEBRA*', 310.7]]},
  {a: 312.1, C: Miden, txt: [['¿QUÉ GENES SIGUEN *ACTIVOS*?', 312.3]]},
  {a: 314.2, C: NadieEsperaba, txt: [['*NADIE* LO ESPERABA', 315.4]]},
  {a: 317.5, C: Quinientos, dom: domQ, txt: [['GENES EN *CADA ANIMAL*', 318.7, 321.4], ['DESPUÉS DE LA *MUERTE*', 321.6]]},
  {a: 323.4, fondo: NOCHE, C: Vacio, dom: domGraf, txt: [['*ACTIVIDAD* DE LOS GENES', 324.0]]},
  {a: 331.8, fondo: 'radial-gradient(ellipse at 50% 45%, #7a2f2a 0%, #3a1218 48%, #100408 100%)', C: Embrion, txt: [['DE *ANTES DE NACER*', 334.4]]},
  {a: 337.7, C: LosEncendio, txt: [['LLEVABAN *APAGADOS*', 338.2, 340.9], ['LA MUERTE *LOS ENCENDIÓ*', 341.1]]},
  {a: 343.0, fondo: MORADO, C: Cancer, txt: [['Y GENES DEL *CÁNCER*', 344.2]]},
  {a: 346.4, fondo: MORADO, C: Transcriptoma, txt: [['*TRANSCRIPTOMA* DE LA MUERTE', 348.9]]},
];
void pielCelular;
