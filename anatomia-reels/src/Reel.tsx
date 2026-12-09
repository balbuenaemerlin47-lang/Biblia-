import React, {useEffect, useMemo, useState} from 'react';
import {
  AbsoluteFill,
  Img,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {MONT_500, MONT_900} from './fuentes';
import {azar, camaraEn, Cam, clamp, H, proyectar, tramo, W} from './camara';
import {Fondo, Grano} from './Fondo';
import type {Capa, Punto, Reel as ReelT} from './tipos';

// ---------- Fuente (Montserrat incrustada; con tope de 4 s para que nunca bloquee el render) ----------
let promesaFuente: Promise<unknown> | null = null;
const cargarFuente = () => {
  if (!promesaFuente) {
    promesaFuente =
      typeof FontFace === 'undefined'
        ? Promise.resolve()
        : Promise.all(
            ([['900', MONT_900], ['500', MONT_500]] as const).map(([peso, url]) =>
              new FontFace('Mont', `url(${url})`, {weight: peso}).load().then((f) => document.fonts.add(f)),
            ),
          ).catch(() => undefined);
  }
  return Promise.race([promesaFuente, new Promise((r) => setTimeout(r, 4000))]);
};
export const useFuente = () => {
  const [handle] = useState(() => delayRender('fuente Montserrat'));
  useEffect(() => {
    cargarFuente().then(() => continueRender(handle));
  }, [handle]);
};

const ACENTO = '#9fd0ff';
export const LETRA: React.CSSProperties = {
  fontFamily: "'Mont', 'Montserrat', 'Arial Black', sans-serif",
  fontWeight: 900,
  textTransform: 'uppercase',
  color: 'white',
  whiteSpace: 'nowrap',
  textShadow: '0 0 18px rgba(120,170,255,0.55), 0 2px 6px rgba(0,0,40,0.5)',
};

// ---------- Capas (imágenes en el mundo, todas bajo la misma cámara) ----------
const ImagenCapa: React.FC<{c: Capa; t: number; reel: ReelT}> = ({c, t, reel}) => {
  const f = c.fundido ?? 0.4;
  const op = c.aparece ? tramo(t, c.aparece[0], c.aparece[1], f) : 1;
  if (op <= 0) return null;
  const azul = (reel.estilo ?? 'azul') === 'azul';
  const invertir = c.invertir ?? (azul && (reel.tipoImagen ?? 'grabado') === 'grabado');
  let esc = c.respira ? 1 + (c.respiraAmp ?? 0.03) * (0.5 - 0.5 * Math.cos(t * 1.3)) : 1;
  for (const tt of c.tirones ?? []) {
    const u = t - tt;
    if (u >= 0 && u < 0.8) esc *= 1 + 0.09 * Math.exp(-u * 7) * Math.cos(u * 24);
  }
  if (c.crece) esc *= 1 + (c.crece[2] - 1) * clamp((t - c.crece[0]) / (c.crece[1] - c.crece[0]));
  // Entrada: la capa nueva entra un poco pequeña y crece.
  const pop = c.aparece ? 0.9 + 0.1 * clamp((t - c.aparece[0]) / (f * 2)) : 1;
  // El halo azul se aplica una sola vez en pantalla (ver Reel): aquí solo se invierte la tinta.
  const filtros = invertir ? 'invert(1) brightness(1.05)' : undefined;
  const lista: Array<[number, number, number, number]> = c.copias
    ? c.copias.map(([x, y, w, r]) => [x, y, w, r ?? 0])
    : [[c.x, c.y, c.w, c.rot ?? 0]];
  return (
    <>
      {lista.map(([x, y, w, r], i) => (
        <Img
          key={i}
          src={staticFile(c.img)}
          style={{
            position: 'absolute',
            left: x - w / 2,
            top: y,
            width: w,
            transform: `translateY(-50%) rotate(${r}deg) scale(${esc * pop})`,
            opacity: op,
            filter: filtros,
          }}
        />
      ))}
    </>
  );
};

// ---------- Líneas de velocidad + destello en cada salto ----------
type SaltoN = {t: number; flash: number; lineas: boolean};
const Saltos: React.FC<{t: number; saltos: SaltoN[]}> = ({t, saltos}) => {
  const lineas = useMemo(() => {
    const r = azar(42);
    return Array.from({length: 60}, () => ({a: r() * Math.PI * 2, d: 0.15 + r() * 0.6, l: 0.2 + r() * 0.5, w: 1 + r() * 2.5}));
  }, []);
  return (
    <>
      {saltos.map((sal, k) => {
        const u = t - sal.t;
        if (u < -0.45 || u > 0.6) return null;
        const flash = u >= 0 ? Math.exp(-u * 9) * sal.flash : 0;
        const vel = clamp(1 - Math.abs(u) / 0.5);
        return (
          <AbsoluteFill key={k} style={{pointerEvents: 'none'}}>
            <svg width={W} height={H} style={{opacity: sal.lineas ? vel : 0}}>
              {lineas.map((l, i) => {
                const R = Math.hypot(W, H) / 2;
                const avance = ((u + 0.45) * 2.2 + l.d) % 1;
                const r0 = R * (0.18 + avance * 0.9);
                const r1 = r0 + R * l.l;
                return (
                  <line
                    key={i}
                    x1={W / 2 + Math.cos(l.a) * r0}
                    y1={H / 2 + Math.sin(l.a) * r0}
                    x2={W / 2 + Math.cos(l.a) * r1}
                    y2={H / 2 + Math.sin(l.a) * r1}
                    stroke="white"
                    strokeOpacity={0.55}
                    strokeWidth={l.w}
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>
            <AbsoluteFill style={{background: 'white', opacity: flash * 0.85}} />
          </AbsoluteFill>
        );
      })}
    </>
  );
};

// ---------- Constelación: nodos que se encienden y se unen ----------
const Constelaciones: React.FC<{t: number; cam: Cam; reel: ReelT}> = ({t, cam, reel}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    {(reel.constelaciones ?? []).map((c, k) => {
      const op = tramo(t, c.t0, c.t1, 0.4);
      if (op <= 0) return null;
      const pts = c.puntos.map((p) => proyectar(cam, p));
      const dur = (c.t1 - c.t0) * 0.6;
      return (
        <g key={k} opacity={op}>
          {pts.map((p, i) => {
            const ti = c.t0 + (dur * i) / pts.length;
            const on = clamp((t - ti) / 0.25);
            const sig = pts[i + 1];
            return (
              <g key={i}>
                {sig && on > 0 && (
                  <line x1={p[0]} y1={p[1]} x2={p[0] + (sig[0] - p[0]) * on} y2={p[1] + (sig[1] - p[1]) * on} stroke={ACENTO} strokeWidth={2} strokeOpacity={0.8} />
                )}
                <circle cx={p[0]} cy={p[1]} r={7 * on} fill="white" />
                <circle cx={p[0]} cy={p[1]} r={22 * on} fill={ACENTO} opacity={0.25 * on} />
              </g>
            );
          })}
        </g>
      );
    })}
  </svg>
);

// ---------- Pulsos de luz que viajan por una ruta ----------
const largo = (pts: Punto[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const puntoEn = (pts: Punto[], f: number): Punto => {
  const L = largo(pts) * clamp(f);
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L) {
      const u = d === 0 ? 0 : (L - acc) / d;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
    }
    acc += d;
  }
  return pts[pts.length - 1];
};

const Pulsos: React.FC<{t: number; cam: Cam; reel: ReelT}> = ({t, cam, reel}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    <defs>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="6" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    {(reel.pulsos ?? []).map((p, k) => {
      if (t < p.t0 || t > p.t1 + 0.4) return null;
      const pts = p.ruta.map((q) => proyectar(cam, q));
      const f = clamp((t - p.t0) / (p.t1 - p.t0));
      const fin = clamp(1 - (t - p.t1) / 0.4);
      const estela = p.estela ?? 0.18;
      const muestras = 16;
      return (
        <g key={k} filter="url(#glow)" opacity={fin}>
          {p.linea && (
            <polyline points={pts.map((q) => q.join(',')).join(' ')} fill="none" stroke={ACENTO} strokeOpacity={0.35 * clamp((t - p.t0) / 0.3)} strokeWidth={3} />
          )}
          {Array.from({length: muestras}, (_, i) => {
            const g = f - (estela * i) / muestras;
            if (g < 0) return null;
            const [x, y] = puntoEn(pts, g);
            return <circle key={i} cx={x} cy={y} r={(11 * (muestras - i)) / muestras} fill={i === 0 ? 'white' : ACENTO} opacity={(muestras - i) / muestras} />;
          })}
        </g>
      );
    })}
  </svg>
);

// ---------- Anillo que se dibuja alrededor de una estructura ----------
const Anillos: React.FC<{t: number; cam: Cam; reel: ReelT}> = ({t, cam, reel}) => (
  <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
    {(reel.anillos ?? []).map((a, k) => {
      if (t < a.t0 || t > a.t1) return null;
      const [x, y] = proyectar(cam, a.ancla);
      const u = (t - a.t0) / (a.t1 - a.t0);
      const dibujo = clamp(u / 0.45);
      const crece = u > 0.7 ? 1 + (u - 0.7) * 2.5 : 1;
      const op = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
      const r = (a.r ?? 120) * crece;
      const C = 2 * Math.PI * r;
      return (
        <g key={k} opacity={op} transform={`rotate(-90 ${x} ${y})`}>
          <circle cx={x} cy={y} r={r} fill="none" stroke="white" strokeWidth={3} strokeDasharray={`${C * dibujo} ${C}`} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2;
            const v = clamp(dibujo * 6 - i);
            return (
              <line key={i} x1={x + Math.cos(ang) * (r + 8)} y1={y + Math.sin(ang) * (r + 8)} x2={x + Math.cos(ang) * (r + 8 + 18 * v)} y2={y + Math.sin(ang) * (r + 8 + 18 * v)} stroke="white" strokeWidth={3} />
            );
          })}
        </g>
      );
    })}
  </svg>
);

// ---------- Etiquetas con línea guía ----------
const Etiquetas: React.FC<{t: number; cam: Cam; reel: ReelT}> = ({t, cam, reel}) => (
  <>
    {(reel.etiquetas ?? []).map((e, k) => {
      const op = tramo(t, e.t0, e.t1, 0.3);
      if (op <= 0) return null;
      const [ax, ay] = proyectar(cam, e.ancla);
      const tx = ax + (e.dx ?? 160);
      const ty = ay + (e.dy ?? -160);
      const entra = clamp((t - e.t0) / 0.45);
      const letras = Math.ceil(e.texto.length * clamp((t - e.t0) / 0.5));
      const tam = e.tam ?? 58;
      // Medio ancho aproximado del texto (letra negra + espaciado) para que nunca se salga de pantalla.
      const mitad = Math.min((e.texto.length * tam * 0.95) / 2, W / 2 - 60);
      return (
        <React.Fragment key={k}>
          <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: op}}>
            <line x1={ax} y1={ay} x2={ax + (tx - ax) * entra} y2={ay + (ty - ay) * entra} stroke="white" strokeWidth={2} />
            <circle cx={ax} cy={ay} r={7} fill="white" />
            <circle cx={ax} cy={ay} r={16} fill="none" stroke="white" strokeOpacity={0.5} strokeWidth={2} />
          </svg>
          <div
            style={{
              ...LETRA,
              position: 'absolute',
              left: Math.min(Math.max(tx, mitad + 60), W - mitad - 60),
              top: Math.min(Math.max(ty, 130), H - 200),
              fontSize: tam,
              letterSpacing: `${0.3 - 0.1 * entra}em`,
              opacity: op,
              transform: `translate(-50%, -100%) rotate(${e.rot ?? -8}deg)`,
            }}
          >
            {e.texto.slice(0, letras)}
          </div>
        </React.Fragment>
      );
    })}
  </>
);

// ---------- Lluvia de partículas dentro de la lupa (p. ej. neurotransmisores cruzando la sinapsis) ----------
const Lluvia: React.FC<{t: number; t0: number; t1: number; R: number; banda: [number, number]}> = ({t, t0, t1, R, banda}) => {
  const gotas = useMemo(() => {
    const r = azar(99);
    return Array.from({length: 46}, () => ({x: 0.22 + r() * 0.56, d: r(), v: 0.6 + r() * 0.8, s: 3 + r() * 4}));
  }, []);
  const op = tramo(t, t0, t1, 0.4);
  if (op <= 0) return null;
  const alto = (banda[1] - banda[0]) * 2 * R;
  return (
    <svg width={2 * R} height={2 * R} style={{position: 'absolute', inset: 0, opacity: op}}>
      {gotas.map((g, i) => {
        const f = ((t - t0) * g.v * 0.9 + g.d) % 1;
        return <circle key={i} cx={g.x * 2 * R} cy={banda[0] * 2 * R + f * alto} r={g.s} fill="#dff0ff" opacity={Math.sin(Math.PI * f)} />;
      })}
    </svg>
  );
};

// ---------- Lupa: círculo que cuelga de un hilo y muestra el detalle ----------
const Lupas: React.FC<{t: number; cam: Cam; reel: ReelT}> = ({t, cam, reel}) => (
  <>
    {(reel.lupas ?? []).map((l, k) => {
      if (t < l.t0 || t > l.t1) return null;
      const [ax, ay] = proyectar(cam, l.ancla);
      const [cx, cy] = l.pos ?? [540, 1250];
      const R = l.r ?? 300;
      const abre = clamp((t - l.t0 - 0.35) / 0.55);
      const cierra = clamp((l.t1 - t) / 0.5);
      const s = Math.min(1 - Math.pow(1 - abre, 3) * 1, 1) * cierra;
      const esc = (1 - Math.pow(1 - abre, 3)) * cierra;
      const hilo = clamp((t - l.t0) / 0.4) * cierra;
      const zoomInterno = 1.05 + 0.12 * clamp((t - l.t0) / (l.t1 - l.t0));
      const azul = (reel.estilo ?? 'azul') === 'azul';
      const invertir = azul && (reel.tipoImagen ?? 'grabado') === 'grabado';
      return (
        <React.Fragment key={k}>
          <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
            <line x1={ax} y1={ay} x2={ax + (cx - ax) * hilo} y2={ay + (cy - R * esc - ay) * hilo} stroke="white" strokeWidth={2.5} />
            <circle cx={ax} cy={ay} r={8 * hilo} fill="white" />
          </svg>
          <div
            style={{
              position: 'absolute',
              left: cx - R,
              top: cy - R,
              width: R * 2,
              height: R * 2,
              borderRadius: '50%',
              overflow: 'hidden',
              transform: `scale(${esc})`,
              border: '5px solid white',
              boxShadow: '0 0 40px rgba(140,190,255,0.7), inset 0 0 50px rgba(0,10,60,0.5)',
              background: azul ? 'radial-gradient(circle, #1b3cf0 0%, #0b1f9a 100%)' : '#f6f3ec',
              opacity: s > 0 ? 1 : 0,
            }}
          >
            <Img
              src={staticFile(l.img)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${zoomInterno})`,
                filter: invertir ? 'invert(1) drop-shadow(0 0 12px rgba(120,170,255,0.6))' : undefined,
              }}
            />
            {l.lluvia && <Lluvia t={t} t0={l.lluvia[0]} t1={l.lluvia[1]} R={R} banda={l.bandaLluvia ?? [0.5, 0.66]} />}
          </div>
          {l.texto && (
            <div
              style={{
                ...LETRA,
                position: 'absolute',
                left: cx,
                top: cy + R + 40,
                fontSize: 74,
                letterSpacing: `${0.25 - 0.08 * clamp((t - (l.textoDesde ?? l.t0 + 0.7)) / 0.6)}em`,
                transform: 'translateX(-50%)',
                opacity: clamp((t - (l.textoDesde ?? l.t0 + 0.7)) / 0.3) * cierra,
              }}
            >
              {l.texto}
            </div>
          )}
        </React.Fragment>
      );
    })}
  </>
);

// ---------- Contador con cifra grande ----------
const formato = (v: number, dec = 0) =>
  v.toLocaleString('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec});

const Contadores: React.FC<{t: number; reel: ReelT}> = ({t, reel}) => (
  <>
    {(reel.contadores ?? []).map((c, k) => {
      const op = tramo(t, c.t0, c.t1, 0.3);
      if (op <= 0) return null;
      const dur = Math.min(2.6, (c.t1 - c.t0) * 0.75);
      const p = clamp((t - c.t0) / dur);
      const v = c.valor * (1 - Math.pow(1 - p, 4));
      const golpe = p >= 1 ? 1 + 0.08 * Math.exp(-(t - c.t0 - dur) * 10) : 1;
      return (
        <div key={k} style={{position: 'absolute', left: 0, right: 0, top: c.y ?? 1450, textAlign: 'center', opacity: op}}>
          <div style={{...LETRA, fontSize: 96, letterSpacing: '0.02em', transform: `scale(${golpe})`}}>
            {c.prefijo ?? ''}
            {formato(v, c.decimales)}
            {c.sufijo ?? ''}
          </div>
          {c.rotulo && (
            <div style={{...LETRA, fontWeight: 500, textTransform: 'lowercase', fontSize: 40, letterSpacing: '0.18em', marginTop: 10, opacity: 0.9}}>
              {c.rotulo}
            </div>
          )}
        </div>
      );
    })}
  </>
);

// ---------- Rótulos: el texto grande de cada escena ----------
const Rotulos: React.FC<{t: number; reel: ReelT}> = ({t, reel}) => (
  <>
    {(reel.rotulos ?? []).map((r, k) => {
      if (t < r.t0 || t > r.t1) return null;
      const u = t - r.t0;
      const sale = clamp((r.t1 - t) / 0.18);
      // Entrada con rebote: 0.7 -> 1.08 -> 1 (o más fuerte si es un golpe)
      const ini = r.golpe ? 1.9 : 0.7;
      const pop = u < 0.12 ? ini + (1.08 - ini) * (u / 0.12) : 1 + 0.08 * Math.exp(-(u - 0.12) * 12) * Math.cos((u - 0.12) * 30);
      const tam = r.tam ?? 84;
      const rebote = 14 * Math.abs(Math.sin(t * 5));
      return (
        <div key={k} style={{position: 'absolute', left: 60, right: 60, top: r.y ?? 1420, textAlign: 'center', opacity: sale * clamp(u / 0.06)}}>
          <div
            style={{
              ...LETRA,
              fontSize: tam,
              lineHeight: 1.12,
              whiteSpace: 'normal',
              letterSpacing: '0.03em',
              transform: `scale(${pop * (0.94 + 0.06 * sale)})`,
              textShadow: '0 0 4px #000a3a, 0 0 14px rgba(0,10,60,0.9), 0 0 30px rgba(120,170,255,0.6), 0 6px 0 rgba(0,8,50,0.7)',
            }}
          >
            {r.texto}
          </div>
          {r.flecha && (
            <svg width={110} height={130} style={{marginTop: 18 + rebote, filter: 'drop-shadow(0 0 12px rgba(120,170,255,0.8))'}}>
              <path d="M55 8 L55 100 M18 66 L55 108 L92 66" stroke="white" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          )}
        </div>
      );
    })}
  </>
);

// ---------- Subtítulos (opcionales) ----------
const Subtitulos: React.FC<{t: number; reel: ReelT}> = ({t, reel}) => {
  const s = (reel.subtitulos ?? []).find((x) => t >= x.t0 && t <= x.t1);
  if (!s) return null;
  return (
    <div style={{position: 'absolute', left: 80, right: 80, bottom: 300, textAlign: 'center'}}>
      <span style={{...LETRA, fontSize: 52, whiteSpace: 'normal', letterSpacing: '0.04em', lineHeight: 1.25, opacity: tramo(t, s.t0, s.t1, 0.12)}}>
        {s.texto}
      </span>
    </div>
  );
};

// ---------- Composición ----------
export const Reel: React.FC<ReelT> = (reel) => {
  useFuente();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const saltos: SaltoN[] = (reel.saltos ?? []).map((x) =>
    typeof x === 'number' ? {t: x, flash: 1, lineas: true} : {t: x.t, flash: x.flash ?? 1, lineas: x.lineas ?? true},
  );
  const sacudidas = [...saltos.map((x) => x.t), ...(reel.golpes ?? [])];
  const cam = camaraEn(reel.camara, t, sacudidas);
  const cam2 = camaraEn(reel.camara, t + 1 / fps, sacudidas);
  // Desenfoque de movimiento proporcional a la velocidad del zoom.
  // (en un corte seco no hay desenfoque: el salto es instantáneo)
  const enCorte = reel.camara.some((k) => k.corte && k.t > t && k.t <= t + 1 / fps);
  const velZoom = enCorte ? 0 : Math.abs(Math.log(cam2.zoom / cam.zoom)) * fps;
  const desenfoque = clamp((velZoom - 0.8) * 1.6, 0, 7);

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Fondo estilo={reel.estilo ?? 'azul'} cam={cam} t={t} />
      <AbsoluteFill
        style={{
          filter: [
            (reel.estilo ?? 'azul') === 'azul' ? 'drop-shadow(0 0 18px rgba(120,170,255,0.6))' : '',
            desenfoque > 0.2 ? `blur(${desenfoque}px)` : '',
          ].join(' ') || undefined,
        }}
      >
        {/* Recorte a pantalla: sin esto los filtros trabajarían sobre el mundo ampliado x10 (miles de px) */}
        <AbsoluteFill style={{overflow: 'hidden'}}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: W,
            height: H,
            transformOrigin: '0 0',
            transform: `translate(${W / 2}px, ${H / 2}px) scale(${cam.zoom}) translate(${-cam.x}px, ${-cam.y}px)`,
          }}
        >
          {reel.capas.map((c) => (
            <ImagenCapa key={c.id} c={c} t={t} reel={reel} />
          ))}
        </div>
        </AbsoluteFill>
      </AbsoluteFill>
      <Constelaciones t={t} cam={cam} reel={reel} />
      <Pulsos t={t} cam={cam} reel={reel} />
      <Anillos t={t} cam={cam} reel={reel} />
      <Etiquetas t={t} cam={cam} reel={reel} />
      <Lupas t={t} cam={cam} reel={reel} />
      <Contadores t={t} reel={reel} />
      <Subtitulos t={t} reel={reel} />
      <Rotulos t={t} reel={reel} />
      <Saltos t={t} saltos={saltos} />
      <Grano frame={frame} />

      {/* El audio (voz, música y efectos) se mezcla con ffmpeg en scripts/render.mjs */}
    </AbsoluteFill>
  );
};
