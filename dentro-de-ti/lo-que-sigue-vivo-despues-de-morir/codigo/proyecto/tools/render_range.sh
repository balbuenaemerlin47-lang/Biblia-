#!/bin/bash
# render_range.sh START END OUT.mp4
cd /home/user/muerte
npx remotion render src/index.ts Muerte "$3" --frames=$1-$2 --gl=swangle \
  --browser-executable=/home/user/chrome-headless-shell-linux64/chrome-headless-shell \
  --concurrency=4 --crf=17 --x264-preset=medium --log=error --timeout=240000
