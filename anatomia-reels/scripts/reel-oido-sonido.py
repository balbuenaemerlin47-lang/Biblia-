# Mezcla del reel del caracol del oído: voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-oido-sonido.py <voz.wav> <salida.wav>
import numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;D=41.0;N=int(D*R);t=np.arange(N)/R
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
m+=ban(120,480)*(env(3.4,4.4,7.2,8.0)*.9+env(18.2,19.2,24,25)+env(24.6,25.2,26.8,27.8)*.6)*(.7+.3*np.sin(2*np.pi*1.2*t))*.05
# el aire que vibra: tono grave que tiembla en el canal y en el tímpano
m+=np.sin(2*np.pi*131*t)*(.5+.5*np.sin(2*np.pi*9*t))*(env(3.6,4.6,7.2,8.0)*.035+env(8.2,9,10.2,11)*.014)
# ruido violento
m+=ban(70,900)*env(30.9,31.7,33.2,34.6)*(.65+.35*np.sin(2*np.pi*4.5*t))*.13
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((.2,2.8,5,.03),(16.7,18.4,14,.05),(18.6,24.6,6,.035),(32.2,35.5,9,.035)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(36.6,40.6,72,.12)
def toque(f):x=np.arange(int(.09*R))/R;return (np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.7*x))*np.exp(-x*60)
for i in range(9):   # huesitos en cadena: martillo, yunque, estribo
    for j,f in enumerate((620,820,1150)):pon(toque(f),8.5+i*.483+j*.09,.05*(1 if i<5 else .5))
def chis():x=np.arange(int(.05*R))/R;return rng.standard_normal(len(x))*np.exp(-x*90)
for _ in range(70):pon(chis(),rng.uniform(25.2,29.4),.035*rng.uniform(.3,1))
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((3.3,.16),(7.4,.13),(11.0,.1),(16.0,.12),(18.3,.17),(24.0,.1),(27.4,.15),(31.0,.2),(36.4,.15)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.22),(6.45,.2),(16.85,.24),(29.6,.2),(31.5,.32),(32.4,.2)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,31.5-min(pr,2)),.1)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((.3,523),(1.6,784),(11.6,659),(14.7,784),(22.0,784),(22.1,988),(25.4,880),(29.6,523),(29.7,659),(29.85,784),(34.9,330),(39.1,784)):pon(camp(f),s,.05)
for s,L in((5.0,.5),(6.7,.4),(8.4,.5),(11.5,.4),(12.6,.5),(14.6,.5),(16.8,.6),(18.6,.5),(24.2,.7),(25.5,.5),(27.3,.6),(29.6,.3),(31.3,.6),(32.7,.4),(34.8,.6),(36.8,.6),(39.05,.4)):x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
