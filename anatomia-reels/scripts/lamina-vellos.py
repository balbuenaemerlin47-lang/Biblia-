# Corte en relieve de las vellosidades del intestino (absorción). Uso: python3 scripts/lamina-vellos.py -> public/organos/lamina-c.bin y src/organos/vellos.json
import json,numpy as np,cv2
from scipy.ndimage import gaussian_filter as G
x0,x1,y0,y1,px=-1.05,1.05,-1.75,1.75,.0032
W,H=int((x1-x0)/px)+1,int((y1-y0)/px)+1;xx,yy=np.meshgrid(x0+np.arange(W)*px,y1-np.arange(H)*px)
hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in (1,3,5)]);s1=lambda x,a,b:(lambda q:q*q*(3-2*q))(np.clip((x-a)/(b-a),0,1))
def ru(e,k):
    r=np.random.default_rng(k).standard_normal((256,256)).astype(np.float32);return cv2.remap(cv2.copyMakeBorder(r,2,2,2,2,cv2.BORDER_WRAP),((xx/e)%256).astype(np.float32)+2,((yy/e)%256).astype(np.float32)+2,cv2.INTER_CUBIC)
n1,n2=ru(.05,1),ru(.02,2);z=np.full((H,W),-.34);C=np.ones((H,W,3))*hx('#7c2f33');C*=(1+.08*ru(.2,3))[...,None]
def pon(k,c):
    k=np.clip(k,0,1)[...,None];C[:]=C*(1-k)+(hx(c) if isinstance(c,str) else c)*k
V=[(-.80,.42,.05,.3),(-.27,.62,-.04,1.4),(.27,.50,.05,2.6),(.80,.66,-.05,4.0)];B=-.95;R=.185   # centro, altura, curva, fase
cen=lambda v,y:v[0]+v[2]*np.sin((y-B)*2.2+v[3])
def dedo(v,r,ext=0):   # >0 adentro del dedo
    top=v[1]-r;y=np.clip(yy,B-1,top);return r-np.hypot(xx-cen(v,y),yy-y)
# vellos de atrás, enteros
for i,xb in enumerate((-1.05,-.54,0,.53,1.06)):
    v=(xb,.86-.12*(i%2),.04,i*1.3);d=dedo(v,.15);k=s1(d,-px,px);b=-.3+.17*np.sqrt(np.clip(1-(1-np.clip(d/.15,0,1))**2,0,1));C*=(1-.4*np.exp(-np.clip(-d,0,1)/.05)*(1-k))[...,None];z=z*(1-k)+(b+.004*n1)*k;pon(k,'#b05a55');C*=(1-.4*(1-s1(d,0,.08))*k)[...,None]
# pared: base, capa y músculo
b=B+.02*np.sin(xx*9);k=s1(b+.16-yy,-px,px);z=z*(1-k)+.02*k;pon(k,'#e58f82');k=s1(b-.10-yy,-px,px);pon(k,'#f3c9a6');z+=.03*k+.003*k*n1;k=s1(b-.40-yy,-px,px);pon(k,'#c8605a');z+=.03*k;C*=(1-.12*k*(.5+.5*np.sin(yy*95+2*n1)))[...,None]
for v in V:
    d=dedo(v,R);k=s1(d,-px,px)*s1(yy,B-.12,B-.02);C*=(1-.5*np.exp(-np.clip(-d,0,1)/.05)*(1-k))[...,None]
    w=.05;u=np.clip(d/w,0,1);lab=k*(1-s1(d,w-px,w+px));zl=.05+.05*np.sqrt(np.clip(1-(2*u-1)**2,0,1));ang=np.arctan2(yy-np.clip(yy,B-1,v[1]-R),xx-cen(v,np.minimum(yy,v[1]-R)))*R*np.where(yy>v[1]-R,1,0)+np.where(yy>v[1]-R,0,yy)
    cel=np.abs(np.sin(ang*62));den=k*s1(d,w-px,w+px);q=np.clip((d-w)/.09,0,1);z=z*(1-lab)+(zl+.012*cel)*lab;pon(lab,'#f5b9a8');C*=(1-.28*lab*np.exp(-(cel/.22)**2))[...,None];pon(lab*np.exp(-((u-.68)/.13)**2)*s1(cel,.45,.85),'#b0506e')
    z=z*(1-den)+(.05-.11*np.sqrt(np.clip(1-(1-q)**2,0,1))+.006*n1)*den;pon(den,'#d9736a');C*=(1-.10*den*np.exp(-np.abs(n2)/.15))[...,None]
    # vasos: arteria roja, vena azul y canal de la grasa en el centro
    for sg,c in((-1,'#c3202a'),(1,'#4a5fb0')):
        top=v[1]-R-.02;y=np.clip(yy,B-1,top);dc=np.hypot(xx-cen(v,y)-sg*.088-.008*np.sin(yy*30+v[3]),yy-y);dv=.017-dc;kk=s1(dv,-px,px)*s1(yy,B-.12,B-.0);z=z*(1-kk)+(-.02+.03*np.sqrt(np.clip(1-(dc/.017)**2,0,1)))*kk;pon(kk,c)
    top=v[1]-.24;y=np.clip(yy,B-1.,top);dc=.044-np.hypot(xx-cen(v,y),yy-y);kk=s1(dc,-.012,-.012+px)*s1(yy,B-.30,B-.2);ad=s1(dc,-px,px)*s1(yy,B-.30,B-.2);z=z*(1-kk)+.0*kk;pon(kk,'#f6dcae');z=z*(1-ad)+(-.03-.06*np.sqrt(np.clip(dc/.044,0,1)))*ad;pon(ad,'#a5713e')
# vaso grande que recoge la grasa
yc=B-.26+.015*np.sin(xx*5);dc=.062-np.abs(yy-yc);kk=s1(dc,-.016,-.016+px);z=z*(1-kk)+.06*kk;pon(kk,'#f6dcae');ad=s1(dc,-px,px);z=z*(1-ad)+(.04-.10*np.sqrt(np.clip(dc/.062,0,1)))*ad;pon(ad,'#a5713e')
z=G(z,.8);gy,gx=np.gradient(z,px);n=np.dstack([-gx,gy,np.ones_like(z)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
C=np.clip(C*np.clip(1-2.6*(G(z,.04/px)-z)-1.4*(G(z,.012/px)-z),.35,1.12)[...,None],0,1);lin=np.where(C<=.04045,C/12.92,((C+.055)/1.055)**2.4)
idx=np.arange(W*H).reshape(H,W);a,b_,c,e=idx[:-1,:-1].ravel(),idx[1:,:-1].ravel(),idx[:-1,1:].ravel(),idx[1:,1:].ravel();tri=np.r_[np.c_[a,b_,c],np.c_[c,b_,e]]
bl=[np.c_[xx.ravel(),yy.ravel(),z.ravel()].astype(np.float32),np.round(n.reshape(-1,3)*32767).astype(np.int16),np.round(lin.reshape(-1,3)*255).astype(np.uint8),tri.astype(np.uint32)];of=[];q=b''
for x in bl:q+=b'\0'*(-len(q)%4);of.append([len(q),int(x.size)]);q+=x.tobytes()
open('public/organos/lamina-c.bin','wb').write(q);json.dump(dict(c=of,V=V,B=B,R=R),open('src/organos/vellos.json','w'));print(W,H,round(len(q)/1e6,1),'MB')
