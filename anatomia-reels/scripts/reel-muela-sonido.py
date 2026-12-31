# Mezcla del reel de la muela por dentro (voz de ElevenLabs): voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-muela-sonido.py <voz.wav> <salida.wav>
import json, numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;TI=json.load(open('src/organos/muela-voz.json'));MP=np.array(TI['voz'],float);D=float(MP[-1,0]);q=lambda x:float(np.interp(x,MP[:,1],MP[:,0]));N=int(D*R);t=np.arange(N)/R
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
m+=ban(400,1300)*(env(9.2,9.8,10.9,11.5)*.028+env(13.7,14.0,14.9,15.4)*.026)+ban(2500,7000)*(env(15.0,15.8,17.0,18.6)*.012+env(22.3,22.9,23.8,24.4)*.012)   # líquido, dulce y ácido
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((9.3,11.2,10,.024),(15.1,18.4,20,.036),(22.4,24.1,14,.034)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(11.0,13.6,76,.13);lat(23.9,26.3,118,.16);lat(29.2,32.6,72,.08)
def plop(f):x=np.arange(int(.22*R))/R;return np.sin(2*np.pi*np.cumsum(f*(1+1.6*x/.22))/R)*np.exp(-x*26)*np.minimum(1,x*400)
for s0,f,v in((14.0,240,.12),(15.6,380,.10),(17.4,220,.15),(24.0,180,.17)):pon(plop(f),s0,v)
def toque(f):x=np.arange(int(.09*R))/R;return (np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.7*x))*np.exp(-x*60)
def chis():x=np.arange(int(.05*R))/R;return rng.standard_normal(len(x))*np.exp(-x*90)
def cruje():x=np.arange(int(.12*R))/R;return rng.standard_normal(len(x))*np.exp(-x*38)*(np.sin(2*np.pi*90*x)>0)
for s0,v in((17.0,.07),(17.5,.08),(18.1,.06),(22.7,.07),(23.3,.08),(23.8,.08)):pon(sosfilt(butter(2,[200,2400],'bandpass',fs=R,output='sos'),cruje()),s0,v)
def baja(f0,f1,d):x=np.arange(int(d*R))/R;f=f0*(f1/f0)**(x/d);return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*x/d)
pon(baja(330,170,1.3),6.1,.08);pon(baja(300,120,1.4),13.6,.08);pon(baja(260,90,1.6),22.4,.10);pon(baja(110,320,1.2),24.5,.09)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((2.65,.20),(6.2,.12),(9.0,.17),(10.75,.16),(13.5,.17),(14.85,.15),(16.6,.17),(24.25,.20),(25.85,.16),(28.5,.13)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.26),(3.4,.15),(4.75,.20),(7.2,.15),(11.9,.18),(17.9,.18),(24.05,.28),(28.9,.15)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,24.0-min(pr,2)),.1)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in[(4.6+i*.16,880*2**([0,4,7,12][i%4]/12)) for i in range(8)]:pon(camp(f),s,.016)
for s,f in((.3,523),(1.6,659),(3.9,784),(9.6,587),(12.3,440),(19.5,330),(24.1,262),(27.4,294),(29.0,659),(31.25,784)):pon(camp(f),s,.05)
for s,L in[(float(np.interp(a,MP[:,0],MP[:,1])),min(.8,.035*len(c)))for c,a,b in TI['textos']]:x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
