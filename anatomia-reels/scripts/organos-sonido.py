# Mezcla del video completo de órganos: voz + ambiente + latidos + efectos sincronizados con la animación
import numpy as np, subprocess
from scipy.signal import butter, sosfilt
S='/tmp/claude-0/s/624871061638/scratchpad/org/';F='public/sfx/';R=48000;D=537.0;N=int(D*R);OFF=[0,137.97,271.71,399.37]
def lee(f,af='anull'):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
voz=np.zeros(N)
for i,o in enumerate(OFF):
    x=lee(S+f'voz/b{i+1}.wav','highpass=f=70,equalizer=f=3200:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=8');k=int(o*R);x=x[:N-k];voz[k:k+len(x)]+=x
t=np.arange(N)/R;m=np.zeros(N);rng=np.random.default_rng(4)
def pon(x,s,g):
    i=int(s*R);x=x[:max(0,N-i)];m[i:i+len(x)]+=x*g
def env(a,b,c,d):return np.clip(np.minimum((t-a)/(b-a),(d-t)/(d-c)),0,1)
# ambiente: acordes graves que cambian cada 14 s; más tensos cuando queda menos tiempo
AC=[[110,164.8,220,261.6],[87.3,130.8,220,261.6],[130.8,196,246.9,329.6],[98,146.8,196,293.7]];TE=[[110,164.8,220,246.9],[103.8,155.6,207.7,261.6],[87.3,130.8,207.7,261.6],[98,146.8,185,293.7]]
amb=np.zeros(N);n=int(D//14)+1
for j in range(n):
    a=j*14.;tenso=309<a<352 or 384<a<517;i0,i1=max(0,int((a-3)*R)),min(N,int((a+17)*R));u=t[i0:i1];e=np.clip(np.minimum((u-a+3)/6,(a+17-u)/6),0,1);e=e*e*(3-2*e)
    for q,f in enumerate((TE if tenso else AC)[j%4]):
        amb[i0:i1]+=e*(np.sin(2*np.pi*f/2*u+.5*np.sin(2*np.pi*.11*u+q))+.35*np.sin(2*np.pi*f*u*1.002+q)+.12*np.sin(2*np.pi*f*2*u*.999))*(.5,.34,.22,.16)[q]
dr=lee(F+'drone.wav');dr/=np.abs(dr).max();m+=amb*.03*(.8+.2*np.sin(2*np.pi*.05*t))+np.resize(dr,N)*.016
# latidos en fase con la animación
def golpe(f,d):x=np.arange(int(d*R))/R;return np.sin(2*np.pi*(f*x+18*(1-np.exp(-x*28))/28))*np.exp(-x*22)*np.minimum(1,x*400)
def vol(s):
    for a,b,v in((8,9.3,.34),(9.3,12.9,0),(15.2,18,.24),(24,26.2,.2),(269,271,.1),(399.6,411.6,.36),(419.6,420.6,.36),(435.8,440,.3),(440,453,.14),(470.5,473.4,.22),(519.4,528,.12)):
        if a<=s<b:return v
    return .05 if s<28 else 0
for i in range(int(D*1.2)):
    for ph,f,g in((.10,52,1),(.34,64,.6)):
        s=(i+ph)/1.2;v=vol(s)
        if v and s<D-1:pon(golpe(f,.28),s,v*g)
for s in np.arange(420.5,423.2,.19):pon(golpe(58,.2),s+rng.uniform(-.04,.04),.2*(1-(s-420.5)/3))
s=461.9
while s<467:pon(golpe(46,.3),s,.34);s+=np.pi/11.5
# respiración, burbujas y flujo de sangre
rui=rng.standard_normal(N);ban=lambda a,b:sosfilt(butter(2,[a,b],'bandpass',fs=R,output='sos'),rui)
m+=ban(350,1500)*np.maximum(0,np.sin((t-279.7)*1.35))**1.5*env(279.7,280.5,309,310)*.05
m+=ban(500,2200)*np.maximum(0,-np.sin((t-279.7)*1.35))**2*env(279.7,280.5,309,310)*.03
fl=ban(120,480)
for a,b in((110.8,123.4),(209.9,218.6),(318.8,329.3),(358.4,365.2),(412.4,416),(450.8,453.8)):m+=fl*env(a,a+1,b-1,b)*(.7+.3*np.sin(2*np.pi*1.2*t))*.055
def burb(f):x=np.arange(int(.11*R))/R;return np.sin(2*np.pi*(f*x+f*2.6*x*x))*np.exp(-x*34)*np.minimum(1,x*300)
for a,b,k,g in((148.6,157.6,8,.055),(81.4,90,2.2,.035),(243,252,3,.03),(319,329,3.5,.03),(45,53.6,2,.025)):
    for _ in range(int((b-a)*k)):pon(burb(rng.uniform(260,820)),rng.uniform(a,b),g*rng.uniform(.4,1))
# barridos en cada viaje de cámara, golpe suave al entrar y salir de un órgano
w=lee(F+'whoosh.wav');w/=np.abs(w).max();b=lee(F+'boom.wav');b/=np.abs(b).max();r=lee(F+'riser.wav');r/=np.abs(r).max()
ini=np.argmax(np.abs(w))/R
for s,g in((2.2,.10),(7.9,.13),(10.2,.12),(18,.12),(23.9,.12),(35.9,.12),(44.4,.15),(53.2,.12),(66.4,.09),(98.8,.11),(137.6,.12),(183.2,.12),(193.6,.09),(233.4,.09),(261.8,.12),(271.6,.12),(312.6,.13),(350.6,.11),(372.6,.1),(396.6,.1),(422.9,.12),(437.6,.13),(461.8,.1),(479.8,.13),(482,.17),(489.4,.17),(496.4,.12),(500.4,.16),(504.6,.15),(518.4,.1)):pon(w,s,g)
for a,c in((81.0,89.7),(110.6,122.7),(148.4,156.9),(209.8,217.9),(242.2,251.6),(286.2,298.8),(318.6,328.7),(358.2,364.6),(412.2,418.2),(450.6,460.7)):pon(w,a-.1,.15);pon(w,c,.1);pon(b,a+.7,.07)
for s,g in((9.4,.13),(28.8,.15),(310.1,.15),(384.6,.12),(423.3,.17),(454,.12),(476.9,.13),(511.2,.17)):pon(b,s,g)
for s in(27.7,508.6):pon(r,s,.09)
# campanita del indicador: más grave cuando queda menos vida
def camp(f):x=np.arange(int(1.6*R))/R;return sum(a*np.sin(2*np.pi*f*k*x)*np.exp(-x*d) for k,a,d in((1,.6,3.2),(2.01,.25,5),(3.02,.12,8)))*np.minimum(1,x*200)
for s,f in((60.9,784),(96.2,784),(133.9,698),(189.9,659),(230.2,587),(267,523),(309.9,294),(341.4,392),(392,349),(426.2,262),(457.9,247)):pon(camp(f),s+.3,.075);pon(camp(f*1.5),s+.42,.04)
fin=np.minimum(1,(D-t)/2.2)*np.minimum(1,t/.05)
e=np.convolve(np.abs(voz)[::48],np.ones(120)/120,'same');e=np.interp(t,np.arange(len(e))*48/R,e);d=1-.4*np.clip(e/.05,0,1)
y=(voz+m*d)*fin;y=np.tanh(y*1.02)
G=1.3
def dos(x):return subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','volume='+str(G)+',alimiter=limit=0.76:level=disabled:attack=3:release=60','-ar','48000',S+'completo.wav'],input=x.astype(np.float32).tobytes())
dos(y)
print('voz rms',np.sqrt((voz**2).mean()).round(4),'fondo rms',np.sqrt(((m*d)**2).mean()).round(4))
