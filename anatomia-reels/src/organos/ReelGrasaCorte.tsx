// Reel "Sin vesícula, ¿a dónde va la grasa que comes?" en corte plano con relieve. Tiempos según la voz con pausas acortadas.
import React, {useMemo} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {useFuente} from '../Reel';
import {camaraEn, Instancias, K, unaVez} from './Base2';
import L from './lamina.json';
import {azar, Bilis, Bola, clamp, enCanal, Escena, Gotas, Grasa, Liquido, paso, Placa3D, useLamina} from './Lamina';
import {Texto} from './ReelIntestino';
import {RUIDO} from './Piezas';
import VE from './vellos.json';
export const DUR = 38.4;
const sube = (t: number, a: number, b: number, c = 1e9, d = 1e9 + 1) => paso(t, a, b) * (1 - paso(t, c, d));
const X = L as unknown as {ducto: number[][]; pan: number[][]; nace: number[][]};
const CAM: K[] = [
  [0, [0.05, 11.2, 6.4], [0.03, 11.2, 0], 34], [1.4, [0.2, 11.4, 4.4], [0.18, 11.4, 0], 34], [2.6, [0.25, 11.5, 3.3], [0.22, 11.5, 0], 34], [3.9, [-0.18, 11.8, 2.9], [-0.18, 11.8, 0], 34], [6.0, [-0.3, 11.78, 2.35], [-0.3, 11.78, 0], 34],
  [8.7, [-0.3, 11.72, 1.9], [-0.3, 11.72, 0], 34], [10.4, [-0.28, 11.5, 1.8], [-0.28, 11.5, 0], 34], [12.4, [-0.44, 11.14, 1.5], [-0.44, 11.13, 0], 34], [14.0, [-0.5, 11.1, 1.25], [-0.5, 11.09, 0], 34], [15.4, [-0.52, 11.2, 1.55], [-0.52, 11.19, 0], 34],
  [17.0, [-0.56, 11.13, 1.35], [-0.56, 11.11, 0], 34], [19.3, [-0.58, 11.09, 1.08], [-0.58, 11.08, 0], 34], [20.6, [-0.3, 11.04, 1.5], [-0.3, 11.03, 0], 34], [21.6, [-0.52, 11.05, 1.2], [-0.52, 11.04, 0], 34], [22.8, [-0.72, 11.04, 0.62], [-0.73, 11.04, 0], 34],
  [24.0, [0.15, 11.5, 3.5], [0.13, 11.5, 0], 34], [25.6, [-0.05, 11.42, 2.7], [-0.07, 11.42, 0], 34], [27.2, [-0.45, 11.15, 1.75], [-0.46, 11.14, 0], 34], [28.5, [0.0, 10.15, 3.3], [0.0, 10.13, 0], 34], [30.0, [0.0, 9.95, 2.9], [0.0, 9.95, 0], 34],
  [31.6, [0.0, 10.75, 5.4], [0.0, 10.75, 0], 34], [33.2, [0.0, 11.05, 5.6], [0.0, 11.05, 0], 34], [35.0, [-0.22, 11.62, 2.9], [-0.22, 11.62, 0], 34], [38.4, [-0.32, 11.7, 1.95], [-0.32, 11.7, 0], 34],
];
const TXT: [string, number, number][] = [
  ['*FALSO*', 2.25, 3.05], ['TU HÍGADO HACE *BILIS*', 3.4, 5.1], ['LA VESÍCULA LA *GUARDABA*', 5.25, 7.2], ['Y LA *SOLTABA*', 7.4, 8.9], ['BAJA *DIRECTO*', 10.2, 11.8], ['MÁS *CONTINUA*', 12.0, 13.0], ['MENOS *CONCENTRADA*', 13.05, 14.4],
  ['LA *GRASA* QUE COMES', 15.1, 16.8], ['LA DIVIDE EN *GOTAS*', 17.1, 19.4], ['*ENZIMAS* DEL PÁNCREAS', 20.3, 22.4], ['EL INTESTINO LA *ABSORBE*', 22.75, 24.1], ['*MUCHA* GRASA', 24.6, 25.9], ['PUEDE *NO ALCANZAR*', 26.4, 27.7], ['MALESTAR O *DIARREA*', 28.4, 30.1], ['LA MAYORÍA SE *ADAPTA*', 30.6, 33.3], ['¿LA *TIENES* O NO? 👇', 34.1, 38.4],
];
const ona = (x: number, y: number, t: number) => 0.5 + 0.25 * Math.sin(x * 31 + t * 1.3) * Math.sin(y * 27 - t) + 0.25 * Math.sin(x * 57 - y * 43 + t * 0.7);
const enLinea = (P: number[][], u: number): [number, number] => { const v = clamp(u) * (P.length - 1.001), i = Math.floor(v), k = v - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; };
const FIN = 0.9, FINP = 10 + X.pan.slice(1).reduce((a, p, i) => a + (p[0] > -0.47 ? Math.hypot(p[0] - X.pan[i][0], p[1] - X.pan[i][1]) : 0), 0), SP = 1.78;
const esf = () => unaVez('esfR', () => new THREE.SphereGeometry(1, 14, 10));

// silueta de la vesícula que ya no está: aparece como recuerdo, translúcida
const VES = [[0, -0.23], [0.04, -0.222], [0.075, -0.195], [0.094, -0.15], [0.098, -0.1], [0.088, -0.04], [0.068, 0.02], [0.045, 0.075], [0.028, 0.12], [0.02, 0.16], [0.018, 0.2]];
const Recuerdo: React.FC<{op: number; lleno: number; aprieta: number}> = ({op, lleno, aprieta}) => {
  const g = unaVez('vesR', () => new THREE.LatheGeometry(new THREE.SplineCurve(VES.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60), 64));
  const m = useMemo(() => new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {op: {value: 0}, ll: {value: 0}},
    vertexShader: 'varying vec3 n;varying vec3 o;void main(){n=normalize(normalMatrix*normal);o=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float op,ll;varying vec3 n;varying vec3 o;void main(){float f=1.-abs(n.z);float b=smoothstep(.55,.95,f);float h=smoothstep(.012,-.012,o.y-(-.23+.43*ll));vec3 v=mix(vec3(.03,.06,.004),vec3(.13,.19,.012),clamp(n.y*.5+n.x*-.4+.5,0.,1.));vec3 c=mix(vec3(.75,.95,.85),v,h*(1.-b*.7));gl_FragColor=vec4(c,op*(.10+.9*b*.8+h*.62*(1.-b)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}), []);
  m.uniforms.op.value = op; m.uniforms.ll.value = lleno;
  return op < 0.01 ? null : <mesh geometry={g} material={m} position={[-0.275, 11.785, 0.3]} rotation={[0, 0, -0.95]} scale={[1.05 * (1 - 0.22 * aprieta), 1.05 * (1 - 0.05 * aprieta), 0.8]} renderOrder={5} />;
};

// placa de las vellosidades
let VG: THREE.BufferGeometry | null = null;
const useVellos = () => {
  const [ok, set] = React.useState(!!VG);
  React.useEffect(() => { if (ok) return; const h = delayRender('vellos'); fetch(staticFile('organos/lamina-c.bin')).then((r) => r.arrayBuffer()).then((b) => {
    const o = VE.c as [number, number][], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, ...o[0]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, ...o[1]), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, ...o[2]), 3, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, ...o[3]), 1)); VG = g; set(true); continueRender(h); }); }, [ok]);
  return ok;
};
const Vellos: React.FC<{t: number}> = ({t}) => {
  const m = useMemo(() => { const q = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.4, sheen: 0.25, sheenColor: new THREE.Color('#ffc4ae')});
    q.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', 'vO=position; vec3 transformed=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; ${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.92+.16*fb(vO*30.);'); }; return q; }, []);
  const cen = (v: number[], y: number) => v[0] + v[2] * Math.sin((y - VE.B) * 2.2 + v[3]), B = VE.B, R = VE.R;
  // cada gotita flota, toca la pared, la cruza y baja por el canal del centro hasta el vaso grande
  const gota = (i: number) => {
    const v = VE.V[i % 4], l = azar(i + 3) < 0.5 ? -1 : 1, yt = B + 0.25 + (v[1] - R - B - 0.25) * azar(i + 9), xs = cen(v, yt) + l * R, x0 = cen(v, yt) + l * (R + 0.12 + 0.1 * azar(i + 44)), y0 = v[1] + 0.25 + 1.1 * azar(i + 17);
    const u = (t - 22.35 + 1.1 * azar(i + 71)) / 1.6 - 0.35 * azar(i + 5), a = clamp(u / 0.75), b = clamp((u - 0.75) / 0.35), c = Math.max(0, u - 1.1) / 0.6, yc = Math.min(yt, v[1] - 0.24), e = a * a * (3 - 2 * a);
    let x = x0 + (xs - x0) * e ** 3 + 0.015 * Math.sin(t * 2 + i) * (1 - e), y = y0 + (yt - y0) * e, z = 0.13;
    if (b > 0) { x = xs + (cen(v, yc) - xs) * b; y = yt + (yc - yt) * b; z = 0.13 - 0.1 * Math.sin(Math.PI * Math.min(1, b * 0.6)); }
    if (c > 0) { y = yc - c * 0.9; if (y > B - 0.25) x = cen(v, y); else { const p = B - 0.25 - y; y = B - 0.26; x = cen(v, y) + p * 1.2; } z = 0.02; }
    return {x, y, z, r: (0.015 + 0.012 * azar(i + 50)) * (b > 0 ? 0.8 : 1)};
  };
  return <><mesh geometry={VG!} material={m} />
    <Instancias geo={esf()} n={300} f={(i) => { const g = gota(i); return {p: [g.x, g.y, g.z], s: g.r}; }}><meshPhysicalMaterial color="#f6bd35" roughness={0.25} clearcoat={0.9} emissive="#c47a08" emissiveIntensity={0.5} /></Instancias></>;
};

const Mundo: React.FC<{t: number; q: number[]}> = ({t, q}) => {
  const h = q[2] * 0.306, w = h * 0.5625, cabe = q[3] - w > -1.1 && q[3] + w < 0.385 && q[4] - h > 10.14 && q[4] + h < 12.53, k = cabe ? 'b' : 'a';
  const mucha = t > 23.4, sana = t > 30.3, fin = t > 33.4;
  // grasa: una comida normal, luego una comida con mucha grasa
  const frente = !mucha ? 0.98 + 1.0 * paso(t, 9.4, 15.6) + 0.02 * Math.sin(t * 1.9) + 0.05 * paso(t, 1, 4) : 2.62 + 0.3 * paso(t, 23.4, 28) + 0.015 * Math.sin(t * 2.4);
  const nivel = !mucha ? 11.8 - 0.1 * paso(t, 9, 16) + 0.012 * Math.sin(t * 2) : 12.06 - 0.36 * paso(t, 30, 33), rompe = mucha ? 0 : paso(t, 16.8, 19.3), aprieta = 0.5 + 0.5 * Math.sin(t * 1.9), va = sana ? 1 - paso(t, 30.3, 31.4) : 1;
  const bolas = (mucha ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3]).map((j) => frente - 0.13 - j * (mucha ? 0.235 : 0.255));
  const grasa = (s: number, d: number, x: number, y: number) => {
    if (s >= 1.16) return 0; const e = Math.min(d, (1.14 - s) * 0.7, (nivel + 0.01 * Math.sin(x * 9 + t * 2) - y) * 1.1 + 9 * paso(s, 0.98, 1.06), ((sana ? 1.25 - 0.3 * paso(t, 30.3, 31.4) : frente) - s) * 0.7);
    return e <= 0 ? 0 : 0.15 * Math.sqrt(1 - (1 - clamp(e / 0.12)) ** 2) * (1 - 0.1 * aprieta * Math.sin(s * 5));
  };
  // bilis: nace en el hígado, llega al tronco y baja directo
  const bil = -1.15 + 1.2 * paso(t, 3.2, 5.6) + 1.1 * paso(t, 9.0, 13.2), apretada = Math.exp(-(((t - 7.75) / 0.45) ** 2)), sale = t > 7.3 && t < 9.2 ? -0.1 + 1.3 * paso(t, 7.4, 8.7) : -9;
  const sale2 = -0.1 + 1.2 * paso(t, 7.4, 8.8), cola = -0.2 + 1.25 * paso(t, 8.4, 9.5);
  const fina = t < 11.6 ? 1 : 1 - 0.3 * paso(t, 11.6, 13.6);
  const ducto = (s: number, d: number, x: number, y: number) => { if (s > 9 || (x < -0.415 && y < 11.034)) return 0; const e = Math.min(d * 1.2, (Math.max(bil, sale) - s) * 0.7, (FIN - s) * 0.9); return e <= 0 ? 0 : 0.034 * Math.sqrt(clamp(e / 0.02)) * fina * (1 + 0.14 * Math.sin(s * 34 - t * 9)); };
  const pf = 10 + 1.05 * paso(t, 19.7, 21.1), enz = (s: number, d: number) => { if (s < 9) return 0; const e = Math.min(d * 1.2, (Math.min(pf, FINP) - s) * 0.7); return e <= 0 ? 0 : 0.026 * Math.sqrt(clamp(e / 0.014)) * (1 + 0.14 * Math.sin(s * 40 - t * 10)); };
  const moja = mucha ? (sana ? 0.35 + 0.55 * paso(t, 30.4, 32) : 0.34) : paso(t, 13.0, 17.2);
  const mezcla = (s: number, d: number, x: number, y: number) => { const e = Math.min(d, 0.42 * moja - Math.abs(s - SP) * 0.8 - 0.05 * ona(x, y, t)); return e <= 0 ? 0 : 0.09 * Math.sqrt(clamp(e / 0.09)) * (0.8 + 0.35 * ona(x * 0.6, y * 0.6, t)); };
  const chica = 1 - 0.5 * paso(t, 21.4, 22.6);
  // intestino delgado: bulto de grasa que avanza por dentro; molesto y luego tranquilo
  const asa = {av: mucha ? (sana ? 2 : 2.2) * (t - 27) : 0.9 * t, bulto: mucha && !sana ? 1 : 0.55, mal: sube(t, 28.2, 28.9, 30.2, 31.2), oro: sube(t, 27.4, 28.2) * (1 - 0.35 * paso(t, 33.4, 34.5))};
  const rec = Math.max(sube(t, 5.0, 5.7, 8.9, 9.7), fin ? 0.95 * sube(t, 34.0, 34.9, 35.7, 36.4) : 0), cont = 1;
  return <>
    <Placa3D k={k} poro={k === 'a' ? 45 : 80} asa={asa} t={t} />
    <Liquido k={k} f={grasa}><Grasa /></Liquido>
    {bolas.map((c, j) => (c > 0.97 ? <Bola key={j} i={j} s={c} t={t} r={0.119 * va * paso(c, 0.9, 1.1) * (1 - 0.93 * clamp(rompe * 1.5 - [0.12, 0, 0.3, 0.45][j % 4]))} /> : null))}
    {bil > -1.1 && <Liquido k={k} de="ducto" f={ducto}><Bilis op={0.95} /></Liquido>}
    {t > 3 && t < 9.5 && <Instancias geo={esf()} n={X.nace.length} f={(i) => { const n = X.nace[i], u = ((t * 0.55 + azar(i)) % 1), a = sube(t, 3.2 + 0.8 * azar(i + 4), 3.8 + 0.8 * azar(i + 4), 8.6, 9.3); return {p: [n[0] + (n[2] - n[0]) * u, n[1] + (n[3] - n[1]) * u, 0.185 - 0.11 * u * u], s: 0.0085 * a * Math.sin(Math.PI * clamp(u * 1.02)) + 1e-6}; }}><meshPhysicalMaterial color="#c3d62e" emissive="#8ea312" emissiveIntensity={0.9} roughness={0.3} /></Instancias>}
    {t > 19.6 && !mucha && <Liquido k={k} de="ducto" f={enz}><meshPhysicalMaterial color="#6fd2ee" roughness={0.2} clearcoat={1} emissive="#1b8fb8" emissiveIntensity={0.5} /></Liquido>}
    {t > 20.6 && !mucha && <Instancias geo={unaVez('enzR', () => new THREE.IcosahedronGeometry(1, 1))} n={260} f={(i) => { const u = clamp((t - 20.7 - 1.0 * azar(i + 2)) / 0.9), e = 1 - (1 - u) ** 2, a = enCanal(SP - 0.02, 0.95, 0.03), b = enCanal(SP + (azar(i + 8) - 0.62) * 0.62, (azar(i + 12) - 0.5) * 1.7, 0.05 + 0.08 * azar(i + 20)), j = 0.008 * Math.sin(t * 5 + i); return {p: [a[0] + (b[0] - a[0]) * e + j, a[1] + (b[1] - a[1]) * e - j, a[2] + (b[2] - a[2]) * e], s: 0.0075 * paso(u, 0, 0.15) + 1e-6}; }}><meshPhysicalMaterial color="#7fdcf5" emissive="#1f9cc8" emissiveIntensity={0.8} roughness={0.25} flatShading /></Instancias>}
    {moja > 0.01 && <Liquido k={k} f={mezcla} suave={0.09}><Bilis op={mucha && !sana ? 0.5 : 0.62} suave /></Liquido>}
    {rompe > 0 && <Gotas n={420} f={(i) => { const n = clamp((rompe * 1.3 - [0.12, 0, 0.26, 0.36][i % 4] - 0.6 * azar(i + 5)) / 0.3); return {s: bolas[i % 4] + (azar(i) - 0.5) * (0.2 + 0.24 * n) + 0.012 * (t - 16.8) + 0.006 * Math.sin(t * 2 + i), lado: (azar(i + 30) - 0.5) * 1.9, r: (0.0055 + 0.0095 * azar(i + 90) ** 2) * paso(n, 0, 1) * chica, alto: 0.02 + 0.09 * azar(i + 120)}; }} />}
    {t > 21.3 && !mucha && <Gotas n={420} f={(i) => ({s: 1.45 + 0.55 * azar(i + 300) + 0.02 * (t - 21), lado: (azar(i + 330) - 0.5) * 1.9, r: 0.0042 * paso(t, 21.4 + 0.7 * azar(i + 6), 21.7 + 0.7 * azar(i + 6)) + 1e-6, alto: 0.03 + 0.08 * azar(i + 420)})} />}
    {t > 7.3 && t < 9.6 && <Liquido k={k} de="ducto" f={(s, d) => { if (s > 9) return 0; const e = Math.min(d * 1.2, (sale2 - s) * 0.5, (s + 0.1) * 0.6, (s - cola) * 0.5); return e <= 0 ? 0 : 0.04 * Math.sqrt(clamp(e / 0.02)) * (1 + 0.14 * Math.sin(s * 34 - t * 9)); }}><meshPhysicalMaterial color="#4c6a0c" emissive="#2c4204" emissiveIntensity={0.6} roughness={0.2} clearcoat={1} /></Liquido>}
    <Recuerdo op={rec} lleno={cont} aprieta={fin ? 0 : Math.max(0.35 * apretada, 1.1 * paso(t, 7.4, 8.8))} />
  </>;
};
const CORTES: [number, 'v' | 'm'][] = [[22.6, 'v'], [24.05, 'm']];
export const ReelGrasaCorte: React.FC = () => {
  useFuente();
  const o1 = useLamina(), o2 = useVellos(), f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps, q = camaraEn(CAM, t), en = t >= CORTES[0][0] && t < CORTES[1][0];
  // paso borroso con acercamiento, como en el video de referencia
  let bl = 0, zo = 1; for (const [c] of CORTES) { const u = clamp(1 - Math.abs(t - c) / 0.27), e = u * u; bl = Math.max(bl, 26 * e); zo += (t < c ? 0.55 : -0.12) * e; }
  const vy = 0.02 - 0.42 * paso(t, 22.6, 24.2), vq = [0, vy, 4.3 - 1.0 * paso(t, 22.3, 24.4), 0, vy];
  return <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, #1d4a50 0%, #0d2b31 48%, #04121a 100%)'}}>
    <AbsoluteFill style={{filter: bl > 0.3 ? `blur(${bl.toFixed(1)}px)` : undefined, transform: `scale(${Math.max(1, zo).toFixed(4)})`}}>{o1 && o2 && (en ? <Escena key="v" q={vq}><Vellos t={t} /></Escena> : <Escena key="m" q={q}><Mundo t={t} q={q} /></Escena>)}</AbsoluteFill>
    <AbsoluteFill style={{background: 'linear-gradient(rgba(4,18,26,.55) 0%, transparent 12%, transparent 62%, rgba(4,18,26,.38) 74%, rgba(4,18,26,.6) 100%)'}} />
    {t < 2.2 && <Texto s="¿SIN *VESÍCULA*?" t={t} dur={2.2} px={66} ya />}
    {TXT.map(([s, a, b]) => (t >= a && t < b ? <Texto key={s} s={s} t={t - a} dur={b - a} px={s === '*FALSO*' ? 84 : 52} /> : null))}
  </AbsoluteFill>;
};
