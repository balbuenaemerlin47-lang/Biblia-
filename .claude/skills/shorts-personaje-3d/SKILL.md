---
name: shorts-personaje-3d
description: Produce shorts verticales virales (9:16, 10-45 s) de historias variadas con un personaje 3D de estilo dibujo (cabeza redonda blanca, cara plana, brazos y piernas de palito, contorno negro) animado con código en Remotion + three.js, con los efectos de "reloj del mundo" (correr, congelar, rebobinar, deslizar, apagar la gravedad), órbitas de cámara, barridos con desenfoque, burbuja de cristal, mundo en gris, contadores y subtítulos palabra por palabra. Úsala cuando el usuario mande una idea o un guion de historia corta, pida "haz el short", "modo personaje 3D", "historia con el muñeco" o "tiempo congelado".
---

# Shorts con personaje 3D y reloj del mundo

Haces un short vertical completo, 100 % con código: personaje 3D estilo dibujo, un mundo 3D sencillo, cámara siempre en movimiento y el truco central: **el tiempo del mundo corre, se congela, va hacia atrás o casi se para, mientras el personaje y la cámara siguen moviéndose normal**. Un marcador arriba muestra ese reloj.

Resultado: `out/short.mp4` 1080x1920, 30 fps, con sonido hecho con código.

## Reglas que no se rompen

1. **Personaje propio.** El estilo imita a los shorts virales de "tiempo congelado" (figura de dibujo en mundo 3D), pero el personaje es el de esta skill: gorro de lana naranja con pompón, abrigo azul con botones, piernas negras de palito, zapatos rojos, manos blancas redondas. No copies personajes de otros canales ni sus accesorios (nada de gorro de aviador con gafas y bufanda amarilla).
2. **Fluidez antes que todo.** Si el muñeco da brinquitos, el video no sirve. Cumple las reglas de "Movimiento sin brinquitos" y corre la revisión numérica antes de renderizar.
3. **Licencias.** Esqueleto, movimientos y escenarios: modelos CC0 (dominio público, uso comercial sin crédito) de Quaternius y Kenney. No uses modelos de Mixamo, Sketchfab ni de pago.
4. **Todo sale de una sola variable de tiempo del mundo (W).** Maceta, partículas, explosiones, contadores del mundo: todo es función de W. El personaje y la cámara usan el tiempo real (t).
5. No publiques nada. Entrega el mp4 y di qué parte no pudiste hacer.

## 1. Montar el proyecto (una vez)

```bash
mkdir -p shorts3d && cd shorts3d
npm init -y >/dev/null
npm i three@0.170.0 @react-three/fiber@8.18.0 @react-three/postprocessing@2.19.1 postprocessing@6.39.6 \
  remotion@4.0.550 @remotion/cli@4.0.550 @remotion/three@4.0.550 react@18.3.1 react-dom@18.3.1 \
  @fontsource/montserrat@5.3.1 @types/three typescript
# Modelos CC0 (Quaternius + Kenney) ya optimizados, sin cuenta, desde el registro de npm:
mkdir -p .dl public/models public/fonts && (cd .dl && npm pack @netforge/asset-library-files@0.2.0 --silent && tar xzf *.tgz)
for m in adventurer building_a building_b building_c building_d building_e building_f tree_oak tree_autumn bush taxi sedan flower_red crate barrel; do
  cp .dl/package/library/lowpoly/$m.glb public/models/; done
cp .dl/package/NOTICE public/models/CREDITOS_CC0.txt
cp node_modules/@fontsource/montserrat/files/montserrat-latin-{600,800}-normal.woff2 public/fonts/
mkdir -p tools audio && for s in impact land; do ffmpeg -loglevel error -y -i .dl/package/library/audio/sfx/$s.ogg -ar 48000 -ac 1 audio/$s.wav; done
# Navegador para renderizar (si falla, usa el de chrome-for-testing):
npx remotion browser ensure || (mkdir -p .chrome && cd .chrome && curl -sSLo c.zip https://storage.googleapis.com/chrome-for-testing-public/158.0.8127.2/linux64/chrome-headless-shell-linux64.zip && unzip -q c.zip)
```

- El paquete `@netforge/asset-library-files` (licencia MIT; el arte es CC0, ver su NOTICE) trae unos 200 modelos en `library/lowpoly/` y `library/voxel/`: personas, animales, coches, edificios, árboles, comida, armas de juguete, tanques, barcos, cohetes. Lista los nombres con `ls .dl/package/library/lowpoly` y elige escenario según la historia.
- Los .glb vienen comprimidos con meshopt: el cargador necesita `setMeshoptDecoder(MeshoptDecoder)` (ya está en el código).
- Si npm no tiene salida a internet, pide al usuario el archivo `adventurer.glb` (Quaternius, CC0) y ponlo en `public/models/`.

Renderizar:

```bash
npx remotion render src/index.ts Short out/video.mp4 --gl=swangle --concurrency=4 --muted --crf=17 \
  $( [ -x .chrome/chrome-headless-shell-linux64/chrome-headless-shell ] && echo --browser-executable=.chrome/chrome-headless-shell-linux64/chrome-headless-shell )
python3 tools/audio.py out/audio.wav   # sonido (necesita numpy)
ffmpeg -y -i out/video.mp4 -i out/audio.wav -c:v copy -c:a aac -b:a 192k -shortest out/short.mp4
```
Con GL por software tarda unos 3 minutos cada 14 s en una máquina de 4 núcleos. Para revisar, renderiza cuadros sueltos con `npx remotion still src/index.ts Short out/f120.jpg --frame=120 --gl=swangle`.

## 2. El personaje (ficha fija)

> **Cambio del canal (después de analizar el video de referencia, ver `ANALISIS_REFERENCIA.md`):** el personaje ahora tiene **el cuerpo de la referencia con ropa propia**: cabeza blanca enorme (R 0,36) apoyada directo sobre el abrigo, túnica larga en A roja (`#d23f2f`) con cuello crema en V, costura, botones dorados y bolsillos; brazos y piernas de palito negro finos; guantes grandes gris oscuro con puño ancho; botas marrones gruesas con cordones. Gorro de lana tipo chullo (amarillo con zigzag azul y raya roja, borde azul, pompón) con orejeras de las que cuelgan **dos cordones con pompón que se mecen con física**, y bufanda a rayas azul y blanco con **dos puntas largas con física** (cadenas Verlet genéricas `chain()` en `Character.ts`, chocan con el abrigo o la cabeza). Se simula desde 1,2 s antes de cada cuadro, así el resultado depende solo de t. Los brazos siempre se mueven: `armGesture(t)` en `timeline.ts` (un gesto nuevo cada 1–1,5 s, llega con rebote, más vaivén constante) se suma encima del movimiento; la cabeza mira, gira e inclina (`headLook` con `tilt`). **El mundo es realista, no de caricatura** (lo más importante del análisis, ver `ANALISIS_REFERENCIA.md` §0): cielo HDRI real con nubes (Poly Haven, CC0) como luz y fondo, texturas PBR reales (grava, tierra, pasto, corteza, metal, madera), sol bajo de tarde con sombras largas, bruma, miles de hojas de pasto que se mecen con el reloj del mundo, árboles de otoño con copas abultadas, tanque detallado, barrera, caseta, postes con cables, banderas que ondean, charcos que reflejan el cielo, hojas que caen y una explosión con volumen (`src/world.ts`, `src/Scene.tsx`). Solo el personaje es de dibujo, con materiales físicos que reciben esa luz. Lente larga (~32°) con la cámara lejos: el personaje ocupa 35–55 % del alto. Gestos pose a pose: llegan en ~5 cuadros con rebote. Sin desaturar al congelar; fondo desenfocado con `DepthOfField`. Después de `mixer.update(0)` se fuerza la escritura de todos los huesos (three.js no reescribe un hueso cuyo valor no cambió). La tabla de abajo es la ficha original.

Base: esqueleto y 24 movimientos de **"Adventurer" de Quaternius (CC0)**: Idle, Idle_Neutral, Walk, Run, Run_Back, Run_Left, Run_Right, Wave, Interact, Punch_Left, Punch_Right, Kick_Left, Kick_Right, Roll, HitRecieve, HitRecieve_2, Death, Sword_Slash, Gun_Shoot, Idle_Gun, Idle_Gun_Pointing, Idle_Gun_Shoot, Idle_Sword, Run_Shoot (en el archivo se llaman `CharacterArmature|Walk`, etc.). El cuerpo original se oculta; encima se arma con código:

| Parte | Forma | Color |
|---|---|---|
| Cabeza | esfera radio 0,35 (≈ 1/3 de la altura total), sobre el hueso Head | blanco hueso `#f6f3ec` |
| Cara | dibujo plano en canvas, pegado al frente de la esfera; cambia cada cuadro | trazo `#151515` |
| Gorro | casquete de lana + borde grueso + pompón, inclinado hacia atrás | naranja `#f28a1e`, borde `#d46f0f` |
| Abrigo | campana del cuello a debajo de la cadera, 3 botones, cuello redondo | azul `#2f58a8`, oscuro `#22427f` |
| Brazos | mangas finas (radio 0,05 / 0,045) con puño | azul del abrigo |
| Manos | esferas blancas tipo guante | `#f6f3ec` |
| Piernas | palitos (radio 0,042 / 0,038) | `#2a2a2e` |
| Zapatos | óvalos | rojo `#c9352b` |
| Contorno | negro grueso en todo (casco invertido, 0,01-0,015) | `#141414` |
| Sombreado | toon de 3 tonos (look 2D sobre 3D) | |

Caras disponibles: ojos `dot` (puntos con brillo), `wide` (susto: ojos grandes con pupila), `smug` (pícaro: párpado caído y ceja levantada), `happy` (arcos ^ ^), `closed` (parpadeo). Bocas: `smile`, `o`, `smirk`, `grin` (con lengua), `flat`. Cuando habla (`talk: 1`) la boca se abre y cierra sola. Las pupilas se pueden mover para que mire arriba o al costado. La cabeza puede inclinarse para mirar hacia arriba o girar (`headLook`).

Para un personaje secundario en la misma historia: misma construcción con otra paleta (cambia `PALETTE`) y otro gorro o pelo; nunca otro estilo.

## 3. Lenguaje visual del video de referencia (todos los recursos)

Ritmo del original: 42 s con unos 40 cambios de plano o barridos (uno cada ~1 s). Casi ningún plano está quieto.

1. **Marcador del reloj (HUD):** píldora azul oscuro con borde amarillo, arriba al centro (deja libres los ~170 px de arriba por la interfaz de la app). Muestra `▶ CORRE`, `❚❚ PARADO`, `◀◀ ATRÁS` o `❚❚ DESLIZA` y el tiempo del mundo con 2 decimales en letra monoespaciada. El número está atado al mundo: avanza en CORRE, queda fijo en PARADO, baja en ATRÁS y sube una centésima cada ~0,7 s en DESLIZA. Al congelar, el marcador hace un pequeño "pop".
2. **Velocidades del mundo:** 1 normal; 0,6 cámara lenta antes de un golpe; 0 PARADO; negativo para rebobinar (el original baja de 0,70 a 0,01 en ~0,6 s, o sea ~-1,1); 0,015 DESLIZA (avanza casi nada mientras la cámara gira). Parar y arrancar son de golpe; los demás cambios llevan una rampa de ~0,15 s.
3. **Congelar:** en el instante exacto, una **burbuja de cristal** sale de la cabeza del personaje y llena la pantalla en ~5 cuadros (0,2-0,3 s), con borde brillante y un destello leve. A la vez el mundo pierde el color (gris) en ~0,2 s y el personaje y lo peligroso (proyectil, explosión, maceta) siguen a color.
4. **El personaje no se congela:** habla, gesticula, camina entre las cosas paradas, cambia de cara (susto → pícaro → risa).
5. **Partículas suspendidas:** hojas, escombros, chispas, humo, anillos de onda. Al girar la cámara mantienen exactamente su forma (son función de W).
6. **Cámara:** órbitas lentas alrededor del personaje y del objeto congelado (180-270° en 2-3 s), acercamientos y alejamientos suaves con entrada y salida suaves, plano bajo mirando hacia arriba para lo que flota, y planos generales cuando camina entre lo congelado.
7. **Barridos rápidos (whip pan):** giro de cámara de 0,25-0,3 s con desenfoque fuerte para cambiar de escena o de ángulo, en vez de cortes secos.
8. **Rebobinar:** HUD en ATRÁS, la explosión o el objeto vuelven hacia atrás, la cámara retrocede; termina en un **destello blanco-amarillo** (el instante del disparo o la caída).
9. **Apagar la gravedad:** objetos pesados (tanque, coche, cajas) se despegan del suelo y suben despacio girando; escombros y hojas flotan; cámara baja mirando hacia arriba.
10. **Volver a correr:** el color vuelve de golpe con un destello, el objeto sigue su camino; si viene hacia la cámara, termina en destello blanco total.
11. **Contadores:** número gigante amarillo con borde negro que sube rápido y frena al final (61 → 117 → 164 → 189 → 196 → 200+) con un letrero debajo; o dígitos que llegan volando y forman la cifra.
12. **Lluvias de objetos:** cientos de tarjetas, hojas o monedas con desenfoque de movimiento cayendo alrededor mientras la cámara gira.
13. **Subtítulos palabra por palabra:** Montserrat ExtraBold, blanca con borde negro grueso y sombra, 1-3 palabras a la vez, a ~62 % de la altura, cada palabra entra con un pequeño rebote; la palabra clave en amarillo `#ffd23f`.
14. **Bucle:** el final empalma con el principio (mismo encuadre o un destello que lleva al primer cuadro), para que se repita sin notarse.
15. **Sonido:** música alegre que se frena como cinta al congelar, silencio con un zumbido suave mientras todo está parado, barrido de cinta al rebobinar, golpe grave + cristal al congelar, "whoosh" en cada barrido, golpe fuerte en los impactos y un "pop" pequeño en cada palabra.

Chiste opcional del original: una sala gris de pruebas 3D (piso de cuadrícula, maniquíes en pose de "T", cajas con textura rosa y negra a cuadros) para burlarse de animaciones rígidas.

## 4. De la idea al short (flujo)

1. **Historia en 4 tiempos** (10-30 s): arranque normal (CORRE, 2-3 s) → peligro o momento clave → **congelar** y que el personaje reaccione, hable y actúe dentro del tiempo parado → giro (rebobinar, deslizar, apagar gravedad, cambiar algo) → **volver a correr** con el remate → final que empalma con el inicio. Gancho en los primeros 2 s.
2. **Narración corta** en español (lo que dice el personaje), 2,5 palabras por segundo como máximo. Si el usuario quiere voz, pídesela o genérala aparte y ajusta los tiempos a ella.
3. **Hoja de tiempos** en `src/timeline.ts`: tramos del reloj (`SEG`), acciones del personaje (`ACTS`), caras (`face`), miradas (`headLook`), objetos que flotan (`FLOATS`), contadores (`COUNTERS`) y subtítulos (`CAPTIONS`). Ese archivo es casi lo único que cambia de una historia a otra, junto con la cámara (`src/camera.ts`) y lo que haya en la escena (`src/Scene.tsx`).
4. **Revisión numérica de fluidez** (sección 5) y 8-12 cuadros sueltos en una hoja de contacto; mira encuadres (que se vea la cara cuando habla), que nada tape al personaje y que el texto no tape la cara.
5. Render, sonido, unir, entregar con: duración, qué efectos lleva, licencia de los modelos (CC0).

## 5. Movimiento sin brinquitos (lo que arregló la primera prueba)

- **Restaura la pose de reposo de todos los huesos antes de cada cuadro** (`bindPose`). Remotion renderiza cuadros seguidos en la misma pestaña; si un hueso no tiene pista de animación, cualquier giro que le apliques (mirar arriba) se acumula cuadro a cuadro y la cabeza termina dada vuelta.
- **Los zapatos siguen al hueso del pie (`FootL`/`FootR`)**, no al final de la pierna. En este modelo la pierna no siempre llega al pie y, si pegas el zapato a la pierna, salta 10-15 cm cada paso. La parte baja de la pierna se estira cada cuadro de la rodilla al tobillo.
- **La fase del paso sale de la distancia recorrida:** `fase = distancia / 1,3 m/s` (velocidad real de este Walk). Nunca muevas el cuerpo a una velocidad y las piernas a otra: el pie apoyado patina.
- **Para pararse, frena el cuerpo y deja que las piernas frenen con él**, y termina en la fase 0,5 del ciclo (pie derecho delante): es la que más se parece a la pose quieta, así el cambio a Idle casi no mueve los pies.
- **Antes de arrancar, mete la caminata a peso completo con el cuerpo quieto** (0,3 s) y recién después acelera. Si caminas y mezclas con Idle a la vez, los pies se arrastran.
- **Nada de giros de 90° en el sitio:** los pies giran pegados al piso. Para cambiar de lugar, camina en una curva suave (el rumbo sube y vuelve, `ARC`).
- **No repitas desde cero un gesto con principio y final** (Wave sube y baja el brazo): haz ida y vuelta dentro de la parte del medio y sal con una mezcla a Idle.
- Mezclas entre movimientos de 0,25-0,4 s con curva suave; levanta el personaje 4 cm (`y = 0.042`) para que la suela no se hunda en la acera.
- **Revisión numérica** antes de renderizar (con `esbuild` y node, sin navegador): por cada cuadro, posición de cadera y de los dos pies; marca un salto si un pie apoyado (y < 0,06) se mueve más de 1,5 cm entre cuadros o si la aceleración de la cadera pasa de 0,02. El rebote normal de Walk da ~0,016. Al aterrizar el pie (y ≈ 0,07) es normal que avance un poco.

## 6. Código

Escribe estos archivos dentro de la carpeta `shorts3d/` del paso 1. Estructura: `src/index.ts`, `src/Root.tsx`, `src/timeline.ts` (la historia), `src/materials.ts`, `src/face.ts`, `src/Character.ts`, `src/assets.ts`, `src/camera.ts`, `src/Scene.tsx`, `src/Video.tsx`, `tools/audio.py`, `tsconfig.json`. El ejemplo cuenta: va caminando, cae una maceta, el tiempo se para, la cámara orbita, él se aparta en curva, rebobina un poco la maceta, el tiempo vuelve, la maceta se rompe donde estaba y él saluda. Cámbialo por cada historia.

`tsconfig.json`:
```json
{"compilerOptions":{"target":"ES2020","module":"ESNext","moduleResolution":"bundler","jsx":"react-jsx","strict":false,"esModuleInterop":true,"skipLibCheck":true,"lib":["DOM","ES2020"]},"include":["src"]}
```

`src/index.ts`:
```ts
import {registerRoot} from 'remotion';
import {RemotionRoot} from './Root';
registerRoot(RemotionRoot);
```

`src/Root.tsx`:
```tsx
import React from 'react';
import {Composition} from 'remotion';
import {Prueba} from './Video';
import {DURATION, FPS} from './timeline';
export const RemotionRoot: React.FC = () => (
  <>
  <Composition id="Short" component={Prueba} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  </>
);
```

`src/timeline.ts` (La historia: reloj del mundo, personaje, caras, flotar, contadores y subtítulos. Es lo que más cambia.):
```ts
// Todo lo que pasa en la prueba sale de aquí: tiempo real (t), tiempo del mundo (W),
// acciones del personaje, caras, cámara y subtítulos.
export const FPS = 30;
export const DUR_S = 14;
export const DURATION = DUR_S * FPS;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => { const c = clamp(x); return c * c * (3 - 2 * c); };
export const smoother = (x: number) => { const c = clamp(x); return c * c * c * (c * (c * 6 - 15) + 10); };
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

// ---------- Reloj del mundo ----------
// [inicio en segundos reales, velocidad del mundo]
export const T_FREEZE = 2.4;
export const T_REW = 7.6;
export const T_REW_END = 8.6;
export const T_RESUME = 9.4;
// Cada tramo: [inicio (s reales), velocidad del mundo, rampa en s (0 = de golpe), palabra del marcador]
// Velocidades del video original: 1 normal · 0.6 lento · 0 PARADO · negativo ATRÁS · 0.015 DESLIZA.
export type Label = 'CORRE' | 'PARADO' | 'ATRÁS' | 'DESLIZA';
const SEG: [number, number, number, Label][] = [
  [0, 1, 0, 'CORRE'],
  [1.6, 0.45, 0.15, 'CORRE'],
  [T_FREEZE, 0, 0, 'PARADO'],
  [T_REW, -0.65, 0.15, 'ATRÁS'],
  [T_REW_END, 0, 0.15, 'PARADO'],
  [T_RESUME, 1, 0, 'CORRE'],
];
function speedAt(t: number) {
  let s = SEG[0][1];
  for (let i = 1; i < SEG.length; i++) {
    const [ts, v, r] = SEG[i];
    const prev = SEG[i - 1][1];
    if (t >= ts) s = prev + (v - prev) * clamp((t - ts) / Math.max(r, 0.0001));
  }
  return s;
}
const STEP = 1 / 600;
const TABLE: number[] = (() => {
  const out = [0];
  let w = 0;
  for (let i = 1; i <= (DUR_S + 1) / STEP; i++) { w += speedAt((i - 0.5) * STEP) * STEP; out.push(w); }
  return out;
})();
export function worldTime(t: number) {
  const i = Math.max(0, t / STEP);
  const a = Math.floor(i);
  const f = i - a;
  return TABLE[Math.min(a, TABLE.length - 1)] * (1 - f) + TABLE[Math.min(a + 1, TABLE.length - 1)] * f;
}
export function clockState(t: number): Label {
  let l: Label = SEG[0][3];
  for (const sg of SEG) if (t >= sg[0]) l = sg[3];
  return l;
}
// Gravedad apagada: [inicio, fin] en s reales. Los objetos marcados como "flotan" suben y giran despacio.
export const FLOATS: [number, number][] = [];
export function floatLift(t: number) {
  let up = 0;
  for (const [a, b] of FLOATS) up += Math.max(0, Math.min(t, b) - a) ** 1.6 * 0.35 * (t > b ? 1 - ramp(t, b, b + 0.6) : 1);
  return up;
}
// Contadores grandes (número amarillo que sube y frena al final): [inicio, fin, desde, hasta, letrero]
export const COUNTERS: [number, number, number, number, string][] = [];
// saturación del mundo (1 color, bajo = gris)
export function worldSat(t: number) {
  const down = ramp(t, T_FREEZE, T_FREEZE + 0.22);
  const up = ramp(t, T_RESUME, T_RESUME + 0.12);
  return 1 - 0.88 * down * (1 - up);
}

// ---------- Maceta ----------
export const POT_X = 0;
export const POT_Z = 0.32;
export const POT_Y0 = 8.05;
export const POT_DROP_W = 1.0;
export const POT_BOTTOM = 0.16;
export const W_IMPACT = POT_DROP_W + Math.sqrt((POT_Y0 - POT_BOTTOM) / 4.9);
export function potY(w: number) {
  if (w < POT_DROP_W) return POT_Y0;
  return POT_Y0 - 4.9 * (w - POT_DROP_W) ** 2;
}
// tiempo real del impacto (después de reanudar)
export const T_IMPACT = (() => { for (let t = T_RESUME; t < DUR_S; t += 1 / 600) if (worldTime(t) >= W_IMPACT) return t; return DUR_S; })();

// ---------- Personaje (vive en tiempo real) ----------
export const WALK_SPEED = 1.3;
// Las piernas avanzan exactamente lo que avanza el cuerpo (fase del paso = distancia / velocidad),
// así el pie apoyado no patina; y se para en la fase del paso que más se parece a la pose quieta.
const WALK_CYCLE = 1.3333;
const STOP_PHASE = 0.5;
const Z_STOP = 0.3;
const DEC1 = 0.6; // frenado al congelarse el tiempo
export const SIDE_X = WALK_CYCLE * WALK_SPEED; // un ciclo completo de pasos
const S_ACC = 5.65, ACC = 0.35, DEC2 = 0.6;
const S_CRUISE = (SIDE_X / WALK_SPEED) - ACC / 2 - DEC2 / 2;
const S_END = S_ACC + ACC + S_CRUISE + DEC2;
export const T_STOP1 = T_FREEZE + DEC1;
export const T_STOP2 = S_END;
function integ(v: (t: number) => number, t: number, t0: number) {
  // integral numérica de la velocidad entre t0 y t
  const n = Math.max(1, Math.ceil(Math.abs(t - t0) * 240));
  let s = 0; const h = (t - t0) / n;
  for (let i = 0; i < n; i++) s += v(t0 + (i + 0.5) * h) * h;
  return s;
}
const v1 = (t: number) => (t < T_FREEZE ? WALK_SPEED : WALK_SPEED * (1 - smooth((t - T_FREEZE) / DEC1)));
const v2 = (t: number) => WALK_SPEED * Math.min(smooth((t - S_ACC) / ACC), 1 - smooth((t - (S_ACC + ACC + S_CRUISE)) / DEC2));
const D1 = integ(v1, T_STOP1, T_FREEZE); // distancia del frenado
// Paso al costado en curva suave (sin giros en el sitio, que hacen patinar los pies):
// el rumbo va de 0 a ~70° y vuelve a 0, así termina mirando otra vez a la cámara.
const ARC_MAX = 0.85;
const ARC_N = 400;
const ARC: {x: number; z: number}[] = (() => {
  const out = [{x: 0, z: 0}]; let x = 0, z = 0;
  for (let i = 1; i <= ARC_N; i++) {
    const sm = ((i - 0.5) / ARC_N);
    const hd = ARC_MAX * Math.sin(Math.PI * sm) ** 2;
    const ds = SIDE_X / ARC_N;
    x += Math.sin(hd) * ds; z += Math.cos(hd) * ds;
    out.push({x, z});
  }
  return out;
})();
export const ARC_END = ARC[ARC_N];
function arcAt(sd: number) {
  const f = Math.min(ARC_N, Math.max(0, (sd / SIDE_X) * ARC_N));
  const i = Math.min(ARC_N - 1, Math.floor(f)), k = f - i;
  return {x: ARC[i].x + (ARC[i + 1].x - ARC[i].x) * k, z: ARC[i].z + (ARC[i + 1].z - ARC[i].z) * k, yaw: ARC_MAX * Math.sin(Math.PI * Math.min(1, Math.max(0, sd / SIDE_X))) ** 2};
}
function arcDist(t: number) { return t < S_ACC ? 0 : integ(v2, Math.min(t, S_END), S_ACC); }
export function charPos(t: number): {x: number; z: number; yaw: number} {
  if (t < S_ACC) {
    const z = t < T_FREEZE ? Z_STOP - D1 - WALK_SPEED * (T_FREEZE - t) : Z_STOP - D1 + integ(v1, Math.min(t, T_STOP1), T_FREEZE);
    return {x: 0, z, yaw: 0};
  }
  const a = arcAt(arcDist(t));
  return {x: a.x, z: Z_STOP + a.z, yaw: a.yaw};
}
function walkPhase1(t: number) { return STOP_PHASE + (charPos(t).z - Z_STOP) / WALK_SPEED; }
function walkPhase2(t: number) { return STOP_PHASE + arcDist(t) / WALK_SPEED; }

export type Clip = 'Walk' | 'Idle' | 'Wave' | 'Interact';
type Act = {clip: Clip; a: number; b: number; fi: number; fo: number; t0?: number; rate?: number; phase?: (t: number) => number};
export const ACTS: Act[] = [
  {clip: 'Walk', a: -1, b: T_STOP1 - 0.2, fi: 0.01, fo: 0.35, phase: walkPhase1},
  {clip: 'Idle', a: T_STOP1 - 0.2, b: 5.35, fi: 0.35, fo: 0.3},
  {clip: 'Walk', a: 5.35, b: T_STOP2 - 0.15, fi: 0.3, fo: 0.35, phase: walkPhase2},
  {clip: 'Idle', a: T_STOP2 - 0.2, b: 10.75, fi: 0.35, fo: 0.3},
  {clip: 'Wave', a: 10.7, b: 13.35, fi: 0.3, fo: 0.35, t0: 10.7},
  {clip: 'Idle', a: 13.2, b: 99, fi: 0.35, fo: 0.01},
];
export function actWeights(t: number) {
  const out: {clip: Clip; w: number; time: number}[] = [];
  for (const a of ACTS) {
    const w = Math.min(clamp((t - a.a) / a.fi), clamp((a.b + a.fo - t) / a.fo));
    if (w <= 0) continue;
    let time = a.phase ? a.phase(t) : (t - (a.t0 ?? 0)) * (a.rate ?? 1);
    // el saludo no se repite desde cero (bajaría el brazo): va y vuelve en la parte de agitar la mano
    if (a.clip === 'Wave' && time > 1.4) { const k = (time - 1.4) % 1.6; time = k < 0.8 ? 1.4 - k : 0.6 + (k - 0.8); }
    out.push({clip: a.clip, w: smooth(w), time});
  }
  const sum = out.reduce((s, o) => s + o.w, 0) || 1;
  out.forEach((o) => (o.w /= sum));
  return out;
}
// cuánto mira hacia arriba (radianes) y hacia la cámara (giro)
export function headLook(t: number) {
  const up = 0.42 * (ramp(t, 2.75, 3.2) - ramp(t, 4.2, 4.6)) + 0.38 * (ramp(t, 7.45, 7.8) - ramp(t, 8.7, 9.0)) + 0.4 * (ramp(t, 9.5, 9.75) - ramp(t, T_IMPACT, T_IMPACT + 0.3));
  const turn = -0.35 * (ramp(t, 9.45, 9.8) - ramp(t, T_IMPACT + 0.1, T_IMPACT + 0.5));
  return {up, turn};
}

// ---------- Caras ----------
export type Eyes = 'dot' | 'wide' | 'smug' | 'happy' | 'closed';
export type Mouth = 'smile' | 'o' | 'smirk' | 'grin' | 'flat';
export function face(t: number): {eyes: Eyes; mouth: Mouth; talk: number; pupil: [number, number]} {
  let eyes: Eyes = 'dot', mouth: Mouth = 'smile', talk = 0, pupil: [number, number] = [0, 0];
  const blink = [1.2, 5.0, 7.1, 9.1, 12.9].some((b) => t > b && t < b + 0.12);
  if (t >= T_FREEZE && t < 4.3) { eyes = 'wide'; mouth = 'o'; pupil = [0, t > 2.85 ? -1 : 0]; }
  else if (t >= 4.3 && t < 5.6) { eyes = 'smug'; mouth = 'smirk'; talk = t > 4.45 && t < 5.45 ? 1 : 0; }
  else if (t >= 5.6 && t < 7.3) { eyes = 'dot'; mouth = 'smile'; }
  else if (t >= 7.3 && t < 9.4) { eyes = 'smug'; mouth = 'smirk'; pupil = [0, t < 8.8 ? -0.8 : 0]; talk = t > 7.65 && t < 8.75 ? 1 : 0; }
  else if (t >= 9.4 && t < T_IMPACT) { eyes = 'dot'; mouth = 'flat'; pupil = [0.5, -0.8]; }
  else if (t >= T_IMPACT && t < T_IMPACT + 0.45) { eyes = 'wide'; mouth = 'o'; }
  else if (t >= T_IMPACT + 0.45) { eyes = 'happy'; mouth = 'grin'; talk = t > 11.05 && t < 12.4 ? 1 : 0; }
  else if (t > 0.2 && t < 2.3) { talk = 1; }
  if (blink && eyes !== 'happy') eyes = 'closed';
  return {eyes, mouth, talk, pupil};
}

// ---------- Subtítulos (palabra por palabra; *palabra* = amarilla) ----------
export const CAPTIONS: {t: number; words: [string, number][]}[] = [
  {t: 0.2, words: [['Iba', 0.2], ['tranquilo', 0.45], ['al', 0.95], ['*trabajo...*', 1.1]]},
  {t: 2.45, words: [['¡Un', 2.45], ['*momento!*', 2.62]]},
  {t: 3.3, words: [['¿Una', 3.35], ['*maceta?*', 3.6]]},
  {t: 4.5, words: [['¿En', 4.5], ['*serio?*', 4.7]]},
  {t: 5.65, words: [['Mejor', 5.65], ['me', 5.95], ['*muevo.*', 6.1]]},
  {t: 7.6, words: [['Y', 7.62], ['la', 7.75], ['*rebobino*', 7.9]]},
  {t: 8.5, words: [['un', 8.5], ['*poquito.*', 8.65]]},
  {t: 9.45, words: [['Ahora', 9.45], ['*sí.*', 9.8]]},
  {t: 11.0, words: [['Hoy', 11.0], ['no,', 11.25], ['*maceta.*', 11.55]]},
];
export const CAPTION_END = 13.4;
```

`src/materials.ts`:
```ts
import * as THREE from 'three';
export const toonGradient = (() => {
  const d = new Uint8Array([120, 190, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();
export const toon = (color: THREE.ColorRepresentation, extra: Partial<THREE.MeshToonMaterialParameters> = {}) =>
  new THREE.MeshToonMaterial({color, gradientMap: toonGradient, ...extra});
// Contorno negro grueso (casco invertido): se infla el modelo por sus normales y se pinta solo por detrás.
const outlineCache = new Map<number, THREE.MeshBasicMaterial>();
export function outlineMat(thick: number) {
  const k = Math.round(thick * 10000);
  if (outlineCache.has(k)) return outlineCache.get(k)!;
  const m = new THREE.MeshBasicMaterial({color: '#141414', side: THREE.BackSide});
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${thick.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'outline' + k;
  outlineCache.set(k, m);
  return m;
}
// Mundo que pierde el color cuando el tiempo se para (uniforme compartido).
export const uSat = {value: 1};
export function desaturable<T extends THREE.Material>(m: T): T {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.uniforms.uSat = uSat;
    s.fragmentShader = 'uniform float uSat;\n' + s.fragmentShader.replace('#include <dithering_fragment>',
      'gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114))) * vec3(0.97, 0.98, 1.02), gl_FragColor.rgb, uSat);\n#include <dithering_fragment>');
  };
  const key = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => (key ? key() : '') + 'desat';
  return m;
}
```

`src/face.ts`:
```ts
import {Eyes, Mouth} from './timeline';
// Dibuja la cara plana (estilo dibujo) en un canvas transparente.
export const FACE_W = 512, FACE_H = 448;
export function drawFace(ctx: CanvasRenderingContext2D, eyes: Eyes, mouth: Mouth, talk: number, pupil: [number, number], t: number) {
  ctx.clearRect(0, 0, FACE_W, FACE_H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#151515';
  ctx.fillStyle = '#151515';
  const ex = [FACE_W * 0.36, FACE_W * 0.64];
  const ey = FACE_H * 0.4;
  for (const [i, x] of ex.entries()) {
    const side = i === 0 ? -1 : 1;
    ctx.lineWidth = 13;
    if (eyes === 'dot') {
      ctx.beginPath(); ctx.ellipse(x + pupil[0] * 8, ey + pupil[1] * 10, 22, 31, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + pupil[0] * 8 + 7, ey + pupil[1] * 10 - 11, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#151515';
    } else if (eyes === 'wide') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(x, ey, 46, 54, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#151515';
      ctx.beginPath(); ctx.arc(x + pupil[0] * 18, ey + pupil[1] * 24, 16, 0, Math.PI * 2); ctx.fill();
    } else if (eyes === 'smug') {
      // párpado caído: media luna con línea recta arriba
      ctx.beginPath(); ctx.ellipse(x + pupil[0] * 6, ey + 6 + pupil[1] * 5, 17, 17, 0, 0, Math.PI); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 30, ey + 4 - side * 3); ctx.lineTo(x + 28, ey + 4 + side * 3); ctx.stroke();
      // ceja levantada en un lado
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.moveTo(x - 24, ey - 38 - (side > 0 ? 12 : 0)); ctx.quadraticCurveTo(x, ey - 50 - (side > 0 ? 14 : 0), x + 24, ey - 40 - (side > 0 ? 8 : 0)); ctx.stroke();
    } else if (eyes === 'happy') {
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(x, ey + 10, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    } else {
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x - 22, ey + 2); ctx.quadraticCurveTo(x, ey + 12, x + 22, ey + 2); ctx.stroke();
    }
  }
  // boca: cuando habla se abre y cierra
  const open = talk ? 0.35 + 0.65 * Math.abs(Math.sin(t * 13.5) * Math.cos(t * 5.1)) : 0;
  const mx = FACE_W * 0.5, my = FACE_H * 0.7;
  ctx.save(); ctx.translate(mx, my); ctx.scale(1.3, 1.3); ctx.translate(-mx, -my);
  ctx.lineWidth = 12;
  if (mouth === 'o') {
    ctx.beginPath(); ctx.ellipse(mx, my, 17, 22 + open * 8, 0, 0, Math.PI * 2); ctx.fill();
  } else if (mouth === 'flat' && !talk) {
    ctx.beginPath(); ctx.moveTo(mx - 24, my); ctx.lineTo(mx + 24, my); ctx.stroke();
  } else if (open > 0 || mouth === 'grin') {
    const w = mouth === 'grin' ? 52 : mouth === 'smirk' ? 34 : 40;
    const h = mouth === 'grin' ? 30 + open * 16 : 8 + open * 30;
    const off = mouth === 'smirk' ? 10 : 0;
    ctx.beginPath();
    ctx.moveTo(mx - w + off, my - 6 - (mouth === 'smirk' ? -4 : 0));
    ctx.quadraticCurveTo(mx + off, my - 2, mx + w + off, my - 8 - (mouth === 'smirk' ? 10 : 0));
    ctx.quadraticCurveTo(mx + off, my + h * 2, mx - w + off, my - 6 - (mouth === 'smirk' ? -4 : 0));
    ctx.closePath(); ctx.fill();
    // lengua
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#e0605a';
    ctx.beginPath(); ctx.ellipse(mx + off, my + h * 0.95, w * 0.55, h * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#151515';
  } else if (mouth === 'smirk') {
    ctx.beginPath(); ctx.moveTo(mx - 26, my + 2); ctx.quadraticCurveTo(mx + 4, my + 12, mx + 34, my - 12); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(mx - 30, my - 4); ctx.quadraticCurveTo(mx, my + 22, mx + 30, my - 4); ctx.stroke();
  }
  ctx.restore();
}
```

`src/Character.ts` (El personaje sobre el esqueleto de Quaternius. No cambies la lógica de pies, pose de reposo y mirada: es la que evita los brinquitos.):
```ts
import * as THREE from 'three';
import {GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {outlineMat, toon} from './materials';
import {drawFace, FACE_H, FACE_W} from './face';
import {actWeights, Clip, face, headLook} from './timeline';

// Personaje: esqueleto y movimientos de un modelo gratis (CC0, Quaternius),
// con un cuerpo nuevo hecho con código: cabeza redonda blanca con cara de dibujo,
// brazos y piernas finitos, abrigo y gorro. El cuerpo original se oculta.
export const PALETTE = {head: '#f6f3ec', coat: '#2f58a8', coatDark: '#22427f', legs: '#2a2a2e', shoes: '#c9352b', hands: '#f6f3ec', hat: '#f28a1e', hatBand: '#d46f0f'};

export type Character = {
  group: THREE.Group;
  worldParts: THREE.Group;
  update: (t: number, x: number, z: number, yaw: number) => void;
};

const V = () => new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function buildCharacter(gltf: GLTF): Character {
  const model = SkeletonUtils.clone(gltf.scene) as THREE.Group;
  const group = new THREE.Group();
  group.add(model);
  const worldParts = new THREE.Group();
  model.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.visible = false; });
  model.updateMatrixWorld(true);
  const bone = (n: string) => {
    const b = model.getObjectByName(n);
    if (!b) throw new Error('falta hueso ' + n);
    return b;
  };
  const wp = (n: string) => bone(n).getWorldPosition(V());

  const parts: THREE.Mesh[] = [];
  function part(geo: THREE.BufferGeometry, mat: THREE.Material, at: THREE.Matrix4, parent: THREE.Object3D, ol = 0.012) {
    const m = new THREE.Mesh(geo, mat);
    at.decompose(m.position, m.quaternion, m.scale);
    m.castShadow = true;
    if (ol > 0) { const o = new THREE.Mesh(geo, outlineMat(ol)); m.add(o); }
    model.add(m);
    m.updateMatrixWorld(true);
    parent.attach(m);
    parts.push(m);
    return m;
  }
  const capsuleBetween = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D, ol = 0.011) => {
    const len = a.distanceTo(b);
    const geo = new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 14);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
    const mtx = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    return part(geo, mat, mtx, parent, ol);
  };

  const mCoat = toon(PALETTE.coat), mCoatD = toon(PALETTE.coatDark), mLegs = toon(PALETTE.legs), mShoe = toon(PALETTE.shoes);
  const mHead = toon(PALETTE.head), mHat = toon(PALETTE.hat), mBand = toon(PALETTE.hatBand), mHand = toon(PALETTE.hands);

  // brazos (mangas del abrigo) y piernas
  for (const s of ['L', 'R']) {
    capsuleBetween(wp('UpperArm' + s), wp('LowerArm' + s), 0.05, mCoat, bone('UpperArm' + s));
    capsuleBetween(wp('LowerArm' + s), wp('Wrist' + s), 0.045, mCoat, bone('LowerArm' + s));
    // puño de la manga
    const w = wp('Wrist' + s), mid = wp('Middle1' + s);
    const dir = mid.clone().sub(w).normalize();
    const cuffAt = w.clone().addScaledVector(dir, -0.01);
    part(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 16), mCoatD, new THREE.Matrix4().compose(cuffAt, new THREE.Quaternion().setFromUnitVectors(UP, dir), new THREE.Vector3(1, 1, 1)), bone('LowerArm' + s), 0.01);
    // mano redonda tipo guante
    const hand = new THREE.SphereGeometry(0.068, 20, 14);
    hand.scale(1, 1.15, 0.85);
    part(hand, mHand, new THREE.Matrix4().compose(w.clone().addScaledVector(dir, 0.07), new THREE.Quaternion().setFromUnitVectors(UP, dir), new THREE.Vector3(1, 1, 1)), bone('Wrist' + s), 0.012);
    capsuleBetween(wp('UpperLeg' + s), wp('LowerLeg' + s), 0.042, mLegs, bone('UpperLeg' + s));
  }

  // abrigo: forma de campana del cuello a la cadera
  const neck = wp('Neck'), hips = wp('Hips');
  const top = neck.y + 0.02, bottom = hips.y - 0.17;
  const prof: THREE.Vector2[] = [];
  const pts: [number, number][] = [[0.0, 1.0], [0.1, 1.0], [0.155, 0.95], [0.185, 0.85], [0.185, 0.6], [0.2, 0.35], [0.235, 0.08], [0.24, 0.0], [0.0, 0.0]];
  for (const [r, f] of pts.reverse()) prof.push(new THREE.Vector2(r, bottom + (top - bottom) * f));
  const coatGeo = new THREE.LatheGeometry(prof, 28);
  coatGeo.scale(1, 1, 0.78);
  coatGeo.computeVertexNormals();
  const coatCenter = new THREE.Vector3((neck.x + hips.x) / 2, 0, (neck.z + hips.z) / 2 - 0.005);
  part(coatGeo, mCoat, new THREE.Matrix4().makeTranslation(coatCenter.x, 0, coatCenter.z), bone('Torso'), 0.013);
  // cuello del abrigo y botones
  part(new THREE.TorusGeometry(0.11, 0.035, 10, 24).rotateX(Math.PI / 2).scale(1, 1, 0.85), mCoatD, new THREE.Matrix4().makeTranslation(coatCenter.x, top - 0.005, coatCenter.z), bone('Chest'), 0.01);
  const zFront = (y: number) => {
    const f = (y - bottom) / (top - bottom);
    let r = 0.185;
    for (let i = 0; i < pts.length - 1; i++) { /* aproximado */ }
    if (f < 0.35) r = 0.2 + (0.35 - f) * 0.12;
    return coatCenter.z + r * 0.78 + 0.004;
  };
  for (const f of [0.72, 0.5, 0.28]) {
    const y = bottom + (top - bottom) * f;
    part(new THREE.SphereGeometry(0.022, 10, 8), mBand, new THREE.Matrix4().makeTranslation(coatCenter.x, y, zFront(y)), bone('Torso'), 0.006);
  }

  // cabeza grande y redonda
  const headB = bone('Head');
  const hp = wp('Head');
  const R = 0.35;
  const hc = new THREE.Vector3(hp.x, hp.y + R * 0.78, hp.z + 0.02);
  part(new THREE.SphereGeometry(R, 48, 32), mHead, new THREE.Matrix4().makeTranslation(hc.x, hc.y, hc.z), headB, 0.015);
  // cara: lámina curva pegada al frente de la cabeza, con textura dibujada en canvas
  const canvas = document.createElement('canvas');
  canvas.width = FACE_W; canvas.height = FACE_H;
  const ctx = canvas.getContext('2d')!;
  const faceTex = new THREE.CanvasTexture(canvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  const PHI = 1.9, TH0 = 0.36 * Math.PI, TH = 0.5 * Math.PI;
  const faceGeo = new THREE.SphereGeometry(R * 1.004, 40, 32, Math.PI / 2 - PHI / 2, PHI, TH0, TH);
  const faceMat = new THREE.MeshBasicMaterial({map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.copy(hc);
  faceMesh.renderOrder = 2;
  model.add(faceMesh); faceMesh.updateMatrixWorld(true); headB.attach(faceMesh);
  // gorro de lana con pompón (diseño propio)
  const hatGeo = new THREE.SphereGeometry(R * 1.035, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.36);
  part(hatGeo, mHat, new THREE.Matrix4().compose(hc.clone().add(new THREE.Vector3(0, 0.0, -0.01)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.18, 0, 0)), new THREE.Vector3(1, 1, 1)), headB, 0.014);
  const bandR = R * 1.035 * Math.sin(Math.PI * 0.36);
  const bandY = R * 1.035 * Math.cos(Math.PI * 0.36);
  const band = new THREE.TorusGeometry(bandR, 0.045, 12, 40).rotateX(Math.PI / 2).translate(0, bandY, 0);
  band.rotateX(-0.18);
  part(band, mBand, new THREE.Matrix4().makeTranslation(hc.x, hc.y, hc.z - 0.01), headB, 0.012);
  const pom = new THREE.Vector3(0, R * 1.08, 0).applyEuler(new THREE.Euler(-0.18, 0, 0)).add(hc);
  part(new THREE.SphereGeometry(0.075, 18, 12), mBand, new THREE.Matrix4().makeTranslation(pom.x, pom.y, pom.z - 0.01), headB, 0.012);

  // zapatos y pierna de abajo: siguen al hueso del pie (como el modelo original) para que el pie
  // apoyado no salte; la pierna se estira de la rodilla al tobillo cada cuadro.
  const LEG0 = 0.45;
  const shoes = ['L', 'R'].map((s) => {
    const lower = bone('LowerLeg' + s), foot = bone('Foot' + s);
    const footQ = foot.getWorldQuaternion(new THREE.Quaternion());
    const offQ = footQ.clone().invert();
    const geo = new THREE.SphereGeometry(0.08, 20, 14);
    geo.scale(0.95, 0.7, 1.55); geo.translate(0, 0.055, 0.05);
    const m = new THREE.Mesh(geo, mShoe);
    m.castShadow = true;
    m.add(new THREE.Mesh(geo, outlineMat(0.012)));
    worldParts.add(m);
    const legGeo = new THREE.CapsuleGeometry(0.038, LEG0, 6, 14);
    const leg = new THREE.Mesh(legGeo, mLegs);
    leg.castShadow = true;
    leg.add(new THREE.Mesh(legGeo, outlineMat(0.011)));
    worldParts.add(leg);
    return {m, leg, lower, foot, offQ};
  });
  // movimientos
  const mixer = new THREE.AnimationMixer(model);
  const clips: Record<Clip, THREE.AnimationAction> = {} as any;
  for (const c of ['Walk', 'Idle', 'Wave', 'Interact'] as Clip[]) {
    const clip = gltf.animations.find((a) => a.name.endsWith('|' + c))!;
    const act = mixer.clipAction(clip);
    act.play(); act.setEffectiveWeight(0);
    clips[c] = act;
  }
  // pose de reposo de cada hueso: se restaura antes de cada cuadro para que nada se acumule
  const bindPose: [THREE.Object3D, THREE.Vector3, THREE.Quaternion, THREE.Vector3][] = [];
  model.traverse((o) => { if ((o as THREE.Bone).isBone) bindPose.push([o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); });
  const tmpQ = new THREE.Quaternion(), tmpQ2 = new THREE.Quaternion(), charQ = new THREE.Quaternion();

  function update(t: number, x: number, z: number, yaw: number) {
    group.position.set(x, 0.042, z);
    group.rotation.set(0, yaw, 0);
    const ws = actWeights(t);
    const total: Record<string, {w: number; time: number}> = {};
    for (const w of ws) {
      if (!total[w.clip] || w.w > total[w.clip].w) total[w.clip] = {w: (total[w.clip]?.w ?? 0) + w.w, time: w.time};
      else total[w.clip].w += w.w;
    }
    for (const c of Object.keys(clips) as Clip[]) {
      const a = clips[c];
      const d = a.getClip().duration;
      const tt = total[c];
      a.setEffectiveWeight(tt ? tt.w : 0);
      a.time = tt ? ((tt.time % d) + d) % d : 0;
    }
    for (const [o, p, q, sc] of bindPose) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(sc); }
    mixer.update(0);
    group.updateMatrixWorld(true);
    // mirar hacia arriba / girar la cabeza
    const look = headLook(t);
    if (look.up || look.turn) {
      charQ.setFromEuler(new THREE.Euler(0, yaw, 0));
      const off = new THREE.Quaternion().setFromEuler(new THREE.Euler(-look.up, look.turn, 0, 'YXZ'));
      const offW = charQ.clone().multiply(off).multiply(charQ.clone().invert());
      const neckB = bone('Neck');
      for (const [b, k] of [[neckB, 0.4], [headB, 0.6]] as [THREE.Object3D, number][]) {
        const partial = new THREE.Quaternion().slerp(offW, k);
        b.getWorldQuaternion(tmpQ);
        b.parent!.getWorldQuaternion(tmpQ2);
        b.quaternion.copy(tmpQ2.invert().multiply(partial.multiply(tmpQ)));
        b.updateMatrixWorld(true);
      }
    }
    group.updateMatrixWorld(true);
    for (const s of shoes) {
      s.foot.getWorldPosition(s.m.position);
      s.foot.getWorldQuaternion(tmpQ);
      s.m.quaternion.copy(tmpQ.multiply(s.offQ));
      const knee = s.lower.getWorldPosition(new THREE.Vector3());
      const ankle = s.m.position.clone().add(new THREE.Vector3(0, 0.06, 0));
      const len = knee.distanceTo(ankle);
      s.leg.position.copy(knee).add(ankle).multiplyScalar(0.5);
      s.leg.quaternion.setFromUnitVectors(UP, ankle.clone().sub(knee).normalize());
      s.leg.scale.set(1, len / LEG0, 1);
    }
    const f = face(t);
    drawFace(ctx, f.eyes, f.mouth, f.talk, f.pupil, t);
    faceTex.needsUpdate = true;
  }
  return {group, worldParts, update};
}
```

`src/assets.ts`:
```ts
import * as THREE from 'three';
import {GLTF, GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {staticFile} from 'remotion';
export const MODEL_NAMES = ['adventurer', 'building_a', 'building_b', 'building_c', 'building_d', 'building_e', 'building_f', 'tree_oak', 'tree_autumn', 'bush', 'taxi', 'sedan', 'flower_red', 'crate', 'barrel'] as const;
export type Assets = Record<(typeof MODEL_NAMES)[number], GLTF>;
export async function loadAssets(): Promise<Assets> {
  const l = new GLTFLoader();
  l.setMeshoptDecoder(MeshoptDecoder);
  const out: any = {};
  await Promise.all(MODEL_NAMES.map(async (n) => { out[n] = await l.loadAsync(staticFile(`models/${n}.glb`)); }));
  return out;
}
```

`src/camera.ts` (Cámara por puntos clave (ángulo alrededor, altura, distancia, punto que mira, lente) con curvas suaves. Para un barrido rápido pon dos claves a 0,25-0,3 s y agrégalas a la lista de cortes de tangente y a whipBlur.):
```ts
import * as THREE from 'three';
import {T_FREEZE, T_IMPACT, T_RESUME, T_REW, T_REW_END, charPos} from './timeline';
// Cámara virtual: ángulo alrededor (az, grados), altura (el, grados), distancia (r), punto que mira y lente.
type K = {t: number; az: number; el: number; r: number; tg: [number, number, number] | 'char'; fov: number};
const KEYS: K[] = [
  {t: 0.0, az: 32, el: 6, r: 4.6, tg: 'char', fov: 50},
  {t: 1.6, az: 26, el: 7, r: 4.3, tg: 'char', fov: 50},
  {t: T_FREEZE, az: 22, el: 8, r: 4.7, tg: [0, 2.15, 0.15], fov: 52},
  {t: 3.5, az: 150, el: 13, r: 4.0, tg: [0, 2.2, 0.25], fov: 52},
  {t: 4.3, az: 245, el: 17, r: 3.8, tg: [0, 2.15, 0.25], fov: 52},
  {t: 5.15, az: 338, el: 9, r: 3.9, tg: [0.1, 1.85, 0.3], fov: 50},
  {t: 5.8, az: 362, el: 9, r: 4.8, tg: [0.35, 1.7, 0.8], fov: 50},
  {t: 7.15, az: 372, el: 9, r: 5.4, tg: [0.85, 1.65, 1.45], fov: 50},
  {t: 7.45, az: 336, el: -7, r: 5.8, tg: [0.5, 2.95, 0.95], fov: 56},
  {t: T_REW_END, az: 326, el: -5, r: 6.2, tg: [0.5, 3.3, 0.95], fov: 56},
  {t: T_RESUME - 0.05, az: 350, el: 6, r: 7.0, tg: [0.45, 3.0, 0.95], fov: 52},
  {t: T_IMPACT, az: 353, el: 6, r: 6.2, tg: [0.45, 1.9, 0.95], fov: 52},
  {t: 11.6, az: 370, el: 6, r: 4.2, tg: [0.95, 1.55, 1.6], fov: 50},
  {t: 14.0, az: 384, el: 5, r: 3.4, tg: [1.0, 1.6, 1.6], fov: 50},
];
function val(k: K, t: number): number[] {
  const tg = k.tg === 'char' ? (() => { const p = charPos(t); return [p.x, 1.45, p.z + 0.4]; })() : k.tg;
  return [k.az, k.el, k.r, tg[0], tg[1], tg[2], k.fov];
}
export function cameraAt(t: number) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const k0 = KEYS[i], k1 = KEYS[i + 1];
  const h = k1.t - k0.t;
  const u = Math.min(1, Math.max(0, (t - k0.t) / h));
  const p0 = val(k0, t), p1 = val(k1, t);
  const tan = (j: number) => {
    if (j <= 0 || j >= KEYS.length - 1) return p0.map(() => 0);
    const a = val(KEYS[j - 1], t), c = val(KEYS[j + 1], t);
    const dt = KEYS[j + 1].t - KEYS[j - 1].t;
    // la parada del tiempo y la vuelta rápida cortan la tangente para un arranque/parada limpios
    if ([T_FREEZE, 7.45, 7.15].includes(KEYS[j].t)) return p0.map(() => 0);
    return a.map((v, n) => (c[n] - v) / dt);
  };
  const m0 = tan(i), m1 = tan(i + 1);
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const v = p0.map((a, n) => h00 * a + h10 * h * m0[n] + h01 * p1[n] + h11 * h * m1[n]);
  let [az, el, r, tx, ty, tz, fov] = v;
  // pulso de mano (muy leve) y sacudida en el impacto
  const shake = Math.max(0, 1 - (t - T_IMPACT) / 0.45) * (t > T_IMPACT ? 1 : 0);
  tx += Math.sin(t * 1.7) * 0.02 + Math.sin(t * 47) * 0.05 * shake;
  ty += Math.sin(t * 1.3 + 1) * 0.015 + Math.cos(t * 53) * 0.05 * shake;
  const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
  const pos = new THREE.Vector3(tx + r * Math.cos(e) * Math.sin(a), ty + r * Math.sin(e), tz + r * Math.cos(e) * Math.cos(a));
  return {pos, target: new THREE.Vector3(tx, ty, tz), fov};
}
// desenfoque de los barridos rápidos (0..1)
export function whipBlur(t: number) {
  const b = (c: number, w: number) => Math.max(0, 1 - Math.abs(t - c) / w);
  return Math.max(b(7.3, 0.16), b(T_REW + 0.0, 0.0));
}
```

`src/Scene.tsx` (Escenario (calle de ejemplo con modelos CC0), maceta, pedazos, hojas, luces, mundo en gris y cámara. Cambia el escenario y los objetos por historia.):
```tsx
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {EffectComposer, Bloom, Vignette} from '@react-three/postprocessing';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Assets} from './assets';
import {buildCharacter} from './Character';
import {cameraAt} from './camera';
import {desaturable, outlineMat, toon, toonGradient, uSat} from './materials';
import {charPos, floatLift, FPS, POT_X, POT_Y0, POT_Z, potY, W_IMPACT, worldSat, worldTime, POT_DROP_W} from './timeline';

function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function prop(a: Assets, name: keyof Assets, s: number, x: number, y: number, z: number, ry = 0) {
  const o = SkeletonUtils.clone(a[name].scene);
  o.scale.setScalar(s); o.position.set(x, y, z); o.rotation.y = ry;
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (!m.isMesh) return;
    const old = m.material as THREE.MeshStandardMaterial;
    m.material = desaturable(toon(old.color, {map: old.map ?? null}));
    m.castShadow = true; m.receiveShadow = true;
  });
  return o;
}

function buildWorld(a: Assets) {
  const g = new THREE.Group();
  const flat = (w: number, d: number, color: string, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), desaturable(toon(color)));
    m.position.set(x, y - 0.05, z); m.receiveShadow = true; g.add(m); return m;
  };
  flat(200, 200, '#7fae5a', 0, -0.02, 0); // césped lejano
  flat(4.6, 120, '#d9d0c1', 0.1, 0.08, 0); // acera
  flat(0.18, 120, '#b9b0a2', 2.45, 0.12, 0); // bordillo
  flat(8.5, 120, '#4b4f58', 6.8, 0.0, 0); // calle
  flat(3.5, 120, '#d9d0c1', 12.8, 0.08, 0); // acera de enfrente
  for (let z = -60; z < 60; z += 4) flat(0.16, 1.8, '#f2e6b8', 6.8, 0.012, z); // líneas
  // losas de la acera
  for (let z = -40; z < 40; z += 1.5) flat(4.6, 0.03, '#c6bdae', 0.1, 0.09, z);
  // edificios de este lado (fachada mirando a la calle)
  const left: [keyof Assets, number][] = [['building_b', -14], ['building_d', -9.5], ['building_a', -5], ['building_f', 0], ['building_e', 5.5], ['building_b', 10.5], ['building_d', 15]];
  for (const [n, z] of left) g.add(prop(a, n, 5, -4.7, 0, z, Math.PI / 2));
  const right: [keyof Assets, number][] = [['building_c', -12], ['building_a', -7], ['building_f', -2], ['building_b', 3], ['building_d', 8], ['building_e', 13.5]];
  for (const [n, z] of right) g.add(prop(a, n, 5, 17.3, 0, z, -Math.PI / 2));
  // balcón de donde cae la maceta
  const bal = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 2.4), desaturable(toon('#e9e2d6')));
  bal.position.set(-0.85, POT_Y0 - 0.16 - 0.08, POT_Z + 0.1); bal.castShadow = bal.receiveShadow = true; g.add(bal);
  const balOl = new THREE.Mesh(bal.geometry, outlineMat(0.02)); bal.add(balOl);
  // árboles, coches y detalles
  for (const [n, z, s] of [['tree_autumn', -7, 3.2], ['tree_oak', 9.8, 3.4], ['tree_autumn', 13, 3.0], ['tree_oak', -16, 3.2]] as [keyof Assets, number, number][]) g.add(prop(a, n, s, 2.0, 0.1, z));
  g.add(prop(a, 'taxi', 1.55, 3.7, 0, -4.2, 0));
  g.add(prop(a, 'sedan', 1.55, 3.7, 0, 7.8, Math.PI));
  g.add(prop(a, 'sedan', 1.55, 10.2, 0, -14, 0));
  for (const z of [-3.2, -2.4, 8.6]) g.add(prop(a, 'bush', 3, -2.0, 0.08, z));
  for (const z of [-2.8, 9.2]) g.add(prop(a, 'flower_red', 2.5, -1.9, 0.08, z));
  const floaters: THREE.Object3D[] = [];
  for (const [n, x, z] of [['crate', -1.6, -9], ['barrel', -1.3, -1.8], ['crate', 3.0, 1.5]] as [keyof Assets, number, number][]) { const o = prop(a, n, 1.6, x, 0.08, z); o.userData.base = o.position.clone(); g.add(o); floaters.push(o); }
  g.userData.floaters = floaters;
  // faroles
  const poleMat = desaturable(toon('#2c3138'));
  for (const z of [-10, -4.5, 12]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), poleMat); p.position.set(2.2, 2.1, z); p.castShadow = true; g.add(p);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), desaturable(toon('#fff2c4', {emissive: new THREE.Color('#5a4a20')}))); l.position.set(2.2, 4.3, z); g.add(l);
  }
  return g;
}

function buildPot() {
  const g = new THREE.Group();
  const pts = [[0.0, 0], [0.11, 0], [0.13, 0.03], [0.17, 0.26], [0.19, 0.27], [0.19, 0.32], [0.16, 0.32], [0.155, 0.29], [0.0, 0.29]].map(([r, y]) => new THREE.Vector2(r, y - 0.16));
  const geo = new THREE.LatheGeometry(pts, 28);
  const pot = new THREE.Mesh(geo, toon('#cf6a3c'));
  pot.add(new THREE.Mesh(geo, outlineMat(0.012)));
  g.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 24), toon('#4a2f1e')); soil.position.y = 0.12; g.add(soil);
  const leaf = toon('#3f9a45');
  const plant = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8).scale(0.55, 1.4, 0.3), leaf);
    const a = (i / 6) * Math.PI * 2;
    l.position.set(Math.cos(a) * 0.06, 0.2, Math.sin(a) * 0.06); l.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    l.add(new THREE.Mesh(l.geometry, outlineMat(0.008)));
    plant.add(l);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), leaf); stem.position.y = 0.26; plant.add(stem);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), toon('#e8333f')); fl.position.y = 0.39; fl.add(new THREE.Mesh(fl.geometry, outlineMat(0.008))); plant.add(fl);
  const fc = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), toon('#ffd23f')); fc.position.set(0, 0.4, 0.05); plant.add(fc);
  g.add(plant);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return {g, plant, potMesh: pot};
}

function buildShards() {
  const r = rng(7);
  const g = new THREE.Group();
  const items: {m: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3}[] = [];
  const terra = toon('#cf6a3c'), soilM = toon('#4a2f1e');
  for (let i = 0; i < 22; i++) {
    const soil = i >= 15;
    const geo = soil ? new THREE.IcosahedronGeometry(0.035 + r() * 0.03, 0) : new THREE.BoxGeometry(0.05 + r() * 0.08, 0.025, 0.04 + r() * 0.07);
    const m = new THREE.Mesh(geo, soil ? soilM : terra);
    if (!soil) m.add(new THREE.Mesh(geo, outlineMat(0.006)));
    m.castShadow = true;
    const a = r() * Math.PI * 2, s = 0.8 + r() * 2.2;
    items.push({m, v: new THREE.Vector3(Math.cos(a) * s, 1.2 + r() * 2.4, Math.sin(a) * s), spin: new THREE.Vector3(r() * 14 - 7, r() * 14 - 7, r() * 14 - 7)});
    g.add(m);
  }
  return {g, items};
}

function buildLeaves() {
  const N = 110;
  const geo = new THREE.PlaneGeometry(0.11, 0.07);
  const mat = desaturable(toon('#ffffff', {side: THREE.DoubleSide}));
  const inst = new THREE.InstancedMesh(geo, mat, N);
  const r = rng(3);
  const cols = ['#f2a72b', '#e8742a', '#f5c842', '#d9552b'];
  const seeds = Array.from({length: N}, (_, i) => {
    inst.setColorAt(i, new THREE.Color(cols[i % 4]));
    return {x: -2 + r() * 6.5, y: r() * 7, z: -3.5 + r() * 7.5, p: r() * 10, s: 0.35 + r() * 0.3};
  });
  return {inst, seeds};
}

export const Scene: React.FC<{frame: number; assets: Assets}> = ({frame, assets}) => {
  const t = frame / FPS;
  const W = worldTime(t);
  const {camera, gl, scene} = useThree();
  const S = useMemo(() => {
    const root = new THREE.Group();
    const world = buildWorld(assets);
    root.add(world);
    const ch = buildCharacter(assets.adventurer);
    ch.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true; });
    root.add(ch.group); root.add(ch.worldParts);
    const pot = buildPot(); root.add(pot.g);
    const shards = buildShards(); root.add(shards.g);
    const leaves = buildLeaves(); root.add(leaves.inst);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, depthWrite: false}));
    root.add(ring);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#000', transparent: true, opacity: 0.25, depthWrite: false}));
    root.add(blob);
    // cielo degradado
    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {uSat},
      vertexShader: 'varying vec3 vp; void main(){ vp = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uSat; varying vec3 vp; void main(){ float h = normalize(vp).y; vec3 c = mix(vec3(0.98,0.86,0.72), vec3(0.42,0.66,0.95), smoothstep(-0.05,0.45,h)); c = mix(vec3(dot(c, vec3(0.299,0.587,0.114))), c, uSat); gl_FragColor = vec4(c,1.0); }',
    }));
    root.add(sky);
    const hemi = new THREE.HemisphereLight('#dcecff', '#9a8a72', 2.1);
    const sun = new THREE.DirectionalLight('#fff1d8', 2.6);
    sun.position.set(7, 13, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40});
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
    root.add(hemi, sun, sun.target);
    return {root, ch, pot, shards, leaves, ring, blob, sun, sky};
  }, [assets]);

  useEffect(() => {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.12;
    scene.fog = new THREE.Fog('#d8dfe8', 28, 85);
    scene.background = new THREE.Color('#9cc3ef');
  }, [gl, scene]);

  // ---- actualizar este cuadro ----
  const sat = worldSat(t);
  uSat.value = sat;
  if (scene.fog) {
    const fc = new THREE.Color('#d8dfe8'); const l = fc.r * 0.299 + fc.g * 0.587 + fc.b * 0.114;
    (scene.fog as THREE.Fog).color.setRGB(l + (fc.r - l) * sat, l + (fc.g - l) * sat, l + (fc.b - l) * sat);
  }
  const cp = charPos(t);
  S.ch.update(t, cp.x, cp.z, cp.yaw);
  S.sun.target.position.set(cp.x, 0, cp.z); S.sun.position.set(cp.x + 7, 13, cp.z + 9);

  // maceta
  const broken = W >= W_IMPACT;
  const py = potY(W);
  S.pot.g.visible = !broken;
  S.pot.g.position.set(POT_X, py, POT_Z);
  const fallT = Math.max(0, W - POT_DROP_W);
  S.pot.g.rotation.set(fallT * 0.9, 0, fallT * 1.4);
  // sombra que crece a medida que la maceta baja
  S.blob.visible = !broken;
  S.blob.position.set(POT_X, 0.115, POT_Z);
  const near = 1 - Math.min(1, (py - 0.2) / 8);
  S.blob.scale.setScalar(0.4 + near * 0.9);
  (S.blob.material as THREE.MeshBasicMaterial).opacity = 0.08 + 0.3 * near;
  // pedazos
  S.shards.g.visible = broken;
  if (broken) {
    const dt = W - W_IMPACT;
    for (const it of S.shards.items) {
      const tl = (it.v.y + Math.sqrt(it.v.y * it.v.y + 2 * 9.8 * 0.08)) / 9.8;
      const ta = Math.min(dt, tl);
      const slide = dt > tl ? (1 - Math.exp(-(dt - tl) * 5)) * 0.18 : 0;
      it.m.position.set(POT_X + it.v.x * (ta + slide), Math.max(0.11, 0.18 + it.v.y * ta - 4.9 * ta * ta), POT_Z + it.v.z * (ta + slide));
      it.m.rotation.set(it.spin.x * ta, it.spin.y * ta, it.spin.z * ta);
    }
  }
  // la planta sale volando y cae de lado
  if (broken) {
    const dt = W - W_IMPACT;
    S.pot.g.visible = true;
    S.pot.potMesh.visible = false;
    S.pot.g.children.forEach((c) => { if (c !== S.pot.plant) c.visible = false; });
    const tl = 0.62, ta = Math.min(dt, tl);
    S.pot.g.position.set(POT_X - 0.6 * ta, Math.max(0.12, 0.05 + 2.8 * ta - 4.9 * ta * ta), POT_Z + 0.4 * ta);
    S.pot.g.rotation.set(0, 0, Math.min(1, ta / tl) * 1.45);
  } else {
    S.pot.potMesh.visible = true;
    S.pot.g.children.forEach((c) => (c.visible = true));
  }
  // anillo de golpe
  const rt = (W - W_IMPACT) / 0.4;
  S.ring.visible = rt > 0 && rt < 1;
  S.ring.position.set(POT_X, 0.13, POT_Z);
  S.ring.scale.setScalar(0.2 + rt * 1.6);
  (S.ring.material as THREE.MeshBasicMaterial).opacity = (1 - rt) * 0.8;
  // hojas que caen (congeladas cuando el mundo para)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  S.leaves.seeds.forEach((s, i) => {
    const y = (((s.y - s.s * W) % 7) + 7) % 7 + 0.15 + floatLift(t) * 0.5;
    const x = s.x + 0.35 * Math.sin(W * 1.3 + s.p);
    const z = s.z + 0.25 * Math.cos(W * 1.1 + s.p);
    e.set(s.p + W * 2.1, s.p * 2 + W * 1.3, Math.sin(W * 2 + s.p));
    m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e), new THREE.Vector3(1, 1, 1));
    S.leaves.inst.setMatrixAt(i, m4);
  });
  S.leaves.inst.instanceMatrix.needsUpdate = true;
  // gravedad apagada: los objetos sueltos suben y giran (y las hojas suben también)
  const lift = floatLift(t);
  (S.root.children[0].userData.floaters as THREE.Object3D[]).forEach((o, i) => {
    o.position.y = o.userData.base.y + lift * (0.8 + 0.3 * i);
    o.rotation.set(lift * 0.4 * (i % 2 ? 1 : -1), lift * 0.3, lift * 0.25);
  });
  // cámara
  const cam = cameraAt(t);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.copy(cam.pos);
  pc.lookAt(cam.target);
  if (pc.fov !== cam.fov) { pc.fov = cam.fov; pc.updateProjectionMatrix(); }
  pc.near = 0.05; pc.far = 200; pc.updateProjectionMatrix();
  S.sky.position.copy(cam.pos);

  return (
    <>
      <primitive object={S.root} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.35} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur radius={0.6} />
        <Vignette offset={0.25} darkness={0.55} />
      </EffectComposer>
    </>
  );
};
```

`src/Video.tsx` (Capas 2D encima del 3D: marcador del reloj, burbuja, destellos, contador, subtítulos, desenfoque de barridos.):
```tsx
import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Assets, loadAssets} from './assets';
import {Scene} from './Scene';
import {whipBlur} from './camera';
import {CAPTION_END, CAPTIONS, clockState, COUNTERS, FPS, T_FREEZE, T_IMPACT, T_RESUME, worldTime} from './timeline';

const fontCss = `
@font-face{font-family:'Mont';font-weight:600;src:url(${staticFile('fonts/montserrat-latin-600-normal.woff2')}) format('woff2');}
@font-face{font-family:'Mont';font-weight:800;src:url(${staticFile('fonts/montserrat-latin-800-normal.woff2')}) format('woff2');}`;
const YEL = '#ffd23f';

const Hud: React.FC<{t: number}> = ({t}) => {
  const st = clockState(t);
  const w = Math.max(0, worldTime(t));
  const icon = st === 'CORRE' ? '▶' : st === 'ATRÁS' ? '◀◀' : '❚❚';
  const pop = t >= T_FREEZE && t < T_FREEZE + 0.2 ? 1 + 0.15 * Math.sin(((t - T_FREEZE) / 0.2) * Math.PI) : 1;
  return (
    <div style={{position: 'absolute', top: 175, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{transform: `scale(${pop})`, display: 'flex', alignItems: 'center', gap: 34, padding: '18px 40px', borderRadius: 60, background: 'rgba(16,28,58,0.88)', border: `5px solid ${YEL}`, boxShadow: '0 6px 24px rgba(0,0,0,0.45)', color: '#fff', fontFamily: 'Mont', fontWeight: 800, fontSize: 44, letterSpacing: 2}}>
        <span style={{color: YEL}}>{icon}</span>
        <span style={{minWidth: 210}}>{st}</span>
        <span style={{fontFamily: 'monospace', fontWeight: 700, fontSize: 46, color: '#e8eefc'}}>{w.toFixed(2)}s</span>
      </div>
    </div>
  );
};

const Captions: React.FC<{t: number}> = ({t}) => {
  let g = -1;
  for (let i = 0; i < CAPTIONS.length; i++) if (t >= CAPTIONS[i].t) g = i;
  if (g < 0 || t > CAPTION_END) return null;
  const next = CAPTIONS[g + 1]?.t ?? CAPTION_END;
  if (t > next - 0.02) return null;
  const words = CAPTIONS[g].words.filter(([, wt]) => t >= wt);
  return (
    <div style={{position: 'absolute', top: '62%', left: 60, right: 60, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0 26px'}}>
      {words.map(([w, wt], i) => {
        const key = w.startsWith('*');
        const k = Math.min(1, (t - wt) / 0.12);
        const s = 0.6 + 0.4 * k + 0.12 * Math.sin(k * Math.PI);
        return (
          <span key={i} style={{display: 'inline-block', transform: `scale(${s})`, fontFamily: 'Mont', fontWeight: 800, fontSize: 104, lineHeight: 1.15, color: key ? YEL : '#fff', WebkitTextStroke: '10px #111', paintOrder: 'stroke fill', textShadow: '0 8px 18px rgba(0,0,0,0.55)'}}>
            {w.replace(/\*/g, '')}
          </span>
        );
      })}
    </div>
  );
};

// burbuja de cristal que marca la parada del tiempo
const Bubble: React.FC<{t: number}> = ({t}) => {
  const u = (t - T_FREEZE) / 0.32;
  if (u < 0 || u > 1) return null;
  const size = 200 + u * 2600;
  return (
    <div style={{position: 'absolute', left: '50%', top: '37%', width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: '50%', opacity: 1 - u * u,
      border: `${10 + 20 * (1 - u)}px solid rgba(220,240,255,0.85)`, boxShadow: '0 0 60px 20px rgba(160,210,255,0.6), inset 0 0 120px 40px rgba(200,230,255,0.45)', background: 'radial-gradient(circle, rgba(255,255,255,0) 55%, rgba(190,225,255,0.25) 80%, rgba(255,255,255,0.5) 100%)'}} />
  );
};

// contador grande: sube rápido y frena al llegar (como "200+ PEDIDOS" del original)
const Counter: React.FC<{t: number}> = ({t}) => {
  const c = COUNTERS.find(([a, b]) => t >= a && t < b + 1.2);
  if (!c) return null;
  const [a, b, from, to, label] = c;
  const u = Math.min(1, (t - a) / (b - a));
  const v = Math.round(from + (to - from) * (1 - (1 - u) ** 3));
  const pop = 1 + 0.08 * Math.sin(Math.min(1, (t - a) / 0.25) * Math.PI);
  return (
    <div style={{position: 'absolute', top: '30%', left: 0, right: 0, textAlign: 'center', transform: `scale(${pop})`, fontFamily: 'Mont', fontWeight: 800, color: YEL, WebkitTextStroke: '12px #111', paintOrder: 'stroke fill', textShadow: '0 10px 24px rgba(0,0,0,0.5)'}}>
      <div style={{fontSize: 260, lineHeight: 1}}>{v}{u >= 1 ? '+' : ''}</div>
      <div style={{fontSize: 70, color: '#fff'}}>{label}</div>
    </div>
  );
};

const Flash: React.FC<{t: number}> = ({t}) => {
  const f = (c: number, d: number, a: number) => (t >= c && t < c + d ? a * (1 - (t - c) / d) : 0);
  const o = Math.max(f(T_RESUME, 0.22, 0.85), f(T_IMPACT, 0.15, 0.35), f(T_FREEZE, 0.08, 0.5));
  return o > 0 ? <AbsoluteFill style={{background: '#fffbe8', opacity: o}} /> : null;
};

export const Prueba: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const {width, height} = useVideoConfig();
  const [a, setA] = useState<Assets | null>(null);
  const [h] = useState(() => delayRender('modelos', {timeoutInMilliseconds: 120000}));
  useEffect(() => { loadAssets().then((x) => { setA(x); continueRender(h); }); }, [h]);
  const blur = whipBlur(t);
  return (
    <AbsoluteFill style={{backgroundColor: '#9cc3ef'}}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{filter: blur > 0 ? `blur(${blur * 14}px)` : undefined, transform: blur > 0 ? `scaleX(${1 + blur * 0.04})` : undefined}}>
        {a && (
          <ThreeCanvas width={width} height={height} gl={{antialias: true, powerPreference: 'high-performance'}} camera={{fov: 50, near: 0.05, far: 200, position: [0, 2, 5]}}>
            <Scene frame={frame} assets={a} />
          </ThreeCanvas>
        )}
      </AbsoluteFill>
      <Bubble t={t} />
      <Flash t={t} />
      <Hud t={t} />
      <Counter t={t} />
      <Captions t={t} />
    </AbsoluteFill>
  );
};
```

`tools/audio.py` (sonido con código: música que se frena como cinta, zumbido en la parada, cinta al rebobinar, whooshes, golpe, pasos y "pop" por palabra; copia los tiempos de `timeline.ts` en las constantes y listas de arriba; necesita `audio/impact.wav` y `audio/land.wav` del paso de montaje):
```python
# Sonido de la prueba, hecho con código: música simple, parada de cinta, rebobinado, golpes.
import numpy as np, wave, sys
SR=48000; DUR=14.0; N=int(SR*DUR)
T_FREEZE,T_REW,T_REW_END,T_RESUME=2.4,7.6,8.6,9.4
SEG=[(0,1),(1.6,0.45),(T_FREEZE,0),(T_REW,-0.65),(T_REW_END,0),(T_RESUME,1)]
def speed(t):
    s=SEG[0][1]
    for i in range(1,len(SEG)):
        ts,v=SEG[i]; p=SEG[i-1][1]; r=0.0001 if ts in (T_FREEZE,T_RESUME) else 0.15
        if t>=ts: s=p+(v-p)*min(1,max(0,(t-ts)/r))
    return s
w=0; T_IMPACT=None
for i in range(int(14*600)):
    t=(i+0.5)/600; w+=speed(t)/600
    if T_IMPACT is None and t>T_RESUME and w>=1+((8.05-0.16)/4.9)**0.5: T_IMPACT=t
print('impact',T_IMPACT)
t=np.arange(N)/SR
L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(1)
def add(sig,start,gain=1.0,pan=0.0):
    i=int(start*SR); sig=sig[:max(0,N-i)]
    L[i:i+len(sig)]+=sig*gain*(1-pan)/1; R[i:i+len(sig)]+=sig*gain*(1+pan)/1
def env(n,a,d):
    e=np.ones(n); na=int(a*SR); e[:na]=np.linspace(0,1,na) if na>0 else 1
    e*=np.exp(-np.arange(n)/SR/d); return e
def lp(x,k):  # promedio móvil simple
    c=np.cumsum(np.insert(x,0,0)); y=(c[k:]-c[:-k])/k; return np.concatenate([y,np.zeros(k-1)])
# --- música: pulso alegre (pluck) 116 bpm, se toca en "tiempo de música" que sigue al reloj del mundo ---
bpm=116; beat=60/bpm
notes=[60,64,67,72,69,67,64,62, 60,64,67,71,72,71,67,64]
bass=[48,48,45,45,41,41,43,43]
def pluck(freq,dur=0.5):
    n=int(dur*SR); tt=np.arange(n)/SR
    s=(np.sin(2*np.pi*freq*tt)+0.45*np.sin(4*np.pi*freq*tt)+0.2*np.sin(6*np.pi*freq*tt))*np.exp(-tt*7)
    return s
mus=np.zeros(int(SR*30))
for k in range(int(30/(beat/2))):
    st=int(k*beat/2*SR); f=440*2**((notes[k%16]-69)/12)
    s=pluck(f,0.45)*0.16; mus[st:st+len(s)]+=s[:len(mus)-st]
    if k%2==0:
        fb=440*2**((bass[(k//2)%8]-69)/12); sb=pluck(fb,0.6)*0.22; mus[st:st+len(sb)]+=sb[:len(mus)-st]
    if k%4==2:  # palmada
        n=int(0.08*SR); c=rng.standard_normal(n)*np.exp(-np.arange(n)/SR/0.02)*0.08; mus[st:st+n]+=c
# reproducir la música siguiendo una "posición" que se frena, se para, va atrás y vuelve
pos=np.zeros(N); p=0.0
for i in range(N):
    tt=i/SR; sp=speed(tt)
    if T_FREEZE<=tt<T_FREEZE+0.35: sp=max(0,1-(tt-T_FREEZE)/0.35)*0.45  # parada de cinta
    elif T_FREEZE+0.35<=tt<T_REW: sp=0
    elif T_REW<=tt<T_REW_END: sp=-1.6
    elif T_REW_END<=tt<T_RESUME: sp=0
    p+=sp/SR; pos[i]=max(0,p)
idx=pos*SR; i0=np.floor(idx).astype(int); fr=idx-i0
mtrack=mus[i0]*(1-fr)+mus[np.minimum(i0+1,len(mus)-1)]*fr
quiet=((t>=T_FREEZE+0.35)&(t<T_REW))|((t>=T_REW_END)&(t<T_RESUME))
mtrack[quiet]=0
add(mtrack,0,1.0)
# --- ambiente de calle (ruido suave) que se apaga en la parada ---
amb=lp(rng.standard_normal(N),60)*0.5
amask=np.ones(N); amask[(t>=T_FREEZE)&(t<T_RESUME)]=0.08
amask=lp(amask,2400)+0.0
add(amb*amask,0,0.35)
# --- parada: golpe grave + cristal ---
n=int(1.2*SR); tt=np.arange(n)/SR
boom=np.sin(2*np.pi*(90*np.exp(-tt*2.5))*tt)*np.exp(-tt*3)*0.9
glass=sum(np.sin(2*np.pi*f*tt+ph)*np.exp(-tt*2.2)*0.07 for f,ph in [(1760,0),(2349,1),(3136,2),(4186,0.5)])
add(boom+glass,T_FREEZE,0.8)
# zumbido suave mientras está todo parado
hum_n=int((T_REW-T_FREEZE)*SR); tt=np.arange(hum_n)/SR
hum=(np.sin(2*np.pi*220*tt)+np.sin(2*np.pi*331*tt)*0.6)*0.025*(1+0.3*np.sin(2*np.pi*0.7*tt))
hum*=np.minimum(1,tt/0.6)*np.minimum(1,(tt[::-1])/0.3)
add(hum,T_FREEZE+0.2,1.0)
hum2=hum[:int((T_RESUME-T_REW_END)*SR)]; add(hum2*np.minimum(1,np.arange(len(hum2))/SR/0.2),T_REW_END,1.0)
# --- rebobinado: barrido de cinta hacia atrás ---
n=int((T_REW_END-T_REW)*SR); tt=np.arange(n)/SR
f=300+1400*(tt/tt[-1])**1.5
rew=np.sin(2*np.pi*np.cumsum(f)/SR)*0.12*(0.6+0.4*np.sin(2*np.pi*18*tt))
rew+=lp(rng.standard_normal(n),8)*0.12*np.sin(np.pi*tt/tt[-1])
add(rew*np.minimum(1,tt/0.05)*np.minimum(1,(tt[::-1])/0.05),T_REW,0.9)
# --- barridos (whoosh) ---
def whoosh(d=0.45,g=0.5):
    n=int(d*SR); tt=np.arange(n)/SR; x=rng.standard_normal(n)
    x=lp(x,6)-lp(x,40); return x*np.sin(np.pi*tt/d)**2*g
add(whoosh(0.4,0.9),7.12,1.0,0.3)
add(whoosh(0.5,0.9),T_RESUME-0.15,1.0,-0.2)
add(whoosh(0.35,0.5),5.2,0.6,0.2)
# --- golpe de la maceta ---
imp=np.array(np.frombuffer(wave.open('audio/impact.wav').readframes(10**8),dtype=np.int16),dtype=float)/32768
n=int(0.9*SR); tt=np.arange(n)/SR
crash=lp(rng.standard_normal(n),3)*np.exp(-tt*9)*0.5
shards=sum((rng.standard_normal(n)*np.exp(-np.maximum(0,tt-d)*30)*(tt>d))*0.06 for d in [0.03,0.08,0.12,0.19,0.27,0.33])
thud=np.sin(2*np.pi*70*tt)*np.exp(-tt*10)*0.8
add(crash+shards+thud,T_IMPACT,0.9)
add(imp,T_IMPACT,0.7)
# pasos al caminar
step=np.array(np.frombuffer(wave.open('audio/land.wav').readframes(10**8),dtype=np.int16),dtype=float)/32768
for st in list(np.arange(0.0,2.4,0.665))+list(np.arange(5.75,6.95,0.665)): add(step,st,0.12,0.1)
# "pop" de cada palabra del subtítulo
words=[0.2,0.45,0.95,1.1,2.45,2.62,3.35,3.6,4.5,4.7,5.65,5.95,6.1,7.62,7.75,7.9,8.5,8.65,9.45,9.8,11.0,11.25,11.55]
n=int(0.05*SR); tt=np.arange(n)/SR
pop=np.sin(2*np.pi*(900-5000*tt)*tt)*np.exp(-tt*80)*0.12
for wt in words: add(pop,wt,1.0)
# final
mix=np.stack([L,R],1)
mix/=max(1e-6,np.abs(mix).max())/0.89
fade=np.ones(N); fade[-int(0.5*SR):]=np.linspace(1,0,int(0.5*SR)); mix*=fade[:,None]
out=wave.open(sys.argv[1],'wb'); out.setnchannels(2); out.setsampwidth(2); out.setframerate(SR)
out.writeframes((mix*32767).astype(np.int16).tobytes()); out.close()
print('ok')
```

## 7. Antes de entregar

- Corre la revisión numérica de fluidez y mira 8-12 cuadros sueltos.
- Que la cara se vea cuando habla, que el texto no tape la cara, que el marcador no quede debajo de la interfaz de la app (deja ~170 px arriba).
- Que el número del marcador cuadre con lo que pasa (PARADO no cambia, ATRÁS baja, DESLIZA sube muy poco).
- Que el final empalme con el inicio si el usuario quiere bucle.
- Di la duración, los efectos usados, que los modelos son CC0 (Quaternius y Kenney, sin crédito obligatorio) y lo que no pudiste hacer.
