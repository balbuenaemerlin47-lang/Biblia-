# Mezcla del reel de la grasa sin vesícula: voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-grasa-sonido.py <voz.wav> <salida.wav>
import numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;D=38.4;N=int(D*R);t=np.arange(N)/R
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
m+=ban(120,480)*(env(3.4,4.4,8.6,9.4)*.6+env(9.6,10.6,18.8,19.8)+env(19.8,20.4,22.2,22.8)*.8+env(30.5,31.5,33,34)*.5)*(.7+.3*np.sin(2*np.pi*1.2*t))*.05
m+=ban(300,1200)*env(7.4,7.8,8.5,9.1)*.04
m+=ban(60,200)*env(28.0,28.8,29.8,30.6)*(.6+.4*np.sin(2*np.pi*1.6*t))*.09
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((.2,2.8,5,.04),(3.6,6.6,7,.035),(7.4,8.9,14,.05),(10,13.6,7,.04),(14.8,16.8,4,.045),(17.1,19.3,26,.06),(20.8,22.4,18,.045),(22.8,24,14,.04),(24.6,27.4,5,.05),(28.0,30.2,12,.07),(30.8,33.2,5,.03)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(.2,3.0,72,.11);lat(27.9,30.1,104,.13);lat(33.6,38,72,.12)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((3.1,.13),(9.0,.13),(14.5,.1),(19.7,.13),(22.6,.22),(24.05,.22),(27.6,.14),(30.4,.14),(33.6,.12)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.22),(2.3,.24),(17.1,.13),(24.1,.17),(28.4,.16)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,17.1-min(pr,3)),.09)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((10.4,523),(17.2,659),(17.5,784),(20.9,587),(23.3,659),(23.6,784),(31.8,523),(32.1,659),(32.6,784),(35.0,587),(36.1,440)):pon(camp(f),s,.05)
for s,L in((2.25,.2),(3.4,.6),(5.25,.7),(7.4,.4),(10.2,.4),(12,.4),(13.05,.6),(15.1,.6),(17.1,.6),(20.3,.7),(22.75,.7),(24.6,.4),(26.4,.6),(28.4,.6),(30.6,.7),(34.1,.5)):x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
