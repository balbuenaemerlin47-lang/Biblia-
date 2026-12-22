# Uso: saca las mallas originales de la rama claude/video-lo-que-sigue-vivo-despues-de-morir en ./viejo/codigo y corre: python3 organos-mallas.py <nombres>
# Luego copia malla/*.bin a public/organos/ y une los .json en src/organos/mallas.json.
# Órganos realistas a partir de BodyParts3D: unión por vóxeles, malla fina, vasos ramificados, sombras y color por vértice.
import json,sys,numpy as np,time
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components,dijkstra
from skimage import measure
import trimesh
S='viejo/codigo/proyecto/public/mesh/';MAN=json.load(open(S+'manifest.json'))
def cargar(g):
    b=open(S+g+'.bin','rb').read();q=MAN[g];n=q['vertexCount']
    return np.frombuffer(b,np.float32,n*3).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,q['indexCount'],q['indicesOffset']).reshape(-1,3).astype(int)
def rango(g,a,b):
    P,I=cargar(g);s=(I>=a).all(1)&(I<=b).all(1);return P[a:b+1],I[s]-a
def vox(PI,h,cierra=2,margen=12):
    lo=np.min([p.min(0) for p,_ in PI],0)-margen*h;hi=np.max([p.max(0) for p,_ in PI],0)+margen*h
    V=np.zeros(np.ceil((hi-lo)/h).astype(int)+1,bool)
    for P,I in PI:
        W=np.zeros_like(V)
        v,f=trimesh.remesh.subdivide_to_size(P,I,h*.9,max_iter=12)
        k=np.round((v-lo)/h).astype(int);W[k[:,0],k[:,1],k[:,2]]=1
        c=v[f].mean(1);k=np.round((c-lo)/h).astype(int);W[k[:,0],k[:,1],k[:,2]]=1
        W=nd.binary_closing(W,iterations=cierra);W=nd.binary_fill_holes(W);V|=W
    V=nd.binary_fill_holes(V)
    return V,lo
def malla(F,lo,h,iso=.5):
    v,f,_,_=measure.marching_cubes(F.astype(np.float32),iso);v=v*h+lo;f=f[:,::-1]
    N,l=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(v),)*2),directed=False)
    c=np.bincount(l);s=(c>c.max()*.3)[l];m=np.cumsum(s)-1;return v[s],m[f[s[f].all(1)]]
def normales(P,I):
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N=np.zeros_like(P)
    for k in range(3):np.add.at(N,I[:,k],fn)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-15)
def azar3(P,f,seed=0):
    r=np.random.default_rng(seed);o=np.zeros(len(P))
    G=r.random((34,34,34)).astype(np.float32);G=np.tile(G,(1,1,1))
    for a,s in((.55,1),(.3,2.1),(.15,4.3)):o+=a*nd.map_coordinates(G,((P*f*s)%34).T,order=1,mode='grid-wrap')
    return o
def lap(P,I,X,n=1):
    A=coo_matrix((np.ones(len(I)*3),(I.ravel(),np.roll(I,-1,1).ravel())),(len(P),)*2).tocsr();A=A+A.T;d=np.asarray(A.sum(1)).ravel()
    for _ in range(n):X=(A@X)/(d if X.ndim==1 else d[:,None])
    return X
def vasos(P,I,raices,n,seed,ruido=1.6,f=90):
    """árboles: camino más corto con ruido desde las raíces a muchos destinos; caudal = grosor"""
    r=np.random.default_rng(seed);e=np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]
    w=np.linalg.norm(P[e[:,0]]-P[e[:,1]],axis=1);a=azar3(P,f,seed+5);w=w*(.35+ruido*np.abs(a[e].mean(1)-.5)*4+.25*r.random(len(e)))
    G=coo_matrix((np.r_[w,w],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(P),)*2).tocsr()
    D,pr,_=dijkstra(G,indices=raices,return_predecessors=True,min_only=True)
    q=np.zeros(len(P));q[r.choice(len(P),n,replace=False)]=1
    for i in np.argsort(-np.where(np.isfinite(D),D,-1)):
        if pr[i]>=0:q[pr[i]]+=q[i]
    return q
def cerca(P,pts):return [int(np.argmin(((P-np.array(p))**2).sum(1))) for p in pts]
def suave(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def rgb(h):h=h.lstrip('#');return (np.array([int(h[i:i+2],16) for i in(0,2,4)])/255)**2.2
def oclusion(P,N,V,lo,h,d=.007,s=.006):
    B=nd.gaussian_filter(V.astype(np.float32),s/h);q=((P+N*d-lo)/h).T
    return np.clip(nd.map_coordinates(B,q,order=1,mode='nearest'),0,1)
def guardar(n,P,I,C,N=None):
    N=normales(P,I) if N is None else N
    c=np.clip(C,0,1)
    d=P.astype(np.float32).tobytes()+np.round(N*32767).astype(np.int16).tobytes()+(b'\0\0' if len(P)%2 else b'')
    oc=len(d);d+=np.round(c*255).astype(np.uint8).tobytes();d+=b'\0'*(-len(d)%4);oi=len(d);d+=I.astype(np.uint32).tobytes()
    open(f'malla/{n}.bin','wb').write(d);json.dump(dict(v=len(P),i=I.size,n=len(P)*12,c=oc,t=oi,min=P.min(0).tolist(),max=P.max(0).tolist()),open(f'malla/{n}.json','w'));print(n,len(P),len(I),P.min(0).round(3),P.max(0).round(3),flush=True)
def acabar(n,PI,h,sig,base,claro,sombra,vaso,raices,nv,alto=.0006,grueso=(3,60),cierra=2,extra=None,relieve=.0004,frel=160,seed=1,ao=1.0,fvas=90,V=None,anch=2,suaviza=6):
    t=time.time();
    if V is None:V,lo=vox(PI,h,cierra)
    else:V,lo=V
    F=nd.gaussian_filter(V.astype(np.float32),sig);P,I=malla(F,lo,h)
    P=lap(P,I,P,3);N=normales(P,I)
    q=vasos(P,I,cerca(P,raices),nv,seed,f=fvas);w=suave(np.log1p(q),np.log1p(grueso[0]),np.log1p(grueso[1]))
    W=w.copy()
    for _ in range(anch):W=np.maximum(W,lap(P,I,W,1)*1.0+W*0) if False else np.maximum(W,.92*lap(P,I,W,1))
    W=np.clip(lap(P,I,W,1)*1.45,0,1)
    a=azar3(P,frel,seed);g=azar3(P,frel/5,seed+3)
    C=rgb(base)[None]*(1-g[:,None])+rgb(claro)[None]*g[:,None]
    C=C*(.82+.36*a[:,None])
    o=oclusion(P,N,V,lo,h);k=np.clip((o-.12)/.5,0,1)[:,None]*ao
    C=C*(1-k)+rgb(sombra)[None]*k
    if extra:P,C=extra(P,N,C,V,lo,h,I)
    C=C*(1-.93*W[:,None])+rgb(vaso)[None]*W[:,None]*.93
    P=P+N*(W[:,None]*alto+(a[:,None]-.5)*relieve)
    guardar(n,P,I,C);print('  ',round(time.time()-t,1),'s')
O={}
def org(f):O[f.__name__]=f;return f
@org
def estomago():
    acabar('estomago',[rango('gut',0,851)],.0011,1.6,'#a84a42','#cf7f70','#3c1012','#6e0f16',[(.0,1.135,.045),(.03,1.232,.0),(.1,1.2,.05),(.03,1.17,.05),(.085,1.15,.06),(.06,1.125,.07)],300,alto=.0011,grueso=(2,34),anch=3,relieve=.0005,frel=130)
@org
def apendice():
    V,lo=vox([rango('gut',852,1092)],.0006,2,40)
    X=np.stack(np.meshgrid(*[lo[k]+.0006*np.arange(V.shape[k]) for k in range(3)],indexing='ij'),-1)
    V=V|(tubo(X,[(-.080,.9535,.0150),(-.086,.9575,.0165),(-.094,.966,.019)],[.0056,.0068,.0085])<0)
    acabar('apendice',None,.0006,1.7,'#ab4a40','#d58a78','#3c1012','#6e0f16',[(-.02,.95,0),(-.05,.957,.012),(-.075,.952,.014)],150,alto=.0002,grueso=(2,26),relieve=.0002,frel=300,fvas=260,V=(V,lo),anch=1)
@org
def colon():
    PI=[rango('gut',1093,2268),rango('gut',4664,6013),rango('gut',2269,3840),rango('gut',3841,4663)]
    acabar('colon',PI,.0015,1.3,'#8f4238','#b86c5a','#2c0c0e','#5c0f14',[(-.09,1.08,.02),(.09,1.1,.03),(0,1.08,.09)],900,alto=.0005,grueso=(3,45),relieve=.0006,frel=120)
@org
def delgado():
    P,I=cargar('gut');s=(I>=6014).all(1);acabar('delgado',[(P[6014:],I[s]-6014)],.0014,1.1,'#b0584c','#d68c7a','#3a1012','#7c161a',[(0,1.0,.07),(-.05,1.05,.06),(.05,1.05,.07),(.03,.93,.06)],900,alto=.0004,grueso=(3,40),relieve=.0005,frel=150)
@org
def higado():
    acabar('higado',[cargar('liver')],.0014,2.2,'#561510','#702418','#180403','#2c0706',[(-.02,1.17,.05)],500,alto=.0001,grueso=(8,160),cierra=4,relieve=.0004,frel=220,seed=4)
@org
def rinones():
    acabar('rinones',[cargar('kidneys')],.001,1.6,'#6a1814','#8a2a20','#200605','#a83a2e',[(-.035,1.1,-.01),(.038,1.115,-.01)],420,alto=.0002,grueso=(5,60),relieve=.0004,frel=200,seed=6)
@org
def pancreas():
    def ex(P,N,C,V,lo,h,I):
        a=azar3(P,420,2);return P+N*((a-.5)*.0036)[:,None],C*(.7+.6*a[:,None])
    acabar('pancreas',[cargar('pancreas')],.0008,1.4,'#b0703c','#d6a468','#4c2510','#8a2c1c',[(0,1.12,.03)],150,alto=.0002,grueso=(5,60),relieve=.0002,frel=300,extra=ex)
@org
def corazon():
    PI=[cargar('heart')]
    def ex(P,N,C,V,lo,h,I):
        g=azar3(P,55,8);u=(P[:,1]-1.25)/.11
        gr=(suave(g+.12*suave(u,.45,.8),.70,.92)*.7)[:,None]
        return P+N*gr*.0012,C*(1-gr*.75)+rgb('#e6bd7c')[None]*gr*.75
    acabar('corazon',PI,.0009,1.8,'#741014','#9a2020','#1c0304','#c22a22',[(.01,1.335,.06),(.045,1.335,.06),(.03,1.34,-.01)],260,alto=.0018,grueso=(2,34),anch=4,cierra=9,relieve=.0005,frel=170,extra=ex,seed=3)
@org
def grandes():
    acabar('grandes',[cargar('heartV')],.001,1.3,'#b03a34','#d97064','#3a0c0c','#7a1518',[(.02,1.34,.03)],160,alto=.0002,grueso=(4,60),relieve=.0002,frel=200,cierra=3)
@org
def cerebro():
    acabar('cerebro',[cargar('brain')],.0011,.9,'#a85c60','#cf8e88','#3a0f18','#80121c',[(0,1.6,.06),(.05,1.6,.0),(-.05,1.6,.0),(0,1.7,-.02)],520,alto=.0005,grueso=(3,50),relieve=.0003,frel=200,cierra=3,ao=1.15,seed=2)
@org
def pulmones():
    acabar('pulmones',[cargar('lungs')],.002,1.6,'#c9727a','#eaa9a8','#5a1c28','#b04450',[(-.02,1.33,0),(.02,1.33,0)],900,alto=.0003,grueso=(8,120),relieve=.0011,frel=130,cierra=2,seed=9)
def sdf(f,lo,hi,h):
    lo=np.array(lo);X=np.stack(np.meshgrid(*[np.arange(a,b,h) for a,b in zip(lo,hi)],indexing='ij'),-1);return f(X)<0,lo
@org
def bazo():
    # 11 x 7 x 4 cm, borde con muescas, bajo las costillas izquierdas
    c=np.array([.103,1.195,-.045]);eje=np.array([.18,.88,-.44]);eje/=np.linalg.norm(eje);n=np.array([.86,.05,.5]);n-=eje*(n@eje);n/=np.linalg.norm(n);b=np.cross(eje,n)
    def f(X):
        Y=X-c;u=Y@eje;v=Y@b;w=Y@n
        w=w+9*(u*u)+7*v*v
        m=.0045*np.exp(-((v-.03)/.012)**2)*(np.exp(-((u-.012)/.005)**2)+np.exp(-((u+.018)/.005)**2))
        return np.sqrt((u/.052)**2+(v/.033)**2+(w/.017)**2)-1+m/.02
    V=sdf(f,(.03,1.11,-.13),(.17,1.28,.05),.0009)
    acabar('bazo',None,.0009,1.6,'#5a2138','#86405a','#1f0713','#a03a50',[(.085,1.195,-.04)],380,alto=.0002,grueso=(4,60),relieve=.0004,frel=220,V=V,seed=12)
def tubo(X,pts,rs):
    d=np.full(X.shape[:-1],9.)
    pts=np.array(pts,float)
    for i in range(len(pts)-1):
        a,b=pts[i],pts[i+1];ab=b-a;t=np.clip(((X-a)@ab)/(ab@ab),0,1);q=a+t[...,None]*ab
        d=np.minimum(d,np.linalg.norm(X-q,axis=-1)-(rs[i]+(rs[i+1]-rs[i])*t))
    return d
@org
def vesicula():
    def f(X):return tubo(X,[(-.046,1.103,.066),(-.041,1.117,.057),(-.034,1.131,.045),(-.027,1.139,.036),(-.024,1.146,.030),(-.018,1.149,.026)],[.0125,.0135,.0095,.0045,.0028,.0022])
    V=sdf(f,(-.075,1.07,0),(.01,1.18,.1),.0007)
    acabar('vesicula',None,.0007,1.8,'#4c7a3c','#8aa94e','#1f3416','#3c5a24',[(-.027,1.139,.036)],200,alto=.0003,grueso=(4,60),relieve=.0002,frel=260,V=V)
@org
def esofago():
    P,_=rango('gut',0,851)
    def f(X):return tubo(X,[(.0,1.48,-.03),(.002,1.40,-.042),(.004,1.32,-.045),(.008,1.27,-.035),(.014,1.24,-.02),(.022,1.225,-.008)],[.008,.008,.0085,.0085,.009,.0105])
    V=sdf(f,(-.03,1.2,-.08),(.05,1.5,.02),.0011)
    acabar('esofago',None,.0011,1.6,'#9c463e','#c07564','#360f10','#6e0f16',[(.0,1.47,-.03)],160,alto=.0002,grueso=(4,60),relieve=.0004,frel=200,V=V)
if __name__=='__main__':
    import os;os.makedirs('malla',exist_ok=True)
    for n in sys.argv[1:]:O[n]()
