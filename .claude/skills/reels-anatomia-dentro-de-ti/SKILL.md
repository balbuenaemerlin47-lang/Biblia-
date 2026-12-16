---
name: reels-anatomia-dentro-de-ti
description: Guiones y videos verticales (9:16) de anatomía de 30 a 60 segundos para la página "Dentro de Ti", en el formato que ya funciona (vesícula, epiglotis, picante, hígado). Úsala cuando Emerlin pida un reel o short de anatomía, un tema del cuerpo humano, "un guion para Flow", "dame otro tema" o mande clips de Flow y su voz para montar.
---

# Reels de anatomía "Dentro de Ti" (40 a 60 s, vertical)

Todo en español neutro, claro y cercano, hablándole al espectador de tú.

## 1. Tema
- Temas que funcionan: enseñar algo de UN órgano, como un dato de estudio o curiosidad del cuerpo.
- Desde dic 2026 ya no hacemos temas de extirpación de órganos: solo enseñanza y curiosidades.
- Si pide "dame otro tema", no repitas los ya hechos: coágulo, picante, hipo, pulmones, cerebro, vejiga, vesícula, epiglotis, hígado, pie dormido, 12 nervios craneales, segundo cerebro, serotonina, páncreas.

## 2. Guion
- Duración: 35 a 45 s (máximo 60 s), unas 90 a 110 palabras.
- Arranque: "¿Sabías que tu [órgano]...?" o una situación de todos los días, nunca un saludo.
- Estructura: gancho, un mecanismo explicado paso a paso, un resultado conocido o una cifra, y el cierre.
- Una escena por frase. Cada escena dura de 2 a 4 segundos y muestra exactamente lo que dice esa frase. Si la idea sigue en el mismo lugar puede ser una toma continua, pero algo nuevo pasa en pantalla cada 3 o 4 segundos; al cambiar de órgano o de lugar va un corte.
- Cierre siempre: "Compártelo con alguien que..." y "¿Qué otra parte de tu cuerpo quieres que expliquemos? Coméntalo."
- Lo que no esté probado se dice como tal. Las cifras se verifican y se dicen "casi" o "unos" cuando son aproximadas.

## 3. Formato de entrega del guion (siempre en este orden)
1. Tabla por escena: número y tiempo, narración, texto en pantalla (2 a 4 palabras en MAYÚSCULAS) y qué se ve.
2. Prompts para Google Flow, en inglés, en UN solo bloque copiable, cada uno separado por una línea en blanco. Por escena:
   - Prompt de imagen: render 3D hiperrealista del órgano, fondo oscuro cinematográfico (azul marino o verde azulado) con acentos dorados, iluminación dramática. Termina con "Preserve anatomy, no distortion. No text, no labels, no watermarks."
   - Prompt de animación: tipo de plano, encuadre, duración en segundos, un solo movimiento de cámara suave (por ejemplo, dolly-in lento) y el único movimiento que pasa en la escena. Termina con "Preserve anatomy, no distortion. No tunnel effect, no orbit, no whip pan."
   - Siempre una imagen final de cierre: cuerpo humano completo translúcido con el sistema del tema iluminado. Solo en esta escena va el efecto de túnel de energía hacia el espectador y fundido a negro.
3. NARRACIÓN LIMPIA en un bloque aparte, lista para copiar y grabar en la IA de voz, sin títulos ni marcas.
4. Publicación para Facebook: TÍTULO EN MAYÚSCULAS, descripción corta que termine invitando a comentar, y al menos 5 hashtags relevantes.

Después del guion, detente: Emerlin genera los clips en Flow y la voz, y te los manda.

## 4. Montaje (cuando mande los clips y la voz)
- Formato 1080x1920, 30 fps. Un clip por escena, en orden, ajustado al tiempo de su frase en la voz (cortes en las pausas).
- Cortes con un destello blanco breve; pequeños golpes de zoom en los momentos fuertes.
- Sin subtítulos abajo. El texto de cada escena aparece letra por letra, como un teclado, con cursor y sonido suave de teclas; letra pequeña sin fondo, con sombra, centrada a unas tres cuartas partes de la pantalla hacia abajo para no tapar la animación ni quedar bajo los botones de Facebook. Dura unos 3 s al inicio de cada escena.
- Sonido hecho con código: drone de fondo, whoosh antes de cada corte, boom en los impactos, pings; la voz a unos -16 LUFS y el fondo baja cuando habla.
- Sin logos de editores.
- Entrega: el MP4 y otra vez la publicación de Facebook.

## 5. Avisos
- Si se usan imágenes realistas de IA en YouTube, marcar "contenido alterado o sintético".
- No copiar videos, imágenes ni frases de otras páginas: solo se toma el tema y el estilo general.

## Herramientas del proyecto (anatomia-reels/)
- Montaje de clips de Flow: composición "Montaje" (src/Montaje.tsx). Ejemplo: reels/picante.json.
  - Clips en public/<tema>/escena1..N.mp4 y voz en public/<tema>/voz.mp3.
  - `palabras: []`; `rotulos` con t0 = inicio de escena + 0.15 y t1 = t0 + 3.
  - `sonidos` con "teclas" en cada rótulo.
  - Render: `node scripts/render.mjs <tema> --concurrency=3`.
- Cortes: pausas de la voz con `ffmpeg -af silencedetect=n=-35dB:d=0.15`.
