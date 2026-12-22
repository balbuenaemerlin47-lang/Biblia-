import sys, json, numpy as np, soundfile as sf, sherpa_onnx
M='/home/user/asr/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/'
rec=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',model_type='nemo_transducer',num_threads=4)
wav,sr=sf.read(sys.argv[1],dtype='float32')
if wav.ndim>1: wav=wav.mean(1)
if sr!=16000:
    import math
    n=int(len(wav)*16000/sr); x=np.linspace(0,len(wav)-1,n); wav=np.interp(x,np.arange(len(wav)),wav).astype('float32'); sr=16000
# split at quiet points ~ every 15-25 s
hop=160; e=np.sqrt(np.convolve(wav**2,np.ones(800)/800,'same'))[::hop]
cuts=[0]; t=0
while True:
    lo=cuts[-1]+15*sr//hop; hi=cuts[-1]+25*sr//hop
    if hi>=len(e): break
    k=lo+int(np.argmin(e[lo:hi])); cuts.append(k)
cuts.append(len(e))
toks=[]
for a,b in zip(cuts[:-1],cuts[1:]):
    s=rec.create_stream(); s.accept_waveform(sr,wav[a*hop:b*hop]); rec.decode_stream(s)
    r=s.result
    for tk,ts in zip(r.tokens,r.timestamps): toks.append([tk,ts+a*hop/sr])
    print(r.text,file=sys.stderr)
json.dump(toks,open(sys.argv[2],'w'),ensure_ascii=False)
