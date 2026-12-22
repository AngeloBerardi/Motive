#!/bin/sh
# Da un filmato breve a un video muto che gira in tondo senza salto: la coda sfuma sulla testa.
# Uso: giro.sh ingresso.mp4 uscita.mp4 [secondi di sfumatura]
S=${3:-1.2}; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"); T=$(echo "$D - $S" | bc -l)
ffmpeg -y -loglevel error -i "$1" -filter_complex "[0:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24,format=yuv420p,split=2[a][b];[a]trim=$S:$D,setpts=PTS-STARTPTS[x];[b]trim=0:$S,setpts=PTS-STARTPTS[y];[x][y]xfade=transition=fade:duration=$S:offset=$(echo "$T - $S" | bc -l)" -an -pix_fmt yuv420p -c:v libx264 -profile:v main -crf 24 -preset slow -movflags +faststart "$2"
