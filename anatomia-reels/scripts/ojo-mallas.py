# Ojos, músculos y vía visual reales (BodyParts3D 4.0, CC BY 4.0). Uso: python3 scripts/ojo-mallas.py <carpeta model>
import json,gzip,sys,os,numpy as np,trimesh
M=sys.argv[1];O='public/ojo/';os.makedirs(O,exist_ok=True);A=json.load(open(M+'/atlas.json'));ch={}
rgb=lambda s:(np.array([int(s[i:i+2],16) for i in(1,3,5)])/255)**2.2
def parte(p):
    c=p['chunk'];b=ch.setdefault(c,gzip.open(f"{M}/{A['chunks'][c]['gzip']}").read());n=p['vertexCount']
    return np.frombuffer(b,np.float32,n*3,p['positions']).reshape(-1,3).astype(float),np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).reshape(-1,3).astype(int)
def g_(n):
    l=n.lower()
    if 'capitis' in l or 'femor' in l or 'abdom' in l:return None
    if 'sclera' in l:return 'esclera'
    if l=='left cornea':return 'cornea'
    if l.endswith(' iris'):return 'iris'
    if l in('left lateral rectus','right lateral rectus','left medial rectus','right medial rectus','left superior rectus','right superior rectus','left inferior rectus','right inferior rectus') or 'oblique' in l and ('superior' in l or 'inferior' in l) and 'eye' in l:return 'musculos'
    if 'optic nerve' in l or 'optic tract' in l or 'optic chiasm' in l:return 'nervio'
G={}
for p in A['parts']:
    g=g_(p['name'])
    if g:G.setdefault(g,[]).append(p)
print({g:[p['name'] for p in x] for g,x in G.items()});MAN={}
CO=dict(esclera=('#e8dcd2','#f6f0ea'),cornea=('#ffffff','#ffffff'),iris=('#2f6f9a','#6fb4c8'),musculos=('#8c2a28','#c4574c'),nervio=('#d8b070','#f4dca4'))
for g,ps in G.items():
    L=[]
    for p in ps:
        v,t=parte(p);m=trimesh.Trimesh(v,t,process=False);m.merge_vertices(merge_norm=True,merge_tex=True)
        for _ in range(2):m=m.subdivide()
        trimesh.smoothing.filter_taubin(m,iterations=14);L.append(m)
    m=trimesh.util.concatenate(L);P=np.asarray(m.vertices);I=np.asarray(m.faces);N=np.asarray(m.vertex_normals)
    w=.5+.5*np.sin(P[:,0]*1900+P[:,1]*2300)*np.sin(P[:,1]*2700-P[:,0]*700);a,b=map(rgb,CO[g]);C=a*(1-w[:,None])+b*w[:,None]
    d=P.astype(np.float32).tobytes()+np.round(N*32767).astype(np.int16).tobytes()+(b'\0\0' if len(P)%2 else b'');oc=len(d);d+=np.round(np.clip(C,0,1)*255).astype(np.uint8).tobytes();d+=b'\0'*(-len(d)%4);oi=len(d);d+=I.astype(np.uint32).tobytes()
    open(O+g+'.bin','wb').write(d);MAN[g]=dict(v=len(P),i=int(I.size),n=len(P)*12,c=oc,t=oi)
    for q,mm in zip(ps,L):print(g,q['name'],(mm.vertices.min(0)*10).round(2),(mm.vertices.max(0)*10).round(2))
json.dump(MAN,open('src/organos/ojo.json','w'))
