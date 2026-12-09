import React from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp} from './camara';
import {LETRA, useFuente} from './Reel';

// Montaje de clips (p. ej. de Google Flow) con la voz: cortes exactos a cada frase,
// destello en cada corte, golpe de zoom, subtítulos palabra por palabra y rótulo por escena.
export type Escena = {src: string; t0: number; t1: number; desde?: number; velocidad?: number; zoom?: [number, number]};
export type Palabra = {t0: number; t1: number; texto: string; destacar?: boolean};
export type RotuloM = {t0: number; t1: number; texto: string};
export type MontajeProps = {
  tipo: 'montaje';
  titulo: string;
  duracion: number;
  fps?: number;
  voz?: string;
  escenas: Escena[];
  palabras?: Palabra[];
  rotulos?: RotuloM[];
  flashes?: number[];
  golpes?: number[];
  colorSubtitulo?: string;
  ySubtitulo?: number;
  yRotulo?: number;
  tamRotulo?: number;
};

const Clip: React.FC<{e: Escena; fps: number}> = ({e, fps}) => {
  const f = useCurrentFrame();
  const dur = e.t1 - e.t0;
  const u = f / fps;
  // Golpe de entrada (1.14 -> 1) y acercamiento lento durante toda la escena.
  const golpe = 1 + 0.14 * Math.exp(-u * 7);
  const [z0, z1] = e.zoom ?? [1, 1.07];
  const deriva = z0 + (z1 - z0) * clamp(u / dur);
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: 'black'}}>
      <OffthreadVideo
        src={staticFile(e.src)}
        muted
        playbackRate={e.velocidad ?? 1}
        startFrom={Math.round((e.desde ?? 0) * fps)}
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${golpe * deriva})`}}
      />
    </AbsoluteFill>
  );
};

export const Montaje: React.FC<MontajeProps> = (p) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  // Sacudida corta en los golpes.
  let sx = 0;
  let sy = 0;
  for (const g of [...(p.golpes ?? [])]) {
    const u = t - g;
    if (u >= 0 && u < 0.35) {
      const k = Math.exp(-u * 12);
      sx += Math.sin(u * 95) * 14 * k;
      sy += Math.cos(u * 80) * 14 * k;
    }
  }
  const flash = (p.flashes ?? []).reduce((m, s) => {
    const u = t - s;
    return u >= 0 && u < 0.4 ? Math.max(m, Math.exp(-u * 11) * 0.9) : m;
  }, 0);
  const palabra = (p.palabras ?? []).find((w) => t >= w.t0 && t < w.t1);
  const rot = (p.rotulos ?? []).find((r) => t >= r.t0 && t < r.t1);
  const color = p.colorSubtitulo ?? '#FFE135';

  return (
    <AbsoluteFill style={{background: 'black'}}>
      <AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px) scale(${sx || sy ? 1.03 : 1})`}}>
        {p.escenas.map((e, i) => (
          <Sequence key={i} from={Math.round(e.t0 * fps)} durationInFrames={Math.max(1, Math.round((e.t1 - e.t0) * fps))}>
            <Clip e={e} fps={fps} />
          </Sequence>
        ))}
      </AbsoluteFill>
      {/* viñeta suave para que el texto se lea sobre cualquier clip */}
      <AbsoluteFill style={{background: 'linear-gradient(to bottom, rgba(0,0,0,0) 60%, rgba(0,0,0,0.35) 100%)'}} />
      {rot && (() => {
        // Texto que se escribe letra por letra, como en un teclado, con cursor parpadeante.
        const u = t - rot.t0;
        const escribir = Math.min(1.1, rot.texto.length * 0.045);
        const n = Math.ceil(rot.texto.length * clamp(u / escribir));
        const cursor = u < escribir + 0.6 && Math.floor(t * 3) % 2 === 0;
        return (
          <div style={{position: 'absolute', left: 90, right: 90, top: p.yRotulo ?? 1420, textAlign: 'center', transform: 'translateY(-50%)'}}>
            <span
              style={{
                ...LETRA,
                whiteSpace: 'normal',
                fontSize: p.tamRotulo ?? 40,
                lineHeight: 1.25,
                letterSpacing: '0.07em',
                opacity: clamp((rot.t1 - t) / 0.2),
                textShadow: '0 0 6px rgba(0,0,0,0.95), 0 2px 12px rgba(0,0,0,0.85), 0 0 24px rgba(0,0,0,0.5)',
              }}
            >
              {rot.texto.slice(0, n)}
              <span style={{opacity: cursor && n < rot.texto.length ? 1 : 0, marginLeft: -8, marginRight: -6}}>|</span>
              {/* el resto va invisible para que el texto no se corra mientras se escribe */}
              <span style={{opacity: 0}}>{rot.texto.slice(n)}</span>
            </span>
          </div>
        );
      })()}
      {palabra && (() => {
        const u = t - palabra.t0;
        const pop = u < 0.09 ? 0.55 + 0.6 * (u / 0.09) : 1 + 0.15 * Math.exp(-(u - 0.09) * 18);
        return (
          <div style={{position: 'absolute', left: 0, right: 0, top: p.ySubtitulo ?? 1500, textAlign: 'center'}}>
            <span
              style={{
                fontFamily: "'Mont', 'Montserrat', sans-serif",
                fontWeight: 900,
                fontSize: palabra.destacar ? 80 : 68,
                color: palabra.destacar ? '#FF8A1F' : color,
                WebkitTextStroke: '9px black',
                paintOrder: 'stroke fill',
                textShadow: '0 8px 18px rgba(0,0,0,0.65)',
                display: 'inline-block',
                transform: `scale(${pop}) rotate(${palabra.destacar ? -3 : 0}deg)`,
              }}
            >
              {palabra.texto}
            </span>
          </div>
        );
      })()}
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
    </AbsoluteFill>
  );
};
