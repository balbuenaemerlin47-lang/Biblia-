# Mezcla del reel de los discos de la espalda (voz de ElevenLabs): voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-discos-sonido.py <voz.wav> <salida.wav>
import json, numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;TI=json.load(open('src/organos/discos-voz.json'));MP=np.array(TI['voz'],float);D=float(MP[-1,0]);q=lambda x:float(np.interp(x,MP[:,1],MP[:,0]));N=int(D*R);t=np.arange(N)/R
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
m+=ban(400,1300)*(env(14.2,14.9,16.9,17.8)*.030+env(21.7,22.3,24.0,24.8)*.034)   # agua dentro del tejido
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((10.4,12.4,6,.022),(14.3,17.2,14,.036),(21.8,24.4,16,.040),(26.3,28.0,12,.034)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(28.0,33.6,100,.14);lat(34.4,37.8,72,.09)
def plop(f):x=np.arange(int(.22*R))/R;return np.sin(2*np.pi*np.cumsum(f*(1+1.6*x/.22))/R)*np.exp(-x*26)*np.minimum(1,x*400)
for s0,f,v in((10.6,300,.12),(13.4,220,.15),(24.2,380,.12),(26.4,260,.16),(27.9,200,.16)):pon(plop(f),s0,v)
def toque(f):x=np.arange(int(.09*R))/R;return (np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.7*x))*np.exp(-x*60)
def chis():x=np.arange(int(.05*R))/R;return rng.standard_normal(len(x))*np.exp(-x*90)
def cruje():x=np.arange(int(.12*R))/R;return rng.standard_normal(len(x))*np.exp(-x*38)*(np.sin(2*np.pi*90*x)>0)
for s0,v in((13.3,.05),(13.8,.04),(25.15,.10),(25.35,.08),(25.6,.07)):pon(sosfilt(butter(2,[200,2400],'bandpass',fs=R,output='sos'),cruje()),s0,v)
def baja(f0,f1,d):x=np.arange(int(d*R))/R;f=f0*(f1/f0)**(x/d);return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*x/d)
pon(baja(260,110,1.3),12.9,.10);pon(baja(330,190,1.8),17.7,.07);pon(baja(120,300,2.0),22.2,.08);pon(baja(300,80,1.2),26.7,.10);pon(baja(200,90,1.8),30.8,.07)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((7.0,.20),(9.0,.14),(16.7,.18),(20.1,.18),(21.6,.17),(24.4,.10),(30.2,.18),(33.8,.12)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.26),(7.7,.15),(13.6,.24),(18.2,.16),(25.2,.22),(27.9,.28),(34.0,.16)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,27.9-min(pr,2)),.1)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in[(4.05+i*.108,440*2**([0,2,4,7,9][i%5]/12+i//5*.35)) for i in range(23)]:pon(camp(f),s,.014)
for s,f in((.3,523),(1.9,659),(10.3,784),(18.3,440),(20.7,587),(24.2,784),(29.2,330),(31.9,262),(33.9,659),(36.55,784)):pon(camp(f),s,.05)
for s,L in[(float(np.interp(a,MP[:,0],MP[:,1])),min(.8,.035*len(c)))for c,a,b in TI['textos']]:x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
