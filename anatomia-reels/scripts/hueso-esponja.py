# Hueso esponjoso por dentro: trabéculas (aristas de Voronoi) con un corredor para la cámara, y la médula que las recubre.
import numpy as np,json,sys
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from scipy.interpolate import CubicSpline
from skimage import measure
O=sys.argv[1];r=np.random.default_rng(11);h=.155
lo=np.array([-4.2,-5.2,-22.]);hi=np.array([4.2,5.2,7.2]);n=np.ceil((hi-lo)/h).astype(int)
# camino de la cámara (debe coincidir con CAM_IN de ReelHuesos.tsx)
Z=np.array([9,6,2,-2,-6,-10,-15,-20,-26]);X=np.array([0,.2,-.5,.5,-.2,.3,-.3,0,0]);Y=np.array([.3,.1,.4,-.4,.2,0,.2,0,0])
cx,cy=CubicSpline(Z[::-1],X[::-1]),CubicSpline(Z[::-1],Y[::-1])
paso=1.55;G=np.stack(np.meshgrid(*[np.arange(a-paso,b+paso,paso) for a,b in zip(lo,hi)],indexing='ij'),-1).reshape(-1,3)
S=G+r.uniform(-.46,.46,G.shape)*paso;K=cKDTree(S)
P=np.stack(np.meshgrid(*[lo[k]+h*np.arange(n[k]) for k in range(3)],indexing='ij'),-1).reshape(-1,3).astype(np.float32)
def ruido(P,f,s):
    g=np.random.default_rng(s).random((24,24,24));return nd.map_coordinates(g,((P*f)%24).T,order=1,mode='grid-wrap')
Q=P+(np.stack([ruido(P,.7,k) for k in(1,2,3)],1)-.5)*.75
d,_=K.query(Q,k=3,workers=4)
arista=(d[:,2]-d[:,0]);cara=(d[:,1]-d[:,0])
f=arista-(.25+.17*ruido(P,.55,5));placa=cara-.13+1.5*np.clip(ruido(P,.42,6)-.40,0,1);f=np.minimum(f,placa)
dc=np.hypot(P[:,0]-cx(P[:,2]),(P[:,1]-cy(P[:,2])))
rc=.62+.85*ruido(P,.62,31);f=np.maximum(f,(rc-dc)*.9)
F=nd.gaussian_filter(f.reshape(n),.95)
def normales(P,I):
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);N=np.zeros_like(P)
    for k in range(3):np.add.at(N,I[:,k],fn)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
rgb=lambda h:(np.array([int(h[i:i+2],16) for i in(1,3,5)])/255)**2.2
S2=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
man={}
def guardar(nom,P,I,C,N):
    d=P.astype(np.float32).tobytes()+np.round(N*32767).astype(np.int16).tobytes()+(b'\0\0' if len(P)%2 else b'');oc=len(d)
    d+=np.round(np.clip(C,0,1)*255).astype(np.uint8).tobytes();d+=b'\0'*(-len(d)%4);oi=len(d);d+=I.astype(np.uint32).tobytes()
    open(f'{O}/{nom}.bin','wb').write(d);man[nom]=dict(v=len(P),i=int(I.size),n=len(P)*12,c=oc,t=oi);print(nom,len(P),len(I))
def saca(F):
    v,t,_,_=measure.marching_cubes(F.astype(np.float32),0.);t=t[:,::-1];v=v*h+lo
    from scipy.sparse import coo_matrix
    A=coo_matrix((np.ones(len(t)*3),(t.ravel(),np.roll(t,-1,1).ravel())),(len(v),)*2).tocsr();A=A+A.T;g=np.asarray(A.sum(1)).ravel()[:,None]
    for s in(.6,-.62,.6,-.62):v=v+s*((A@v)/g-v)
    N=normales(v,t)
    c=v[t].mean(1)
    if np.mean((nd.map_coordinates(F,((v+N*h-lo)/h).T,order=1)-nd.map_coordinates(F,((v-N*h-lo)/h).T,order=1)))<0:t=t[:,::-1];N=-N
    return v,t,N
v,t,N=saca(F)
V=nd.gaussian_filter((F<0).astype(np.float32),4);oc=nd.map_coordinates(V,((v+N*.45-lo)/h).T,order=1,mode='nearest')
a=ruido(v,2.2,7)[:,None];k=S2(oc,.10,.42)[:,None]
C=rgb('#e2c08e')*(1-a)+rgb('#f7e6c6')*a;C=C*(1-.85*k)+rgb('#7a2a1c')*.85*k
guardar('trabeculas',v,t,C,N)
# médula: capa blanda, por parches, con bultitos
m=ruido(P,.42,21)*.7+ruido(P,1.1,22)*.3;w=.62*S2(m,.42,.66)
bul=(ruido(P,2.6,23)-.5)*.34
g=nd.gaussian_filter(np.maximum(f-w-bul*(w>.05),(rc-dc)*.9+.08).reshape(n),.9)
v,t,N=saca(g)
a=ruido(v,1.4,24)[:,None];b=ruido(v,4.2,25)[:,None];oc=nd.map_coordinates(nd.gaussian_filter((g<0).astype(np.float32),4),((v+N*.45-lo)/h).T,order=1,mode='nearest');k=S2(oc,.15,.55)[:,None]
C=rgb('#8f1420')*(1-a)+rgb('#d8323a')*a;C=C*(.75+.5*b);C=C*(1-.7*k)+rgb('#2a0308')*.7*k
guardar('medula',v,t,C,N)
# puntos donde se apoyan las células madre: superficie de la médula que mira al corredor
d2=np.hypot(v[:,0]-cx(v[:,2]),v[:,1]-cy(v[:,2]));vis=np.where((F.ravel()[0]==F.ravel()[0])&(d2<3.4)&(nd.map_coordinates(F,((v-lo)/h).T,order=1)>.12))[0]
s=[];K3=[]
for i in r.permutation(vis):
    if len(s)>=1100:break
    if all(True for _ in()) and (not K3 or np.min(((np.array(K3)-v[i])**2).sum(1))>.17**2):s.append(i);K3.append(v[i])
man['cel']=[[round(float(x),3) for x in (*v[i],*N[i])] for i in s];print('cel',len(s))
json.dump(man,open(f'{O}/esponja.json','w'))
