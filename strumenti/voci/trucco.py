"""Trucco delle voci: da una lettura pulita a una persona in un posto vero.
Lavora su tre cose che tradiscono le voci sintetiche: timbro troppo regolare, pause tutte uguali, nessuna stanza intorno.
Richiede: numpy, scipy, pyworld, soundfile, ffmpeg."""
import numpy as np, pyworld as pw, subprocess, tempfile, os, soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve, resample_poly, iirpeak, lfilter
from scipy.ndimage import gaussian_filter1d
def banda(x, sr, a=None, b=None, n=2):
    if a: x = sosfiltfilt(butter(n, a, 'highpass', fs=sr, output='sos'), x)
    if b and b < sr * .48: x = sosfiltfilt(butter(n, b, 'lowpass', fs=sr, output='sos'), x)
    return x
def picco(x, sr, f, db, q=1.2):
    b, a = iirpeak(f, q, fs=sr); return x + (10 ** (db / 20) - 1) * lfilter(b, a, x)
def lento(n, R, passo): # rumore lento, tra -1 e 1 circa: serve a far respirare ogni parametro
    k = max(4, int(n / passo) + 4); v = np.interp(np.linspace(0, k - 1, n), np.arange(k), R.standard_normal(k)); return np.clip(gaussian_filter1d(v, max(1, passo / 3)), -1.6, 1.6)
def timbro(x, sr, R, tono=1., corpo=1., soffio=0., incerta=0., tremito=0., tempo=1., piano=1.):
    """tono: altezza; corpo: grandezza della gola; soffio: aria nella voce; incerta: micro-irregolarità; tremito: età; tempo: >1 più lento; piano: ampiezza della melodia"""
    x = x.astype(np.float64); f0, t = pw.harvest(x, sr, f0_floor=60, f0_ceil=520, frame_period=5.); sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr); n, K = sp.shape
    v = f0 > 0
    if v.any(): m = np.exp(np.mean(np.log(f0[v]))); f0[v] = m * (f0[v] / m) ** piano
    f0 = f0 * tono * (1 + .012 * incerta * lento(n, R, 60)) * (1 + .009 * incerta * R.standard_normal(n)) * (1 + tremito * np.sin(2 * np.pi * np.cumsum(np.full(n, .005) * (5.3 + .5 * lento(n, R, 80))) ))
    if corpo != 1: q = np.arange(K); sp = np.stack([np.exp(np.interp(q / corpo, q, np.log(r + 1e-16))) for r in sp])
    if soffio: fr = np.linspace(0, sr / 2, K); peso = np.clip((fr - 700) / 3500, 0, 1) * soffio * (1 + .35 * lento(n, R, 50))[:, None]; ap = np.clip(ap + (1 - ap) * peso, 0, 1)
    if tempo != 1: i = np.linspace(0, n - 1, int(n * tempo)); j = np.round(i).astype(int); f0, sp, ap = f0[j], np.ascontiguousarray(sp[j]), np.ascontiguousarray(ap[j])
    return pw.synthesize(f0, sp, ap, sr, 5.), f0
def gracchia(x, f0, sr, R, quanto=.5):
    """La raspa del corvo: una voce che ogni due colpi ne perde uno, più un filo d'aria tra le note"""
    n = len(x); f = np.interp(np.arange(n) / sr, np.arange(len(f0)) * .005, np.where(f0 > 0, f0, np.nan) if False else np.maximum(f0, 90)); f = gaussian_filter1d(f, sr * .01)
    fase = 2 * np.pi * np.cumsum(f / 2) / sr; d = np.clip(quanto * (1 + .55 * lento(n // 200 + 1, R, 14).repeat(200)[:n]), 0, .92); onda = .5 + .5 * np.sign(np.sin(fase)) * np.abs(np.sin(fase)) ** .55; y = x * (1 - d * onda)
    env = gaussian_filter1d(np.abs(x), sr * .006); aria = banda(R.standard_normal(n), sr, 1500, 6200) * env * (1 - onda * .8) * .95 * quanto; y = y + aria; return np.tanh(2.3 * y / (np.abs(y).max() + 1e-9)) * .7
def stanza(x, sr, R, durata=.35, bagnato=.2, scuro=4200, primi=((.011, .5), (.019, .35), (.031, .25))):
    n = int(sr * durata * 1.6); ir = R.standard_normal(n) * np.exp(-6.9 * np.arange(n) / (sr * durata)); ir = banda(ir, sr, 160, scuro); ir[:int(.006 * sr)] = 0
    for t, g in primi: ir[int(t * sr)] += g * np.abs(ir).max() * 3
    ir /= np.sqrt((ir ** 2).sum()); return np.concatenate([x, np.zeros(n // 2)]) + bagnato * fftconvolve(np.concatenate([x, np.zeros(n // 2)]), ir)[:len(x) + n // 2]
def respiro(sr, R, d=.28, f=.02): n = int(sr * d); e = np.sin(np.linspace(0, np.pi, n)) ** 1.6; return banda(R.standard_normal(n), sr, 500, 5200) * e * f
def volume(x, sr, db=-19.):
    r = np.sqrt(np.mean(x[np.abs(x) > .01 * np.abs(x).max()] ** 2) + 1e-12); x = x * 10 ** (db / 20) / r; k = np.abs(x).max(); return x * (.94 / k) if k > .94 else x
def recita(a, sr, R, seg, f, pausa=1., fiato=.3, vario=.03):
    """Rimonta le frasi: pause diverse tra loro, velocità che cambia, un respiro ogni tanto"""
    out = [np.zeros(int(.06 * sr))]
    for i, (s, e) in enumerate(seg):
        x = a[max(0, int((s - .05) * sr)):int((e + .07) * sr)].copy(); k = int(.012 * sr); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); out.append(f(x, 1 + vario * R.uniform(-1, 1), i) * 10 ** (R.uniform(-1.3, .8) / 20))
        if i + 1 < len(seg):
            g = max(.0, seg[i + 1][0] - e - .12); g = g * pausa * R.uniform(.55, 1.5) + (.0 if g < .25 else R.uniform(0, .12)); b = respiro(sr, R, R.uniform(.2, .34), .012 + .01 * R.random()) if g > .42 and R.random() < fiato else np.zeros(0); z = np.zeros(max(int(g * sr), len(b) + int(.05 * sr) if len(b) else 0)); 
            if len(b): z[-len(b) - int(.03 * sr):-int(.03 * sr)] += b
            out.append(z)
    return np.concatenate(out)
def codec(x, sr, sr2=8000, br='7950', enc='libopencore_amrnb', est='amr'):
    d = tempfile.mkdtemp(); sf.write(d + '/a.wav', x, sr)
    for e, b, c in ((enc, br, est), ('libopus', '9000', 'ogg')):
        if subprocess.run(['ffmpeg', '-y', '-loglevel', 'quiet', '-i', d + '/a.wav', '-ar', str(sr2), '-ac', '1', '-c:a', e, '-b:a', b, d + '/b.' + c]).returncode == 0: subprocess.run(['ffmpeg', '-y', '-loglevel', 'quiet', '-i', d + '/b.' + c, '-ar', str(sr), d + '/c.wav']); return sf.read(d + '/c.wav')[0]
    return x
def polvere(n, sr, R, quanti=5, forza=.05): y = np.zeros(n); i = R.integers(0, n, int(quanti * n / sr)); y[i] = R.exponential(forza, len(i)) * R.choice([-1, 1], len(i)); return banda(y, sr, 900, 7000)
def corvo(a, sr, R, seg, forza=.5):
    def f(x, v, i): y, f0 = timbro(x, sr, R, tono=.9, corpo=1.05, soffio=.28, incerta=1.3, tempo=v * 1.02, piano=1.12); return gracchia(y, f0, sr, R, forza)
    x = recita(a, sr, R, seg, f, 1.05, .12); x = picco(picco(banda(x, sr, 130, 9500), sr, 1150, 3.5), sr, 2700, 5); return volume(stanza(x, sr, R, .5, .17, 3600), sr)
def olga(a, sr, R, seg):
    x = recita(a, sr, R, seg, lambda x, v, i: timbro(x, sr, R, tono=.95, corpo=.98, soffio=.2, incerta=1.5, tremito=.013, tempo=v * 1.03)[0], 1.1, .45); x = banda(x, sr, 130, 8500); x = np.tanh(1.5 * x / np.abs(x).max()) * .7; x = stanza(x, sr, R, .3, .24, 4800); return volume(x + banda(R.standard_normal(len(x)), sr, 100, 5000) * .0016, sr)
def sandro(a, sr, R, seg):
    x = recita(a, sr, R, seg, lambda x, v, i: timbro(x, sr, R, tono=.9, corpo=.97, soffio=.15, incerta=1.2, tempo=v * .98, piano=.86)[0], 1.15, .5); x = banda(x, sr, 170, 7200); x = np.tanh(1.7 * x / np.abs(x).max()) * .7; x = stanza(x, sr, R, .42, .27, 3900); return volume(x + banda(R.standard_normal(len(x)), sr, 90, 3500) * .002, sr)
def dino(a, sr, R, seg, telefono=False):
    x = recita(a, sr, R, seg, lambda x, v, i: timbro(x, sr, R, tono=1.12, corpo=1.02, soffio=.12, incerta=1.2, tempo=v, piano=1.25)[0], 1., .35)
    if telefono: return volume(codec(picco(banda(np.tanh(2 * x / np.abs(x).max()) * .6 + R.standard_normal(len(x)) * .0025, sr, 280, 3500), sr, 1800, 4), sr), sr)
    x = banda(x, sr, 120, 8000); x = stanza(np.tanh(1.5 * x / np.abs(x).max()) * .7, sr, R, .26, .2, 4200); return volume(x + banda(R.standard_normal(len(x)), sr, 90, 4000) * .0018, sr)
def direttore(a, sr, R, seg):
    x = recita(a, sr, R, seg, lambda x, v, i: timbro(x, sr, R, tono=.98, corpo=1., soffio=.1, incerta=.9, tempo=v * 1.02, piano=1.1)[0], 1.15, .2); x = picco(picco(banda(x, sr, 210, 4700), sr, 900, 3), sr, 2300, 4); x = np.tanh(2.6 * x / np.abs(x).max()) * .6; x = stanza(x, sr, R, 1.25, .3, 2900, ((.023, .5), (.047, .4), (.083, .25))); n = len(x); return volume(x + banda(R.standard_normal(n), sr, 400, 3800) * .003 + polvere(n, sr, R, 7, .05), sr)
def banditrice(a, sr, R, seg):
    x = recita(a, sr, R, seg, lambda x, v, i: timbro(x, sr, R, tono=1.02, corpo=1., soffio=.12, incerta=1., tempo=v, piano=1.2)[0], 1., .3); x = picco(banda(x, sr, 140, 9000), sr, 3000, 3); x = np.tanh(1.6 * x / np.abs(x).max()) * .7; return volume(stanza(x, sr, R, 1.5, .24, 4200, ((.029, .5), (.051, .4), (.09, .3))), sr)
def capotreno(a, sr, R, seg):
    x = recita(a, sr, R, seg, lambda x, v, i: timbro(x, sr, R, tono=1., corpo=.96, soffio=.1, incerta=1., tempo=v * 1.02, piano=.9)[0], 1., .0); x = picco(picco(banda(x, sr, 340, 3900), sr, 1300, 5), sr, 2600, 4); x = np.tanh(4. * x / np.abs(x).max()) * .5; x = stanza(x, sr, R, .28, .3, 3300, ((.007, .8), (.013, .6), (.021, .4))); n = len(x); t = np.arange(n) / sr; treno = banda(R.standard_normal(n), sr, 45, 240) * .022 * (1 + .5 * np.sin(2 * np.pi * 1.7 * t)); g = (np.mod(t, 1.18) < .035) * 1. + (np.mod(t - .19, 1.18) < .035) * .8; treno += banda(R.standard_normal(n) * g, sr, 120, 1500) * .035; bordo = np.minimum(1, np.minimum(t, t[-1] - t) / .25); x = volume(x, sr, -19) + treno * bordo; click = np.zeros(n); click[int(.02 * sr)] = .5; return np.clip(x + banda(click, sr, 600, 3000), -.95, .95)
def salva(x, sr, f, kbps=72):
    k = int(.02 * sr); x = x.copy(); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); w = f + '.wav'; sf.write(w, x, sr); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-b:a', f'{kbps}k', f], check=True); os.remove(w)
