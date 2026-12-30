# Recorta pausas largas (>0,44 s) y ajusta tiempos. Uso: voz.py <toma.mp3> <voz.wav> <src/organos/X-voz.json>
# El JSON entra con textos en tiempo de la toma original y {"voz":[[0,0],[FIN,FIN]]}; sale con el mapa voz->diseño.
import subprocess,json,re,sys,numpy as np
A,W,JS=sys.argv[1:4];R=48000
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',A,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy();T=len(x)/R
o=subprocess.run(['ffmpeg','-i',A,'-af','silencedetect=n=-38dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
cuts=[]
for p,q in zip(map(float,re.findall(r'silence_start: ([\d.-]+)',o)),map(float,re.findall(r'silence_end: ([\d.]+)',o))):
    if p<.2:cuts.append((0.,max(0,q-.04)))
    elif q<T-.15 and q-p>.44:m=(p+q)/2;d=q-p-.42;cuts.append((m-d/2,m+d/2))
nt=lambda t:t-sum(min(max(t-p,0),q-p) for p,q in cuts);y=[];c=0;f=int(.008*R)
for p,q in cuts+[(T,0)]:
    s=x[int(c*R):int(p*R)].copy()
    if len(s)>2*f:s[:f]*=np.linspace(0,1,f);s[-f:]*=np.linspace(1,0,f)
    y.append(s);c=q
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-',W],input=np.concatenate(y).tobytes())
J=json.load(open(JS));FIN=J['voz'][-1][1];V=[[0,cuts[0][1] if cuts and cuts[0][0]==0 else 0]]
for p,q in cuts:
    if p>0:V+=[[round(nt(p)-.25,3),round(p-.25,3)],[round(nt(q)+.25,3),round(q+.25,3)]]
J['voz']=V+[[round(nt(FIN),3),FIN]];J['textos']=[[s,round(max(0,nt(i)),2),round(nt(j),2)] for s,i,j in J['textos']]
json.dump(J,open(JS,'w'),ensure_ascii=False);print(J['voz'])
