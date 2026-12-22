import json,re,subprocess,unicodedata
W=json.load(open('/home/user/asr/out/words.json'))
V='/mnt/project-files/dentro-de-ti-guiones/video-despues-de-morir/voces/muerte_%d.wav'
G=open('/mnt/project-files/dentro-de-ti-guiones/estrategia-youtube/guion-despues-de-morir.md').read()
scenes=[]
for m in re.finditer(r'## ESCENA (\d+)[^\n]*\n(.*?)(?=\n## ESCENA|\n# BLOQUE|\Z)',G,re.S):
    body=m.group(2)
    nar=re.search(r'\*\*Narración:\*\*\s*\n"(.*?)"',body,re.S)
    tx=re.search(r'\*\*Texto en pantalla:\*\*\s*(.*)',body)
    ed=re.search(r'\*\*Edición:\*\*\s*(.*)',body)
    scenes.append(dict(n=int(m.group(1)),nar=nar.group(1).strip() if nar else '',text=tx.group(1).strip() if tx else '',edit=ed.group(1).strip() if ed else ''))
acts=[(m.start(),m.group(1)) for m in re.finditer(r'\n# BLOQUE: (.*)',G)]
for s in scenes:
    pos=G.find('## ESCENA %d '%s['n']); s['act']=[a for p,a in acts if p<pos][-1]
# block durations: trim trailing silence
def lastvoice(i):
    o=subprocess.run(['ffmpeg','-hide_banner','-i',V%i,'-af','silencedetect=noise=-45dB:d=0.3','-f','null','-'],capture_output=True,text=True).stderr
    st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',o)]; en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',o)]
    dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',V%i],capture_output=True,text=True).stdout)
    end=dur
    if st and (len(en)<len(st) or en[-1]>=dur-0.05): end=st[-1]
    return end,dur
offs=[];o=0.25
blk=[]
for i in range(4):
    end,dur=lastvoice(i+1); cut=min(dur,end+0.45)
    blk.append(dict(off=o,cut=cut)); o+=cut+0.55
TOTAL=o+2.5
# global lines
lines=[];gw=[]
for w in W:
    b=w['b']; g=dict(w=w['w'],t0=round(w['t0']+blk[b]['off'],3),t1=round(w['t1']+blk[b]['off'],3),b=b,s=w['s'])
    gw.append(g)
key=None
for i,w in enumerate(gw):
    k=(w['b'],w['s'])
    if k!=key: lines.append(dict(b=w['b'],w0=i,w1=i,t0=w['t0'])); key=k
    lines[-1]['w1']=i
for i,l in enumerate(lines):
    l['text']=' '.join(x['w'] for x in gw[l['w0']:l['w1']+1])
    last=gw[l['w1']]; l['tEndVoice']=round(min(last['t1'],last['t0']+0.8),3)
for i,l in enumerate(lines):
    l['t1']=lines[i+1]['t0']-0.05 if i+1<len(lines) else TOTAL
for w in gw:  # cap word end at line voice end
    pass
print(len(lines),len(scenes),TOTAL,blk)
bad=0
def nz(s): s=unicodedata.normalize('NFD',s.lower()); return re.sub(r'[^a-z ]','',''.join(c for c in s if unicodedata.category(c)!='Mn'))
for i,(l,s) in enumerate(zip(lines,scenes)):
    a,b=nz(l['text']).split(),nz(s['nar']).split()
    if a[:3]!=b[:3] : bad+=1; print('MISMATCH',i,l['text'][:50],'|',s['nar'][:50])
    l.update(scene=s['n'],ontext=s['text'],edit=s['edit'],act=s['act'])
print('bad',bad)
json.dump(dict(total=TOTAL,blocks=blk,lines=lines,words=gw),open('/home/user/muerte/src/data.json','w'),ensure_ascii=False,indent=0)
