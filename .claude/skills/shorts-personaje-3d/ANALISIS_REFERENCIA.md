# Análisis del video de referencia (42,7 s, 30 fps, 1278 cuadros)

Los cuadros del video están solo en `referencias/` (no se sube al repositorio). Revisado entero a 3 cuadros por segundo
(`referencias/prof/s_*.jpg`) y tramos a 30 cuadros por segundo (`m_00.jpg` apertura, `m_12.jpg` gestos).

## 0. Lo más importante (lo que faltaba en las pruebas)
**El mundo NO es de caricatura. Es 3D realista** (como un juego moderno), y **solo los personajes son de dibujo**.
Ese contraste es el estilo. Un mundo "de juguete" (colores planos, árboles de bolitas) se ve infantil.
- Cielo real: azul intenso arriba, nubes cúmulo grandes y blancas con volumen, bruma cálida en el horizonte.
- Luz de tarde dorada: sol bajo y lateral, sombras largas, luz de borde en los personajes, rebote cálido.
- Materiales con textura real: camino de tierra con grava, charcos y piedras; pasto verde con matas; metal gris del tanque
  con desgaste; madera; tela de banderas.
- Mucha profundidad: varias capas (primer plano, personaje, objetos medianos, bosque lejano, cielo) y desenfoque fuerte del fondo.
- Corrección de color tipo cine: naranjas y amarillos cálidos contra azul-verdoso, contraste alto, brillo (bloom) suave.

## 1. El escenario principal (paso fronterizo en el campo, otoño)
- Camino de tierra que se aleja al fondo, con bordes de pasto.
- Barrera de paso a nivel roja y blanca, levantada.
- Banderas grandes que ondean (tela con física, se mueven siempre aunque el resto esté parado).
- Postes de telégrafo de madera con cables, casetas de guardia con postes a rayas, cercas.
- Tanques grandes realistas (gris oscuro, orugas, cañón), uno con un soldado asomado arriba.
- Árboles de otoño: copas densas naranja y amarillo, pinos verde oscuro detrás, bosque lejano azulado por la bruma.
- Otros escenarios de 1 a 2 s para ilustrar una frase: un acorazado con una ola congelada, un tren de vapor saliendo de
  un túnel, una sala gris con maniquíes, una casa.

## 2. Partículas y lo que pasa alrededor (siempre hay algo moviéndose)
- **Hojas amarillas** pequeñas por todas partes, girando y cayendo. Al congelar quedan suspendidas en el aire.
- **Terrones y piedritas** que salen volando de la explosión y de los pies; quedan suspendidos al congelar.
- **Polvo** levantado del camino (nubes bajas, beige, semitransparentes).
- **Explosión**: bola naranja abultada con volumen y sombras (no plana), humo gris oscuro en bolas, chispas.
- **Anillos de choque** transparentes alrededor del proyectil (círculos concéntricos que deforman lo de atrás).
- **Burbuja del congelado**: esfera de cristal que se expande desde el personaje, con borde brillante y reflejo.
- **Lluvia de tarjetas** con desenfoque de movimiento en las partes de los contadores.
- Secundarios (soldados con casco, mismo estilo de cuerpo) que se asoman, reaccionan, hablan con globos de texto.

## 3. El personaje
- Cabeza blanca enorme (~40 % de la altura), cara plana con contorno negro grueso; cambia de expresión casi en cada
  palabra, de golpe (de un cuadro al siguiente, no se mezcla).
- Abrigo largo con volumen que recibe la luz del mundo (sombra propia, luz de borde). Brazos y piernas de línea negra fina.
- Gorro de aviador de cuero con orejeras que cuelgan y se mecen.
- **Bufanda gruesa tejida** (tubo redondo con relieve de punto, con flecos), muy larga: es lo que da fluidez.
  - Se balancea de lado a lado mucho, se retrasa 4–6 cuadros, se pasa y oscila 2–3 veces.

## 4. Cómo se mueve (medido cuadro a cuadro)
- **Pose a pose con golpes rápidos**: un gesto nuevo llega en 4–6 cuadros (0,13–0,2 s), se pasa un poco y se asienta.
  Después lo sostiene ~0,5–1 s con un vaivén pequeño. Nunca vuelve a una pose neutra.
- Poses de acción exageradas: corriendo inclinado hacia delante con una pierna atrás, brazos abiertos, saltos con
  los brazos arriba, señalando con el brazo estirado, manos en la cintura, puño al pecho.
- La cabeza se inclina y se mueve con cada gesto; los hombros acompañan.
- La apertura (0–1 s): todo en cámara lenta continua (el mundo va de 0,35 a 0,68 s y se para). La cámara deriva
  despacio sin detenerse; el personaje queda congelado en plena zancada con el proyectil pasando a su lado.

## 5. Cámara y montaje
- Lente larga (teleobjetivo, campo ~30–35°): el fondo se ve grande y comprimido detrás del personaje.
- **El personaje NO llena la pantalla**: ocupa 35–55 % del alto, casi siempre de rodillas o cintura para arriba, con
  mucho mundo alrededor. Planos un poco bajos.
- Unos 40 cambios en 42 s; cada plano tiene movimiento (acercamiento lento, deriva o giro).
- Barridos con desenfoque de movimiento muy fuerte (0,2–0,3 s) entre planos.
- Personaje nítido y fondo desenfocado.

## 6. Gráficos encima
- Marcador arriba en una píldora azul oscuro con borde amarillo: `▶ CORRE / ❚❚ PARADO / ◀◀ ATRÁS / ❚❚ DESLIZA` y los
  segundos del mundo.
- Subtítulos de 1 a 3 palabras en Montserrat ExtraBold, blanco con la palabra clave en amarillo, borde negro.
- Contadores gigantes amarillos en 3D que suben y frenan; tarjetas de reseñas que aparecen con barrido.
- Bucle: empieza y termina con "¡Congelado!" en el mismo encuadre.

## 7. Estructura de la narración (SRT)
1. Gancho (0–1 s) con la explosión congelada.
2. Habla a la cámara y demuestra el truco: parar, rebobinar, apagar la gravedad (1–10 s).
3. Chiste en un escenario distinto (10–16 s).
4. Pruebas con contadores (16–32 s).
5. Urgencia y llamada a la acción con el tiempo deslizando (33–41 s).
6. Vuelve al gancho para cerrar el bucle.

## 8. Qué estaba mal en nuestras pruebas y cómo se corrige
| En la prueba | En la referencia | Corrección |
|---|---|---|
| Mundo de juguete con colores planos (modelos low-poly de bolitas) | Mundo realista con texturas y luz de atardecer | Cielo HDRI real, texturas PBR (Poly Haven, CC0), materiales físicos, sombras largas y bruma |
| Personaje gigante, pegado a la cámara | 35–55 % del alto con el mundo alrededor | Lente larga (~32°) y cámara más lejos |
| Gestos que se mezclan despacio | Pose a pose: llega en 4–6 cuadros, se pasa y sostiene | Transición de 0,15 s con rebote y poses más exageradas |
| Personaje casi siempre de pie | Poses de acción: zancada, salto, inclinado | Poses propias de cuerpo entero |
| Pocas partículas | Hojas, terrones, polvo, chispas, anillos de choque, burbuja | Sistemas de partículas que dependen del reloj del mundo |
| Explosión de bolas planas | Bola abultada con volumen, humo y sombras | Bolas con relieve y material con sombreado |
| Mundo vacío | Barrera, banderas que ondean, postes con cables, tanques, soldados | Construir esos objetos |
