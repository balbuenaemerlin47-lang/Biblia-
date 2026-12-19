# Sonido de la prueba, hecho con código: música simple, parada de cinta, rebobinado, golpes.
import numpy as np, wave, sys
SR=48000; DUR=10.0; N=int(SR*DUR)
T_FREEZE,T_REW,T_REW_END,T_RESUME=2.0,7.0,7.9,8.55
W_FIRE,W_EXP=0.95,1.38
SEG=[(0,1),(1.55,0.4),(T_FREEZE,0),(T_REW,-0.65),(T_REW_END,0),(T_RESUME,1)]
def speed(t):
    s=SEG[0][1]
    for i in range(1,len(SEG)):
        ts,v=SEG[i]; p=SEG[i-1][1]; r=0.0001 if ts in (T_FREEZE,T_RESUME) else 0.15
        if t>=ts: s=p+(v-p)*min(1,max(0,(t-ts)/r))
    return s
w=0; T_IMPACT=None
for i in range(int(DUR*600)):
    t=(i+0.5)/600; w+=speed(t)/600
    if T_IMPACT is None and t>T_RESUME and w>=W_EXP: T_IMPACT=t
print('impact',T_IMPACT)
t=np.arange(N)/SR
L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(1)
def add(sig,start,gain=1.0,pan=0.0):
    i=int(start*SR); sig=sig[:max(0,N-i)]
    L[i:i+len(sig)]+=sig*gain*(1-pan)/1; R[i:i+len(sig)]+=sig*gain*(1+pan)/1
def env(n,a,d):
    e=np.ones(n); na=int(a*SR); e[:na]=np.linspace(0,1,na) if na>0 else 1
    e*=np.exp(-np.arange(n)/SR/d); return e
def lp(x,k):  # promedio móvil simple
    c=np.cumsum(np.insert(x,0,0)); y=(c[k:]-c[:-k])/k; return np.concatenate([y,np.zeros(k-1)])
# --- música: pulso alegre (pluck) 116 bpm, se toca en "tiempo de música" que sigue al reloj del mundo ---
bpm=116; beat=60/bpm
notes=[60,64,67,72,69,67,64,62, 60,64,67,71,72,71,67,64]
bass=[48,48,45,45,41,41,43,43]
def pluck(freq,dur=0.5):
    n=int(dur*SR); tt=np.arange(n)/SR
    s=(np.sin(2*np.pi*freq*tt)+0.45*np.sin(4*np.pi*freq*tt)+0.2*np.sin(6*np.pi*freq*tt))*np.exp(-tt*7)
    return s
mus=np.zeros(int(SR*30))
for k in range(int(30/(beat/2))):
    st=int(k*beat/2*SR); f=440*2**((notes[k%16]-69)/12)
    s=pluck(f,0.45)*0.16; mus[st:st+len(s)]+=s[:len(mus)-st]
    if k%2==0:
        fb=440*2**((bass[(k//2)%8]-69)/12); sb=pluck(fb,0.6)*0.22; mus[st:st+len(sb)]+=sb[:len(mus)-st]
    if k%4==2:  # palmada
        n=int(0.08*SR); c=rng.standard_normal(n)*np.exp(-np.arange(n)/SR/0.02)*0.08; mus[st:st+n]+=c
# reproducir la música siguiendo una "posición" que se frena, se para, va atrás y vuelve
pos=np.zeros(N); p=0.0
for i in range(N):
    tt=i/SR; sp=speed(tt)
    if T_FREEZE<=tt<T_FREEZE+0.35: sp=max(0,1-(tt-T_FREEZE)/0.35)*0.45  # parada de cinta
    elif T_FREEZE+0.35<=tt<T_REW: sp=0
    elif T_REW<=tt<T_REW_END: sp=-1.6
    elif T_REW_END<=tt<T_RESUME: sp=0
    p+=sp/SR; pos[i]=max(0,p)
idx=pos*SR; i0=np.floor(idx).astype(int); fr=idx-i0
mtrack=mus[i0]*(1-fr)+mus[np.minimum(i0+1,len(mus)-1)]*fr
quiet=((t>=T_FREEZE+0.35)&(t<T_REW))|((t>=T_REW_END)&(t<T_RESUME))
mtrack[quiet]=0
add(mtrack,0,1.0)
# --- ambiente de campo (viento suave) (ruido suave) que se apaga en la parada ---
amb=lp(rng.standard_normal(N),60)*0.5
amask=np.ones(N); amask[(t>=T_FREEZE)&(t<T_RESUME)]=0.08
amask=lp(amask,2400)+0.0
add(amb*amask,0,0.35)
# --- parada: golpe grave + cristal ---
n=int(1.2*SR); tt=np.arange(n)/SR
boom=np.sin(2*np.pi*(90*np.exp(-tt*2.5))*tt)*np.exp(-tt*3)*0.9
glass=sum(np.sin(2*np.pi*f*tt+ph)*np.exp(-tt*2.2)*0.07 for f,ph in [(1760,0),(2349,1),(3136,2),(4186,0.5)])
add(boom+glass,T_FREEZE,0.8)
# zumbido suave mientras está todo parado
hum_n=int((T_REW-T_FREEZE)*SR); tt=np.arange(hum_n)/SR
hum=(np.sin(2*np.pi*220*tt)+np.sin(2*np.pi*331*tt)*0.6)*0.025*(1+0.3*np.sin(2*np.pi*0.7*tt))
hum*=np.minimum(1,tt/0.6)*np.minimum(1,(tt[::-1])/0.3)
add(hum,T_FREEZE+0.2,1.0)
hum2=hum[:int((T_RESUME-T_REW_END)*SR)]; add(hum2*np.minimum(1,np.arange(len(hum2))/SR/0.2),T_REW_END,1.0)
# --- rebobinado: barrido de cinta hacia atrás ---
n=int((T_REW_END-T_REW)*SR); tt=np.arange(n)/SR
f=300+1400*(tt/tt[-1])**1.5
rew=np.sin(2*np.pi*np.cumsum(f)/SR)*0.12*(0.6+0.4*np.sin(2*np.pi*18*tt))
rew+=lp(rng.standard_normal(n),8)*0.12*np.sin(np.pi*tt/tt[-1])
add(rew*np.minimum(1,tt/0.05)*np.minimum(1,(tt[::-1])/0.05),T_REW,0.9)
# --- barridos (whoosh) ---
def whoosh(d=0.45,g=0.5):
    n=int(d*SR); tt=np.arange(n)/SR; x=rng.standard_normal(n)
    x=lp(x,6)-lp(x,40); return x*np.sin(np.pi*tt/d)**2*g
for c,pn in [(1.47,0.3),(3.87,-0.3),(4.72,0.2),(6.92,-0.2),(T_RESUME-0.03,0.25)]: add(whoosh(0.32,0.8),c-0.16,0.8,pn)
# --- cañonazo del tanque y explosiones ---
imp=np.array(np.frombuffer(wave.open('audio/impact.wav').readframes(10**8),dtype=np.int16),dtype=float)/32768
def explosion(d=2.2):
    n=int(d*SR); tt=np.arange(n)/SR
    rumble=lp(rng.standard_normal(n),30)*np.exp(-tt*1.6)*1.4
    crack=lp(rng.standard_normal(n),2)*np.exp(-tt*14)*0.7
    sub=np.sin(2*np.pi*(55*np.exp(-tt*0.8))*tt)*np.exp(-tt*2.2)*1.0
    debris=sum((lp(rng.standard_normal(n),4)*np.exp(-np.maximum(0,tt-d0)*25)*(tt>d0))*0.08 for d0 in [0.35,0.5,0.62,0.8,0.95,1.1])
    return rumble+crack+sub+debris
n=int(0.6*SR); tt=np.arange(n)/SR
cannon=np.sin(2*np.pi*(80*np.exp(-tt*3))*tt)*np.exp(-tt*7)*0.7+lp(rng.standard_normal(n),5)*np.exp(-tt*18)*0.4
add(cannon,W_FIRE,0.6,-0.4)
# la primera explosión se corta en seco cuando se congela el tiempo
e1=explosion(); cut=int((T_FREEZE-W_EXP)*SR); e1[cut:]*=np.exp(-np.arange(len(e1)-cut)/SR/0.04)
add(e1,W_EXP,0.9,-0.2); add(imp[:cut],W_EXP,0.6)
add(explosion(),T_IMPACT,0.95,-0.2); add(imp,T_IMPACT,0.6)
# pasos al caminar
step=np.array(np.frombuffer(wave.open('audio/land.wav').readframes(10**8),dtype=np.int16),dtype=float)/32768
for st in list(np.arange(0.0,2.4,0.665))+list(np.arange(4.75,6.4,0.665)): add(step,st,0.12,0.1)
# "pop" de cada palabra del subtítulo
words=[0.2,0.42,2.02,2.75,3.0,3.1,3.95,4.25,4.4,5.4,5.65,5.95,6.95,7.08,7.2,8.6,8.95,9.2]
n=int(0.05*SR); tt=np.arange(n)/SR
pop=np.sin(2*np.pi*(900-5000*tt)*tt)*np.exp(-tt*80)*0.12
for wt in words: add(pop,wt,1.0)
# final
mix=np.stack([L,R],1)
mix/=max(1e-6,np.abs(mix).max())/0.89
fade=np.ones(N); fade[-int(0.5*SR):]=np.linspace(1,0,int(0.5*SR)); mix*=fade[:,None]
out=wave.open(sys.argv[1],'wb'); out.setnchannels(2); out.setsampwidth(2); out.setframerate(SR)
out.writeframes((mix*32767).astype(np.int16).tobytes()); out.close()
print('ok')
