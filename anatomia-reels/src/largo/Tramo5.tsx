// 6:26 – 6:55,4 · el mito del pelo y las uñas
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {azar, barrido, Borde, Cam, CALIDO, clamp, coser, curva, ease, esfera, Humedo, Instancias, Luz, mez, NOCHE, P, Plano, paso, pintar, placaPiel, Puntos, ruido, TEAL, unaVez, V} from './Kit';
import {Piel} from './Tramo1';

// ---------- dedo y uña ----------
const S = (x: number, a: number, b: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const MZ = 0.7; // medio ancho de la uña
const yUna = (x: number, z: number) => 0.83 - 0.36 * z * z - 0.055 * Math.max(0, x) ** 2 - 0.03 * Math.max(0, -x - 0.3);
const borde = (z: number, ret: number) => -0.42 - 0.24 * ret + 0.3 * (z / MZ) ** 2; // cutícula en forma de U
const NU = 250, NV = 170;
const cA = new THREE.Color('#e2a585'), cB = new THREE.Color('#c97b62'), cC = new THREE.Color('#f0c0a4'), tmp = new THREE.Color();
const geoDedo = (ret: number) => unaVez('dedo' + ret.toFixed(3), () => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const punta = 1.62 - 0.07 * ret;
  for (let i = 0; i <= NU; i++) {
    const s = i / NU;
    // más puntos en la zona de la uña y en la punta
    const x = s < 0.25 ? -6.5 + (s / 0.25) * 5 : -1.5 + (punta + 1.5) * Math.sin(((s - 0.25) / 0.75) * Math.PI / 2);
    const q = clamp((x - 0.25) / (punta - 0.25));
    const R = Math.sqrt(Math.max(0, 1 - q ** 2.5)) * (1 + 0.07 * Math.exp(-((x + 2.7) ** 2) / 0.5) + 0.03 * S(-x, 1.5, 6));
    for (let j = 0; j <= NV; j++) {
      const a = (j / NV) * Math.PI * 2 - Math.PI / 2;
      let y = 0.86 * R * Math.sin(a), z = 0.97 * R * Math.cos(a);
      const up = S(Math.sin(a), 0.05, 0.35);
      // pliegues de la articulación y líneas finas
      const nud = Math.exp(-((x + 2.7) ** 2) / 0.22) * up;
      let h = -0.035 * nud * (0.5 + 0.5 * Math.sin(x * 34 + 1.5 * Math.sin(z * 4))) ** 2;
      h += 0.006 * ruido(x * 17, z * 15, y * 15) + 0.012 * ruido(x * 4, z * 4, y * 4) - 0.004 * Math.abs(Math.sin(x * 26 + 3 * ruido(x * 3, z * 5, y * 3))) * (1 - up * S(x, -0.6, -0.2));
      if (Math.sin(a) < 0 && x > -0.6) h += 0.005 * Math.sin(38 * Math.hypot(x - 0.4, z * 1.2) + 2 * ruido(x, z)); // huella
      y *= 1 + h; z *= 1 + h;
      let rosa = 0;
      if (Math.sin(a) > 0 && x > -1.6) {
        const xb = borde(Math.min(Math.abs(z), MZ), ret), lat = MZ - 0.05 * ret;
        const den = S(x, xb - 0.03, xb + 0.05) * (1 - S(Math.abs(z), lat - 0.05, lat + 0.02));
        const yu = yUna(x, z);
        // reborde de piel: atrás y a los lados
        const rAtras = Math.exp(-((x - xb + 0.13) ** 2) / 0.022) * (1 - S(Math.abs(z), 0.72, 0.9)) * (x < xb + 0.05 ? 1 : 0);
        const rLado = Math.exp(-((Math.abs(z) - lat - 0.09) ** 2) / 0.008) * S(x, -0.5, 0) * (1 - S(x, 0.9, 1.35));
        const fuera = Math.max(y, (yu + 0.045) * S(1 - Math.abs(z), 0.02, 0.32) * (x < xb + 0.05 ? 1 : 0) * S(x, -1.3, -0.7)) + 0.05 * rAtras * (1 - 0.35 * ret) + 0.05 * rLado;
        y = fuera * (1 - den) + Math.min(y, yu - 0.07) * den;
        rosa = Math.max(rAtras, rLado);
      }
      pos.push(x, y, z);
      tmp.copy(cA).lerp(cC, 0.5 + 0.5 * ruido(x * 2, z * 2.4, y * 2)).lerp(cB, clamp(0.45 * nud + 0.4 * rosa + 0.45 * S(x, 0.9, 1.6) + 0.1 * ruido(x * 9, z * 9, y * 9)));
      col.push(tmp.r, tmp.g, tmp.b);
      if (i < NU && j < NV) { const m = i * (NV + 1) + j; idx.push(m, m + NV + 1, m + 1, m + 1, m + NV + 1, m + NV + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return coser(g);
});
const finUna = (z: number, largo: number) => 1.72 + largo - 0.34 * (z / MZ) ** 2 - 0.12 * (Math.abs(z) / MZ) ** 8;
const geoUna = (largo: number) => unaVez('una' + largo.toFixed(3), () => pintar(new THREE.BoxGeometry(1, 1, 1, 150, 2, 90), (p, c) => {
  const z = p.z * 2 * (MZ + 0.03), u = p.x + 0.5, x0 = borde(Math.min(Math.abs(z), MZ), 1) - 0.07, x = x0 + u * (finUna(z, largo) - x0), lado = p.y;
  const bz = Math.abs(z) / MZ;
  c.set('#eea596').lerp(new THREE.Color('#f8cabb'), 0.5 + 0.4 * Math.sin(z * 9 + 0.6 * ruido(x, z * 6)));
  const luna = Math.hypot((x + 0.42) / 0.5, z / 0.46); // media luna
  c.lerp(new THREE.Color('#fbe9e0'), 0.85 * (1 - S(luna, 0.82, 1.02)));
  const libre = 1.4 - 0.2 * bz * bz;
  c.lerp(new THREE.Color('#c9806f'), 0.5 * Math.exp(-(((x - libre + 0.05) / 0.045) ** 2)));
  c.lerp(new THREE.Color('#f7efdf'), S(x, libre - 0.01, libre + 0.05));
  p.set(x, yUna(x, z) + lado * 0.055 + 0.0011 * Math.sin(z * 52 + 2 * ruido(z * 9, 1)), z);
}));
// franja que antes tapaba la piel
const geoFranja = (ret: number) => unaVez('franja' + ret.toFixed(3), () => {
  const g = new THREE.PlaneGeometry(1, 1, 24, 80), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i) * 2 * (MZ - 0.03), u = p.getY(i) + 0.5, x = borde(z, ret) + u * (borde(z, 0) - borde(z, ret));
    p.setXYZ(i, x, yUna(x, z) + 0.036, z);
  }
  return coser(g);
});
const PASOS = 24;
const Dedo: React.FC<{ret?: number; largo?: number; tono?: string; oro?: number}> = ({ret = 0, largo = 0, tono = '#ffffff', oro = 0}) => {
  const r = Math.round(ret * PASOS) / PASOS;
  return (
    <group>
      <mesh geometry={geoDedo(r)}><Humedo vertexColors color={tono} roughness={0.52} clearcoat={0.18} sheen={0.6} sheenColor="#ffb0a0" side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geoUna(Math.round(largo * 40) / 40)}><Humedo vertexColors color={tono} roughness={0.22} clearcoat={1} clearcoatRoughness={0.12} /></mesh>
      {oro > 0 && r > 0 && <mesh geometry={geoFranja(r)}><meshStandardMaterial color="#ffc21a" emissive="#ff9a00" emissiveIntensity={0.45} transparent opacity={0.7 * oro} side={THREE.DoubleSide} depthWrite={false} /></mesh>}
    </group>
  );
};
const PALIDO = '#dcd6dc';
const Pregunta: React.FC<P> = ({k}) => (
  <>
    <Cam pos={mez([-2.6, 3.0, 5.2], [0.6, 2.7, 4.2], ease(k))} mira={mez([-1.2, 0, 0], [0.2, 0.2, 0], ease(k))} fov={36} />
    <Luz /><Dedo />
  </>
);
const Largas: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([2.9, 2.2, 2.9], [3.2, 1.5, 2.3], k)} mira={[0.75, 0.35, 0]} fov={36} />
    <Luz borde="#ffc04a" /><Dedo tono={PALIDO} largo={0.42 * paso(t, a + 0.7, a + 2.1) * (1 - paso(t, 392.45, 392.9))} />
  </>
);
const Retira: React.FC<P> = ({t, a, k}) => {
  const ret = paso(t, a + 0.35, a + 1.8);
  return (
    <>
      <Cam pos={mez([-0.9, 3.2, 2.0], [0.5, 2.7, 2.3], ease(k))} mira={[-0.15, 0.6, 0]} fov={36} />
      <Luz borde="#ffc04a" /><Dedo tono={PALIDO} ret={ret} oro={ret} />
    </>
  );
};
const NoCrecen: React.FC<P> = ({t, a, k}) => {
  const ret = paso(t, a + 1.6, a + 3.3);
  return (
    <>
      <Cam pos={mez([3.4, 2.6, 3.6], [0.2, 3.0, 3.7], ease(k))} mira={mez([0.4, 0.2, 0], [-0.1, 0.35, 0], k)} fov={36} />
      <Luz /><Dedo tono={PALIDO} ret={ret} oro={ret} />
    </>
  );
};

// ---------- células que se dividen ----------
const geoDos = (d: number) => unaVez('dos' + d.toFixed(2), () => pintar(new THREE.SphereGeometry(1, 72, 48), (p, c) => {
  const cs = Math.sqrt(p.x * p.x + 0.015), ro = 1 - 0.14 * d;
  const r = Math.min(d, 0.97) * ro * cs + Math.sqrt(Math.max(0.01, ro * ro - (Math.min(d, 0.97) * ro) ** 2 * (1 - p.x * p.x)));
  p.multiplyScalar(r * (1 + 0.018 * ruido(p.x * 5, p.y * 5, p.z * 5)));
  c.set('#ffffff');
}));
const viva = new THREE.Color('#f08aa0'), muerta = new THREE.Color('#5d6b7c'), nVivo = new THREE.Color('#8a3fd0'), nMuerto = new THREE.Color('#39404c');
const Celula: React.FC<{d: number; m: number; giro: number}> = ({d, m, giro}) => {
  const q = Math.round(clamp(d) * 40) / 40, sep = Math.min(q, 0.97) * (1 - 0.14 * q), g = geoDos(q);
  const c = '#' + viva.clone().lerp(muerta, m).getHexString(), n = '#' + nVivo.clone().lerp(nMuerto, m).getHexString();
  return (
    <group rotation={[0.2, giro, giro * 0.7]}>
      {[-1, 1].map((s) => <mesh key={s} geometry={esfera(32, 22)} position={[s * Math.max(sep, 0.001), 0, 0]} scale={[0.36, 0.38, 0.38]}><Humedo color={n} emissive={n} emissiveIntensity={0.45 * (1 - m)} roughness={0.35} /></mesh>)}
      <Instancias geo={esfera(12, 8)} n={22} f={(i) => { const s = i % 2 ? 1 : -1, w = azar(i) * 6.28, h = azar(i + 30) * 2 - 1, r = 0.62, l = Math.sqrt(1 - h * h); return {p: [s * sep + r * h * 0.9, r * l * Math.cos(w), r * l * Math.sin(w)], r: [w, h, 0], s: [0.1, 0.05, 0.05]}; }}><Humedo color={m > 0.5 ? '#6a6660' : '#ffb84a'} emissive="#ff9a1a" emissiveIntensity={0.8 * (1 - m)} /></Instancias>
      <mesh geometry={g}><Humedo color={c} transparent opacity={0.36} depthWrite={false} roughness={0.15} clearcoat={1} /></mesh>
      <Borde geo={g} color={m > 0.5 ? '#6f8aa0' : '#ff9ab0'} f={0.9 - 0.5 * m} pot={2.2} />
    </group>
  );
};
const CEL = [[0, 0, 0, 1, 0], [-3.5, 1.1, -1.8, 0.85, 1], [3.6, 0.9, -1.6, 0.9, 2.2], [-2.7, -1.7, -1.0, 0.75, 0.4], [2.9, -1.8, -1.3, 0.8, 1.7], [0.3, 2.5, -2.8, 0.85, 2.8], [-6.2, -0.6, -4, 1, 2], [6.3, -0.4, -4, 1, 0.8], [-3.2, 3.3, -5, 1, 0.3], [3.6, 3.4, -5, 1, 1.2]];
const Dividen: React.FC<P> = ({t, a, k}) => {
  const m = paso(t, 398.3, 399.5), T = Math.min(t, 398.7);
  return (
    <>
      <Cam pos={mez([-1.4, 0.5, 8.4], [0.9, 0.2, 6.8], k)} mira={[0, 0.15, 0]} fov={40} />
      <Luz i={1 - 0.35 * m} />
      {CEL.map(([x, y, z, s, g], i) => <group key={i} position={[x, y + 0.08 * Math.sin(t * 1.3 + i), z]} scale={s * 0.95}><Celula d={i === 0 ? paso(T, a + 0.9, a + 4.2) : ease(clamp((T - a - 0.6 - azar(i) * 1.4) / 3.6))} m={m} giro={g + 0.1 * (t - a)} /></group>)}
      <Puntos n={130} tam={0.12} op={1 - m} color="#ffc24a" f={(i) => [(azar(i) - 0.5) * 11, ((azar(i + 50) * 6 + t * 0.5) % 6) - 3, (azar(i + 90) - 0.5) * 5]} />
    </>
  );
};

// ---------- la piel pierde agua ----------
const Seca: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([-1.4, 1.15, 3.6], [0.7, 0.85, 3.1], ease(k))} mira={mez([-0.3, 0.2, 0], [0.3, 0.22, 0], k)} fov={40} />
    <Luz borde="#7fd0ff" />
    <group scale={[1 - 0.05 * paso(t, a + 1.9, a + 3.2), 1, 1]} position={[0, -0.12 * paso(t, a + 1.9, a + 3.2), 0]}><Piel t={t} tono="#e4dadb" /></group>
    <Instancias geo={esfera(18, 12)} n={70} f={(i) => { const v = (azar(i + 7) + (t - a) * (0.2 + 0.12 * azar(i))) % 1; return {p: [(azar(i) - 0.5) * 7, 0.1 + v * 2.1, (azar(i + 90) - 0.5) * 4], s: 0.07 * (0.5 + azar(i + 3)) * Math.sin(Math.PI * Math.min(1, v * 1.02 + 0.02)) + 0.001}; }}>
      <Humedo color="#9fdcff" transparent opacity={0.65} roughness={0.05} clearcoat={1} emissive="#2a7fb0" emissiveIntensity={0.3} />
    </Instancias>
  </>
);

// ---------- pelo de cerca: baja la piel, no sube el pelo ----------
const PELOS = [[0, 0, 1], [-1.75, -1.1, 0.8], [1.8, -0.9, 0.85], [-3.0, 0.1, 0.8], [3.1, 0.2, 0.75], [0.8, -2.2, 0.8], [-0.9, -2.7, 0.7]];
const hoyos = () => placaPiel('hoyos', 11, 7, 330, 210, (x, y, c) => { c.set('#e2a884').lerp(new THREE.Color('#c97f60'), 0.5 + 0.5 * ruido(x * 1.3, y * 1.5, 2)); for (const [a, b] of PELOS) c.lerp(new THREE.Color('#9a4a3a'), 0.6 * Math.exp(-((x - a) ** 2 + (y + b) ** 2) / 0.05)); }, 0.05);
const Pelos: React.FC<P> = ({t, a, k}) => {
  const baja = 0.42 * paso(t, a + 0.3, a + 1.9);
  const pelo = useMemo(() => barrido(curva([[0, -0.9, 0], [0.02, 0, 0], [0.12, 1.0, 0], [0.42, 2.1, 0.05], [0.95, 3.2, 0.1]]), (u) => 0.082 * (1 - 0.5 * u) * (1 + 0.05 * ((u * 60) % 1)), 240, 20), []);
  return (
    <>
      <Cam pos={mez([-1.3, 1.25, 4.3], [0.5, 0.75, 3.5], ease(k))} mira={[0.05, 0.4, 0]} fov={38} />
      <Luz borde="#ffc04a" />
      <group position={[0, -baja, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={hoyos()}><Humedo vertexColors color={PALIDO} roughness={0.5} clearcoat={0.25} /></mesh>
        {PELOS.map(([x, z, s], i) => <mesh key={i} position={[x, -0.01, z]} rotation={[Math.PI / 2, 0, 0]} scale={[s, s, s * 1.1]}><torusGeometry args={[0.15, 0.065, 14, 40]} /><Humedo color="#b97a5e" roughness={0.5} /></mesh>)}
      </group>
      {PELOS.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s} rotation={[0, azar(i) * 1.2 - 0.6, 0]}>
          <mesh geometry={pelo}><Humedo color="#4a2a1a" roughness={0.35} clearcoat={0.6} /></mesh>
          {baja > 0.01 && <mesh position={[0.01, 0.05 - baja / s / 2, 0]}><cylinderGeometry args={[0.09, 0.09, baja / s, 24, 1, true]} /><meshStandardMaterial color="#ffc21a" emissive="#ff9a00" emissiveIntensity={0.4} /></mesh>}
        </group>
      ))}
    </>
  );
};

export const TRAMO5: Plano[] = [
  {a: 385.97, C: Pregunta, fondo: TEAL, txt: [['¿*UÑAS* Y *PELO* CRECEN?', 387.0]]},
  {a: 389.67, C: Largas, fondo: NOCHE, txt: [['SE VEN MÁS *LARGOS*', 390.8, 392.2], ['ES UN *MITO*', 392.3]]},
  {a: 393.67, C: Dividen, fondo: CALIDO, txt: [['CÉLULAS QUE SE *DIVIDEN*', 395.5, 397.5], ['YA NO HAY *ENERGÍA*', 398.2]]},
  {a: 399.97, C: Seca, fondo: TEAL, txt: [['LA PIEL PIERDE *AGUA*', 401.1, 402.3], ['Y SE *RETRAE*', 402.35]]},
  {a: 403.57, C: Pelos, fondo: NOCHE, txt: [['DEJA VER MÁS *PELO*', 405.4]]},
  {a: 407.0, C: Retira, fondo: NOCHE, txt: [['Y MÁS *UÑA*', 407.2, 408.2], ['ANTES ESTABA *ESCONDIDA*', 408.25]]},
  {a: 410.5, C: NoCrecen, fondo: TEAL, txt: [['*NO* CRECEN', 410.55, 412.1], ['LA *PIEL* SE VA HACIA ATRÁS', 412.15]]},
];
