#!/usr/bin/env bash
# Render en N tramos paralelos (cada uno con su propio navegador) y unión sin recodificar.
# uso: bash scripts/render_paralelo.sh <Composición> <total_cuadros> <N> <salida.mp4>
set -euo pipefail
cd "$(dirname "$0")/.."
COMP=$1; TOTAL=$2; N=$3; OUT=$4
mkdir -p out/tramos; rm -f out/tramos/*
step=$(( (TOTAL + N - 1) / N ))
for i in $(seq 0 $((N-1))); do
  a=$((i*step)); b=$(( (i+1)*step - 1 )); [ $b -ge $TOTAL ] && b=$((TOTAL-1))
  npx remotion render src/index.ts "$COMP" out/tramos/t$i.mp4 --codec h264 --crf 16 --concurrency 1 --frames=$a-$b \
    --props '{"mute":true}' --timeout 240000 > out/tramos/t$i.log 2>&1 &
done
wait
for i in $(seq 0 $((N-1))); do echo "file 't$i.mp4'"; done > out/tramos/lista.txt
ffmpeg -v error -y -f concat -safe 0 -i out/tramos/lista.txt -map 0:v -c copy "$OUT"
echo "listo: $OUT"
