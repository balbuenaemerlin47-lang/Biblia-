# Mezcla del reel del ojo (la voz es opcional: usar "-" para el borrador): voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-ojo-sonido.py <voz.wav> <salida.wav>
import json, numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;MP=np.array(json.load(open('src/organos/ojo-voz.json')),float);D=float(MP[-1,0]);q=lambda x:float(np.interp(x,MP[:,1],MP[:,0]));N=int(D*R);t=np.arange(N)/R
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
m+=ban(120,480)*(env(9.3,9.9,17.6,18.6)*.8+env(18.2,19.2,23.4,24.4)*.9+env(30.6,31.6,38.2,39.2)*.7)*(.7+.3*np.sin(2*np.pi*.8*t))*.045
m+=ban(700,2600)*env(3.6,4.4,8.8,9.6)*(.6+.4*np.sin(2*np.pi*.5*t))*.012   # aire libre
m+=np.sin(2*np.pi*(196+4*np.sin(2*np.pi*.3*t))*t)*0
m+=ban(60,170)*env(34.6,35.3,36.9,38.0)*(.7+.3*np.sin(2*np.pi*1.3*t))*.10   # punto ciego
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((10.4,14.6,5,.03),(18.4,23.8,6,.035),(31,34.4,5,.03)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(39.2,42.6,72,.12)
def toque(f):x=np.arange(int(.09*R))/R;return (np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.7*x))*np.exp(-x*60)
def chis():x=np.arange(int(.05*R))/R;return rng.standard_normal(len(x))*np.exp(-x*90)
for _ in range(90):pon(chis(),rng.uniform(21.6,27.6),.032*rng.uniform(.3,1))
for _ in range(46):pon(toque(rng.choice([1320,1568,1760,2093,2637])),rng.uniform(19.4,22.2),.022*rng.uniform(.4,1))   # luz sobre las células
def baja(f0,f1,d):x=np.arange(int(d*R))/R;f=f0*(f1/f0)**(x/d);return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*x/d)
pon(baja(300,520,.8),6.9,.05);pon(baja(520,240,.8),7.9,.05);pon(baja(220,380,.9),12.0,.05);pon(baja(620,170,1.0),16.2,.07);pon(baja(200,620,1.0),28.5,.07);pon(baja(240,560,1.2),36.9,.06)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((2.9,.14),(9.3,.17),(10.7,.1),(14.0,.13),(18.4,.18),(23.7,.16),(28.4,.13),(30.8,.17),(38.5,.16)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.24),(9.55,.2),(16.6,.22),(27.4,.2),(29.0,.18),(34.9,.3)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,29.0-min(pr,2)),.1)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((.3,523),(1.6,392),(5.0,659),(6.3,784),(11.0,587),(13.4,784),(16.4,440),(20.5,784),(20.6,988),(27.4,659),(28.9,523),(29.0,659),(29.15,784),(35.0,262),(38.0,784),(41.4,784)):pon(camp(f),s,.05)
for s,L in((4.7,.4),(6.0,.4),(7.5,.8),(10.7,.5),(12.1,.6),(14.8,.4),(16.5,.5),(22.2,.6),(24.6,.5),(26.4,.8),(28.9,.6),(31.3,.7),(32.9,.5),(35.0,.6),(36.9,.8),(39.1,.6),(41.4,.4)):x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
