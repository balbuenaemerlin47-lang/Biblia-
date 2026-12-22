#!/bin/bash
# resumable render in chunks of 600 frames -> /home/user/render/parts (copied to project folder too)
cd /home/user/muerte
TOTAL=$(node -e "const d=require('./src/data.json');console.log(Math.ceil(d.total*30))")
mkdir -p /home/user/render/parts /mnt/project-files/dentro-de-ti-guiones/video-despues-de-morir/partes
S=0; i=0
while [ $S -lt $TOTAL ]; do
  E=$((S+599)); [ $E -ge $TOTAL ] && E=$((TOTAL-1))
  P=$(printf "/home/user/render/parts/p%03d.mp4" $i)
  M=$(printf "/mnt/project-files/dentro-de-ti-guiones/video-despues-de-morir/partes/p%03d.mp4" $i)
  if [ ! -s "$P" ] && [ -s "$M" ]; then cp "$M" "$P"; fi
  if [ ! -s "$P" ]; then
    echo "$(date +%T) render $i $S-$E"
    tools/render_range.sh $S $E "$P.tmp.mp4" && mv "$P.tmp.mp4" "$P" && cp "$P" "$M"
  fi
  S=$((E+1)); i=$((i+1))
done
echo "$(date +%T) ALL DONE"
