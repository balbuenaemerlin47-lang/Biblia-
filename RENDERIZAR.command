#!/bin/bash
# Doble clic en Mac: renderiza «David y Goliat» y lo junta con la mezcla de audio en salidas/.
cd "$(dirname "$0")" || exit 1
pausa() { echo; read -n 1 -s -r -p "Pulsa una tecla para cerrar..."; echo; }
for p in node npx ffmpeg; do command -v $p >/dev/null || { echo "Falta $p. Instálalo (Node.js y ffmpeg) y vuelve a intentar."; pausa; exit 1; }; done
[ -f public/david/mezcla.wav ] || { echo "Falta public/david/mezcla.wav (la voz mezclada)."; pausa; exit 1; }
[ -d node_modules ] || { echo "Instalando dependencias (una sola vez)..."; npm install || { echo "Error en npm install"; pausa; exit 1; }; }
mkdir -p out salidas
TS=$(date +%Y%m%d_%H%M%S)
echo "Renderizando el video (puede tardar)..."
npx remotion render src/index.ts David "out/david_video_$TS.mp4" --codec h264 --crf 16 --props '{"mute":true}' || { echo "El render falló (mira el error arriba)."; pausa; exit 1; }
ffmpeg -v error -y -i "out/david_video_$TS.mp4" -i public/david/mezcla.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "salidas/david_y_goliat_$TS.mp4" || { echo "No se pudo juntar el audio."; pausa; exit 1; }
echo; echo "Listo: $(pwd)/salidas/david_y_goliat_$TS.mp4"; pausa
