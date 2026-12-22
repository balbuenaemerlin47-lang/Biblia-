#!/bin/bash
# bash scripts/montar-largo.sh <original.mp4> <mezcla.wav> <carpeta con T1..T5.mp4> <salida.mp4>
# Cambia los tramos nuevos en su fotograma exacto y deja el sonido final intacto.
set -e
V=$1; A=$2; D=$3; OUT=$4; W=$D/seg; mkdir -p $W
COL="scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709"
ENC="-an -c:v libx264 -preset fast -crf 17 -threads 2 -r 30 -g 60 -video_track_timescale 30000"
o() { ffmpeg -v error -y -ss $(python3 -c "print(max(0,$2/30-0.001))") -i $V -frames:v $(($3-$2)) -vf "$COL" $ENC $W/$1.mp4; }
n() { ffmpeg -v error -y -i $D/T$2.mp4 -frames:v $3 -vf "tpad=stop_mode=clone:stop=5,$COL" $ENC $W/$1.mp4; }
(o 00 0 2300; o 02 5814 5984; o 04 6166 8589; n 01 1 1347) &
(o 00b 2300 4467; o 06 10540 11579; n 05 2 1951; n 03 4 182) &
(o 08 12462 12765; o 10 15155 16980; n 09 3 2390; n 07 5 883) &
wait
for i in 00 00b 01 02 03 04 05 06 07 08 09 10; do echo "file '$(realpath $W/$i.mp4)'"; done > $W/l.txt
ffmpeg -v error -y -f concat -safe 0 -i $W/l.txt -i $A -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart $OUT
ffprobe -v error -count_packets -show_entries stream=codec_name,nb_read_packets,duration -of csv=p=0 $OUT
