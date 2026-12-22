# Mezcla del reel del intestino: voz del video largo + cierre de siempre, con efectos sincronizados
import numpy as np, subprocess
from scipy.signal import butter, sosfilt
V='/tmp/claude-0/s/624871061638/scratchpad/org/voz/b2.wav';O='/tmp/claude-0/s/624871061638/scratchpad/reel/';F='public/sfx/';R=48000;D=36.0;N=int(D*R);t=np.arange(N)/R
def lee(f,a=0,b=None):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af','highpass=f=70' if 'sfx' not in f else 'anull','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
    return x[int(a*R):int(b*R) if b else None]
def espectro(x):return np.sqrt((np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x,4096)[::2048]*np.hanning(4096)))**2).mean(0))
B=137.97;hook=lee(V,248.0-.03-B,249.24-B);A=lee(V,147.18-B,162.32-B);C=lee(V,236.80-B,251.68-B);cie=lee('public/tiroides/voz.mp3',31.60,34.45)
# iguala el timbre del cierre al de la voz del video
ref,ec=espectro(np.concatenate([A,C])),espectro(cie);fq=np.fft.rfftfreq(4096,1/R);su=lambda e:np.array([np.exp(np.log(e[(fq>f/1.3)&(fq<f*1.3)]+1e-9).mean()) if f>60 else 1 for f in fq])
g=np.clip(su(ref)/su(ec),.35,2.8);g[fq>12000]=1;X=np.fft.rfft(cie);cie=np.fft.irfft(X*np.interp(np.fft.rfftfreq(len(cie),1/R),fq,g),len(cie))
cie*=np.sqrt((C**2).mean()/(cie**2).mean())*1.02
voz=np.zeros(N)
for x,s in((hook,.12),(A,1.73),(C,17.22),(cie,32.43)):
    n=int(.012*R);x=x.copy();x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n);i=int(s*R);x=x[:N-i];voz[i:i+len(x)]+=x
q=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','equalizer=f=3200:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=8','-ar',str(R),'-f','f32le','-'],input=voz.astype(np.float32).tobytes(),capture_output=True).stdout
voz=np.frombuffer(q,np.float32)[:N].astype(float);voz=np.pad(voz,(0,N-len(voz)))
m=np.zeros(N);rng=np.random.default_rng(2)
def pon(x,s,v):i=int(s*R);x=x[:max(0,N-i)];m[i:i+len(x)]+=x*v
def env(a,b,c,d):return np.clip(np.minimum((t-a)/(b-a),(d-t)/(d-c)),0,1)
AC=[[110,164.8,220,261.6],[87.3,130.8,220,261.6],[130.8,196,246.9,329.6],[98,146.8,196,293.7]]
for j in range(6):
    a=j*7.;i0,i1=max(0,int((a-2)*R)),min(N,int((a+9)*R))
    if i0>=N:continue
    u=t[i0:i1];e=np.clip(np.minimum((u-a+2)/4,(a+9-u)/4),0,1);e=e*e*(3-2*e)
    if j==0:e=np.clip((a+9-u)/4,0,1)
    for k,f in enumerate(AC[j%4]):m[i0:i1]+=.032*e*(np.sin(np.pi*f*u)+.35*np.sin(2*np.pi*f*u*1.002+k))*(.5,.34,.22,.16)[k]
dr=lee(F+'drone.wav');m+=np.resize(dr/np.abs(dr).max(),N)*.018
rui=rng.standard_normal(N);ban=lambda a,b:sosfilt(butter(2,[a,b],'bandpass',fs=R,output='sos'),rui)
m+=ban(120,480)*(env(12.4,13.2,22,23)+env(31.8,32.6,35.2,36))*(.7+.3*np.sin(2*np.pi*1.2*t))*.05
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((.2,3,5,.07),(3.6,12,8,.06),(12.6,22,3,.035),(23,32,5,.04)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((3.6,.2),(12.2,.2),(18.0,.1),(22.9,.2),(32.1,.2)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.2),(3.8,.12),(23.1,.12),(32.4,.1)):pon(bo,s,v)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((15.2,523),(18.9,587),(24.1,659),(30.0,784),(33.3,523),(33.7,587),(34.1,659),(34.6,784)):pon(camp(f),s,.05)
for s,L in((3.5,.6),(4.85,.7),(6.8,.6),(11.9,.8),(15.2,.4),(18.8,.4),(20.9,.6),(24,.8),(27.7,.8),(29.9,.8),(32.6,.6),(34.65,.4)):x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',O+'reel.wav'],input=y.astype(np.float32).tobytes())
