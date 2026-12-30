# Une las partes y revisa. Uso: unir.sh <carpeta con final/ y final.wav> <salida.mp4> <fotogramas totales>
cd $1; O=$2; for i in $(seq 0 $((($3-1)/30))); do f=$(printf "final/p-%05d.mp4" $((i*30))); [ -s $f ] || echo falta $f; echo "file '$PWD/$f'"; done > lista.txt
ffmpeg -y -v error -f concat -safe 0 -i lista.txt -i final.wav -map 0:v -map 1:a -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 17 -maxrate 16M -bufsize 28M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 256k -movflags +faststart $O
ffprobe -v error -show_entries format=duration,size:stream=width,height,nb_frames -of compact $O
python3 - $O <<'P'
import subprocess,sys,numpy as np
W,H=108,192;x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf',f'scale={W}:{H}','-pix_fmt','gray','-f','rawvideo','-'],capture_output=True).stdout,np.uint8).reshape(-1,H,W).astype(float)
d=np.abs(np.diff(x,axis=0)).mean((1,2));m=np.array([np.median(d[max(0,i-8):i+9]) for i in range(len(d))]);print('fotogramas',len(x),'congelados',(d<.02).sum(),'saltos',[(round((i+1)/30,2),round(d[i],1)) for i in np.where((d>3)&(d>m*2.4))[0]])
P
ffmpeg -hide_banner -nostats -i $O -af ebur128=peak=true -vf blackdetect=d=0.1 -f null - 2>&1 | grep -E "I:|Peak:|black_start" | tail -4
ffmpeg -y -v error -i $O -vf "fps=1/1.4,scale=200:-1,tile=9x4" -frames:v 1 fin.jpg
