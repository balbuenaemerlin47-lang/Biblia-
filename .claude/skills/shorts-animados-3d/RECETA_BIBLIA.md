# Receta fija: shorts bíblicos (aprobada con «David y Goliat» v3)

Esta es la edición que el dueño del canal aprobó («ahora sí estamos hablando»). **Cada tema nuevo se hace igual**, sin
preguntar de nuevo por estilo, ritmo o movimientos. La plantilla de código es `src/videos/david/` (cópiala a
`src/videos/<tema>/` y cambia solo historia, personajes y escenario).

## Formato
- Vertical 1080x1920, 30 fps, 55-65 s, español neutro, voz ElevenLabs (George `JBFqnCBsd6RMkjVDRZzb`,
  eleven_multilingual_v2, con timestamps). Gancho en las primeras palabras, sin saludos, sin «hola».
- Guion de ~200 palabras con esta forma: gancho paradójico (1 frase) → contexto con 1-2 cifras → conflicto →
  giro/acción → **dato curioso explicado con una comparación moderna** (escena aparte, p. ej. de noche) → remate que
  vuelve al gancho. Cita la fuente bíblica en GUION.md.
- 3-4 rótulos discretos arriba (cifras: lugar/fecha, peso, días, velocidad).
- Antes del render final: mostrar guion + fotogramas de prueba y esperar OK.

## Cámara (lo que hizo la diferencia en la v3)
- Unos **7 movimientos cada 10 s** (referencia: 6). Cada toma tiene 3-6 claves (`{ f: W("palabra") ± n, pos, look, fov, roll, e }`),
  ancladas a palabras.
- **Golpes de zoom** (fov −8..−12 en 10-14 cuadros) en cada palabra fuerte del guion (cifras, nombres, el remate).
- **Inclinación (roll)** de ±3..7° en casi todas las claves, cambiando de signo entre golpes.
- Planos variados: primerísimo plano de cara, contrapicado a ras de suelo, objeto en detalle (quesos, piedras),
  subida de pies a cabeza, sobre el hombro, grúa amplia sobre el ejército.
- Cambios de toma: **deslizamiento** (la cámara sigue, 6 cuadros de fundido), **látigo** (paneo con desenfoque
  horizontal) o **destello blanco** de 4 cuadros. Nunca fundidos lentos.
- **Temblor** de imagen en cada impacto (signo alterno cada cuadro, 7-9 cuadros).
- Comprueba sin renderizar: `node scripts/medir_camara.mjs src/videos/<tema>/story.ts` → objetivo: mueve ≥ 70 %,
  mediana 4-5 px/f, picos ≤ ~80 px/f, ninguna toma «quieta» > 10 %. Ojo: `W("palabra", n)` cuenta apariciones;
  un número mal puesto desordena las claves (síntoma: toma con mediana 0 o «quieta» alta).

## Personajes (gestos en casi cada frase)
- `act.ts`: una pista de «beats» por personaje: `[W(palabra) - 2, { expr, headTilt, tilt, look, wave, raise, hop }]`.
  Cambio instantáneo 0-3 cuadros antes de la palabra. Cada frase del narrador sobre un personaje = un gesto nuevo.
- Los que «hablan» en citas mueven la boca palabra por palabra (`mouthOpen(f, QUOTES.x)`).
- Saltitos (`hop` 0.05-0.14 m) en alegría/sorpresa; brazo arriba (`wave`) en «Yo voy», victorias, saludos.
- Grupos (filas de soldados, multitudes) reaccionan al mismo beat con desfase de 0-3 cuadros y lado alterno.
- Caminar con rebote (bob 3.5 %/2.4 %), corredores rápidos con brazos agitados. Parpadeos cada 0.5-2.3 s.

## Luz y color
- Arco del día por toma (`timeOf`): mañana cálida → día → mediodía duro (conflicto) → noche (dato curioso) →
  atardecer dorado (victoria/final). Grade con más contraste (GRADE_DAY3 / GRADE_DUEL).
- Escenario lleno: arbustos, rocas, estandartes, fogatas con humo, campamentos; hierba sin repetición visible.

## Sonido y entrega
- `scripts/voz_corrida.py` (recorta pausas), `scripts/sonido_<tema>.py` (música + efectos anclados a palabras:
  whoosh en cada cambio de toma, golpes en impactos), `scripts/mezcla_<tema>.sh` (−14 LUFS, −1.5 dBTP).
- Render: `REMOTION_CHROME=/opt/pw-browsers/chromium_headless_shell bash scripts/render_paralelo.sh <Comp> <cuadros> 6 out/video.mp4`
  (lánzalo en segundo plano con timeout largo; si se corta, vuelve a renderizar solo los tramos que faltan).
- Mezcla final con ffmpeg (`-fps_mode passthrough`, CRF 19-20, < 100 MB) en `salidas/<tema>.mp4`, push a la rama.
- Entregar también: título (3 opciones), descripción con cita bíblica y pregunta para comentarios, 8 hashtags
  (#Shorts primero) y portada vertical 1080x1920 con el gancho en texto grande (Inter Display Black, borde negro).

## Encuadre y nitidez (corrección del short de la Torre Eiffel)
- **Nunca cortar caras.** Ningún encuadre de personaje puede ser más estrecho que ~1,05 m (el doble de una cabeza):
  `story.ts` aplica `guard()` a cada clave (`MINW = 1.05`), que aleja la cámara si hace falta. Solo los insertos de
  objetos (periódico, carta, maleta, certificado) llevan `ins: true` y quedan libres.
- Como el canal de referencia: planos enteros o medios, la cabeza ocupa como máximo la mitad del ancho.
- **Fondo casi nítido:** desenfoque suave (`cInf` ≈ 3) y 0 en planos generales; nada de fondos muy borrosos.
- Con varios personajes, que no queden en los bordes ni uno tapando a otro: comprobarlo proyectando sus cabezas
  (x, y normalizados en ±1) antes de renderizar, y revisar hojas de fotos de prueba.

## Comprobaciones antes de entregar (errores del short de la Torre Eiffel)
- **La voz debe durar lo mismo que palabras.json:** la duración de `voz.wav` ≈ fin de la última palabra. Si se usó
  tempo en `voz_corrida.py`, el script ya acelera el audio; si no coinciden, el audio se desfasa y se corta al final.
- **Nada de efectos de voz sintéticos** (oof, whoa, murmullo de gente/babble): suenan raros. Silbatos con tono real
  (~2,6 kHz con trino), no con instrumentos musicales.
- **Paredes que parpadean = dos caras en el mismo plano (z-fighting).** Si se mueve un edificio, recortar el vecino.

## Tomas corridas, ritmo y encuadre (pedido del dueño después de «Llovió carne»)
- **Una idea = una toma corrida.** Si el narrador cuenta una acción (agarra el zapato, camina, lo mete en la
  ponchera), el muñequito la HACE dentro del mismo plano: se agacha, recoge, camina, deja el objeto, con la cámara
  acompañándolo sin cortar. Se corta solo cuando cambia la idea, el lugar o el momento.
- **Escenas breves igual que en «Llovió carne»** (~1,5-2 s por idea; una acción de dos pasos puede llegar a ~2,5 s).
  Voz con `VOZ_APRETADA=1` y tempo 1.12 en `voz_corrida.py`. La cámara nunca se queda quieta.
- **Movimientos un poco rápidos pero legibles**: ni bruscos ni lentos. Caminar ~1,6-2 m/s, agacharse/levantar en
  6-8 cuadros, soltar/meter en 4-6 cuadros, cada paso de la acción anclado a su palabra.
- Personajes con acciones reales: posturas agachado / cargando / soltando, y objetos que pasan del suelo a la mano
  y a su destino sin saltos (posición del objeto = función del cuadro, igual que la del personaje).
- **Encuadre en zooms y golpes de cámara:** el personaje nunca se corta en los bordes ni queda muy abajo. La cabeza
  dentro de x ±0,7 y en la mitad superior del cuadro (y entre +0,05 y +0,6 normalizado), el cuerpo entero o de
  medio cuerpo; con dos personajes, ambos dentro de x ±0,75. Comprobarlo proyectando las cabezas en cada clave antes
  de renderizar y revisar la hoja de prueba, sobre todo en los golpes de zoom.
- Antimuñeco plano (ya en `carne/world.ts`): giro a 3/4 hacia la cámara pasados ~24°, perfil para corredores,
  carta un poco más estrecha según el ángulo e inclinada hacia una cámara alta.
