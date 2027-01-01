---
name: reels-anatomia-dentro-de-ti
description: Guiones y videos verticales (9:16) de anatomía de 30 a 60 segundos para la página "Dentro de Ti", en el formato que ya funciona (vesícula, epiglotis, picante, hígado). Úsala cuando Emerlin pida un reel o short de anatomía, un tema del cuerpo humano, "dame otro tema" o mande la voz de un guion para animarlo. Úsala también cuando pida un video largo de anatomía (8 a 10 minutos, YouTube) o cuando pida un prompt, una idea o una foto de anatomía para Facebook.
---

# Reels de anatomía "Dentro de Ti" (40 a 60 s, vertical)

Todo en español neutro, claro y cercano, hablándole al espectador de tú.

## 1. Tema
- Temas que funcionan: enseñar algo de UN órgano, como un dato de estudio o curiosidad del cuerpo.
- **Qué es un dato curioso para Emerlin (corrección, 29 dic 2026):** una PARTE real del cuerpo, qué trabajo hace y qué pasa cuando falla. Modelos: la epiglotis (se abre al respirar y se cierra al tragar) y la vesícula (guarda la bilis para la grasa). NO son datos curiosos los trucos o rarezas ("puedes tragar de cabeza"): ese tema fue rechazado. Prueba rápida: si el gancho no nombra o señala una parte y su función, no sirve.
- Antes de gastar créditos de voz, dile el tema y el gancho en una línea y espera su visto bueno.
- "Hazlo con esa voz" significa un tema NUEVO, nunca rehacer uno ya subido.
- **Tarea diaria automática (permiso del 30 dic 2026):** ver `diario.md` en esta carpeta. Dentro de esa tarea no se pide permiso para el tema, la voz ni la publicación.
- **Voz confirmada:** El Faraón 4 (ElevenLabs `8mBRP99B2Ng2QwsJMFQl`), modelo `eleven_multilingual_v2`, speed 1.2 (el máximo), stability 0.4, similarity 0.85, style 0.35, speaker boost. Sin etiquetas entre corchetes. Dos tomas de unas 110 palabras gastan unos 600 créditos y duran unos 35 s.
- Siempre centrado en el órgano y su salud: qué es, dónde está, qué hace y qué pasa cuando falla. NO usar temas de síntoma o situación ("¿por qué te duele el pie?", "¿por qué te mareas?", "¿por qué se te tapan los oídos?"): esos no retienen.
- Desde dic 2026 ya no hacemos temas de extirpación de órganos: solo enseñanza y curiosidades.
- **Lo que dicen sus números de Facebook (dic 2026, últimos 25 reels):** los de las 7 p. m. rinden más que los de madrugada (mediana ≈2.600 contra ≈1.250 vistas). Lo cotidiano (lo que uno siente, come u oye) gana a glándulas poco conocidas. 16 de 25 no tuvieron comentarios: la pregunta final y el comentario fijado importan.
- Si pide "dame otro tema", no repitas los ya hechos: grano por dentro (poro, grasa, tapón, bacterias, pus), muela por dentro (esmalte, tubitos, sangre y nervio, caries), discos de la columna (más alto por la mañana, hernia), conducto lagrimal, coágulo, picante, hipo, pulmones, cerebro, vejiga, vesícula, epiglotis, hígado, pie dormido, 12 nervios craneales, segundo cerebro, serotonina, páncreas, riñones, úvula (campanilla), bazo, apéndice, amígdalas, timo, diafragma, trompa de Eustaquio, suprarrenales, tiroides, corazón, intestino delgado (no te alimentas cuando comes), médula ósea, grasa sin vesícula (continuación de la vesícula), oído interno (caracol del oído), ojo (el mundo al revés y punto ciego, dic 2026), estómago (el ácido que se come el acero, dic 2026), cuerdas vocales (chocan más de 100 veces por segundo, dic 2026).

## 2. Guion
- Duración: 35 a 45 s (máximo 60 s), unas 90 a 110 palabras.
- Arranque: "¿Sabías que tu [órgano]...?" o una situación de todos los días, nunca un saludo.
- Estructura: gancho, un mecanismo explicado paso a paso, un resultado conocido o una cifra, y el cierre.
- Una escena por frase. Cada escena dura de 2 a 4 segundos y muestra exactamente lo que dice esa frase. Si la idea sigue en el mismo lugar puede ser una toma continua, pero algo nuevo pasa en pantalla cada 3 o 4 segundos; al cambiar de órgano o de lugar va un corte.
- Cierre siempre y solo: "¿Qué otra parte de tu cuerpo quieres que expliquemos? Coméntalo." No poner "Compártelo con alguien que...".
- Lo que no esté probado se dice como tal. Las cifras se verifican y se dicen "casi" o "unos" cuando son aproximadas.

## 3. Formato de entrega del guion (siempre en este orden)
1. Tabla por escena: tiempo, narración, texto en pantalla (2 a 4 palabras en MAYÚSCULAS o una cifra) y qué se ve, de forma concreta: qué aparece, qué se mueve y qué hace la cámara.
2. NARRACIÓN LIMPIA en un bloque aparte, lista para copiar y grabar, sin títulos ni marcas.
3. Publicación para Facebook: TÍTULO EN MAYÚSCULAS, descripción corta que termine invitando a comentar, y exactamente 5 hashtags relevantes (Facebook no acepta más).

Después del guion, detente: Emerlin solo manda la voz. No se piden imágenes ni clips.

## 4. Animación 3D (cuando mande la voz)
- Todo hecho con código en 3D (three.js dentro de Remotion), con src/Tres.tsx como base. Formato 1080x1920, 30 fps. Se renderiza con `--gl=angle`.
- Basado en el video viral de la epiglotis (1,6 M):
  - Siempre se ve el órgano y lo que pasa dentro de él, con volumen, luz y sombras. Nada de muñequitos, íconos, balanzas ni símbolos.
  - Fondo azul verdoso oscuro. La parte de la que se habla brilla en dorado (borde fresnel).
  - Lo invisible se ve como partículas brillantes que se mueven: aire, sangre, agua, señales eléctricas.
  - Una toma por frase, de 2 a 4 s. La cámara 3D siempre se mueve: se acerca, gira o sigue algo.
  - Entre tomas va un zoom borroso, no un corte seco.
  - Texto tipo teclado abajo en el centro (2 a 4 palabras en MAYÚSCULAS), con sonido de teclas. Sin karaoke ni subtítulos.
  - Cierre: cuerpo completo translúcido con el sistema del tema en dorado, la cámara entra y termina en un túnel de energía.
- Sonido hecho con código: drone, whoosh antes de cada toma, boom en los impactos, pings y teclas. La voz va a -16 LUFS y el fondo baja cuando habla.
- Revisa fotogramas antes del render completo.
- Entrega: el MP4, las tomas en una línea cada una y la publicación de Facebook.

## 5. Avisos
- No copiar videos, imágenes ni frases de otras páginas: solo se toma el tema y el estilo general.

## Herramientas del proyecto (anatomia-reels/)
- Base 3D: src/Tres.tsx (Camara, Luces, fresnel dorado, Tubo, Chispas, Polvo, zoom borroso) y Teclado de src/Anatomico.tsx.
- Un componente por video en src/<Tema>.tsx. Se registra en src/Root.tsx y se mapea su `tipo` en scripts/render.mjs.
- Piezas reutilizables:
  - de src/Plano.tsx: Globulo, Plaqueta, Karaoke, clamp, ease, azar;
  - de src/Coagulo.tsx: Camara, Etiqueta, PersonaFrente, Cuerpo, kf, FUENTE.
- La voz va en public/<tema>/voz.mp3.
- Las props van en reels/<tema>.json: `tipo`, `duracion`, `voz`, `palabras` (karaoke) y `sonidos` [{t, tipo, vol}].
- Cortes: pausas de la voz con `ffmpeg -af silencedetect=n=-35dB:d=0.15`. Para pausas cortas usa d=0.07. Los tiempos de cada palabra se reparten por sílabas dentro de cada tramo de voz.
- Fotogramas de prueba: `npx remotion still src/index.ts <Comp> out.png --frame=N --props=reels/<tema>.json --scale=0.25 --gl=angle --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- Render: `node scripts/render.mjs <tema> --concurrency=2 --gl=angle` (sale en out/<tema>.mp4).

## Fotos para Facebook (prompts para Flow)

Cuando Emerlin pida un prompt o una foto para Facebook, entrega prompts completos, listos para copiar, cada uno en su bloque. Cada prompt debe funcionar solo, sin subir otra imagen. Si es un prompt para editar una foto que ya tiene, dilo claro: hay que subirla junto con el texto.

**Alterna dos tipos, siempre pensados para que comenten o compartan:**
- **Juego:** pregunta grande arriba y opciones A, B y C en botones de colores. Varía la pregunta (qué órgano es, cuál hace tal función, cuál es el más grande). No marques la correcta en la imagen; da la respuesta aparte, para el comentario.
  - La imagen debe corresponder a la pregunta y no regalar la respuesta. "¿Qué órgano es?": un solo órgano grande en el centro. "¿Quién fabrica/hace X?": X en el centro (por ejemplo, una gota de bilis) y abajo tres tarjetas, cada una con un órgano distinto, su letra y su nombre. Nunca pongas el órgano correcto solo en el centro.
  - Describe cada órgano por su forma y color para que no salga repetido.
- **Imagen interesante:** un dato sorprendente, una comparación de tamaño, sano contra dañado, o algo del cuerpo que casi nadie ha visto.

**Estilo aprobado:**
- Vertical 4:5. Fondo colorido en degradado con rayos de luz, destellos y confeti. Letras gruesas redondeadas en 3D, amarillas con borde azul oscuro. Botones 3D brillantes. Cambia los colores en cada foto.
- El órgano SIEMPRE fotorrealista, como render médico 3D de atlas: textura orgánica, capilares, brillo húmedo, volumen y sombras. Nunca infantil, caricatura ni plástico.
- En el prompt separa en párrafos ÓRGANO (fotorrealista), FONDO, TEXTO ARRIBA y ABAJO. Si pides "estilo de juego" para toda la imagen, el órgano sale infantil.
- Textos exactos entre comillas, pocos y grandes. Pide ortografía exacta en español, márgenes amplios, nada tapando los textos y ningún otro texto, etiqueta, interfaz ni marca de agua.

**Entrega con cada foto:** el prompt, el texto del post (título en mayúsculas, frase corta con pregunta y exactamente 5 hashtags) y la respuesta si es juego.

**Reglas:** datos médicos correctos; sin sangre explícita; sin "comenta SÍ" ni "comparte si...". Aquí sí se pueden repetir órganos ya usados en videos.

Si el órgano sale infantil, que mande la foto del diseño y otra del órgano realista sobre fondo oscuro liso, y se unen con código (recorte con OpenCV, 1080x1350).

## Clips en Flow (prompts de video)

- Lo que viaja por dentro (grasa, bilis, sangre, comida) se ve DENTRO del órgano, nunca cayendo por fuera. A Emerlin no le gustó la grasa como gotas sueltas sobre un torso transparente.
- Para lograrlo: vista en corte limpio, con las paredes gruesas a los dos lados y el líquido llenando el canal; el músculo lo empuja, no "cae" ni "flota". Decir que fuera de los órganos no hay nada.
- En planos del cuerpo entero no poner gotas: solo un brillo dentro del órgano. Las gotas, solo en primer plano dentro del canal.
- Flow inventa el tamaño de los órganos (sacó un estómago gigante y le puso vesícula cuando se pidió sin ella). Dar siempre una imagen inicial hecha con las mallas reales (`MuestraGrasa` en `src/organos/ReelGrasa.tsx`, `PNG=1 fotos-id.mjs`) y pedir en el prompt solo el movimiento, sin volver a describir los órganos.
- Un prompt en inglés por escena en UN SOLO bloque para copiar una vez: la animación y, al final del mismo bloque, los negativos con "Avoid:". Nunca los negativos aparte. Un solo movimiento de cámara, sin textos en la imagen; cada clip empieza en el último cuadro del anterior.

### Estilo de referencia: reel de la epiglotis (878 fotogramas revisados, 29,3 s, 8 clips)

- **Vista:** corte anatómico plano (perfil partido por la mitad), nunca un cuerpo de cristal con todos los órganos. Una sola zona llena el cuadro; se ve el canal por dentro con sus paredes. El cuerpo entero sale solo en el cierre.
- **Look:** tejido rosado y durazno mate, hueso crema, fondo verde azulado muy oscuro y vacío, luz suave, bordes de la figura que se desvanecen.
- **Color con significado:** el protagonista brilla en dorado desde el primer cuadro; aire celeste, comida amarilla, gota azul, tos blanca. Un color por cosa, siempre el mismo.
- **Movimiento:** una sola acción por escena, lenta y clara, que empieza en el primer segundo (se dobla, baja, cubre, sale). Lo que viaja sigue el canal pegado a sus paredes.
- **Cámara:** de frente al corte y sin girar. Casi siempre acercamiento lento (x1,3 a x1,9 en 3 o 4 s); a veces quieta mientras se mueve el órgano, o bajando con lo que viaja.
- **Escenas:** 3 a 4 s cada una. Son clips SEPARADOS, no encadenados: se unen con un zoom borroso de medio segundo hacia el centro. Cada clip abre con la zona completa y se acerca.
- **Texto:** 2 a 4 palabras blancas abajo, letra por letra, con una chispa. Etiqueta "Dentro de ti" en la esquina inferior derecha.
- **Cierre:** cuerpo entero con los nervios encendiéndose de arriba abajo y la cámara entrando al pecho hasta un túnel de luz.
- **Fallos a evitar:** anillos de la tráquea que se borran (cuadros 442 a 455) o cambian de color (511 a 517), y un cuadro negro al final (878). Pedir "every structure keeps its shape and color".

### El mismo estilo hecho con código (corte plano en relieve)

- `scripts/cortes-planos.py` corta los órganos reales con un plano frontal; `scripts/lamina-grasa.py` arma la lámina en relieve (placa general `a` y placa de detalle `b`) con el canal digestivo y el conducto biliar. Requiere `pip install shapely`.
- `src/organos/Lamina.tsx`: `Placa3D`, `Liquido` (solo existe dentro del canal, no puede salirse), `Bola`, `Gotas`, `Bilis`, `Escena`. Ejemplo: `MuestraCorte.tsx`.
- Reel completo de ejemplo: `ReelGrasaCorte.tsx` + `scripts/lamina-vellos.py` (vellosidades) + `scripts/reel-grasa-sonido.py`. Todo líquido va como capa dentro de su conducto, nunca como bolitas sueltas entre órganos. Lo que ya no está (la vesícula) se muestra como recuerdo transparente.
- Cámara única de frente que va de la vista general al detalle sin cortes. Para otro tema: otra lámina con el mismo método.

## Estilo por defecto para otro tema: el reel de los huesos (pedido por Emerlin, dic 2026)

Cuando pida "otro tema" o "otro video" de un órgano, se hace en 3D con código como "Tu sangre nace dentro de tus huesos" (`src/organos/ReelHuesos.tsx`, sonido `scripts/reel-huesos-sonido.py`). Emerlin solo manda la voz; sin Flow. El corte plano (reel de la grasa) queda para temas donde algo viaja por un canal.

- **Idea:** dato sorprendente de un órgano + viaje a su interior: cuerpo, órgano, tejido, célula, y regreso al cuerpo.
- **Cuerpo (0 a 6 s y final):** silueta de cristal azul con borde brillante sobre fondo azul oscuro, piezas anatómicas reales con textura mate, vasos rojos y azules, y lo del tema ya moviéndose desde el primer cuadro.
- **Entrada:** la cámara rodea el órgano, se acerca a su superficie y la atraviesa; el interior se abre en círculo desde el punto tocado (`Abre`), sin corte seco.
- **Interior (la mayor parte):** la cámara vuela hacia delante por dentro, con paredes orgánicas, húmedas y con agujeros, colores cálidos y luz al fondo; las células pasan cerca de la cámara y se transforman a la vista (crecen, cambian de color, se gastan).
- **Cifra:** contador grande amarillo que sube mientras la pantalla se llena de lo que se cuenta.
- **Nombrar partes:** la cámara sale al cuerpo y cada parte se enciende en dorado justo cuando la voz la dice.
- **Cierre:** la cámara se aleja hasta el cuerpo entero con todo funcionando.
- **Texto:** blanco con la palabra clave amarilla, 2 a 4 palabras, letra por letra, abajo. Gancho completo ya puesto en el primer cuadro.
- **Voz:** acortar las pausas largas a medio segundo. Fondo más bajo que la voz.
- **Publicación:** si se usan las mallas del atlas, incluir siempre "Modelo 3D: BodyParts3D © DBCLS (CC BY 4.0), adaptado."
- **Órgano que no está en el atlas** (oído, ojo, etc.): modelarlo con campos de distancia como en `scripts/oido-mallas.py` (medidas reales, relieve y sombras por vértice) y animarlo como en `src/organos/ReelOido.tsx`.
- **Adelantar trabajo sin la voz:** si pide que empiece el video, entregar el guion y armar un borrador en movimiento con tiempos calculados (unas 3 palabras por segundo). Los tiempos van en un JSON (`ojo-voz.json`: pares voz/diseño) que usan la escena y el sonido; al llegar la voz solo se cambian esos pares y se hace el render final. Ejemplo: `ReelOjo.tsx`, `scripts/ojo-texturas.py`, `scripts/reel-ojo-sonido.py`.
- **Órgano hueco con líquido adentro:** se abre con un plano de corte en el sombreador (`MatEst` y `MatAcido` en `ReelEstomago.tsx`): pared gruesa, pliegues por dentro y líquido con nivel que nunca se sale.
- **Voz hecha aquí con ElevenLabs** (pedido por Emerlin, dic 2026: "coge la voz y hazlo todo de ahí mismo"): usar su cuenta conectada, voz **El Faraón** con la velocidad al máximo (es la que ya usaba; Sam Adam no le gustó, no volver a usarla). El Faraón 4 (`8mBRP99B2Ng2QwsJMFQl`, grave) es la que más se parece a sus audios de picante, hipo, trompa, renales, aire y late; El Faraón 3 Divertido y Dinámico (`w495jEjc73YEWOkc3VLu`, joven) a los de pierna y crecer. Falta que confirme cuál prefiere. Modelo `eleven_v4`, con marcas como [excited] o [curious] en el guion y 2 tomas (unos 730 créditos). Escoger la que mejor pronuncie (transcribirla) y con más cambios de tono. El resultado trae el tiempo de cada palabra: animar directo con esos tiempos y entregar el video final sin esperar aprobación. Si la cuenta no responde, pedirle que la vuelva a conectar.
- **Piezas de garganta y cabeza:** `scripts/cuerdas-mallas.py` (laringe, tráquea, lengua, labios y `piel2`, la piel con nariz y boca reales; usar `piel2` y no `piel` en planos de la cara). Laringe por dentro que se abre, vibra y se corta: `Laringe` en `ReelCuerdas.tsx`. El aire va como hilos finos celestes, nunca bolitas. La vista desde arriba lleva `Plano`: el corte del cuello con cartílago, músculo y cuello de cristal alrededor. Sin eso, las cuerdas solas sobre fondo rosado no se entienden como garganta.
- **Piezas de ojo, nariz y lagrimal:** `scripts/lagrimal-mallas.py` y `LagrimalPiezas.tsx`: ojo de cerca con párpados, pestañas, carúncula y huequitos (`Parpados`, `Globo`, `Rincon`, `Hueco`), agua realista (`MatAgua`), lágrima pegada a la piel (`Chorro`), corte con líquido (`Corte` + `AguaCorte`) y bacterias rugosas (`bacilo`). Rostro realista de piel con ventana de rayos X: `Piel` en `ReelLagrimal.tsx`; los párpados finos se cosen con `lagrimal-cara.json`. Para pasar de la cara al ojo sin salto, las dos cámaras usan el mismo encuadre (`enOjo`).
- **Piezas de columna, disco y nervio:** `scripts/discos-mallas.py`, `DiscosPiezas.tsx` y `ReelDiscos.tsx`: vértebras y discos por fuera, corte con hueso esponjoso de celdillas, anillo y gelatina (`Tapa`), agua que tiñe las celdillas por dentro del tejido, hernia irregular (`Bulto`), nervios con hebras (`Hebra`), persona acostada y nervio ciático que se enciende hasta la pierna. En el cuerpo entero solo la parte de la que se habla va en hueso real; el resto, en cristal. Lo que se aprendió: nada de bolitas para el agua, bultos perfectos ni tubos lisos, porque se ven de juguete.
- **Piezas de muela:** `scripts/muela-mallas.py <carpeta model del atlas>` (genera `public/muela/*.bin`, que no se guardan en git), `MuelaPiezas.tsx` y `ReelMuela.tsx`: muela por fuera con encía, corte que se desliza leyendo un volumen 3D (`Tapa`), vasos y nervio de la pulpa (`Vasos`), tubitos de cerca (`Tubitos`), bacterias y ácido sobre el esmalte (`Placa`), hueco que crece (`cav`), y cabeza de cristal con los dientes reales y el nervio dentario. El volumen 3D sirve para abrir cualquier órgano sin repetir las fórmulas en el dibujo.
- **Piezas de piel:** `GranoPiezas.tsx` y `ReelGrano.tsx`, todo por fórmulas, sin archivos aparte: superficie con poros y pelos (`PielP`, `Pelos`), corte con epidermis, dermis, grasa, folículo y glándula (`CorteP`), vasos (`VasosP`), grasa que sube (`Gotas`), escamas y tapón (`Escamas`), bacterias que se dividen (`Bacterias`), glóbulos blancos (`Globulos`) y yemas de los dedos (`Dedos`). Un solo estado `EG` mueve todo y la cámara no corta. Rostro sano reutilizable: `Rostro` en `ReelLagrimal.tsx`. Las fotos de prueba van en 2 procesos, no en 4: con 4 se agota el tiempo de carga.
- Brillos que se suman (aros, partículas) siempre con `SUMA`, para que no salgan negros sobre el fondo.
- **Paisajes u objetos de fuera del cuerpo:** realistas (luz de atardecer, sombras, textura), nunca dibujo infantil.
- **Piezas largas y finas** (huesitos, conductos): encuadrar completas, de lado y sin que la cámara se incline; revisar siempre fotogramas a tamaño grande.

## Videos largos para YouTube (16:9, 8 a 10 minutos)

Cuando pida un tema para un video largo, TODO el video va con el mejor acabado desde el principio, no solo algunas escenas.

**Movimiento (lo más importante para Emerlin):**
- Los recorridos (entrar por la boca, viajar por una arteria, bajar del órgano a la célula) son UN solo plano continuo: la cámara entra y avanza sin cortes, sin brincos y sin reiniciarse, con velocidad suave. Puede durar 15 a 40 s; la cámara sigue el orden de la narración.
- Para eso, construye un solo mundo 3D conectado por recorrido y mueve la cámara por una curva única. El paso de una escala a otra (órgano, tejido, célula, núcleo) ocurre dentro de la escena: atravesando una pared, un poro o un vaso, nunca con desenfoque que tape un corte.
- Corta solo cuando la narración cambie de tema y haya que mostrar otra cosa. Planea los recorridos en el guion y dilo en la tabla de planos (RECORRIDO o CORTE).
- Nada quieto: siempre se mueven la cámara y el sujeto. No repitas el mismo cuerpo, órgano o fondo.

**Imagen:** órganos y tejidos realistas con volumen, brillo húmedo y buena luz; nada de plástico ni bolas de luz quemadas. Un solo texto corto y grande abajo (2 a 5 palabras en mayúsculas, palabra clave amarilla), sin tapar el órgano. Lo que se nombra se ve en pantalla; si el guion guarda una respuesta, la imagen no la regala.

**Proceso:** guion y tabla de planos, voz de Emerlin, fotos de prueba, una muestra corta en movimiento del primer recorrido para que la apruebe, y después el render completo. Al entregar, di claramente qué es nuevo y qué no.

**Técnica:** piezas en `anatomia-reels/src/largo/` (`Kit.tsx`: Escena, Cam, Humedo, Borde, Pelaje, barrido, coser, Instancias). Fotos con `scripts/fotos-largo.mjs`; render por partes con `scripts/render-largo.mjs` en 4 procesos de un navegador cada uno (cerca de 1 fotograma por segundo); unión con `scripts/montar-largo.sh`. Mallas ligeras: demasiados vértices frenan todo. El archivo para enviar por el chat debe pesar menos de 400 MB.

**Entrega para YouTube:** título, descripción, capítulos con tiempos reales y créditos de los modelos 3D usados.

**Miniatura y título (YouTube):**
- Antes de proponer, investiga la competencia de ANATOMÍA (no solo del tema) y compara cada video con lo normal de su propio canal.
- Siempre se ven órganos reales y se entiende que enseña sobre el cuerpo. Nunca una escena que parezca historia, crimen o terror (morgue, pies, sábanas).
- La miniatura abre una pregunta y no da la respuesta; el video la contesta de verdad. Máximo 3 o 4 palabras enormes. El título no repite la miniatura.
- Lo que más funciona en el nicho: "tus órganos" + un tiempo concreto + órganos a la vista dentro del cuerpo.
- La miniatura es el cuello de botella de Emerlin: entrega 3 miniaturas TERMINADAS (no solo prompts), de ideas distintas entre sí, hechas con los órganos 3D del propio video (`src/organos/Mini.tsx` recorta cada órgano; `scripts/miniaturas-organos.mjs` arma los diseños). Recomienda una.
- Tiene que entenderse sola, sin leer el título: dice qué falta y qué pasa ("SIN ESTO / AÑOS"), no palabras sueltas.
- Colores vivos y distintos por panel o fondo blanco; el cuerpo azul sobre fondo oscuro con texto al lado es lo más repetido y se pierde.
- Antes de entregar, pruébala a 168 px de ancho junto a las de la competencia, en fondo claro y oscuro, con la etiqueta de duración puesta.
- Entrega prompts completos para Flow con el texto incluido (texto exacto, tipografía, color, tamaño y posición), 16:9, con la esquina inferior derecha libre.
