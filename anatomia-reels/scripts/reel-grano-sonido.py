# Mezcla del reel del grano (voz de ElevenLabs): voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-grano-sonido.py <voz.wav> <salida.wav>
import json, numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;TI=json.load(open('src/organos/grano-voz.json'));MP=np.array(TI['voz'],float);D=float(MP[-1,0]);q=lambda x:float(np.interp(x,MP[:,1],MP[:,0]));N=int(D*R);t=np.arange(N)/R
def lee(f,af='anull'):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
v=np.zeros(0) if sys.argv[1]=='-' else lee(sys.argv[1],'highpass=f=70,equalizer=f=3200:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=8')[:N];voz=np.pad(v,(0,N-len(v)))
m=np.zeros(N);rng=np.random.default_rng(8)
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
m+=ban(400,1300)*(env(6.9,7.5,10.6,12.6)*.026+env(17.5,18.2,18.9,19.6)*.022)+ban(2500,7000)*(env(13.6,14.3,16.2,17.0)*.014+env(26.8,27.3,28.2,28.8)*.016)   # grasa, escamas, rotura
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((6.9,10.8,11,.026),(17.6,19.0,12,.030),(19.2,20.9,20,.030),(22.0,24.4,16,.034),(26.8,28.3,18,.036)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(0.0,2.6,92,.13);lat(20.9,23.6,100,.11);lat(24.2,28.2,112,.15);lat(30.6,34.0,72,.08)
def plop(f):x=np.arange(int(.22*R))/R;return np.sin(2*np.pi*np.cumsum(f*(1+1.6*x/.22))/R)*np.exp(-x*26)*np.minimum(1,x*400)
for s0,f,v in((5.5,300,.08),(7.2,260,.10),(16.5,200,.15),(18.6,170,.12),(21.0,330,.10),(21.7,290,.10),(22.4,310,.09),(24.4,180,.16),(27.2,150,.18)):pon(plop(f),s0,v)
def toque(f):x=np.arange(int(.09*R))/R;return (np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.7*x))*np.exp(-x*60)
def chis():x=np.arange(int(.05*R))/R;return rng.standard_normal(len(x))*np.exp(-x*90)
def cruje():x=np.arange(int(.12*R))/R;return rng.standard_normal(len(x))*np.exp(-x*38)*(np.sin(2*np.pi*90*x)>0)
for s0,v in((14.0,.05),(14.6,.05),(15.9,.07),(16.4,.08),(16.8,.06),(27.0,.08),(27.5,.07)):pon(sosfilt(butter(2,[200,2400],'bandpass',fs=R,output='sos'),cruje()),s0,v)
def baja(f0,f1,d):x=np.arange(int(d*R))/R;f=f0*(f1/f0)**(x/d);return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*x/d)
pon(baja(330,170,1.3),4.0,.08);pon(baja(150,330,1.3),9.8,.08);pon(baja(300,120,1.4),15.5,.08);pon(baja(110,260,1.5),17.5,.09);pon(baja(260,80,1.6),26.9,.10)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((2.45,.20),(3.95,.18),(6.5,.13),(10.0,.13),(12.9,.14),(17.6,.13),(19.0,.16),(21.0,.13),(24.3,.16),(25.5,.17),(28.3,.18),(30.05,.15)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.26),(4.6,.16),(7.1,.15),(16.5,.22),(19.4,.16),(21.2,.18),(24.7,.27),(27.1,.24),(28.9,.18),(30.7,.13)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,24.6-min(pr,2)),.1)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in[(11.0+i*.16,880*2**([0,4,7,12][i%4]/12)) for i in range(8)]:pon(camp(f),s,.016)
for s,f in((.3,523),(1.6,659),(3.3,784),(5.5,659),(8.3,784),(11.2,880),(16.0,330),(19.3,294),(21.4,440),(24.8,262),(28.9,294),(30.6,659),(32.95,784)):pon(camp(f),s,.05)
for s,L in[(float(np.interp(a,MP[:,0],MP[:,1])),min(.8,.035*len(c)))for c,a,b in TI['textos']]:x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
