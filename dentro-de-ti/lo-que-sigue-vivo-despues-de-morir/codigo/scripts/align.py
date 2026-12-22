import json, re, unicodedata, difflib, sys
md=open('/mnt/project-files/dentro-de-ti-guiones/estrategia-youtube/narracion-4-bloques.md').read()
blocks=[b.strip() for b in re.split(r'## BLOQUE \d+',md) if b.strip()]
def norm(w):
    w=unicodedata.normalize('NFD',w.lower()); w=''.join(c for c in w if unicodedata.category(c)!='Mn')
    return re.sub(r'[^a-z0-9]','',w)
out=[]
for bi,btxt in enumerate(blocks):
    toks=json.load(open(f'/home/user/asr/out/b{bi+1}.json'))
    # asr words
    aw=[]
    for tk,ts in toks:
        if tk.startswith(' ') or not aw:
            aw.append([tk.strip(),ts])
        else: aw[-1][0]+=tk
    # split punctuation-only tokens out
    A=[]
    for w,ts in aw:
        n=norm(w)
        if n: A.append((n,ts,w))
    # ends: next start
    starts=[a[1] for a in A]
    # script words with sentence ids
    S=[]
    for si,line in enumerate([l for l in btxt.split('\n') if l.strip()]):
        for w in line.split():
            if norm(w): S.append((norm(w),w,si))
    sm=difflib.SequenceMatcher(None,[s[0] for s in S],[a[0] for a in A],autojunk=False)
    st=[None]*len(S)
    for tag,i1,i2,j1,j2 in sm.get_opcodes():
        if tag=='equal':
            for k in range(i2-i1): st[i1+k]=A[j1+k][1]
        elif tag=='replace':
            t0=A[j1][1]; t1=A[j2][1] if j2<len(A) else A[-1][1]+0.5
            L=[len(S[i][0]) for i in range(i1,i2)]; tot=sum(L); acc=0
            for k,i in enumerate(range(i1,i2)): st[i]=t0+(t1-t0)*acc/tot; acc+=L[k]
    # fill None by interpolation
    for i in range(len(S)):
        if st[i] is None:
            p=next((st[k] for k in range(i-1,-1,-1) if st[k] is not None),0)
            n=next((st[k] for k in range(i+1,len(S)) if st[k] is not None),p+0.4)
            st[i]=(p+n)/2
    for i,(n,w,si) in enumerate(S):
        e=st[i+1] if i+1<len(S) else st[i]+0.5
        out.append(dict(b=bi,s=si,w=w,t0=round(st[i],3),t1=round(min(e,st[i]+1.0),3)))
    print(bi,len(S),len(A),sum(1 for o in sm.get_opcodes() if o[0]!='equal'),file=sys.stderr)
    for o in sm.get_opcodes():
        if o[0]!='equal': print(' ',o[0],[s[1] for s in S[o[1]:o[2]]],[a[2] for a in A[o[3]:o[4]]],file=sys.stderr)
json.dump(out,open('/home/user/asr/out/words.json','w'),ensure_ascii=False)
