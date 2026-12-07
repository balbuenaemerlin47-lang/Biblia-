import React from "react";
import { Composition } from "remotion";
import { Prueba } from "./videos/prueba/Prueba";
// Registra cada short nuevo aquí, con su propio id.
export const Root: React.FC = () => (
  <>
    <Composition id="Prueba" component={Prueba} durationInFrames={60} fps={30} width={1080} height={1920} />
  </>
);
