#!/usr/bin/env bash
# Mezcla final: voz al frente, música+efectos ~5-10 dB abajo con ducking, -14 LUFS / -1.5 dBTP.
# uso: bash scripts/mezcla_titanic.sh  (desde la raíz del proyecto)
set -euo pipefail
cd "$(dirname "$0")/../public/titanic"
ffmpeg -v error -y -i musica.wav -i efectos.wav -filter_complex "[0][1]amix=inputs=2:normalize=0" fondo.wav
ffmpeg -v error -y -i voz.wav -i fondo.wav -filter_complex "[0]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit=2[v][sc];[1]volume=-5.2dB[b];[b][sc]sidechaincompress=threshold=0.03:ratio=2.5:attack=20:release=350[bd];[v][bd]amix=inputs=2:normalize=0,alimiter=limit=0.9:level=false[m]" -map "[m]" -ar 48000 mezcla_pre.wav
J=$(ffmpeg -hide_banner -i mezcla_pre.wav -af loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g() { echo "$J" | python3 -I -c "import json,sys;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i mezcla_pre.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 mezcla.wav
rm -f mezcla_pre.wav fondo.wav
ffmpeg -hide_banner -i mezcla.wav -af ebur128=peak=true -f null - 2>&1 | grep -A20 Summary | grep -E "I:|Peak:"
