// Formato de un reel: todo se describe en un JSON dentro de /reels.
// Coordenadas "mundo": un lienzo de 1080x1920 cuando la cámara está en zoom 1
// y centrada en (540, 960). Las imágenes pequeñas escondidas dentro del órgano
// aparecen cuando la cámara hace zoom sobre ellas (una sola cámara continua).

export type Punto = [number, number];

export type Capa = {
  id: string;
  img: string; // ruta dentro de /public, p. ej. "cerebro/organo.png"
  x: number; // centro en el mundo
  y: number;
  w: number; // ancho en el mundo (el alto sale de la proporción de la imagen)
  rot?: number; // grados
  aparece?: [number, number]; // segundos [entra, sale]; sin esto está siempre
  fundido?: number; // duración del fundido en segundos (0.4 por defecto)
  invertir?: boolean; // tinta negra -> tinta blanca (estilo azul). Por defecto: lo decide "tipoImagen"
  respira?: boolean; // escala lenta 1 -> 1.03
  respiraAmp?: number; // amplitud de la respiración (0.03 por defecto)
  tirones?: number[]; // segundos con un tirón brusco de escala (p. ej. el diafragma en el hipo)
  crece?: [number, number, number]; // [desde, hasta, factor]: la imagen se infla poco a poco
  copias?: Array<[number, number, number, number?]>; // [x, y, w, rot] para hacer redes de células
};

export type ClaveCamara = {
  t: number;
  x: number;
  y: number;
  zoom: number;
  curva?: 'suave' | 'lineal' | 'entra' | 'sale';
  corte?: boolean; // corte seco: la cámara salta aquí sin viajar desde la clave anterior
};

export type Etiqueta = {
  t0: number;
  t1: number;
  texto: string;
  ancla: Punto; // punto del mundo al que señala
  dx?: number; // desplazamiento en pantalla del texto respecto al ancla (px)
  dy?: number;
  rot?: number; // inclinación en grados (-8 por defecto)
  tam?: number; // tamaño de letra en px (58 por defecto)
};

export type Anillo = {t0: number; t1: number; ancla: Punto; r?: number};

export type Pulso = {
  t0: number;
  t1: number;
  ruta: Punto[]; // polilínea en el mundo
  estela?: number; // fracción de la ruta que ocupa la estela (0.18)
  linea?: boolean; // dibuja la ruta encendida detrás del pulso
};

export type Lupa = {
  t0: number;
  t1: number;
  img: string;
  ancla: Punto; // de dónde cuelga el hilo (mundo)
  pos?: Punto; // centro del círculo en pantalla (540, 1250 por defecto)
  r?: number; // radio en pantalla (300)
  texto?: string; // etiqueta grande bajo la lupa
  textoDesde?: number; // segundo en que aparece el texto (por defecto, al abrir la lupa)
  lluvia?: [number, number]; // segundos en que caen partículas dentro de la lupa
  bandaLluvia?: [number, number]; // franja vertical (0 = arriba del círculo, 1 = abajo)
};

export type Contador = {
  t0: number;
  t1: number;
  valor: number;
  prefijo?: string;
  sufijo?: string;
  rotulo?: string;
  y?: number; // en pantalla (1450)
  decimales?: number;
};

export type Constelacion = {t0: number; t1: number; puntos: Punto[]};

export type Sonido = {t: number; tipo: string; vol?: number};

export type Subtitulo = {t0: number; t1: number; texto: string};

export type Reel = {
  titulo: string;
  duracion: number; // segundos (voz + 1 s)
  fps?: number; // 30 por defecto
  estilo?: 'azul' | 'papel';
  tipoImagen?: 'grabado' | '3d';
  voz?: string; // mp3 en /public
  musica?: string;
  volMusica?: number;
  capas: Capa[];
  camara: ClaveCamara[];
  etiquetas?: Etiqueta[];
  anillos?: Anillo[];
  pulsos?: Pulso[];
  lupas?: Lupa[];
  contadores?: Contador[];
  constelaciones?: Constelacion[];
  saltos?: Array<number | {t: number; flash?: number; lineas?: boolean}>; // destello + líneas de velocidad + golpe
  golpes?: number[]; // solo sacudida de cámara (sin destello)
  rotulos?: Rotulo[]; // texto grande de cada escena
  sonidos?: Sonido[];
  subtitulos?: Subtitulo[];
};

export type Rotulo = {
  t0: number;
  t1: number;
  texto: string;
  y?: number; // en pantalla (1420 por defecto)
  tam?: number; // tamaño de letra (84)
  flecha?: boolean; // flecha animada hacia abajo (para pedir comentarios)
  golpe?: boolean; // entra con un golpe grande (para palabras como ¡HIC!)
};
