#!/bin/bash
# usage: app_preview_encode.sh iphone|ipad  (frames from app_preview.py, sound in /tmp/preview/{a,b}.wav)
set -e
F=$(python3 -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
D=/tmp/preview/$1
OUT=/app/frontend/public/app-store-screenshots/eigengrau-app-preview-$1.mp4
$F -y -nostdin -hide_banner -loglevel error \
  -framerate 30 -i $D/A/%04d.jpg -framerate 30 -i $D/B/%04d.jpg \
  -i /tmp/preview/a.wav -i /tmp/preview/b.wav \
  -filter_complex "[0:v]settb=1/30,fps=30[a];[1:v]settb=1/30,fps=30[b];[a][b]xfade=transition=fade:duration=2.5:offset=7.5,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p[v];\
[2:a]atrim=0:10,afade=t=in:d=1[x];[3:a]atrim=0:12.5,afade=t=out:st=11:d=1.5[y];[x][y]acrossfade=d=2.5,aresample=48000[au]" \
  -map "[v]" -map "[au]" -c:v libx264 -profile:v high -level 4.0 -preset slow -crf 17 -maxrate 10M -bufsize 20M -r 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 256k -ac 2 -ar 48000 -movflags +faststart -t 20 $OUT
echo $OUT
