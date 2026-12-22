// Tutto l'audio nasce qui: solo la voce del Corvo è registrata, il resto è sintetizzato al momento.
const A = { ctx: null }; export default A;
const R = Math.random; let rumore, eco, vGain, fGain, mGain, aGain, coda = [], parla = false, corrente = null, ampiezza;
export const pronto = () => A.ctx?.state === 'running';
export async function accendi() {
  if (A.ctx) { await A.ctx.resume(); return pronto(); }
  const c = A.ctx = new (window.AudioContext || window.webkitAudioContext)(); 
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; comp.connect(c.destination);
  const g = v => { const x = c.createGain(); x.gain.value = v; x.connect(comp); return x; }; vGain = g(1.25); fGain = g(.75); mGain = g(.34); aGain = g(.5);
  rumore = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = (R() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
  eco = c.createConvolver(); eco.buffer = ir; const eg = c.createGain(); eg.gain.value = .5; eco.connect(eg); eg.connect(mGain);
  ampiezza = c.createAnalyser(); ampiezza.fftSize = 512; ampiezza.smoothingTimeConstant = .35; ampiezza.connect(vGain);
  await c.resume(); avviaAmbiente(); return pronto();
}
const T = () => A.ctx.currentTime;
function nota({ f = 440, tipo = 'sine', t = T(), a = .005, d = .3, v = .3, verso = fGain, eco: e = 0, filtro, f2, stacca }) {
  const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); if (stacca) o.detune.value = stacca;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); let u = o; if (filtro) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = filtro; o.connect(q); u = q; }
  u.connect(g); g.connect(verso); if (e) { const s = c.createGain(); s.gain.value = e; g.connect(s); s.connect(eco); } o.start(t); o.stop(t + a + d + .05);
}
function soffio({ t = T(), a = .002, d = .1, v = .4, f = 1500, f2, q = 1, tipo = 'bandpass', verso = fGain, eco: e = 0 }) {
  const c = A.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = rumore; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); s.connect(b); b.connect(g); g.connect(verso); if (e) { const x = c.createGain(); x.gain.value = e; g.connect(x); x.connect(eco); } s.start(t, R() * 2); s.stop(t + a + d + .05);
}
// Effetti
const FX = {
  scatto() { const t = T(); soffio({ t, d: .03, v: .9, f: 3200, q: .8 }); nota({ t, f: 190, f2: 70, d: .06, v: .5, tipo: 'square', filtro: 900 }); soffio({ t: t + .085, d: .04, v: .7, f: 2100, q: .8 }); },
  lampo() { const t = T(); soffio({ t, d: .5, v: .9, f: 5200, f2: 300, q: .4, eco: .5 }); nota({ t: t + .1, f: 2400, f2: 9000, d: 1.7, v: .035 }); FX.scatto(); },
  giusto() { const t = T(); [[220, 0], [329.6, .09], [440, .18], [554.4, .3], [659.3, .42]].forEach(([f, k]) => { nota({ t: t + k, f, d: 1.7, v: .2, tipo: 'triangle', eco: .7 }); nota({ t: t + k, f: f * 2.01, d: .7, v: .05, eco: .5 }); }); soffio({ t, d: .9, v: .07, f: 6000, f2: 9000 }); },
  prova() { const t = T(); FX.scatto(); [[293.7, .16], [440, .28], [587.3, .4]].forEach(([f, k]) => nota({ t: t + k, f, d: 1.3, v: .16, tipo: 'triangle', eco: .7 })); },
  no() { const t = T(); nota({ t, f: 104, f2: 52, d: .7, v: .6, tipo: 'sawtooth', filtro: 420, eco: .4 }); nota({ t, f: 110.8, f2: 55, d: .7, v: .4, tipo: 'sawtooth', filtro: 420 }); soffio({ t, d: .22, v: .4, f: 240, tipo: 'lowpass' }); },
  tasto(k = 0) { const t = T(); soffio({ t, d: .022, v: .32 + R() * .12, f: 2300 + R() * 900, q: 1.6 }); nota({ t, f: 170 + R() * 40, d: .025, v: .16, tipo: 'square', filtro: 700 }); if (k) nota({ t: t + .05, f: 2093, d: .9, v: .13, eco: .4 }); },
  tic() { soffio({ d: .014, v: .22, f: 3600, q: 4 }); },
  impulso(t = T()) { soffio({ t, d: .018, v: .85, f: 1900, q: 1.4 }); nota({ t, f: 420, d: .02, v: .5, tipo: 'square', filtro: 1600 }); },
  carta() { const t = T(); [0, .07, .16, .22].forEach(k => soffio({ t: t + k, a: .02, d: .1 + R() * .08, v: .25, f: 3800 + R() * 2000, f2: 1700, q: .5 })); },
  serratura() { const t = T(); [0, .09].forEach(k => { soffio({ t: t + k, d: .03, v: .7, f: 2600, q: 3 }); nota({ t: t + k, f: 900 + k * 3000, d: .06, v: .2, tipo: 'triangle' }); }); soffio({ t: t + .35, a: .05, d: .45, v: .35, f: 420, f2: 800, q: 1 }); },
  acqua() { const t = T(); for (let i = 0; i < 7; i++) nota({ t: t + R() * .7, f: 300 + R() * 500, f2: 700 + R() * 900, d: .09, v: .09, eco: .3 }); soffio({ t, a: .15, d: .7, v: .12, f: 800, f2: 1600, q: .7 }); },
  tuono(v = 1) { const t = T(); soffio({ t, a: .03, d: 3.8, v: .9 * v, f: 190, f2: 45, q: .5, tipo: 'lowpass', eco: .6 }); soffio({ t: t + .1, a: .01, d: .5, v: .3 * v, f: 700, f2: 120, q: .6 }); },
  stacca() { const t = T(); nota({ t, f: 60, f2: 28, d: 1.3, v: .7, tipo: 'sawtooth', filtro: 200 }); soffio({ t, d: .05, v: .9, f: 1200 }); },
  luce() { const t = T(); soffio({ t, d: .05, v: .8, f: 1500 }); nota({ t: t + .05, f: 100, d: 1.1, v: .14, tipo: 'sawtooth', filtro: 600 }); [.12, .22, .4].forEach(k => soffio({ t: t + k, d: .03, v: .4, f: 4000 })); },
  bip(alto) { nota({ f: alto ? 1000 : 660, d: .11, v: .22, tipo: 'sine' }); },
  lampadina(n) { nota({ f: [261.6, 311.1, 370, 440, 523.3][n], d: .5, v: .3, tipo: 'triangle', eco: .5 }); },
  nastro() { soffio({ a: .05, d: .25, v: .12, f: 2800 + R() * 1500, q: 3 }); },
  colpo() { const t = T(); nota({ t, f: 70, f2: 30, d: 2.2, v: .9, eco: .5 }); soffio({ t, d: .7, v: .4, f: 300, tipo: 'lowpass', eco: .5 }); [55, 58.3, 82.4].forEach(f => nota({ t, f, a: .02, d: 3, v: .22, tipo: 'sawtooth', filtro: 380, eco: .5 })); },
  squillo() { const t = T(); for (const k of [0, .4]) for (let i = 0; i < 9; i++) nota({ t: t + k + i * .034, f: i % 2 ? 1480 : 1245, d: .04, v: .16, tipo: 'triangle', eco: .2 }); },
  ala() { const t = T(); [0, .16, .3].forEach(k => soffio({ t: t + k, a: .04, d: .1, v: .3, f: 500, f2: 180, q: .7 })); },
};
export const fx = (n, ...a) => { if (pronto()) try { FX[n](...a); } catch (e) { console.warn(e); } };
// Pioggia, ronzio della stanza, puntina sul disco
const piste = {};
function pista(n, f) { const c = A.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = rumore; s.loop = true; g.gain.value = 0; f(c, s, g); g.connect(aGain); s.start(0, R() * 2); piste[n] = g; }
function avviaAmbiente() {
  const filtra = (tipo, f, q) => (c, s, g) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(g); };
  pista('pioggia', (c, s, g) => { const a = c.createBiquadFilter(), b = c.createBiquadFilter(); a.type = 'highpass'; a.frequency.value = 500; b.type = 'lowpass'; b.frequency.value = 3800; s.playbackRate.value = .8; s.connect(a); a.connect(b); b.connect(g); });
  pista('ventola', filtra('bandpass', 120, 2.5)); pista('vhs', filtra('highpass', 5200, .4)); pista('bagno', filtra('bandpass', 620, 1.2));
  const o = A.ctx.createOscillator(), og = A.ctx.createGain(); o.frequency.value = 100; o.type = 'sawtooth'; og.gain.value = .012; o.connect(og); piste.ronzio = A.ctx.createGain(); piste.ronzio.gain.value = 0; og.connect(piste.ronzio); piste.ronzio.connect(aGain); o.start();
  setInterval(() => { if (!pronto()) return; const p = piste.pioggia.gain.value; if (p > .02 && R() < .8) nota({ f: 900 + R() * 1900, f2: 1900 + R() * 1500, d: .03, v: p * (.05 + R() * .12), verso: aGain, eco: .15 }); }, 130);
  battito();
}
export function ambiente(v) { if (!A.ctx) return; for (const n in piste) piste[n].gain.setTargetAtTime(v[n] || 0, T(), .9); }
// Musica: un trio da notte in Re minore, improvvisato. La tensione cresce con il poco tempo.
const ACC = [[146.8, 174.6, 220, 329.6], [98, 174.6, 233.1, 293.7], [116.5, 174.6, 220, 293.7], [110, 138.6, 196, 233.1]], SCALA = [293.7, 349.2, 392, 415.3, 440, 523.3, 587.3, 698.5];
let musica = 0, tensione = 0, passo = 0; export const suona = (m, t = tensione) => { musica = m; tensione = t; };
function battito() {
  const dur = tensione > 1 ? .33 : .47; if (pronto() && musica) {
    const t = T() + .06, b = passo % 8, mis = Math.floor(passo / 8), a = ACC[mis % 4], v = musica;
    if (b === 0 && (musica > .3)) a.forEach((f, i) => { nota({ t: t + i * .02, f, a: .5, d: dur * 9, v: .055 * v, tipo: 'sawtooth', filtro: 520, verso: mGain, eco: .8, stacca: i * 4 - 6 }); });
    if (b % 2 === 0) { const f = b === 0 ? a[0] / 2 : b === 4 ? a[2] / 4 : (a[1 + (b / 2) % 3] / 4) * (R() < .3 ? 1.0595 : 1); nota({ t, f: Math.max(38, f), d: .55, v: .5 * v, tipo: 'triangle', filtro: 420, verso: mGain }); soffio({ t, d: .012, v: .04 * v, f: 900, verso: mGain }); }
    if (R() < (tensione ? .1 : .2) && b !== 0) { const f = SCALA[Math.floor(R() * 8)], k = R() < .5 ? dur / 3 * 2 : 0; nota({ t: t + k, f, d: 1.6, v: .15 * v, verso: mGain, eco: .9 }); nota({ t: t + k, f: f * 4, d: .25, v: .02 * v, verso: mGain, eco: .5 }); }
    if (b % 2 === 1) soffio({ t, a: .03, d: .09, v: .05 * v, f: 6500, q: .6, verso: mGain });
    if (tensione) { nota({ t, f: b % 2 ? 1900 : 2300, d: .02, v: .06 + tensione * .03, tipo: 'square', filtro: 3000, verso: mGain }); if (tensione > 1 && b % 4 === 0) nota({ t, f: 55, f2: 41, d: .3, v: .7, verso: mGain }); }
    passo++;
  }
  setTimeout(battito, dur * 1000);
}
// Voce: una battuta alla volta, con la musica che si abbassa sotto
const memoria = new Map(); const carica = n => { if (!memoria.has(n)) memoria.set(n, fetch(typeof n === 'string' ? n : `/co/voce/${String(n).padStart(3, '0')}.mp3`).then(r => { if (!r.ok) throw new Error('voce'); return r.arrayBuffer(); }).then(b => A.ctx.decodeAudioData(b)).catch(() => { memoria.delete(n); return null; })); if (memoria.size > 30) memoria.delete(memoria.keys().next().value); return memoria.get(n); };
let suInizio = () => {}, suFine = () => {}; export const ascolta = (i, f) => { suInizio = i; suFine = f; };
export const preparaVoci = l => { if (A.ctx) l.forEach(carica); };
export const parlando = () => parla || coda.length > 0;
export function battuta(n, extra = {}) { return new Promise(ok => { const t = Date.now(); coda = coda.filter(x => t - x.nata < 12000 || x.ferma || (x.ok(), false)); coda.push({ n, ok, nata: t, ...extra }); svolgi(); }); }
export function zitto() { coda.forEach(x => x.ok()); coda = []; if (corrente) try { corrente.stop(); } catch { /* finita */ } }
async function svolgi() {
  if (parla || !coda.length) return; parla = true; const x = coda.shift(); if (coda[0]) carica(coda[0].n);
  const b = pronto() && await carica(x.n), t = b ? T() : 0;
  suInizio(x); if (b) { mGain.gain.setTargetAtTime(.12, t, .15); aGain.gain.setTargetAtTime(.22, t, .15); await new Promise(f => { const s = corrente = A.ctx.createBufferSource(); s.buffer = b; s.connect(ampiezza); s.onended = f; s.start(); setTimeout(f, b.duration * 1000 + 900); }); corrente = null; mGain.gain.setTargetAtTime(.34, T(), .6); aGain.gain.setTargetAtTime(.5, T(), .6); }
  else await new Promise(f => setTimeout(f, 1200 + (x.testo || '').length * 55));
  suFine(x); x.ok(); await new Promise(f => setTimeout(f, x.pausa ?? 320)); parla = false; svolgi();
}
const onda = new Uint8Array(512); export function livello() { if (!ampiezza || !parla) return 0; ampiezza.getByteTimeDomainData(onda); let m = 0; for (let i = 0; i < 512; i += 2) m = Math.max(m, Math.abs(onda[i] - 128)); return Math.min(1, m / 70); }
// Un brano che gira finché serve; senza file, un valzer suonato qui
let giro = 0, disco = null; export async function brano(url) {
  const io = ++giro; if (disco) { try { disco.stop(); } catch { /* finito */ } disco = null; } if (!url || !pronto()) return; const b = url === true ? null : await carica(url); if (io !== giro) return;
  if (b) { disco = A.ctx.createBufferSource(); disco.buffer = b; disco.loop = true; const g = A.ctx.createGain(); g.gain.value = 2; disco.connect(g); g.connect(mGain); disco.start(); return; }
  const W = [[146.8, 349.2, 440, 587.3], [110, 329.6, 440, 554.4], [98, 293.7, 392, 466.2], [110, 277.2, 392, 659.3]]; for (let i = 0; io === giro; i++) { const t = T() + .05, a = W[Math.floor(i / 3) % 4], b3 = i % 3; if (b3 === 0) { nota({ t, f: a[0] / 2, d: .7, v: .8, tipo: 'triangle', verso: mGain }); nota({ t, f: a[1 + Math.floor(R() * 3)] * 2, d: 1.1, v: .28, verso: mGain, eco: .8 }); } else for (const f of a.slice(1)) nota({ t, f, d: .22, v: .13, tipo: 'triangle', verso: mGain, eco: .4 }); await new Promise(r => setTimeout(r, 400)); }
}
// Mormorio dei sospettati: sillabe senza parole, ognuno con la sua altezza
export function mormora(altezza, lettera) {
  if (!pronto() || !/[aeiouàèéìòù]/i.test(lettera)) return; const c = A.ctx, t = T(), o = c.createOscillator(), g = c.createGain(), F = { a: [800, 1200], e: [500, 1800], i: [320, 2300], o: [450, 850], u: [340, 700] }[lettera.toLowerCase().normalize('NFD')[0]] || [600, 1200], f0 = 118 * altezza * (1 + (R() - .5) * .16);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (.9 + R() * .15), t + .1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32, t + .018); g.gain.exponentialRampToValueAtTime(.001, t + .13);
  for (const f of F) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 7; o.connect(b); b.connect(g); } g.connect(fGain); const e = c.createGain(); e.gain.value = .25; g.connect(e); e.connect(eco); o.start(t); o.stop(t + .15);
}
