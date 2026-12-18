// Video 3D "trompa de Eustaquio": cabeza translúcida, oído medio, tímpano, cóclea y la trompa en dorado.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useFuente} from './Reel';
import {clamp, ease, azar} from './Plano';
import {Teclado} from './Anatomico';
import {Camara, Luces, fresnelMat, Polvo} from './Tres';

const W = 1080;
const H = 1920;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ORO = '#ffc44d';
const AIRE = '#8ff0ff';

// ---------- anatomía (cara mirando a +x, oído del lado de la cámara en +z) ----------
const TROMPA = new THREE.CatmullRomCurve3([V(-0.27, 0.02, 0.36), V(0.05, -0.12, 0.26), V(0.45, -0.28, 0.12), V(0.82, -0.36, 0.02)]);
const CANAL = new THREE.CatmullRomCurve3([V(-0.42, 0.12, 1.0), V(-0.36, 0.08, 0.78), V(-0.31, 0.05, 0.58)]);
const NARIZ = new THREE.CatmullRomCurve3([V(1.45, -0.08, 0.0), V(1.15, -0.2, 0.0), V(0.85, -0.34, 0.0)]);
const FARINGE = new THREE.CatmullRomCurve3([V(0.85, -0.34, 0.0), V(0.62, -1.0, 0.0), V(0.25, -1.9, 0.0)]);
const CENTRO = V(0.2, -0.12, 0.2);

const sub = (c: THREE.Curve<THREE.Vector3>, f: number) => {
  const n = Math.max(2, Math.round(40 * f));
  return new THREE.CatmullRomCurve3(Array.from({length: n + 1}).map((_, i) => c.getPointAt((i / n) * Math.max(0.02, f))));
};

const PERFIL = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(-0.2, -2.3);
  sh.lineTo(-0.25, -1.0);
  sh.quadraticCurveTo(-1.4, -0.6, -1.45, 0.4);
  sh.quadraticCurveTo(-1.35, 1.75, 0.0, 1.85);
  sh.quadraticCurveTo(1.15, 1.8, 1.25, 0.75);
  sh.lineTo(1.2, 0.45);
  sh.quadraticCurveTo(1.12, 0.32, 1.22, 0.25);
  sh.lineTo(1.62, -0.15);
  sh.lineTo(1.28, -0.35);
  sh.lineTo(1.34, -0.55);
  sh.lineTo(1.25, -0.68);
  sh.lineTo(1.31, -0.82);
  sh.quadraticCurveTo(1.32, -1.25, 0.9, -1.3);
  sh.quadraticCurveTo(0.5, -1.3, 0.42, -1.15);
  sh.lineTo(0.45, -2.3);
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: 1.3, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.3, bevelSegments: 8, curveSegments: 48});
  g.translate(0, 0, -0.65);
  g.computeVertexNormals();
  return g;
})();

const Cabeza: React.FC<{mandibula?: number; fuerza?: number}> = ({fuerza = 0.9}) => {
  const mat = useMemo(() => fresnelMat(new THREE.Color('#5fd8ea'), 2.0), []);
  mat.uniforms.uFuerza.value = fuerza;
  return (
    <group>
      <mesh geometry={PERFIL} material={mat} />
      <mesh geometry={PERFIL}>
        <meshBasicMaterial color="#2a8aa0" transparent opacity={0.06} depthWrite={false} />
      </mesh>
      {/* oreja */}
      <mesh position={[-0.45, 0.15, 1.0]} rotation={[0, 0, 0.2]} scale={[0.7, 1, 1]}>
        <torusGeometry args={[0.32, 0.06, 20, 60, Math.PI * 1.6]} />
        <meshPhysicalMaterial color="#f0a898" roughness={0.5} transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  );
};

const TuboM: React.FC<{curva: THREE.Curve<THREE.Vector3>; r: number; color: string; opacidad?: number; emisivo?: string}> = ({curva, r, color, opacidad = 1, emisivo = '#000000'}) => (
  <mesh>
    <tubeGeometry args={[curva, 60, r, 18, false]} />
    <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.6} transparent={opacidad < 1} opacity={opacidad} emissive={emisivo} depthWrite={opacidad >= 1} />
  </mesh>
);

// oído: canal, tímpano, cavidad media, cóclea; trompa con apertura y brillo
const Oido: React.FC<{t: number; apertura?: number; oro?: number; abombado?: number; dibujo?: number; moco?: number}> = ({t, apertura = 0.3, oro = 1, abombado = 0, dibujo = 1}) => {
  const coclea = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const a = (i / 80) * Math.PI * 5;
      const r = 0.11 * (1 - i / 100);
      pts.push(V(-0.12 + Math.cos(a) * r, 0.06 + Math.sin(a) * r, 0.3 - i * 0.0012));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  const rT = 0.018 + 0.05 * apertura;
  const curva = dibujo < 1 ? sub(TROMPA, dibujo) : TROMPA;
  const glow = useMemo(() => fresnelMat(new THREE.Color(ORO), 1.6), []);
  glow.uniforms.uFuerza.value = oro * (0.8 + 0.4 * Math.sin(t * 5));
  return (
    <group>
      <TuboM curva={CANAL} r={0.07} color="#d98a7a" opacidad={0.4} />
      {/* tímpano */}
      <mesh position={[-0.31, 0.05, 0.56 + 0.04 * abombado]} scale={[0.14, 0.14, 0.012 + 0.035 * Math.abs(abombado)]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshPhysicalMaterial color={abombado > 0.3 ? '#ff4a4a' : '#f2b8a8'} emissive={abombado > 0.3 ? '#600000' : '#000'} roughness={0.3} clearcoat={1} transparent opacity={0.9} />
      </mesh>
      {/* cavidad del oído medio */}
      <mesh position={[-0.28, 0.04, 0.42]}>
        <sphereGeometry args={[0.13, 32, 24]} />
        <meshBasicMaterial color="#ffd9c0" transparent opacity={0.15} depthWrite={false} />
      </mesh>
      <mesh>
        <tubeGeometry args={[coclea, 200, 0.03, 12, false]} />
        <meshPhysicalMaterial color="#f3e6c8" roughness={0.4} clearcoat={0.6} />
      </mesh>
      <TuboM curva={NARIZ} r={0.13} color="#ff9a9a" opacidad={0.25} />
      <TuboM curva={FARINGE} r={0.16} color="#ff9a9a" opacidad={0.25} />
      {/* la trompa */}
      <mesh>
        <tubeGeometry args={[curva, 60, rT, 18, false]} />
        <meshPhysicalMaterial color={apertura > 0.5 ? '#ffcf5a' : '#c99a4a'} emissive={apertura > 0.5 ? '#6a4200' : '#2a1800'} roughness={0.3} clearcoat={0.8} />
      </mesh>
      <mesh material={glow}>
        <tubeGeometry args={[curva, 60, rT * 2.2, 18, false]} />
      </mesh>
    </group>
  );
};

export const Particula: React.FC<{p: THREE.Vector3; color?: string; r?: number}> = ({p, color = AIRE, r = 0.022}) => (
  <group position={p}>
    <mesh>
      <sphereGeometry args={[r, 10, 10]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
    <mesh>
      <sphereGeometry args={[r * 2.4, 10, 10]} />
      <meshBasicMaterial color={color} transparent opacity={0.15} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>
);

// cámara orbitando alrededor de un punto
const orbita = (centro: THREE.Vector3, ang: number, dist: number, alto = 0.3): [number, number, number] => [centro.x + Math.sin(ang) * dist, centro.y + alto, centro.z + Math.cos(ang) * dist];
const arr = (v: THREE.Vector3): [number, number, number] => [v.x, v.y, v.z];
const OIDO = V(-0.25, 0.04, 0.45);

type P = {lt: number; dur: number};

// 1. un tubo que conecta oídos con nariz
const T1: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0.2, -0.1, 0.2), -0.3 + 0.35 * u, 9.5 - 2.5 * u, 0.3)} mira={[0.2, -0.1, 0.2]} />
      <Luces />
      <Polvo t={lt} />
      <Cabeza />
      <Oido t={lt} dibujo={ease((lt - 0.4) / 1.6)} apertura={0.5} />
    </>
  );
};

// 2. trompa de Eustaquio, 3,5 cm
const T2: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const regla = ease((lt - 1.6) / 1.2);
  const desde = TROMPA.getPointAt(0).clone().add(V(0, 0.22, 0.1));
  const hasta = TROMPA.getPointAt(1).clone().add(V(0, 0.22, 0.1));
  const fin = desde.clone().lerp(hasta, regla);
  return (
    <>
      <Camara pos={orbita(V(0.28, -0.15, 0.2), 0.1 - 0.2 * u, 3.6 - 0.6 * u, 0.25)} mira={[0.28, -0.15, 0.2]} />
      <Luces />
      <Polvo t={lt} />
      <Cabeza fuerza={0.5} />
      <Oido t={lt} apertura={0.6} oro={1.4} />
      {regla > 0 && (
        <>
          <mesh>
            <tubeGeometry args={[new THREE.LineCurve3(desde, fin), 4, 0.008, 8, false]} />
            <meshBasicMaterial color="white" toneMapped={false} />
          </mesh>
          <mesh position={desde}>
            <sphereGeometry args={[0.025, 12, 12]} />
            <meshBasicMaterial color="white" toneMapped={false} />
          </mesh>
          <mesh position={fin}>
            <sphereGeometry args={[0.025, 12, 12]} />
            <meshBasicMaterial color="white" toneMapped={false} />
          </mesh>
        </>
      )}
    </>
  );
};

// 3. normalmente está cerrada
const T3: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0.0, -0.05, 0.3), 0.35 - 0.25 * u, 2.9 - 0.4 * u, 0.2)} mira={[0.0, -0.05, 0.3]} />
      <Luces />
      <Polvo t={lt} />
      <Cabeza fuerza={0.45} />
      <Oido t={lt} apertura={0.6 * (1 - ease(lt / 0.6))} oro={0.25} />
    </>
  );
};

// 4. en el avión, el aire de afuera cambia de presión
const T4: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const expande = ease((lt - 1.4) / 1.6);
  return (
    <>
      <Camara pos={orbita(V(-0.4, 0.2, 0.6), -0.15 + 0.25 * u, 6.6 + 0.8 * u, 0.3)} mira={[-0.4, 0.2, 0.6]} />
      <Luces />
      <Cabeza />
      <Oido t={lt} apertura={0} oro={0.3} />
      {Array.from({length: 70}).map((_, i) => {
        const d = V(azar(i) - 0.6, azar(i + 1) - 0.5, azar(i + 2) * 0.8 + 0.2).normalize();
        const r = 1.2 + azar(i + 3) * 1.4;
        const vib = 0.06 * Math.sin(lt * (6 + 10 * expande) + i);
        const p = V(-0.42, 0.12, 1.0).add(d.multiplyScalar(r * (1 + 0.7 * expande) + vib));
        return <Particula key={i} p={p} r={0.03} />;
      })}
    </>
  );
};

// 5. empuja el tímpano: oído tapado
const T5: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const bomba = ease((lt - 0.2) / 0.8);
  return (
    <>
      <Camara pos={orbita(V(-0.33, 0.07, 0.62), 0.35 - 0.2 * u, 2.1 - 0.4 * u, 0.15)} mira={[-0.33, 0.07, 0.6]} />
      <Luces />
      <Cabeza fuerza={0.35} />
      <Oido t={lt} apertura={0} oro={0.2} abombado={bomba * (1 + 0.08 * Math.sin(lt * 9))} />
      {/* ondas de sonido que llegan apagadas */}
      {[0, 1, 2].map((k) => {
        const f = (lt * 0.7 + k / 3) % 1;
        const p = CANAL.getPointAt(f);
        return (
          <mesh key={k} position={p}>
            <torusGeometry args={[0.1 + 0.05 * (1 - f), 0.008, 8, 40]} />
            <meshBasicMaterial color="#9fe8ff" transparent opacity={0.6 * (1 - f) * (1 - 0.6 * bomba)} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
};

// 6. al tragar o bostezar se abre
const T6: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const abre = ease((lt - 0.9) / 0.4);
  return (
    <>
      <Camara pos={orbita(V(0.4, -0.35, 0.15), 0.15 - 0.3 * u, 3.8 - 0.6 * u, 0.2)} mira={[0.4, -0.35, 0.15]} />
      <Luces />
      <Polvo t={lt} />
      <Cabeza fuerza={0.5} mandibula={Math.sin(clamp(lt / 1.2) * Math.PI)} />
      <Oido t={lt} apertura={abre} oro={0.3 + 1.4 * abre} abombado={1 - 0.2 * abre} />
    </>
  );
};

// 7. el aire pasa, se iguala la presión: ¡pop!
const T7: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const pop = ease((lt - 2.1) / 0.25);
  return (
    <>
      <Camara pos={orbita(V(0.05, -0.1, 0.3), 0.2 - 0.25 * u, 2.9 - 0.5 * u, 0.2)} mira={[0.05, -0.1, 0.3]} />
      <Luces />
      <Cabeza fuerza={0.4} />
      <Oido t={lt} apertura={1} oro={1.4} abombado={1 - pop} />
      {Array.from({length: 14}).map((_, i) => {
        const f = 1 - ((i / 14 + lt * 0.55) % 1);
        return <Particula key={i} p={TROMPA.getPointAt(f)} />;
      })}
      {pop > 0 && pop < 1 && (
        <mesh position={[-0.31, 0.05, 0.6]}>
          <sphereGeometry args={[0.1 + 0.5 * pop, 24, 16]} />
          <meshBasicMaterial color="#fff2c0" transparent opacity={0.5 * (1 - pop)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </>
  );
};

// 8. masticar chicle
const T8: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const mast = Math.abs(Math.sin(lt * 5));
  return (
    <>
      <Camara pos={orbita(V(0.3, -0.3, 0.1), -0.2 + 0.3 * u, 8.0 - 1.0 * u, 0.2)} mira={[0.3, -0.3, 0.1]} />
      <Luces />
      <Polvo t={lt} />
      <Cabeza mandibula={mast} />
      <Oido t={lt} apertura={mast} oro={0.4 + mast} />
    </>
  );
};

// 9. la gripe: el moco la tapa
const T9: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const llena = ease((lt - 0.3) / 1.8);
  return (
    <>
      <Camara pos={orbita(V(0.35, -0.2, 0.15), 0.25 - 0.25 * u, 3.3 - 0.5 * u, 0.2)} mira={[0.35, -0.2, 0.15]} />
      <Luces />
      <Cabeza fuerza={0.45} />
      <Oido t={lt} apertura={0.4} oro={0.3} abombado={0.5 * llena} />
      {Array.from({length: 26}).map((_, i) => {
        const f = 1 - llena * (i / 26);
        const p = TROMPA.getPointAt(clamp(f)).add(V(Math.sin(i * 3) * 0.015, Math.cos(i * 2) * 0.015, 0));
        return (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.045 + 0.02 * azar(i), 14, 12]} />
            <meshPhysicalMaterial color="#9bd84a" roughness={0.2} clearcoat={1} transparent opacity={0.85} />
          </mesh>
        );
      })}
      {/* el aire rebota */}
      {Array.from({length: 8}).map((_, i) => {
        const f = 1 - 0.25 * Math.abs(Math.sin(lt * 4 + i));
        return <Particula key={'a' + i} p={TROMPA.getPointAt(f).add(V(0.08, -0.05 * i * 0.2, 0))} />;
      })}
    </>
  );
};

// 10. en los niños es más corta y más plana
const T10: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const adulto = useMemo(() => new THREE.CatmullRomCurve3([V(-1.3, 0.9, 0), V(-0.6, 0.35, 0), V(0.3, -0.25, 0)]), []);
  const nino = useMemo(() => new THREE.CatmullRomCurve3([V(-1.0, -1.0, 0), V(-0.45, -1.05, 0), V(0.05, -1.12, 0)]), []);
  const aparece = ease((lt - 1.4) / 0.6);
  return (
    <>
      <Camara pos={[-0.55, -0.1, 6.0 - 0.6 * u]} mira={[-0.55, -0.1, 0]} />
      <Luces />
      <Polvo t={lt} />
      <TuboM curva={adulto} r={0.07} color="#ffcf5a" emisivo="#3a2400" />
      <mesh position={[-1.3, 0.9, 0]}>
        <sphereGeometry args={[0.16, 24, 16]} />
        <meshPhysicalMaterial color="#f2b8a8" roughness={0.4} />
      </mesh>
      <group scale={aparece}>
        <TuboM curva={nino} r={0.07} color="#7fd0ff" emisivo="#002a40" />
        <mesh position={[-1.0, -1.0, 0]}>
          <sphereGeometry args={[0.16, 24, 16]} />
          <meshPhysicalMaterial color="#f2b8a8" roughness={0.4} />
        </mesh>
      </group>
      {aparece > 0.5 &&
        Array.from({length: 8}).map((_, i) => {
          const f = 1 - ((i / 8 + lt * 0.6) % 1);
          return <Particula key={i} p={nino.getPointAt(f)} color="#ff5a6a" r={0.03} />;
        })}
    </>
  );
};

// 11. compártelo
const T11: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0.2, -0.1, 0.2), 0.25 - 0.4 * u, 8.5 - 1.5 * u, 0.3)} mira={[0.2, -0.1, 0.2]} />
      <Luces />
      <Polvo t={lt} />
      <Cabeza />
      <Oido t={lt} apertura={0.5 + 0.5 * Math.abs(Math.sin(lt * 3))} oro={1.5} />
      {Array.from({length: 10}).map((_, i) => (
        <Particula key={i} p={TROMPA.getPointAt((i / 10 + lt * 0.4) % 1)} />
      ))}
    </>
  );
};

// 12. cierre: cuerpo translúcido, cabeza dorada, túnel de energía
const T12: React.FC<P> = ({lt, dur}) => {
  const mat = useMemo(() => fresnelMat(new THREE.Color('#5fd8ea'), 2.2), []);
  const oro = useMemo(() => fresnelMat(new THREE.Color(ORO), 1.8), []);
  oro.uniforms.uFuerza.value = 1.3 + 0.5 * Math.sin(lt * 5);
  const entra = ease((lt - 1.6) / 1.3);
  const tunel = clamp((lt - 2.4) / 0.8);
  const camZ = 9 - 7.6 * entra;
  const camY = 0.6 + 2.6 * entra;
  return (
    <>
      <Camara pos={[0, camY, camZ]} mira={[0, 0.6 + 2.8 * entra, 0]} fov={40 + 25 * tunel} />
      <Luces />
      <Polvo t={lt} />
      <group position={[0, -0.6, 0]}>
        <mesh position={[0, 3.5, 0]} material={oro}>
          <sphereGeometry args={[0.45, 48, 36]} />
        </mesh>
        <mesh position={[0, 3.5, 0]} scale={0.98}>
          <sphereGeometry args={[0.45, 24, 18]} />
          <meshBasicMaterial color={ORO} transparent opacity={0.12} depthWrite={false} />
        </mesh>
        <mesh position={[0, 2.95, 0]} material={mat}>
          <cylinderGeometry args={[0.16, 0.18, 0.4, 24, 1, true]} />
        </mesh>
        <mesh position={[0, 1.85, 0]} scale={[1, 1.3, 0.55]} material={mat}>
          <sphereGeometry args={[0.75, 48, 36]} />
        </mesh>
        {[-1, 1].map((s) => (
          <React.Fragment key={s}>
            <mesh position={[s * 0.95, 1.6, 0]} rotation={[0, 0, s * 0.12]} material={mat}>
              <capsuleGeometry args={[0.13, 1.5, 8, 16]} />
            </mesh>
            <mesh position={[s * 0.35, -0.3, 0]} material={mat}>
              <capsuleGeometry args={[0.19, 1.9, 8, 16]} />
            </mesh>
          </React.Fragment>
        ))}
      </group>
      {/* túnel de energía */}
      {tunel > 0 &&
        Array.from({length: 140}).map((_, i) => {
          const a = azar(i) * Math.PI * 2;
          const z = ((azar(i + 5) * 10 + lt * 9) % 10) - 9;
          const r = 0.5 + azar(i + 9) * 0.6;
          return <Particula key={i} p={V(Math.cos(a) * r, camY + Math.sin(a) * r, camZ + z)} color={i % 3 ? ORO : '#ff9a3a'} r={0.02} />;
        })}
    </>
  );
};

const TOMAS: Array<[number, React.FC<P>, string]> = [
  [0, T1, 'OÍDO + NARIZ'],
  [3.35, T2, '3,5 CM'],
  [7.65, T3, 'CERRADA'],
  [9.45, T4, 'CAMBIA LA PRESIÓN'],
  [12.85, T5, 'OÍDO TAPADO'],
  [16.35, T6, 'TRAGA O BOSTEZA'],
  [19.4, T7, '¡POP!'],
  [22.85, T8, 'MASTICA CHICLE'],
  [25.7, T9, 'GRIPE = TAPADO'],
  [29.45, T10, 'EN LOS NIÑOS'],
  [33.45, T11, 'COMPÁRTELO'],
  [35.6, T12, 'COMÉNTALO 👇'],
];

export const Trompa: React.FC<{duracion: number}> = ({duracion}) => {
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
  const golpe = texto === '¡POP!' && lt > 2.1 ? 0.1 * Math.exp(-8 * (lt - 2.1)) : 0;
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
