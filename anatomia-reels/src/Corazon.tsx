// Video 3D "corazón": cien mil latidos al día, cuatro cámaras, chispa eléctrica, coronarias e infarto.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {useFuente} from './Reel';
import {clamp, ease, azar} from './Plano';
import {Teclado} from './Anatomico';
import {Camara, Luces, fresnelMat, Polvo, Tubo} from './Tres';
import {Particula} from './Trompa';
import {Cuerpo3D, geoPulmon, matOrgano} from './Suprarrenales';

const W = 1080;
const H = 1920;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ORO = '#ffc44d';
const AZUL = '#5f8cff';
const ROJO = '#ff4a4a';
const GIRO = 0.4; // el corazón apunta abajo y a su izquierda

// latido "lub-dub": 0..1
const latido = (t: number, ritmo: number) => {
  const p = (t * ritmo) % 1;
  return Math.exp(-(((p - 0.06) / 0.05) ** 2)) + 0.55 * Math.exp(-(((p - 0.24) / 0.05) ** 2));
};

// misma deformación que el corazón (esfera → corazón), para poner cosas sobre su superficie
const deformaCorazon = (v: THREE.Vector3) => {
  const abajo = clamp(-v.y);
  v.x *= 1 - 0.45 * abajo;
  v.z *= 0.85 * (1 - 0.35 * abajo);
  if (v.y < 0) v.y *= 1.35;
  v.x += 0.12 * Math.max(0, v.y) * Math.sign(v.x);
  const r = 1 + 0.02 * Math.sin(v.x * 9 + v.y * 5) * Math.sin(v.y * 7);
  v.multiplyScalar(r);
  return v;
};
const geoDe = (g: THREE.BufferGeometry, extra = 1) => {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    deformaCorazon(v).multiplyScalar(extra);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
const geoCorazon = geoDe(new THREE.SphereGeometry(1, 128, 96));
// zona que se infarta (cara frontal, a la izquierda de la descendente anterior, abajo)
const PARCHE = deformaCorazon(V(0.45, -0.5, 0.75).normalize()).multiplyScalar(0.9);

// curva sobre la superficie a partir de direcciones
const superficie = (dirs: THREE.Vector3[], extra = 1.03) => {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k < dirs.length - 1; k++) {
    for (let j = 0; j < 8; j++) {
      const d = dirs[k].clone().normalize().lerp(dirs[k + 1].clone().normalize(), j / 8).normalize();
      pts.push(deformaCorazon(d).multiplyScalar(extra));
    }
  }
  pts.push(deformaCorazon(dirs[dirs.length - 1].clone().normalize()).multiplyScalar(extra));
  return new THREE.CatmullRomCurve3(pts);
};
const DESCENDENTE = superficie([V(0.15, 0.65, 0.75), V(0.2, 0.1, 1), V(0.18, -0.5, 0.85), V(0.05, -0.97, 0.25)]);
const CORONARIAS = [
  DESCENDENTE,
  superficie([V(-0.15, 0.55, 0.85), V(-0.7, 0.3, 0.65), V(-0.95, 0.05, 0.1), V(-0.6, -0.2, -0.75)]),
  superficie([V(0.3, 0.55, 0.8), V(0.85, 0.35, 0.35), V(0.75, 0.15, -0.6)]),
  superficie([V(0.2, 0.2, 1), V(0.55, -0.1, 0.8), V(0.6, -0.5, 0.55)], 1.025),
  superficie([V(0.19, -0.2, 0.95), V(0.45, -0.45, 0.75), V(0.4, -0.8, 0.45)], 1.025),
  superficie([V(-0.75, 0.25, 0.6), V(-0.6, -0.35, 0.75), V(-0.3, -0.75, 0.55)], 1.025),
];
const TAPON = 0.42; // dónde se tapa la descendente
const NODO = V(-0.6, 0.75, 0.35);
const NERVIOS = [V(-0.75, -0.55, 0.4), V(-0.15, -0.6, 0.85), V(0.05, -0.97, 0.25), V(0.55, -0.55, 0.65), V(0.7, -0.4, -0.4), V(-0.3, -0.5, -0.8)].map((d) => superficie([NODO, NODO.clone().lerp(d, 0.5), d], 1.04));

// grandes vasos (coordenadas del grupo sin girar)
const AORTA = new THREE.CatmullRomCurve3([V(-0.05, 0.6, 0.05), V(-0.12, 1.45, 0.15), V(0.15, 2.0, 0.0), V(0.55, 1.75, -0.4), V(0.6, 1.0, -0.6), V(0.55, -0.3, -0.7)]);
const RAMAS = [V(-0.05, 1.85, 0.08), V(0.18, 2.0, -0.02), V(0.38, 1.95, -0.2)].map((p) => new THREE.CatmullRomCurve3([p, p.clone().add(V(-0.05, 0.45, 0)), p.clone().add(V(-0.08, 0.95, 0))]));
const PULMONAR = new THREE.CatmullRomCurve3([V(0.15, 0.55, 0.45), V(0.3, 1.2, 0.35), V(0.25, 1.5, 0.1)]);
const PUL_I = new THREE.CatmullRomCurve3([V(0.25, 1.5, 0.1), V(0.9, 1.45, -0.05), V(1.4, 1.2, -0.1)]);
const PUL_D = new THREE.CatmullRomCurve3([V(0.25, 1.5, 0.1), V(-0.4, 1.4, -0.15), V(-1.3, 1.15, -0.15)]);
const CAVA = new THREE.CatmullRomCurve3([V(-0.6, 2.1, -0.05), V(-0.62, 1.2, 0.0), V(-0.58, 0.55, 0.05)]);

type CorazonP = {t: number; ritmo?: number; brillo?: number; transp?: number; coron?: number; flujo?: number; tapon?: number; muerto?: number; onda?: number; camaras?: number; vasos?: boolean; falla?: number};
export const Corazon3D: React.FC<CorazonP> = ({t, ritmo = 1.2, brillo = 0.6, transp = 0, coron = 0, flujo = 0, tapon = 0, muerto = 0, onda = -1, camaras = -1, vasos = true, falla = 0}) => {
  const fres = useMemo(() => fresnelMat(new THREE.Color(ORO), 1.6), []);
  const lat = latido(t, ritmo) * (1 - falla);
  fres.uniforms.uFuerza.value = brillo * (0.6 + 0.6 * lat);
  const chispa = onda >= 0 ? Math.sin(Math.PI * clamp(onda)) : 0;
  const s = 1 + 0.06 * lat;
  return (
    <group>
      {vasos && (
        <>
          <Tubo curva={AORTA} r={0.2} color="#c8202f" />
          {RAMAS.map((c, k) => (
            <Tubo key={k} curva={c} r={0.07} color="#c8202f" />
          ))}
          <Tubo curva={PULMONAR} r={0.17} color="#3d5cc0" />
          <Tubo curva={PUL_I} r={0.11} color="#3d5cc0" />
          <Tubo curva={PUL_D} r={0.11} color="#3d5cc0" />
          <Tubo curva={CAVA} r={0.15} color="#3550b0" />
        </>
      )}
      <group rotation={[0, 0, GIRO]} scale={s}>
        <mesh geometry={geoCorazon}>
          {matOrgano('#b81a28', {emissive: onda >= 0 ? '#7a2a00' : '#5a0010', emissiveIntensity: onda >= 0 ? 0.1 + 0.35 * chispa : 0.25 + 0.6 * lat, sheenColor: '#ff6070', transparent: transp > 0, opacity: 1 - transp, depthWrite: transp === 0})}
        </mesh>
        <mesh geometry={geoCorazon} scale={1.03} material={fres} />
        {/* cámaras por dentro */}
        {camaras >= 0 &&
          (
            [
              [V(-0.5, 0.45, 0.05), [0.36, 0.36, 0.34], AZUL],
              [V(-0.3, -0.3, 0.15), [0.34, 0.6, 0.32], AZUL],
              [V(0.45, 0.5, -0.15), [0.33, 0.33, 0.3], ROJO],
              [V(0.3, -0.35, 0.0), [0.38, 0.7, 0.38], ROJO],
            ] as Array<[THREE.Vector3, [number, number, number], string]>
          ).map(([p, sc, c], k) => {
            const on = clamp(camaras - k);
            return (
              <mesh key={k} position={p} scale={sc}>
                <sphereGeometry args={[1, 48, 32]} />
                <meshPhysicalMaterial color={c} emissive={c} emissiveIntensity={0.2 + 1.2 * on} transparent opacity={0.35 + 0.6 * on} roughness={0.3} />
              </mesh>
            );
          })}
        {/* coronarias */}
        {CORONARIAS.map((c, k) => (
          <mesh key={k}>
            <tubeGeometry args={[c, 80, k < 3 ? 0.04 : 0.028, 10, false]} />
            <meshPhysicalMaterial color="#d8303a" emissive={ORO} emissiveIntensity={1.2 * coron} roughness={0.35} clearcoat={0.8} />
          </mesh>
        ))}
        {flujo > 0 &&
          CORONARIAS.map((c, k) =>
            Array.from({length: 7}).map((_, i) => {
              let f = (i / 7 + t * 0.45) % 1;
              if (tapon > 0 && k === 0 && f > TAPON - 0.03) f = TAPON - 0.03 - (i % 3) * 0.025; // se amontonan antes del tapón
              return <Particula key={k * 10 + i} p={c.getPointAt(f).multiplyScalar(1.012)} color={ORO} r={0.022 * flujo} />;
            })
          )}
        {tapon > 0 && (
          <mesh position={DESCENDENTE.getPointAt(TAPON)} scale={0.075 * tapon}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshPhysicalMaterial color="#f2d27a" emissive="#806010" emissiveIntensity={0.6} roughness={0.6} />
          </mesh>
        )}
        {muerto > 0 && (
          <mesh position={PARCHE} scale={0.33}>
            <sphereGeometry args={[1, 48, 32]} />
            <meshPhysicalMaterial color="#5a4a4c" emissive="#7a0000" emissiveIntensity={falla * (0.5 + 0.5 * Math.sin(t * 14))} transparent opacity={muerto} roughness={0.8} />
          </mesh>
        )}
        {/* chispa eléctrica */}
        {onda >= 0 && (
          <>
            <Particula p={deformaCorazon(NODO.clone().normalize()).multiplyScalar(1.05)} color="#fff6c0" r={0.06 + 0.05 * (1 - clamp(onda * 3))} />
            {NERVIOS.map((c, k) =>
              Array.from({length: 4}).map((_, j) => {
                const f = onda - j * 0.04;
                if (f < 0 || f > 1) return null;
                return <Particula key={k * 5 + j} p={c.getPointAt(f)} color={j ? ORO : '#fff6c0'} r={0.035 - j * 0.006} />;
              })
            )}
          </>
        )}
      </group>
    </group>
  );
};

// puño translúcido
const Puno: React.FC = () => {
  const piel = useMemo(() => fresnelMat(new THREE.Color('#5fd8ea'), 2.0), []);
  return (
    <group>
      <mesh scale={[0.62, 0.72, 0.45]} material={piel}>
        <sphereGeometry args={[1, 48, 36]} />
      </mesh>
      <mesh scale={[0.6, 0.7, 0.43]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshPhysicalMaterial color="#f0b0a0" emissive="#5a2a20" transparent opacity={0.45} roughness={0.5} />
      </mesh>
      {[0.42, 0.14, -0.14, -0.4].map((y, k) => (
        <group key={k} position={[0.05, y, 0.38]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={piel}>
            <capsuleGeometry args={[0.15, 0.62, 8, 16]} />
          </mesh>
          <mesh>
            <capsuleGeometry args={[0.14, 0.6, 8, 16]} />
            <meshPhysicalMaterial color="#f0b0a0" emissive="#5a2a20" transparent opacity={0.5} roughness={0.5} />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.2, 0.05, 0.6]} rotation={[0.2, 0, 0.9]} material={piel}>
        <capsuleGeometry args={[0.14, 0.55, 8, 16]} />
      </mesh>
      <mesh position={[0.1, -1.25, 0]} material={piel}>
        <cylinderGeometry args={[0.38, 0.42, 1.3, 32, 1, true]} />
      </mesh>
    </group>
  );
};

const orbita = (c: THREE.Vector3, ang: number, dist: number, alto = 0.2): [number, number, number] => [c.x + Math.sin(ang) * dist, c.y + alto, c.z + Math.cos(ang) * dist];
type P = {lt: number; dur: number};
const CORAZON_CUERPO: [number, number, number] = [0.1, 2.12, 0.12];

// 1. cien mil latidos al día
const T1: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const lat = latido(lt, 1.2);
  return (
    <>
      <Camara pos={orbita(V(0, 0.35, 0), -0.6 + 0.9 * u, 8.6 - 1.8 * u, 0.3)} mira={[0, 0.35, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Corazon3D t={lt} brillo={1.2} />
      <pointLight position={[0, 0, 2]} intensity={8 * lat} color={ORO} distance={6} />
      {Array.from({length: 24}).map((_, i) => {
        const a = (i / 24) * Math.PI * 2;
        const r = 1.6 + ((lt * 1.2) % 1) * 1.4;
        return <Particula key={i} p={V(Math.cos(a) * r, 0.2 + Math.sin(a) * r, -0.3)} color={ORO} r={0.025 * (1 - ((lt * 1.2) % 1))} />;
      })}
    </>
  );
};

// 2. del tamaño de tu puño
const T2: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const aparece = ease(lt / 0.6);
  return (
    <>
      <Camara pos={[0.6 - 1.2 * u, 0.3, 7.6 - 0.8 * u]} mira={[0, 0.0, 0]} />
      <Luces />
      <Polvo t={lt} />
      <group position={[0, 1.05, 0]} scale={0.6}>
        <Corazon3D t={lt} brillo={1.2} vasos={false} />
      </group>
      <group position={[0, -0.95, 0]} scale={0.95 * aparece} rotation={[0, -0.5 + 0.6 * u, 0]}>
        <Puno />
      </group>
    </>
  );
};

// 3. en el centro de tu pecho
const T3: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0, 2.0, 0), 0.35 - 0.35 * u, 7.4 - 3.4 * u, 0.25)} mira={[0, 2.0 + 0.1 * u, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt * 0.75} sinGlandulas b={{corazon: 1.4 * ease(lt / 0.5)}} />
    </>
  );
};

// 4. cuatro cámaras
const T4: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0, 0.1, 0), 0.3 - 0.5 * u, 5.6 - 0.5 * u, 0.2)} mira={[0, 0.1, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Corazon3D t={lt} brillo={1.0} transp={0.6} camaras={(lt - 0.25) / 0.3} vasos={false} />
    </>
  );
};

// 5. el lado derecho manda la sangre a los pulmones
const IDA = [-1, 1].map((s) => new THREE.CatmullRomCurve3([V(-0.3, -0.2, 0.45), V(0.1, 0.6, 0.5), V(0.25, 1.4, 0.2), V(s * 0.9, 1.25, 0.0), V(s * 1.35, 0.5, 0.0)]));
const VUELTA = [-1, 1].map((s) => new THREE.CatmullRomCurve3([V(s * 1.35, 0.5, 0.0), V(s * 1.0, 0.2, -0.3), V(s * 0.6, 0.35, -0.45), V(0.4, 0.45, -0.25)]));
const T5: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0, 0.4, 0), -0.25 + 0.5 * u, 10.2 - 0.8 * u, 0.4)} mira={[0, 0.4, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Corazon3D t={lt} brillo={0.8} transp={0.35} camaras={2} vasos={false} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={geoPulmon} position={[s * 1.45, 0.5, -0.1]} scale={[-s * 0.9, 1.35, 0.8]}>
          {matOrgano('#f4a6b0', {transparent: true, opacity: 0.8, emissive: '#3a1015'})}
        </mesh>
      ))}
      {Array.from({length: 40}).map((_, i) => {
        const s = i % 2;
        const f = (i / 40 + lt * 0.35) % 1;
        const p = f < 0.55 ? IDA[s].getPointAt(f / 0.55) : VUELTA[s].getPointAt((f - 0.55) / 0.45);
        const col = new THREE.Color(AZUL).lerp(new THREE.Color(ROJO), clamp((f - 0.45) / 0.15));
        return <Particula key={i} p={p} color={'#' + col.getHexString()} r={0.05} />;
      })}
    </>
  );
};

// 6. el lado izquierdo la empuja a todo tu cuerpo
const RUTAS = [V(0, 3.4, 0.05), V(-1.0, 0.9, 0), V(1.0, 0.9, 0), V(-0.35, -1.1, 0), V(0.35, -1.1, 0), V(-0.2, 1.4, 0.1), V(0.3, 1.3, 0.1)].map(
  (d) => new THREE.CatmullRomCurve3([V(...CORAZON_CUERPO), V(...CORAZON_CUERPO).lerp(d, 0.5).add(V(0, 0.1, 0.1)), d])
);
const T6: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const lat = latido(lt, 1.3);
  return (
    <>
      <Camara pos={orbita(V(0, 1.5, 0), -0.3 + 0.45 * u, 6.0 + 2.0 * u, 0.3)} mira={[0, 1.5 + 0.3 * (1 - u), 0]} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt * 1.3} sinGlandulas b={{corazon: 1 + lat}} />
      {RUTAS.map((c, k) =>
        Array.from({length: 9}).map((_, i) => {
          const f = (i / 9 + lt * 0.55) % 1;
          if (lt < 0.15 + f * 0.6 && lt < 1) return null;
          return <Particula key={k * 10 + i} p={c.getPointAt(f)} color={ROJO} r={0.03} />;
        })
      )}
    </>
  );
};

// 7. cada latido nace de una chispa eléctrica, su propio marcapasos
const T7: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const onda = ((lt - 0.2) * 0.9) % 1;
  return (
    <>
      <Camara pos={orbita(V(-0.2, 0.2, 0), -0.55 + 0.45 * u, 5.4 - 0.7 * u, 0.4)} mira={[-0.2, 0.2, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Corazon3D t={lt} brillo={0.7} onda={lt < 0.2 ? 0 : onda} />
      <pointLight position={[-0.8, 1.2, 1.4]} intensity={3 * (1 - clamp(onda * 2.5))} color="#fff6c0" distance={4} />
    </>
  );
};

// 8. se alimenta por las coronarias
const T8: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const enciende = ease((lt - 0.3) / 0.8);
  return (
    <>
      <Camara pos={orbita(V(0.1, 0.05, 0), 0.45 - 0.6 * u, 5.2 - 0.9 * u, 0.5)} mira={[0.1, 0.05, 0]} />
      <Luces />
      <Polvo t={lt} />
      <Corazon3D t={lt} brillo={0.5} coron={enciende} flujo={enciende} />
    </>
  );
};

// 9. si una se tapa, esa parte se queda sin oxígeno
const T9: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  const tapa = ease((lt - 0.4) / 0.6);
  const muere = ease((lt - 1.3) / 1.4);
  return (
    <>
      <Camara pos={orbita(V(0.3, -0.25, 0.3), 0.35 - 0.2 * u, 3.8 - 0.7 * u, 0.35)} mira={[0.3, -0.25, 0.3]} />
      <Luces />
      <Polvo t={lt} />
      <Corazon3D t={lt} brillo={0.4} coron={0.6} flujo={1} tapon={tapa} muerto={muere * 0.95} />
    </>
  );
};

// 10. eso es un infarto
const T10: React.FC<P> = ({lt, dur}) => {
  const u = ease(lt / dur);
  return (
    <>
      <Camara pos={orbita(V(0.3, -0.35, 0.3), 0.3 - 0.15 * u, 3.0 - 0.6 * u, 0.25)} mira={[0.3, -0.35, 0.3]} />
      <Luces />
      <pointLight position={[0.5, -0.4, 2]} intensity={5 * (0.5 + 0.5 * Math.sin(lt * 14))} color="#ff2020" distance={4} />
      <Corazon3D t={lt * 0.6} ritmo={1.7} brillo={0.3} coron={0.4} flujo={1} tapon={1} muerto={0.95} falla={0.6} />
    </>
  );
};

// 11. cierre: cuerpo con el corazón dorado y túnel de energía
const T11: React.FC<P> = ({lt}) => {
  const entra = ease((lt - 1.2) / 1.6);
  const tunel = clamp((lt - 2.3) / 0.8);
  const camZ = 7.5 - 6.9 * entra;
  const camY = 1.9 + 0.22 * entra;
  return (
    <>
      <Camara pos={[0.1 * entra, camY, camZ]} mira={[0.1 * entra, 1.9 + 0.22 * entra, 0]} fov={40 + 25 * tunel} />
      <Luces />
      <Polvo t={lt} />
      <Cuerpo3D t={lt} sinGlandulas b={{corazon: 1.6 + 0.6 * latido(lt, 1.2)}} />
      {tunel > 0 &&
        Array.from({length: 140}).map((_, i) => {
          const a = azar(i) * Math.PI * 2;
          const z = ((azar(i + 5) * 8 + lt * 8) % 8) - 7.5;
          const r = 0.35 + azar(i + 9) * 0.45;
          return <Particula key={i} p={V(0.1 * entra + Math.cos(a) * r, camY + Math.sin(a) * r, camZ + z)} color={i % 3 ? ORO : '#ff9a3a'} r={0.016} />;
        })}
    </>
  );
};

const TOMAS: Array<[number, React.FC<P>, string]> = [
  [0, T1, '100 MIL LATIDOS'],
  [3.9, T2, 'DEL TAMAÑO DE TU PUÑO'],
  [6.22, T3, 'EN TU PECHO'],
  [7.85, T4, '4 CÁMARAS'],
  [10.06, T5, 'A LOS PULMONES'],
  [13.7, T6, 'A TODO TU CUERPO'],
  [16.4, T7, 'CHISPA ELÉCTRICA'],
  [20.05, T8, 'CORONARIAS'],
  [23.58, T9, 'SE TAPA'],
  [26.8, T10, 'INFARTO'],
  [28.34, T11, 'COMÉNTALO 👇'],
];

export const Corazon: React.FC<{duracion: number}> = ({duracion}) => {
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
  const golpe = texto === 'INFARTO' || texto === 'SE TAPA' ? 0.12 * Math.exp(-8 * lt) : 0;
  const blur = 12 * entra + 20 * sale;
  const z = (1 - 0.18 * entra) * (1 + 0.8 * sale) * (1 + golpe);
  const negro = i === TOMAS.length - 1 ? ease((lt - (dur - 0.5)) / 0.5) : 0;
  const rojo = texto === 'INFARTO' ? 0.18 * (0.5 + 0.5 * Math.sin(lt * 14)) : 0;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #1d4a55 0%, #0d2a33 55%, #05141a 100%)'}}>
      <AbsoluteFill style={{transform: `scale(${z})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined}}>
        <ThreeCanvas width={W} height={H}>
          <Comp lt={lt} dur={dur} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.55) 100%)'}} />
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, rgba(255,0,0,0) 40%, rgba(255,0,0,1) 100%)', opacity: rojo}} />
      <Teclado texto={texto} lt={lt - 0.15} dur={Math.min(3, dur - 0.1)} />
      <AbsoluteFill style={{background: 'black', opacity: negro}} />
    </AbsoluteFill>
  );
};
