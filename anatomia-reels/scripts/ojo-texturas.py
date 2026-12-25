# Texturas del ojo: iris (polar), retina (acimutal centrada en la fóvea), esclera y paisaje. Uso: python3 scripts/ojo-texturas.py [iris retina esclera paisaje]
import sys,numpy as np,cv2
O='public/ojo/';R=np.random.default_rng(7);que=sys.argv[1:] or ['iris','retina','esclera','paisaje']
rgb=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],np.float32)/255
def ruido(h,w,fy,fx,oct=5,per=True,s=0,ga=.5):   # ruido suave (periódico en x)
    r=np.random.default_rng(s);o=np.zeros((h,w),np.float32);a=1;t=0
    for _ in range(oct):
        ny,nx=max(2,int(fy)),max(2,int(fx));g=r.random((ny+3,nx),dtype=np.float32);g=np.concatenate([g[:,-1:],g,g[:,:2]],1) if per else r.random((ny+3,nx+3),dtype=np.float32)
        my,mx=np.meshgrid(np.linspace(1,ny+1,h,dtype=np.float32),1+np.arange(w,dtype=np.float32)*nx/w,indexing='ij');o+=a*cv2.remap(g,mx,my,cv2.INTER_CUBIC);t+=a;a*=ga;fy*=2;fx*=2
    return o/t
mez=lambda a,b,k:a*(1-k[...,None])+b*k[...,None]
st=lambda x,a,b:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
gua=lambda n,C,q=95:cv2.imwrite(O+n,(np.clip(C,0,1)[...,::-1]*255+R.random(C.shape[:2])[...,None]-.5).clip(0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q])
if 'iris' in que:  # x = ángulo, y = 0 pupila .. 1 limbo
    H,W=768,4096;v=np.linspace(0,1,H,dtype=np.float32)[:,None]*np.ones((1,W),np.float32)
    ond=(ruido(H,W,5,26,3,s=1)-.5)*70;yy,xx=np.meshgrid(np.arange(H,dtype=np.float32),np.arange(W,dtype=np.float32),indexing='ij')
    f1=ruido(H,W,3,240,3,s=2);f2=ruido(H,W,4,560,2,s=3);war=lambda f:cv2.remap(f,(xx+ond)%(W-1),yy,cv2.INTER_LINEAR);f=np.abs(war(f1)-.5)*2;g=np.abs(war(f2)-.5)*2
    fib=np.clip(1-1.7*f,0,1)**1.2*.65+np.clip(1-1.8*g,0,1)*.4;cr=.6*st(war(ruido(H,W,5,120,2,s=5)),.62,.8)*st(v,.18,.34)*(1-st(v,.62,.8));col=.27+.05*(ruido(H,W,2,30,3,s=6)-.5)*2;zz=np.exp(-((v-col)/.035)**2)
    h=np.clip(fib*(1-.8*cr)+.45*zz-.1,0,1.3)
    C=mez(rgb('#06202c')*np.ones((H,W,3),np.float32),rgb('#2b8fa6'),np.clip(h*1.05,0,1));C=mez(C,rgb('#a9e4e2'),np.clip(h-.62,0,1)*1.3)
    o=(1-st(v,.20,.46+.12*(ruido(H,W,2,60,3,s=8)-.5)*2));C=mez(C,np.clip(h[...,None]*1.15,.12,1.1)*rgb('#e08a24'),.92*o);C=mez(C,rgb('#041018'),.93*st(v,.84,.99));C=mez(C,rgb('#120804'),.9*(1-st(v,.0,.06)));C=mez(C,rgb('#03121a'),.55*cr)
    gua('iris.jpg',C);gua('iris-h.jpg',np.repeat(cv2.GaussianBlur(h/1.3,(0,0),1.2)[...,None],3,2))
def arbol(L,p,ang,w,largo,niv,r,curva=0,ev=None,gap=.55,den=1.):
    p=np.array(p,float);n=int(largo/6)
    for i in range(n):
        ang+=r.normal(0,.075)+curva
        if ev is not None:ang+=ev(p,ang)
        q=p+6*np.array([np.cos(ang),np.sin(ang)]);w2=w*(1-.55*i/n);L.append((p.copy(),q.copy(),w2,niv));p=q
        if niv<(5 if den==1 else 4) and i>(3 if den==1 else 7) and r.random()<(.075+.02*niv)*den:
            s=r.choice([-1,1]);arbol(L,p,ang+s*r.uniform(gap,1.15),w2*r.uniform(.45,.7),(largo*(1-i/n))*r.uniform(.45,.85)+30,niv+1,r,0,ev,gap,den)
def pinta(N,L,Z=1.):
    m=np.zeros((N,N),np.float32)
    for w0 in sorted({round(l[2],1) for l in L}):
        a=np.zeros((N,N),np.uint8)
        for p,q,w,_ in L:
            if round(w,1)==w0:cv2.line(a,tuple((p*16*Z).astype(int)),tuple((q*16*Z).astype(int)),int(255*min(1,.45+w/4)),max(1,int(round(w*Z))),cv2.LINE_AA,4)
        m=np.maximum(m,a/255)
    return m
if 'retina' in que:  # radio = ángulo; borde = 150 grados; disco a +22 grados en x
    Z=1.6;N0=2560;c=N0/2;px=c/150;disco=np.array([c+22*px,c-2*px]);N=int(N0*Z);yy,xx=np.mgrid[:N,:N].astype(np.float32)/Z;an=np.hypot(xx-c,yy-c)/px;dd=np.hypot((xx-disco[0])/.92,yy-disco[1])/px;te=np.arctan2(yy-disco[1],xx-disco[0])
    es=ruido(N,N,2,2,1,False,s=70);ang_=((te/(2*np.pi)+.5)*4095).astype(np.float32);es=cv2.remap(ruido(8,4096,2,420,3,s=71),ang_,np.zeros_like(ang_)+3,cv2.INTER_LINEAR)
    n=ruido(N,N,14,14,6,False,s=11);n2=ruido(N,N,90,90,3,False,s=12)
    C=mez(rgb('#7e1f0c')*np.ones((N,N,3),np.float32),rgb('#e2703a'),np.clip(.18+.75*n+.25*(n2-.5),0,1));cor=np.clip(1-np.abs(ruido(N,N,40,40,3,False,s=14)-.5)*9,0,1);C=mez(C,rgb('#c2401c'),.35*cor)
    C=mez(C,rgb('#4c1006'),.62*np.exp(-(an/6.5)**2));C=mez(C,rgb('#ffb070'),.28*np.exp(-((an-9)/3.5)**2))
    H=.5+.12*(n2-.5);C=C*(1+.55*(es-.5)*np.exp(-((dd-4.5)/9)**2))[...,None]
    VA=np.zeros((N,N),np.float32)
    for ti,(co,al,w0) in enumerate((('#5a0410',.9,1.),('#b51a12',.85,.78))):
        L=[]
        for sy in(-1,1):
            for a0,w,la in((2.05,9.5,1500),(1.0,8,1350)):
                def ev(p,a,sy=sy):   # rodea la mácula sin cruzarla
                    r=p-np.array([c,c]);d=np.hypot(*r)/px;return .0 if d>17 else .10*np.sign(np.cos(a)*r[1]-np.sin(a)*r[0])
                rr=np.random.default_rng(ti*100+int(a0*10)+(sy>0)*7+3);arbol(L,disco+np.array([-6+10*ti,sy*(3+6*ti)])+R.normal(0,3,2),sy*a0+ti*.13*sy,w*w0*1.15,la,1,rr,.0042*sy*(1 if a0>1.5 else -.35),ev,den=.42)
        for a0 in(.1,3.3):arbol(L,disco+R.normal(0,8,2),a0,2.6*w0,700 if a0<1 else 90,2,np.random.default_rng(int(a0*99)+50+ti),den=.4)
        m=pinta(N,L,Z);C=C*(1-.35*cv2.GaussianBlur(m,(0,0),7*Z)[...,None]);C=mez(C,rgb(co),al*m);luz=cv2.GaussianBlur(m,(0,0),1.1*Z)**3;C=mez(C,rgb('#ff8a6a'),.3*luz*(m>.9)*ti);H=np.maximum(H,.5+.5*cv2.GaussianBlur(m,(0,0),1.6*Z))
        VA=np.maximum(VA,m)
    b=1-st(dd,3.9,4.7);bor=np.exp(-((dd-4.7)/.5)**2);D=mez(rgb('#e8925a')*np.ones((N,N,3),np.float32),rgb('#ffe9bc'),1-st(dd,.5,2.9));D=D*(.86+.3*es)[...,None]*(1-.16*np.exp(-((dd-1.7)/.35)**2))[...,None];ve=np.clip((C[...,0]-C[...,1])*1.1-.12,0,1)*0
    m2=VA*(.55+.45*st(dd,.6,2.0));D=mez(D,C,np.clip(m2*1.2,0,.9));C=mez(C,D,b);C=mez(C,rgb('#5a1a08'),.4*bor*(1-b));H=H*(1-b)+(.5+.35*st(dd,0,4))*b
    gua('retina.jpg',C,92);gua('retina-h.jpg',np.repeat(H[...,None],3,2))
if 'esclera' in que:  # radio = ángulo desde la córnea (0..170 grados)
    N=2048;c=N/2;px=c/170;yy,xx=np.mgrid[:N,:N].astype(np.float32);an=np.hypot(xx-c,yy-c)/px;n=ruido(N,N,10,10,5,False,s=21)
    C=mez(rgb('#d9c8bc')*np.ones((N,N,3),np.float32),rgb('#fbf6f0'),np.clip(.3+.9*n,0,1));C=mez(C,rgb('#d98a74'),.35*st(an,60,120));C=mez(C,rgb('#8fa4ac'),.55*np.exp(-((an-31)/3.5)**2));L=[]
    for i in range(46):
        a=i*2*np.pi/46+R.normal(0,.05);p=[c+np.cos(a)*px*95,c+np.sin(a)*px*95];arbol(L,p,a+np.pi+R.normal(0,.2),R.uniform(1.8,5),R.uniform(200,400),2,np.random.default_rng(i+300))
    m=pinta(N,L)*st(an,33,46);C=mez(C,rgb('#b3202a'),.75*m);C=C*(1-.12*cv2.GaussianBlur(m,(0,0),5)[...,None]);gua('esclera.jpg',C)
if 'paisaje' in que:   # valle al atardecer con un árbol frondoso
    N=1536;yy,xx=np.mgrid[:N,:N].astype(np.float32)/N;U=np.ones((N,N,3),np.float32);sx,sy=.20,.43;d=np.hypot(xx-sx,(yy-sy)*1.15)
    C=mez(rgb('#16407c')*U,rgb('#5a94c4'),st(yy,0,.3));C=mez(C,rgb('#ffc98a'),.95*st(yy,.2,.52));C=mez(C,rgb('#ff9a4a'),.75*np.exp(-(d/.30)**2));C=C+np.exp(-(d/.10)**2)[...,None]*rgb('#ffd98a')*.8;C=mez(C,rgb('#fffbe8'),1-st(d,.030,.040))
    w=(ruido(N,N,4,4,4,False,s=30)-.5)*90;Y,X=np.mgrid[:N,:N].astype(np.float32);q=cv2.remap(ruido(N,N,13,3.2,7,False,s=31,ga=.56),X+w,Y+w*.3,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT);nu=st(q,.47,.66)*(1-st(yy,.40,.5));gr=st(cv2.GaussianBlur(np.roll(q,-26,0)-q,(0,0),2),-.05,.06)
    C=mez(C,mez(rgb('#7a6a86')*U,mez(rgb('#ffd9a8')*U,rgb('#ffffff'),st(yy,.35,.05)),gr),.9*nu)
    for y0,am,f,sd,a,b,hz in((.54,.50,2.6,41,'#4a5a80','#c89a86',.62),(.60,.34,3.4,43,'#2f4a5e','#a08a6a',.42),(.645,.16,4.4,46,'#1e3f34','#7a9048',.2)):
        c=y0-am*(ruido(4,N,2,f,8,False,s=sd,ga=.52)[1]-.35);k=st(yy-c[None],0,.0016);g=ruido(N,N,14,14,8,False,s=sd+1,ga=.6);pe=np.clip(.42+5.5*(np.roll(np.roll(g,-5,1),-3,0)-g),0,1);T=mez(rgb(a)*U,rgb(b),pe)
        if sd==41:T=mez(T,mez(rgb('#6f86b4')*U,rgb('#ffe6cf'),pe),st(.40-yy+.16*(g-.5),0,.02))
        if sd==46:T=T*(.55+.9*ruido(N,N,170,170,2,False,s=77))[...,None]
        T=mez(T,rgb('#ffcf98'),hz*st(yy,c.min()-.02,.66)*(1-.5*st(xx,.3,1)));C=mez(C,T,k)
    # hilera de pinos lejanos
    r=np.random.default_rng(9);C=np.ascontiguousarray(C.astype(np.float32))
    for i in range(420):
        x=r.random();h=r.uniform(.012,.034);y=.668+.012*r.random();v=r.uniform(.6,1.15)
        for j in range(9):
            u=j/9;an=h*.27*(1-u)*r.uniform(.7,1.2)+.0006;cv2.line(C,(int((x-an)*N),int((y-h*u)*N)),(int((x+an)*N),int((y-h*u)*N)),tuple(float(t)*v for t in rgb('#1c3626')),3,cv2.LINE_AA)
    c=.672+.012*np.sin(np.arange(N)/N*4+1);k=st(yy-c[None],0,.004);z=np.clip((yy-.66)/.34,0,1);he=np.zeros((N,N),np.float32)
    g=ruido(N,N,22,9,6,False,s=51);T=mez(rgb('#24481c')*U,rgb('#93a83c'),np.clip(.1+1.0*g,0,1));T=mez(T,rgb('#ffcf6a'),.5*np.exp(-((xx-.2)/.34)**2)*(1-st(z,0,.75)));C=np.ascontiguousarray(mez(C,T,k).astype(np.float32))
    for y in np.sort(r.random(15000)**.62):   # hierba
        Yv=.676+.324*y;l=.004+.030*y*r.uniform(.5,1.2);x=r.random();luz=np.clip(.5+.4*np.exp(-((x-.2)/.35)**2)+r.normal(0,.22),0,1.2);co=rgb('#1d3f14')*(1-luz)+rgb('#c2c85a')*luz;cv2.line(C,(int(x*N),int(Yv*N)),(int((x+r.normal(.002,.25*l))*N),int((Yv-l)*N)),tuple(float(t) for t in co),1 if y<.6 else 2,cv2.LINE_AA)
    # árbol
    bx,by=.50,.835;tr=[];SE=[]
    el=np.zeros((N,N),np.float32);cv2.ellipse(el,(int((bx+.09)*N),int((by+.004)*N)),(int(.24*N),int(.020*N)),4,0,360,1.,-1);C=np.ascontiguousarray((C*(1-.62*cv2.GaussianBlur(el,(0,0),11)[...,None])).astype(np.float32))
    def rama(x,y,a,l,w,n):
        k=9;px,py=x,y
        for j in range(k):
            a+=r.normal(0,.045);x2,y2=px+l/k*np.cos(a),py-l/k*np.sin(a);wj=w*(1-.3*j/k)*(1.25-.25*min(1,(by-py)/.05))
            SE.append((px,py,x2,y2,wj))
            for o,co in():cv2.line(C,(int((px+o*wj)*N*16),int(py*N*16)),(int((x2+o*wj)*N*16),int(y2*N*16)),tuple(float(t)*r.uniform(.85,1.1) for t in rgb(co)),max(1,int(wj*N*(1 if o==0 else .5 if o>-.2 else .16))),cv2.LINE_AA,4)
            px,py=x2,y2
        if n<4:tr.append((px,py))
        if n==0:return
        for q in((-1,1) if r.random()<.55 else(-1,.1,1)):rama(px,py,a+q*r.uniform(.30,.66)+r.normal(0,.08)+.10*(1.57-a),l*r.uniform(.66,.84),w*(.70 if q!=.1 else .8),n-1)
    rama(bx,by,1.62,.150,.042,6)
    for o,an,co in((0,1,'#24160d'),(-.10,.72,'#4a3120'),(-.19,.42,'#80573a'),(-.27,.17,'#d09a5c')):
        for px,py,x2,y2,wj in SE:cv2.line(C,(int((px+o*wj)*N*16),int(py*N*16)),(int((x2+o*wj)*N*16),int(y2*N*16)),tuple(float(t) for t in rgb(co)),max(1,int(wj*N*an)),cv2.LINE_AA,4)
    co_=np.zeros((N,N),np.float32)
    for px,py,x2,y2,wj in SE:cv2.line(co_,(int(px*N),int(py*N)),(int(x2*N),int(y2*N)),1.,max(1,int(wj*N)))
    C=np.ascontiguousarray((C*(1-.45*co_*np.clip((ruido(N,N,60,190,3,False,s=61)-.45)*4,0,1))[...,None]).astype(np.float32));tr=np.array(tr);ce=tr.mean(0);H=[]
    for x,y in tr:
        m=46;t_=r.normal(0,1,(m,2))*[.021,.014];H.append(np.c_[x+t_[:,0],y+t_[:,1],r.random(m),np.full(m,-t_[:,0]*10-t_[:,1]*16)])
    H=np.vstack(H);print('hojas',len(H));lu=np.clip(.40+(-(H[:,0]-ce[0])*1.5-(H[:,1]-ce[1])*1.7)+H[:,3]*.8+(H[:,2]-.5)*.35,0,1);o=np.argsort(lu+r.random(len(lu))*.55);a,b,e=rgb('#0e2410'),rgb('#3a6a1e'),rgb('#e6c85a')
    for i in o:k=lu[i];co=a*(1-2*k)+b*2*k if k<.5 else b*(2-2*k)+e*(2*k-1);cv2.ellipse(C,(int(H[i,0]*N),int(H[i,1]*N)),(int(2+3*H[i,2]),2),float(H[i,2]*3600%360),0,360,tuple(float(t) for t in co),-1,cv2.LINE_AA)
    C=C+np.exp(-(d/.34)**2)[...,None]*rgb('#ff9a4a')*.14;C=C+.30*cv2.GaussianBlur(np.clip(C-.72,0,1).astype(np.float32),(0,0),30);gua('paisaje.jpg',C)
