# Mezcla del reel de las cuerdas vocales (voz de ElevenLabs): voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-cuerdas-sonido.py <voz.wav> <salida.wav>
import json, numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;TI=json.load(open('src/organos/cuerdas-voz.json'));MP=np.array(TI['voz'],float);D=float(MP[-1,0]);q=lambda x:float(np.interp(x,MP[:,1],MP[:,0]));N=int(D*R);t=np.arange(N)/R
def lee(f,af='anull'):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
v=np.zeros(0) if sys.argv[1]=='-' else lee(sys.argv[1],'highpass=f=70,equalizer=f=3200:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=8')[:N];voz=np.pad(v,(0,N-len(v)))
m=np.zeros(N);rng=np.random.default_rng(5)
def pon(x,s,v):i=int(q(s)*R);x=x[:max(0,N-i)];m[i:i+len(x)]+=x*v
def env(a,b,c,d):a,b,c,d=map(q,(a,b,c,d));return np.clip(np.minimum((t-a)/(b-a),(d-t)/(d-c)),0,1)
AC=[[110,164.8,220,261.6],[87.3,130.8,220,261.6],[130.8,196,246.9,329.6],[98,146.8,196,293.7]]
for j in range(8):
    a=j*6.;i0,i1=max(0,int((a-2)*R)),min(N,int((a+8)*R))
    if i0>=N:continue
    u=t[i0:i1];e=np.clip(np.minimum((u-a+2)/4,(a+8-u)/4),0,1);e=e*e*(3-2*e)
    if j==0:e=np.clip((a+8-u)/4,0,1)
    for k,f in enumerate(AC[j%4]):m[i0:i1]+=.032*e*(np.sin(np.pi*f*u)+.35*np.sin(2*np.pi*f*u*1.002+k))*(.5,.34,.22,.16)[k]
dr=lee(F+'drone.wav');m+=np.resize(dr/np.abs(dr).max(),N)*.018
rui=rng.standard_normal(N);ban=lambda a,b:sosfilt(butter(2,[a,b],'bandpass',fs=R,output='sos'),rui)
m+=ban(400,2200)*(env(13.5,14.3,16.2,17.2)*(.6+.4*np.sin(2*np.pi*.5*t))*.05+env(18.6,19.2,21.0,21.6)*.045+env(37.2,37.9,39.2,39.9)*.035)   # aire
def glot(f0,a,b,v,ru=0):   # zumbido de las cuerdas: pulsos de aire filtrados
    e=env(a,a+.18,b-.25,b);f=f0(t) if callable(f0) else f0*np.ones(N);ph=np.cumsum(f)/R*2*np.pi+ru*np.cumsum(rng.standard_normal(N))*.02
    p=np.maximum(0,np.sin(ph))**3*(1+ru*.5*rui/3);return sosfilt(butter(2,[90,1400],'bandpass',fs=R,output='sos'),p)*e*v
m+=glot(118,4.8,9.2,.05)+glot(118,21.1,22.5,.09)+glot(lambda x:np.interp(x,[22.6,23.4],[130,330]),22.6,24.8,.07)+glot(lambda x:np.interp(x,[24.9,25.8],[150,72]),24.9,27.1,.12)+glot(118,27.2,29.2,.10)+glot(118,29.2,32.1,.035)+glot(165,32.4,35.2,.08)+glot(105,37.5,39.3,.07,1)
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((9.4,13.2,5,.02),):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(40.2,43.4,72,.12)
def toque(f):x=np.arange(int(.09*R))/R;return (np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.7*x))*np.exp(-x*60)
def chis():x=np.arange(int(.05*R))/R;return rng.standard_normal(len(x))*np.exp(-x*90)
for i in range(8):pon(chis(),33.0+i*.24,.05)
def baja(f0,f1,d):x=np.arange(int(d*R))/R;f=f0*(f1/f0)**(x/d);return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*x/d)
pon(baja(260,560,1.0),13.6,.06);pon(baja(520,180,.9),16.9,.07);pon(baja(200,620,1.0),19.0,.05);pon(baja(300,90,1.6),34.6,.10)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((4.7,.18),(13.5,.1),(16.9,.12),(18.8,.17),(20.3,.17),(22.6,.17),(29.2,.17),(32.3,.18),(39.6,.17)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.26),(5.0,.14),(7.7,.24),(18.0,.2),(21.1,.18),(32.5,.24),(36.4,.24),(40.0,.16)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,7.7-min(pr,2)),.1)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((.3,523),(3.6,392),(4.9,587),(7.7,784),(7.8,988),(9.7,659),(12.2,784),(14.4,659),(18.0,440),(21.1,587),(23.0,988),(25.2,330),(27.5,523),(29.4,659),(30.0,784),(31.4,880),(35.6,330),(36.7,262),(39.7,659),(42.0,784)):pon(camp(f),s,.05)
for s,L in[(float(np.interp(a,MP[:,0],MP[:,1])),min(.8,.035*len(c)))for c,a,b in TI['textos']]:x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
