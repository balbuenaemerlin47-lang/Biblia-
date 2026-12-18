// Prueba 3D hecha con código (three.js): riñones con volumen, luz real, brillo dorado,
// partículas que fluyen, cámara que se mueve en 3D y zoom borroso entre tomas.
import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {useFuente} from './Reel';
import {clamp, ease, azar} from './Plano';
import {Teclado} from './Anatomico';

const W = 1080;
const H = 1920;
const ORO = new THREE.Color('#ffc44d');

// ---------- geometrías ----------
const geoRinon = (() => {
  const g = new THREE.SphereGeometry(1, 160, 120);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let {x, y, z} = v;
    x *= 0.62;
    y *= 1.0;
    z *= 0.42;
    // hendidura del hilio (lado -x)
    const hendir = Math.exp(-(y * y) / 0.12) * clamp(-x / 0.62);
    x += 0.38 * hendir;
    // forma de frijol: los polos un poco hacia adentro
    x -= 0.08 * y * y;
    // relieve suave
    const r = 1 + 0.012 * Math.sin(x * 19 + y * 7) * Math.sin(y * 15 + z * 11);
    p.setXYZ(i, x * r, y * r, z * r);
  }
  g.computeVertexNormals();
  return g;
})();

export const fresnelMat = (color: THREE.Color, potencia = 2.4) =>
  new THREE.ShaderMaterial({
    uniforms: {uColor: {value: color}, uFuerza: {value: 1}},
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uFuerza; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), ${potencia.toFixed(1)}); gl_FragColor = vec4(uColor*f*uFuerza, f*uFuerza); }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

export const Camara: React.FC<{pos: [number, number, number]; mira: [number, number, number]; fov?: number}> = ({pos, mira, fov = 40}) => {
  const {camera} = useThree();
  useLayoutEffect(() => {
    camera.position.set(...pos);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.lookAt(...mira);
    camera.updateProjectionMatrix();
  });
  return null;
};

export const Luces: React.FC = () => (
  <>
    <ambientLight intensity={0.35} color="#9fd6e0" />
    <directionalLight position={[3, 5, 6]} intensity={2.2} color="#fff1e6" />
    <directionalLight position={[-4, 2, -5]} intensity={3.0} color="#4fd0e6" />
    <pointLight position={[0, -1, 4]} intensity={6} distance={10} color="#ffb84d" />
  </>
);

// riñón 3D (abierto = cortado por la mitad, se ve por dentro)
export const Rinon3D: React.FC<{pos: [number, number, number]; rotY: number; brillo: number; escala?: number; abierto?: boolean; t: number}> = ({pos, rotY, brillo, escala = 1, abierto, t}) => {
  const fres = useMemo(() => fresnelMat(ORO.clone()), []);
  fres.uniforms.uFuerza.value = brillo;
  const corte = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.0)], []);
  return (
    <group position={pos} rotation={[0.15, rotY, 0.12]} scale={escala}>
      <mesh geometry={geoRinon}>
        <meshPhysicalMaterial color="#a82a35" roughness={0.42} clearcoat={0.7} clearcoatRoughness={0.25} sheen={1} sheenColor="#ff8f80" clippingPlanes={abierto ? corte : []} side={THREE.FrontSide} />
      </mesh>
      {abierto && (
        <>
          <mesh geometry={geoRinon} scale={0.985}>
            <meshStandardMaterial color="#a83440" roughness={0.7} clippingPlanes={corte} side={THREE.BackSide} />
          </mesh>
          {/* pirámides de la médula */}
          {[-0.62, -0.31, 0, 0.31, 0.62].map((y, k) => (
            <mesh key={k} position={[0.18, y * 0.95, 0]} rotation={[0, 0, Math.PI / 2 + y * 0.6]}>
              <coneGeometry args={[0.16, 0.42, 40]} />
              <meshStandardMaterial color="#5a0f18" roughness={0.5} emissive="#3a0008" clippingPlanes={corte} side={THREE.DoubleSide} />
            </mesh>
          ))}
          {/* pelvis renal */}
          <mesh position={[-0.12, 0, 0]} scale={[0.22, 0.45, 0.2]}>
            <sphereGeometry args={[1, 48, 32]} />
            <meshStandardMaterial color="#e6c06a" roughness={0.5} clippingPlanes={corte} />
          </mesh>
        </>
      )}
      <mesh geometry={geoRinon} scale={1.04} material={fres} />
      {/* uréter */}
      <mesh>
        <tubeGeometry args={[new THREE.CatmullRomCurve3([new THREE.Vector3(-0.25, -0.15, 0), new THREE.Vector3(-0.42, -0.6, 0.05), new THREE.Vector3(-0.5, -1.6, 0.1)]), 40, 0.06, 16, false]} />
        <meshPhysicalMaterial color="#e8c46a" roughness={0.4} clearcoat={0.5} />
      </mesh>
    </group>
  );
};

export const Tubo: React.FC<{curva: THREE.Curve<THREE.Vector3>; r: number; color: string}> = ({curva, r, color}) => (
  <mesh>
    <tubeGeometry args={[curva, 80, r, 20, false]} />
    <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.6} />
  </mesh>
);

export const Chispas: React.FC<{curva: THREE.Curve<THREE.Vector3>; t: number; n?: number; color?: string; vel?: number; r?: number}> = ({curva, t, n = 14, color = '#ffd9a0', vel = 0.35, r = 0.035}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const u = (i / n + t * vel) % 1;
      const p = curva.getPointAt(u);
      return (
        <group key={i} position={p}>
          <mesh>
            <sphereGeometry args={[r, 12, 12]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[r * 2.2, 12, 12]} />
            <meshBasicMaterial color={color} transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      );
    })}
  </>
);

export const Polvo: React.FC<{t: number}> = ({t}) => (
  <>
    {Array.from({length: 60}).map((_, i) => (
      <mesh key={i} position={[(azar(i) - 0.5) * 12, ((azar(i + 9) * 12 + t * 0.25 * (0.5 + azar(i + 4))) % 12) - 6, -3 - azar(i + 2) * 6]}>
        <sphereGeometry args={[0.015 + azar(i + 1) * 0.025, 8, 8]} />
        <meshBasicMaterial color="#9fe8ff" transparent opacity={0.5} toneMapped={false} />
      </mesh>
    ))}
  </>
);

// ---------- toma 1: columna, vasos y los dos riñones dorados; la cámara gira y se acerca ----------
const T1: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const ang = -0.5 + 0.7 * u;
  const dist = 9.0 - 2.2 * u;
  const aorta = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-0.18, 3, 0.55), new THREE.Vector3(-0.16, 0, 0.6), new THREE.Vector3(-0.2, -3, 0.55)]), []);
  const cava = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0.28, 3, 0.5), new THREE.Vector3(0.3, 0, 0.55), new THREE.Vector3(0.3, -3, 0.5)]), []);
  const renIzq = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-0.18, 0.15, 0.6), new THREE.Vector3(-0.45, 0.12, 0.45), new THREE.Vector3(-0.72, 0.06, 0.25)]), []);
  const renDer = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-0.16, 0.15, 0.6), new THREE.Vector3(0.4, 0.18, 0.5), new THREE.Vector3(0.72, 0.1, 0.25)]), []);
  const brillo = 1.3 + 0.7 * Math.sin(lt * 4);
  return (
    <>
      <Camara pos={[Math.sin(ang) * dist, 0.6, Math.cos(ang) * dist]} mira={[0, 0, 0]} />
      <Luces />
      <Polvo t={lt} />
      {/* columna */}
      {Array.from({length: 12}).map((_, k) => (
        <mesh key={k} position={[0, 2.9 - k * 0.52, -0.15]}>
          <cylinderGeometry args={[0.2, 0.22, 0.36, 32]} />
          <meshStandardMaterial color="#e9e2d0" roughness={0.6} />
        </mesh>
      ))}
      <Tubo curva={aorta} r={0.075} color="#c8202f" />
      <Tubo curva={cava} r={0.085} color="#3550b0" />
      <Tubo curva={renIzq} r={0.04} color="#c8202f" />
      <Tubo curva={renDer} r={0.04} color="#c8202f" />
      <Chispas curva={aorta} t={lt} n={12} color="#ff8a8a" vel={0.4} />
      <Chispas curva={renIzq} t={lt} n={5} vel={0.8} />
      <Chispas curva={renDer} t={lt} n={5} vel={0.8} />
      <Rinon3D pos={[-1.0, 0.0, 0.2]} rotY={Math.PI} brillo={brillo} escala={0.62} t={lt} />
      <Rinon3D pos={[1.0, 0.05, 0.2]} rotY={0} brillo={brillo} escala={0.62} t={lt} />
    </>
  );
};

// ---------- toma 2: un riñón abierto por dentro, gira despacio ----------
const T2: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const arteria = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-2.6, 0.5, 0.2), new THREE.Vector3(-1.4, 0.3, 0.1), new THREE.Vector3(-0.4, 0.15, 0.0)]), []);
  const ramas = useMemo(
    () => [-0.6, -0.3, 0, 0.3, 0.6].map((y) => new THREE.CatmullRomCurve3([new THREE.Vector3(-0.4, 0.15, 0.0), new THREE.Vector3(-0.05, y * 0.6, -0.05), new THREE.Vector3(0.38, y * 1.05, -0.05)])),
    [],
  );
  return (
    <>
      <Camara pos={[0.3 + 0.4 * u, 0.2, 5.6 - 1.5 * u]} mira={[0, 0, 0]} />
      <Luces />
      <Polvo t={lt} />
      <group rotation={[0, -0.35 + 0.25 * u, 0]}>
        <Rinon3D pos={[0, 0, 0]} rotY={0} brillo={0.6 + 0.3 * Math.sin(lt * 4)} escala={1.25} abierto t={lt} />
        <group scale={1.25}>
          <Tubo curva={arteria} r={0.07} color="#c8202f" />
          <Chispas curva={arteria} t={lt} n={10} color="#ff9a9a" vel={0.6} r={0.03} />
          {ramas.map((c, k) => (
            <React.Fragment key={k}>
              <Tubo curva={c} r={0.018} color="#ff4a5a" />
              <Chispas curva={c} t={lt + k * 0.2} n={3} color="#ffd36b" vel={0.7} r={0.022} />
            </React.Fragment>
          ))}
        </group>
      </group>
    </>
  );
};

// ---------- toma 3: un filtro (glomérulo) en 3D; el agua sale, la sangre se queda ----------
const T3: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const ovillo = useMemo(() => {
    const pts: THREE.Vector3[] = [new THREE.Vector3(-0.25, 1.8, 0)];
    for (let i = 0; i < 34; i++) {
      const a = i * 2.1;
      const b = i * 1.3;
      const r = 0.45 + 0.25 * azar(i);
      pts.push(new THREE.Vector3(Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r * 0.9, Math.sin(a) * Math.sin(b) * r));
    }
    pts.push(new THREE.Vector3(0.25, 1.8, 0));
    return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  }, []);
  const tubulo = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(1.0, -0.4, 0), new THREE.Vector3(1.6, -0.6, 0.1), new THREE.Vector3(2.6, -0.4, 0.2), new THREE.Vector3(3.4, -0.9, 0.2)]), []);
  const capsula = useMemo(() => fresnelMat(new THREE.Color('#ffd98a'), 1.8), []);
  capsula.uniforms.uFuerza.value = 0.9;
  return (
    <>
      <Camara pos={[Math.sin(0.4 * u - 0.2) * (6.2 - 1.2 * u), 0.3, Math.cos(0.4 * u - 0.2) * (6.2 - 1.2 * u)]} mira={[0.2, 0, 0]} />
      <Luces />
      <Polvo t={lt} />
      <mesh>
        <tubeGeometry args={[ovillo, 600, 0.065, 20, false]} />
        <meshPhysicalMaterial color="#c3202f" roughness={0.35} clearcoat={0.8} sheen={1} sheenColor="#ff9a9a" />
      </mesh>
      {/* glóbulos rojos que recorren el ovillo */}
      {Array.from({length: 16}).map((_, i) => {
        const p = ovillo.getPointAt((i / 16 + lt * 0.12) % 1);
        return (
          <mesh key={i} position={p} scale={[1, 0.45, 1]}>
            <sphereGeometry args={[0.07, 16, 12]} />
            <meshStandardMaterial color="#ff4050" emissive="#600010" roughness={0.4} />
          </mesh>
        );
      })}
      {/* cápsula translúcida */}
      <mesh material={capsula}>
        <sphereGeometry args={[1.05, 64, 48]} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.05, 64, 48]} />
        <meshBasicMaterial color="#ffe0a0" transparent opacity={0.06} depthWrite={false} />
      </mesh>
      <Tubo curva={tubulo} r={0.16} color="#e6c06a" />
      {/* agua: chispas azules que salen del ovillo hacia el túbulo */}
      {Array.from({length: 26}).map((_, i) => {
        const k = (azar(i) + lt * 0.45) % 1;
        const dir = new THREE.Vector3(azar(i + 1) - 0.3, azar(i + 2) - 0.6, azar(i + 3) - 0.5).normalize();
        const p = k < 0.5 ? dir.multiplyScalar(0.3 + k * 1.4) : tubulo.getPointAt((k - 0.5) * 2);
        return (
          <group key={i} position={p}>
            <mesh>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshBasicMaterial color="#8ff0ff" toneMapped={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshBasicMaterial color="#4fd8ff" transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

const TOMAS: Array<[number, React.FC<{lt: number; dur: number}>, string]> = [
  [0, T1, 'FILTRAN 180 LITROS'],
  [3.6, T2, 'UN MILLÓN DE FILTROS'],
  [7.2, T3, 'EL AGUA PASA'],
];

export const Tres: React.FC<{duracion: number}> = ({duracion}) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  while (i + 1 < TOMAS.length && TOMAS[i + 1][0] <= t) i++;
  const [t0, Comp, texto] = TOMAS[i];
  const dur = (TOMAS[i + 1]?.[0] ?? duracion) - t0;
  const lt = t - t0;
  // zoom borroso entre tomas
  const entra = i > 0 ? 1 - ease(lt / 0.35) : 0;
  const sale = i < TOMAS.length - 1 ? ease((lt - (dur - 0.3)) / 0.3) : 0;
  const blur = 14 * entra + 22 * sale;
  const z = (1 - 0.2 * entra) * (1 + 0.9 * sale);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #1d4a55 0%, #0d2a33 55%, #05141a 100%)'}}>
      <AbsoluteFill style={{transform: `scale(${z})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
        <ThreeCanvas width={W} height={H} gl={{localClippingEnabled: true, antialias: true, alpha: true} as never} onCreated={({gl}) => (gl.localClippingEnabled = true)}>
          <Comp lt={lt} dur={dur} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)'}} />
      <Teclado texto={texto} lt={lt - 0.15} />
    </AbsoluteFill>
  );
};
