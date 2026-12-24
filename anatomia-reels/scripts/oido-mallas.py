# Piezas del oído modeladas con campos de distancia (1 unidad = 2 mm, oído izquierdo; -z = hacia adentro, y = arriba, +x = atrás).
# Medidas: canal 25 mm, tímpano 9 mm, martillo 8 mm, yunque 7 mm, estribo 3,3 mm, caracol 9 mm de base y 2,6 vueltas, conductos semicirculares 6,5 mm.
# Uso: python3 scripts/oido-mallas.py  ->  public/oido/*.bin y src/organos/oido.json
import json,os,numpy as np
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter as G,map_coordinates
from skimage import measure
O='public/oido/';os.makedirs(O,exist_ok=True);MAN={}
rgb=lambda s:(np.array([int(s[i:i+2],16) for i in(1,3,5)])/255)**2.2
RR=np.random.default_rng(3).random((32,32,32)).astype(np.float32);ru=lambda P,f:map_coordinates(RR,((P*f)%32).T,order=1,mode='grid-wrap')
fb=lambda P,f:.6*ru(P,f)+.3*ru(P+3.1,f*2.3)+.1*ru(P+7.7,f*5.1)
def curva(P,n=400):
    P=np.array(P,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];return CubicSpline(t,P)(np.linspace(0,t[-1],n))
class Campo:
    def __init__(s,lo,hi,h):
        s.lo,s.h=np.array(lo,float),h;s.n=np.ceil((np.array(hi)-lo)/h).astype(int)+1;g=np.meshgrid(*[s.lo[i]+np.arange(s.n[i])*h for i in range(3)],indexing='ij');s.P=np.stack(g,-1).reshape(-1,3);s.D=np.full(len(s.P),9.)
    def une(s,d,k=.12):
        h=np.clip(.5+.5*(s.D-d)/k,0,1);s.D=s.D*(1-h)+d*h-k*h*(1-h);return s
    def tubo(s,C,r,k=.12):
        r=np.broadcast_to(r,(len(C),));d,i=cKDTree(C).query(s.P,workers=4);return s.une(d-r[i],k)
    def eli(s,c,a,k=.12,R=None):
        q=(s.P-c)@(np.eye(3) if R is None else R);a=np.array(a);k0=np.linalg.norm(q/a,axis=1);k1=np.linalg.norm(q/a**2,axis=1)+1e-9;return s.une(k0*(k0-1)/k1,k)
    def malla(s,rug=.0,f=3.):
        D=s.D+rug*(fb(s.P,f)-.5);F=G(D.reshape(s.n).astype(np.float32),.7);v,t,_,_=measure.marching_cubes(F,0,spacing=(s.h,)*3);v+=s.lo;g=np.stack(np.gradient(F,s.h),-1);k=((v-s.lo)/s.h).T;N=np.stack([map_coordinates(g[...,i],k,order=1) for i in range(3)],1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
        fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);
        if (fn*N[t[:,0]]).sum()<0:t=t[:,::-1]
        s.F=F;return v,t,N
    def oc(s,v,N,d):return np.clip(1-map_coordinates(s.F,((v+N*d-s.lo)/s.h).T,order=1,mode='nearest')/d,0,1)   # 0 abierto, 1 tapado
def guarda(g,P,I,N,C):
    P=np.asarray(P);d=P.astype(np.float32).tobytes()+np.round(N*32767).astype(np.int16).tobytes()+(b'\0\0' if len(P)%2 else b'');oc=len(d);d+=np.round(np.clip(C,0,1)*255).astype(np.uint8).tobytes();d+=b'\0'*(-len(d)%4);oi=len(d);d+=np.asarray(I).astype(np.uint32).tobytes()
    open(O+g+'.bin','wb').write(d);MAN[g]=dict(v=len(P),i=int(np.size(I)),n=len(P)*12,c=oc,t=oi);print(g,len(P),len(I),P.min(0).round(2),P.max(0).round(2))
def hueso(g,c,rug=.03):
    v,t,N=c.malla(rug,5.);k=c.oc(v,N,.14)[:,None];a=fb(v,6)[:,None];C=rgb('#d2b68a')*(1-a)+rgb('#f4e8cc')*a;C=C*(1-.7*k)+rgb('#5a3018')*.7*k;guarda(g,v,t,N,C)
# martillo
c=Campo([-.9,-.9,-1.9],[1.1,4.2,.4],.026);M=curva([[0,-.35,-.80],[0,.3,-.62],[.02,1.0,-.42],[.03,1.65,-.30],[.07,2.15,-.50],[.12,2.6,-.78]],300);u=np.linspace(0,1,300)
c.tubo(M,.17-.05*np.sin(np.pi*u)+.05*u);c.eli([.0,-.33,-.78],[.2,.24,.12]);c.eli([.15,3.15,-.95],[.52,.66,.52],.2);c.tubo(curva([[.03,1.68,-.3],[.0,1.75,-.12],[-.02,1.78,-.04]],40),np.linspace(.17,.09,40));c.tubo(curva([[.05,2.1,-.5],[-.3,2.0,-.6],[-.65,1.9,-.66]],60),np.linspace(.13,.04,60));hueso('martillo',c)
# yunque
c=Campo([.2,.1,-2.5],[2.7,4.0,-.3],.026);c.eli([1.05,3.1,-1.12],[.5,.62,.46],.2);c.eli([.78,3.15,-1.02],[.3,.52,.42],.2);c.tubo(curva([[1.2,3.15,-1.15],[1.75,3.2,-1.22],[2.35,3.12,-1.3]],80),np.linspace(.4,.12,80),.2)
c.tubo(curva([[1.1,2.8,-1.2],[1.2,2.1,-1.42],[1.27,1.3,-1.6],[1.27,.72,-1.7],[1.25,.5,-1.82],[1.25,.45,-1.98]],160),np.interp(np.linspace(0,1,160),[0,.25,.7,1],[.36,.2,.15,.15]),.15);hueso('yunque',c)
# estribo
c=Campo([.3,-.2,-4.0],[2.2,1.1,-1.9],.02);c.eli([1.25,.45,-2.16],[.17,.17,.15],.08);c.tubo(np.linspace([1.25,.45,-2.2],[1.25,.45,-2.42],20),.12,.08)
for s,e in((-1,.62),(1,.6)):c.tubo(curva([[1.25,.45,-2.4],[1.25+s*.28,.45,-2.6],[1.25+s*.5,.45,-3.0],[1.25+s*e,.45,-3.68]],90),np.linspace(.095,.085,90),.07)
q=(c.P-[1.25,.45,-3.74]);d=np.maximum((np.sqrt((q[:,0]/.76)**2+(q[:,1]/.37)**2)-1)*.37,np.abs(q[:,2])-.05);c.une(d,.06);hueso('estribo',c,.015)
# laberinto: caracol + vestíbulo + conductos; color r = avance del líquido (0 ventana, 1 punta), g = 1 si es caracol
def giro(e):  # base ortonormal con el eje del caracol
    e=np.array(e,float);e/=np.linalg.norm(e);a=np.cross([0,1,0],e);a/=np.linalg.norm(a);return np.c_[a,np.cross(e,a),e]
B=giro([-.42,.12,1]);CC=np.array([-1.25,-.35,-6.1]);th=np.linspace(0,2.62*2*np.pi,1600);R=1.78*np.exp(-.108*th);al=1.9*(1-np.exp(-.13*th));ca=.25-th
ESP=CC+(np.c_[R*np.cos(ca),R*np.sin(ca),al])@B.T;rE=np.interp(th,[0,th[-1]],[.5,.25])*(1+.0*th);VE=np.array([1.3,.45,-4.85])
c=Campo([-3.9,-3.1,-8.4],[5.1,4.6,-3.4],.034);c.tubo(np.linspace(CC+B[:,2]*.25,CC+B[:,2]*(al[-1]-.05),60),np.linspace(.75,.2,60),.05);c.tubo(ESP,rE,.05);c.eli(VE,[.72,.85,.82],.25);UN=curva([VE,[.95,.1,-5.2],ESP[0],ESP[40]],80);c.tubo(UN,.5,.15)
def aro(cen,n,r,a0,a1,k):
    b=giro(n);a=np.linspace(a0,a1,240);return np.array(cen)+(np.c_[r*np.cos(a),r*np.sin(a),0*a])@b.T
AR=[aro([1.75,2.05,-5.3],[.75,0,.66],1.5,-2.2,3.9,0),aro([3.05,.75,-5.9],[.66,0,-.75],1.5,-3.6,2.4,0),aro([2.75,.75,-4.95],[.05,1,.25],1.4,-3.3,3.0,0)]
for A in AR:
    c.tubo(A,.2,.12)
    for j in(0,-1):c.tubo(np.linspace(A[j],VE,60),np.linspace(.21,.3,60),.12)
    c.eli(A[14],[.38,.38,.38],.15)
v,t,N=c.malla(.03,2.);d1,i1=cKDTree(ESP).query(v);d2,_=cKDTree(np.vstack(AR)).query(v);s=np.where(d1-rE[i1]<.35,.12+.88*th[i1]/th[-1],np.clip(.12*np.linalg.norm(v-[1.25,.45,-3.8],axis=1)/3,0,.12));g=np.clip(1.6-3*np.clip(d1-rE[i1]-.05,0,1),0,1);oc=c.oc(v,N,.25)
from scipy.sparse import coo_matrix,diags
E=np.r_[t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]];E=np.r_[E,E[:,::-1]];A_=coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(len(v),)*2).tocsr();A_=diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
for _ in range(14):s=.3*s+.7*(A_@s)
guarda('laberinto',v,t,N,np.c_[s,g,1-.75*oc])
# cavidad del oído medio: pared por dentro, con el hueco del canal, la ventana oval, la redonda y el promontorio
c=Campo([-6.2,-5.4,-5.2],[6.6,6.4,1.4],.065);q=(c.P-[.3,.8,-1.75])/np.array([5.2,4.6,2.15]);n4=(np.abs(q)**3.2).sum(1)**(1/3.2);cav=(n4-1)*2.1
canal=np.where(c.P[:,2]>-.9,np.hypot(c.P[:,0],c.P[:,1])-2.32,9);cav=np.minimum(cav,canal)
w=c.P-[1.25,.45,-3.9];oval=np.maximum((np.sqrt((w[:,0]/.95)**2+(w[:,1]/.55)**2)-1)*.55,np.abs(w[:,2])-1.1);red=np.linalg.norm((c.P-[1.7,-1.35,-4.0])/[1,1,1.4],axis=1)-.42
prom=np.linalg.norm((c.P-[-.75,-.75,-4.35])/[1.9,1.5,1.05],axis=1);prom=(prom-1)*1.05
x=np.maximum(cav,-prom);x=np.minimum(np.minimum(x,oval),red);c.D=x;F=c.malla(.38,.75);v,t,N=F;N=-N;t=t[:,::-1];m=(v[:,2]<1.2);t=t[m[t].all(1)]
a=fb(v,1.1)[:,None];ve=np.exp(-(np.abs(fb(v,1.9)-.5)/.018))[:,None]+.6*np.exp(-(np.abs(fb(v+9,3.4)-.5)/.02))[:,None];C=rgb('#c4776c')*(1-a)+rgb('#eebfa8')*a;C=C*(1-.55*np.clip(ve,0,1))+rgb('#a02028')*.55*np.clip(ve,0,1);guarda('cavidad',v,t,N,C)
# oreja: relieve visto de lado (u = atrás, v = arriba, w = hacia afuera); alto 63 mm
import cv2
def cerr(P,n=600):
    P=np.array(P+[P[0]],float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];return CubicSpline(t,P,bc_type='periodic')(np.linspace(0,t[-1],n))
S=.0075;uu=np.arange(-.75,.95,S);vv=np.arange(-1.2,1.2,S);V,U=np.meshgrid(vv,uu,indexing='ij')
co=cerr([[.05,1.0],[.45,.88],[.66,.55],[.66,.15],[.54,-.2],[.36,-.5],[.2,-.8],[-.02,-.98],[-.24,-.88],[-.33,-.6],[-.36,-.35],[-.40,-.1],[-.42,.2],[-.46,.5],[-.32,.82]])
m=np.zeros(U.shape,np.uint8);cv2.fillPoly(m,[np.round(np.c_[(co[:,0]-uu[0])/S,(co[:,1]-vv[0])/S]*16).astype(np.int32)],1,shift=4);d=(cv2.distanceTransform(m,2,5)-cv2.distanceTransform(1-m,2,5))*S;d=G(d,1.5)
dc=lambda P,n=300:cKDTree(curva(P,n)).query(np.c_[U.ravel(),V.ravel()])[0].reshape(U.shape);lom=lambda x,r,h:h*np.exp(-(x/r)**2)
w=.16+.28*np.clip(U+.45,0,1.2)
he=dc([[-.02,.02],[-.2,.08],[-.36,.22],[-.42,.48],[-.29,.78],[.05,.93],[.42,.81],[.58,.5],[.57,.12],[.45,-.22],[.32,-.46]]);an=np.minimum(dc([[.02,.66],[.16,.44],[.34,.2],[.33,-.08],[.2,-.3],[.06,-.40]]),dc([[-.22,.44],[0,.42],[.2,.38]])+.02)
w+=lom(he,.085,.20)+lom(an,.10,.16)+lom(np.hypot(U+.30,(V+.13)*.75),.105,.25)+lom(np.hypot(U-.05,V+.42),.09,.07)
w-=.30*np.exp(-(((U-.03)/.21)**2+((V+.08)/.24)**2)**1.6)+.10*np.exp(-(((U+.02)/.17)**2+((V-.2)/.12)**2))+.4*np.exp(-(np.hypot(U+.13,V+.10)/.075)**4)
b=np.clip((d-.0045)/.10,0,1);w=w*1-(1-b)**2*.2;w=G(w,1.2)-np.clip(-d,0,.3)*6*0
gu=np.gradient(w,S,axis=1);gv=np.gradient(w,S,axis=0);k=.32  # 1 unidad = 32 mm
dg=np.stack([np.gradient(d,S,axis=1),np.gradient(d,S,axis=0)],-1);dg/=np.linalg.norm(dg,axis=-1,keepdims=True)+1e-9;q_=np.where(d<.0045,d,0)[...,None]*dg;P=np.stack([(U-q_[...,0])*k,(V-q_[...,1])*k,w*k],-1).reshape(-1,3);N=np.stack([-gu,-gv,np.ones_like(w)],-1).reshape(-1,3);N/=np.linalg.norm(N,axis=1,keepdims=True)
H,W=U.shape;ix=np.arange(H*W).reshape(H,W);A,B2,C2,D2=[z.ravel() for z in(ix[:-1,:-1],ix[1:,:-1],ix[:-1,1:],ix[1:,1:])];T=np.r_[np.c_[A,C2,B2],np.c_[C2,D2,B2]];T=T[(d.ravel()[T]>-.0068).all(1)];P=P.copy();e_=np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1);q,cu=np.unique(e_,axis=0,return_counts=True);bo=q[cu==1];bo=np.r_[bo,bo[:,::-1]]   # alisa solo el borde
nb=np.bincount(bo[:,0],minlength=len(P))
for _ in range(25):
    ac=np.stack([np.bincount(bo[:,0],P[bo[:,1],i],len(P)) for i in range(3)],1);j=nb>0;P[j]=.4*P[j]+.6*ac[j]/nb[j,None]
us=np.unique(T);mp=np.zeros(H*W,int);mp[us]=np.arange(len(us))
ao=np.clip(1-2.2*(G(w,9)-w)-1.2*(G(w,3)-w),.25,1.15).reshape(-1,1);a=fb(np.c_[P[:,:2]*10,0*P[:,:1]],2)[:,None];C=(rgb('#d99a7e')*(1-a)+rgb('#f0c3a4')*a)*ao;guarda('oreja',P[us],mp[T],N[us],C[us])
MAN['espiral']=[[round(float(x),3) for x in p] for p in np.vstack([UN[:60:6],ESP[::16]])]
json.dump(MAN,open('src/organos/oido.json','w'))
