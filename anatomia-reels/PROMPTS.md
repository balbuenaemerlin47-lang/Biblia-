# Prompts: Flow (imágenes) + Claude Code (guion y animación)

Dos partes:
- **A. Los 4 pasos para Claude Code** (el mismo método del video, adaptado a Flow).
- **B. Biblioteca de prompts de Flow por órgano** (cópialos tal cual en Flow).

Los prompts de imagen van en **inglés** porque Flow obedece mejor así; todo lo demás, en español.

---

## A. Los 4 pasos para Claude Code

Usa el modelo más capaz con esfuerzo alto/máximo. Pega cada paso en orden, en la misma conversación,
dentro de la carpeta `anatomia-reels`. Cambia solo lo que está entre `[[ ]]`.

### Paso 1 — Guion y plan (todavía nada de imágenes)

```
Vamos a hacer un reel vertical (9:16) de anatomía, de unos 35 segundos (≈ 85 palabras),
narrado por una sola voz calmada, en español neutro. Mi idea: [[ESCRIBE TU IDEA AQUÍ, p. ej.
"el corazón: cómo una chispa eléctrica hace cada latido"]].

Cómo debe sonar el guion:
- Como una persona explicándole algo a un amigo. Frases cortas, palabras simples.
- La primera frase dice qué estamos viendo y despierta curiosidad. Sin intro ni relleno.
- Solo datos conocidos. Nada de cifras inventadas: si no estás seguro de un dato, quítalo.
- Un solo viaje de cámara continuo, sin cortes: empieza en algo que todos reconocen (el órgano),
  entra al detalle que lo explica (la célula y luego algo microscópico en una lupa) y termina
  alejándose hasta el inicio, para que el reel se repita en bucle.
- Cada oración tiene algo en pantalla que coincide exactamente.

Entrégame:
1. El guion (texto limpio para la voz).
2. La lista de tomas: para cada oración, qué se ve, qué hace la cámara y qué etiqueta o cifra sale.
3. La lista de imágenes (3 a 5): organo, celula, lupa (y opcionales). Cada una es UN solo objeto,
   porque la animación las moverá por separado. Las etiquetas, números y textos los pone la
   animación, nunca van dibujados en las imágenes.
No hagas imágenes ni animación todavía.
```

### Paso 2 — Que Claude escriba los prompts para Flow

```
Ahora escribe los prompts para generar cada imagen de la lista en Google Flow (yo las genero y
las descargo). Para cada imagen dame: nombre de archivo, formato (1:1, o 9:16 si el objeto es
claramente alto, como una neurona) y el prompt en inglés.
Usa SIEMPRE este estilo, igual en todas las imágenes:
"Black and white scientific illustration in the style of a vintage anatomy textbook engraving,
fine black ink lines, delicate cross-hatching and soft graphite shading. [SUJETO]. A single
isolated object, centered, filling about 75% of the frame, nothing touching the edges. Plain
pure white background. No text, no labels, no numbers, no arrows, no color, no drop shadow,
no frame, no border."
(Excepción: la imagen "lupa" sí puede llenar todo el cuadro, porque va dentro de un círculo.)
Revisa la biblioteca de PROMPTS.md por si el órgano ya está.
Luego dime exactamente en qué carpeta guardarlas: entrada/[[tema]]/organo.png, celula.png, lupa.png.
```

> En Flow: crea un proyecto → modo de imagen → pega el prompt → elige la proporción →
> genera 2–4 variantes → descarga la mejor como PNG. Si sale texto o flechas, vuelve a generar
> agregando "absolutely no text or letters".

### Paso 3 — La animación (cuando ya tengas imágenes y voz)

```
Ya guardé las imágenes en entrada/[[tema]]/ y la voz en public/[[tema]]/voz.mp3.
Ahora la animación, con el motor de este proyecto (lee README.md y reels/cerebro.json):
1. Corre: npm run fondo -- entrada/[[tema]]
2. Saca los tiempos de la voz (ffmpeg -i public/[[tema]]/voz.mp3 -af silencedetect=n=-35dB:d=0.25 -f null -)
   y reparte cada oración de la lista de tomas según esas pausas.
3. Crea reels/[[tema]].json: duración = voz + 1 s, voz = "[[tema]]/voz.mp3". Una sola cámara:
   la célula escondida pequeña dentro del órgano y zoom x8–x10 hacia ella; etiquetas en
   MAYÚSCULAS que entran justo cuando la voz dice la palabra; pulsos de luz por las rutas
   (dendritas, axón, fibras, vasos…); anillo alrededor de la estructura clave; lupa colgando
   del detalle con la imagen lupa.png; contador con la cifra; al final, salto de regreso al órgano.
   Agrega sonidos (riser antes de cada salto, boom al aterrizar, clac en etiquetas, ping en pulsos,
   clics en el contador, whoosh en viajes).
4. Renderiza los fotogramas de revisión (npm run render -- [[tema]] --fotos), míralos y corrige
   anclas, rutas y textos que no caigan sobre la estructura correcta o se salgan de pantalla.
5. Render final: npm run render -- [[tema]]. Dime la duración y qué ajustarías.
```

### Paso 4 — Video largo (10 minutos)

```
Hagamos un video largo de YouTube (16:9 o 9:16, dime cuál prefieres) de unos 10 minutos sobre
[[TEMA]], trabajando por tu cuenta en bloques de 1 minuto. Mismo método y mismo estilo de imagen:
para cada bloque, guion (≈150 palabras), lista de tomas, lista de imágenes con prompts para Flow,
y un reels/[[tema]]-bloqueNN.json. Un solo viaje de cámara por bloque y cada bloque termina donde
empieza el siguiente. No generes nada todavía: primero muéstrame el bloque 1 completo, y cuando
lo apruebe sigues con los demás. Al final une los MP4 con ffmpeg (concat) en out/[[tema]]-completo.mp4.
```

---

## B. Biblioteca de prompts de Flow por órgano

### Bloque de estilo (va al final de CADA prompt)

**Estilo grabado (el de él, recomendado)** — usa `"tipoImagen": "grabado"`:
```
Black and white scientific illustration in the style of a vintage anatomy textbook engraving, fine black ink lines, delicate cross-hatching and soft graphite shading. A single isolated object, centered, filling about 75% of the frame, nothing touching the edges. Plain pure white background. No text, no labels, no numbers, no arrows, no color, no drop shadow, no frame, no border.
```

**Estilo 3D porcelana (alternativa más "3D")** — usa `"tipoImagen": "3d"`:
```
Photorealistic 3D medical render, sculpted in matte white porcelain and plaster, soft studio lighting from the upper left, subtle ambient occlusion, very fine surface detail, slightly translucent edges. A single isolated object, centered, filling about 75% of the frame, nothing touching the edges. Plain solid pure black background. No text, no labels, no numbers, no arrows, no color.
```

Para la **lupa**, cambia la frase del encuadre por: `Close-up microscopic view filling the whole square frame.`

Proporción: `organo` 1:1 · `celula` 9:16 si es alargada (neurona, fibra, nefrona), si no 1:1 · `lupa` 1:1.

> Las cifras son aproximadas y conocidas; aun así, verifícalas antes de publicar.

---

### 🧠 Cerebro
- **organo** (1:1): `Side view of a whole adult human brain with cerebellum and brainstem, detailed gyri and sulci,`
- **celula** (9:16): `A single pyramidal neuron standing vertically: cell body with nucleus near the top, many branching dendrites spreading upward, one long myelinated axon running straight down with nodes of Ranvier, ending in small branching axon terminals at the bottom,`
- **lupa** (1:1): `A chemical synapse: rounded presynaptic axon terminal at the top full of small round vesicles, a narrow synaptic cleft with tiny neurotransmitter dots, and the postsynaptic membrane with receptor channels at the bottom,`
- Etiquetas: NEURONA · DENDRITAS · AXÓN · SINAPSIS — Cifra: `≈ 86,000,000,000` neuronas en tu cerebro

### ❤️ Corazón
- **organo**: `Anterior view of a whole human heart with aorta, pulmonary trunk and coronary arteries,`
- **celula** (9:16): `A short segment of cardiac muscle fibers seen up close, branching striated cells joined by intercalated discs, oriented vertically,`
- **lupa**: `The aortic valve seen from above with its three half-moon cusps, slightly open,`
- Extra opcional **detalle**: `The sinoatrial node region of the right atrium wall, small cluster of specialized pacemaker cells,`
- Etiquetas: NODO SINUSAL · FIBRA CARDIACA · VÁLVULA AÓRTICA — Cifra: `≈ 100,000` latidos al día

### 🫁 Pulmones
- **organo**: `Front view of both human lungs with trachea and bronchial tree,`
- **celula** (9:16): `A terminal bronchiole branching downward into a cluster of grape-like alveoli, wrapped in a fine net of capillaries,`
- **lupa**: `Cross-section of a single alveolus wall touching a capillary with red blood cells, showing the thin barrier where oxygen passes,`
- Etiquetas: BRONQUIOS · ALVÉOLOS · CAPILAR — Cifra: `≈ 480,000,000` alvéolos

### 👁️ Ojo
- **organo**: `A human eyeball in three-quarter view with optic nerve and extraocular muscles,`
- **celula** (9:16): `A single rod photoreceptor cell standing vertically, stacked membrane discs in the outer segment, nucleus and synaptic terminal at the bottom,`
- **lupa**: `Microscopic layers of the retina with rods and cones side by side,`
- Etiquetas: RETINA · BASTÓN · CONOS — Cifra: `≈ 120,000,000` bastones en cada ojo

### 👂 Oído
- **organo**: `The human inner ear: snail-shaped cochlea with semicircular canals and auditory nerve,`
- **celula** (9:16): `A single inner hair cell standing vertically with a bundle of stereocilia on top and a nerve fiber at its base,`
- **lupa**: `Close-up of the stereocilia bundle arranged in rows like a staircase, linked by tiny tip links,`
- Etiquetas: CÓCLEA · CÉLULA CILIADA · ESTEREOCILIOS — Cifra: `≈ 15,000` células ciliadas por oído

### 🟤 Hígado
- **organo**: `Anterior view of a whole human liver with gallbladder,`
- **celula**: `A single hexagonal liver lobule with a central vein and rows of hepatocytes radiating outward,`
- **lupa**: `A few hepatocytes lining a sinusoid with blood cells flowing through,`
- Etiquetas: LOBULILLO · HEPATOCITOS · SINUSOIDE — Cifra: `≈ 1.5` litros de sangre por minuto (usa `"decimales": 1`)

### 🫘 Riñón
- **organo**: `A human kidney cut lengthwise showing cortex, medulla, renal pyramids and pelvis, with renal artery and vein,`
- **celula** (9:16): `A single nephron standing vertically: glomerulus inside Bowman's capsule at the top, twisting tubules and the long loop of Henle going down,`
- **lupa**: `Close-up of a glomerulus, a tight ball of capillaries inside a cup-shaped capsule,`
- Etiquetas: NEFRONA · GLOMÉRULO · ASA DE HENLE — Cifra: `≈ 1,000,000` nefronas por riñón · o `≈ 180` litros filtrados al día

### 🟠 Estómago
- **organo**: `A whole human stomach with esophagus entrance and duodenum exit, inner folds visible through a partial cut-away,`
- **celula** (9:16): `A single gastric pit going down into a gastric gland lined with parietal and chief cells, oriented vertically,`
- **lupa**: `A parietal cell close-up with deep canaliculi releasing tiny droplets of acid,`
- Etiquetas: GLÁNDULA GÁSTRICA · CÉLULA PARIETAL · ÁCIDO — Cifra: `≈ 2` litros de jugo gástrico al día

### 🌀 Intestino delgado
- **organo**: `A coiled human small intestine, loops neatly arranged,`
- **celula** (9:16): `A single intestinal villus standing vertically like a finger, covered in absorptive cells, with a capillary network and lacteal inside,`
- **lupa**: `Microvilli on the surface of an intestinal cell, a dense brush border,`
- Etiquetas: VELLOSIDAD · MICROVELLOSIDADES · CAPILARES — Cifra: `≈ 6` metros de largo

### 🧴 Piel
- **organo**: `A cube-shaped block of human skin in cross-section showing epidermis, dermis, a hair follicle, a sweat gland and fat layer,`
- **celula** (9:16): `A vertical column of epidermal layers, from round living cells at the bottom to flat dead cells at the top,`
- **lupa**: `A melanocyte with long branches passing pigment granules to neighboring skin cells,`
- Etiquetas: EPIDERMIS · FOLÍCULO · MELANOCITO — Cifra: `≈ 30,000` células de piel que pierdes por minuto

### 🦴 Hueso
- **organo**: `A human femur bone, with one end cut open to show spongy bone inside,`
- **celula**: `A single osteon (Haversian system): concentric rings of bone around a central canal with tiny osteocyte spaces,`
- **lupa**: `An osteocyte inside its lacuna with long thin branches reaching through tiny canals,`
- Etiquetas: HUESO ESPONJOSO · OSTEONA · OSTEOCITO — Cifra: `206` huesos (adulto)

### 💪 Músculo
- **organo**: `A human biceps muscle with its tendons, slightly cut to show bundles of fibers inside,`
- **celula** (9:16): `A single long skeletal muscle fiber oriented vertically, striated, made of many parallel myofibrils, with several nuclei along its side,`
- **lupa**: `A sarcomere close-up with interlocking thick and thin filaments between two Z-lines,`
- Etiquetas: FASCÍCULO · FIBRA MUSCULAR · SARCÓMERO — Cifra: `≈ 600` músculos en tu cuerpo

### 🩸 Sangre
- **organo**: `A short section of a human artery cut open, with blood cells flowing inside,`
- **celula**: `A single red blood cell, biconcave disc shape, seen in three-quarter view,`
- **lupa**: `A white blood cell (neutrophil) with its lobed nucleus engulfing a bacterium,`
- Etiquetas: GLÓBULO ROJO · HEMOGLOBINA · GLÓBULO BLANCO — Cifra: `≈ 25,000,000,000,000` glóbulos rojos

### 🧬 ADN / la célula
- **organo**: `A single human cell in cut-away view showing nucleus, mitochondria and organelles,`
- **celula** (9:16): `A single X-shaped chromosome standing vertically, made of tightly coiled chromatin,`
- **lupa**: `A short segment of the DNA double helix with base pairs like rungs of a ladder,`
- Etiquetas: NÚCLEO · CROMOSOMA · ADN — Cifra: `≈ 2` metros de ADN en cada célula · o `≈ 3,000,000,000` pares de bases

### 🟡 Páncreas
- **organo**: `A human pancreas with its head nestled in the curve of the duodenum and the spleen at its tail,`
- **celula**: `A single islet of Langerhans, a round cluster of hormone-producing cells surrounded by acinar tissue,`
- **lupa**: `A beta cell releasing tiny insulin granules into a nearby capillary,`
- Etiquetas: ISLOTE · CÉLULA BETA · INSULINA — Cifra: `≈ 1,000,000` islotes

---

### Plantilla para cualquier otro órgano
```
organo: [vista completa y reconocible del órgano] + bloque de estilo
celula: [la célula o unidad funcional clave, de pie/vertical si es alargada] + bloque de estilo
lupa:   [el detalle microscópico que explica cómo funciona], close-up filling the whole square frame + bloque de estilo
```
Estructura del guion: órgano → célula → función (pulsos de luz) → detalle en lupa → cifra → regreso al órgano.
