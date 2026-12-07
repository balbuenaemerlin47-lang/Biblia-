// Render de prueba (2 s): confirma que Remotion + @remotion/three funcionan.
import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";

const Box: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <mesh rotation={[0.4, f * 0.05, 0]}>
      <boxGeometry args={[1.6, 1.6, 1.6]} />
      <meshStandardMaterial color="#e8a33c" />
    </mesh>
  );
};

export const Prueba: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#3e7fd2, #b8d0ec)" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [0, 0, 8] }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 5, 4]} intensity={2} />
        <Box />
      </ThreeCanvas>
      <div style={{ position: "absolute", top: 160, width: "100%", textAlign: "center", fontSize: 72, fontFamily: "sans-serif", color: "white", opacity: interpolate(f, [0, 20], [0, 1]) }}>
        Prueba Remotion + three
      </div>
    </AbsoluteFill>
  );
};
