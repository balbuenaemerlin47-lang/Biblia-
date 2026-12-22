// Interiores: alvéolos, filtro del riñón, células del hígado, arteria coronaria y neuronas.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {azar, barrido, C, camaraEn, clamp, curva, esferaR, fib, Flujo, Gel, geoGlobulo, Globulos, Instancias, K, Lienzo, MatCarne, mod1, Niebla, Ojo, paso, pintar, Puntos, sube, tubo, unaVez, V} from './Base2';
type I = React.FC<{t: number}>;

// ---------- alvéolos y la "cancha" de tejido ----------
const RACIMO = () => unaVez('racimo', () => { const L: {p: THREE.Vector3; r: number}[] = []; const cs = [V(0, 0, 0), V(3.3, 0.9, -1.4), V(-3.2, 0.5, -1.8), V(0.6, 2.7, -3.4), V(-1.2, -2.7, -2.2), V(3.2, -2.4, -3.8), V(-4.4, 3.2, -4.6), V(5.6, 2.9, -5.2)];
  cs.forEach((c, k) => fib(17).forEach((d, i) => L.push({p: c.clone().addScaledVector(d, 1.02), r: 0.46 + 0.1 * azar(i + k * 30)}))); return L; });
const alveolo = () => unaVez('alveolo', () => { // esfera con red de capilares en relieve
  const cel = fib(46).map((p, i) => p.add(V(azar(i) - 0.5, azar(i + 50) - 0.5, azar(i + 90) - 0.5).multiplyScalar(0.22)).normalize());
  return pintar(new THREE.SphereGeometry(1, 72, 48), (v, c) => { let a = 9, b = 9; const d = v.clone().normalize(); for (const e of cel) { const q = d.distanceTo(e); if (q < a) { b = a; a = q; } else if (q < b) b = q; } const w = 1 - clamp((b - a) / 0.1), m = 0.5 + 0.5 * Math.sin(d.x * 3 + d.y * 2.4); v.multiplyScalar(1 + 0.055 * w ** 0.7); c.set('#cf6d62').lerp(C('#a80f1c').lerp(C('#4452b8'), m * 0.75), w ** 0.6); }); });
export const Alveolos: I = ({t}) => {
  const resp = 1 + 0.07 * Math.sin((t - 285) * 1.5), R = RACIMO();
  const tubos = unaVez('bronquiolo', () => [[[1.4, 7, 2], [0.6, 4, 0.6], [0, 1.2, 0]], [[0.6, 4, 0.6], [2.2, 2.6, -0.4], [3.3, 1.8, -1.4]], [[0.6, 4, 0.6], [-1.8, 2.6, -0.8], [-3.2, 1.4, -1.8]], [[0.2, 2, 0.2], [-0.8, -0.9, -1.4], [-1.2, -1.8, -2.2]]].map((q) => pintar(new THREE.TubeGeometry(curva(q), 60, 0.34, 18), (_, c) => c.set('#e39a88'))));
  const q = camaraEn([[286, [0.8, 1.6, 7.6], [0, 0.4, -1], 54], [288, [-0.9, 0.7, 4.6], [0.2, 0.1, -1], 46], [290.2, [0.7, 0.2, 2.9], [0.6, 0.1, -0.6], 42], [291.6, [0.55, 0.15, 1.9], [0.5, 0.1, -0.6], 42]] as K[], t);
  const via = curva([[1.4, 7, 2], [0.6, 4, 0.6], [0, 1.2, 0], [0, 0.1, 0]]);
  return <Lienzo amb={0.28}>
    <Niebla color="#3a0c18" d={0.07} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.4} color="#cfe6ff" /><directionalLight position={[-4, 6, 6]} intensity={1.5} color="#fff0e0" /><directionalLight position={[5, -2, -5]} intensity={2.8} color="#4ab4ff" /><pointLight position={[0, 0, 0.4]} intensity={7} color="#8fe6ff" />
    {tubos.map((g, i) => <mesh key={i} geometry={g}><MatCarne bulto={0.35} poro={6} borde="#ffd6c8" bf={0.5} /></mesh>)}
    <Instancias geo={alveolo()} n={R.length} f={(i) => ({p: [R[i].p.x * resp, R[i].p.y * resp, R[i].p.z], r: [azar(i) * 6, azar(i + 20) * 6, 0], s: R[i].r * resp})}><MatCarne bulto={0.2} poro={5} brillo={0.9} borde="#ffc8c0" bf={0.55} op={0.93} /></Instancias>
    <Flujo c={via} t={t} n={110} vel={0.45} ancho={0.35} tam={0.13} color="#8fe8ff" />
    {/* oxígeno que cruza de cada globito a la sangre */}
    <Puntos n={420} tam={0.085} op={0.95} color="#7fe4ff" encima f={(i) => { const a = R[i % 34], d = fib(60)[i % 60], k = mod1(azar(i) + t * 0.4); return [(a.p.x + d.x * a.r * (0.4 + k)) * resp, (a.p.y + d.y * a.r * (0.4 + k)) * resp, a.p.z + d.z * a.r * (0.4 + k)]; }} brillo={(i) => Math.sin(Math.PI * mod1(azar(i) + t * 0.4))} />
  </Lienzo>;
};
export const Cancha: I = ({t}) => {
  const NX = 230, NY = 110, W = 23.8, H = 11;
  const g = unaVez('cancha', () => { const q = new THREE.PlaneGeometry(W, H, NX, NY), p = q.attributes.position; const col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = Math.sin(x * 5.2) * Math.sin(y * 5.2 + Math.floor(x) * 0.7), v = Math.abs(Math.sin(x * 2.6 + 0.8 * Math.sin(y * 2))) * Math.abs(Math.sin(y * 2.9 + 0.8 * Math.sin(x * 2.2))); c.set('#b8564e').lerp(C('#dd8a78'), 0.5 + 0.5 * k).lerp(C('#b8202c'), 0.75 * clamp(1 - v * 5)); c.toArray(col, i * 3); }
    q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.userData.o = (p.array as Float32Array).slice(); return q; });
  const p = g.attributes.position as THREE.BufferAttribute, o = g.userData.o as Float32Array;
  const des = sube(t, 291.2, 294.4, 296.9, 299.2);
  for (let i = 0; i < p.count; i++) { // de bola plegada a superficie plana
    const x = o[i * 3], y = o[i * 3 + 1], u = x / W, v = y / H, k = clamp(des * 1.7 - 0.7 * Math.hypot(u, v) * 1.4), w = k * k * (3 - 2 * k);
    const a = u * Math.PI * 2, b = v * Math.PI * 0.97, r = 1.75 * (1 + 0.1 * Math.sin(a * 5 + 3 * b) * Math.sin(b * 6 + 1) * Math.cos(b) + 0.045 * Math.sin(a * 13 + 4 * b) * Math.sin(b * 12) * Math.cos(b)) * (1 + 0.05 * Math.sin(t * 1.5));
    const bx = r * Math.cos(b) * Math.sin(a), by = r * Math.sin(b) + 1.6, bz = r * Math.cos(b) * Math.cos(a);
    const fx = x, fy = 0.05 * Math.sin(x * 5.2) * Math.sin(y * 5.2) + 0.12 * Math.sin(x * 0.6 + t * 1.2) * (1.2 - w * 0.6) + 1.2 * Math.sin(w * Math.PI) * Math.sin(u * 9 + v * 5), fz = -y;
    p.setXYZ(i, bx + (fx - bx) * w, by + (fy - by) * w, bz + (fz - bz) * w);
  }
  p.needsUpdate = true; g.computeVertexNormals();
  const li = sube(t, 294.0, 294.9, 296.7, 297.2);
  const LIN = [[0, 5.485, 23.77, 0.09], [0, -5.485, 23.77, 0.09], [0, 4.115, 23.77, 0.07], [0, -4.115, 23.77, 0.07], [-11.885, 0, 0.09, 10.97], [11.885, 0, 0.09, 10.97], [-6.4, 0, 0.07, 8.23], [6.4, 0, 0.07, 8.23], [0, 0, 12.8, 0.07]];
  const q = camaraEn([[290.2, [0.9, 2.2, 4.6], [0, 1.6, 0], 44], [292.4, [-2.5, 4.2, 8.5], [0, 0.9, 0], 48], [294.8, [-6.5, 6.2, 13.5], [0, 0, 0], 50], [296.9, [3.5, 7.4, 13.8], [0, 0, 0], 50], [298.8, [1.2, 3.2, 6.0], [0, 1.5, 0], 46], [300.2, [0.2, 1.9, 3.4], [0, 1.6, 0], 46]] as K[], t);
  const red = unaVez('redTenis', () => { const P: number[] = []; for (let i = 0; i <= 64; i++) { const z = -5.6 + i * 0.175; P.push(0, 0, z, 0, 1, z); } for (let j = 0; j <= 6; j++) P.push(0, j / 6, -5.6, 0, j / 6, 5.6); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); return b; });
  return <Lienzo amb={0.32}>
    <Ojo q={q} t={t} />
    <ambientLight intensity={0.4} color="#cfe6ff" /><directionalLight position={[-5, 9, 6]} intensity={2.6} color="#fff0e0" /><directionalLight position={[6, 3, -8]} intensity={2.2} color="#4ab4ff" />
    <mesh geometry={g}><meshPhysicalMaterial vertexColors side={THREE.DoubleSide} roughness={0.45} clearcoat={0.7} clearcoatRoughness={0.3} emissive="#4a0e12" emissiveIntensity={0.3} /></mesh>
    {li > 0.01 && <>{LIN.map(([x, z, w, h], i) => <mesh key={i} position={[x, 0.24, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}><planeGeometry args={[w, h]} /><meshBasicMaterial color="#ffffff" transparent opacity={li} depthTest={false} /></mesh>)}
      <lineSegments geometry={red} position={[0, 0.25, 0]} scale={[1, li, 1]}><lineBasicMaterial color="#eaf6ff" transparent opacity={0.65 * li} /></lineSegments>
      <mesh position={[0, 0.25 + li, 0]}><boxGeometry args={[0.07, 0.09, 11.2]} /><meshBasicMaterial color="#fff" transparent opacity={li} /></mesh></>}
    <Puntos n={260} tam={0.07} op={0.55} color="#8fe8ff" f={(i) => [(azar(i) - 0.5) * 26, 0.3 + 6 * mod1(azar(i + 300) + t * 0.05), (azar(i + 700) - 0.5) * 16]} />
  </Lienzo>;
};

// ---------- filtro del riñón (glomérulo) ----------
export const Filtro: I = ({t}) => {
  const {asas, G} = unaVez('glom', () => { const asas = Array.from({length: 15}, (_, k) => { const d = fib(15)[k], x = V(azar(k) - 0.5, azar(k + 9) - 0.5, azar(k + 19) - 0.5).cross(d).normalize(), y = d.clone().cross(x), P: number[][] = [[0, 1.75, 0]]; for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI * 2 - 1.57, r = 0.62 + 0.13 * Math.sin(i * 2 + k); const q = d.clone().multiplyScalar(0.86).addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r); P.push([q.x, q.y, q.z]); } P.push([0.12, 1.75, 0]); return curva(P); }); return {asas, G: asas.map((c, k) => pintar(barrido(c, (u) => 0.155 + 0.02 * Math.sin(u * 40 + k), 150, 16), (_, q) => q.set('#c23038').lerp(C('#e8746a'), azar(k + 4))))}; });
  const entra = unaVez('entra', () => curva([[-3.4, 4.2, 1.2], [-1.4, 3.0, 0.5], [-0.1, 1.7, 0]])), sale = unaVez('sale', () => curva([[0.15, 1.7, 0], [1.4, 3.1, -0.4], [3.4, 3.2, -0.6], [4.3, 0.6, 0.0], [3.0, -2.4, 0.9], [2.2, -5.2, 0.9], [2.8, -8.5, 0.6]])), tub = unaVez('tubulo', () => curva([[0, -1.6, 0], [0.1, -2.8, 0.1], [1.0, -3.8, 0.2], [0.8, -5.2, -0.1], [1.1, -7, 0], [0.9, -11, 0]]));
  const V2 = unaVez('vasosG', () => [pintar(new THREE.TubeGeometry(entra, 60, 0.36, 20), (_, c) => c.set('#b01c26')), pintar(new THREE.TubeGeometry(sale, 140, 0.3, 20), (_, c) => c.set('#b3283a'))]);
  const caps = unaVez('capsula', () => pintar(new THREE.SphereGeometry(2.15, 90, 60, 0, 6.2832, 0.42, 2.55), (v, c) => { v.multiplyScalar(1 + 0.02 * Math.sin(v.x * 9) * Math.sin(v.y * 9) * Math.sin(v.z * 9)); c.set('#e8a27e'); }));
  const tg = unaVez('tubG', () => pintar(barrido(tub, (u) => 0.5 + 0.3 * Math.max(0, 1 - u * 9) + 0.02 * Math.sin(u * 90), 160, 26), (_, c) => c.set('#e6a66e')));
  const q = camaraEn([[318.4, [-2.4, 2.4, 6.6], [0, 0.4, 0], 54], [321, [1.8, 0.9, 5.4], [0, 0, 0], 46], [323.8, [3.6, -0.6, 5.2], [0.2, -0.9, 0], 46], [326.4, [-1.3, -3.4, 5.4], [1.0, -3.8, 0], 46], [329.6, [-0.9, -5.6, 5.0], [1.2, -5.6, 0.2], 46]] as K[], t);
  const PS = useMemo(() => sale.getSpacedPoints(200), [sale]), PT = useMemo(() => tub.getSpacedPoints(200), [tub]);
  const recup = paso(t, 326.4, 327.6);
  return <Lienzo amb={0.28}>
    <Niebla color="#2a0d10" d={0.045} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.4} color="#ffd8c0" /><directionalLight position={[-4, 6, 6]} intensity={1.5} color="#fff0de" /><directionalLight position={[5, 2, -6]} intensity={2.6} color="#4aa8ff" /><pointLight position={[0, 0, 0]} intensity={9} color="#ff7a4a" /><pointLight position={[1, -4.5, 1.6]} intensity={9} color="#ffd060" />
    {G.map((g, i) => <mesh key={i} geometry={g}><MatCarne bulto={0.3} poro={7} brillo={0.85} borde="#ffb0a0" bf={0.6} /></mesh>)}
    {V2.map((g, i) => <mesh key={i} geometry={g}><MatCarne bulto={0.3} poro={4} borde="#ff8a80" bf={0.5} op={0.75} /></mesh>)}
    <mesh geometry={caps} renderOrder={4}><meshPhysicalMaterial color="#ffb48a" transparent opacity={0.1} roughness={0.2} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <mesh geometry={tg} renderOrder={4}><meshPhysicalMaterial color="#f0b070" transparent opacity={0.36} roughness={0.25} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    {[entra, sale].map((c, i) => <Globulos key={i} c={c} n={i ? 60 : 36} s={0.13} r={0.16} fase={t * (i ? 0.16 : 0.42)} t={t} />)}
    {asas.map((c, i) => <Flujo key={i} c={c} t={t} n={18} vel={0.3} ancho={0.1} tam={0.16} color="#ff6a5a" op={0.8} />)}
    {/* líquido filtrado: sale de los capilares, baja, y casi todo vuelve a la sangre */}
    <Instancias geo={esferaR()} n={420} f={(i) => { const k = mod1(azar(i) + t * 0.2), d = fib(70)[i % 70], c = asas[i % 15].getPointAt(azar(i + 40)); let P: THREE.Vector3; const vuelve = i % 12 !== 0;
      if (k < 0.3) P = c.clone().lerp(d.clone().multiplyScalar(1.95), k / 0.3); else if (k < 0.45) P = d.clone().multiplyScalar(1.95).lerp(PT[0], (k - 0.3) / 0.15); else { const u = (k - 0.45) / 0.55; P = PT[Math.floor(u * 170)].clone().add(V((azar(i + 5) - 0.5) * 0.6, 0, (azar(i + 6) - 0.5) * 0.6)); const e = 0.35 + 0.4 * azar(i + 12); if (vuelve && recup > 0 && u > e) P.lerp(PS[Math.min(200, 120 + Math.floor(u * 80))], paso(u, e, e + 0.2) * recup); }
      return {p: [P.x, P.y, P.z], s: (0.04 + 0.035 * azar(i + 31)) * Math.min(1, k * 14, (1 - k) * 12) + 1e-5, c: vuelve ? '#ffd24a' : '#ff9a1e'}; }}><meshPhysicalMaterial roughness={0.12} clearcoat={1} emissive="#c07a10" emissiveIntensity={0.6} /></Instancias>
  </Lienzo>;
};

// ---------- células del hígado alrededor de su vena ----------
export const Lobulillo: I = ({t}) => {
  const cel = unaVez('hepato', () => pintar(new THREE.IcosahedronGeometry(1, 14), (v, c) => { const m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)); v.multiplyScalar(0.62 + 0.38 * (0.86 / m)); const n = Math.sin(v.x * 4 + 2 * Math.sin(v.y * 5)) * Math.sin(v.z * 5 + 1.7 * Math.sin(v.x * 6 + 1)); v.multiplyScalar(1 + 0.04 * n); c.set('#5e1d16').lerp(C('#a84c34'), 0.5 + 0.5 * n); }));
  const L = unaVez('hepL', () => { const o: number[][] = []; for (let k = 0; k < 20; k++) for (let r = 0; r < 13; r++) for (let y = 0; y < 3; y++) { const a = (k / 20) * 6.283 + 0.05 * Math.sin(r * 1.3 + k), R = 1.75 + r * 0.72; o.push([Math.cos(a) * R, -y * 0.74, Math.sin(a) * R, a, r]); if (R > 4.6) { const a2 = a + 3.1416 / 20; o.push([Math.cos(a2) * R, -y * 0.74 + 0.1, Math.sin(a2) * R, a2, r]); } } return o; });
  const q = camaraEn([[357.8, [-4.6, 6.4, 6.6], [0, -0.4, 0], 54], [360.4, [-1.2, 4.0, 5.8], [0.2, -0.5, 0], 48], [363, [2.8, 2.6, 4.4], [0.2, -0.5, -0.4], 46], [365.8, [2.4, 1.5, 2.6], [0, -1.0, -0.6], 48]] as K[], t);
  return <Lienzo amb={0.28}>
    <Niebla color="#2a0a08" d={0.06} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.35} color="#ffd0b8" /><directionalLight position={[-4, 8, 4]} intensity={1.7} color="#fff0dc" /><directionalLight position={[6, 3, -6]} intensity={2} color="#4aa8ff" /><pointLight position={[0, -0.8, 0]} intensity={26} color="#5a7aff" /><pointLight position={[3, 1.6, 2]} intensity={8} color="#ffb050" />
    <Instancias geo={cel} n={L.length} f={(i) => { const [x, y, z, a, r] = L[i], b = 0.03 * Math.sin(t * 2.2 - r * 0.6 + a * 2); return {p: [x, y + b, z], r: [0, -a, 0], s: [0.37, 0.4, r > 3 ? 0.4 : 0.27]}; }}><MatCarne bulto={0.4} poro={7} brillo={0.85} borde="#ffb090" bf={0.45} /></Instancias>
    {/* luces de trabajo: cada célula hace varias tareas */}
    <Puntos n={520} tam={0.34} op={0.8} color="#ffc65a" f={(i) => { const l = L[(i * 7) % L.length]; return [l[0], l[1] + 0.42, l[2]]; }} brillo={(i) => Math.max(0, Math.sin(t * 2.4 + azar(i) * 60)) ** 6} />
    <Instancias geo={geoGlobulo()} n={380} f={(i) => { const k = mod1(azar(i) + t * 0.13), a = ((i % 20) + 0.5) / 20 * 6.283 + 0.05 * Math.sin(k * 20), R = 11 - 10.2 * k, y = (azar(i + 3) - 0.62) * 1.7 - (k > 0.86 ? (k - 0.86) * 22 : 0); return {p: [Math.cos(a) * R, y, Math.sin(a) * R], r: [i + t, i * 2, t * 0.7], s: 0.155}; }}><meshPhysicalMaterial color="#c0141c" roughness={0.42} clearcoat={0.6} emissive="#5a0608" emissiveIntensity={0.4} /></Instancias>
    <Puntos n={260} tam={0.12} op={0.85} color="#7dff8a" f={(i) => { const l = L[(i * 11) % L.length], k = mod1(azar(i + 9) + t * 0.12), s = 1 + 0.9 * k; return [l[0] * s, 0.42, l[2] * s]; }} />
    <mesh position={[0, -4, 0]}><cylinderGeometry args={[1.3, 1.2, 6, 60, 1, true]} /><meshPhysicalMaterial color="#4a1a34" side={THREE.DoubleSide} roughness={0.4} clearcoat={0.7} /></mesh>
  </Lienzo>;
};

// ---------- arteria coronaria que se tapa ----------
export const Coronaria: I = ({t}) => {
  const eje = () => curva([[0, 0, 6], [0.2, 0.1, 1], [-0.3, 0, -5], [0.5, 0.3, -11], [1.2, 0.2, -18]]), c = unaVez('ejeCor', eje);
  const cierra = paso(t, 412.4, 415.4), g0 = tubo('cor', eje, (u, a) => 1.5 * (1 - 0.02 * Math.sin(a * 9 + u * 30)), (u, a, q) => { const placa = Math.exp(-(((u - 0.47) / 0.085) ** 2)) * (0.5 + 0.5 * Math.cos(a - 0.7)); q.set('#8e1f22').lerp(C('#d65a4e'), 0.5 + 0.5 * Math.sin(a * 9 + u * 30)).lerp(C('#e8c065'), clamp(placa * 1.7)); }, 260, 90);
  const g = useMemo(() => { const q = g0.clone(); q.userData.o = (g0.attributes.position.array as Float32Array).slice(); return q; }, [g0]);
  const p = g.attributes.position as THREE.BufferAttribute, o = g.userData.o as Float32Array, nv = 91, F = useMemo(() => c.getSpacedPoints(260), [c]);
  for (let i = 0; i < p.count; i++) { const j = Math.floor(i / nv), u = j / 260, a = ((i % nv) / 90) * 6.2832, k = cierra * 0.74 * Math.exp(-(((u - 0.47) / 0.085) ** 2)) * (0.62 + 0.38 * Math.cos(a - 0.7)) * (1 + 0.1 * Math.sin(a * 6 + u * 90)), e = F[j], lt = 1 + 0.02 * Math.sin(t * 7.5 - u * 8); p.setXYZ(i, e.x + (o[i * 3] - e.x) * (1 - k) * lt, e.y + (o[i * 3 + 1] - e.y) * (1 - k) * lt, o[i * 3 + 2] + (e.z - o[i * 3 + 2]) * k); }
  p.needsUpdate = true; g.computeVertexNormals();
  const tapa = paso(t, 415.2, 416.6), fase = 0.3 * Math.min(t - 411, 3.6) + 0.3 * 0.9 * (1 - Math.exp(-Math.max(0, t - 414.6) * 1.1)) / 1.1, m = c.getPointAt(0.455);
  const q = camaraEn([[411.8, [0.5, 0.5, 4.8], [0, 0, -2], 62], [414, [-0.4, 0.3, 1.8], [-0.1, 0, -4], 54], [416.6, [0.2, 0.25, -0.4], [-0.2, 0, -5], 50], [419.8, [0.1, 0.1, -1.6], [-0.2, 0, -5.4], 48]] as K[], t);
  return <Lienzo amb={0.35}>
    <Niebla color={tapa > 0.5 ? '#16040a' : '#3a0608'} d={0.07 + 0.03 * tapa} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.4} color="#ffb8a8" /><pointLight position={[q[0], q[1] + 0.6, q[2] - 0.3]} intensity={11} color="#ffe4d0" /><pointLight position={[0.3, 0.3, -11]} intensity={34 * (1 - tapa)} color="#ff5a3a" />
    <mesh geometry={g}><MatCarne dentro bulto={0.45} poro={3} borde="#ff9a80" bf={0.3} /></mesh>
    <Globulos ojo={q} c={c} n={230} s={0.25} r={1.05} fase={fase} t={t} b={1} filtro={(i, u) => { const ce = Math.exp(-(((u - 0.47) / 0.075) ** 2)) * cierra; return (1 - 0.55 * ce) * (u > 0.47 ? 1 - tapa : 1); }} />
    {/* coágulo */}
    <Instancias geo={geoGlobulo()} n={150} f={(i) => { const d = fib(150)[i], k = paso(t, 415 + azar(i) * 1.2, 415.6 + azar(i) * 1.2), r = 0.55 * Math.cbrt(azar(i + 7)) + 0.12; return {p: [m.x + d.x * r, m.y + d.y * r, m.z + d.z * r * 1.3], r: [i, i * 2, i * 3], s: 0.23 * k + 1e-5, c: i % 5 ? '#6a0a10' : '#d9b27a'}; }}><meshPhysicalMaterial roughness={0.5} clearcoat={0.5} /></Instancias>
  </Lienzo>;
};

// ---------- neuronas que viven de la sangre ----------
export const Neuronas: I = ({t}) => {
  const {soma, dend, ram, N} = unaVez('neuro', () => {
    const N = [[0, 0, 0], [2.9, 1.2, -2.2], [-2.9, 0.8, -1.8], [1.4, -2.0, -2.8], [-1.6, 2.4, -4.0], [4.4, -1.2, -5.0], [-4.6, -1.6, -5.2], [1.0, 2.9, -6.4], [-0.8, -2.8, -7.0], [5.0, 3.0, -7.6], [-5.2, 3.0, -8.0], [2.6, 0.2, -8.6]].map((p) => V(p[0], p[1], p[2])), dend: THREE.BufferGeometry[] = [], ram: THREE.Curve<THREE.Vector3>[] = [];
    N.forEach((p, k) => fib(9).forEach((d, i) => { const s = k * 20 + i, L = 1.6 + 1.7 * azar(s), Q = [p.clone().addScaledVector(d, 0.25)]; let v = d.clone(); for (let j = 1; j <= 6; j++) { v = v.clone().add(V(azar(s + j) - 0.5, azar(s + j + 40) - 0.5, azar(s + j + 80) - 0.5).multiplyScalar(0.75)).normalize(); Q.push(Q[j - 1].clone().addScaledVector(v, L / 6)); } const c = new THREE.CatmullRomCurve3(Q); ram.push(c); dend.push(pintar(barrido(c, (u) => 0.13 * (1 - u) ** 1.3 + 0.022, 34, 8), (_, q) => q.set('#c79ad0')));
      const Q2 = [Q[3]]; let w = v.clone().add(V(azar(s + 9) - 0.5, azar(s + 19) - 0.5, azar(s + 29) - 0.5).multiplyScalar(2)).normalize(); for (let j = 1; j <= 4; j++) { w = w.clone().add(V(azar(s + j + 7) - 0.5, azar(s + j + 47) - 0.5, azar(s + j + 87) - 0.5).multiplyScalar(0.7)).normalize(); Q2.push(Q2[j - 1].clone().addScaledVector(w, L / 6)); } const c2 = new THREE.CatmullRomCurve3(Q2); ram.push(c2); dend.push(pintar(barrido(c2, (u) => 0.055 * (1 - u) + 0.016, 22, 6), (_, q) => q.set('#c79ad0'))); }));
    const soma = pintar(new THREE.IcosahedronGeometry(1, 20), (v, c) => { v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 4 + 1) * Math.sin(v.y * 4) + 0.1 * Math.sin(v.z * 6)); c.set('#d8a4da'); });
    return {soma, dend, ram, N};
  });
  const muere = paso(t, 453.2, 457.6), viva = 1 - muere, vaso = unaVez('vasoN', () => curva([[-7, -2.4, -1.6], [-3, -1.7, -0.4], [0, -1.35, -0.7], [3, -0.6, -0.9], [7, 0.6, -2.4]])), vg = unaVez('vasoNg', () => pintar(new THREE.TubeGeometry(vaso, 140, 0.4, 24), (_, c) => c.set('#c23a40')));
  const q = camaraEn([[450.2, [2.6, 1.5, 5.6], [0, -0.2, -1], 54], [453, [0.2, 0.7, 3.7], [0, -0.3, -1.2], 46], [456, [-1.9, 0.9, 3.3], [0.1, 0, -1.6], 46], [459, [-1.0, 1.5, 4.6], [0.2, 0, -2.4], 48], [462, [0.6, 0.9, 5.6], [0, 0, -2], 48]] as K[], t);
  const fase = 0.2 * Math.min(t - 450, 3.2) + 0.2 * (1 - Math.exp(-Math.max(0, t - 453.2) * 1.6)) / 1.6, tinte = C('#ffffff').lerp(C('#565a68'), muere);
  const RAM = useMemo(() => ram.map((c) => c.getSpacedPoints(24)), [ram]);
  return <Lienzo amb={0.4}>
    <Niebla color={viva > 0.5 ? '#0c0f34' : '#07080f'} d={0.09} /><Ojo q={q} t={t} />
    <ambientLight intensity={0.4} color="#a8b8ff" /><directionalLight position={[-4, 6, 5]} intensity={2.2 - 0.9 * muere} color="#fff0f8" /><directionalLight position={[5, 1, -6]} intensity={2.6 * (0.35 + 0.65 * viva)} color="#4a9aff" /><pointLight position={[0, -0.9, 0.4]} intensity={9 * viva} color="#ff5a4a" />
    {N.map((p, i) => { const f = viva * Math.max(0, Math.sin(t * 3.1 + i * 1.9)) ** 5; return <mesh key={i} geometry={soma} position={p} scale={0.46 + 0.08 * azar(i)} rotation={[i, i * 2, 0]}><MatCarne bulto={0.4} poro={4} tinte={'#' + tinte.getHexString()} emis="#5ac8ff" ei={0.1 * viva + 0.75 * f} borde={viva > 0.4 ? '#a0d8ff' : '#5a6478'} bf={0.7} /></mesh>; })}
    {dend.map((g, i) => <mesh key={i} geometry={g}><MatCarne bulto={0.3} poro={6} tinte={'#' + tinte.getHexString()} emis="#3a78ff" ei={0.12 * viva} borde={viva > 0.4 ? '#8fc8ff' : '#4a5264'} bf={0.6} /></mesh>)}
    <Puntos n={620} tam={0.17} op={0.95} color="#8fe4ff" encima f={(i) => { const c = RAM[i % RAM.length], k = mod1(azar(i) + t * (0.45 + 0.4 * azar(i + 3))), p = c[Math.floor(k * 24)]; return [p.x, p.y, p.z]; }} brillo={(i) => (azar(i + 70) < viva ? 1 : 0)} />
    <mesh geometry={vg} renderOrder={3}><meshPhysicalMaterial color={C('#e0484a').lerp(C('#4a2a3a'), muere)} transparent opacity={0.4} roughness={0.25} clearcoat={1} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <Globulos c={vaso} n={70} s={0.17} r={0.2} fase={fase} t={t * viva} filtro={(i) => (azar(i + 60) < 1 - 0.85 * muere ? 1 : 0)} />
    <Puntos n={130} tam={0.1} op={0.9 * viva} color="#ff9a8a" f={(i) => { const p = vaso.getPointAt(azar(i)), k = mod1(azar(i + 8) + t * 0.35), d = fib(130)[i]; return [p.x + d.x * (0.4 + k), p.y + Math.abs(d.y) * (0.4 + 1.3 * k), p.z + d.z * (0.4 + k)]; }} />
  </Lienzo>;
};
