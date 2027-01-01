import React from 'react';
import {Composition} from 'remotion';
import {Reel} from './Reel';
import {Montaje} from './Montaje';
import {Plano} from './Plano';
import {Coagulo} from './Coagulo';
import {HigadoVideo} from './Higado';
import {RinonVideo} from './Rinon';
import {Anatomico} from './Anatomico';
import {Tres} from './Tres';
import {Trompa} from './Trompa';
import {Suprarrenales} from './Suprarrenales';
import {Tiroides} from './Tiroides';
import {Largo, TRAMOS} from './largo/Largo';
import {MuestraOrganos} from './organos/Muestra';
import {CadaOrgano, FIN as FIN_ORGANOS} from './organos/Completo';
import {Mini} from './organos/Mini';
import {FIN_REEL, ReelIntestino} from './organos/ReelIntestino';
import {FIN_HUESOS, ReelHuesos} from './organos/ReelHuesos';
import {MuestraGrasa} from './organos/ReelGrasa';
import {MuestraCorte} from './organos/MuestraCorte';
import {ReelGrasaCorte} from './organos/ReelGrasaCorte';
import {FIN_OIDO, ReelOido} from './organos/ReelOido';
import {FIN_OJO, ReelOjo} from './organos/ReelOjo';
import {FIN_ESTOMAGO, ReelEstomago} from './organos/ReelEstomago';
import {FIN_CUERDAS, ReelCuerdas} from './organos/ReelCuerdas';
import {FIN_DISCOS, ReelDiscos} from './organos/ReelDiscos';
import {FIN_GRANO, ReelGrano} from './organos/ReelGrano';
import {FIN_MUELA, ReelMuela} from './organos/ReelMuela';
import {FIN_LAGRIMAL, ReelLagrimal} from './organos/ReelLagrimal';
import {MuestraXenobot} from './MuestraXenobot';
import {Corazon} from './Corazon';
import type {Reel as ReelT} from './tipos';
import cerebro from '../reels/cerebro.json';

// Una sola composición. El reel a renderizar se pasa con --props=reels/<tema>.json
export const Root: React.FC = () => (
  <>
  <Composition
    id="Reel"
    component={Reel as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30 * 35}
    defaultProps={cerebro as unknown as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as ReelT;
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Montaje"
    component={Montaje as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'montaje', titulo: '', duracion: 1, escenas: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Plano"
    component={Plano as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Coagulo"
    component={Coagulo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Higado"
    component={HigadoVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Rinon"
    component={RinonVideo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Anatomico"
    component={Anatomico as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Tres"
    component={Tres as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Trompa"
    component={Trompa as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Suprarrenales"
    component={Suprarrenales as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Tiroides"
    component={Tiroides as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition
    id="Corazon"
    component={Corazon as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{tipo: 'plano', duracion: 1, palabras: []} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = props as unknown as {duracion: number; fps?: number};
      const fps = r.fps ?? 30;
      return {fps, durationInFrames: Math.round(r.duracion * fps)};
    }}
  />
  <Composition id="MuestraOrganos" component={MuestraOrganos} width={1920} height={1080} fps={30} durationInFrames={1539} />
  <Composition id="CadaOrgano" component={CadaOrgano} width={1920} height={1080} fps={30} durationInFrames={FIN_ORGANOS * 30} />
  <Composition id="ReelIntestino" component={ReelIntestino} width={1080} height={1920} fps={30} durationInFrames={FIN_REEL * 30} />
  <Composition id="ReelHuesos" component={ReelHuesos} width={1080} height={1920} fps={30} durationInFrames={FIN_HUESOS * 30} />
  <Composition id="MuestraGrasa" component={MuestraGrasa} width={1080} height={1920} fps={30} durationInFrames={300} />
  <Composition id="ReelEstomago" component={ReelEstomago} width={1080} height={1920} fps={30} durationInFrames={Math.round(FIN_ESTOMAGO * 30)} />
  <Composition id="ReelCuerdas" component={ReelCuerdas} width={1080} height={1920} fps={30} durationInFrames={Math.round(FIN_CUERDAS * 30)} />
  <Composition id="ReelDiscos" component={ReelDiscos} width={1080} height={1920} fps={30} durationInFrames={Math.round(FIN_DISCOS * 30)} />
  <Composition id="ReelGrano" component={ReelGrano} width={1080} height={1920} fps={30} durationInFrames={Math.round(FIN_GRANO * 30)} />
  <Composition id="ReelMuela" component={ReelMuela} width={1080} height={1920} fps={30} durationInFrames={Math.round(FIN_MUELA * 30)} />
  <Composition id="ReelLagrimal" component={ReelLagrimal} width={1080} height={1920} fps={30} durationInFrames={Math.round(FIN_LAGRIMAL * 30)} />
  <Composition id="ReelOjo" component={ReelOjo} width={1080} height={1920} fps={30} durationInFrames={FIN_OJO * 30} />
  <Composition id="ReelOido" component={ReelOido} width={1080} height={1920} fps={30} durationInFrames={FIN_OIDO * 30} />
  <Composition id="ReelGrasaCorte" component={ReelGrasaCorte} width={1080} height={1920} fps={30} durationInFrames={1152} />
  <Composition id="MuestraCorte" component={MuestraCorte} width={1080} height={1920} fps={30} durationInFrames={390} />
  <Composition id="Mini" component={Mini} width={1920} height={1920} fps={1} durationInFrames={18} />
  <Composition id="MuestraXenobot" component={MuestraXenobot} width={1920} height={1080} fps={30} durationInFrames={310} />
  <Composition
    id="Largo"
    component={Largo}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={30}
    defaultProps={{tramo: '1'} as Record<string, unknown>}
    calculateMetadata={({props}) => {
      const r = TRAMOS[String(props.tramo)];
      return {durationInFrames: Math.round((r.fin - r.ini) * 30)};
    }}
  />
  </>
);
