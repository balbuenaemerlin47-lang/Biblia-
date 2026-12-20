// Video 3D "glándulas suprarrenales": qué pasa en tu cuerpo cuando te asustas.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useFuente} from './Reel';
import {clamp, ease, azar} from './Plano';
import {Teclado} from './Anatomico';
import {Camara, Luces, fresnelMat, Polvo, Tubo, Rinon3D} from './Tres';
import {Particula} from './Trompa';

const W = 1080;
const H = 1920;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ORO = '#ffc44d';

// deforma una esfera con una función (para órganos orgánicos)
export const deformar = (g: THREE.BufferGeometry, f: (v: THREE.Vector3) => void) => {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

// glándula suprarrenal: gorrito triangular arrugado
const geoGlandula = deformar(new THREE.SphereGeometry(1, 96, 64), (v) => {
  const arriba = clamp((v.y + 1) / 2);
  v.x *= 0.75 * (1 - 0.55 * arriba);
  v.z *= 0.32;
  v.y *= 0.55;
  if (v.y < -0.25) v.y = -0.25 - (v.y + 0.25) * 0.25; // base aplanada (se apoya en el riñón)
  const r = 1 + 0.05 * Math.sin(v.x * 23) * Math.sin(v.y * 19 + v.z * 9);
  v.multiplyScalar(r);
});
export const geoCerebro = deformar(new THREE.SphereGeometry(1, 128, 96), (v) => {
  v.x *= 1.15;
  v.z *= 0.95;
  v.y *= 0.85;
  const r = 1 + 0.045 * Math.sin(v.x * 17 + v.y * 5) * Math.sin(v.y * 15 + v.z * 13) + 0.02 * Math.sin(v.z * 31);
  v.multiplyScalar(r);
});
export const geoCorazon = deformar(new THREE.SphereGeometry(1, 96, 64), (v) => {
  // más ancho arriba, en punta abajo
  const abajo = clamp(-v.y);
  v.x *= 1 - 0.45 * abajo;
  v.z *= 0.85 * (1 - 0.35 * abajo);
  if (v.y < 0) v.y *= 1.35;
  v.x += 0.12 * Math.max(0, v.y) * Math.sign(v.x);
});
export const geoPulmon = deformar(new THREE.SphereGeometry(1, 96, 64), (v) => {
  v.x *= 0.55;
  v.z *= 0.5;
  v.y *= 1.0;
  if (v.x > 0) v.x *= 0.6; // cara interna plana
  v.multiplyScalar(1 + 0.025 * Math.sin(v.x * 21) * Math.sin(v.y * 17));
});
const geoHigado = deformar(new THREE.SphereGeometry(1, 96, 64), (v) => {
  v.x *= 1.3;
  v.y *= 0.55 * (1 - 0.35 * clamp((v.x + 1.3) / 2.6));
  v.z *= 0.6;
});

export const matOrgano = (color: string, extra: Record<string, unknown> = {}) => <meshPhysicalMaterial color={color} roughness={0.42} clearcoat={0.7} clearcoatRoughness={0.25} sheen={1} sheenColor="#ffb0a0" {...extra} />;

const Glandula: React.FC<{pos: [number, number, number]; s: number; brillo: number; espejo?: boolean}> = ({pos, s, brillo, espejo}) => {
  const fres = useMemo(() => fresnelMat(new THREE.Color(ORO), 1.6), []);
  fres.uniforms.uFuerza.value = brillo;
  return (
    <group position={pos} scale={[espejo ? -s : s, s, s]} rotation={[0, 0, espejo ? 0.25 : -0.25]}>
      <mesh geometry={geoGlandula}>{matOrgano('#e8a640', {emissive: '#5a3000', emissiveIntensity: 0.4 * brillo})}</mesh>
      <mesh geometry={geoGlandula} scale={1.08} material={fres} />
    </group>
  );
};

// cuerpo translúcido con órganos (cada órgano con su nivel de brillo dorado)
type Brillos = {cerebro?: number; corazon?: number; pulmones?: number; higado?: number; glandulas?: number; medula?: number};
const MEDULA = new THREE.CatmullRomCurve3([V(0, 3.25, -0.12), V(0, 2.4, -0.25), V(0, 1.4, -0.22), V(0, 0.95, -0.2)]);
export const Cuerpo3D: React.FC<{t: number; b?: Brillos; senal?: number; pielColor?: string; ancho?: number; mujer?: boolean; sinGlandulas?: boolean; children?: React.ReactNode}> = ({t, b = {}, senal = -1, pielColor = '#5fd8ea', ancho = 1, mujer, sinGlandulas, children}) => {
  const piel = useMemo(() => fresnelMat(new THREE.Color('#5fd8ea'), 2.2), []);
  piel.uniforms.uColor.value.set(pielColor);
  const oro = useMemo(() => fresnelMat(new THREE.Color(ORO), 1.5), []);
  const g = (k?: number) => k ?? 0;
  return (
    <group>
      {/* piel */}
      <mesh position={[0, 3.5, 0]} material={piel}>
        <sphereGeometry args={[0.45, 48, 36]} />
      </mesh>
      <mesh position={[0, 2.95, 0]} material={piel}>
        <cylinderGeometry args={[0.16, 0.18, 0.4, 24, 1, true]} />
      </mesh>
      <mesh position={[0, 1.85, 0]} scale={[ancho * (mujer ? 0.9 : 1), 1.3, 0.55]} material={piel}>
        <sphereGeometry args={[0.75, 48, 36]} />
      </mesh>
      {mujer && (
        <>
          <mesh position={[0, 1.05, 0]} scale={[1.3 * ancho, 0.62, 0.75]} material={piel}>
            <sphereGeometry args={[0.5, 48, 36]} />
          </mesh>
          <mesh position={[0, 3.56, -0.07]} scale={[1.08, 1.06, 1.04]} material={piel}>
            <sphereGeometry args={[0.45, 48, 36]} />
          </mesh>
          <mesh position={[0, 3.05, -0.28]} scale={[1, 1, 0.5]} material={piel}>
            <capsuleGeometry args={[0.36, 0.6, 8, 24]} />
          </mesh>
        </>
      )}
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <mesh position={[s * (0.95 * ancho - (mujer ? 0.08 : 0)), 1.6, 0]} rotation={[0, 0, s * 0.12]} material={piel}>
            <capsuleGeometry args={[0.13, 1.5, 8, 16]} />
          </mesh>
          <mesh position={[s * 0.35, -0.3, 0]} material={piel}>
            <capsuleGeometry args={[0.19, 1.9, 8, 16]} />
          </mesh>
        </React.Fragment>
      ))}
      {/* órganos */}
      <mesh geometry={geoCerebro} position={[0, 3.56, 0]} scale={0.3}>{matOrgano('#f0a3a8', {emissive: '#6a3c00', emissiveIntensity: 0.6 * g(b.cerebro)})}</mesh>
      <mesh>
        <tubeGeometry args={[MEDULA, 60, 0.04, 12, false]} />
        <meshPhysicalMaterial color="#f3e6c8" emissive={ORO} emissiveIntensity={0.5 * g(b.medula)} roughness={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={'p' + s} geometry={geoPulmon} position={[s * 0.32, 2.25, 0]} scale={[s * 0.4, 0.42, 0.32]}>
          {matOrgano('#f2a0a8', {emissive: '#6a3c00', emissiveIntensity: 0.5 * g(b.pulmones), transparent: true, opacity: 0.9})}
        </mesh>
      ))}
      <mesh geometry={geoCorazon} position={[0.1, 2.12, 0.12]} scale={0.17 * (1 + 0.08 * Math.max(0, Math.sin(t * 9)))}>{matOrgano('#c8202f', {emissive: '#6a3c00', emissiveIntensity: 0.5 * g(b.corazon)})}</mesh>
      <mesh geometry={geoHigado} position={[-0.18, 1.62, 0.05]} scale={0.3}>{matOrgano('#9c3a28', {emissive: '#6a3c00', emissiveIntensity: 0.5 * g(b.higado)})}</mesh>
      <Rinon3D pos={[-0.26, 1.15, -0.05]} rotY={Math.PI} brillo={0.4} escala={0.17} t={t} />
      <Rinon3D pos={[0.26, 1.15, -0.05]} rotY={0} brillo={0.4} escala={0.17} t={t} />
      {!sinGlandulas && (
        <>
          <Glandula pos={[-0.27, 1.31, -0.05]} s={0.08} brillo={0.6 + g(b.glandulas)} espejo />
          <Glandula pos={[0.27, 1.31, -0.05]} s={0.08} brillo={0.6 + g(b.glandulas)} />
        </>
      )}
      {children}
      {/* señal dorada que baja por la médula */}
      {senal >= 0 && senal <= 1 && (
        <>
          <Particula p={MEDULA.getPointAt(senal)} color={ORO} r={0.05} />
          <mesh position={MEDULA.getPointAt(senal)} material={oro}>
            <sphereGeometry args={[0.16, 24, 16]} />
          </mesh>
        </>
      )}
    </group>
  );
};

const orbita = (c: THREE.Vector3, ang: number, dist: number, alto = 0.2): [number, number, number] => [c.x + Math.sin(ang) * dist, c.y + alto, c.z + Math.cos(ang) * dist];
type P = {lt: number; dur: number};

// riñones con columna y vasos (como en la prueba 3D) + glándulas encima
const Rinones: React.FC<{lt: number; glandula: number; chorro?: number}> = ({lt, glandula, chorro = 0}) => {
  const aorta = useMemo(() => new THREE.CatmullRomCurve3([V(-0.18, 3, 0.55), V(-0.16, 0, 0.6), V(-0.2, -3, 0.55)]), []);
  const cava = useMemo(() => new THREE.CatmullRomCurve3([V(0.28, 3, 0.5), V(0.3, 0, 0.55), V(0.3, -3, 0.5)]), []);
  const venaG = useMemo(() => new THREE.CatmullRomCurve3([V(0.95, 0.86, 0.25), V(0.6, 0.75, 0.45), V(0.3, 0.6, 0.55)]), []);
  return (
    <>
      {Array.from({length: 12}).map((_, k) => (
        <mesh key={k} position={[0, 2.9 - k * 0.52, -0.15]}>
          <cylinderGeometry args={[0.2, 0.22, 0.36, 32]} />
          <meshStandardMaterial color="#e9e2d0" roughness={0.6} />
        </mesh>
      ))}
      <Tubo curva={aorta} r={0.075} color="#c8202f" />
      <Tubo curva={cava} r={0.085} color="#3550b0" />
      <Tubo curva={venaG} r={0.03} color="#3550b0" />
      <Rinon3D pos={[-1.0, 0.0, 0.2]} rotY={Math.PI} brillo={0.4} escala={0.62} t={lt} />
      <Rinon3D pos={[1.0, 0.05, 0.2]} rotY={0} brillo={0.4} escala={0.62} t={lt} />
      <group scale={glandula}>
        <Glandula pos={[-1.02, 0.78, 0.2]} s={0.34} brillo={0.6 + 1.2 * glandula + chorro} espejo />
        <Glandula pos={[1.02, 0.82, 0.2]} s={0.34} brillo={0.6 + 1.2 * glandula + chorro} />
      </group>
      {chorro > 0 &&
        Array.from({length: 22}).map((_, i) => {
          const f = (i / 22 + lt * 0.7) % 1;
          const p = f < 0.35 ? venaG.getPointAt(f / 0.35) : cava.getPointAt(clamp(0.5 + (f - 0.35) * 0.75));
          return <Particula key={i} p={p} color={ORO} r={0.03} />;
        })}
    </>
  );
};

// 1. encima de cada riñón
const T1: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0, 0.3, 0), -0.3 + 0.45 * u, 10.5 - 2.3 * u, 0.4)} mira={[0, 0.3, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Rinones lt={lt} glandula={ease((lt - 1.0) / 0.6)} />
    </>
  );
};

// 2. se llaman suprarrenales, unos 5 gramos
const T2: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(1.0, 0.55, 0.2), 0.6 - 0.9 * u, 3.0 - 0.5 * u, 0.25)} mira={[1.0, 0.55, 0.2]} />
      <Luces />
      <Polvo t={lt} />
      <Rinones lt={lt} glandula={1} />
    </>
  );
};

// 3. el cerebro manda una señal por los nervios
const T3: React.FC<P> = ({lt, dur}) => {
  const baja = ease((lt - 1.0) / 2.2);
  const camY = 3.3 - 1.9 * baja;
  return (
    <>
      <Camara pos={[0.9, camY + 0.2, 4.6]} mira={[0, camY, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt} b={{cerebro: 1.2 * ease(lt / 0.6), medula: baja > 0 ? 1 : 0, glandulas: baja > 0.95 ? 1.5 : 0}} senal={lt > 1.0 ? baja : -1} />
    </>
  );
};

// 4. sueltan adrenalina a la sangre
const T4: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0.75, 0.6, 0.3), 0.3 - 0.4 * u, 3.4 - 0.4 * u, 0.2)} mira={[0.75, 0.6, 0.3]} />
      <Luces />
      <Polvo t={lt} />
      <Rinones lt={lt} glandula={1} chorro={ease((lt - 0.3) / 0.5)} />
    </>
  );
};

// 5. el corazón late más rápido
const T5: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const latido = Math.max(0, Math.sin(lt * 14));
  const arteria = useMemo(() => new THREE.CatmullRomCurve3([V(-2.2, -1.4, 0.4), V(-1.0, -0.9, 0.5), V(-0.35, -0.35, 0.3)]), []);
  return (
    <>
      <Camara pos={orbita(V(0, 0, 0), -0.2 + 0.3 * u, 6.4 - 0.8 * u, 0.2)} mira={[0, 0, 0]} />
      <Luces />
      <Polvo t={lt} />
      <mesh geometry={geoCorazon} scale={0.95 * (1 + 0.1 * latido)}>{matOrgano('#b81a28', {emissive: '#5a0010', emissiveIntensity: 0.8 * latido, sheenColor: '#ff6070'})}</mesh>
      <Tubo curva={new THREE.CatmullRomCurve3([V(0.15, 0.6, 0), V(0.25, 1.4, -0.1), V(-0.4, 1.9, -0.2)])} r={0.16} color="#c8202f" />
      <Tubo curva={arteria} r={0.1} color="#3550b0" />
      {Array.from({length: 10}).map((_, i) => (
        <Particula key={i} p={arteria.getPointAt((i / 10 + lt * 0.8) % 1)} color={ORO} r={0.035} />
      ))}
      <pointLight position={[0, 0, 1.5]} intensity={6 * latido} color={ORO} distance={5} />
    </>
  );
};

// 6. las pupilas se agrandan
const T6: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const pupila = 0.32 + 0.38 * ease((lt - 0.5) / 0.35);
  return (
    <>
      <Camara pos={[0.25 - 0.25 * u, 0.1, 5.4 - 1.0 * u]} mira={[0, 0, 0]} />
      <Luces />
      <Polvo t={lt} />
      <mesh>
        <sphereGeometry args={[1, 96, 64]} />
        <meshPhysicalMaterial color="#f4efe8" roughness={0.25} clearcoat={1} />
      </mesh>
      {/* venitas */}
      {Array.from({length: 8}).map((_, k) => {
        const a = (k / 8) * Math.PI * 2;
        const c = new THREE.CatmullRomCurve3([V(Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.3), V(Math.cos(a + 0.2) * 0.8, Math.sin(a + 0.2) * 0.8, 0.6), V(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.8)]);
        return (
          <mesh key={k}>
            <tubeGeometry args={[c, 20, 0.008, 6, false]} />
            <meshBasicMaterial color="#d04050" />
          </mesh>
        );
      })}
      <mesh position={[0, 0, 1.004]}>
        <circleGeometry args={[0.52, 64]} />
        <meshPhysicalMaterial color="#2f8a7a" roughness={0.5} emissive="#0a3a30" />
      </mesh>
      {Array.from({length: 36}).map((_, k) => {
        const a = (k / 36) * Math.PI * 2;
        return (
          <mesh key={'i' + k} position={[Math.cos(a) * 0.38, Math.sin(a) * 0.38, 1.006]} rotation={[0, 0, a]}>
            <planeGeometry args={[0.26, 0.012]} />
            <meshBasicMaterial color="#9fe0c0" transparent opacity={0.5} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, 1.008]}>
        <circleGeometry args={[pupila * 0.52, 64]} />
        <meshBasicMaterial color="#050505" />
      </mesh>
      <mesh position={[-0.16, 0.18, 1.012]}>
        <circleGeometry args={[0.06, 24]} />
        <meshBasicMaterial color="white" transparent opacity={0.85} />
      </mesh>
    </>
  );
};

// 7. los pulmones se abren
const T7: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const infla = 1 + 0.14 * ease((lt - 0.3) / 1.0);
  const traquea = useMemo(() => new THREE.CatmullRomCurve3([V(0, 2.2, 0), V(0, 1.4, 0), V(0, 0.85, 0)]), []);
  const bronq = useMemo(() => [-1, 1].map((s) => new THREE.CatmullRomCurve3([V(0, 0.85, 0), V(s * 0.3, 0.6, 0), V(s * 0.6, 0.2, 0)])), []);
  return (
    <>
      <Camara pos={orbita(V(0, 0.4, 0), 0.25 - 0.35 * u, 8.2 - 1.0 * u, 0.2)} mira={[0, 0.4, 0]} />
      <Luces />
      <Polvo t={lt} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={geoPulmon} position={[s * 0.75, 0, 0]} scale={[s * 0.95 * infla, 1.25 * infla, 0.8 * infla]}>
          {matOrgano('#f0a0a8', {transparent: true, opacity: 0.85})}
        </mesh>
      ))}
      <Tubo curva={traquea} r={0.1} color="#f3e0d0" />
      {bronq.map((c, k) => (
        <Tubo key={k} curva={c} r={0.06} color="#f3e0d0" />
      ))}
      {Array.from({length: 18}).map((_, i) => {
        const f = (i / 18 + lt * 0.9) % 1;
        const p = f < 0.5 ? traquea.getPointAt(f * 2) : bronq[i % 2].getPointAt((f - 0.5) * 2);
        return <Particula key={i} p={p} color="#8ff0ff" r={0.035} />;
      })}
    </>
  );
};

// 8. el hígado suelta azúcar para los músculos
const T8: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const ruta = useMemo(() => new THREE.CatmullRomCurve3([V(-0.6, -0.8, 0.3), V(0.0, 0.0, 0.6), V(0.7, 0.8, 0.3)]), []);
  const tensa = ease((lt - 2.2) / 0.4);
  return (
    <>
      <Camara pos={orbita(V(0.1, 0, 0), -0.2 + 0.3 * u, 7.8 - 0.9 * u, 0.2)} mira={[0.1, 0, 0]} />
      <Luces />
      <Polvo t={lt} />
      <mesh geometry={geoHigado} position={[-0.75, -1.1, 0]} scale={0.85}>{matOrgano('#9c3a28', {emissive: '#6a3c00', emissiveIntensity: 0.3})}</mesh>
      {/* músculo del brazo (bíceps) */}
      <group position={[0.8, 1.1, 0]} rotation={[0, 0, -0.5]}>
        <mesh scale={[1 + 0.35 * tensa, 1 - 0.2 * tensa, 1 + 0.35 * tensa]}>
          <capsuleGeometry args={[0.32, 1.1, 16, 32]} />
          {matOrgano('#b8303a', {emissive: '#6a3c00', emissiveIntensity: 0.6 * tensa})}
        </mesh>
        {Array.from({length: 7}).map((_, k) => (
          <mesh key={k} position={[0, 0, 0]} rotation={[0, (k / 7) * Math.PI, 0]} scale={[1 + 0.35 * tensa, 1 - 0.2 * tensa, 1 + 0.35 * tensa]}>
            <torusGeometry args={[0.33, 0.006, 6, 40, Math.PI]} />
            <meshBasicMaterial color="#ffb0b0" transparent opacity={0.35} />
          </mesh>
        ))}
      </group>
      {Array.from({length: 16}).map((_, i) => {
        const f = (i / 16 + lt * 0.5) % 1;
        if (lt < 0.3 + i * 0.05) return null;
        return <Particula key={i} p={ruta.getPointAt(f)} color="#fff3c8" r={0.04} />;
      })}
    </>
  );
};

// 9. listo para huir o pelear
const T9: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const todo = ease(lt / 0.4);
  return (
    <>
      <Camara pos={orbita(V(0, 1.4, 0), -0.3 + 0.5 * u, 7.6 - 1.4 * u, 0.3)} mira={[0, 1.4, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt * 1.6} b={{cerebro: todo, corazon: todo, pulmones: todo, higado: todo, glandulas: todo * 1.5, medula: todo}} />
    </>
  );
};

// 10. después de un susto te tiemblan las manos
const T10: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const piel = useMemo(() => fresnelMat(new THREE.Color('#5fd8ea'), 2.0), []);
  const tiembla = 0.03 * (1 - 0.4 * u);
  const rx = Math.sin(lt * 47) * tiembla;
  const rz = Math.sin(lt * 39 + 1) * tiembla;
  return (
    <>
      <Camara pos={[0.2, 0.1, 5.2 - 0.6 * u]} mira={[0, 0.1, 0]} />
      <Luces />
      <Polvo t={lt} />
      <group rotation={[rx, 0, rz]}>
        <mesh position={[0, -0.3, 0]} scale={[1, 1.1, 0.35]} material={piel}>
          <sphereGeometry args={[0.6, 48, 36]} />
        </mesh>
        <mesh position={[0, -0.3, 0]} scale={[1, 1.1, 0.35]}>
          <sphereGeometry args={[0.58, 32, 24]} />
          <meshPhysicalMaterial color="#f0b0a0" emissive="#5a2a20" transparent opacity={0.55} roughness={0.5} />
        </mesh>
        {[-0.42, -0.14, 0.14, 0.4].map((x, k) => (
          <group key={k} position={[x, 0.55 + (k === 1 || k === 2 ? 0.08 : 0), 0]} rotation={[0, 0, -x * 0.25 + Math.sin(lt * 53 + k) * tiembla]}>
            <mesh material={piel}>
              <capsuleGeometry args={[0.09, 0.62 - Math.abs(x) * 0.25, 8, 16]} />
            </mesh>
            <mesh>
              <capsuleGeometry args={[0.035, 0.62 - Math.abs(x) * 0.25, 6, 10]} />
              <meshStandardMaterial color="#f3e6c8" />
            </mesh>
          </group>
        ))}
        <group position={[-0.62, -0.15, 0.05]} rotation={[0, 0, 0.85]}>
          <mesh material={piel}>
            <capsuleGeometry args={[0.1, 0.45, 8, 16]} />
          </mesh>
        </group>
        <mesh position={[0, -1.25, 0]} material={piel}>
          <cylinderGeometry args={[0.3, 0.34, 0.9, 32, 1, true]} />
        </mesh>
      </group>
      {Array.from({length: 18}).map((_, i) => (
        <Particula key={i} p={V((azar(i) - 0.5) * 1.8, (azar(i + 3) - 0.3) * 2.2 + lt * 0.15, 0.3 + azar(i + 7) * 0.4)} color={ORO} r={0.025 * (1 - u * 0.8)} />
      ))}
    </>
  );
};

// 11. cierre: cuerpo con las suprarrenales doradas y túnel de energía
const T11: React.FC<P> = ({lt}) => {
  const entra = ease((lt - 1.2) / 1.6);
  const tunel = clamp((lt - 2.3) / 0.8);
  const camZ = 7.5 - 6.6 * entra;
  const camY = 1.6 - 0.3 * entra;
  return (
    <>
      <Camara pos={[0, camY, camZ]} mira={[0, 1.3, 0]} fov={40 + 25 * tunel} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt} b={{glandulas: 1.6 + 0.5 * Math.sin(lt * 5)}} />
      {tunel > 0 &&
        Array.from({length: 140}).map((_, i) => {
          const a = azar(i) * Math.PI * 2;
          const z = ((azar(i + 5) * 8 + lt * 8) % 8) - 7.5;
          const r = 0.35 + azar(i + 9) * 0.45;
          return <Particula key={i} p={V(Math.cos(a) * r, camY + Math.sin(a) * r, camZ + z)} color={i % 3 ? ORO : '#ff9a3a'} r={0.016} />;
        })}
    </>
  );
};

const TOMAS: Array<[number, React.FC<P>, string]> = [
  [0, T1, 'ENCIMA DEL RIÑÓN'],
  [4.12, T2, 'SUPRARRENALES'],
  [7.55, T3, 'SEÑAL DEL CEREBRO'],
  [10.95, T4, 'ADRENALINA'],
  [14.55, T5, 'CORAZÓN RÁPIDO'],
  [16.4, T6, 'PUPILAS GRANDES'],
  [18.6, T7, 'MÁS AIRE'],
  [21.1, T8, 'ENERGÍA'],
  [24.6, T9, 'HUIR O PELEAR'],
  [26.95, T10, 'TIEMBLAN LAS MANOS'],
  [29.75, T11, 'COMÉNTALO 👇'],
];

export const Suprarrenales: React.FC<{duracion: number}> = ({duracion}) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  while (i + 1 < TOMAS.length && TOMAS[i + 1][0] <= t) i++;
  const [t0, Comp, texto] = TOMAS[i];
  const dur = (TOMAS[i + 1]?.[0] ?? duracion) - t0;
  const lt = t - t0;
  const entra = i > 0 ? 1 - ease(lt / 0.3) : 0;
  const sale = i < TOMAS.length - 1 ? ease((lt - (dur - 0.25)) / 0.25) : 0;
  const golpe = texto === 'HUIR O PELEAR' || texto === 'ADRENALINA' ? 0.1 * Math.exp(-8 * lt) : 0;
  const blur = 12 * entra + 20 * sale;
  const z = (1 - 0.18 * entra) * (1 + 0.8 * sale) * (1 + golpe);
  const negro = i === TOMAS.length - 1 ? ease((lt - (dur - 0.5)) / 0.5) : 0;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #1d4a55 0%, #0d2a33 55%, #05141a 100%)'}}>
      <AbsoluteFill style={{transform: `scale(${z})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
        <ThreeCanvas width={W} height={H}>
          <Comp lt={lt} dur={dur} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)'}} />
      <Teclado texto={texto} lt={lt - 0.15} dur={Math.min(3, dur - 0.1)} />
      <AbsoluteFill style={{background: 'black', opacity: negro}} />
    </AbsoluteFill>
  );
};
