# Corta mallas reales con un plano frontal y guarda los contornos para dibujar el "corte anatómico". Uso: python3 scripts/cortes-planos.py
import json,numpy as np,trimesh
from shapely.geometry import Polygon
from shapely.ops import unary_union
M=json.load(open('src/organos/mallas.json'))
def malla(k):
    m=M[k];b=open(f'public/organos/{k}.bin','rb').read()
    v=np.frombuffer(b,np.float32,m['v']*3).reshape(-1,3)*10;f=np.frombuffer(b,np.uint32,m['i'],m['t']).reshape(-1,3)
    t=trimesh.Trimesh(v,f,process=True);t.merge_vertices();return t
def corte(k,z):
    s=malla(k).section(plane_origin=[0,0,z],plane_normal=[0,0,1]);L=[]
    for e in (s.discrete if s else []):
        if len(e)>8:
            p=Polygon(e[:,:2]).buffer(0)
            if p.area>.004:L.append(p)
    return unary_union(L) if L else Polygon()
def pol(g,tol=.006):
    g=g.simplify(tol);G=list(g.geoms) if hasattr(g,'geoms') else [g]
    return [{'o':[[round(x,3),round(y,3)] for x,y in q.exterior.coords[:-1]],'h':[[[round(x,3),round(y,3)] for x,y in h.coords[:-1]] for h in q.interiors]} for q in G if not q.is_empty and q.area>.003]
if __name__=='__main__':
    for k in ('piel','estomago','delgado','higado','colon'):
        for z in (.1,.2,.3,.4,.5,.6):
            c=corte(k,z);print(k,z,'area',round(c.area,2),'piezas',len(getattr(c,'geoms',[c])),[round(a,2) for a in c.bounds] if not c.is_empty else '')
