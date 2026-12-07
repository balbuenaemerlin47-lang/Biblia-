// «David y Goliat» short; based on the "Alejandro Magno" short in the flat-characters-in-a-3D-toon-world style, with the template's post
// chain: InkPass -> lens blur pre + main -> bloom -> NEUTRAL tone map -> grade, MSAA 4. Shots chain by glides (6-frame dissolve
// over a continuous camera), whip pans (horizontal blur) or 4-frame white flashes. Captions and voice are added afterwards with ffmpeg (one word at a time).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_DAY3, GRADE_DUEL } from "./grade";
import { layersAt, dofAt, MARKS, smooth, timeOf, transFx, shakeAt } from "./story";

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADE_DAY3, 1),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  // the R3F <EffectComposer> (3.2.x) rendered blank under Remotion here: drive postprocessing's composer by hand
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre));
    c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { composer.setSize(size.width, size.height); }, [composer, size.width, size.height]);
  useFrame(() => { composer.render(); }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(id, f, cam, scene);
  noInkFallback(world.root);
  const d = dofAt(id, f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  // grade follows the time of day of the shot (set once per shot: Inner is per shot)
  const T = timeOf(id), tag = fx.grade as unknown as { _t?: string };
  if (tag._t !== T) {
    tag._t = T;
    if (T === "golden") fx.grade.set(GRADES.golden); else if (T === "duel") fx.grade.set(GRADE_DUEL);
    else if (T === "morning") fx.grade.set(GRADE_DAY3, GRADES.golden, 0.3); else fx.grade.set(GRADE_DAY3);
  }
  fx.grade.amount = T === "night" ? 0.6 : 1;
  return <primitive object={world.root} dispose={null} />;
};

const dprOverride = () => (getInputProps() as { dpr?: number }).dpr;
const ShotView: React.FC<{ id: number; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---- discreet numbers at the top of the frame (no boxes, never over a face) ----
const Marks: React.FC<{ f: number }> = ({ f }) => {
  const live = MARKS.filter((m) => f >= m.a && f <= m.b);
  if (!live.length) return null;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        {live.map((m) => {
          const pop = smooth((f - m.a) / 6), out = 1 - smooth((f - (m.b - 6)) / 6);
          return (
            <g key={m.label} opacity={out * pop} transform={`translate(540,250) scale(${0.85 + 0.15 * pop})`}>
              <text textAnchor="middle" y={0} fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={800} fontSize={88} fill={m.col}
                stroke="#1a1010" strokeWidth={8} paintOrder="stroke">{m.label}</text>
              <text textAnchor="middle" y={58} fontFamily="Arial Rounded MT Bold, Arial, sans-serif" fontWeight={700} fontSize={42} fill="#fff"
                stroke="#1a1010" strokeWidth={7} paintOrder="stroke">{m.sub}</text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

export const DavidShort: React.FC = () => {
  const f = useCurrentFrame();
  const { flash, blur } = transFx(f), sh = shakeAt(f);
  // whip pans: horizontal-only blur (SVG filter on the shot layers); impacts: the frame shakes, scaled up 3 % to hide the edges
  const moved = sh.x || sh.y || sh.r;
  return (
    <AbsoluteFill style={{ background: "#b8d0ec" }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="whip" x="-10%" y="0" width="120%" height="100%"><feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} edgeMode="duplicate" /></filter>
      </svg>
      <AbsoluteFill style={{ filter: blur > 0.5 ? "url(#whip)" : undefined, transform: moved ? `translate(${sh.x}px, ${sh.y}px) rotate(${sh.r}deg) scale(1.03)` : undefined }}>
        {layersAt(f).map((l) => <ShotView key={`shot${l.id}`} id={l.id} alpha={l.alpha} />)}
      </AbsoluteFill>
      {flash > 0 && <AbsoluteFill style={{ background: "#fffaf0", opacity: flash }} />}
      <Marks f={f} />
      {!(getInputProps() as { mute?: boolean }).mute && <Audio src={staticFile("david/voz.wav")} />}
    </AbsoluteFill>
  );
};
