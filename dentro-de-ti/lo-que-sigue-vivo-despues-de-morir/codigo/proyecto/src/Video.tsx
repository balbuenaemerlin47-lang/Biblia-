import React, {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette} from '@react-three/postprocessing';
import * as THREE from 'three';
import {LINES, makeCtx, V3} from './core';
import {loadMeshes, Meshes} from './meshes';
import {shotFor, Cam} from './shots';
import {BodySet} from './sets/Body';
import {OrgansSet} from './sets/Organs';
import {CellsSet, CellSet, ClusterSet, TunnelSet} from './sets/Cells';
import {NeuronsSet} from './sets/Neurons';
import {MuscleSet} from './sets/Muscle';
import {DnaSet} from './sets/Dna';
import {SkinSet, EyeSet} from './sets/Skin';
import {CrowdSet} from './sets/Crowd';
import {Title, Subtitles, ScreenFx, punchAt, shakeAt} from './Overlays';
import {fontCss} from './widgets';

const Backdrop: React.FC<{tint?: number}> = ({tint = 0}) => {
  const {geo, mat} = useMemo(() => {
    const g = new THREE.PlaneGeometry(2, 2);
    const m = new THREE.ShaderMaterial({
      uniforms: {uTint: {value: 0}},
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
      fragmentShader: `varying vec2 vUv; uniform float uTint;
        void main(){ vec2 p = (vUv-0.5)*vec2(1.78,1.0); float r = length(p);
          vec3 c = mix(vec3(0.035,0.12,0.16), vec3(0.008,0.018,0.04), smoothstep(0.0,0.95,r));
          c += vec3(0.05,0.12,0.16)*exp(-r*r*5.0)*0.6;
          c = mix(c, c*0.35, uTint);
          float n = fract(sin(dot(vUv*1000.0, vec2(12.9898,78.233)))*43758.5453);
          c += (n-0.5)*0.012;
          gl_FragColor = vec4(c,1.0); }`,
      depthTest: false, depthWrite: false,
    });
    return {geo: g, mat: m};
  }, []);
  mat.uniforms.uTint.value = tint;
  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={-10} />;
};

const CamRig: React.FC<{cam: Cam}> = ({cam}) => {
  const {camera, gl} = useThree();
  useEffect(() => {
    gl.toneMapping = THREE.NoToneMapping;
  }, [gl]);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.set(...cam.pos);
  pc.fov = cam.fov;
  pc.near = 0.01;
  pc.far = 60;
  pc.up.set(0, 1, 0);
  pc.lookAt(new THREE.Vector3(...cam.tgt));
  if (cam.roll) pc.rotateZ(cam.roll);
  pc.updateProjectionMatrix();
  return null;
};

// handheld micro-drift so no frame is ever perfectly still
const drift = (cam: Cam, t: number): Cam => {
  const d = Math.hypot(cam.pos[0] - cam.tgt[0], cam.pos[1] - cam.tgt[1], cam.pos[2] - cam.tgt[2]);
  const a = 0.006 * d;
  return {...cam, pos: [cam.pos[0] + Math.sin(t * 0.71) * a, cam.pos[1] + Math.sin(t * 0.53 + 1) * a * 0.7, cam.pos[2] + Math.cos(t * 0.37) * a * 0.5]};
};

export const camAt = (frame: number) => {
  const c = makeCtx(frame);
  const shot = shotFor(LINES[c.si].scene);
  return {c, shot, cam: drift(shot.cam(c), c.t)};
};

export const Muerte: React.FC<{only3d?: boolean}> = ({only3d = false}) => {
  const frame = useCurrentFrame();
  const [m, setM] = useState<Meshes | null>(null);
  const [h] = useState(() => delayRender('meshes+fonts', {timeoutInMilliseconds: 180000}));
  useEffect(() => {
    Promise.all([loadMeshes(), document.fonts.load('800 40px Montserrat'), document.fonts.load('500 30px Inter')]).then(([x]) => {setM(x); continueRender(h);});
  }, [h]);
  const {c, shot, cam} = camAt(frame);
  const P = shot.P(c);
  const proj = useMemo(() => {
    const pc = new THREE.PerspectiveCamera(cam.fov, 1920 / 1080, 0.01, 60);
    pc.position.set(...cam.pos);
    pc.lookAt(new THREE.Vector3(...cam.tgt));
    if (cam.roll) pc.rotateZ(cam.roll);
    pc.updateMatrixWorld();
    pc.updateProjectionMatrix();
    return (v: V3): [number, number, number] => {
      const p = new THREE.Vector3(...v).project(pc);
      return [(p.x + 1) / 2 * 1920, (1 - p.y) / 2 * 1080, (p.z + 1) / 2];
    };
  }, [frame]);
  const punch = punchAt(c.t);
  const [sx, sy] = shakeAt(c.t);
  return (
    <AbsoluteFill style={{backgroundColor: '#02050b'}}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{transform: `translate(${sx}px,${sy}px) scale(${punch})`}}>
        {m && (
          <ThreeCanvas width={1920} height={1080} gl={{antialias: true, powerPreference: 'high-performance'}} camera={{fov: 30, near: 0.01, far: 60, position: [0, 0, 2]}}>
            <CamRig cam={cam} />
            <Backdrop tint={shot.set === 'cluster' || shot.set === 'neurons' || shot.set === 'dna' ? 0.55 : 0} />
            {shot.set === 'body' && <BodySet m={m} P={P} t={c.t} />}
            {shot.set === 'organs' && <OrgansSet m={m} P={P} t={c.t} />}
            {shot.set === 'cells' && <CellsSet P={P} t={c.t} />}
            {shot.set === 'cell' && <CellSet P={P} t={c.t} />}
            {shot.set === 'cluster' && <ClusterSet P={P} t={c.t} />}
            {shot.set === 'tunnel' && <TunnelSet P={P} t={c.t} />}
            {shot.set === 'neurons' && <NeuronsSet P={P} t={c.t} />}
            {shot.set === 'muscle' && <MuscleSet P={P} t={c.t} />}
            {shot.set === 'dna' && <DnaSet P={P} t={c.t} />}
            {shot.set === 'skin' && <SkinSet P={P} t={c.t} />}
            {shot.set === 'eye' && <EyeSet P={P} t={c.t} />}
            {shot.set === 'crowd' && <CrowdSet m={m} P={P} t={c.t} />}
            <EffectComposer multisampling={0}>
              <Bloom intensity={0.95} luminanceThreshold={0.55} luminanceSmoothing={0.3} mipmapBlur radius={0.75} />
              <Vignette offset={0.22} darkness={0.78} />
            </EffectComposer>
          </ThreeCanvas>
        )}
        {!only3d && <AbsoluteFill>{shot.ov?.(c, proj)}</AbsoluteFill>}
      </AbsoluteFill>
      {!only3d && (
        <>
          <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 230, background: 'linear-gradient(to bottom, rgba(0,0,0,0.42), rgba(0,0,0,0))'}} />
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 170, background: 'linear-gradient(to top, rgba(0,0,0,0.45), rgba(0,0,0,0))'}} />
          <Title c={c} shot={shot} />
          <Subtitles t={c.t} />
        </>
      )}
      <ScreenFx t={c.t} />
    </AbsoluteFill>
  );
};
