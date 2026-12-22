# uso: corvo_tutto.py PARTE TOTALE ; 0..: battute dei casi + Camera oscura con la voce E
import sys,json,os; from strati import *
P,N=int(sys.argv[1]),int(sys.argv[2]); E=dict(tono=1.06,corpo=1.12,piano=1.25,tempo=.97,sotto=.18,gola=.16)
_v=versi(); globals()['versi']=lambda:_v
M='/home/claude/motive/casi/materiali/'; L=[]
for c in('V10','V11'):
    d=o[c]
    for i,(k,t) in enumerate(zip(d['d'],d['t'])): L.append(('caso',c,k,t,d['seg'][i]))
S='/home/claude/asr/co-orig/'
for f in sorted(os.listdir(S)): L.append(('co',None,f[:3],None,None))
for n,(q,c,k,t,seg) in enumerate(L):
    if n%N!=P: continue
    if q=='caso': a,sr=sf.read(U+o[c]['f']); dest=M+k+'.mp3'; kb=72
    else: a,sr=sf.read(S+k+'.mp3'); a=a if a.ndim==1 else a.mean(1); seg=pezzi(a,sr,.12); dest='/home/claude/motive/public/co/voce/'+k+'.mp3'; kb=64
    R=np.random.default_rng(sum(map(ord,k))*7+3); lung=sum(e-s for s,e in seg)
    ch=0
    if lung>2.5: ch=2 if n%9==0 else 1 if n%9==4 else 0
    y=corvo2(a,sr,R,seg,chiama=ch,**E); os.makedirs(os.path.dirname(dest),exist_ok=True); T.salva(y,sr,dest,kb)
    A=[a[int(max(0,seg[0][0]-.1)*sr):int((seg[-1][1]+.1)*sr)],y]
    tt=lambda x:' '.join(testo(x[int(i*14*sr):int((i+1)*14*sr)+sr//3],sr) for i in range(int(len(x)/sr/14)+1))
    r=t or tt(A[0]); h=tt(y); print(json.dumps([k,q,ch,round(len(A[0])/sr,1),round(len(y)/sr,1),round(sim(r,h),2),round(float(abs(y).max()),2),r[:90],h[:90]],ensure_ascii=False),flush=True)
