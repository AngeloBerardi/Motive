import onnxruntime as ort,numpy as np,re,espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
EspeakWrapper.set_library(espeakng_loader.get_library_path())
try: EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
except AttributeError: EspeakWrapper.data_path=espeakng_loader.get_data_path()
from phonemizer import phonemize
D='/percorso/kokoro-multi-lang-v1_0/';S=ort.InferenceSession(D+'model.onnx',providers=['CPUExecutionProvider']);TK={}
for l in open(D+'tokens.txt',encoding='utf8').read().split('\n'):
    if l.strip():
        k,v=l.rsplit(' ',1); TK[k if k else ' ']=int(v)
V=np.fromfile(D+'voices.bin',np.float32).reshape(-1,510,1,256)
def fon(t):
    t=t.replace('’',"'"); p=phonemize(t,language='it',backend='espeak',preserve_punctuation=True,with_stress=True,punctuation_marks=';:,.!?…',language_switch='remove-flags')
    for a,b in [('dʒ','ʤ'),('tʃ','ʧ'),('ts','ʦ'),('dz','ʣ'),('ː','ː'),('^',''),('-',''),('ɾ','ɾ')]: p=p.replace(a,b)
    return p.strip()
def dici(t,sid,vel=1.,mix=None):
    p=fon(t); ids=[TK[c] for c in p if c in TK]; st=V[sid][min(len(ids),509)] if mix is None else sum(w*V[k][min(len(ids),509)] for k,w in mix)
    f={i.name:x for i,x in zip(S.get_inputs(),[np.array([[0,*ids,0]],np.int64),st.astype(np.float32),np.array([vel],np.float32)])}
    return S.run(None,f)[0].reshape(-1),24000
