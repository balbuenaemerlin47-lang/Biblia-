// Video largo completo "Cuánto vivirías sin cada órgano": gancho + cuerpo continuo + interiores + textos + indicador.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFuente} from '../Reel';
import {Letras} from '../largo/Kit';
import {clamp, paso, sube} from './Base2';
import {Cuerpo} from './Cuerpo';
import {Bazo, Estomago, Insulina, Vellos, Vesicula} from './Interior1';
import {Alveolos, Cancha, Coronaria, Filtro, Lobulillo, Neuronas} from './Interior2';
import {MuestraOrganos} from './Muestra';
import {PERF, useMallas} from './Piezas';

export const FIN = 537;
// interior, entra a..b, sale c..d, fondo
const INT: [React.FC<{t: number}>, number, number, number, number, string][] = [
  [Vesicula, 81.0, 82.1, 89.7, 90.8, '#33430f'], [Bazo, 110.6, 111.8, 122.7, 123.9, '#2a0716'], [Estomago, 148.4, 149.6, 156.9, 158.0, '#3a0f0c'], [Insulina, 209.8, 210.9, 217.9, 219.0, '#1c0a18'], [Vellos, 242.2, 243.3, 251.6, 252.7, '#4a1712'],
  [Alveolos, 286.2, 287.3, 291.4, 291.8, '#33101a'], [Cancha, 290.6, 291.3, 298.8, 299.9, '#1a0c16'], [Filtro, 318.6, 319.7, 328.7, 329.8, '#2a0d10'], [Lobulillo, 358.2, 359.3, 364.6, 365.7, '#2a0a08'], [Coronaria, 412.2, 413.2, 418.2, 419.3, '#2a0508'], [Neuronas, 450.6, 451.7, 460.7, 461.9, '#0b0e2c'],
];
// abertura circular suave: al entrar crece hacia el espectador, al salir se cierra detrás
export const Abre: React.FC<{k: number; children: React.ReactNode}> = ({k, children}) => {
  const r = 118 * k, m = `radial-gradient(circle at 50% 50%, #000 ${Math.max(0, r - 16 * Math.min(1, k * 4))}%, transparent ${r + 0.01}%)`;
  return <AbsoluteFill style={k >= 1 ? {} : {maskImage: m, WebkitMaskImage: m, opacity: Math.min(1, k * 5)}}>{children}</AbsoluteFill>;
};
export const Lona: React.FC<{children: React.ReactNode}> = ({children}) => { const {width, height} = useVideoConfig(); return <AbsoluteFill><ThreeCanvas width={width} height={height} gl={{antialias: PERF.aa, alpha: true, preserveDrawingBuffer: true}}>{children}</ThreeCanvas></AbsoluteFill>; };

// ---------- indicador ----------
const IND: [number, number, string, string, number, string][] = [
  [60.9, 65.6, 'SIN APÉNDICE, VIVIRÍAS', 'TODA LA VIDA', 1, '#4dffa0'], [96.2, 99.6, 'SIN VESÍCULA, VIVIRÍAS', 'TODA LA VIDA', 1, '#4dffa0'], [133.9, 138.0, 'SIN BAZO, VIVIRÍAS', 'MUCHOS AÑOS', 0.88, '#9dff5a'], [189.9, 193.4, 'SIN ESTÓMAGO, VIVIRÍAS', 'AÑOS, CON CUIDADOS', 0.74, '#d8f04a'], [230.2, 233.6, 'SIN PÁNCREAS, VIVIRÍAS', 'AÑOS, CON TRATAMIENTO DIARIO', 0.62, '#ffe04a'], [267.0, 271.2, 'SIN CASI TODO EL INTESTINO DELGADO', 'MESES O AÑOS, CON ALIMENTO POR VENA', 0.5, '#ffc23a'],
  [309.9, 313.6, 'SIN LOS DOS PULMONES, VIVIRÍAS', 'MINUTOS', 0.05, '#ff3a2a'], [341.4, 345.6, 'SIN RIÑONES NI DIÁLISIS, VIVIRÍAS', 'DE DÍAS A SEMANAS', 0.26, '#ff9a2a'], [392.0, 396.2, 'SIN HÍGADO, VIVIRÍAS', 'DÍAS', 0.15, '#ff6a2a'], [426.2, 430.0, 'SIN CORAZÓN NI AYUDA, VIVIRÍAS', 'MINUTOS', 0.05, '#ff3a2a'], [457.9, 461.9, 'CEREBRO SIN SANGRE', 'DAÑO DESDE LOS 4 MINUTOS', 0.03, '#ff2a2a'],
];
const Indicador: React.FC<{t: number}> = ({t}) => {
  const i = IND.findIndex(([a, z]) => t >= a && t < z);
  if (i < 0) return null;
  const [a, z, org, txt, niv, col] = IND[i], k = paso(t, a, a + 0.45) * (1 - paso(t, z - 0.4, z)), prev = i ? IND[i - 1][4] : 1, n = prev + (niv - prev) * paso(t, a + 0.35, a + 1.5), late = 0.5 + 0.5 * Math.sin((t - a) * 6);
  return <div style={{position: 'absolute', top: 58, width: '100%', display: 'flex', justifyContent: 'center', opacity: k, transform: `translateY(${(1 - k) * -34}px)`, fontFamily: "'Mont', 'Montserrat', sans-serif"}}>
    <div style={{padding: '20px 40px 26px', borderRadius: 26, background: 'rgba(3,12,24,.74)', border: `2px solid ${col}66`, boxShadow: `0 0 ${26 + 18 * late}px ${col}44`, textAlign: 'center', minWidth: 720}}>
      <div style={{fontWeight: 700, fontSize: 30, letterSpacing: 5, color: '#cfe6ff'}}>{org}</div>
      <div style={{fontWeight: 800, fontSize: txt.length > 22 ? 46 : 62, letterSpacing: 1.5, color: col, margin: '4px 0 14px', textShadow: `0 0 24px ${col}66`}}>{txt}</div>
      <div style={{height: 18, borderRadius: 9, background: 'rgba(255,255,255,.13)', overflow: 'hidden'}}><div style={{height: '100%', width: `${n * 100}%`, borderRadius: 9, background: `linear-gradient(90deg, ${col}aa, ${col})`, boxShadow: `0 0 16px ${col}`}} /></div>
    </div>
  </div>;
};
const TXT: [string, number, number][] = [
  ['LAS PRIMERAS *36 HORAS*', 54.9, 57.3], ['*NO* SE ESPERA MUCHO', 57.5, 59.6], ['*BAJO* EL HÍGADO', 67.8, 70.5], ['LA *VESÍCULA*', 70.8, 72.3], ['GUARDA LA *BILIS*', 72.5, 74.3], ['DESHACE LA *GRASA*', 74.6, 76.8], ['SE *APRIETA*', 78.4, 80.7], ['SE FORMAN *PIEDRITAS*', 82.2, 84.6], ['UNA SE *ATORA*', 86.4, 89.6], ['LA BILIS VA *DIRECTO*', 91.6, 93.8],
  ['LADO *IZQUIERDO*', 99.7, 102.2], ['EL *BAZO*', 105.4, 107.6], ['CONTROL DE *CALIDAD*', 111.8, 113.7], ['RETIRA LOS *VIEJOS*', 117.0, 120.2], ['ATRAPA *MICROBIOS*', 121.0, 122.9], ['*OTROS* HACEN SU TRABAJO', 125.6, 128.8], ['MÁS *INFECCIONES*', 131.2, 133.6],
  ['SUBE LA *DIFICULTAD*', 140.8, 142.7], ['VIVIR *SIN ESTÓMAGO*', 143.6, 145.5], ['MEZCLA CON *ÁCIDO*', 149.8, 151.9], ['UNA *PAPILLA*', 152.3, 154.3], ['LO IMPORTANTE NO ES *AHÍ*', 157.7, 160.3], ['EL *INTESTINO*', 160.8, 162.7], ['*DIRECTO* AL INTESTINO', 167.6, 169.8], ['COMER *POQUITO*', 176.5, 178.7], ['VITAMINA *B12*', 179.7, 182.9], ['YA NO AVISA EL *HAMBRE*', 185.0, 187.5], ['COMEN CON *RELOJ*', 187.9, 189.8],
  ['TE COBRAN UN *PRECIO*', 194.6, 196.8], ['EL *PÁNCREAS*', 199.4, 201.4], ['*JUGOS* QUE DESHACEN', 205.9, 208.1], ['*INSULINA*: LA LLAVE', 209.4, 212.0], ['SIN LA *LLAVE*...', 214.2, 215.7], ['EL AZÚCAR SE *QUEDA*', 216.0, 217.9], ['*DIABETES*', 218.1, 219.6], ['*TODOS* LOS DÍAS', 223.8, 225.6], ['ENZIMAS: *TIJERITAS*', 227.4, 230.1],
  ['CASI *7 METROS*', 238.3, 240.4], ['INTESTINO *DELGADO*', 240.6, 242.1], ['+90 % DE LOS *NUTRIENTES*', 244.0, 246.8], ['TE ALIMENTAS AL *ABSORBER*', 249.3, 252.3], ['SIN *INTESTINO GRUESO*', 254.4, 257.0], ['Y SIGUE *VIVIENDO*', 257.3, 258.8], ['COMES, PERO *NO APROVECHAS*', 260.6, 263.9], ['DIRECTO A LA *VENA*', 265.4, 266.9],
  ['EL *RESPALDO* SE ACABA', 276.6, 279.3], ['*RESPIRA* HONDO', 279.7, 281.2], ['*20 MIL* VECES AL DÍA', 281.9, 284.8], ['MILLONES DE *GLOBITOS*', 287.3, 289.0], ['*OXÍGENO* A TU SANGRE', 289.2, 291.0], ['UNA CANCHA DE *TENIS*', 294.4, 296.6], ['DOBLADA EN TU *PECHO*', 297.2, 299.6], ['CON *UN SOLO* PULMÓN', 301.0, 303.0], ['EL OTRO SE *EXPANDE*', 303.5, 306.4],
  ['TUS *RIÑONES*', 313.8, 315.8], ['MEDIA TAZA *POR MINUTO*', 319.0, 320.9], ['CASI *200 LITROS* AL DÍA', 321.8, 324.1], ['ORINA: SOLO *2 LITROS*', 324.6, 326.5], ['EL RESTO *REGRESA*', 326.9, 329.0], ['CON *UNO* BASTA', 329.9, 332.5], ['SI FALLAN *LOS DOS*', 334.1, 336.4], ['*DIÁLISIS*', 338.0, 340.9], ['*RECUÉRDALOS*', 346.7, 350.0],
  ['EL *GIGANTE* SILENCIOSO', 352.9, 354.9], ['EL *HÍGADO*', 355.1, 356.4], ['MÁS DE *500* TRABAJOS', 356.5, 358.6], ['LIMPIA, GUARDA, *FABRICA*', 359.3, 362.4], ['DONAR UN *PEDAZO*', 367.9, 370.1], ['CRECE EN *DOS MESES*', 370.6, 373.8], ['UN HÍGADO, *DOS PERSONAS*', 377.4, 379.9], ['CON UNA *PARTE*, SÍ', 382.2, 384.2], ['SIN NADA, *NO*', 384.5, 386.0], ['NINGUNA MÁQUINA LO *REEMPLAZA*', 387.0, 389.5],
  ['¿LO *SIENTES*?', 401.0, 402.2], ['*100 MIL* LATIDOS AL DÍA', 403.0, 405.4], ['*7,500* LITROS AL DÍA', 406.8, 409.0], ['NUNCA *DESCANSA*', 409.3, 411.3], ['UNA ARTERIA SE *TAPA*', 414.6, 417.0], ['*INFARTO*', 419.2, 420.6], ['PARO *CARDÍACO*', 423.2, 424.6], ['UNA *MÁQUINA* PUEDE AYUDAR', 432.2, 434.9], ['TRABAJA PARA *OTRO*', 439.0, 441.2],
  ['TU *CEREBRO*', 441.5, 443.3], ['*2 %* DE TU CUERPO', 443.8, 445.5], ['*20 %* DE TU OXÍGENO', 446.2, 448.5], ['SIN *RESERVAS*', 448.8, 450.2], ['SI SE *CORTA*...', 453.2, 455.2], ['CUIDAS SU *CEREBRO*', 464.6, 467.0], ['¿EL MÁS *PELIGROSO*?', 467.4, 470.0], ['ES EL MÁS *RÁPIDO*', 470.2, 472.4], ['LOS QUE *CALLAN*', 477.3, 479.1],
  ['LOS *RIÑONES*', 479.6, 482.2], ['*9 DE CADA 10* NO LO SABEN', 484.6, 489.8], ['UN ANÁLISIS LO *DESCUBRE*', 493.4, 496.2], ['GRASA *SIN DOLOR*', 499.0, 500.7], ['*1 DE CADA 4* ADULTOS', 501.8, 504.3], ['*CICATRICES* EN SILENCIO', 507.0, 509.9], ['TE HACE CREER QUE *SOBRA*', 515.6, 518.4], ['¿CUÁL CREES *AHORA*?', 523.0, 524.8], ['*SUSCRÍBETE*', 526.8, 530.2],
];
export const CadaOrgano: React.FC<{perf?: Partial<typeof PERF>}> = ({perf}) => {
  Object.assign(PERF, perf ?? {});
  useFuente();
  const ok = useMallas(), f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps;
  const gancho = 1 - paso(t, 53.3, 54.4);
  const I = INT.map(([C, a, b, c, d, fo]) => ({C, fo, k: C === Alveolos ? paso(t, a, b) * (t < d ? 1 : 0) : paso(t, a, b) * (1 - paso(t, c, d))})).filter((x) => x.k > 0.002);
  const tapado = gancho >= 1 || I.some((x) => x.k >= 1);
  const oro = Math.max(sube(t, 476.6, 478, 479.6, 481), sube(t, 509.8, 511.4, 517.6, 519.4)), rojo = Math.max(sube(t, 422.4, 423.6, 429, 431), sube(t, 310, 310.8, 312.4, 313.4), sube(t, 473.6, 474.4, 476, 477));
  return (
    <AbsoluteFill style={{background: '#02060c'}}>
      {!tapado && <>
        <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #0d2c4a 0%, #061425 46%, #01040a 100%)'}} />
        <AbsoluteFill style={{opacity: 0.55 * rojo, background: 'radial-gradient(ellipse at 50% 46%, #5a0f14 0%, #20060a 55%, #050102 100%)'}} />
        <AbsoluteFill style={{opacity: oro, background: 'radial-gradient(ellipse at 50% 48%, #ffc23c 0%, #c98416 26%, #4a2c08 60%, #050302 100%)'}} />
        {ok && <Lona><Cuerpo t={t} /></Lona>}
        <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(0,3,8,.62) 100%)'}} />
      </>}
      {ok && I.map(({C, fo, k}, i) => (I[i + 1]?.k >= 1 ? null : <Abre key={fo} k={k}><AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 46%, ${fo} 0%, #05060a 130%)`}} /><AbsoluteFill><C t={t} /></AbsoluteFill><AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, transparent 55%, rgba(0,2,6,.6) 100%)'}} /></Abre>))}
      {gancho > 0.002 && <Abre k={gancho}><MuestraOrganos /></Abre>}
      <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(0,4,8,.55) 0%, transparent 22%)', opacity: gancho >= 1 ? 0 : 1}} />
      <Indicador t={t} />
      {TXT.map(([s, a, z]) => (t >= a && t < z ? <Letras key={s + a} texto={s} t={t - a} /> : null))}
      <AbsoluteFill style={{background: '#000', opacity: clamp((t - FIN + 0.9) / 0.8)}} />
    </AbsoluteFill>
  );
};
