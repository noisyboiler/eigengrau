#!/bin/bash
# usage: app_preview_encode.sh iphone|ipad  (frames from app_preview.py, sound in /tmp/preview/{a,b}.wav)
set -e
F=$(python3 -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
D=/tmp/preview/$1
A=${A:-10}; B=${B:-12.5}; X=${X:-2.5}; T=$(python3 -c "print($A+$B-$X)"); OFF=$(python3 -c "print($A-$X)"); BO=$(python3 -c "print($B-1.5)")
OUT=/app/frontend/public/app-store-screenshots/eigengrau-${NAME:-app-preview}-$1.mp4
$F -y -nostdin -hide_banner -loglevel error \
  -framerate 30 -i $D/A/%04d.jpg -framerate 30 -i $D/B/%04d.jpg \
  -i /tmp/preview/a.wav -i /tmp/preview/b.wav \
  -filter_complex "[0:v]settb=1/30,fps=30[a];[1:v]settb=1/30,fps=30[b];[a][b]xfade=transition=fade:duration=$X:offset=$OFF,scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p[v];\
[2:a]atrim=0:$A,afade=t=in:d=1[x];[3:a]atrim=0:$B,afade=t=out:st=$BO:d=1.5[y];[x][y]acrossfade=d=$X,aresample=48000[au]" \
  -map "[v]" -map "[au]" -c:v libx264 -profile:v high -level 4.0 -preset slow -crf 17 -maxrate 10M -bufsize 20M -r 30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 256k -ac 2 -ar 48000 -movflags +faststart -t $T $OUT
echo $OUT
