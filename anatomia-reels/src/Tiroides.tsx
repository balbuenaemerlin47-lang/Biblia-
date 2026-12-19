// Video 3D "tiroides": la mariposa del cuello que controla casi todo tu cuerpo.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useFuente} from './Reel';
import {clamp, ease, azar} from './Plano';
import {Teclado} from './Anatomico';
import {Camara, Luces, fresnelMat, Polvo, Tubo} from './Tres';
import {Particula} from './Trompa';
import {Cuerpo3D, deformar, geoCorazon, matOrgano} from './Suprarrenales';

const W = 1080;
const H = 1920;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ORO = '#ffc44d';
const YODO = '#b98cff';
const FRIO = '#7fb0ff';

// ---------- geometrías ----------
// lóbulo de la tiroides: alargado, punta arriba, superficie lobulillada
const geoLobulo = deformar(new THREE.SphereGeometry(1, 96, 64), (v) => {
  const arriba = clamp(v.y);
  v.x *= 1 - 0.45 * arriba;
  v.z *= 1 - 0.3 * arriba;
  v.multiplyScalar(1 + 0.035 * Math.sin(v.x * 19 + v.y * 7) * Math.sin(v.y * 23 + v.z * 11));
});
// cartílago tiroides (manzana de Adán): escudo con quilla al frente
const geoLaringe = deformar(new THREE.SphereGeometry(1, 96, 64), (v) => {
  if (v.z > 0) v.z += 0.55 * Math.pow(1 - Math.min(1, Math.abs(v.x)), 3) * (0.6 + 0.4 * clamp(v.y + 0.5));
  v.x *= 0.95;
  v.y *= 0.75;
});
// glóbulo rojo bicóncavo
const geoGlobulo = deformar(new THREE.SphereGeometry(1, 48, 32), (v) => {
  const rr = Math.sqrt(v.x * v.x + v.z * v.z);
  v.y *= 0.22 + 0.45 * rr * rr;
});

// ---------- la tiroides ----------
const Tiroides3D: React.FC<{brillo?: number; color?: string; tam?: number; abre?: number; emis?: string; emisI?: number}> = ({brillo = 1, color = '#b8474f', tam = 1, abre = 1, emis = '#6a3c00', emisI = 0.4}) => {
  const fres = useMemo(() => fresnelMat(new THREE.Color(ORO), 1.5), []);
  fres.uniforms.uFuerza.value = brillo;
  const mat = () => matOrgano(color, {emissive: emis, emissiveIntensity: emisI, sheenColor: '#ffb8a8'});
  return (
    <group scale={tam}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.36, 0.02, 0.02]} rotation={[0, 0, -s * 0.22 * abre]} scale={[abre, 0.3 + 0.7 * abre, 1]}>
          <mesh geometry={geoLobulo} scale={[0.2, 0.5, 0.21]}>{mat()}</mesh>
          <mesh geometry={geoLobulo} scale={[0.215, 0.52, 0.225]} material={fres} />
        </group>
      ))}
      <mesh position={[0, -0.2, 0.15]} rotation={[0, 0, Math.PI / 2]} scale={[1, abre, 0.8]}>
        <capsuleGeometry args={[0.1, 0.42, 12, 24]} />
        {mat()}
      </mesh>
      <mesh position={[0, -0.2, 0.15]} rotation={[0, 0, Math.PI / 2]} scale={[1.08, 1.08 * abre, 0.88]} material={fres}>
        <capsuleGeometry args={[0.1, 0.42, 12, 24]} />
      </mesh>
    </group>
  );
};

// ---------- el cuello por dentro (la tiroides está en 0,0,0) ----------
const TRAQUEA = new THREE.CatmullRomCurve3([V(0, -2.4, -0.15), V(0, -0.8, -0.15), V(0, 0.45, -0.15)]);
const CAROTIDA = [-1, 1].map((s) => new THREE.CatmullRomCurve3([V(s * 0.72, -2.6, -0.2), V(s * 0.74, -0.6, -0.15), V(s * 0.72, 1.8, -0.15)]));
const YUGULAR = [-1, 1].map((s) => new THREE.CatmullRomCurve3([V(s * 0.98, 1.8, 0.0), V(s * 1.0, -0.6, 0.02), V(s * 0.98, -2.6, 0.0)]));
const RAMA = [-1, 1].map((s) => new THREE.CatmullRomCurve3([V(s * 0.72, 0.75, -0.15), V(s * 0.55, 0.62, 0.0), V(s * 0.42, 0.38, 0.06)]));
const SALIDA = [-1, 1].map((s) => new THREE.CatmullRomCurve3([V(s * 0.4, -0.35, 0.1), V(s * 0.72, -0.55, 0.12), V(s * 0.98, -0.75, 0.02)]));

const Cuello: React.FC<{t: number; piel?: number; manzana?: number; children?: React.ReactNode}> = ({t, piel = 1, manzana = 0, children}) => {
  const pielM = useMemo(() => fresnelMat(new THREE.Color('#5fd8ea'), 2.2), []);
  pielM.uniforms.uFuerza.value = piel;
  const cian = useMemo(() => fresnelMat(new THREE.Color('#8ff0ff'), 1.5), []);
  cian.uniforms.uFuerza.value = manzana;
  return (
    <group>
      {/* piel del cuello */}
      <mesh position={[0, -0.3, -0.35]} scale={[1, 1, 0.85]} material={pielM}>
        <cylinderGeometry args={[1.35, 1.45, 4.6, 48, 1, true]} />
      </mesh>
      {/* columna */}
      {Array.from({length: 7}).map((_, k) => (
        <mesh key={k} position={[0, 0.9 - k * 0.55, -1.15]}>
          <cylinderGeometry args={[0.3, 0.32, 0.38, 32]} />
          <meshStandardMaterial color="#8a8478" roughness={0.7} />
        </mesh>
      ))}
      {/* tráquea con anillos */}
      <Tubo curva={TRAQUEA} r={0.25} color="#e2cdbb" />
      {Array.from({length: 15}).map((_, k) => (
        <mesh key={'a' + k} position={[0, 0.3 - k * 0.17, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.255, 0.04, 10, 40]} />
          <meshPhysicalMaterial color="#f2e6d6" roughness={0.45} clearcoat={0.5} />
        </mesh>
      ))}
      {/* laringe / manzana de Adán */}
      <mesh geometry={geoLaringe} position={[0, 0.82, -0.2]} scale={[0.42, 0.42, 0.4]}>
        <meshPhysicalMaterial color="#eadfcf" roughness={0.4} clearcoat={0.6} emissive="#0a4a55" emissiveIntensity={0.6 * manzana} />
      </mesh>
      <mesh geometry={geoLaringe} position={[0, 0.82, -0.2]} scale={[0.44, 0.44, 0.42]} material={cian} />
      {/* vasos */}
      {CAROTIDA.map((c, k) => (
        <Tubo key={'c' + k} curva={c} r={0.09} color="#c8202f" />
      ))}
      {YUGULAR.map((c, k) => (
        <Tubo key={'y' + k} curva={c} r={0.11} color="#3550b0" />
      ))}
      {RAMA.map((c, k) => (
        <Tubo key={'r' + k} curva={c} r={0.035} color="#c8202f" />
      ))}
      {SALIDA.map((c, k) => (
        <Tubo key={'s' + k} curva={c} r={0.035} color="#3550b0" />
      ))}
      {children}
    </group>
  );
};

// partículas que corren por una ruta: carótida (subiendo) → rama → glándula
const enRuta = (curvas: THREE.Curve<THREE.Vector3>[], f: number) => {
  const n = curvas.length;
  const k = Math.min(n - 1, Math.floor(f * n));
  return curvas[k].getPointAt(clamp(f * n - k));
};

const orbita = (c: THREE.Vector3, ang: number, dist: number, alto = 0.2): [number, number, number] => [c.x + Math.sin(ang) * dist, c.y + alto, c.z + Math.cos(ang) * dist];
type P = {lt: number; dur: number};

// 1. una glándula con forma de mariposa en tu cuello
const T1: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const abre = ease((lt - 0.5) / 1.4);
  return (
    <>
      <Camara pos={orbita(V(0, 0.1, 0), -0.55 + 0.6 * u, 8.2 - 3.4 * u, 0.25)} mira={[0, 0.1, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuello t={lt}>
        <Tiroides3D abre={0.05 + 0.95 * abre} brillo={0.4 + 1.4 * abre} emisI={0.3 + 0.4 * abre} />
      </Cuello>
      {Array.from({length: 26}).map((_, i) => {
        const a = azar(i) * Math.PI * 2;
        const r = 0.5 + 1.4 * (1 - abre) + azar(i + 3) * 0.4;
        return <Particula key={i} p={V(Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.4 + azar(i + 5) * 0.3)} color={ORO} r={0.02 * abre} />;
      })}
    </>
  );
};

// 2. se llama tiroides, justo debajo de la manzana de Adán
const T2: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const sube = ease((lt - 1.4) / 1.2);
  const manzana = ease((lt - 1.9) / 0.5);
  const miraY = 0.0 + 0.55 * sube;
  return (
    <>
      <Camara pos={[1.6 - 2.2 * u, miraY + 0.35, 3.6 - 0.3 * u]} mira={[0, miraY, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuello t={lt} manzana={manzana * (0.8 + 0.3 * Math.sin(lt * 6))}>
        <Tiroides3D brillo={1.3 + 0.3 * Math.sin(lt * 4)} emisI={0.5} />
      </Cuello>
      {manzana > 0 &&
        Array.from({length: 12}).map((_, i) => {
          const f = (i / 12 + lt * 0.6) % 1;
          return <Particula key={i} p={V(0, 0.95 - f * 1.05, 0.45 - 0.2 * f)} color="#8ff0ff" r={0.022} />;
        })}
    </>
  );
};

// 3. usa el yodo de lo que comes
const T3: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const llena = ease((lt - 0.6) / 1.6);
  return (
    <>
      <Camara pos={orbita(V(0, -0.1, 0), 0.45 - 0.7 * u, 5.4 - 0.8 * u, 0.3)} mira={[0, -0.1, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuello t={lt} piel={0.6}>
        <Tiroides3D brillo={0.6 + 0.8 * llena} emis="#4a1a80" emisI={0.2 + 0.9 * llena} />
      </Cuello>
      {Array.from({length: 36}).map((_, i) => {
        const s = i % 2;
        const f = (i / 36 + lt * 0.45) % 1;
        const rutaY = [new THREE.CatmullRomCurve3([V((s ? 1 : -1) * 0.74, -2.4, -0.15), V((s ? 1 : -1) * 0.74, 0.75, -0.15)]), RAMA[s]];
        return <Particula key={i} p={enRuta(rutaY, f)} color={YODO} r={0.035} />;
      })}
    </>
  );
};

// 4. esas hormonas viajan por tu sangre (dentro del vaso)
const T4: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const camZ = 6 - lt * 2.2;
  return (
    <>
      <Camara pos={[0.15 * Math.sin(lt * 1.3), 0.1, camZ]} mira={[0, 0, camZ - 4]} fov={62} />
      <ambientLight intensity={0.6} color="#ffb0a0" />
      <pointLight position={[0, 0, camZ - 1]} intensity={9} distance={8} color="#ffd0b0" />
      <pointLight position={[0, 0, camZ - 7]} intensity={14} distance={10} color={ORO} />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -20]}>
        <cylinderGeometry args={[1.3, 1.3, 64, 64, 80, true]} />
        <meshPhysicalMaterial color="#9a2030" roughness={0.5} clearcoat={0.6} side={THREE.BackSide} emissive="#4a0810" />
      </mesh>
      {Array.from({length: 26}).map((_, i) => {
        const z = camZ - 1.2 - ((azar(i) * 14 + lt * 1.5) % 14);
        const a = azar(i + 1) * Math.PI * 2;
        const r = 0.35 + azar(i + 2) * 0.6;
        return (
          <mesh key={i} geometry={geoGlobulo} position={[Math.cos(a) * r, Math.sin(a) * r, z]} rotation={[azar(i + 3) * 3 + lt * 0.5, azar(i + 4) * 3, lt * 0.3]} scale={0.22}>
            {matOrgano('#d0202e', {sheenColor: '#ff7070', emissive: '#300005'})}
          </mesh>
        );
      })}
      {Array.from({length: 40}).map((_, i) => {
        const z = camZ - 0.6 - ((azar(i + 20) * 14 + lt * 1.0) % 14);
        const a = azar(i + 21) * Math.PI * 2;
        const r = 0.2 + azar(i + 22) * 0.75;
        return <Particula key={'h' + i} p={V(Math.cos(a) * r, Math.sin(a) * r, z)} color={ORO} r={0.04 + 0.01 * u} />;
      })}
    </>
  );
};

// 5. le dicen a cada célula qué tan rápido trabajar
const T5: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const memb = useMemo(() => fresnelMat(new THREE.Color('#8ff0ff'), 2.0), []);
  const fase = lt * 3 + lt * lt * 2.2;
  const mitos = useMemo(() => Array.from({length: 9}).map((_, k) => ({p: V((azar(k + 40) - 0.5) * 2.0, (azar(k + 41) - 0.5) * 2.0, (azar(k + 42) - 0.5) * 1.4).clampLength(0.8, 1.15), r: [azar(k + 43) * 3, azar(k + 44) * 3, 0] as [number, number, number]})), []);
  return (
    <>
      <Camara pos={orbita(V(0, 0, 0), 0.4 - 0.8 * u, 6.2 - 1.0 * u, 0.4)} mira={[0, 0, 0]} />
      <Luces />
      <Polvo t={lt} />
      <mesh>
        <sphereGeometry args={[1.6, 64, 48]} />
        <meshPhysicalMaterial color="#5fb8c8" transparent opacity={0.18} roughness={0.2} depthWrite={false} />
      </mesh>
      <mesh material={memb}>
        <sphereGeometry args={[1.62, 64, 48]} />
      </mesh>
      <mesh scale={0.55}>
        <sphereGeometry args={[1, 64, 48]} />
        {matOrgano('#7a4ab8', {emissive: '#6a3c00', emissiveIntensity: 0.4 + 0.4 * Math.max(0, Math.sin(fase))})}
      </mesh>
      {mitos.map((m, k) => (
        <mesh key={k} position={m.p} rotation={m.r}>
          <capsuleGeometry args={[0.09, 0.3, 8, 16]} />
          {matOrgano('#e0703a', {emissive: ORO, emissiveIntensity: 0.15 + 0.9 * Math.max(0, Math.sin(fase + k))})}
        </mesh>
      ))}
      {Array.from({length: 20}).map((_, i) => {
        const f = (azar(i + 60) + lt * 0.5) % 1;
        const a = azar(i + 61) * Math.PI * 2;
        const b = (azar(i + 62) - 0.5) * 2;
        const r = 3.2 - 2.6 * f;
        return <Particula key={i} p={V(Math.cos(a) * r, b * r * 0.6, Math.sin(a) * r)} color={ORO} r={0.04} />;
      })}
    </>
  );
};

// tiroides puesta en el cuello del cuerpo entero
const EN_CUELLO: [number, number, number] = [0, 2.86, 0.1];

// 6. tu energía, tu temperatura y tu corazón
const T6: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const energia = ease(lt / 0.6);
  const calor = ease((lt - 1.25) / 0.5);
  const corazon = ease((lt - 2.2) / 0.4);
  const piel = new THREE.Color('#5fd8ea').lerp(new THREE.Color('#ff9a4a'), 0.75 * calor);
  return (
    <>
      <Camara pos={orbita(V(0, 1.9 + 0.25 * corazon, 0), -0.35 + 0.55 * u, 7.2 - 2.2 * corazon, 0.3)} mira={[0, 1.9 + 0.25 * corazon, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt * 1.2} pielColor={'#' + piel.getHexString()} sinGlandulas b={{cerebro: energia, corazon: corazon * 1.6, pulmones: 0.3 * energia, higado: 0.3 * energia}}>
        <group position={EN_CUELLO} scale={0.17}>
          <Tiroides3D brillo={2} emisI={0.7} />
        </group>
      </Cuerpo3D>
      {Array.from({length: 30}).map((_, i) => {
        const f = (azar(i) + lt * 0.35) % 1;
        return <Particula key={i} p={V((azar(i + 1) - 0.5) * 1.6, 0.6 + f * 3.2, (azar(i + 2) - 0.5) * 0.8)} color={calor > 0.5 ? '#ffb070' : ORO} r={0.022 * energia} />;
      })}
    </>
  );
};

// 7. si trabaja muy lento (la mariposa se apaga)
const T7: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const apaga = ease((lt - 0.2) / 1.2);
  return (
    <>
      <Camara pos={orbita(V(0, 0, 0), 0.25 - 0.15 * u, 4.6 - 0.6 * u, 0.3)} mira={[0, 0, 0]} />
      <Luces />
      <Polvo t={lt * 0.4} />
      <Cuello t={lt} piel={0.7 - 0.4 * apaga}>
        <Tiroides3D brillo={1.4 - 1.25 * apaga} color={'#' + new THREE.Color('#b8474f').lerp(new THREE.Color('#5a6a80'), apaga).getHexString()} emis="#1a2a50" emisI={0.3} tam={1 - 0.12 * apaga} />
      </Cuello>
      {Array.from({length: 5}).map((_, i) => (
        <Particula key={i} p={SALIDA[i % 2].getPointAt((i / 5 + lt * 0.12) % 1)} color="#a0b0c8" r={0.028} />
      ))}
    </>
  );
};

// 8. cansancio, frío y subes de peso
const T8: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const engorda = ease((lt - 0.7) / 0.9);
  return (
    <>
      <Camara pos={orbita(V(0, 1.6, 0), 0.3 - 0.3 * u, 7.0 - 0.6 * u, 0.2)} mira={[0, 1.6, 0]} />
      <Luces />
      <ambientLight intensity={0.4} color={FRIO} />
      <group scale={[1 + 0.1 * engorda, 1, 1 + 0.1 * engorda]}>
        <Cuerpo3D t={lt * 0.45} pielColor={FRIO} ancho={1 + 0.18 * engorda} sinGlandulas>
          <group position={EN_CUELLO} scale={0.17}>
            <Tiroides3D brillo={0.25} color="#5a6a80" emis="#1a2a50" emisI={0.3} />
          </group>
        </Cuerpo3D>
      </group>
      {/* frío: copitos cayendo */}
      {Array.from({length: 50}).map((_, i) => {
        const y = 4.5 - ((azar(i) * 5 + lt * 0.6) % 5);
        return <Particula key={i} p={V((azar(i + 1) - 0.5) * 3.2 + 0.1 * Math.sin(lt + i), y, (azar(i + 2) - 0.5) * 1.6)} color="#dff0ff" r={0.02} />;
      })}
    </>
  );
};

// 9. si trabaja muy rápido, tu corazón se acelera
const T9: React.FC<P> = ({lt, dur}) => {
  const baja = ease((lt - 1.1) / 0.9);
  const crece = ease(lt / 0.6);
  const camY = 2.88 - 0.75 * baja;
  return (
    <>
      <Camara pos={[0.55 + 0.2 * baja, camY + 0.12, 1.5 + 1.1 * baja]} mira={[0.03 * baja, camY, 0]} />
      <Luces />
      <Polvo t={lt * 1.5} />
      <Cuerpo3D t={lt * 2.4} sinGlandulas b={{corazon: baja * (1 + Math.max(0, Math.sin(lt * 21.6)))}}>
        <group position={EN_CUELLO} scale={0.17 * (1 + 0.35 * crece)}>
          <Tiroides3D brillo={2.4} color="#d8303a" emis="#8a1000" emisI={0.9 + 0.3 * Math.sin(lt * 12)} />
        </group>
        {Array.from({length: 24}).map((_, i) => {
          const f = (i / 24 + lt * 1.4) % 1;
          const a = (i * 2.39996) % (Math.PI * 2);
          const r = 0.06 + f * 0.5;
          return <Particula key={i} p={V(Math.cos(a) * r, 2.86 - f * 0.9 + Math.sin(a) * 0.1, 0.12 + Math.abs(Math.sin(a)) * 0.15)} color={ORO} r={0.012} />;
        })}
      </Cuerpo3D>
    </>
  );
};

// 10. bajas de peso y te pones nervioso
const T10: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const flaco = ease(lt / 0.8);
  const nervio = ease((lt - 0.8) / 0.4);
  const tiembla = 0.025 * nervio;
  return (
    <>
      <Camara pos={orbita(V(0, 2.0, 0), -0.3 + 0.5 * u, 6.6 - 1.0 * u, 0.3)} mira={[0, 2.0, 0]} />
      <Luces />
      <Polvo t={lt * 1.5} />
      <group rotation={[Math.sin(lt * 47) * tiembla, 0, Math.sin(lt * 39 + 1) * tiembla]} scale={[1 - 0.12 * flaco, 1, 1 - 0.12 * flaco]}>
        <Cuerpo3D t={lt * 2.4} ancho={1 - 0.15 * flaco} sinGlandulas b={{cerebro: 1.4 * nervio * (0.7 + 0.3 * Math.sin(lt * 18)), corazon: 0.8}}>
          <group position={EN_CUELLO} scale={0.2}>
            <Tiroides3D brillo={2.2} color="#d8303a" emis="#8a1000" emisI={0.9} />
          </group>
        </Cuerpo3D>
      </group>
      {nervio > 0 &&
        Array.from({length: 22}).map((_, i) => {
          const a = azar(i) * Math.PI * 2 + lt * (2 + azar(i + 1) * 3);
          const r = 0.6 + azar(i + 2) * 0.3;
          return <Particula key={i} p={V(Math.cos(a) * r, 3.55 + Math.sin(a * 1.7) * 0.35, Math.sin(a) * r)} color={ORO} r={0.018 * nervio} />;
        })}
    </>
  );
};

// 11. es mucho más común en las mujeres
const T11: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0, 2.1, 0), 0.5 - 0.8 * u, 7.4 - 2.4 * u, 0.4)} mira={[0, 2.1 + 0.5 * u, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt} mujer sinGlandulas pielColor="#f0a0d0">
        <group position={EN_CUELLO} scale={0.16}>
          <Tiroides3D brillo={2 + 0.6 * Math.sin(lt * 4)} emisI={0.8} />
        </group>
      </Cuerpo3D>
      {Array.from({length: 20}).map((_, i) => {
        const a = azar(i) * Math.PI * 2 + lt * 0.6;
        const r = 0.25 + azar(i + 1) * 0.2;
        return <Particula key={i} p={V(Math.cos(a) * r, 2.86 + (azar(i + 2) - 0.5) * 0.3, 0.1 + Math.sin(a) * r)} color={ORO} r={0.012} />;
      })}
    </>
  );
};

// 12. cierre: cuerpo con la tiroides dorada y túnel de energía
const T12: React.FC<P> = ({lt}) => {
  const entra = ease((lt - 1.2) / 1.6);
  const tunel = clamp((lt - 2.3) / 0.8);
  const camZ = 7.5 - 7.2 * entra;
  const camY = 2.0 + 0.86 * entra;
  return (
    <>
      <Camara pos={[0, camY, camZ]} mira={[0, 2.0 + 0.86 * entra, 0]} fov={40 + 25 * tunel} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt} sinGlandulas>
        <group position={EN_CUELLO} scale={0.17}>
          <Tiroides3D brillo={2.2 + 0.6 * Math.sin(lt * 5)} emisI={0.8} />
        </group>
      </Cuerpo3D>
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
  [0, T1, 'FORMA DE MARIPOSA'],
  [4.72, T2, 'TIROIDES'],
  [8.79, T3, 'YODO'],
  [11.63, T4, 'HORMONAS'],
  [13.75, T5, 'A CADA CÉLULA'],
  [16.48, T6, 'ENERGÍA · CALOR · CORAZÓN'],
  [20.1, T7, 'MUY LENTA'],
  [22.33, T8, 'CANSANCIO Y FRÍO'],
  [24.0, T9, 'MUY RÁPIDA'],
  [26.6, T10, 'NERVIOS'],
  [28.75, T11, 'MÁS EN MUJERES'],
  [31.36, T12, 'COMÉNTALO 👇'],
];

export const Tiroides: React.FC<{duracion: number}> = ({duracion}) => {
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
  const golpe = texto === 'MUY RÁPIDA' || texto === 'TIROIDES' ? 0.1 * Math.exp(-8 * lt) : 0;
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
