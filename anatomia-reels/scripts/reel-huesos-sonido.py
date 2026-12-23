# Mezcla del reel de los huesos: voz (con las pausas acortadas) + efectos sincronizados. Uso: python3 reel-huesos-sonido.py <voz.wav> <salida.wav>
import numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;D=47.0;N=int(D*R);t=np.arange(N)/R
def lee(f,af='anull'):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
v=lee(sys.argv[1],'highpass=f=70,equalizer=f=3200:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=8')[:N];voz=np.pad(v,(0,N-len(v)))
m=np.zeros(N);rng=np.random.default_rng(5)
def pon(x,s,v):i=int(s*R);x=x[:max(0,N-i)];m[i:i+len(x)]+=x*v
def env(a,b,c,d):return np.clip(np.minimum((t-a)/(b-a),(d-t)/(d-c)),0,1)
AC=[[110,164.8,220,261.6],[87.3,130.8,220,261.6],[130.8,196,246.9,329.6],[98,146.8,196,293.7]]
for j in range(8):
    a=j*6.;i0,i1=max(0,int((a-2)*R)),min(N,int((a+8)*R))
    if i0>=N:continue
    u=t[i0:i1];e=np.clip(np.minimum((u-a+2)/4,(a+8-u)/4),0,1);e=e*e*(3-2*e)
    if j==0:e=np.clip((a+8-u)/4,0,1)
    for k,f in enumerate(AC[j%4]):m[i0:i1]+=.032*e*(np.sin(np.pi*f*u)+.35*np.sin(2*np.pi*f*u*1.002+k))*(.5,.34,.22,.16)[k]
dr=lee(F+'drone.wav');m+=np.resize(dr/np.abs(dr).max(),N)*.018
rui=rng.standard_normal(N);ban=lambda a,b:sosfilt(butter(2,[a,b],'bandpass',fs=R,output='sos'),rui)
m+=ban(120,480)*(env(7,8,28.6,29.8)*(.5+.5*env(19.5,21.5,25,26))+env(36.7,37.4,38.8,39.6))*(.7+.3*np.sin(2*np.pi*1.2*t))*.055
m+=ban(300,1200)*env(11.2,12.2,12.8,13.8)*.035
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((11.6,14.8,7,.05),(15,17.6,9,.06),(17.6,19.8,4,.04),(20,25.3,16,.045),(36.9,39.2,18,.045)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(.2,3.6,72,.13);lat(35.3,36.9,108,.17);lat(39.6,46.4,72,.15)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((3.3,.12),(7.1,.22),(20.2,.12),(29.6,.2),(32.0,.08),(36.9,.2),(39.3,.2),(42.8,.1)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.22),(7.2,.14),(23.75,.18),(37.0,.13),(39.5,.12)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,23.7-min(pr,3)),.09)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((13.3,523),(17.5,784),(18.0,659),(28.7,587),(31.2,523),(32.05,587),(33.05,659),(34.05,784),(41.4,523),(41.55,659),(41.7,784)):pon(camp(f),s,.055)
for i in range(20):x=np.arange(int(.03*R))/R;pon(np.sin(2*np.pi*1500*x)*np.exp(-x*160),22.75+i*.05,.035)
for s,L in((4.9,.4),(7.4,.4),(9.4,.6),(13.1,.4),(15.7,.6),(17.4,.6),(26.2,.5),(27.8,.7),(31,.3),(31.9,.3),(32.85,.4),(33.85,.3),(35.4,.6),(36.9,.6),(41.2,.6),(42.95,.6),(45.35,.4)):x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
