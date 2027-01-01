# Reel diario automático de "Dentro de Ti"

**Permiso de Emerlin (30 dic 2026), textual:** "Coge el tema sin preguntarme, lo tienes de tarea. Programar los videos para las 7 de la noche todos los días […] con temas diferentes […] lo edita y lo sube automáticamente sin preguntarme, sin pedirme permiso."

Cubre: escoger tema, generar la voz, hacer el video y programarlo en la página de Facebook "Dentro de Ti" (`1115157971685585`) por vidIQ. **No cubre:** comprar créditos o cambiar planes, borrar o editar publicaciones, contestar comentarios, ni publicar en otras cuentas. Si Emerlin dice "para" o "pausa", se apaga la tarea.

## Pasos de cada día
1. Fecha y hora en `America/Santo_Domingo`. Mirar el registro de abajo y `vidiq_social_post_list`: si ya hay un reel programado o publicado por la tarea para hoy, no hacer otro. Confirmar cómo quedó el de ayer.
2. Tema: UNA parte real del cuerpo, su trabajo y qué pasa cuando falla. De la vida cotidiana. Que no esté en la lista de temas hechos de SKILL.md. Alternar sistemas del cuerpo; no dos parecidos seguidos.
3. Comprobar cada dato en al menos dos fuentes médicas serias. Lo que no se confirme, fuera. Nada de consejos de tratamiento.
4. Guion de 85 a 115 palabras. Mirar el saldo de ElevenLabs y pedir UNA sola toma de El Faraón 4 con los ajustes de SKILL.md (unos 590 créditos para 110 palabras desde el 1 ene 2027; antes, con descuento, unos 300). Repetir solo si salió mal pronunciada, máximo una vez. Si no alcanza el saldo: voz nativa en español de vidIQ (hasta 28 créditos); si tampoco, avisar y no publicar.
5. Animación 3D nueva con las piezas reales y las reglas de SKILL.md. Ayudas en `anatomia-reels/scripts/diario/` (`voz.py`, `tr.py`, `metricas.py`, `fotos.sh`, `hoja.py`, `unir.sh`, `subir.sh`). Modelo de estructura: `ReelLagrimal.tsx`. Atlas: paquete npm `@dagno/anatomy-model` 0.1.2 (`npm pack`), se exporta como en `lagrimal-mallas.py`.
6. Control antes de publicar: cuadros cada segundo antes del render final, INCLUIDOS los momentos rápidos (parpadeos, aperturas); 30 a 60 s; 1080x1920; sin congelados ni negros; voz completa al transcribir; −14 LUFS y pico ≤ −1 dB; el texto no tapa el órgano; anatomía y tamaños correctos. Si `unir.sh` marca un salto mayor de 25, mirarlo cuadro a cuadro: suele ser una escena que cambia de estado antes de que termine la transición. Se corrige y se rehacen solo las partes afectadas (borrar esas `p-*.mp4` y volver a lanzar `render-id.mjs`). Si algo falla, arreglarlo. **Si no pasa, no se publica** y se le avisa. Para gastar menos: máximo 3 o 4 tandas de fotos de prueba, con unos 12 momentos por hoja, y un solo render final.
7. `vidiq_video_upload` (localFile) → borrador solo para esa página, `publishAt` hoy 19:00 `-04:00` → publicar (queda programado). Texto: TÍTULO EN MAYÚSCULAS, descripción corta, invitación a comentar, crédito de BodyParts3D y 5 hashtags exactos. Programar apenas el borrador esté listo: el 31 dic la sesión se detuvo entre el borrador y la programación, y salió 35 minutos tarde. Mirar la hora justo antes. La publicación puede pedir una aprobación en pantalla: mandarle antes el video y avisarle; si se cierra sin respuesta, comprobar el estado con `vidiq_social_post_status` y volver a pedirla. Si se termina después de las 7, publicar al terminar solo hasta las 10 p. m.; más tarde, dejarlo para mañana a las 7 y no hacer otro.
8. Mandarle el video apenas quede programado (por si quiere frenarlo) con tema, comentario para fijar y créditos que quedan. Con `send_later` a las 19:10 confirmar que salió, darle el enlace y recordarle el doblaje (la herramienta no lo puede activar).
9. Anotar abajo, sumar el tema a SKILL.md, commit y push. Una vez por semana comparar vistas y ajustar los temas.

## Registro
| Fecha | Tema | Publicación | Enlace |
|---|---|---|---|
| 2026-12-29 | Conducto lagrimal | a4b38918-de60-45d9-9bef-8184b7dbe0b3 | https://www.facebook.com/reel/1179782854454901 |
| 2026-12-30 | Discos de la columna (más alto por la mañana, hernia) | 4a9b052f-e2ba-4ca8-a615-9a145036b52a | https://www.facebook.com/reel/1835600964160342 |
| 2026-12-31 | Muela por dentro (esmalte, tubitos, pulpa, caries) | a3ffe06d-8948-4eca-b0be-a3a16a4fcf6f | https://www.facebook.com/reel/1006797248941623 (7:35 p. m.) |
| 2027-01-01 | Grano por dentro (poro, glándula sebácea, tapón, bacterias, defensas, pus) | 5dde87fa-da1c-4df9-adcc-7de10b0a50ff | https://www.facebook.com/reel/1033872062643058 |
