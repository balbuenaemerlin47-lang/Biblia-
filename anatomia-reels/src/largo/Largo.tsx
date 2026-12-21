// Escenas nuevas del video largo. Cada tramo sustituye esos segundos exactos del original.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {useFuente} from '../Reel';
import {CAL, Escena, Plano} from './Kit';
import {TRAMO1} from './Tramo1';
import {TRAMO2} from './Tramo2';
import {TRAMO3} from './Tramo3';
import {TRAMO4} from './Tramo4';
import {TRAMO5} from './Tramo5';

export const TRAMOS: Record<string, {planos: Plano[]; ini: number; fin: number}> = {
  '1': {planos: TRAMO1, ini: 148.9, fin: 193.7},
  '2': {planos: TRAMO2, ini: 286.3, fin: 351.33},
  '3': {planos: TRAMO3, ini: 425.5, fin: 505.1},
  '4': {planos: TRAMO4, ini: 199.47, fin: 205.55},
  '5': {planos: TRAMO5, ini: 385.97, fin: 415.4},
};
export const Largo: React.FC<Record<string, unknown>> = ({tramo, cal}) => {
  Object.assign(CAL, cal ?? {});
  useFuente();
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {planos, ini, fin} = TRAMOS[String(tramo)];
  const t = ini + f / fps;
  let i = 0;
  while (i < planos.length - 1 && t >= planos[i + 1].a - 1e-6) i++;
  return (
    <AbsoluteFill style={{background: '#020a0e'}}>
      <Escena key={i} p={planos[i]} t={t} b={planos[i + 1]?.a ?? fin} primero={i === 0} ultimo={i === planos.length - 1} />
    </AbsoluteFill>
  );
};
