// Muestra 16:9 para el video largo: xenobot con piel de células sólidas, cilios que laten en onda y tres planos.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {useFuente} from './Reel';
import {azar, clamp, ease} from './Plano';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const fib = (n: number) => Array.from({length: n}, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.399963;
  return V(Math.cos(a) * r, y, Math.sin(a) * r);
});
// forma general: una bolita irregular, un poco alargada, con una hendidura
const forma = (d: THREE.Vector3) => {
  const h = 1 + 0.05 * Math.sin(d.x * 3 + 1) * Math.sin(d.y * 4) - 0.22 * Math.exp(-d.distanceToSquared(V(0.75, -0.35, 0.55).normalize()) / 0.12);
  return V(d.x * 1.22, d.y * 0.92, d.z).multiplyScalar(h);
};

const hacerCuerpo = () => {
  const cel = fib(330).map((p, i) => p.add(V(azar(i) - 0.5, azar(i + 400) - 0.5, azar(i + 800) - 0.5).multiplyScalar(0.075)).normalize());
  const g = new THREE.SphereGeometry(1, 640, 400);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const d = new THREE.Vector3();
  const cSurco = new THREE.Color('#93452f');
  const cPiel = new THREE.Color('#dd9468');
  const cClaro = new THREE.Color('#ffd9ae');
  const cNucleo = new THREE.Color('#a8472f');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let a = 9, b = 9, k = 0;
    for (let j = 0; j < cel.length; j++) {
      const q = d.distanceTo(cel[j]);
      if (q < a) { b = a; a = q; k = j; } else if (q < b) b = q;
    }
    const borde = clamp((b - a) / 0.13);
    const domo = Math.sin((borde * Math.PI) / 2) ** 1.3;
    const v = forma(d).multiplyScalar(0.965 + 0.05 * domo);
    p.setXYZ(i, v.x, v.y, v.z);
    c.copy(cSurco).lerp(cPiel, domo).lerp(cClaro, 0.4 * azar(k + 50) * domo);
    c.lerp(cNucleo, 0.6 * Math.exp(-((a / 0.022) ** 4)));
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

const N_CIL = 5200;
const LARGO = 0.2;
const hacerCilios = () => {
  const base = new THREE.CylinderGeometry(0.0018, 0.0042, 1, 5, 9, true).translate(0, 0.5, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute('position', base.attributes.position);
  const raiz: number[] = [], dir: number[] = [], sem: number[] = [];
  fib(N_CIL).forEach((d, i) => {
    d.add(V(azar(i + 3) - 0.5, azar(i + 9e3) - 0.5, azar(i + 2e4) - 0.5).multiplyScalar(0.03)).normalize();
    raiz.push(...forma(d).multiplyScalar(0.99).toArray());
    dir.push(...V(d.x / 1.22, d.y / 0.92, d.z).normalize().toArray());
    sem.push(azar(i + 77));
  });
  g.setAttribute('raiz', new THREE.InstancedBufferAttribute(new Float32Array(raiz), 3));
  g.setAttribute('dir', new THREE.InstancedBufferAttribute(new Float32Array(dir), 3));
  g.setAttribute('sem', new THREE.InstancedBufferAttribute(new Float32Array(sem), 1));
  g.instanceCount = N_CIL;
  return g;
};
const matCilios = () => new THREE.ShaderMaterial({
  uniforms: {uT: {value: 0}},
  transparent: true,
  depthWrite: false,
  vertexShader: `
    attribute vec3 raiz; attribute vec3 dir; attribute float sem;
    uniform float uT; varying float vH; varying float vL; varying float vD;
    void main(){
      float h = position.y;
      // empuje hacia atrás (-x) siguiendo la superficie; la fase viaja por el cuerpo = onda
      vec3 atras = normalize(vec3(-1.,0.,0.) - dir * dot(vec3(-1.,0.,0.), dir) + 1e-4);
      vec3 lado = cross(dir, atras);
      float fase = uT * 9.0 + raiz.x * 7.0 + raiz.y * 2.5 + sem * 0.9;
      float golpe = sin(fase) + 0.35 * sin(2.0 * fase);
      float ang = 0.35 + 0.85 * golpe;
      float L = ${LARGO.toFixed(2)} * (0.75 + 0.5 * sem);
      float c = h * h * ang;
      vec3 eje = raiz + dir * (h * L * (1.0 - 0.28 * abs(c))) + atras * (c * L * 0.85) + lado * (0.12 * L * h * sin(fase * 0.5 + sem * 6.0));
      vec3 p = eje + lado * position.x + atras * position.z;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vH = h; vD = -mv.z;
      vec3 n = normalize(normalMatrix * dir);
      vL = 0.35 + 0.65 * clamp(dot(n, normalize(vec3(-0.5, 0.8, 0.4))), 0.0, 1.0);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying float vH; varying float vL; varying float vD;
    void main(){
      vec3 c = mix(vec3(0.85,0.5,0.3), vec3(0.75,0.95,1.0), smoothstep(0.1,0.8,vH)) * (0.45 + vL);
      gl_FragColor = vec4(c, 0.8 * (1.0 - 0.55 * vH));
    }`,
});

const matBorde = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 n; varying vec3 v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*(position/vec3(1.49,.85,1.))); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `varying vec3 n; varying vec3 v; void main(){ float f=pow(1.-clamp(dot(n,v),0.,1.),3.); vec3 c=mix(vec3(1.,.55,.2),vec3(.3,.85,1.),smoothstep(-.4,.6,n.y)); gl_FragColor=vec4(c,f*.75); }`,
});

const Xenobot: React.FC<{t: number}> = ({t}) => {
  const cuerpo = useMemo(hacerCuerpo, []);
  const cilios = useMemo(hacerCilios, []);
  const mc = useMemo(matCilios, []);
  const mb = useMemo(matBorde, []);
  mc.uniforms.uT.value = t;
  return (
    <group>
      <mesh geometry={cuerpo}>
        <meshPhysicalMaterial vertexColors roughness={0.5} clearcoat={0.35} clearcoatRoughness={0.45} sheen={0.6} sheenColor="#ffb27a" emissive="#7a2c10" emissiveIntensity={0.28} />
      </mesh>
      <mesh geometry={cuerpo} scale={1.004} material={mb} />
      <mesh geometry={cilios} material={mc} frustumCulled={false} />
    </group>
  );
};

// agua con partículas en suspensión: pasan hacia atrás y hacen sentir que avanza
const Agua: React.FC<{avance: number}> = ({avance}) => {
  const tex = useMemo(() => {
    const n = 64, d = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      const r = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 32;
      d.set([255, 255, 255, 255 * clamp(1 - r) ** 2], i * 4);
    }
    const t = new THREE.DataTexture(d, n, n);
    t.needsUpdate = true;
    return t;
  }, []);
  const capa = (n: number, tam: number, op: number, s: number, prof: number) => {
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = ((((azar(i + s) * 18 - avance) % 18) + 18) % 18) - 9;
      p[i * 3 + 1] = (azar(i + s + 500) - 0.5) * 10;
      p[i * 3 + 2] = (azar(i + s + 900) - 0.5) * prof - 1;
    }
    return (
      <points key={s} frustumCulled={false}>
        <bufferGeometry><bufferAttribute key={avance} attach="attributes-position" args={[p, 3]} /></bufferGeometry>
        <pointsMaterial map={tex} size={tam} transparent opacity={op} depthWrite={false} color="#bfeaf2" blending={THREE.AdditiveBlending} />
      </points>
    );
  };
  return <>{capa(420, 0.045, 0.75, 1, 9)}{capa(45, 0.32, 0.12, 3000, 8)}</>;
};

const Camara: React.FC<{pos: number[]; mira: number[]; fov: number; giro?: number}> = ({pos, mira, fov, giro = 0}) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  cam.position.set(pos[0], pos[1], pos[2]);
  cam.up.set(Math.sin(giro), Math.cos(giro), 0);
  cam.lookAt(mira[0], mira[1], mira[2]);
  cam.fov = fov;
  cam.near = 0.05;
  cam.updateProjectionMatrix();
  return null;
};
const mez = (a: number[], b: number[], k: number) => a.map((x, i) => x + (b[i] - x) * k);

// cortes (s): el nombre · los cilios de cerca · nadando
const C1 = 1.85, C2 = 5.75;

export const MuestraXenobot: React.FC = () => {
  const f = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const t = f / fps;
  const total = durationInFrames / fps;
  useFuente();
  const plano = t < C1 ? 0 : t < C2 ? 1 : 2;
  const k = plano === 0 ? t / C1 : plano === 1 ? (t - C1) / (C2 - C1) : (t - C2) / (total - C2);
  let pos: number[], mira: number[], fov: number, x = 0, y = 0, rot: [number, number, number];
  if (plano === 0) {
    const e = 1 - (1 - k) ** 3;
    pos = mez([0.9, 0.5, 7.6], [0.35, 0.25, 4.5], e); mira = [0, 0, 0]; fov = 38;
    rot = [0.1 * t, -0.35 + 0.12 * t, 0.12];
  } else if (plano === 1) {
    pos = mez([-0.95, 1.62, 1.35], [0.75, 1.5, 1.3], ease(k)); mira = mez([-0.5, 0.92, 0], [0.45, 0.9, 0], ease(k)); fov = 36;
    rot = [0, 0, 0];
  } else {
    x = -2.2 + 3.7 * k; y = 0.02 + 0.22 * Math.sin(k * 3.2);
    pos = mez([-1.0, 0.7, 5.3], [0.6, 0.3, 4.9], k); mira = mez([-0.8, 0, 0], [0.55, -0.05, 0], k); fov = 40;
    rot = [t * 0.8, 0.1, 0.16 * Math.cos(k * 3.2)];
  }
  // fundido corto por movimiento en cada corte
  const dc = Math.min(Math.abs(t - C1), Math.abs(t - C2));
  const golpe = clamp(1 - dc / 0.13);
  const titulos = [['XENOBOT', 0.25, C1], ['CILIOS', 2.9, C2], ['AHORA NADAN', 8.55, total]] as Array<[string, number, number]>;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 38%, #11505c 0%, #08303b 42%, #031218 100%)'}}>
      <AbsoluteFill style={{filter: golpe > 0.02 ? `blur(${golpe * 14}px)` : undefined, transform: `scale(${1 + 0.1 * golpe})`}}>
        <ThreeCanvas width={width} height={height} gl={{antialias: true, alpha: true}}>
          <Camara pos={pos} mira={mira} fov={fov} giro={plano === 1 ? 0.08 : 0} />
          <ambientLight intensity={0.35} color="#8fd0dd" />
          <directionalLight position={[-3, 5, 4]} intensity={2.6} color="#fff0dc" />
          <directionalLight position={[4, -1, -4]} intensity={0.25} color="#38c6e8" />
          <pointLight position={[2, -3, 3]} intensity={9} color="#ff9a4a" />
          <Agua avance={t * (plano === 2 ? 1.1 : 0.5)} />
          <group position={[x, y, 0]} rotation={rot}><Xenobot t={t} /></group>
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 48%, transparent 52%, rgba(0,6,9,.72) 100%)'}} />
      {titulos.map(([txt, a, b]) => {
        if (t < a || t > b) return null;
        const n = Math.floor((t - a) / 0.05);
        return (
          <div key={txt} style={{position: 'absolute', bottom: 84, width: '100%', textAlign: 'center', fontFamily: "'Mont', 'Montserrat', sans-serif", fontWeight: 800, fontSize: 64, letterSpacing: 3, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,.95)'}}>
            {txt.slice(0, n)}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
