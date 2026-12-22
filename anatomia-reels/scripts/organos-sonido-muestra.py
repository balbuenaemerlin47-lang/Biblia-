# mezcla de la muestra: voz limpia + ambiente bajo + latidos + barridos de cámara
import numpy as np,subprocess
S='/tmp/claude-0/s/624871061638/scratchpad/org/';F='/home/user/Biblia-/anatomia-reels/public/sfx/';R=48000;D=51.3;N=int(D*R)
def lee(f,af='anull'):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
voz=lee(S+'voz/b1.wav','highpass=f=70,equalizer=f=3200:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=120,loudnorm=I=-15:TP=-1.5:LRA=8')[:N]
t=np.arange(N)/R;m=np.zeros(N)
def pon(x,s,g):
    i=int(s*R);x=x[:max(0,N-i)];m[i:i+len(x)]+=x*g
dr=lee(F+'drone.wav');dr/=np.abs(dr).max();rep=np.resize(dr,N)
# ambiente propio: acorde grave que respira
amb=sum(np.sin(2*np.pi*f*t+p+.6*np.sin(2*np.pi*.07*t+p))*a for f,a,p in((55,.5,0),(82.4,.3,1),(110,.22,2),(164.8,.10,3),(220,.05,4)))
amb*=(.75+.25*np.sin(2*np.pi*.05*t));m+=amb*.030+rep*.02
# latidos en la misma fase que la animación, se apagan cuando el corazón se detiene
def golpe(f,d):x=np.arange(int(d*R))/R;return np.sin(2*np.pi*(f*x+18*np.exp(-x*28)/28*1))*np.exp(-x*22)*np.minimum(1,x*400)
for i in range(70):
    for ph,f,g in((.10,52,1),(.34,64,.6)):
        s=(i+ph)/1.2;v=.05
        if 8<s<9.3:v=.34
        elif 9.3<=s<12.9:v=0
        elif 15.2<s<18:v=.24
        elif 24<s<26.2:v=.2
        elif s>28:v=0
        if v and s<D-1:pon(golpe(f,.28),s,v)
w=lee(F+'whoosh.wav');w/=np.abs(w).max()
for s,g in((2.2,.10),(7.9,.13),(10.2,.12),(18.0,.12),(23.9,.12),(35.9,.12),(44.4,.15)):pon(w,s,g)
r=lee(F+'riser.wav');r/=np.abs(r).max();pon(r,27.7,.09)
b=lee(F+'boom.wav');b/=np.abs(b).max();pon(b,9.4,.13);pon(b,28.8,.15)
fin=np.minimum(1,(D-t)/.35)*np.minimum(1,t/.05)
# baja el fondo cuando habla
e=np.convolve(np.abs(voz),np.ones(4800)/4800,'same');e=np.resize(e,N) if len(e)<N else e;d=1-.35*np.clip(e/.05,0,1)
y=(np.pad(voz,(0,N-len(voz)))+m*d)*fin
y=np.tanh(y*1.02);y*=10**(-1.2/20)/max(np.abs(y).max(),1e-9)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','loudnorm=I=-14:TP=-1.2:LRA=9','-ar','48000',S+'muestra.wav'],input=y.astype(np.float32).tobytes())
