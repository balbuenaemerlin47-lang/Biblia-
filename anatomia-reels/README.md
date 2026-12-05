# Reels de anatomía "zoom al interior del cuerpo" (Flow + código)

Motor para hacer reels verticales (1080x1920) de anatomía con el estilo del video
"Claude Literally Just Changed YouTube Forever" (Danny Why): una sola cámara que entra
desde el órgano hasta la célula, con etiquetas, pulsos de luz, lupa, contador y regreso al órgano.

- **Imágenes** → las haces tú en **Google Flow** con los prompts de [`PROMPTS.md`](PROMPTS.md).
- **Animación, efectos de sonido y montaje** → por código (Remotion + ffmpeg), en este proyecto.
- **Voz** → con tu app de voz (ElevenLabs, CapCut, etc.) como `public/<tema>/voz.mp3`.

Ejemplo ya renderizado: `out/cerebro.mp4` (35 s, con imágenes de muestra dibujadas por código;
cambia las imágenes por las de Flow y queda con el look real).

---

## 1. Qué hace él (análisis del video)

| Parte | Lo que usa él | Lo que usamos aquí |
|---|---|---|
| Guion y plan | Claude Code (Opus, esfuerzo máximo) con su "Prompt 1" | Igual: Paso 1 de `PROMPTS.md` |
| Prompts de imágenes | Claude Code los escribe ("Prompt 2") | Igual, pero adaptados a **Flow** |
| Imágenes | Higgsfield (GPT Image) vía MCP, 4–5 por video, ~11 créditos c/u | **Google Flow** (Nano Banana / Imagen), tú las bajas |
| Quitar fondo | Removedor de fondo de Higgsfield | `npm run fondo` (script local, gratis) |
| Voz | ElevenLabs conectado a Claude Code, voz grave y calmada | Tu app de voz → `voz.mp3` |
| Animación | Remotion ("Prompt 3"), 1080x1920, 60 fps | Este motor (Remotion), 30 fps, todo en un JSON |
| Video largo | "Prompt 4": 10 min, en bloques de 1 min | Paso 4 de `PROMPTS.md` |

**Su estilo de imagen (lo dice su prompt):** ilustración científica en blanco y negro, como libro
de anatomía: tinta fina y sombreado suave de grafito, **sin color, sin texto, sin etiquetas, sin
flechas, sin sombras, sin fondo**, un solo objeto por imagen, centrado, ocupando ~75 % del cuadro.
Las etiquetas y cifras **nunca** van dibujadas en la imagen: las pone la animación.
Un solo color de acento: **azul suave**, solo para los pulsos de luz.

**Sus reglas de animación (lo más importante):**
1. Una sola cámara para todo: zoom y movimiento como una cámara real filmando una página.
2. Cada oración tiene algo en pantalla que coincide exactamente.
3. Cada imagen es un objeto aparte, para moverlas por separado.
4. Recursos: zooms y retrocesos, círculos-lupa que salen de un detalle, paneos siguiendo líneas
   con luces que viajan, etiquetas y números que aparecen en negrita con letras espaciadas,
   diagramas que se dibujan solos como tinta, capas a distintas profundidades.
5. Guion: como alguien explicándole a un amigo; frases cortas, gancho inmediato, solo datos
   conocidos (si no está seguro, lo quita); empieza en algo que todos reconocen, entra al detalle
   y termina alejándose (o volviendo al inicio, para que se repita en bucle).

> Nota honesta: el documento de Google con sus prompts exactos no se pudo abrir desde aquí
> (la red de esta sesión lo bloquea). Lo de arriba sale de lo que se lee en pantalla y de lo que él
> explica en el video. Sus imágenes exactas no se pueden (ni conviene) copiar: él las genera nuevas
> en cada video. Lo que se replica es **el estilo y el método**, que es lo que hace que se vea igual.

---

## 2. Instalación (una vez)

```bash
cd anatomia-reels
npm install
npm run sfx          # genera los efectos de sonido (whoosh, boom, ping…) por código
```

## 3. Hacer un reel nuevo (p. ej. corazón)

1. **Imágenes en Flow** con los prompts de `PROMPTS.md` → guárdalas en `entrada/corazon/`
   con estos nombres: `organo.png`, `celula.png`, `lupa.png` (y opcionales `detalle.png`…).
2. **Quitar fondo y recortar:**
   ```bash
   npm run fondo -- entrada/corazon      # deja PNG transparentes en public/corazon/
   ```
   - Fondo blanco + dibujo de tinta → modo `tinta` (automático).
   - Render 3D sobre fondo negro → modo `recorte` (automático). Fuerza con `--modo recorte`.
3. **Voz** (opcional pero recomendado): `public/corazon/voz.mp3`.
4. **Guion de la animación:** copia `reels/cerebro.json` a `reels/corazon.json` y cambia imágenes,
   tiempos, etiquetas y cifras (o pídeselo a Claude con el Paso 3 de `PROMPTS.md`).
5. **Revisar 8 fotogramas** y luego **render final:**
   ```bash
   npm run render -- corazon --fotos     # out/corazon-XXXX.jpg
   npm run render -- corazon             # out/corazon.mp4 con voz + efectos mezclados
   npm run render -- corazon --solo-audio  # rehace solo la mezcla de sonido
   npm run studio                        # vista previa interactiva (sin audio)
   ```

## 4. Formato del JSON (`reels/<tema>.json`)

Coordenadas "mundo": la pantalla a zoom 1 mide 1080x1920 y su centro es (540, 960).
El truco de "una sola cámara" es esconder la célula **muy pequeña dentro del órgano**
(p. ej. `w: 70`) y hacer zoom x10 sobre ella.

| Campo | Para qué |
|---|---|
| `estilo` | `"azul"` (fondo azul eléctrico, tinta blanca) o `"papel"` (fondo claro con cuadrícula, tinta negra) |
| `tipoImagen` | `"grabado"` (tinta sobre blanco, se invierte a blanco en estilo azul) o `"3d"` |
| `capas[]` | imágenes: `img`, `x`, `y`, `w`, `rot`, `aparece:[entra,sale]`, `respira`, `copias` (redes de células) |
| `camara[]` | claves `{t, x, y, zoom, curva}`; el zoom se interpola en escala logarítmica |
| `saltos[]` | segundos con destello + líneas de velocidad + golpe de cámara |
| `constelaciones[]` | nodos que se encienden y se unen sobre el órgano |
| `etiquetas[]` | `texto`, `ancla` (punto del mundo), `dx`, `dy`, `rot` → línea guía + texto que se escribe |
| `pulsos[]` | luz que viaja por una `ruta` (puntos del mundo), con estela |
| `anillos[]` | círculo que se dibuja alrededor de una estructura, crece y desaparece |
| `lupas[]` | círculo que cuelga de un hilo desde `ancla` y muestra otra imagen (`img`) |
| `contadores[]` | cifra que cuenta rápido y frena (`valor`, `prefijo: "≈ "`, `rotulo`) |
| `sonidos[]` | `{t, tipo}` con tipo: drone, ping, clac, clics, boom, whoosh, riser, zap, zumbido |
| `subtitulos[]` | opcional, `{t0, t1, texto}` |
| `voz`, `musica`, `volMusica` | archivos en `public/`; la música baja sola cuando habla la voz |

**Consejo para las anclas:** con tus imágenes reales, renderiza `--fotos`, mira dónde quedó cada
estructura y ajusta `ancla`/`ruta`. Claude puede hacerlo por ti mirando los fotogramas.

## 5. Avisos

- Las cifras de `PROMPTS.md` son aproximadas y conocidas, pero **verifícalas** antes de publicar.
- Si usas imágenes de IA realistas, marca "contenido alterado o sintético" al subir a YouTube.
- En la nube el render usa el Chromium instalado; en tu computadora Remotion descarga el suyo.
