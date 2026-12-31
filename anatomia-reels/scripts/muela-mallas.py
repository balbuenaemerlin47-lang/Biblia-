# Muela por capas (1 unidad = 1 mm; x = a lo largo de la encía, y = arriba, z = hacia la mejilla) y dientes reales (BodyParts3D 4.0, CC BY 4.0). Uso: python3 scripts/muela-mallas.py <carpeta model>
import numpy as np,json,os,sys
from skimage.measure import marching_cubes
from scipy import ndimage as nd
os.makedirs('public/muela',exist_ok=True);F=np.float32
h=.13;x=np.arange(-20,20,h,F);y=np.arange(-21,8.6,h,F);z=np.arange(-8.2,8.2,h,F);X,Y,Z=np.meshgrid(x,y,z,indexing='ij')
def sn(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*t-k*t*(1-t)
def sx(a,b,k):return -sn(-a,-b,k)
ss=lambda a,b,q:(lambda t:t*t*(3-2*t))(np.clip((q-a)/(b-a),0,1))
G=lambda u,s:np.exp(-(u/s)**2)
def surco(px,pz,pts):
    d=np.full_like(px,9.)
    for a,b in zip(pts[:-1],pts[1:]):
        a=np.array(a);b=np.array(b);e=b-a;t=np.clip(((px-a[0])*e[0]+(pz-a[1])*e[1])/(e@e),0,1);d=np.minimum(d,np.hypot(px-a[0]-e[0]*t,pz-a[1]-e[1]*t))
    return d
def cara(u,w,prem):
    if prem:
        t=4.9+1.6*np.exp(-(np.hypot(u*.9,(w-2.6))/2.2)**2.8)+1.2*np.exp(-(np.hypot(u*.9,(w+2.5))/2.1)**2.8);s=surco(u,w,[(-2.6,.1),(-1,-.1),(1,.1),(2.6,0)])
    else:
        t=np.full_like(u,4.55)
        for cx,cz,a,r in((-2.75,2.6,1.75,2.0),(.75,2.85,1.65,1.9),(3.6,1.9,1.35,1.75),(-2.55,-2.7,1.9,2.05),(1.9,-2.75,1.8,2.05)):t=t+a*np.exp(-(np.hypot(u-cx,w-cz)/r)**2.9)
        s=surco(u,w,[(-3.7,-.2),(-1.9,.15),(-.6,-.1),(.5,.1),(1.9,-.05),(3.6,.1)])
        for p in([(-.85,.0),(-1.0,1.7),(-1.05,3.4),(-1.0,5.2)],[(1.9,0),(2.3,1.5),(2.55,3.2),(2.6,5)],[(-.2,0),(-.25,-1.7),(-.2,-3.2),(-.25,-5.2)]):s=np.minimum(s,surco(u,w,p)+.10)
        for p in([(-2.75,2.7),(-1.7,.9)],[(.75,2.9),(.6,.7)],[(-2.5,-2.7),(-1.5,-.8)],[(1.9,-2.8),(1.2,-.7)]):t=t+.22*G(surco(u,w,p),.6)
        for p in([(-3.4,1.3),(-1.8,.2)],[(-3.2,-1.5),(-1.8,0)],[(2.9,-1.3),(1.9,0)],[(-1.6,1.9),(-1.0,.5)],[(1.5,1.6),(1.5,.2)]):t=t-.22*G(surco(u,w,p),.16)
    return t-.85*G(s,.42)-.55*G(s,.16)
def diente(cx,sx_,sz,prem):
    u=(X-cx)/sx_;w=Z/sz;v=Y
    k=ss(-1.5,3.2,v);kt=ss(4.0,7.4,v);a=4.35+1.15*k-.75*kt;b=3.95+1.25*k-.95*kt
    r=(np.abs(u/a)**2.7+np.abs(w/b)**2.7)**(1/2.7);lado=(r-1)*4.3
    # surcos que bajan por el costado
    if not prem:lado=lado+.45*(G(u+1.0,.55)*(w>0)+G(u-2.6,.5)*(w>0)*.8+G(u+.25,.6)*(w<0))*ss(1.5,5.,v)
    t=cara(u,w,prem);co=sx(sx(lado,(v-t)*.78,1.5),-v-2.6,.6)
    R=[];P=[]
    ej=[(0,.0,1.)] if prem else [(-2.55,-.12,1.),(2.45,.16,.94)]
    for rx,cu,lg in ej:
        L=15.5*lg;q=np.clip(-(v)/L,-.2,1.2);ax=rx+cu*0+ (np.sign(rx) if rx else 0)*.9*np.sin(np.clip(q,0,1)*2.6)*.6+1.1*np.clip(q,0,1)**2.2
        ra=np.maximum((2.35 if not prem else 3.2)*(1-.74*np.clip(q,0,1)**1.35),.2);rb=np.maximum(3.75*(1-.70*np.clip(q,0,1)**1.4),.2)
        R.append(sx((np.hypot((u-ax)/ra,w/rb)-1)*np.minimum(ra,2.2)*.9,-v-L,.9))
        rc=.50-.30*np.clip(q,0,1);P.append(np.maximum(np.hypot(u-ax,w*.16)-rc,np.maximum(-v-L-.6,v-1.5)))
    ra=R[0] if len(R)==1 else sn(R[0],R[1],.5)
    if not prem:tr=sx((np.hypot(u/4.6,w/4.0)-1)*4,np.maximum(v-1,-v-3.2),.8);ra=sn(ra,tr,.7)
    D=sn(co,np.maximum(ra,v-1.6),1.3 if prem else .5)
    # cámara de la pulpa con cuernos hacia cada cúspide
    vv=v-.75+.055*u*u*(v<.75)-.10*np.minimum(u*u,6)*(v>=.75)*.6;c=(np.abs(u/2.75)**2.5+np.abs(vv/1.05)**2.5+np.abs(w/2.3)**2.5)**(1/2.5)
    pu=(c-1)*1.15 if not prem else (np.sqrt((u/1.0)**2+((v-.4)/2.)**2+(w/1.6)**2)-1)*1.
    for hx,hz in([(-1.95,1.5),(.55,1.6),(2.2,1.2),(-1.95,-1.4),(1.6,-1.4)] if not prem else [(0,1.2)]):
        q=np.clip((v-1.)/2.1,0,1);pu=sn(pu,np.maximum(np.hypot(u-hx*(1+.12*q),w-hz*(1+.1*q))-(.62-.44*q),np.maximum(v-2.95,.6-v)),.35)
    for p in P:pu=sn(pu,p,.45)
    return D*min(sx_,sz,1),pu
T=[(0,1,1,0),(11.35,.96,.98,0),(-9.55,.70,.80,1),(-16.6,.68,.78,1)]
D=np.full_like(X,99.);PU=np.full_like(X,99.)
for q in T:
    d,p=diente(*q);D=np.minimum(D,d);PU=np.minimum(PU,p)
edt=lambda m:(nd.distance_transform_edt(~m)-nd.distance_transform_edt(m)).astype(F)*h
E=nd.gaussian_filter(edt(D<0),1.0)           # distancia real al diente
gro=1.30*ss(-.6,2.2,Y)+1.05*ss(4.3,6.4,Y)
DE=nd.gaussian_filter(edt((E+gro)<0),1.0);DE=np.maximum(DE,E+.03)   # dentina: el esmalte se adelgaza hacia el cuello
PU=np.maximum(PU,DE+.5)
# encía: sube entre diente y diente, con el borde pegado al cuello
ent=np.zeros_like(X)
for c in(5.72,-6.15,-13.1,17.):ent=np.maximum(ent,G(X-c,1.75))
top=.15+2.3*ent*G(Z,3.6)+.25*ent
an=6.1+.10*np.clip(-Y,0,20)
bl=sx(np.abs(Z)-an,Y-(-1.4+1.6*ent*G(Z,4)),2.6)
man=sx(E-1.05,Y-top,.9);EN=sn(bl,man,1.5)
R=np.random.default_rng(4).random((48,48,48)).astype(F);ru=lambda f:nd.map_coordinates(R,np.stack([X*f%48,Y*f%48,Z*f%48]),order=1,mode='grid-wrap')
EN2=nd.gaussian_filter(EN+.10*(ru(1.1)-.5),.8)
org=np.array([x[0],y[0],z[0]]);gi=nd.map_coordinates
OC=nd.gaussian_filter(((E<0)|(EN<0)).astype(F),5)
def sale(S,n):
    v,f,_,_=marching_cubes(S,0,spacing=(h,)*3);c=(v/h).T;g=np.gradient(nd.gaussian_filter(S,.8));N=np.stack([gi(q,c,order=1) for q in g],-1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    a=v[f];s=np.einsum('ij,ij->i',np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),N[f[:,0]]);f=f[:,::-1] if (s<0).mean()>.5 else f
    ao=np.clip((gi(OC,c+(N*.45/h).T,order=1)-.30)/.55,0,1);v=v+org
    open(f'public/muela/{n}.bin','wb').write(v.astype(F).tobytes()+N.astype(F).tobytes()+(1-.8*ao).astype(F).tobytes()+f.astype(np.uint32).tobytes());print(n,len(v),len(f));return dict(v=len(v),i=int(f.size))
M={}
vis=np.where(Y<-3.2,np.maximum(E,-(Y+3.2)),E)
M['dientes']=sale(E,'dientes');M['encia']=sale(np.maximum(EN2,-(E+.14)),'encia')
# volumen para el corte: diente, dentina, pulpa, encía
s=.165;gx=np.arange(-14,14,s);gy=np.arange(-20.8,8.4,s);gz=np.arange(-7.6,7.6,s);Q=np.stack(np.meshgrid(gx,gy,gz,indexing='ij'));c=((Q.reshape(3,-1)-org[:,None])/h)
V=np.stack([gi(q,c,order=1) for q in(E,DE,np.clip(PU,-3,6),EN2)],-1).reshape(len(gx),len(gy),len(gz),4).transpose(2,1,0,3).astype(np.float16);open('public/muela/vol.bin','wb').write(V.tobytes());M['vol']=dict(n=[len(gx),len(gy),len(gz)],o=[-14,-20.8,-7.6],s=s);print('vol',V.shape,V.nbytes/1e6)
# tubitos de la dentina en el plano del corte: líneas que siguen el camino de la pulpa al esmalte
k0=int(round((1.3-z[0])/h));res=1536;ax=np.linspace(-6.4,6.4,res);ay=np.linspace(-6.4,6.4,res);AX,AY=np.meshgrid(ax,ay);
f2=nd.gaussian_filter(np.clip(PU,-3,9)[:,:,k0]-.8*DE[:,:,k0],3);gX,gY=np.gradient(f2);co_=lambda a,b:[(a-x[0])/h,(b-y[0])/h];n=np.random.default_rng(1).random((res,res)).astype(F);n=nd.gaussian_filter(n,1.1);px=12.8/(res-1);ac=n.copy();cn=1
for sg in(1,-1):
    a,b=AX.copy(),AY.copy()
    for i in range(46):
        u=gi(gX,co_(a,b),order=1,mode='nearest');w=gi(gY,co_(a,b),order=1,mode='nearest');l=np.hypot(u,w)+1e-6;a+=sg*u/l*px*1.6;b+=sg*w/l*px*1.6;ac+=gi(n,[(b+6.4)/px,(a+6.4)/px],order=1,mode='nearest');cn+=1
ac/=cn;ac=(ac-nd.gaussian_filter(ac,14));ac=np.clip(.5+ac/ac.std()*.19,0,1)
from PIL import Image
Image.fromarray((ac*255).astype(np.uint8)).save('public/muela/tubos.png')
im=np.zeros((len(y),len(x),3),np.uint8);e,d,p,g=[q[:,:,k0].T for q in(E,DE,PU,EN2)];im[g<0]=(190,90,90);im[e<0]=(235,240,245);im[d<0]=(225,195,130);im[p<0]=(210,50,50);Image.fromarray(im[::-1]).resize((len(x)*3,len(y)*3)).save(sys.argv[2])
if len(sys.argv)>1:
    import trimesh
    A=json.load(open(sys.argv[1]+'/atlas.json'));import gzip;ch={}
    def parte(p):
        c=p['chunk'];b=ch.setdefault(c,gzip.open(f"{sys.argv[1]}/{A['chunks'][c]['gzip']}").read());return np.frombuffer(b,F,p['vertexCount']*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3).astype(int)
    L=[]
    for p in A['parts']:
        if p['name'].endswith(' tooth') or p['name']=='Mandible':
            v,t=parte(p);m=trimesh.Trimesh(v*10,t,process=False);m.merge_vertices(merge_norm=True,merge_tex=True)
            if 'Left lower first secondary molar' in p['name'] or p['name']=='Mandible' or 'Left lower second secondary molar' in p['name']:print(p['name'],m.bounds.round(3).tolist())
            if p['name']=='Mandible':
                for q in(.2,.35,.5,.65,.8,.95):
                    w=m.vertices;i=w[:,1]>np.quantile(w[:,1],q)-.02;j=i&(w[:,1]<np.quantile(w[:,1],q)+.02)&(w[:,0]>0);print('  ',w[j].mean(0).round(3),w[j].min(0).round(3),w[j].max(0).round(3))
                continue
            m=m.subdivide().subdivide();trimesh.smoothing.filter_taubin(m,iterations=10);L.append((m,1. if 'Left lower first secondary molar' in p['name'] else 0.))
    m=trimesh.util.concatenate([q[0] for q in L]);P=np.asarray(m.vertices);N=np.asarray(m.vertex_normals);a=np.concatenate([np.full(len(q[0].vertices),q[1]) for q in L]);f=np.asarray(m.faces)
    open('public/muela/boca.bin','wb').write(P.astype(F).tobytes()+N.astype(F).tobytes()+a.astype(F).tobytes()+f.astype(np.uint32).tobytes());M['boca']=dict(v=len(P),i=int(f.size));print('boca',len(P))
json.dump(M,open('src/organos/muela.json','w'))
