import React, {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import {azar, Cam, H, W} from './camara';

// Fondo que se mueve con la cámara (cuadrícula con paralaje), motas de luz, viñeta y grano.
export const Fondo: React.FC<{estilo: 'azul' | 'papel'; cam: Cam; t: number}> = ({estilo, cam, t}) => {
  const motas = useMemo(() => {
    const r = azar(7);
    return Array.from({length: 26}, () => ({
      x: r() * W,
      y: r() * H,
      s: 6 + r() * 40,
      a: 0.05 + r() * 0.18,
      v: 0.2 + r(),
      f: r() * 6,
    }));
  }, []);

  // La cuadrícula repite su tamaño en escala logarítmica, así siempre se ve "acercándose".
  const lz = Math.log2(cam.zoom) * 0.5;
  const paso = 46 * Math.pow(2, lz - Math.floor(lz));
  const ox = (-cam.x * cam.zoom * 0.35) % paso;
  const oy = (-cam.y * cam.zoom * 0.35) % paso;

  const azul = estilo === 'azul';
  const fondo = azul
    ? 'radial-gradient(ellipse at 50% 42%, #1638ff 0%, #1230d8 38%, #0b1f9a 70%, #05104a 100%)'
    : 'radial-gradient(ellipse at 50% 42%, #fbfaf6 0%, #f3f0e8 60%, #e2ddd0 100%)';
  const punto = azul ? 'rgba(255,255,255,0.10)' : 'rgba(30,30,40,0.10)';

  return (
    <AbsoluteFill style={{background: fondo}}>
      <AbsoluteFill
        style={{
          backgroundImage: azul
            ? `radial-gradient(${punto} 1.6px, transparent 1.8px)`
            : `linear-gradient(${punto} 1px, transparent 1px), linear-gradient(90deg, ${punto} 1px, transparent 1px)`,
          backgroundSize: `${paso}px ${paso}px`,
          backgroundPosition: `${ox}px ${oy}px`,
        }}
      />
      {azul &&
        motas.map((m, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: (m.x + Math.sin(t * 0.3 * m.v + m.f) * 40 - cam.x * 0.05) % W,
              top: (m.y - t * 12 * m.v + H * 4) % H,
              width: m.s,
              height: m.s,
              borderRadius: '50%',
              background: `rgba(170,200,255,${m.a})`,
              filter: `blur(${m.s / 3}px)`,
            }}
          />
        ))}
      <AbsoluteFill
        style={{
          background: azul
            ? 'linear-gradient(to bottom, rgba(0,0,0,0) 55%, rgba(2,6,40,0.55) 100%), radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,30,0.45) 100%)'
            : 'radial-gradient(ellipse at center, rgba(0,0,0,0) 60%, rgba(60,50,30,0.18) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

// Grano de película muy suave encima de todo.
export const Grano: React.FC<{frame: number}> = ({frame}) => (
  <AbsoluteFill style={{opacity: 0.07, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
    <svg width={W} height={H}>
      <filter id="grano">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={frame % 12} />
      </filter>
      <rect width={W} height={H} filter="url(#grano)" />
    </svg>
  </AbsoluteFill>
);
