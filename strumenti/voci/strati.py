from prova_base import *
import os,pyworld as pw,glob
from scipy.signal import resample_poly
from scipy.ndimage import gaussian_filter1d
E_='/home/claude/asr/esc/'
def versi():
    L=[]
    for f in sorted(glob.glob(E_+'*.wav')):
        a,s=sf.read(f); a=T.banda(a,s,350,9000); h=int(.01*s); e=np.array([np.sqrt((a[i:i+h]**2).mean()+1e-14) for i in range(0,len(a)-h,h)]); fondo=np.percentile(e[e>1e-5],15) if (e>1e-5).any() else 1; 
        i=0; soglia=e.max()*.12
        while i<len(e):
            if e[i]>soglia:
                j=i
                while j<len(e) and (e[j:j+5]>soglia).any(): j+=1
                d=(j-i)*.01
                if .14<d<.7: x=a[max(0,i*h-int(.01*s)):j*h+int(.03*s)]; X=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; fr=np.fft.rfftfreq(len(x),1/s); L.append((20*np.log10(e[i:j].max()/fondo),d,(X*fr).sum()/X.sum(),f[len(E_):],i*.01,x,s))
                i=j
            i+=1
    return sorted(L,key=lambda x:-x[0])
def crepa(n,sr,R):
    """tappeto continuo fatto solo di corvi veri, appiattito: serve da corda vocale"""
    V=[(x,s) for d,_,_,f,_,x,s in versi() if d>40 and ('188287' in f or '75162' in f)]; out=np.zeros(n+sr); p=0
    while p<n:
        x,s=V[R.integers(len(V))]; x=resample_poly(x,sr//100,s//100); k=int(.02*len(x)); x=x[int(.12*len(x)):int(.8*len(x))]; w=np.hanning(len(x))**.5; out[p:p+len(x)]+=(x/np.sqrt((x**2).mean())*w)[:len(out)-p]; p+=int(len(x)*.55)
    return out[:n]
def talkbox(x,sr,R):
    """la bocca è quella della voce, la gola è quella del corvo"""
    N=1024;H=256;w=np.hanning(N); c=crepa(len(x)+N,sr,R); y=np.zeros(len(x)+N); z=np.zeros(len(x)+N)
    x=np.concatenate([x,np.zeros(N)])
    for i in range(0,len(x)-N,H):
        X=np.abs(np.fft.rfft(x[i:i+N]*w)); C=np.fft.rfft(c[i:i+N]*w); ex=gaussian_filter1d(X,7); ec=gaussian_filter1d(np.abs(C),7)+1e-6; y[i:i+N]+=np.fft.irfft(C/ec*ex)*w; z[i:i+N]+=w*w
    return (y/np.maximum(z,1e-3))[:len(x)-N]
def frase(x,sr,R,tono,corpo,soffio,inc,tempo,piano,sotto,gola):
    y,f0=T.timbro(x,sr,R,tono=tono,corpo=corpo,soffio=soffio,incerta=inc,tempo=tempo,piano=piano); r=lambda q:np.sqrt((q**2).mean()+1e-12); out=y.copy(); env=gaussian_filter1d(np.abs(y),sr*.05); fine=np.linspace(0,1,len(y))**2; debole=1-np.clip(env/(env.max()+1e-9),0,1)
    if sotto: b,_=T.timbro(x,sr,R,tono=tono*.5,corpo=corpo*.97,soffio=soffio*.5,incerta=inc*1.6,tempo=tempo,piano=piano*.7); b=T.banda(b,sr,90,2600); m=min(len(b),len(y)); out[:m]+=b[:m]/r(b)*r(y)*sotto*(.55+.6*fine[:m]+.35*debole[:m])
    if gola: g=T.banda(talkbox(y,sr,R),sr,500,6500); out+=g/r(g)*r(y)*gola*(.7+.5*fine)
    return out
def verso(sr,quale,vol,R,tono=1.):
    V=[(x,s) for d,_,_,f,t,x,s in versi() if quale in f and d>40]; x,s=V[R.integers(len(V))]; x=resample_poly(x,sr//100,int(s//100*tono)); k=int(.015*sr); x=x.copy(); x[:k]*=np.linspace(0,1,k); x[-k:]*=np.linspace(1,0,k); return x/np.sqrt((x**2).mean())*vol
def corvo2(a,sr,R,seg,chiama=0,quale='188287',stz=.4,**p):
    q=dict(tono=.84,corpo=.95,soffio=.08,inc=.7,tempo=1.04,piano=1.05,sotto=0,gola=0); q.update(p); t0=q.pop('tempo')
    x=T.recita(a,sr,R,seg,lambda x,v,i:frase(x,sr,R,tempo=t0*v,**q),1.1,.1); x=T.picco(T.banda(x,sr,85,10500),sr,2300,2.5); rr=np.sqrt((x[np.abs(x)>.01*np.abs(x).max()]**2).mean())
    if chiama: z=[]; [z.extend([verso(sr,quale,rr*.85,R),np.zeros(int(sr*R.uniform(.12,.2)))]) for _ in range(chiama)]; x=np.concatenate(z+[np.zeros(int(.22*sr)),x])
    return T.volume(T.stanza(x,sr,R,stz,.12,4200),sr)
