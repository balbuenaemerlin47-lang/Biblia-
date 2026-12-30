# Vértebra lumbar modelada con medidas reales (1 unidad = 1 cm). Las mismas fórmulas están en DiscosPiezas.tsx para el corte. Uso: python3 scripts/discos-mallas.py
import numpy as np,json
from skimage.measure import marching_cubes
h=.05;X,Y,Z=np.meshgrid(np.arange(-4.2,4.2,h),np.arange(-2.6,2.3,h),np.arange(-7.2,2.2,h),indexing='ij')
def rho(x,z):a=np.where(z>0,1.65,1.45);return ((np.abs(x)/2.35)**2.4+(np.abs(z)/a)**2.4)**(1/2.4)
def sn(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*t-k*t*(1-t)
def sx(a,b,k):return -sn(-a,-b,k)
def cap(a,b,r1,r2):
    a=np.array(a,float);b=np.array(b,float);d=b-a;t=np.clip(((X-0)*0+(np.abs(X)-a[0])*d[0]+(Y-a[1])*d[1]+(Z-a[2])*d[2])/(d@d),0,1)
    return np.sqrt((np.abs(X)-a[0]-d[0]*t)**2+(Y-a[1]-d[1]*t)**2+(Z-a[2]-d[2]*t)**2)-(r1+(r2-r1)*t)
w=1-.10*(1-np.minimum(1,(Y/1.35)**2))
D=sx((rho(X,Z)/w-1)*1.5,np.abs(Y)-1.35,.16)
A=np.maximum(cap((1.2,.42,-1.0),(1.25,.36,-2.6),.52,.46),-9)
A=sn(A,cap((1.2,.1,-2.7),(0,-.35,-3.55),.42,.40),.2)
A=sn(A,cap((1.3,.45,-2.4),(3.5,.62,-3.0),.36,.26),.2)
A=sn(A,cap((1.45,.4,-2.8),(1.55,1.45,-3.0),.42,.36),.2)
A=sn(A,cap((.95,-.3,-3.2),(1.1,-1.75,-3.4),.38,.36),.2)
t=np.clip((-Z-3.3)/2.9,0,1);ey=np.abs(Y+.35+.35*t)-(.62+.18*t);ez=np.abs(Z+4.75)-1.45;ex=np.abs(X)-(.20+.12*t*t)
q=np.sqrt(np.maximum(ex,0)**2+np.maximum(ey,0)**2+np.maximum(ez,0)**2)+np.minimum(np.maximum(ex,np.maximum(ey,ez)),0)-.14
A=sn(A,q,.25);D=sn(D,A,.18)
R=np.random.default_rng(2).random((40,40,40))
from scipy import ndimage as nd
ru=lambda f:nd.map_coordinates(R,np.stack([X*f%40,Y*f%40,Z*f%40]),order=1,mode='grid-wrap')
D2=D+.05*(ru(2.3)-.5)+.025*(ru(6.)-.5)
v,f,n,_=marching_cubes(D2,0,spacing=(h,h,h));v+=[X.min(),Y.min(),Z.min()];g=np.stack(np.gradient(nd.gaussian_filter(D2,1.0),h),-1)
gi=nd.map_coordinates;c=((v-[X.min(),Y.min(),Z.min()])/h).T;N=np.stack([gi(g[...,i],c,order=1) for i in range(3)],-1);N/=np.linalg.norm(N,axis=1,keepdims=True)
a=v[f];s=np.einsum('ij,ij->i',np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),N[f[:,0]]);f=f[:,::-1] if (s<0).mean()>.5 else f
B=nd.gaussian_filter((D2<0).astype(np.float32),7);ao=np.clip((gi(B,((v+N*.25-[X.min(),Y.min(),Z.min()])/h).T,order=1)-.12)/.4,0,1)
b=v.astype(np.float32).tobytes()+N.astype(np.float32).tobytes()+(1-.75*ao).astype(np.float32).tobytes()+f.astype(np.uint32).tobytes()
open('public/discos/vertebra.bin','wb').write(b);json.dump(dict(v=len(v),i=int(f.size)),open('src/organos/discos.json','w'));print(len(v),len(f),v.min(0),v.max(0))
