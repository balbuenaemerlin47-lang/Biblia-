// 2:28,9 – 3:13,7 · calor, edad, enfriamiento, gravedad y manchas
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {azar, barrido, Borde, Cam, CALIDO, clamp, curva, ease, esfera, geoGlobulo, Humedo, Instancias, Luz, mez, NOCHE, P, Pelaje, pintar, placaPiel, Plano, paso, Puntos, ruido, unaVez, V} from './Kit';

// ---- músculo: haz de fibras estriadas ----
const geoFibra = () => unaVez('fibra', () => pintar(new THREE.CylinderGeometry(1, 1, 9, 22, 150, false).rotateZ(Math.PI / 2), (p, c) => {
  const e = 0.5 + 0.5 * Math.sin(p.x * 34);
  const r = 1 + 0.05 * Math.sin(p.x * 1.7) + 0.02 * e;
  p.y *= r; p.z *= r;
  c.set('#8e2130').lerp(new THREE.Color('#e06a68'), 0.25 + 0.75 * e);
}));
const HEX = (() => {
  const o: number[][] = [];
  for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) if (Math.abs(q + r) <= 3) o.push([(q + r / 2) * 0.5, r * 0.433]);
  // de adelante hacia atrás y sin las que nunca se ven: lo tapado no se pinta
  return o.filter(([z, y]) => z > -0.6 || Math.abs(y) > 0.8).sort((p, q) => q[0] + 0.4 * q[1] - p[0] - 0.4 * p[1]);
})();
const Musculo: React.FC<{contrae?: number; fino?: number; brillo?: number; color?: string}> = ({contrae = 0, fino = 0, brillo = 0, color = '#ff6a20'}) => (
  <Instancias geo={geoFibra()} n={HEX.length} f={(i) => {
    const g = (0.235 + 0.02 * azar(i)) * (1 + 0.16 * contrae) * (1 - fino * (0.18 + 0.4 * azar(i + 9)));
    return {p: [(azar(i + 30) - 0.5) * 0.5, HEX[i][1] * (1 + 0.12 * contrae), HEX[i][0] * (1 + 0.12 * contrae)], r: [azar(i) * 6, 0, 0], s: [1 - 0.14 * contrae, g, g]};
  }}>
    <Humedo vertexColors roughness={0.38} emissive={color} emissiveIntensity={brillo} />
  </Instancias>
);
const Calor: React.FC<P> = ({t, a, k}) => {
  const c = paso(t, a + 0.3, a + 1.6);
  return (
    <>
      <Cam pos={mez([-6.2, 1.6, 4.2], [-5.2, 1.1, 3.2], ease(k))} mira={[-2.2, 0, 0]} fov={40} />
      <Luz abajo="#ff6a20" borde="#ff9a4a" i={0.9 + 0.3 * c} />
      <pointLight position={[-3, 1.8, 2]} intensity={26 * c} color="#ff7a20" />
      <Musculo brillo={0.05 + 0.35 * c} />
      <Puntos n={160} tam={0.09} op={c} color="#ff9a40" f={(i) => [-6 + azar(i) * 8, -2 + ((azar(i + 200) * 5 + t * (0.5 + azar(i + 4))) % 5), -2 + azar(i + 300) * 4]} />
    </>
  );
};
const EdadEjercicio: React.FC<P> = ({t, k}) => {
  const ej = paso(t, 151.5, 151.8);
  const pulso = ej * Math.max(0, Math.sin((t - 151.5) * 6.5)) ** 0.8;
  return (
    <>
      <Cam pos={mez([-1.5, 0.9, 5.4], [1.6, 0.7, 4.6], k)} mira={mez([-0.4, 0, 0], [0.4, 0, 0], k)} fov={36} />
      <Luz />
      <Musculo fino={1 - ej} contrae={pulso} brillo={0.04 + 0.16 * pulso} color="#ffb050" />
      {ej > 0 && <Puntos n={90} tam={0.13} op={ej} color="#ffd060" f={(i) => { const x = ((azar(i) * 9 + (t - 151.5) * 6) % 9) - 4.5, q = azar(i + 50) * 6.28; return [x, Math.sin(q) * 1.02, Math.cos(q) * 1.02]; }} />}
    </>
  );
};

// ---- piel de cerca ----
const cPiel = new THREE.Color('#e0a07c'), cPiel2 = new THREE.Color('#c97f60');
const pielSana = () => placaPiel('pielSana', 9, 6, 300, 200, (x, y, c) => { c.copy(cPiel).lerp(cPiel2, 0.5 + 0.5 * ruido(x * 1.3, y * 1.5, 2)); });
const vello = (d: THREE.Vector3) => V(d.x * 4.5, 0, d.z * 3.2);
export const Piel: React.FC<{tono: string; emis?: string; ei?: number; t: number; pelo?: boolean}> = ({tono, emis = '#000000', ei = 0, t, pelo = true}) => (
  <group rotation={[-Math.PI / 2, 0, 0]}>
    <mesh geometry={pielSana()}><Humedo vertexColors color={tono} roughness={0.5} clearcoat={0.25} emissive={emis} emissiveIntensity={ei} sheen={0.7} sheenColor="#ffb0a0" /></mesh>
    {pelo && <group rotation={[Math.PI / 2, 0, 0]}><Pelaje k="vello" forma={vello} t={t} vel={1.2} filtro={(d) => d.y > 0} o={{n: 900, largo: 0.42, grosor: 1.1, raiz: '#6a4028', punta: '#d8b08c', op: 0.9}} /></group>}
  </group>
);
const tibio = new THREE.Color('#ffffff'), frio = new THREE.Color('#8fb4d8');
const PierdeCalor: React.FC<P> = ({t, a, k}) => {
  const f = paso(t, a + 1.2, a + 4);
  return (
    <>
      <Cam pos={mez([-1.6, 1.0, 3.6], [0.6, 0.8, 3.2], k)} mira={mez([-0.5, 0.25, 0], [0.4, 0.3, 0], k)} fov={40} />
      <Luz key1="#ffe0c0" borde={f > 0.5 ? '#5fb0ff' : '#ffb060'} i={0.95 - 0.2 * f} />
      <pointLight position={[0, 1.2, 1]} intensity={9 * (1 - f)} color="#ff8a3a" />
      <Piel t={t} tono={'#' + tibio.clone().lerp(frio, 0.75 * f).getHexString()} emis="#a83a10" ei={0.35 * (1 - f)} />
      <Puntos n={260} tam={0.55} op={0.1} color="#ffb27a" f={(i) => { const v = (azar(i + 7) + (t - a) * (0.18 + 0.12 * azar(i))) % 1; return [(azar(i) - 0.5) * 8 + 0.35 * Math.sin(v * 7 + i), v * 2.6, (azar(i + 90) - 0.5) * 5]; }} brillo={(i) => { const v = (azar(i + 7) + (t - a) * (0.18 + 0.12 * azar(i))) % 1; return Math.sin(v * Math.PI) * (1.2 - 0.6 * f); }} />
    </>
  );
};

// ---- red de vasos que se apaga ----
const RED = unaVez('red', () => {
  const o: Array<{c: THREE.CatmullRomCurve3; r: number; n: number}> = [];
  const rama = (x: number, y: number, ang: number, r: number, n: number, s: number) => {
    const pts: number[][] = [];
    const L = 2.3 * 0.76 ** n;
    let px = x, py = y, q = ang;
    for (let i = 0; i < 6; i++) { pts.push([px, py, 0.12 * Math.sin(px * 3 + py * 2) - 0.02 * n]); q += (azar(s + i) - 0.5) * 0.5; px += (Math.cos(q) * L) / 5; py += (Math.sin(q) * L) / 5; }
    o.push({c: curva(pts), r, n});
    const f = pts[5];
    if (n < 5) { rama(f[0], f[1], q + 0.45 + 0.3 * azar(s + 9), r * 0.7, n + 1, s * 2 + 1); rama(f[0], f[1], q - 0.45 - 0.3 * azar(s + 10), r * 0.7, n + 1, s * 2 + 2); }
  };
  rama(-4.6, 0.9, 0.0, 0.17, 0, 1);
  rama(-4.8, -1.5, 0.1, 0.13, 1, 5);
  rama(-4.4, 2.2, -0.05, 0.1, 2, 11);
  for (const [x, y, r] of [[-4.6, 0.9, 0.17], [-4.8, -1.5, 0.13], [-4.4, 2.2, 0.1]]) o.push({c: curva([[x - 6, y - 0.6, 0], [x - 2, y - 0.1, 0], [x + 0.05, y, 0.12 * Math.sin(x * 3 + y * 2)]]), r: r * 1.0, n: 0});
  return o;
});
const geoRed = () => unaVez('geoRed', () => RED.map((v) => barrido(v.c, (u) => v.r * (v.c.points[0].x < -9 ? 1 : 1 - 0.25 * u), 24, 16)));
const SeEnfria: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([-3.0, -0.6, 3.6], [-1.3, -0.2, 5.6], ease(k))} mira={mez([-2.7, 0.2, 0], [-1.5, 0.3, 0], ease(k))} fov={40} />
    <Luz i={0.55} />
    {geoRed().map((g, i) => {
      const on = 1 - paso(t, a + 0.4 + (5 - RED[i].n) * 0.45, a + 1.4 + (5 - RED[i].n) * 0.45);
      const c = new THREE.Color('#2c4f86').lerp(new THREE.Color('#e0402a'), on);
      const mat = <Humedo color={c} emissive="#ff5a1c" emissiveIntensity={0.4 * on} />, q = RED[i].c.points[0];
      return <group key={i}><mesh geometry={g}>{mat}</mesh><mesh geometry={esfera(20, 14)} position={q} scale={RED[i].r * 1.04}>{mat}</mesh></group>;
    })}
    <Puntos n={200} tam={0.06} op={0.6} color="#9fc8ff" f={(i) => [(azar(i) - 0.5) * 11, (azar(i + 60) - 0.5) * 7, (azar(i + 70) - 0.5) * 4]} />
  </>
);

// ---- termómetro ----
const TEMP = (t: number) => 37 - paso(t, 165.6, 166.4) - paso(t, 166.8, 167.5) - paso(t, 167.9, 168.6);
const Termometro: React.FC<P> = ({t, k}) => {
  const T = TEMP(t), h = 0.55 + ((T - 32) / 6) * 2.9, y0 = -1.75;
  const c = new THREE.Color('#3f8fff').lerp(new THREE.Color('#ff3a22'), (T - 33.4) / 3.6);
  return (
    <>
      <Cam pos={mez([-0.9, 0.2, 5.8], [0.5, 0.1, 5.2], ease(k))} mira={[0.75, 0, 0]} fov={42} />
      <Luz borde="#5fb8ff" />
      <group position={[-0.6, 0.35, 0]} rotation={[0, 0, -0.08]} scale={0.68}>
        <mesh><capsuleGeometry args={[0.3, 4, 12, 40]} /><meshPhysicalMaterial color="#cfeaf5" transparent opacity={0.2} roughness={0.05} clearcoat={1} depthWrite={false} /></mesh>
        <mesh position={[0, y0 - 0.2, 0]} geometry={esfera(48, 32)} scale={0.5}><meshPhysicalMaterial color="#cfeaf5" transparent opacity={0.22} roughness={0.05} clearcoat={1} depthWrite={false} /></mesh>
        <mesh position={[0, y0 - 0.2, 0]} geometry={esfera(48, 32)} scale={0.38}><meshPhysicalMaterial color={c} emissive={c} emissiveIntensity={0.5} roughness={0.2} clearcoat={1} /></mesh>
        <mesh position={[0, y0 + h / 2, 0]}><cylinderGeometry args={[0.11, 0.11, h, 28]} /><meshPhysicalMaterial color={c} emissive={c} emissiveIntensity={0.6} roughness={0.2} clearcoat={1} /></mesh>
        {Array.from({length: 25}).map((_, i) => <mesh key={i} position={[0.2, y0 + 0.55 + i * 0.121, 0.22]}><boxGeometry args={[i % 4 ? 0.09 : 0.18, 0.014, 0.01]} /><meshBasicMaterial color="#e8f6ff" /></mesh>)}
      </group>
      <pointLight position={[0.3, -0.6, 1.6]} intensity={7} color={c} />
      <Puntos n={160} tam={0.05} op={0.7} f={(i) => [(azar(i) - 0.5) * 10, 3 - ((azar(i + 60) * 6 + t * 0.35) % 6), (azar(i + 70) - 0.5) * 4]} />
    </>
  );
};
const domTemp: React.FC<P> = ({t}) => {
  const T = TEMP(t), hora = Math.round(37 - T);
  return (
    <div style={{position: 'absolute', left: 1010, top: 350, fontFamily: "'Mont', 'Montserrat', sans-serif", fontWeight: 800, color: '#fff', textShadow: '0 4px 24px rgba(0,0,0,.8)'}}>
      <div style={{fontSize: 44, letterSpacing: 4, color: '#a8d8ea'}}>{hora === 0 ? 'AL MORIR' : `HORA ${hora}`}</div>
      <div style={{fontSize: 190, lineHeight: 1.05, color: hora ? '#cfe6ff' : '#ffb59a'}}>{Math.round(T)} °C</div>
    </div>
  );
};

// ---- clima, ropa, grasa: corte de piel ----
const tapa = () => unaVez('tapa', () => {
  const g = placaPiel('tapaPiel', 4.4, 2.8, 170, 110, (x, y, c) => { c.copy(cPiel).lerp(cPiel2, 0.5 + 0.5 * ruido(x * 1.3, y * 1.5, 2)); }, 0.02);
  return g;
});
const dermis = () => unaVez('dermis', () => pintar(new THREE.BoxGeometry(4.4, 0.75, 2.8, 90, 18, 50), (p, c) => {
  c.set('#c25a5e').lerp(new THREE.Color('#e79a90'), 0.5 + 0.5 * ruido(p.x * 3 + p.z * 3, p.y * 9, 1));
  p.addScaledVector(p.clone().normalize(), 0.02 * ruido(p.x * 5, p.y * 7, p.z * 5));
}));
const LOB = unaVez('lob', () => { const o: number[][] = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 15; x++) for (let z = 0; z < 9; z++) if (z > 6 || x > 12 || x < 2 || y === 0) o.push([-2.05 + x * 0.293 + (y % 2) * 0.14 - 0.07, -0.95 - y * 0.26, -1.25 + z * 0.31 + (azar(o.length) - 0.5) * 0.08]); return o; });
const geoTela = () => unaVez('tela', () => pintar(new THREE.PlaneGeometry(4.7, 3.1, 130, 90), (p, c) => {
  const hilo = 0.5 + 0.25 * Math.sin(p.x * 95) + 0.25 * Math.sin(p.y * 95);
  c.set('#24496e').lerp(new THREE.Color('#6d9cc4'), hilo);
  p.z = 0.1 * Math.sin(p.x * 2.6 + 0.6 * p.y) + 0.07 * Math.sin(p.y * 3.1 + p.x) + 0.012 * hilo;
}));
const Depende: React.FC<P> = ({t, a, k}) => {
  const viento = paso(t, 171.6, 171.9) * (1 - 0.8 * paso(t, 172.9, 173.3)), ropa = paso(t, 172.7, 173.3), grasa = paso(t, 173.7, 174.1);
  const quita = grasa;
  return (
    <>
      <Cam pos={mez(mez([-3.4, 2.7, 5.6], [-2.6, 2.1, 5.2], k), [-1.6, 0.4, 5.0], grasa)} mira={[0, mez([-0.25], [-0.7], grasa)[0], 0]} fov={40} />
      <Luz borde="#5fb8ff" abajo="#ffb060" i={0.95} />
      <group rotation={[0, 0.25 + 0.05 * (t - a), 0]}>
        <mesh geometry={tapa()} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><Humedo vertexColors roughness={0.5} color={viento > 0.3 ? '#c8dcf0' : '#ffffff'} side={THREE.DoubleSide} /></mesh>
        <mesh geometry={dermis()} position={[0, -0.42, 0]}><Humedo vertexColors /></mesh>
        <Instancias geo={esfera(18, 12)} n={LOB.length} f={(i) => ({p: LOB[i] as [number, number, number], s: [0.17 + 0.02 * azar(i), 0.155, 0.18], c: new THREE.Color('#f0c050').lerp(new THREE.Color('#ffe29a'), azar(i + 3))})}>
          <Humedo roughness={0.3} clearcoat={0.8} emissive="#d88a10" emissiveIntensity={0.12 + 0.45 * grasa} />
        </Instancias>
        {ropa > 0 && <mesh geometry={geoTela()} rotation={[-Math.PI / 2, 0, 0]} position={[-4.5 * quita, 0.32 + 2.2 * (1 - ropa) + 1.2 * quita, 0]}><meshPhysicalMaterial vertexColors roughness={0.95} sheen={1} sheenColor="#a8c8e8" side={THREE.DoubleSide} /></mesh>}
      </group>
      <Puntos n={420} tam={0.09} op={viento} color="#d8f0ff" f={(i) => [((azar(i) * 12 + t * (5 + 3 * azar(i + 8))) % 12) - 6, 0.25 + azar(i + 60) * 2.2 + 0.15 * Math.sin(t * 3 + i), (azar(i + 70) - 0.5) * 5]} />
    </>
  );
};

// ---- sangre ----
const geoTunel = () => unaVez('tunel', () => pintar(new THREE.CylinderGeometry(2, 2, 26, 90, 160, true).rotateX(Math.PI / 2), (p, c) => {
  const a = Math.atan2(p.y, p.x), n = ruido(a * 4, p.z * 0.7) * 0.5 + ruido(a * 9, p.z * 2.5) * 0.25;
  const r = 1 + 0.06 * n; p.x *= r; p.y *= r;
  c.set('#7e1b26').lerp(new THREE.Color('#d9605c'), 0.5 + 0.5 * n);
}));
const Rojo: React.FC = () => <Humedo color="#c81e28" roughness={0.36} emissive="#5a0508" emissiveIntensity={0.45} />;
const SinEmpuje: React.FC<P> = ({t, a}) => {
  const T0 = 177.8; // el corazón deja de empujar
  const x = t - a, d = T0 - a;
  const av = x < d ? x * 3.2 : d * 3.2 + (3.2 / 2.6) * (1 - Math.exp(-(x - d) * 2.6)); // se frena
  const cae = Math.max(0, t - 178.4);
  return (
    <>
      <Cam pos={[0.25 * Math.sin(t * 0.5), 0.15, 5]} mira={[0, -0.12 * Math.min(cae, 2), -3]} fov={62} />
      <ambientLight intensity={0.6} color="#ffb0a0" />
      <pointLight position={[0.4, 1.2, 4.6]} intensity={16} color="#ffe2cc" />
      <pointLight position={[0, 0, -4]} intensity={30} color="#ff7a5a" />
      <mesh geometry={geoTunel()} position={[0, 0, -5]}><Humedo vertexColors side={THREE.BackSide} roughness={0.5} /></mesh>
      <Instancias geo={geoGlobulo()} n={230} f={(i) => {
        const r = 1.65 * Math.sqrt(azar(i)), q = azar(i + 300) * 6.283, X = r * Math.cos(q), Y0 = r * Math.sin(q);
        const piso = -Math.sqrt(Math.max(0.05, 1.75 ** 2 - X * X)) + 0.1 + 0.55 * azar(i + 12);
        const z = 4 - ((azar(i + 600) * 17 + 17 * 9 - av * (0.7 + 0.5 * (1 - r / 1.7))) % 17);
        const w = (j: number) => azar(i + j) * 6.28 + Math.min(av, 99) * (azar(i + j + 1) - 0.5) * 1.2;
        return {p: [X, Math.max(Math.min(Y0, piso), Y0 - 0.5 * cae * cae * (0.4 + 0.4 * azar(i + 5))), z], r: [w(20), w(30), w(40)], s: 0.2};
      }}><Rojo /></Instancias>
    </>
  );
};
// vaso acostado, abierto por delante
const geoCanal = () => unaVez('canal', () => pintar(new THREE.CylinderGeometry(1.5, 1.5, 15, 70, 150, true, Math.PI * 0.36, Math.PI * 1.28).rotateZ(Math.PI / 2), (p, c) => {
  const n = ruido(p.x * 1.6, Math.atan2(p.y, p.z) * 5) * 0.6 + ruido(p.x * 6, Math.atan2(p.y, p.z) * 11) * 0.3;
  p.y *= 1 + 0.025 * n; p.z *= 1 + 0.025 * n;
  c.set('#8a222c').lerp(new THREE.Color('#e07a70'), 0.5 + 0.5 * n);
}));
const BajaSangre: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([-2.6, 1.1, 5.4], [1.4, 0.5, 4.9], ease(k))} mira={mez([-1.2, 0, 0], [0.6, -0.35, 0], ease(k))} fov={42} />
    <Luz abajo="#ff6a5a" borde="#ff9a8a" amb={0.5} />
    <mesh geometry={geoCanal()}><Humedo vertexColors side={THREE.DoubleSide} roughness={0.5} /></mesh>
    <Instancias geo={geoGlobulo()} n={620} f={(i) => {
      const X = (azar(i) - 0.5) * 12, z = -1.1 + 2.0 * azar(i + 40), arriba = 1.15 - 0.2 * azar(i + 4);
      const Y0 = -1 + 2 * azar(i + 700);
      const fondo = -Math.sqrt(1.38 ** 2 - z * z) + 0.1 + 0.95 * azar(i + 9) ** 1.1;
      const v = clamp((t - a - 0.1 - 1.2 * azar(i + 77)) / (2.6 + 1.2 * azar(i + 3)));
      const y = Math.min(Y0, arriba);
      return {p: [X, y > fondo ? y + (fondo - y) * ease(v) : fondo, z], r: [azar(i + 5) * 6 + v * 2, azar(i + 6) * 6, (azar(i + 7) * 6) * (1 - v) + 0.4 * v], s: 0.21};
    }}><Rojo /></Instancias>
  </>
);

// ---- manchas ----
const pielManchas = () => unaVez('manchasBase', () => {
  const g = placaPiel('manchas', 9, 6, 300, 200, (x, y, c) => { c.copy(cPiel).lerp(new THREE.Color('#d8b49c'), 0.6 + 0.4 * ruido(x * 1.3, y * 1.5, 2)); });
  const p = g.attributes.position, u = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); u[i] = 0.5 + 0.34 * ruido(x * 1.4, y * 1.6, 5) + 0.16 * ruido(x * 4.3, y * 4.1, 8) + 0.05 * y; }
  g.setAttribute('umbral', new THREE.BufferAttribute(u, 1));
  return g;
});
const Manchada: React.FC<{nivel: number; hondo: number}> = ({nivel, hondo}) => {
  const u = useMemo(() => ({nivel: {value: 0}, hondo: {value: 0}}), []);
  u.nivel.value = nivel; u.hondo.value = hondo;
  return (
    <mesh geometry={pielManchas()}>
      <meshPhysicalMaterial vertexColors roughness={0.5} clearcoat={0.25} clearcoatRoughness={0.4} onBeforeCompile={(s) => {
        s.uniforms.nivel = u.nivel; s.uniforms.hondo = u.hondo;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float umbral; varying float vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=umbral;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vU; uniform float nivel; uniform float hondo;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat m=smoothstep(vU-.12,vU+.2,nivel); diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.78,.26,.30),vec3(.42,.12,.30),hondo),m);');
      }} />
    </mesh>
  );
};
const Manchas: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([-1.6, -1.6, 3.6], [0.4, -1.3, 4.3], ease(k))} mira={mez([-0.9, 0.1, 0], [0, 0, 0], ease(k))} fov={42} />
    <Luz borde="#8fc0ff" abajo="#ffb0a0" amb={0.4} />
    <Manchada nivel={-0.1 + 0.62 * paso(t, a + 0.6, a + 4)} hondo={0.1} />
  </>
);
const Maximo: React.FC<P> = ({t, a, k}) => (
  <>
    <Cam pos={mez([1.8, -1.4, 3.0], [-0.6, -1.6, 3.9], ease(k))} mira={mez([1.2, 0.1, 0], [-0.2, 0, 0], ease(k))} fov={42} />
    <Luz borde="#8fa8ff" abajo="#c080ff" amb={0.35} i={0.9} />
    <Manchada nivel={0.5 + 0.45 * paso(t, a, a + 2.4)} hondo={0.15 + 0.85 * paso(t, a, a + 2.4)} />
  </>
);

export const TRAMO1: Plano[] = [
  {a: 148.9, fondo: CALIDO, C: Calor, txt: [['*CALOR*', 149.4]]},
  {a: 150.35, C: EdadEjercicio, txt: [['*EDAD*', 150.45, 151.45], ['*EJERCICIO*', 151.55, 153.2], ['CAMBIA LOS *TIEMPOS*', 153.2]]},
  {a: 156.0, fondo: CALIDO, C: PierdeCalor, txt: [['PIERDE SU *CALOR*', 158.0]]},
  {a: 160.05, fondo: NOCHE, C: SeEnfria, txt: [['SE VA *ENFRIANDO*', 161.7]]},
  {a: 163.85, C: Termometro, dom: domTemp, txt: [['CASI *1 °C POR HORA*', 166.2]]},
  {a: 169.1, C: Depende, txt: [['NO ES TAN *EXACTO*', 170.0, 171.6], ['EL *CLIMA*', 171.7, 172.7], ['LA *ROPA*', 172.75, 173.6], ['LA *GRASA*', 173.75]]},
  {a: 175.1, fondo: CALIDO, C: SinEmpuje, txt: [['SIN *EMPUJE*', 177.4, 178.7], ['MANDA LA *GRAVEDAD*', 178.8]]},
  {a: 180.6, fondo: CALIDO, C: BajaSangre, txt: [['*20 A 30 MINUTOS*', 181.0, 183.7], ['LA SANGRE *BAJA*', 183.8]]},
  {a: 186.4, C: Manchas, txt: [['A LAS *2 HORAS*', 186.8, 188.3], ['*MANCHAS* ROJIZAS', 188.4]]},
  {a: 190.3, fondo: NOCHE, C: Maximo, txt: [['MÁXIMO: *8 A 12 H*', 191.0]]},
];
export {Borde};
