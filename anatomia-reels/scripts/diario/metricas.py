import subprocess,sys,re,numpy as np
P=sys.argv[1]
for n,f in(('a','a.mp3'),('b','b.mp3')):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    F=np.lib.stride_tricks.sliding_window_view(x,1024)[::160];e=np.sqrt((F**2).mean(1));v=e>.12*np.percentile(e,95)
    ps=[]
    for a in F[v]:
        a=a-a.mean();c=np.fft.irfft(np.abs(np.fft.rfft(a,2048))**2)[:400];k=40+np.argmax(c[40:267])
        if c[k]>.5*c[0]:ps.append(16000/k)
    ps=np.array(ps);w=len(re.findall('@',open(f'{n}.txt').read()));q=12*np.log2(ps/np.median(ps));q=q[abs(q)<11]
    print(n,'dur %.1f'%(len(x)/16000),'habla %.1f s'%(v.sum()*.01),'palabras',w,'por s hablado %.2f, total %.2f'%(w/(v.sum()*.01),w/(len(x)/16000)),'tono %.0f Hz var %.2f st'%(np.median(ps),q.std()))
