# Laringe, tráquea, lengua y labios reales. Fuente: BodyParts3D 4.0 (CC BY 4.0, DBCLS), paquete npm @dagno/anatomy-model.
# Uso: python3 -I scripts/cuerdas-mallas.py <carpeta model>   (escribe public/cuerdas/*.bin y src/organos/cuerdas.json)
import json,gzip,sys,numpy as np,trimesh
from scipy import ndimage as nd
M=sys.argv[1];O='public/cuerdas/';A=json.load(open(M+'/atlas.json'));ch={}
rgb=lambda s:(np.array([int(s[i:i+2],16) for i in(1,3,5)])/255)**2.2
def parte(p):
    c=p['chunk'];b=ch.setdefault(c,gzip.open(f"{M}/{A['chunks'][c]['gzip']}").read());n=p['vertexCount']
    return np.frombuffer(b,np.float32,n*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3).astype(int)
def g_(n):
    l=n.lower()
    if l in('thyroid cartilage','cricoid cartilage') or 'arytenoid cartilage' in l or 'corniculate cart' in l:return 'cartilagos'
    if l=='epiglottis':return 'epiglotis'
    if l=='hyoid bone':return 'hioides'
    if l=='trachea':return 'traquea'
    if l=='tongue':return 'lengua'
    if l=='skin':return 'piel2'
    if l=='lip':return 'labios'
    if 'vocal ligament' in l or 'vocalis' in l:return 'cuerdas'
    if 'cricothyroid' in l or l in('left thyrohyoid','right thyrohyoid') or 'thyrohyoid membrane' in l:return 'musculos'
CO=dict(cartilagos=('#9db4bd','#dfeaec','#33454e'),epiglotis=('#c98a74','#efc0a6','#5a2a20'),hioides=('#c9ab7e','#efdfc0','#4a2a18'),traquea=('#b9877c','#e6cfc6','#5a2c28'),lengua=('#a8434a','#d9808a','#4a141c'),labios=('#a84a48','#d88078','#5a1c1c'),piel2=('#ffffff','#ffffff','#ffffff'),cuerdas=('#efe2cc','#fffaf0','#a08060'),musculos=('#8c2a28','#c4574c','#3a0f10'))
G={}
for p in A['parts']:
    g=g_(p['name'])
    if g and p['name'] not in [q['name'] for q in G.get(g,[])]:G.setdefault(g,[]).append(p)
R=np.random.default_rng(3).random((30,30,30));ru=lambda P,f:nd.map_coordinates(R,((P*f)%30).T,order=1,mode='grid-wrap');MAN={}
for g,ps in G.items():
    L=[]
    for p in ps:
        v,t=parte(p);m=trimesh.Trimesh(v,t,process=False);m.merge_vertices(merge_norm=True,merge_tex=True)
        k={'lengua':4,'piel2':1}.get(g,3 if len(v)<1500 else 2)
        for i in range(k):
            m=m.subdivide()
            v0=m.vertices.copy();trimesh.smoothing.filter_taubin(m,iterations=10 if g!='lengua' else 26);d=m.vertices-v0;j=~(np.linalg.norm(d,axis=1)<(.0012 if g!='lengua' else .004));w=m.vertices.copy();w[j]=v0[j];m.vertices=w
        L.append(m)
    m=trimesh.util.concatenate(L);P=np.asarray(m.vertices);I=np.asarray(m.faces);N=np.asarray(m.vertex_normals)
    h=.0006 if g!='piel2' else .006;c=np.vstack([P,m.triangles_center]);lo=P.min(0)-.012;n=np.ceil((P.max(0)+.012-lo)/h).astype(int);V=np.zeros(n,np.float32);q=np.round((c-lo)/h).astype(int);V[q[:,0],q[:,1],q[:,2]]=1
    B=nd.gaussian_filter(V,3);oc=nd.map_coordinates(B,((P+N*.0028-lo)/h).T,order=1);k=np.clip((oc-.05)/.22,0,1)[:,None]
    a=(.6*ru(P,300)+.4*ru(P,900))[:,None];b,cl,so=map(rgb,CO[g]);C=b*(1-a)+cl*a;C=C*(1-.75*k)+so*.75*k
    if g=='traquea':
        # anillos: 5 mm cada uno, claros; entre ellos, músculo rosado
        w=.5+.5*np.cos(P[:,1]/.0052*2*np.pi);r=np.clip((w-.35)/.3,0,1)[:,None]*np.clip((P[:,2]-(P[:,2].min()*.75+P[:,2].max()*.25))/.004+1,0,1)[:,None]
        C=C*(1-r)+rgb('#e9ddd2')*r;P=P+N*r*.0006
    d=P.astype(np.float32).tobytes()+np.round(N*32767).astype(np.int16).tobytes()+(b'\0\0' if len(P)%2 else b'');o=len(d);d+=np.round(np.clip(C,0,1)*255).astype(np.uint8).tobytes();d+=b'\0'*(-len(d)%4);oi=len(d);d+=I.astype(np.uint32).tobytes()
    open(O+g+'.bin','wb').write(d);MAN[g]=dict(v=len(P),i=int(I.size),n=len(P)*12,c=o,t=oi);print(g,[p['name'] for p in ps],len(P),(P.min(0)*10).round(2),(P.max(0)*10).round(2))
json.dump(MAN,open('src/organos/cuerdas.json','w'))
