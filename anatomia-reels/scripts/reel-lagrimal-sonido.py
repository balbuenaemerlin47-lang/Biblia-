# Mezcla del reel de las conducto lagrimal (voz de ElevenLabs): voz (pausas acortadas) + efectos sincronizados. Uso: python3 scripts/reel-lagrimal-sonido.py <voz.wav> <salida.wav>
import json, numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
F='public/sfx/';R=48000;TI=json.load(open('src/organos/lagrimal-voz.json'));MP=np.array(TI['voz'],float);D=float(MP[-1,0]);q=lambda x:float(np.interp(x,MP[:,1],MP[:,0]));N=int(D*R);t=np.arange(N)/R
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
m+=ban(500,1500)*(env(11.6,12.4,18.8,19.8)*(.7+.3*np.sin(2*np.pi*1.3*t))*.030+env(19.8,20.4,22.8,23.6)*.012+env(24.6,25.4,27.0,27.6)*.018)   # agua corriendo
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,v in((.1,4.4,5,.022),(7.8,11.2,8,.026),(11.6,16.6,14,.040),(17.2,19.4,12,.036),(27.2,29.3,16,.044),(31.6,34.6,9,.034)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,900)),rng.uniform(a,b),v*rng.uniform(.4,1))
def lat(a,b,bpm,v):
    s=a
    while s<b:
        for d,g in((0,1),(.17,.6)):x=np.arange(int(.2*R))/R;pon(np.sin(2*np.pi*(58*x-60*x*x))*np.exp(-x*20)*np.minimum(1,x*200),s+d,v*g)
        s+=60/bpm
lat(33.0,34.8,105,.15);lat(35.2,38.2,72,.10)
def plop(f):x=np.arange(int(.22*R))/R;return np.sin(2*np.pi*np.cumsum(f*(1+1.6*x/.22))/R)*np.exp(-x*26)*np.minimum(1,x*400)
for s0,f,v in((.25,420,.10),(2.0,480,.07),(6.35,520,.12),(6.85,620,.12),(12.1,300,.14),(18.45,260,.16),(22.05,380,.14),(22.75,240,.12),(24.9,460,.09),(25.7,400,.10),(26.4,430,.08),(30.2,440,.12)):pon(plop(f),s0,v)
def toque(f):x=np.arange(int(.09*R))/R;return (np.sin(2*np.pi*f*x)+.5*np.sin(2*np.pi*f*2.7*x))*np.exp(-x*60)
def chis():x=np.arange(int(.05*R))/R;return rng.standard_normal(len(x))*np.exp(-x*90)
for i in range(9):pon(chis()*.5,31.7+i*.17,.045)
def baja(f0,f1,d):x=np.arange(int(d*R))/R;f=f0*(f1/f0)**(x/d);return np.sin(2*np.pi*np.cumsum(f)/R)*np.sin(np.pi*x/d)
pon(baja(420,170,1.5),13.2,.07);pon(baja(300,90,.9),27.7,.12);pon(baja(150,420,1.3),28.1,.06);pon(baja(110,240,1.0),33.2,.10)
n=lambda x:x/np.abs(x).max()
w,bo,ri,te=n(lee(F+'whoosh.wav')),n(lee(F+'boom.wav')),n(lee(F+'riser.wav')),n(lee(F+'teclas.wav'));ini=np.argmax(np.abs(w))/R
for s,v in((4.6,.17),(11.4,.20),(17.0,.10),(19.4,.17),(23.4,.17),(27.3,.18),(29.1,.16),(31.4,.17),(34.8,.17)):pon(w,max(0,s-ini*.8),v)
for s,v in((.02,.26),(6.3,.12),(15.4,.22),(18.4,.18),(28.35,.28),(33.4,.26),(35.2,.16)):pon(bo,s,v)
pr=np.argmax(np.abs(ri))/R;pon(ri,max(0,28.3-min(pr,2)),.1)
def camp(f):x=np.arange(int(1.4*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.4),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((.3,523),(1.8,659),(6.3,784),(6.8,988),(9.7,659),(12.2,587),(15.4,784),(15.55,988),(18.4,659),(20.8,587),(24.9,440),(27.9,330),(29.6,392),(33.4,262),(34.9,659),(37.1,784)):pon(camp(f),s,.05)
for s,L in[(float(np.interp(a,MP[:,0],MP[:,1])),min(.8,.035*len(c)))for c,a,b in TI['textos']]:x=te[:int(L*R)].copy();x[-2000:]*=np.linspace(1,0,2000);pon(x,s,.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e)
y=(voz+m*(1-.4*np.clip(e/.05,0,1)))*np.minimum(1,(D-t)/.35);y=np.tanh(y)*1.3
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',sys.argv[2]],input=y.astype(np.float32).tobytes())
