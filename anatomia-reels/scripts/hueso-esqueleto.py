# Esqueleto real por grupos. Fuente: BodyParts3D 4.0 (CC BY 4.0, Database Center for Life Science), paquete npm @dagno/anatomy-model.
# Uso: python3 -I hueso-esqueleto.py <carpeta model> <salida>
import json,gzip,sys,numpy as np,trimesh
from scipy import ndimage as nd
M,O=sys.argv[1:3];A=json.load(open(M+'/atlas.json'));ch={}
def parte(p):
    c=p['chunk'];b=ch.setdefault(c,gzip.open(f"{M}/{A['chunks'][c]['gzip']}").read());n=p['vertexCount']
    return np.frombuffer(b,np.float32,n*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3).astype(int)
def grupo(n):
    l=n.lower()
    if any(w in l for w in('fibularis','tract','tibialis','subscap','levator','gingiva','thyroid','cricoid','arytenoid','corniculate','cuneiform cart','alar','hyoid')):return None
    if 'costal cartilage' in l:return 'cartilago'
    if 'disk' in l:return 'discos'
    if 'hip bone' in l or l=='sacrum' or 'coccyx' in l:return 'cadera'
    if 'vertebra' in l or l in('atlas','axis'):return 'columna'
    if ' rib' in l:return 'costillas'
    if l in('manubrium','body of sternum','xiphoid process'):return 'esternon'
    if 'tooth' in l or any(w in l for w in('ethmoid','frontal','maxilla','nasal','palatine','parietal','temporal','zygomatic','mandible','occipital','sphenoid','vomer')):return 'craneo'
    return 'resto'
G={}
for p in A['parts']:
    if p['system']!='skeletal':continue
    g=grupo(p['name'])
    if g:G.setdefault(g,[]).append(p)
h=.0035;todo=[];mal={}
for g,ps in G.items():
    L=[]
    for p in ps:
        v,t=parte(p);b=np.array(p['bounds']);assert t.max()<len(v) and np.abs(v.min(0)-b[0]).max()<.002,(p['name'],v.min(0),b[0])
        m=trimesh.Trimesh(v,t,process=False);m.merge_vertices(merge_norm=True,merge_tex=True)
        k={'cadera':2,'esternon':1,'columna':1 if 'umbar' in p['name'] else 0}.get(g,1 if any(w in p['name'] for w in('femur','humerus','clavicle','radius','ulna','tibia','fibula')) else 0)
        for _ in range(k):m=m.subdivide()
        if k:
            v0=m.vertices.copy();trimesh.smoothing.filter_taubin(m,iterations=8*k);d=m.vertices-v0;j=~(np.linalg.norm(d,axis=1)<.0025);v=m.vertices.copy();v[j]=v0[j];m.vertices=v
        L.append(m)
    mal[g]=trimesh.util.concatenate(L);todo.append(mal[g])
lo=np.array([-.36,-.02,-.17]);hi=np.array([.36,1.78,.17]);n=np.ceil((hi-lo)/h).astype(int);V=np.zeros(n,np.float32)
for m in todo:
    c=np.vstack([m.vertices,m.triangles_center]);k=np.clip(np.round((c-lo)/h).astype(int),0,n-1);V[k[:,0],k[:,1],k[:,2]]=1
B=nd.gaussian_filter(V,2.2);q=lambda x:nd.map_coordinates(B,((x-lo)/h).T,order=1)
rgb=lambda s:(np.array([int(s[i:i+2],16) for i in(1,3,5)])/255)**2.2
R=np.random.default_rng(3).random((30,30,30));ru=lambda P,f:nd.map_coordinates(R,((P*f)%30).T,order=1,mode='grid-wrap')
man={}
for g,m in mal.items():
    P=np.asarray(m.vertices);I=np.asarray(m.faces);N=np.asarray(m.vertex_normals)
    k=np.clip((q(P+N*.006)-.10)/.32,0,1)[:,None];a=(.6*ru(P,60)+.4*ru(P,190))[:,None]
    base,cl,so=('#a9b9bd','#d4dee0','#3c4a52') if g in('cartilago','discos') else ('#c9ab7e','#efdfc0','#4a2a18')
    C=rgb(base)*(1-a)+rgb(cl)*a;C=C*(1-.8*k)+rgb(so)*.8*k
    d=P.astype(np.float32).tobytes()+np.round(N*32767).astype(np.int16).tobytes()+(b'\0\0' if len(P)%2 else b'');oc=len(d);d+=np.round(np.clip(C,0,1)*255).astype(np.uint8).tobytes();d+=b'\0'*(-len(d)%4);oi=len(d);d+=I.astype(np.uint32).tobytes()
    open(f'{O}/{g}.bin','wb').write(d);man[g]=dict(v=len(P),i=int(I.size),n=len(P)*12,c=oc,t=oi);print(g,len(P),len(I),P.min(0).round(3),P.max(0).round(3))
json.dump(man,open(O+'/esqueleto.json','w'))
