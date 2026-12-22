# La voce del Corvo per la TV di Murder at Christmas: base Kokoro (Apache 2.0), stessa altezza e stessa ricetta degli altri casi
import sys,json,re,os; from strati import *; import koko, parselmouth
P,N=int(sys.argv[1]),int(sys.argv[2]); _v=versi(); globals()['versi']=lambda:_v
E=dict(tono=1.06,corpo=1.12,piano=1.25,tempo=.97,sotto=.18,gola=.16)
C='/home/claude/motive/contenuti/aperti/'; R0=json.load(open(C+'regia.json')); F={f['id']:f for f in R0['fasi']}
T_={'prologo':F['prologo']['leggi'],'calici':F['calici']['leggi'],'minuto':'Un minuto al brindisi.','r1':'Primo round. '+F['r1']['domanda'],'r2':'Secondo round. '+F['r2']['domanda'],'r3':'Terzo round. '+F['r3']['domanda'],'chiusa':'La dodicesima lettera è chiusa. Quattro cifre la aprono.','verbale':F['verbale']['leggi'],'cinque':'Mancano cinque minuti.','scaduto':'Tempo scaduto.','chiuso':'Caso chiuso. La verità, adesso, la sapete tutti.','brindisi':'Nessuno esca da questa casa.'}
for l in R0['ultime']: T_['lettera-%d'%l['n']]=l['testo'].replace('IL CORVO','Il Corvo.')
os.makedirs(C+'tv',exist_ok=True)
for n,(k,t) in enumerate(sorted(T_.items(),key=lambda x:-len(x[1]))):
    if n%N!=P: continue
    fuori=[];sr=24000;ok=[]; MIX=[(36,.52),(35,.48)]
    for np_,par in enumerate([x for x in t.split('\n') if x.strip()]):
        pz=[];seg=[];q=0
        for fr in re.findall(r'[^.!?]+[.!?]*',par):
            fr=fr.strip()
            if not fr: continue
            a,sr=koko.dici(fr,36,.9,MIX); i=np.flatnonzero(np.abs(a)>.01*np.abs(a).max()); a=a[max(0,i[0]-240):i[-1]+480]; seg.append((q/sr,(q+len(a))/sr)); z=np.zeros(int(sr*.30)); pz+=[a,z]; q+=len(a)+len(z)
        a=np.concatenate(pz); y=corvo2(a,sr,np.random.default_rng(sum(map(ord,k))+np_),seg,chiama=1 if np_==0 and k in('prologo','lettera-10','lettera-13') else 0,**E); y=y*(.09/np.sqrt((y[np.abs(y)>.02]**2).mean())); fuori+=[y,np.zeros(int(sr*.5))]
        if len(y)/sr<22: ok.append(sim(par,testo(y,sr)))
    y=np.concatenate(fuori[:-1]); y=y/max(1,np.abs(y).max()/.95); T.salva(y,sr,C+f'tv/{k}.mp3',56); print(json.dumps([k,round(len(y)/sr,1),round(float(min(ok)),2),round(float(np.mean(ok)),2),round(float(np.abs(y).max()),2)]),flush=True)
