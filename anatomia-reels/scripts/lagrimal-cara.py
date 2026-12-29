# Profundidad de la piel alrededor de los ojos, para coser los párpados al rostro. Uso: python3 scripts/lagrimal-cara.py
import json,numpy as np
from scipy.interpolate import griddata
M=json.load(open('src/organos/cuerdas.json'))['piel2'];b=open('public/cuerdas/piel2.bin','rb').read()
P=np.frombuffer(b,np.float32,M['v']*3).reshape(-1,3)*10;I=np.frombuffer(b,np.uint32,M['i'],M['t']).reshape(-1,3)
T=P[I];T=T[(T[:,:,1].min(1)>15.3)&(T[:,:,2].max(1)>.3)&(T[:,:,1].max(1)<16.6)]
def z(x,y):
    a,q,c=T[:,0,:2],T[:,1,:2],T[:,2,:2];v0=q-a;v1=c-a;v2=np.array([x,y])-a;d=v0[:,0]*v1[:,1]-v1[:,0]*v0[:,1];d=np.where(abs(d)<1e-12,1e-12,d)
    u=(v2[:,0]*v1[:,1]-v1[:,0]*v2[:,1])/d;v=(v0[:,0]*v2[:,1]-v2[:,0]*v0[:,1])/d;j=(u>=0)&(v>=0)&(u+v<=1)
    if not j.any():return np.nan
    r=(T[j,0,2]+u[j]*(T[j,1,2]-T[j,0,2])+v[j]*(T[j,2,2]-T[j,0,2])).max();return r if r>.45 else np.nan
X=np.arange(.04,.621,.02);Y=np.arange(15.5,16.401,.02);O={'x0':.04,'y0':15.5,'h':.02,'nx':len(X),'ny':len(Y)}
for n,f in(('izq',lambda x:x),('der',lambda x:-x-.0145)):
    Z=np.array([[z(f(x),y) for x in X] for y in Y]);k=~np.isnan(Z)
    # cerca de la abertura del ojo la piel se hunde: se ignora y se interpola
    xx,yy=np.meshgrid(X,Y);k&=~((((xx-.297)/.165)**2+((yy-15.955)/.065)**2)<1)
    Z=griddata((xx[k],yy[k]),Z[k],(xx,yy),'linear',fill_value=.45);O[n]=[round(float(q),4) for q in Z.ravel()]
json.dump(O,open('src/organos/lagrimal-cara.json','w'));print(len(X),len(Y))
