import json, re, sys, os, numpy as np
from skimage import measure
from scipy import ndimage
src='/home/user/atlas/public/models'; out='/home/user/muerte/public/mesh'
m=json.load(open(os.path.join(src,'atlas.json')))
chunks=[open(os.path.join(src,c['url'].split('/')[-1]),'rb').read() for c in m['chunks']]
def get(p):
    b=chunks[p['chunk']]
    pos=np.frombuffer(b,np.float32,p['vertexCount']*3,p['positions']).reshape(-1,3).copy()
    idx=np.frombuffer(b,np.uint32,p['indexCount'],p['indices']).copy()
    return pos,idx
GUT=r'^(Stomach|Duodenum|Ascending colon|Transverse colon|Descending colon|Rectum|Appendix|Ileocecal junction|(Proximal|Middle|Distal) part of (ileum|jejunum))$'
def group(p,pos):
    n,s=p['name'],p['system']
    if n=='Skin': return 'skin'
    if s=='nervous' and pos[:,1].min()>1.47 and not re.search('nerve|ventricle|foramen|aqueduct|Tentorium',n,re.I): return 'brain'
    if s=='cardiac' and n.startswith('Wall of'): return 'heart'
    if s=='arterial' and re.search(r'^(Ascending aorta|Arch of aorta|Pulmonary trunk|Left pulmonary artery|Right pulmonary artery|Brachiocephalic trunk|Left common carotid artery|Right common carotid artery|Left subclavian artery)$',n): return 'heartV'
    if s=='venous' and re.search(r'^(Superior vena cava)$',n): return 'heartV'
    if re.match(r'Hepatovenous segment',n) or n=='Caudate lobe of liver': return 'liver'
    if n in('Left kidney','Right kidney'): return 'kidneys'
    if re.match(GUT,n): return 'gut'
    if n in ('Pancreas',): return 'pancreas'
    if s=='respiratory' and re.search(r'bronch|Trachea',n): return 'bronchi'
    if re.search(r'^(Right|Left) (cornea|iris|lens)$|Optic part of (right|left) retina',n): return 'eyes'
    if s=='cardiac' and re.search(r'valve',n): return 'valves'
    if re.match(r'^(Second|Third|Fourth) lumbar vertebra$',n): return 'bone'
    return None
G={}
for p in m['parts']:
    pos,idx=get(p); g=group(p,pos)
    if g: G.setdefault(g,[]).append((p['name'],pos,idx))
def normals(P,I):
    N=np.zeros_like(P); t=I.reshape(-1,3); a,b,c=P[t[:,0]],P[t[:,1]],P[t[:,2]]; fn=np.cross(b-a,c-a)
    for k in range(3): np.add.at(N,t[:,k],fn)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12; return N
def merge(items):
    P,I,off=[],[],0
    for _,pos,idx in items: P.append(pos); I.append(idx+off); off+=len(pos)
    return np.concatenate(P),np.concatenate(I).astype(np.uint32)
geo={}
for g,items in G.items():
    if g=='bronchi': continue
    geo[g]=merge(items)
# smooth head of skin -> rounded featureless head
P,I=geo['skin']; yN=1.50
hv=P[P[:,1]>1.53]; c=np.array([0.0,(hv[:,1].min()+hv[:,1].max())/2,(hv[:,2].min()+hv[:,2].max())/2])
r=np.array([ (hv[:,0].max()-hv[:,0].min())/2*0.86, (hv[:,1].max()-hv[:,1].min())/2*0.98+0.012, (hv[:,2].max()-hv[:,2].min())/2*0.93])
c[1]+=0.006
d=(P-c)/r; L=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; onE=c+d/L*r
w=np.clip((P[:,1]-yN)/0.07,0,1); w=w*w*(3-2*w)
P2=P*(1-w[:,None])+onE*w[:,None]
geo['skin']=(P2.astype(np.float32),I)
print('head center',c,'r',r)
# lungs: implicit surface around bronchial trees
B=np.concatenate([x[1] for x in G['bronchi'] if not re.search('Trachea|main bronchus',x[0])])
lo=B.min(0)-0.06; hi=B.max(0)+0.06; h=0.004
shape=np.ceil((hi-lo)/h).astype(int)+1
vol=np.zeros(shape,np.float32)
ij=np.round((B-lo)/h).astype(int); np.add.at(vol,(ij[:,0],ij[:,1],ij[:,2]),1.0)
vol=ndimage.gaussian_filter(vol,sigma=0.020/h)
thr=vol.max()*0.035
# carve heart region
HP=geo['heart'][0]; hc=(HP.min(0)+HP.max(0))/2; hr=(HP.max(0)-HP.min(0))/2*1.05
X,Y,Z=np.meshgrid(*[lo[k]+h*np.arange(shape[k]) for k in range(3)],indexing='ij')
hd=((X-hc[0])/hr[0])**2+((Y-hc[1])/hr[1])**2+((Z-hc[2])/hr[2])**2
vol[hd<1]=0; vol=ndimage.gaussian_filter(vol,1.0)
verts,faces,_,_=measure.marching_cubes(vol,thr,spacing=(h,h,h))
verts=verts+lo
geo['lungs']=(verts.astype(np.float32),faces.astype(np.uint32).ravel())
# bronchi kept thin for detail
geo['bronchi']=merge(G['bronchi'])
man={}
for g,(P,I) in geo.items():
    N=normals(P,I); Nq=np.round(N*32767).astype(np.int16)
    pad=b'\0\0' if len(Nq.ravel())%2 else b''
    data=P.astype(np.float32).tobytes()+Nq.tobytes()+pad+I.astype(np.uint32).tobytes()
    open(os.path.join(out,g+'.bin'),'wb').write(data)
    man[g]=dict(vertexCount=len(P),indexCount=len(I),normalsOffset=P.nbytes,indicesOffset=P.nbytes+Nq.nbytes+len(pad),min=P.min(0).tolist(),max=P.max(0).tolist())
    print(g,len(P),len(I)//3,round(len(data)/1e6,2),'MB',np.round(P.min(0),3),np.round(P.max(0),3))
json.dump(man,open(os.path.join(out,'manifest.json'),'w'),indent=1)
