// Muestra: 0 a 51,3 s del video en UN solo plano (gancho -> recorrido -> apéndice por dentro).
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {useFuente} from '../Reel';
import {azar, barrido, clamp, Instancias, Letras, mez, paso, Puntos, V} from '../largo/Kit';
import {bacteria, coser, Cristal, EJE_AP, esqueleto, Est, geo, PERF, Pieza, Tejido, useMallas, Vaso, vasosAzules, vasosRojos} from './Piezas';

export type K = [number, number[], number[], number]; // t, posición, mira, fov
const CAM: K[] = [
  [-1, [2.6, 12.1, 2.7], [0.44, 11.78, 0.35], 34],
  [2.2, [1.35, 11.75, 2.95], [0.42, 11.78, 0.35], 35],
  [4.2, [0.1, 11.9, 4.4], [0.3, 11.85, 0.3], 37],
  [6.9, [-3.0, 12.7, 9.6], [0.0, 12.3, 0], 40],
  [8.7, [-0.4, 13.4, 5.2], [0.18, 13.05, 0.2], 37],
  [9.9, [0.7, 13.25, 3.3], [0.2, 13.05, 0.3], 36],
  [11.6, [2.2, 15.9, 5.0], [0.0, 15.95, -0.1], 37],
  [13.4, [3.4, 14.2, 6.0], [0.1, 13.4, 0], 38],
  [15.4, [1.9, 12.6, 5.6], [0.25, 12.35, 0.2], 38],
  [17.2, [-0.6, 13.0, 4.6], [0.15, 12.8, 0.2], 38],
  [18.6, [-1.6, 14.4, 3.7], [0.0, 13.4, 0], 42],
  [20.2, [-0.7, 13.0, 2.75], [0.1, 11.9, 0], 46],
  [22.2, [0.35, 11.0, 2.7], [-0.1, 10.5, 0], 46],
  [23.6, [0.9, 10.6, 3.2], [0.0, 11.6, 0], 44],
  [25.2, [1.1, 13.2, 5.6], [0.03, 14.35, 0], 43],
  [27.6, [0.3, 12.5, 8.6], [0, 12.6, 0], 40],
  [31.2, [-0.9, 12.4, 7.6], [0, 12.3, 0], 39],
  [35.0, [-1.9, 11.9, 6.0], [-0.05, 11.7, 0], 38],
  [37.6, [-1.5, 9.9, 3.2], [-0.6, 9.75, 0], 38],
  [39.6, [-0.75, 9.25, 1.55], [-0.52, 9.55, 0.05], 37],
  [42.0, [-0.2, 9.35, 1.3], [-0.47, 9.53, 0.05], 36],
  [43.6, [0.48, 9.42, 0.42], [-0.36, 9.5, -0.04], 38],
  [45.0, [0.2, 9.46, -0.26], [-0.3, 9.5, -0.09], 46],
];
const herm = (a: number, b: number, ma: number, mb: number, u: number, h: number) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * ma + (-2 * u3 + 3 * u2) * b + (u3 - u2) * h * mb; };
const plana = (k: K) => [...k[1], ...k[2], k[3]];
export const camaraEn = (C: K[], t: number) => {
  let i = 0; while (i < C.length - 2 && t >= C[i + 1][0]) i++;
  const v = C.map(plana), T = C.map((k) => k[0]), h = T[i + 1] - T[i], u = clamp((t - T[i]) / h);
  const m = (j: number, c: number) => (j <= 0 || j >= C.length - 1 ? 0 : ((v[j + 1][c] - v[j][c]) / (T[j + 1] - T[j]) + (v[j][c] - v[j - 1][c]) / (T[j] - T[j - 1])) / 2);
  return v[0].map((_, c) => herm(v[i][c], v[i + 1][c], m(i, c), m(i + 1, c), u, h));
};
// avance por el eje del apéndice: s<0 es fuera de la punta
const LARGO_AP = EJE_AP.getLength(), TAN0 = EJE_AP.getTangentAt(0);
const enEje = (s: number) => (s < 0 ? EJE_AP.getPointAt(0).addScaledVector(TAN0, s) : EJE_AP.getPointAt(clamp(s / LARGO_AP)));
const avance = (t: number) => -0.34 + 0.44 * paso(t, 43.8, 46.6) + 0.045 * Math.max(0, t - 45.6);
const Camara: React.FC<{t: number}> = ({t}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  let q = camaraEn(CAM, t);
  // entrada al apéndice: de la última posición a la curva del túnel, sin corte
  if (t > 43.8) {
    const w = paso(t, 43.8, 45.3), s = avance(t), p = enEje(s), m = enEje(s + 0.12);
    q = mez(q, [p.x, p.y, p.z, m.x, m.y, m.z, 40 + 34 * paso(t, 44.6, 46.4)], w);
  }
  const s = 0.012 * Math.min(1, V(q[0] - q[3], q[1] - q[4], q[2] - q[5]).length());
  cam.position.set(q[0] + s * Math.sin(t * 0.9), q[1] + s * Math.sin(t * 1.3 + 1), q[2]);
  cam.up.set(Math.sin(0.03 * Math.sin(t * 0.35)), 1, 0);
  cam.lookAt(q[3], q[4], q[5]);
  cam.fov = q[6]; cam.near = t > 43 ? 0.004 : 0.02; cam.far = 80; cam.updateProjectionMatrix();
  return null;
};
export const Ambiente: React.FC<{i: number}> = ({i}) => {
  const {gl, scene} = useThree();
  React.useLayoutEffect(() => {
    const g = new THREE.PMREMGenerator(gl); scene.environment = g.fromScene(new RoomEnvironment(), 0.04).texture; g.dispose();
    gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0;
  }, [gl, scene]);
  (scene as unknown as {environmentIntensity: number}).environmentIntensity = i;
  return null;
};
export const sube = (t: number, a: number, b: number, c = 1e9, d = 1e9 + 1) => paso(t, a, b) * (1 - paso(t, c, d));
export const pulso = (t: number, a: number, s = 0.5) => Math.exp(-(((t - a) / s) ** 2));
// latido doble (lub-dub), 72 por minuto; se detiene entre 9,3 y 12,6
export const fase = (t: number) => (t * 1.2) % 1;
export const lat = (t: number) => { const f = fase(t); return Math.exp(-(((f - 0.12) / 0.07) ** 2)) + 0.55 * Math.exp(-(((f - 0.36) / 0.08) ** 2)); };

export const PIEZAS: Pieza[] = ['pulmones', 'corazon', 'grandes', 'higado', 'vesicula', 'estomago', 'esofago', 'bazo', 'pancreas', 'rinones', 'delgado', 'colon', 'apendice', 'cerebro'];
const TOUR: Partial<Record<Pieza, number>> = {cerebro: 18.3, pulmones: 19.0, corazon: 19.5, grandes: 19.5, higado: 20.1, estomago: 20.5, bazo: 20.7, pancreas: 20.9, delgado: 21.3, colon: 21.6};

export const useUnDibujo = () => {
  const {gl} = useThree();
  // r3f pide dibujar unas 10 veces por cuadro: solo se dibuja cuando la escena cambió
  const G = gl as unknown as {sucio?: boolean; envuelto?: boolean};
  if (!G.envuelto) {
    G.envuelto = true; const r = gl.render.bind(gl);
    gl.render = (a, b) => { if (gl.getRenderTarget()) return r(a, b); if (!G.sucio) return; G.sucio = false; const t0 = performance.now(); r(a, b); if (PERF.mide) console.log('render', (performance.now() - t0).toFixed(0), gl.info.render.triangles); };
  }
  React.useLayoutEffect(() => { G.sucio = true; });
};
const Mundo: React.FC<{t: number}> = ({t}) => {
  useUnDibujo();
  const parado = sube(t, 9.15, 9.6, 12.2, 13.4); // corazón detenido
  const L = lat(t) * (1 - parado) + 0.12 * parado;
  const sil = sube(t, 27.4, 28.9, 34.9, 36.6); // siluetas
  const ap = paso(t, 36.4, 38.4); // solo apéndice y ciego
  const dentro = paso(t, 44.7, 45.9);
  const est: Partial<Record<Pieza, Est>> = {};
  for (const k of PIEZAS) {
    const e: Est = {v: 0.95, sil, luz: 0.95 * sil, color: '#ffb52e'};
    const tt = TOUR[k];
    if (tt) { const p = pulso(t, tt + 0.25, 0.45); e.v = 0.95 + 0.4 * p; if (sil < 0.02) { e.luz = 0.35 * p; e.color = '#7fd4ff'; } }
    if (sil > 0.02) e.luz = sil * (0.55 + 0.9 * Math.exp(-(((geo(k).boundingSphere!.center.y - (15.8 - ((t - 28.6) * 1.05) % 7.2)) / 0.9) ** 2)));
    if (k !== 'apendice' && k !== 'colon') { e.dis = ap > 0.98 ? 1 : ap * 0.98; }
    if (k === 'colon') e.v = e.v! * (1 - 0.35 * ap);
    est[k] = e;
  }
  const S = (k: Pieza, x: Est) => Object.assign(est[k]!, x);
  // gancho: el estómago se retira y vuelve
  const fuera = sube(t, 2.15, 4.0, 17.7, 20.0);
  if (ap <= 0) S('estomago', {dis: fuera >= 0.999 ? 1 : fuera * 0.98});
  // arranque: el estómago es el protagonista
  const prot = 1 - paso(t, 3.6, 5.4);
  for (const k of PIEZAS) if (k !== 'estomago' && prot > 0) S(k, {v: 0.95 - 0.5 * prot});
  // al hablar del corazón: el resto baja, él se enciende
  const hc = sube(t, 8.3, 9.2, 11.0, 12.6);
  for (const k of PIEZAS) if (!['corazon', 'grandes', 'cerebro'].includes(k)) S(k, {v: (est[k]!.v ?? 1) * (1 - 0.72 * hc)});
  S('corazon', {v: (est.corazon!.v ?? 1) * (1 + 0.25 * hc * (1 - parado) - 0.62 * parado), luz: Math.max(est.corazon!.luz ?? 0, hc * (1 - parado) * (0.35 + 0.8 * L), sube(t, 15.5, 16.1, 17.3, 18.2) * (0.3 + 0.9 * L)), color: sil > 0.02 ? '#ffb52e' : '#ff3a2a'});
  S('grandes', {v: (est.grandes!.v ?? 1) * (1 - 0.55 * parado)});
  S('cerebro', {v: (est.cerebro!.v ?? 1) * (1 - 0.78 * sube(t, 10.9, 11.6, 12.6, 14.2)), luz: Math.max(est.cerebro!.luz ?? 0, sube(t, 9.8, 10.4, 10.9, 11.5) * 0.9), color: sil > 0.02 ? '#ffb52e' : '#6ec8ff'});
  // "los que quizá ni extrañarías" en verde, "los que no dan tiempo" en rojo
  const ve = sube(t, 22.2, 22.7, 23.9, 24.6), ro = sube(t, 24.3, 24.8, 25.6, 26.6);
  for (const k of ['apendice', 'vesicula', 'bazo'] as Pieza[]) if (ve > 0.01) S(k, {luz: 1.1 * ve, color: '#5dffb0', v: 1.15});
  for (const k of ['corazon', 'cerebro'] as Pieza[]) if (ro > 0.01) S(k, {luz: 1.1 * ro * (k === 'corazon' ? 0.4 + L : 0.8), color: '#ff3a2a', v: 1.15});
  // pulmones translúcidos para no tapar el corazón
  const resp = Math.sin(t * 1.45);
  const libre = 1 - Math.max(ap, 0);
  const cristal = (k: Pieza, cc: string, f: number) => <Cristal g={geo(k)} color={cc} f={f} pot={1.7} cerca={[0.15, 0.9]} orden={6} />;
  S('apendice', {v: 1 + 0.18 * ap, luz: Math.max(est.apendice!.luz ?? 0, pulso(t, 41.4, 0.6) * 0.7), color: est.apendice!.luz ? est.apendice!.color : '#ffc48a', dis: 0, corte: t < 43.9 ? 99 : -0.13 - 0.2 * paso(t, 43.9, 45.1)});
  S('colon', {corte: t < 41.2 ? 99 : 1.4 - 1.95 * paso(t, 41.2, 43.0)});
  if (t > 40.5) S('apendice', {color: '#ffc48a'});
  const px = (k: Pieza): Est => est[k]!;
  const solido = !(ap > 0.985);
  return (
    <>
      <Camara t={t} />
      <Ambiente i={0.42 * (1 - 0.8 * sil)} />
      <ambientLight intensity={0.22 * (1 - sil)} color="#9cc8ff" />
      <directionalLight position={[-4, 17, 8]} intensity={2.7 * (1 - 0.9 * sil)} color="#fff0de" />
      <directionalLight position={[6, 14, -7]} intensity={2.4 * (1 - 0.8 * sil)} color="#3fb2ff" />
      <pointLight position={[2.5, 8.6, 4]} intensity={16 * (1 - sil)} color="#ff9a55" />
      {dentro < 1 && <>
        <Cristal g={geo('piel')} f={(0.9 - 0.35 * sil) * (1 - 0.55 * ap)} color={sil > 0.5 ? '#3d7fd0' : '#2f9dff'} barrido={t < 4 ? -99 : t < 8.4 ? 17.6 - (t - 4.4) * 2.6 : t < 18 ? -99 : 17.4 - (t - 18.0) * 2.4} />
        <Cristal g={esqueleto()} f={0.34 * (1 - 0.6 * sil) * (1 - 0.7 * ap)} color="#6fb4e8" pot={1.5} cerca={[0.8, 2.4]} orden={5} />
        {cristal('pulmones', sil > 0.3 ? '#c98a2a' : '#ff8fa0', (0.62 + 0.45 * pulso(t, 19.2)) * (1 - 0.35 * sil) * libre)}
        {cristal('bronquios', '#ffb7a6', 0.5 * (1 - sil) * libre)}
        {ap > 0.01 && (['delgado', 'estomago', 'higado', 'rinones', 'corazon'] as Pieza[]).map((k) => <Cristal key={k} g={geo(k)} color="#4aa8e8" f={(k === 'delgado' ? 0.3 : 0.5) * ap} pot={2} cerca={[0.5, 1.8]} orden={6} />)}
        {solido && <>
          <Vaso g={vasosRojos()} color="#c4242a" f={0.9 * libre * (1 - sil)} />
          <Vaso g={vasosAzules()} color="#2d4fb8" f={0.9 * libre * (1 - sil)} />
        </>}
        <Tejido k="corazon" e={{...px('corazon'), latido: [0.18, 13.0, 0.2, 1 - 0.055 * L]}} brillo={0.85} poro={20} />
        <Tejido k="grandes" e={px('grandes')} brillo={0.6} />
        <Tejido k="cerebro" e={px('cerebro')} brillo={0.6} poro={30} bulto={0.35} />
        <Tejido k="higado" e={px('higado')} brillo={0.8} poro={16} bulto={0.32} esc={1 + 0.004 * resp} />
        <Tejido k="vesicula" e={px('vesicula')} brillo={0.9} poro={30} bulto={0.3} />
        <Tejido k="estomago" e={px('estomago')} brillo={0.8} poro={22} bulto={0.45} onda={[0.02, t * 2.2]} pos={[0, 0.1 * fuera, 0.55 * fuera * (t < 10 ? 1 : 0.2)]} />
        <Tejido k="esofago" e={px('esofago')} onda={[0.008, -t * 4]} />
        <Tejido k="bazo" e={px('bazo')} brillo={0.75} poro={18} bulto={0.35} />
        <Tejido k="pancreas" e={px('pancreas')} poro={30} />
        <Tejido k="rinones" e={px('rinones')} brillo={0.8} poro={18} bulto={0.3} />
        <Tejido k="delgado" e={px('delgado')} brillo={0.75} onda={[0.012, t * 2.6]} />
        <Tejido k="colon" e={px('colon')} onda={[0.01, t * 1.6]} />
      </>}
      <Tejido k="apendice" e={px('apendice')} brillo={0.85} poro={20} onda={[0.0012, t * 2]} />
      {fuera > 0.01 && t < 20 && <Puente k={sube(t, 3.4, 5.2, 16.8, 18.2) * (1 - 0.85 * sube(t, 8, 8.8, 12.4, 14))} t={t} />}
      {t > 43 && <Dentro t={t} />}
      <Puntos n={260} tam={0.05} op={0.5 * (1 - ap)} color="#8fc9ff" f={(i) => [(azar(i) - 0.5) * 11, 8 + ((azar(i + 300) * 10 + t * 0.12) % 10), (azar(i + 700) - 0.5) * 9]} />
    </>
  );
};
// sin estómago, el esófago se une directo al intestino: tubo de luz con comida que pasa
const RUTA = new THREE.CatmullRomCurve3([[0.02, 13.6, -0.44], [0.08, 12.7, -0.35], [0.2, 12.28, -0.1], [0.32, 12.0, 0.2], [0.34, 11.7, 0.36], [0.22, 11.45, 0.42], [0.1, 11.2, 0.5]].map((p) => V(p[0], p[1], p[2])));
export const Puente: React.FC<{k: number; t: number}> = ({k, t}) => {
  const g = useMemo(() => barrido(new THREE.CatmullRomCurve3(RUTA.getPoints(60).slice(22)), (u, a) => 0.125 + 0.012 * Math.sin(u * 34) + 0.006 * Math.sin(a * 3), 90, 20), []);
  g.setDrawRange(Math.floor(90 * (1 - k)) * 120, Infinity);
  return <>{k > 0.01 && <mesh geometry={g}><meshPhysicalMaterial color="#b4574a" roughness={0.45} clearcoat={0.7} clearcoatRoughness={0.3} side={THREE.DoubleSide} emissive="#5a1c10" emissiveIntensity={0.25} /></mesh>}
    <Puntos n={26} tam={0.13} op={0.75 * k * (1 - paso(t, 6.2, 7.6))} color="#ffd27a" encima f={(i) => { const p = RUTA.getPointAt(0.6 + 0.4 * ((azar(i) + t * 0.22) % 1)); return [p.x + (azar(i + 60) - 0.5) * 0.09, p.y, p.z + (azar(i + 90) - 0.5) * 0.09]; }} /></>;
};
export const piedra = (sem: number, amp = 0.16) => { const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 + amp * (Math.sin(x * 3 + sem) * Math.sin(y * 3.4 + sem * 2) + 0.5 * Math.sin(z * 7 + sem) * Math.sin(x * 6)); p.setXYZ(i, x * r, y * r, z * r); } return coser(g); };
let pAp: THREE.BufferGeometry | null = null; const piedraAp = () => (pAp ??= piedra(3));
// interior del apéndice: túnel vivo con bacterias buenas
const Dentro: React.FC<{t: number}> = ({t}) => {
  const {g, mt} = useMemo(() => {
    const fr = EJE_AP.computeFrenetFrames(220, false), pos: number[] = [], col: number[] = [], idx: number[] = [], nu = 220, nv = 72;
    const a0 = new THREE.Color('#7a2a2c'), b0 = new THREE.Color('#e58d7c'), c = new THREE.Color();
    for (let i = 0; i <= nu; i++) { const p = EJE_AP.getPointAt(i / nu); for (let j = 0; j <= nv; j++) {
      const a = (j / nv) * Math.PI * 2, pl = Math.sin(i * 0.42 + 1.3 * Math.sin(a * 2 + i * 0.05)) * 0.5 + 0.5, vel = 0.5 + 0.5 * Math.sin(a * 9 + 2 * Math.sin(i * 0.31)), r = 0.039 * (0.66 + 0.34 * clamp(i / 26)) * (1 - 0.2 * pl ** 2 - 0.05 * vel);
      const q = p.clone().addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); pos.push(q.x, q.y, q.z);
      c.copy(a0).lerp(b0, 0.25 + 0.75 * pl * (0.6 + 0.4 * vel)); col.push(c.r, c.g, c.b);
      if (i < nu && j < nv) { const m = i * (nv + 1) + j; idx.push(m, m + nv + 1, m + 1, m + 1, m + nv + 1, m + nv + 2); } } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); coser(q);
    return {g: q, mt: new THREE.MeshPhysicalMaterial({vertexColors: true, side: THREE.FrontSide, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25, emissive: new THREE.Color('#5a1410'), emissiveIntensity: 0.2})};
  }, []);
  const fr = useMemo(() => EJE_AP.computeFrenetFrames(100, false), []);
  const ver = paso(t, 44.2, 45.4), foco = enEje(avance(t) + 0.08);
  const ojo = enEje(avance(t));
  const mal = paso(t, 51.6, 53.4), tp = enEje(0.1 + 0.045 * 5.7 + 0.25);
  mt.color.set('#ffffff').lerp(new THREE.Color('#ff5a48'), 0.75 * mal); mt.emissiveIntensity = 0.2 + mal * (0.5 + 0.25 * Math.sin(t * 5));
  const COL = ['#b9c46a', '#7fb06a', '#d8c98a', '#8fae58'];
  return <>
    {t > 43.5 && <mesh geometry={g} material={mt} />}
    {t > 51.2 && <mesh geometry={piedraAp()} position={[tp.x, tp.y, tp.z]} rotation={[t * 0.1, 0.4, 0]} scale={0.031 * paso(t, 51.3, 52.7)}><meshPhysicalMaterial color="#6b4423" roughness={0.75} clearcoat={0.4} /></mesh>}
    <pointLight position={[foco.x, foco.y + 0.01, foco.z]} intensity={0.0055 * ver} distance={0.7} color="#ffd9a0" />
    <Instancias geo={bacteria()} n={900} f={(i) => {
      const u = clamp(0.03 + 0.95 * azar(i) + 0.006 * Math.sin(t * 0.8 + i)), j = Math.round(u * 100), p = EJE_AP.getPointAt(u), a = azar(i + 500) * 6.28 + 0.25 * Math.sin(t * 0.6 + i * 1.7), r = 0.0335 * (0.66 + 0.34 * clamp(u * 8.4)) * (i % 7 ? 0.9 + 0.1 * azar(i + 900) : 0.35 + 0.5 * azar(i + 900));
      const q = p.clone().addScaledVector(fr.normals[j], Math.cos(a) * r).addScaledVector(fr.binormals[j], Math.sin(a) * r), s = 0.00078 * (0.75 + 0.6 * azar(i + 1300)) * ver * paso(q.distanceTo(ojo), 0.009, 0.026);
      return {p: [q.x, q.y, q.z], r: [azar(i + 1) * 6 + 0.5 * Math.sin(t * 1.4 + i), azar(i + 2) * 6 + t * 0.25, azar(i + 3) * 6], s: Math.max(s, 1e-6), c: COL[i % 4]};
    }}><meshPhysicalMaterial roughness={0.55} clearcoat={0.35} clearcoatRoughness={0.4} sheen={1} sheenColor="#e8ffb0" emissive="#3f5a14" emissiveIntensity={0.5} /></Instancias>
    <Puntos n={160} tam={0.0035} op={0.8 * ver} color="#ffe9b0" f={(i) => { const u = clamp(azar(i + 40)), p = EJE_AP.getPointAt(u); return [p.x + (azar(i) - 0.5) * 0.05 + 0.004 * Math.sin(t + i), p.y + (azar(i + 1) - 0.5) * 0.05, p.z + (azar(i + 2) - 0.5) * 0.05]; }} />
  </>;
};
const TXT: [string, number, number][] = [
  ['VIVEN SIN *ESTÓMAGO*', 1.0, 4.1], ['SIN *CORAZÓN*...', 8.7, 10.2], ['INCONSCIENTE EN *SEGUNDOS*', 10.7, 12.6],
  ['ÓRGANO POR *ÓRGANO*', 20.0, 21.6], ['NI LOS *EXTRAÑARÍAS*', 22.4, 23.9], ['NO DAN *TIEMPO*', 24.5, 26.0],
  ['¿EL MÁS *PELIGROSO*?', 29.2, 31.1], ['FALLA SIN *AVISAR*', 33.2, 35.4], ['EL *APÉNDICE*', 41.2, 42.8], ['*BACTERIAS* BUENAS', 46.3, 49.0], ['AYUDA A TUS *DEFENSAS*', 49.8, 51.4], ['SE *TAPA*', 52.2, 54.2],
];
export const MuestraOrganos: React.FC<{perf?: Partial<typeof PERF>}> = ({perf}) => {
  Object.assign(PERF, perf ?? {});
  useFuente();
  const ok = useMallas(), f = useCurrentFrame(), {width, height, fps} = useVideoConfig(), t = f / fps;
  const sil = sube(t, 27.4, 28.9, 34.9, 36.6), den = paso(t, 45, 46.5);
  return (
    <AbsoluteFill style={{background: '#02060c'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #0d2c4a 0%, #061425 46%, #01040a 100%)'}} />
      <AbsoluteFill style={{opacity: sil, background: 'radial-gradient(ellipse at 50% 48%, #ffc23c 0%, #c98416 26%, #4a2c08 60%, #050302 100%)'}} />
      <AbsoluteFill style={{opacity: den, background: 'radial-gradient(ellipse at 50% 50%, #ffcf9a 0%, #a3483a 30%, #3a0f12 70%)'}} />
      {ok && <AbsoluteFill><ThreeCanvas width={width} height={height} gl={{antialias: PERF.aa, alpha: true, preserveDrawingBuffer: true}}><Mundo t={t} /></ThreeCanvas></AbsoluteFill>}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(0,3,8,.62) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(0,4,8,.55) 0%, transparent 22%)'}} />
      {TXT.map(([s, a, z]) => (t >= a && t < z ? <Letras key={s} texto={s} t={t - a} /> : null))}
      <AbsoluteFill style={{background: '#000', opacity: 1 - clamp(t / 0.25)}} />
    </AbsoluteFill>
  );
};
