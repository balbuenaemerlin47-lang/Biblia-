// Interiores: vesícula, bazo, estómago, insulina e intestino delgado. t = tiempo absoluto del video.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {piedra} from './Muestra';
import {azar, barrido, C, camaraEn, clamp, curva, esferaR, Gel, Globulos, Instancias, K, LENTE, Lienzo, MatCarne, mod1, Niebla, Ojo, paso, pintar, Puntos, sube, tubo, unaVez, V} from './Base2';
type I = React.FC<{t: number}>;

// ---------- vesícula: bilis verde, piedras que se forman y una que se atora ----------
const ejeV = () => unaVez('ejeV', () => curva([[-3.4, 0, 0], [-1.6, 0, 0], [0.6, 0.05, 0], [2.4, 0.35, -0.2], [3.7, 0.95, -0.5], [5.2, 1.5, -1.1]]));
const rV = (u: number) => 1.75 * Math.sin(Math.PI * Math.min(1, u * 1.55 + 0.02)) ** 0.55 * (u < 0.34 ? 1 : 1) * clamp(1 - (u - 0.32) * 1.75, 0.0, 1) + (u > 0.3 ? 0.27 * paso(u, 0.3, 0.6) : 0);
export const Vesicula: I = ({t}) => {
  const e = ejeV();
  const g = tubo('ves', ejeV, (u, a) => Math.max(0.02, rV(u)) * (1 + 0.035 * Math.abs(Math.sin(a * 11 + 3 * Math.sin(u * 40))) * Math.abs(Math.sin(u * 70 + 2 * Math.sin(a * 5)))), (u, a, c) => { const p = Math.abs(Math.sin(a * 11 + 3 * Math.sin(u * 40))) * Math.abs(Math.sin(u * 70 + 2 * Math.sin(a * 5))); c.copy(C('#7d9434')).lerp(C('#2f4a16'), p).lerp(C('#b5673f'), paso(u, 0.55, 0.8) * 0.8); }, 260, 120);
  const P = useMemo(() => [0, 1, 2, 3].map((i) => piedra(i * 4 + 1, 0.2)), []);
  const COL = ['#c79a3e', '#a87a2c', '#d9b45c', '#8d6426'];
  const q = camaraEn([[80.6, [-2.7, 0.9, 0.9], [0.6, -0.5, 0], 58], [83, [-1.9, 0.55, 0.75], [0.2, -0.85, 0], 52], [85.4, [-0.9, 0.35, 0.8], [1.2, -0.5, -0.1], 50], [87.4, [0.1, 0.5, 0.75], [2.4, 0.2, -0.2], 48], [90.8, [0.65, 0.5, 0.5], [2.6, 0.3, -0.25], 44]] as K[], t);
  const via = paso(t, 85.6, 87.3), atora = paso(t, 87.1, 87.7), pz = atora * (0.5 + 0.5 * Math.sin(t * 7));
  const m = e.getPointAt(0.36 + 0.335 * via);
  return <Lienzo amb={0.45}>
    <Niebla color="#33430f" d={0.13} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.5} color="#dfe89a" /><pointLight position={[q[0], q[1] + 0.3, q[2] + 0.2]} intensity={5} color="#fff3c4" /><pointLight position={[2.6, 0.7, 0.2]} intensity={2.2} color="#d6ff7a" /><pointLight position={[3.4, 1.05, -0.2]} intensity={5 * pz} color="#ff2a1a" />
    <mesh geometry={g}><MatCarne dentro bulto={0.5} poro={5} emis="#5a1206" ei={0.05 + 0.3 * pz} borde="#d8f07a" bf={0.12} /></mesh>
    {Array.from({length: 26}, (_, i) => { const s = (0.1 + 0.17 * azar(i + 4)) * paso(t, 82 + 1.6 * azar(i + 31), 83.6 + 1.6 * azar(i + 31)), x = -1.4 + 2.5 * azar(i + 71), z = (azar(i + 15) - 0.5) * 1.5; if (s < 0.004) return null;
      return <mesh key={i} geometry={P[i % 4]} scale={[s, s * 0.9, s]} position={[x + 0.03 * Math.sin(t * 0.8 + i), -Math.sqrt(Math.max(0.1, 2.35 - z * z)) * 0.92 + s * 0.8 + 0.2 * azar(i + 8), z]} rotation={[azar(i) * 6 + 0.12 * Math.sin(t + i), azar(i + 1) * 6 + t * 0.05, 0]}><meshPhysicalMaterial color={COL[i % 4]} roughness={0.5} clearcoat={0.6} clearcoatRoughness={0.35} /></mesh>; })}
    <mesh geometry={P[1]} position={[m.x, m.y - 1.0 * (1 - via), m.z]} rotation={[via * 4, via * 7 + 0.1 * pz, via * 3]} scale={0.29 * paso(t, 82.2, 84)}><meshPhysicalMaterial color="#d8ab48" roughness={0.45} clearcoat={0.7} clearcoatRoughness={0.3} /></mesh>
    <Puntos n={300} tam={0.05} op={0.55} color="#e6ff8a" f={(i) => [-2.6 + 5 * azar(i) + 0.15 * Math.sin(t * 0.4 + i), (azar(i + 300) - 0.5) * 2.2 + 0.1 * Math.sin(t * 0.6 + i * 2), (azar(i + 700) - 0.5) * 2.2]} />
  </Lienzo>;
};

// ---------- bazo: malla que revisa la sangre ----------
export const Bazo: I = ({t}) => {
  const red = unaVez('redBazo', () => { // fibras entre puntos vecinos
    const N = Array.from({length: 150}, (_, i) => { const a = azar(i) * 6.28, r = 1.1 + 2.0 * Math.sqrt(azar(i + 200)); return V(Math.cos(a) * r * 1.3, Math.sin(a) * r, 2 - 15 * azar(i + 400)); }), L: THREE.BufferGeometry[] = [];
    N.forEach((p, i) => N.map((q, j) => [p.distanceTo(q), j] as [number, number]).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([d, j]) => { if (j < i || d > 2.4) return; const o = (s: number) => V(azar(i * 3 + j + s) - 0.5, azar(i + j * 3 + s) - 0.5, azar(i + j + s) - 0.5).multiplyScalar(0.45), c = new THREE.CatmullRomCurve3([p, p.clone().lerp(N[j], 0.33).add(o(1)), p.clone().lerp(N[j], 0.67).add(o(9)), N[j]]), r0 = 0.04 + 0.03 * azar(i + j); const tg = barrido(c, (u) => r0 * (1 + 2.6 * (2 * u - 1) ** 6), 26, 12); L.push(pintar(tg, (_, c) => c.set('#b05a78').lerp(C('#e7a3a8'), azar(i + j)))); }));
    N.forEach((p, i) => L.push(pintar(new THREE.SphereGeometry(0.15, 14, 10).translate(p.x, p.y, p.z), (_, c) => c.set('#c9788e').lerp(C('#e7a3a8'), azar(i)))));
    return L;
  });
  const pared = tubo('parBazo', () => curva([[0, 0, 5], [0.2, 0, 0], [-0.3, 0.2, -6], [0, 0, -14]]), (u, a) => 3.3 * (1 + 0.12 * Math.sin(a * 5 + u * 30) + 0.07 * Math.sin(a * 11 - u * 50)), (u, a, c) => c.set('#4a1030').lerp(C('#8c2a4c'), 0.5 + 0.5 * Math.sin(a * 5 + u * 30)), 160, 90);
  const via = useMemo(() => curva([[0.2, 0.1, -13], [-0.3, 0.2, -7], [0.3, -0.1, -2], [0, 0, 6]]), []);
  const mac = unaVez('macrofago', () => pintar(new THREE.IcosahedronGeometry(1, 24), (v, c) => { const n = Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) * Math.sin(v.z * 5 + 2), k = Math.sin(v.x * 13) * Math.sin(v.y * 12 + 1) * Math.sin(v.z * 14); v.multiplyScalar(1 + 0.32 * n + 0.07 * k); c.set('#c99ad8').lerp(C('#7a4a9c'), clamp(0.5 - n)); }));
  const q = camaraEn([[110.4, [0.6, 0.6, 4.4], [0, 0, -3], 60], [114, [-0.5, 0.2, 2.6], [0.4, 0, -3], 52], [117.5, [0.7, 0.3, 1.3], [1.1, -0.2, -2.4], 48], [120.6, [0.2, 0.2, 0.4], [-1.0, 0.1, -3.2], 50], [124, [-0.5, 0.1, -0.7], [-1.0, 0, -4.4], 50]] as K[], t);
  const MA = [[1.5, -0.7, -2.6, 0.62], [-1.7, 0.5, -3.7, 0.7], [1.3, 1.2, -5.0, 0.7], [-1.2, -1.2, -6.2, 0.7]];
  return <Lienzo amb={0.35}>
    <Niebla color="#2a0716" d={0.085} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.45} color="#ffb0c0" /><pointLight position={[q[0] + 0.8, q[1] + 1, q[2] + 0.4]} intensity={14} color="#ffe2d4" /><pointLight position={[-1, 1, -6]} intensity={26} color="#ff4a7a" /><pointLight position={[1.6, 1, -1]} intensity={9} color="#c88aff" />
    <mesh geometry={pared}><MatCarne dentro bulto={0.6} poro={2.6} borde="#ff7aa0" bf={0.25} /></mesh>
    {red.map((g, i) => <mesh key={i} geometry={g}><MatCarne bulto={0.4} poro={7} borde="#ffd0d8" bf={0.5} /></mesh>)}
    <Globulos ojo={q} c={via} n={230} s={0.2} r={1.5} fase={t * 0.075} t={t} color={(i) => (i % 9 === 0 ? '#5b4a1c' : ['#c3131a', '#a80e16', '#d8262a'][i % 3])} filtro={(i, u) => (i % 9 === 0 ? 1 - paso(u, 0.55, 0.68) : 1)} />
    {MA.map(([x, y, z, s], i) => <mesh key={i} geometry={mac} position={[x + 0.05 * Math.sin(t + i), y + 0.05 * Math.sin(t * 1.3 + i), z]} rotation={[t * 0.12 + i, t * 0.1, i]} scale={[s * (1 + 0.06 * Math.sin(t * 2 + i)), s * (1 - 0.05 * Math.sin(t * 2 + i)), s]}><MatCarne bulto={0.4} poro={5} borde="#ffe0ff" bf={0.55} /></mesh>)}
    {/* glóbulos viejos atrapados y retirados */}
    <Instancias geo={unaVez('viejo', () => pintar(new THREE.IcosahedronGeometry(1, 8), (v) => { v.multiplyScalar(1 + 0.22 * Math.max(0, Math.sin(v.x * 9) * Math.sin(v.y * 9) * Math.sin(v.z * 9)) * 2); v.y *= 0.6; }))} n={8} f={(i) => { const [x, y, z, s] = MA[i % 2], k = mod1(t * 0.16 + i / 8), a = i * 2.4 + t * 0.2, d = s * (0.7 + 2.6 * (1 - paso(k, 0, 0.7))); return {p: [x + Math.cos(a) * d, y + Math.sin(a) * d, z + 0.6 * (1 - k) + 0.3], r: [t + i, i, t * 0.5], s: 0.17 * (1 - paso(k, 0.7, 0.95)) * paso(k, 0, 0.1) + 1e-5, c: '#7d5a1e'}; }}><meshPhysicalMaterial roughness={0.6} clearcoat={0.3} emissive="#3a2206" emissiveIntensity={0.5} /></Instancias>
    {/* microbios */}
    <Instancias geo={unaVez('microbio', () => pintar(new THREE.IcosahedronGeometry(1, 14), (v, c) => { const e = Math.max(0, Math.sin(v.x * 11) * Math.sin(v.y * 11 + 1) * Math.sin(v.z * 11 + 2)); v.multiplyScalar(0.8 + 0.75 * e ** 1.5); c.set('#3f8a2a').lerp(C('#d6ff6a'), clamp(e * 1.6)); }))} n={14} f={(i) => { const [x, y, z, s] = MA[1 + (i % 3)], k = clamp((t - 120.3 - 0.13 * i) / 3), a = i * 1.9, d = s * 0.6 + 2.2 * (1 - paso(k, 0.1, 0.8)); return {p: [x + Math.cos(a) * d, y + Math.sin(a) * d, z + 1.4 * (1 - k)], r: [t + i, t * 0.8, i], s: 0.19 * paso(k, 0, 0.12) * (1 - 0.85 * paso(k, 0.75, 1)) + 1e-5}; }}><meshPhysicalMaterial vertexColors roughness={0.45} clearcoat={0.6} emissive="#4a9a1e" emissiveIntensity={0.55} /></Instancias>
  </Lienzo>;
};

// ---------- estómago: pliegues, ácido y comida que se vuelve papilla ----------
export const Estomago: I = ({t}) => {
  const g = tubo('estInt', () => curva([[0, 0.8, 7], [0, 0.4, 3], [0.1, 0, 0], [0.5, -0.2, -3.5], [1.5, 0.1, -6.5], [2.6, 0.8, -8.5]]), (u, a) => (u > 0.86 ? 2.7 - 2.2 * paso(u, 0.8, 1) : 2.7 * Math.min(1, 0.4 + u * 3) - 0.0) * (1 - (0.14 + 0.05 * Math.sin(u * 13)) * Math.abs(Math.sin(a * 6.5 + 0.9 * Math.sin(u * 17) + 0.4 * Math.sin(u * 41))) ** 0.8), (u, a, c) => { const p = Math.abs(Math.sin(a * 6.5 + 0.9 * Math.sin(u * 17) + 0.4 * Math.sin(u * 41))); c.set('#6d1d22').lerp(C('#d9756a'), p ** 0.7).lerp(C('#f0a08c'), 0.25 * p * Math.sin(u * 60) ** 2); }, 260, 150);
  const agua = unaVez('acido', () => new THREE.PlaneGeometry(9, 18, 90, 180).rotateX(-Math.PI / 2)), w = agua.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < w.count; i++) { const x = w.getX(i), z = w.getZ(i); w.setY(i, 0.09 * Math.sin(x * 1.7 + t * 2.1) * Math.sin(z * 1.3 - t * 1.6) + 0.035 * Math.sin(x * 5 - t * 3 + z * 3) + 0.05 * Math.sin(z * 2.2 + t * 2.7)); }
  w.needsUpdate = true; agua.computeVertexNormals();
  const deshace = paso(t, 150.8, 154.6), aprieta = Math.sin((t - 148) * 1.9);
  const P = useMemo(() => [0, 1, 2, 3, 4].map((i) => piedra(i * 3 + 2, 0.32)), []), COL = ['#c9803a', '#b5322a', '#e0b562', '#5f8f34', '#8a4a24', '#e8d6a4'];
  const q = camaraEn([[148, [0.6, 1.5, 4.6], [0, -0.7, 0], 62], [150.6, [-1.0, 1.0, 3.3], [0.1, -0.9, -0.6], 54], [153.4, [0.9, 0.5, 1.8], [0.2, -1.0, -2.4], 52], [156, [0.7, 0.1, -1.4], [1.0, -0.4, -5], 54], [158.2, [1.0, 0.0, -4.2], [2.2, 0.5, -8], 60]] as K[], t);
  return <Lienzo amb={0.4}>
    <Niebla color="#3a0f0c" d={0.06} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.4} color="#ffc9a8" /><pointLight position={[q[0], q[1] + 0.9, q[2] - 0.6]} intensity={15} color="#ffe9cf" /><pointLight position={[0, -0.6, -2]} intensity={8} color="#ffd040" /><pointLight position={[2, 0.6, -7]} intensity={12} color="#ff8a4a" />
    <mesh geometry={g} scale={[1 - 0.05 * aprieta, 1 + 0.035 * aprieta, 1]}><MatCarne dentro bulto={0.55} poro={3.2} ola={[0.13, 1.5, t * 2.3]} brillo={0.95} borde="#ffb09a" bf={0.2} /></mesh>
    <mesh geometry={agua} position={[0, -1.25, -2]}><meshPhysicalMaterial color={C('#d9b32c').lerp(C('#a8733c'), deshace)} roughness={0.12} clearcoat={1} clearcoatRoughness={0.1} transparent opacity={0.62 + 0.3 * deshace} emissive={C('#7a5a06').lerp(C('#4a2408'), deshace)} emissiveIntensity={0.35} side={THREE.DoubleSide} /></mesh>
    {Array.from({length: 34}, (_, i) => { const a = azar(i) * 6.28 + t * (0.25 + 0.3 * azar(i + 9)), r = 0.4 + 1.35 * azar(i + 20), z0 = 2 - 7 * azar(i + 50), s = (0.13 + 0.2 * azar(i + 70)) * (1 - 0.82 * paso(deshace, 0.35 * azar(i + 2), 0.65 + 0.35 * azar(i + 2)));
      return <mesh key={i} geometry={P[i % 5]} scale={[s, s * 0.75, s]} position={[Math.cos(a) * r, -1.22 + 0.13 * Math.sin(t * 2.3 + i), z0 + Math.sin(a) * 0.7]} rotation={[t * 0.7 + i, i + t * 0.4, t * 0.3]}><meshPhysicalMaterial color={C(COL[i % 6]).lerp(C('#a8733c'), 0.7 * deshace)} roughness={0.5} clearcoat={0.7} /></mesh>; })}
    <Instancias geo={esferaR()} n={110} f={(i) => { const k = mod1(azar(i) + t * (0.35 + 0.4 * azar(i + 5))); return {p: [(azar(i + 11) - 0.5) * 3.4, -1.45 + 0.32 * k, 2.6 - 8 * azar(i + 33)], s: (0.025 + 0.06 * azar(i + 44)) * Math.sin(Math.PI * k) + 1e-5}; }}><meshPhysicalMaterial color="#fff1b0" roughness={0.1} clearcoat={1} transparent opacity={0.45} /></Instancias>
    <Puntos n={150} tam={0.045} op={0.5} color="#ffe2a0" f={(i) => [(azar(i) - 0.5) * 4, -1 + 2.6 * mod1(azar(i + 7) + t * 0.08), 3 - 10 * azar(i + 90)]} />
  </Lienzo>;
};

// ---------- insulina: la llave que abre la puerta de la célula ----------
export const llave = () => unaVez('llave', () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.3, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0.02, 0.15, 0, Math.PI * 2, true); s.holes.push(h);
  const v = new THREE.Shape([[-0.06, -0.24], [0.06, -0.24], [0.06, -0.66], [0.22, -0.66], [0.22, -0.76], [0.06, -0.76], [0.06, -0.84], [0.26, -0.84], [0.26, -0.96], [-0.06, -0.96]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry([s, v], {depth: 0.09, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 24}).translate(0, 0.3, -0.045); });
export const Insulina: I = ({t}) => {
  const falta = paso(t, 214.1, 215.4), PU = [-6.4, -3.2, 0, 3.2, 6.4, 9.6];
  const abre = (i: number) => sube(t, 211.0 + 0.22 * i, 211.7 + 0.22 * i) * (1 - falta);
  const alt = (x: number, z: number) => 0.16 * Math.sin(x * 0.7) + 0.13 * Math.sin(z * 0.9 + x * 0.3);
  const lip = unaVez('lipidos', () => { const L: number[][] = []; for (let i = 0; i < 74; i++) for (let j = 0; j < 40; j++) { const x = -10 + i * 0.3 + (j % 2) * 0.15, z = -6.5 + j * 0.26; if (PU.some((p) => (x - p) ** 2 + (z - 0) ** 2 < 0.52)) continue; L.push([x, z, azar(i * 50 + j)]); } return L; });
  const q = camaraEn([[209.6, [-3.6, 3.6, 5.0], [-1.8, 0.2, 0], 50], [212.2, [-1.0, 1.9, 3.7], [0, 0.15, 0], 46], [214.2, [1.0, 2.0, 4.1], [1.6, 0.2, 0], 48], [216.4, [2.6, 3.1, 4.8], [2.4, 0.5, 0], 52], [219.2, [3.6, 3.6, 6.0], [2.6, 0.6, 0], 52]] as K[], t);
  return <Lienzo amb={0.45}>
    <Niebla color="#4a0c14" d={0.07} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.4} color="#cfe0ff" /><directionalLight position={[-4, 8, 6]} intensity={1.5} color="#fff0dc" /><directionalLight position={[5, 3, -6]} intensity={2.4} color="#5aa8ff" /><pointLight position={[0, 3, -5]} intensity={40} color="#ff3a3a" /><pointLight position={[0, -1.6, 0]} intensity={16 * (1 - falta)} color="#ffb040" /><pointLight position={[2.5, 2.6, 0.5]} intensity={14 * falta} color="#ff3a2a" />
    <Instancias geo={esferaR()} n={lip.length} f={(i) => { const [x, z, a] = lip[i]; return {p: [x, alt(x, z) + 0.03 * Math.sin(t * 2 + a * 6), z], s: 0.13 + 0.05 * a, c: a > 0.5 ? '#a8432f' : a > 0.2 ? '#bd5a3c' : '#c97148'}; }}><meshPhysicalMaterial roughness={0.42} clearcoat={0.6} clearcoatRoughness={0.3} /></Instancias>
    {PU.map((x, i) => { const o = abre(i); return <group key={i} position={[x, alt(x, 0) + 0.05, 0]}>
      {Array.from({length: 6}, (_, j) => { const a = (j / 6) * 6.283, r = 0.36 + 0.13 * o; return <mesh key={j} position={[Math.cos(a) * r, 0.08, Math.sin(a) * r]} rotation={[Math.sin(a) * 0.4 * (o - 0.55), 0, -Math.cos(a) * 0.4 * (o - 0.55)]} scale={[0.2, 0.62, 0.2]} geometry={esferaR()}><Gel color={o > 0.5 ? '#36c6a0' : '#5a78c8'} emis={0.15 + 0.35 * o} /></mesh>; })}
      <mesh position={[0, 0.3, 0]} scale={[0.3 * (1 - o) + 0.001, 0.1, 0.3 * (1 - o) + 0.001]} geometry={esferaR()}><Gel color="#8b2f4a" emis={0.2} /></mesh>
      {falta < 1 && <mesh geometry={llave()} position={[0.72, 0.55 + 2.2 * (1 - paso(t, 209.8 + 0.22 * i, 211.0 + 0.22 * i)) + 3.4 * falta, 0.35]} rotation={[0.25, 0.5 + 1.4 * o, 0]} scale={0.85 * (1 - falta)}><meshPhysicalMaterial color="#ffc53a" metalness={0.85} roughness={0.22} clearcoat={0.6} emissive="#8a5200" emissiveIntensity={0.35} /></mesh>}
    </group>; })}
    {/* azúcar: cristales hexagonales */}
    <Instancias geo={unaVez('azucar', () => new THREE.CylinderGeometry(1, 1, 0.55, 6))} n={230} f={(i) => { const p = i % 6, entra = i < 90, x0 = PU[p], k = mod1(azar(i) + (t - 209) * 0.42), libre: [number, number, number] = [-7 + 15 * azar(i + 9) + 0.6 * Math.sin(t * 0.5 + i), 1.0 + 2.6 * azar(i + 19) + 0.25 * Math.sin(t * 0.9 + i * 2), -3 + 5.4 * azar(i + 29) + 0.4 * Math.cos(t * 0.6 + i)];
      let P = libre, s = 0.115; const o = abre(p);
      if (entra && falta < 0.05) { const y = 3.2 - 5 * k; P = [x0 + (azar(i + 3) - 0.5) * (y > 0.6 ? 1.6 * Math.min(1, (y - 0.6) / 1.6) : 0.2), y < 0.4 && o < 0.5 ? 0.6 : y, (azar(i + 5) - 0.5) * (y > 0.6 ? 1.4 : 0.2)]; if (k < 0.1) s *= k * 10; }
      else if (i > 150) s *= falta;
      return {p: P, r: [i + t * 0.5, i * 2 + t * 0.4, t * 0.3], s: s + 1e-5, c: '#ffffff'}; }}><meshPhysicalMaterial roughness={0.18} clearcoat={1} transparent opacity={0.92} emissive="#9fc4ff" emissiveIntensity={0.3} /></Instancias>
    <Instancias geo={unaVez('globI', () => { const g = new THREE.SphereGeometry(1, 20, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.min(1, Math.hypot(p.getX(i), p.getZ(i))); p.setY(i, Math.sign(p.getY(i)) * 0.5 * Math.sqrt(1 - r * r) * (0.35 + 1.45 * r * r)); } g.computeVertexNormals(); return g; })} n={120} f={(i) => ({p: [-13 + 26 * mod1(azar(i) + t * 0.05), 1.5 + 5 * azar(i + 4), -9 + 6.4 * azar(i + 8)], r: [i + t * 0.6, i, t * 0.4], s: 0.5})}><meshPhysicalMaterial color="#b3141a" roughness={0.45} clearcoat={0.5} emissive="#4a0508" emissiveIntensity={0.4} /></Instancias>
  </Lienzo>;
};

// ---------- intestino delgado: túnel de vellosidades que absorben ----------
export const Vellos: I = ({t}) => {
  const g = unaVez('vello', () => pintar(new THREE.CapsuleGeometry(0.27, 1.5, 14, 26).translate(0, 0.8, 0), (v, c) => { const y = v.y, an = Math.atan2(v.z, v.x), s = 1 + 0.07 * Math.sin(y * 11 + 2 * an) + 0.05 * Math.sin(an * 5) + 0.5 * Math.max(0, 0.45 - y); v.x *= s * 1.18; v.z *= s * 0.85; c.set('#3a0a14').lerp(C('#b8433f'), clamp(y / 1.3)).lerp(C('#e58a70'), clamp((y - 1.1) / 0.7) * 0.75); }));
  const R = 4.3, AN = 38, N = AN * 30, pos = (i: number) => { const f = Math.floor(i / AN), th = ((i % AN) + (f % 2) * 0.5 + 0.35 * (azar(i) - 0.5)) / AN * 6.2832, z = 7 - f * 0.72 + 0.25 * (azar(i + 900) - 0.5), r = R + 0.25 * Math.sin(z * 0.9) + 0.2 * Math.sin(th * 3 + z); return [th, r, z]; };
  const pt = (th: number, r: number, z: number): [number, number, number] => [Math.sin(th) * r + 0.5 * Math.sin(z * 0.25), -Math.cos(th) * r, z];
  const q = camaraEn([[242, [0.2, 1.2, 7.4], [0, -0.6, 0], 62], [244.6, [-0.7, -0.4, 4.6], [0.4, -1.6, -1.5], 54], [247.4, [0.6, -1.0, 2.0], [0.1, -1.9, -3.4], 50], [250.0, [-0.3, -1.1, -0.6], [0.6, -1.9, -5.6], 48], [252.8, [0.2, -0.5, -3.2], [0.2, -1.0, -9], 56]] as K[], t);
  const o = (th: number, z: number, i: number) => 0.13 * Math.sin(t * 1.6 + th * 3 + z * 0.9) + 0.05 * Math.sin(t * 2.3 + i);
  return <Lienzo amb={0.28}>
    <Niebla color="#2a080a" d={0.1} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.25} color="#ffd0b0" /><pointLight position={[q[0] - 0.8, q[1] + 1.2, q[2] - 0.4]} intensity={9} color="#fff0da" /><pointLight position={[0.8, 0.5, q[2] - 4]} intensity={20} color="#ffb060" /><pointLight position={[-1.5, -2.6, q[2] - 2.4]} intensity={7} color="#ff3a5a" />
    <Instancias geo={g} n={N} f={(i) => { const [th, r, z] = pos(i); return {p: pt(th, r, z), r: [o(z, th, i), 0, th + o(th, z, i)], s: [1, 0.9 + 0.35 * azar(i + 50), 1]}; }}><MatCarne bulto={0.5} poro={9} brillo={0.85} borde="#ff9a80" bf={0.55} /></Instancias>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[R + 0.35, R + 0.35, 40, 60, 1, true]} /><meshStandardMaterial color="#3a0a12" roughness={0.6} side={THREE.BackSide} /></mesh>
    {/* nutrientes que bajan, entran por la punta y viajan por dentro */}
    <Instancias geo={esferaR()} n={640} f={(i) => { const [th, r, z] = pos(Math.floor(azar(i + 3) * N)), k = mod1(azar(i) + t * 0.23), a = 1.9 * (1 - Math.min(1, k * 1.6)), P = pt(th + 0.25 * a * Math.sin(t * 0.8 + i), r - 1.95 - a, z + 0.5 * a * Math.cos(t * 0.7 + i)), lejos = LENTE.k > 1 ? paso(Math.hypot(P[0] - q[0], P[1] - q[1], P[2] - q[2]), 0.9, 2) : 1; return {p: P, s: lejos * (0.035 + 0.04 * azar(i + 8)) * Math.min(1, k * 8) * (1 - paso(k, 0.62, 0.72)) + 1e-5, c: ['#ffd23a', '#7dff9a', '#ff9a3a', '#fff0b0'][i % 4]}; }}><meshPhysicalMaterial roughness={0.25} clearcoat={0.9} emissive="#ffb020" emissiveIntensity={0.7} /></Instancias>
    <Puntos n={640} tam={0.16} op={0.95} color="#ffb040" encima f={(i) => { const [th, r, z] = pos(Math.floor(azar(i + 3) * N)), k = mod1(mod1(azar(i) + t * 0.23) - 0.62) / 0.38; return k < 1 && z < q[2] - 0.5 ? pt(th, r - 1.9 + 1.9 * k, z) : [0, -50, 0]; }} brillo={(i) => 0.3 + 0.7 * azar(i)} />
  </Lienzo>;
};
