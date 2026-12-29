# Vía lagrimal, párpados y nariz reales (BodyParts3D 4.0, CC BY 4.0). Uso: python3 scripts/lagrimal-mallas.py <carpeta model>
import json,gzip,sys,numpy as np,trimesh
M=sys.argv[1];O='public/lagrimal/';A=json.load(open(M+'/atlas.json'));ch={}
rgb=lambda s:(np.array([int(s[i:i+2],16) for i in(1,3,5)])/255)**2.2
def parte(p):
    c=p['chunk'];b=ch.setdefault(c,gzip.open(f"{M}/{A['chunks'][c]['gzip']}").read());n=p['vertexCount']
    return np.frombuffer(b,np.float32,n*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3).astype(int)
def g_(n):
    l=n.lower()
    if 'lacrimal canaliculus' in l or 'lacrimal sac' in l or 'nasolacrimal duct' in l:return 'via'
    if 'inferior nasal concha' in l:return 'cornetes'
    if 'alar cartilage' in l or 'lateral nasal cartilage' in l or l.endswith('nasal bone'):return 'nariz'
CO=dict(via=('#d89a30','#ffd77a'),cornetes=('#b04a48','#e08a7c'),nariz=('#c4b4a4','#f0e6da'))
G={}
for p in A['parts']:
    g=g_(p['name'])
    if g:G.setdefault(g,[]).append(p)
MAN={}
for g,ps in G.items():
    L=[]
    for p in ps:
        v,t=parte(p);m=trimesh.Trimesh(v,t,process=False);m.merge_vertices(merge_norm=True,merge_tex=True)
        if g!='cejas':
            for _ in range(3 if len(v)<900 else 1):m=m.subdivide()
            trimesh.smoothing.filter_taubin(m,iterations=16)
        L.append(m)
        if g=='via':
            q=m.vertices*10;print(p['name']);
            for y in np.linspace(q[:,1].max(),q[:,1].min(),6):
                s=q[abs(q[:,1]-y)<.012]
                if len(s):print('  y%.3f'%y,s.mean(0).round(3),(s.max(0)-s.min(0)).round(3))
    m=trimesh.util.concatenate(L);P=np.asarray(m.vertices);I=np.asarray(m.faces);N=np.asarray(m.vertex_normals)
    w=.5+.5*np.sin(P[:,0]*1900+P[:,1]*2300)*np.sin(P[:,1]*2700-P[:,0]*700);a,b=map(rgb,CO[g]);C=a*(1-w[:,None])+b*w[:,None]
    d=P.astype(np.float32).tobytes()+np.round(N*32767).astype(np.int16).tobytes()+(b'\0\0' if len(P)%2 else b'');oc=len(d);d+=np.round(np.clip(C,0,1)*255).astype(np.uint8).tobytes();d+=b'\0'*(-len(d)%4);oi=len(d);d+=I.astype(np.uint32).tobytes()
    open(O+g+'.bin','wb').write(d);MAN[g]=dict(v=len(P),i=int(I.size),n=len(P)*12,c=oc,t=oi);print(g,len(P),(P.min(0)*10).round(2),(P.max(0)*10).round(2))
json.dump(MAN,open('src/organos/lagrimal.json','w'))
