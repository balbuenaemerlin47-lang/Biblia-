# Análisis del video de referencia (42,7 s, 30 fps, 1278 cuadros)

Los cuadros del video están solo en `referencias/`, que no se sube al repositorio. Aquí va lo aprendido.

## Personaje
- Cabeza blanca enorme: un 40 % de la altura. Cara plana de dibujo con contorno negro grueso. El cuerpo sí tiene volumen (abrigo largo con costuras) y recibe la luz del mundo (sol cálido, sombras suaves). El contraste entre el muñeco de dibujo y el mundo con luz real es lo que lo hace verse "caro".
- **Lo que da la fluidez: una tela larga que cuelga del cuello** (en el original, una bufanda a rayas hasta las rodillas).
  - Sigue al cuerpo con 4 a 6 cuadros de retraso.
  - Al frenar se pasa de largo y oscila 2 o 3 veces antes de asentarse, en ~1 s.
  - En los barridos y saltos vuela casi en horizontal. Quieto, se mece un poquito; nunca queda tiesa.
  - Nuestro personaje lleva su versión propia: una corbata roja larguísima con rayas doradas, con física (`Character.ts`, `simulateTie`).
- Gestos cada 1 a 1,5 s, uno por frase: señala a la cámara, se apoya en el objeto, salta con los brazos arriba, se encoge de hombros. Nunca está en pose neutra.
- La cara cambia casi en cada palabra: pícaro (párpado caído y media sonrisa), susto (ojos redondos con pupila y boca en O), feliz (^ ^ con boca abierta). La cabeza se inclina hacia el lado del gesto.
- Los secundarios van en el mismo estilo (soldados con casco, maniquíes grises) y reaccionan con cara de susto.

## Cámara y montaje
- Unos 40 cambios en 42 s: un plano o barrido cada ~1 s. Ningún plano está quieto.
- Barridos con desenfoque de movimiento muy fuerte (0,2-0,3 s), que dejan la pantalla casi solo de color.
- El personaje ocupa del 40 al 60 % del cuadro, desde el pecho para arriba o de cuerpo entero. Muchos planos bajos mirando hacia arriba.
- Desenfoque de fondo marcado: personaje nítido, fondo suave.

## Mundo y efectos
- Mundo 3D detallado con luz cálida de tarde: árboles de otoño, tanques, explosión de humo con volumen y hojas suspendidas.
- Marcador arriba: `▶ CORRE / ❚❚ PARADO / ◀◀ ATRÁS / ❚❚ DESLIZA` con segundos (0,35 → 0,68 → 0,69 congelado, 0,78 → 0,34 → 0,00 atrás, 0,58 → 0,64 deslizando).
- Contadores gigantes amarillos (70 → 198 → 200+, 60, 57M) con lluvia de tarjetas y barridos.
- Subtítulos de 1 a 3 palabras en Montserrat ExtraBold, con la palabra clave en amarillo, a ~62 % de la altura.
- Bucle: empieza y termina con "¡Congelado!" en el mismo encuadre.

## Estructura de la narración (SRT)
1. Gancho (0-1 s): "¡Congelado!" con la explosión parada.
2. El personaje habla a la cámara y demuestra el truco: parar, rebobinar, apagar la gravedad (1-10 s).
3. Chiste: una sala gris con maniquíes rígidos, "¿no se congeló la pantalla? Esa es su animación" (10-16 s).
4. Pruebas con contadores (16-32 s).
5. Urgencia y llamada a la acción con el tiempo deslizando (33-41 s).
6. Vuelve a "¡Congelado!" para cerrar el bucle.
