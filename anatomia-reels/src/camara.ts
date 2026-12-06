import type {ClaveCamara, Punto} from './tipos';

export const W = 1080;
export const H = 1920;

export type Cam = {x: number; y: number; zoom: number};

const curvas = {
  suave: (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  lineal: (p: number) => p,
  entra: (p: number) => p * p * p,
  sale: (p: number) => 1 - Math.pow(1 - p, 3),
};

// Ruido suave y determinista (para la deriva de cámara: nunca se queda quieta).
const ruido = (t: number, s: number) =>
  Math.sin(t * 0.37 + s) * 0.6 + Math.sin(t * 0.83 + s * 2.1) * 0.4;

export const camaraEn = (claves: ClaveCamara[], t: number, saltos: number[] = []): Cam => {
  const ks = [...claves].sort((a, b) => a.t - b.t);
  let base: Cam;
  if (t <= ks[0].t) base = ks[0];
  else if (t >= ks[ks.length - 1].t) base = ks[ks.length - 1];
  else {
    let i = 0;
    while (ks[i + 1].t <= t) i++;
    const a = ks[i];
    const b = ks[i + 1];
    // Corte: la cámara se queda en la toma anterior y salta de golpe al llegar a la clave.
    if (b.corte) return conDeriva(a, t, saltos);
    const p = curvas[b.curva ?? 'suave']((t - a.t) / (b.t - a.t));
    // El zoom se interpola en escala logarítmica: los acercamientos grandes se sienten parejos.
    const zoom = a.zoom * Math.pow(b.zoom / a.zoom, p);
    // La posición sigue al zoom para que el punto de destino "crezca" hacia el centro.
    const q = a.zoom === b.zoom ? p : (1 / a.zoom - 1 / zoom) / (1 / a.zoom - 1 / b.zoom);
    base = {x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, zoom};
  }
  return conDeriva(base, t, saltos);
};

const conDeriva = (base: Cam, t: number, saltos: number[]): Cam => {
  // Deriva lenta (≈30 px de pantalla) y golpe de cámara en los saltos.
  let dx = (ruido(t, 1) * 18) / base.zoom;
  let dy = (ruido(t, 5) * 18) / base.zoom;
  let dz = 1 + ruido(t, 9) * 0.012;
  for (const s of saltos) {
    const u = t - s;
    if (u >= 0 && u < 0.35) {
      const k = Math.exp(-u * 14);
      dx += (Math.sin(u * 90) * 8 * k) / base.zoom;
      dy += (Math.cos(u * 77) * 8 * k) / base.zoom;
      dz *= 1 + 0.04 * k;
    }
  }
  return {x: base.x + dx, y: base.y + dy, zoom: base.zoom * dz};
};

export const proyectar = (cam: Cam, p: Punto): Punto => [
  W / 2 + (p[0] - cam.x) * cam.zoom,
  H / 2 + (p[1] - cam.y) * cam.zoom,
];

export const tramo = (t: number, t0: number, t1: number, fade = 0.35) => {
  if (t < t0 || t > t1) return 0;
  return Math.min(1, (t - t0) / fade, (t1 - t) / fade);
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Generador pseudoaleatorio con semilla (los fotogramas deben ser reproducibles).
export const azar = (semilla: number) => {
  let s = semilla >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
