# Lo que sigue vivo en tu cuerpo después de morir (Dentro de Ti)

Video largo final, 9:26, 1920x1080, 30 fps. Es el render original hecho con código (Remotion + Three.js), sin recomprimir la imagen. El sonido es la mezcla final (voz, música y efectos suaves) en AAC 320 kbps dentro del MP4.

## Qué hay aquí

- `video/`: el video en 12 partes (`.parte00` a `.parte11`), cada una de menos de 90 MB. Unidas pesan 1.010.055.450 bytes.
- `audio/`: la mezcla final sin compresión (WAV), en 2 partes.
- `voces/`: las 4 voces originales (`muerte_1.wav` a `muerte_4.wav`).
- `codigo/proyecto/`: el proyecto de Remotion (escenas, efectos, textos, mezcla de sonido). Sin `node_modules`.
- `codigo/scripts/`: scripts para sacar el tiempo de cada palabra y preparar los modelos 3D.
- `codigo/datos/`: los tiempos de cada palabra.

## Cómo volver a unir el video

Descarga todas las partes en la misma carpeta y luego:

Linux o Mac:

```
cat lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte* > lo_que_sigue_vivo_despues_de_morir_1080p.mp4
```

Windows (CMD):

```
copy /b lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte00+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte01+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte02+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte03+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte04+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte05+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte06+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte07+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte08+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte09+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte10+lo_que_sigue_vivo_despues_de_morir_1080p.mp4.parte11 lo_que_sigue_vivo_despues_de_morir_1080p.mp4
```

El audio se une igual: `cat mezcla_final_voz_musica_efectos.wav.parte* > mezcla_final_voz_musica_efectos.wav`

Comprobación (SHA-256 del archivo ya unido):

- Video: `e107c4a78fc00a7ebf281a17e43107591a249a43366a8d166186140a6c66074c`
- Audio: `3d0882872a69366f8edc6fae955ad1e3fc0e581626c9b7aadd6c9901d41888ff`

## Cómo volver a renderizar

En `codigo/proyecto`: `npm install`, copia las voces y la mezcla a `public/audio/` y usa `tools/render_all.sh`. Se renderizó con Chrome headless y `--gl=swangle`.

## Crédito obligatorio

Los órganos 3D salen de BodyParts3D, © Database Center for Life Science, licencia CC BY 4.0. Pon en la descripción de YouTube: "Modelos anatómicos: BodyParts3D, Database Center for Life Science (CC BY 4.0)".
