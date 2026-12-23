# Lámina 3D en corte (relieve) del abdomen a partir de los órganos reales: placa con carnes + canal por donde pasan la grasa y la bilis.
# Uso: python3 scripts/lamina-grasa.py  ->  public/organos/lamina-{a,b}.bin y src/organos/lamina.json
import sys,json,numpy as np,cv2
from importlib import import_module
from shapely.geometry import LineString,Polygon,box
from shapely.ops import unary_union
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter as G
sys.path.insert(0,'scripts');cp=import_module('cortes-planos')
def curva(P,n=300):
    P=np.array(P,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];return CubicSpline(t,P)(np.linspace(0,t[-1],n))
E=cp.corte('estomago',.55);H=cp.corte('higado',.55);PI=cp.corte('piel',.3);PU=cp.corte('pulmones',.45);CO=cp.corte('corazon',.35).buffer(.12).buffer(-.12)
PA=unary_union([cp.corte('pancreas',.35),cp.corte('pancreas',.2)]).buffer(.05).buffer(-.03)
DU=curva([[-.05,11.45],[-.27,11.5],[-.45,11.49],[-.6,11.33],[-.64,11.08],[-.58,10.84],[-.38,10.73],[-.12,10.75],[.12,10.92],[.36,10.86],[.6,10.8],[.82,10.72]],9000)
CAN=unary_union([E.buffer(-.05),LineString(DU[::30]).buffer(.105)]).buffer(.05).buffer(-.05)      # luz del tubo digestivo
WC=.052
DUCT=curva([[-.08,11.78],[-.13,11.62],[-.14,11.42],[-.19,11.24],[-.32,11.12],[-.45,11.06],[-.56,11.04]],6000)
arcL=lambda P:np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
TRONCO=curva([[-.08,11.78],[-.07,11.86],[-.08,11.94]],400);RAM=[(TRONCO,-0.0)];sT=-arcL(TRONCO)[-1]
def rama(P,s,n=600):
    c=curva(P,n);RAM.append((c,s));return c,s-arcL(c)
D1,q1=rama([[-.08,11.94],[-.2,12.02],[-.38,12.06],[-.58,12.14],[-.78,12.12]],sT);I1,q2=rama([[-.08,11.94],[.03,12.03],[.14,12.12],[.27,12.24],[.44,12.33]],sT)
for c,q,i,P in((D1,q1,200,[[-.09,.12],[-.13,.27]]),(D1,q1,330,[[-.12,-.09],[-.26,-.2],[-.36,-.36]]),(D1,q1,440,[[-.06,.13],[-.04,.24]]),(I1,q2,230,[[.0,.12],[.03,.25]]),(I1,q2,380,[[-.02,.1],[.02,.2]])):rama([c[i]]+[c[i]+np.array(v) for v in P],q[i])
RAM=[(c,s,.024-.011*np.clip(-(s-arcL(c))/1.0,0,1)) for c,s in RAM]
PAN=curva([[.24,11.27],[.1,11.23],[-.06,11.12],[-.2,11.0],[-.34,10.965],[-.46,10.985],[-.56,11.01]],6000)
print('conducto dentro del páncreas',round(LineString(PAN[::60]).intersection(PA).length/LineString(PAN[::60]).length,2),'ramas en hígado',[round(LineString(c[::20]).intersection(H).length/LineString(c[::20]).length,2) for c,_,_ in RAM])
BIL=unary_union([LineString(DUCT[::30]).buffer(.028),LineString(PAN[::30]).buffer(.017)]+[LineString(c[i:i+61:20]).buffer(w[i]) for c,_,w in RAM for i in range(0,len(c)-20,40)]);WB=.015
TP=np.r_[DUCT,PAN]+0;TS=np.r_[arcL(DUCT),10+arcL(PAN)]
for c,s,_ in RAM:TP=np.r_[TP,c];TS=np.r_[TS,s-arcL(c)]
# asas del intestino delgado: un solo tubo continuo que sigue al duodeno
A=[[.82,10.72],[.98,10.55]]
for i,y in enumerate(np.linspace(10.42,9.0,7)):
    xs=np.linspace(.78,-.78,7) if i%2==0 else np.linspace(-.78,.78,7);A+=[[x,y+.055*np.sin(j*2.4+i*1.7)] for j,x in enumerate(xs)]
ASA=curva(A,1600);COL=[curva([[-1.12,11.0],[-1.16,10.6],[-1.13,10.1],[-1.15,9.6],[-1.0,9.2]]),curva([[1.15,11.1],[1.2,10.6],[1.16,10.0],[1.17,9.5],[.95,8.95],[.5,8.72]])]
def lamina(nom,x0,x1,y0,y1,px,CA0=None):
    W,Hh=int((x1-x0)/px)+1,int((y1-y0)/px)+1;xx,yy=np.meshgrid(x0+np.arange(W)*px,y1-np.arange(Hh)*px)
    def ras(g):
        m=np.zeros((Hh,W),np.uint8)
        for p in getattr(g,'geoms',[g]):
            if p.is_empty:continue
            f=lambda q:np.round((np.array(q.coords)-[x0,y1])*[1,-1]/px*16).astype(np.int32);cv2.fillPoly(m,[f(p.exterior)],1,shift=4)
            for h in p.interiors:cv2.fillPoly(m,[f(h)],0,shift=4)
        return m
    def sd(g):  # >0 adentro, con margen fuera de la imagen
        m=ras(g);M=int(.4/px);b=cv2.copyMakeBorder(m,M,M,M,M,cv2.BORDER_REPLICATE);d=cv2.distanceTransform(b,2,5)-cv2.distanceTransform(1-b,2,5);return G(d[M:-M,M:-M].astype(float),.8)*px
    rng=np.random.default_rng(3)
    def ru(esc,sem):  # ruido suave en coordenadas del cuerpo
        r=np.random.default_rng(sem).standard_normal((256,256));u=((xx/esc)%256).astype(np.float32);v=((yy/esc)%256).astype(np.float32);return cv2.remap(cv2.copyMakeBorder(r.astype(np.float32),2,2,2,2,cv2.BORDER_WRAP),u+2,v+2,cv2.INTER_CUBIC)
    hexa=lambda s:np.array([int(s[i:i+2],16)/255 for i in (1,3,5)])
    z=np.zeros((Hh,W));C=np.ones((Hh,W,3))*hexa('#e9b698')
    def pon(k,col,al=None):
        k=np.clip(k,0,1)[...,None];c=hexa(col) if isinstance(col,str) else col;C[:]=C*(1-k)+c*k
    s1=lambda x,a,b:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
    n1,n2,n3=ru(.05,1),ru(.02,2),ru(.11,4)
    # pared del cuerpo: piel, grasa, músculo y cavidad
    p=sd(PI);pon(s1(p,.028,.036),'#f3d9a4');C*=(1-.05*np.clip(n2,-1,1)*s1(p,.03,.04))[...,None];pon(s1(p,.105,.115),'#c9655a');pon(s1(p,.115,.12)*(.5+.5*np.sin(yy*150+3*n1))*.3,'#e59a88');pon(s1(p,.19,.2),'#f0c7b0')
    cav=s1(p,.205,.27);z+=-.02*s1(p,.03,.06)-.16*cav;pon(cav,'#a8504c');C*=(1+.05*n3*cav)[...,None]
    def loma(g,alt,an,col,tex=0,lim=None,oscuro=.55):  # órgano entero, abombado
        d=sd(g);k=s1(d,-px,px);q=np.clip(d/an,0,1);b=alt*np.sqrt(1-(1-q)**2)
        z[:]=z*(1-k)+(b+tex*q)*k;C[:]=C*(1-.35*np.exp(-np.clip(-d,0,1)/.03)*(1-k))[...,None];pon(k,col);C[:]*=(1-(1-oscuro)*(1-s1(q,0,.35))*k)[...,None];return d,k,q
    d,k,q=loma(PU,.06,.12,'#dd8f8c',.005*n2);pon(k*s1(np.abs(ru(.16,8)),.1,0)*.35,'#b04a52')
    d,k,q=loma(CO,.16,.3,'#a83a34');pon(k*s1(np.abs(ru(.2,5)),.09,0)*.4,'#7c1f24')
    hb=H.buffer(.035).difference(H).intersection(box(-2,11.75,2,14));loma(hb,.03,.02,'#b8483f')     # diafragma
    for c in COL:
        t=np.linspace(0,1,len(c));L=LineString(c);d,k,q=loma(L.buffer(.165),.13,.15,'#cf8272');h=np.sin(yy*21+xx*2+.5*n3);z-=.035*k*np.exp(-(h/.28)**2)*q;C*=(1-.25*k*np.exp(-(h/.22)**2))[...,None]
    # asas: distancia a la línea central por tramos para que cada vuelta se vea
    d0=np.full((Hh,W),9.);ar=np.zeros((Hh,W))
    if y0<10.7:
        from scipy.spatial import cKDTree
        vv=s1(yy,10.72,10.45);t=cKDTree(ASA);D,i=t.query(np.c_[(xx+.11*ru(.42,31)*vv).ravel(),(yy+.10*ru(.33,32)*vv).ravel()]);d0=D.reshape(Hh,W);ar=np.r_[0,np.cumsum(np.hypot(*np.diff(ASA,axis=0).T))][i].reshape(Hh,W)
    R=.118;k=s1(R-d0,-px,px);b=.13*np.sqrt(np.clip(1-(d0/R)**2,0,1));f=np.sin(ar*46+1.2*n1)
    C*=(1-.4*np.exp(-np.clip(d0-R,0,1)/.03)*(1-k))[...,None];z=z*(1-k)+(b+.006*f*np.clip(b/.13,0,1)-.01)*k;pon(k,'#e79a86');C*=(1-.5*(1-s1(R-d0,0,.045))*k)[...,None];pon(k*s1(np.abs(ru(.07,9)),.06,0)*.25,'#b8423f')
    d,k,q=loma(PA,.09,.07,'#e9c07a');lob=np.abs(ru(.033,12));z+=k*.02*np.clip(lob,0,1.2)*q;C*=(1-.28*k*np.exp(-lob/.12))[...,None]
    d,k,q=loma(H,.17,.2,'#8a3b2a',.004*n1);pon(k*np.clip(n3*.3+.2,0,.45),'#a4513a');lo=np.abs(ru(.026,14));C*=(1-.10*k*np.exp(-lo/.15))[...,None]
    # canal en corte: pared con capas y hueco cóncavo con pliegues
    def hueco(g,w,prof,an,pli,rosa='#f2b3a2',fondo='#c65a55'):
        d=sd(g);o=-d;pared=s1(o,-px,0)*s1(w-o,-px,px);den=s1(d,-px,px)
        C[:]=C*(1-.45*np.exp(-np.clip(o-w,0,1)/.025)*(o>w))[...,None]
        u=np.clip(o/w,0,1);zp=.07+.03*np.sqrt(np.clip(1-(2*u-1)**2,0,1));z[:]=z*(1-pared)+zp*pared
        pon(pared,rosa);pon(pared*s1(u,.42,.5)*s1(1-u,.18,.25),'#d9695f');pon(pared*s1(u,.86,.95),'#a33e3b')
        q=np.clip(d/an,0,1);zf=.06-prof*np.sqrt(np.clip(1-(1-q)**2,0,1));z[:]=z*(1-den)+(zf+pli*q)*den;pon(den,fondo);C[:]=C*(1-.38*den*(1-np.abs(2*q-1))*0-.0)[...,None]
        C[:]=C*(1-.30*den*s1(q,.1,1))[...,None];return d,zf,q
    dc=sd(CAN);est=ras(E.buffer(.02));est=G(est.astype(float),.03/px)
    ru1=np.abs(np.sin((yy*.9-xx*.75)*26+2.2*ru(.16,21)+.8*n1));N=len(DU);
    from scipy.spatial import cKDTree
    D,i=cKDTree(DU).query(np.c_[xx.ravel(),yy.ravel()]);sl=np.r_[0,np.cumsum(np.hypot(*np.diff(DU,axis=0).T))][i].reshape(Hh,W);ru2=np.abs(np.sin(sl*44+.9*n1))
    pl=est*.028*ru1**.7+(1-est)*.02*ru2**.6
    db=sd(BIL);fuera=ras(CAN.buffer(WC+.004)).astype(bool)
    D,i=cKDTree(TP).query(np.c_[xx.ravel(),yy.ravel()]);arc=TS[i].reshape(Hh,W);pq=(arc>9)[...,None]
    zb,Cb=z.copy(),C.copy();_,zfb,qb=hueco(BIL,WB,.045,.026,0,np.where(pq,hexa('#f3dfae'),hexa('#dfc46a')),np.where(pq,hexa('#94604a'),hexa('#6f7a1e')));ms=s1(-G(dc,.004/px),WC+.001,WC+.012);z=z*ms+zb*(1-ms);C=C*ms[...,None]+Cb*(1-ms[...,None])
    d,zfa,q=hueco(CAN,WC,.2,.17,pl);den=s1(d,-px,px);pon(den*(est*ru1**1.5+(1-est)*ru2**1.5)*.45*s1(q,0,.3),'#f0a294')
    # papila: la bilis entra por un hueco de la pared
    pa=np.exp(-((xx+.475)**2+(yy-11.055)**2)/.03**2*1.4);z-=.07*pa*(1-den);pon(pa*1.3*(1-den),'#7d8420')
    z=G(z,.7);gy,gx=np.gradient(z,px);n=np.dstack([-gx,gy,np.ones_like(z)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    ao=np.clip(1-3.2*(G(z,.035/px)-z)-1.4*(G(z,.012/px)-z),.35,1.12);C[:]=np.clip(C*ao[...,None],0,1)
    lin=np.where(C<=.04045,C/12.92,((C+.055)/1.055)**2.4)
    idx=np.arange(W*Hh).reshape(Hh,W);a,b,c,e=idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[:-1,1:].ravel(),idx[1:,1:].ravel();tri=np.r_[np.c_[a,b,c],np.c_[c,b,e]]
    sil=sd(PI);viv=np.minimum(sil.ravel()[tri].min(1),1)>-px;tri=tri[viv];us=np.unique(tri);mp=np.zeros(W*Hh,np.int64);mp[us]=np.arange(len(us))
    P=np.c_[xx.ravel(),yy.ravel(),z.ravel()][us]
    # malla del canal: s = avance desde la entrada del estómago, d = distancia a la pared, piso
    def canal(m,dd,ini,zz,arc=None):
        id2=-np.ones(W*Hh,int);k=np.flatnonzero(m);id2[k]=np.arange(len(k));I=[];J=[];V=[]
        for (dy,dx) in ((0,1),(1,0),(1,1),(1,-1),(1,2),(2,1),(1,-2),(2,-1)):
            A_=idx[:Hh-dy,max(0,-dx):W-max(0,dx)].ravel();B_=(idx[dy:,max(0,dx):W-max(0,-dx) or None])[:Hh-dy].ravel();o=(id2[A_]>=0)&(id2[B_]>=0);I.append(id2[A_[o]]);J.append(id2[B_[o]]);V.append(np.full(o.sum(),np.hypot(dx,dy)*px))
        M=coo_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),(len(k),len(k))).tocsr()
        pt=np.c_[xx.ravel()[k],yy.ravel()[k]];src=0 if ini is None else int(np.argmin(np.hypot(*(pt-ini).T)));S=ini2[k] if (ini2:=(None if arc is None else arc.ravel())) is not None else np.zeros(len(k)) if CA0 is not None else dijkstra(M,False,src);S[~np.isfinite(S)]=99
        qd=np.stack([idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[:-1,1:].ravel(),idx[1:,1:].ravel()],1);qd=id2[qd[(id2[qd]>=0).all(1)]]
        return np.c_[pt,zz.ravel()[k],S,G(dd,.012/px).ravel()[k]+2.5*px].astype(np.float32),np.r_[qd[:,[0,1,2]],qd[:,[2,1,3]]].astype(np.uint32)
    
    CA=canal(d>-2.5*px,d,[.62,12.2] if y1>12.3 else [-.12,11.47],zfa);CB=canal((db>-2.5*px)&~(fuera&(np.hypot(xx+.475,yy-11.055)>.075)),db,None,zfb,arc)
    pc=CA[0];arcD=np.r_[0,np.cumsum(np.hypot(*np.diff(DU,axis=0).T))]
    if CA0 is None:
        s0=float(pc[np.argmin(np.hypot(pc[:,0]+.12,pc[:,1]-11.47)),3])-float(arcD[np.argmin(np.hypot(DU[:,0]+.12,DU[:,1]-11.47))]);w=1-s1(pc[:,0],-.2,-.04);w[pc[:,1]<11.15]=1;pc[:,3]=pc[:,3]*(1-w)+(arcD[cKDTree(DU).query(pc[:,:2])[1]]+s0)*w
    else:
        from scipy.interpolate import LinearNDInterpolator as LI,NearestNDInterpolator as NI
        o=(CA0[:,0]>x0-.05)&(CA0[:,0]<x1+.05)&(CA0[:,1]>y0-.05)&(CA0[:,1]<y1+.05);v=LI(CA0[o,:2],CA0[o,3])(pc[:,:2]);m=np.isnan(v);v[m]=NI(CA0[o,:2],CA0[o,3])(pc[m,:2]);pc[:,3]=v
    bl=[P.astype(np.float32),np.round(n.reshape(-1,3)[us]*32767).astype(np.int16),np.round(lin.reshape(-1,3)[us]*255).astype(np.uint8),mp[tri].astype(np.uint32),np.where(d0<R,ar,-1).ravel()[us].astype(np.float32),*CA,*CB];of=[];q=b''
    for x in bl:
        q+=b'\0'*(-len(q)%4);of.append([len(q),int(x.size)]);q+=x.tobytes()
    open(f'public/organos/lamina-{nom}.bin','wb').write(q);print(nom,W,Hh,'tri',len(tri),'MB',round(len(q)/1e6,1),'s max',CA[0][:,3][CA[0][:,3]<99].max());return of,CA[0]
if __name__=='__main__':
    M={};M['a'],CA=lamina('a',-1.9,1.9,8.5,13.7,.0055)
    M['b'],_=lamina('b',-1.12,.40,10.12,12.55,.0022,CA)
    s=CA[:,3];ej=[]
    for a in np.arange(.03,s[s<99].max()-.03,.05):
        o=np.abs(s-a)<.03
        if o.sum()>5:ej.append([round(float(v),4) for v in (*CA[o,:2].mean(0),CA[o,4].max(),a)])
    M['eje']=ej;M['ducto']=[[round(float(v),4) for v in p] for p in DUCT[::240]];M['pan']=[[round(float(v),4) for v in p] for p in PAN[::200]]
    from scipy.spatial import cKDTree
    from shapely.geometry import Point
    g=np.random.default_rng(7);o=TS<=0;T,S=TP[o],TS[o];K=cKDTree(T);N=[]
    while len(N)<260:
        p=g.uniform([-1.0,11.3],[.7,12.5]);dd,i=K.query(p)
        if .03<dd<.2 and H.buffer(-.05).contains(Point(p)):N.append([round(float(v),4) for v in (*p,*T[i],S[i])])
    M['nace']=N;M['asa']=[[round(float(v),4) for v in p] for p in ASA[::8]]
    json.dump(M,open('src/organos/lamina.json','w'))
