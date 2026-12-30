import sys,subprocess,numpy as np
from faster_whisper import WhisperModel
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ar','16000','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
m=WhisperModel('small',device='cpu',compute_type='int8',local_files_only=True)
for s in m.transcribe(a,language='es',word_timestamps=True)[0]:print(' '.join(f'{w.word.strip()}@{w.start:.2f}' for w in s.words))
