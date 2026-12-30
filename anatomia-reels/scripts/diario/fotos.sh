# Cuadros de revisión. Uso: fotos.sh <carpeta de trabajo> <CompId> <bundle> <n> <tiemposA> <tiemposB> <escala> <cols> <ancho>
cd "$(dirname "$0")/../.."; W=$1; npx remotion bundle src/index.ts --out-dir $W/$3 2>&1 | grep -i error
f='s/\(.\{0,220\}\).*/\1/'; for T in $5 $6; do (timeout 110 node scripts/fotos-id.mjs $W/$3 $2 $W/f$4 $T $7 | grep "ERROR\|^seg\|rror" | sort -u | sed "$f" | tail -8) & done; wait
python3 scripts/diario/hoja.py $W/f$4 $W/h$4.jpg $8 $9
