# Sube el MP4 a vidIQ con el enlace firmado que da vidiq_video_upload. Uso: subir.sh <video.mp4> <enlace firmado>. Debe responder 200.
N=$(wc -c < "$1" | tr -d ' ')
X=$(curl -sS -m 60 -o /dev/null -D - -X POST -H "x-goog-resumable: start" -H "x-upload-content-type: video/mp4" -H "x-upload-content-length: $N" -H "Content-Length: 0" "$2" | tr -d '\r' | sed -n 's/^[Ll]ocation: //p' | tail -1)
[ -n "$X" ] && curl -sS -m 110 -o /dev/null -w "%{http_code}\n" -X PUT -T "$1" "$X" || echo sin enlace
