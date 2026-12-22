// Il motore delle indagini. Qui non c'è nessun caso: solo le regole che valgono per tutti.
// Un caso è un file JSON (vedi docs/CREARE-UN-CASO.md). Queste funzioni non toccano rete né database:
// le usano allo stesso modo il server, il controllo automatico dei casi e le prove.
const MIN = 60000, FUSO = 'Europe/Rome';
export const TIPI = {
  parola: 'scrivere una parola', numero: 'scrivere un numero', scelta: 'scegliere una risposta', ordine: 'mettere in ordine',
  oggetto: 'adottare o ritrovare un oggetto di casa dal codice a barre', misura: 'cronometrare un gesto vero', ritmo: 'battere un ritmo',
  cerca: 'trovare i dettagli in una fotografia',
  silenzio: 'stare zitti davvero', coperto: 'girare il telefono a faccia in giù e parlarsi',
};
export const FISICI = new Set(['cerca', 'oggetto', 'misura', 'ritmo', 'silenzio', 'coperto']);
export const EVENTI = new Set(['chiamata', 'messaggio', 'privato', 'voce']);
export const piano = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const lista = x => x == null ? [] : Array.isArray(x) ? x : [x];

/* ---- tempo vero ---- */
const pezzi = t => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(t)).map(p => [p.type, p.value]));
export const orario = t => { const p = pezzi(t); return `${p.hour}:${p.minute}`; };
export function domaniAlle(t, ore) {
  const p = pezzi(t), muro = Date.UTC(+p.year, p.month - 1, +p.day + 1, ore); let x = muro;
  for (let i = 0; i < 2; i++) { const q = pezzi(x); x += muro - Date.UTC(+q.year, q.month - 1, +q.day, +q.hour, +q.minute, +q.second); }
  return x;
}
/* ---- testi che cambiano con chi gioca, dove e quando ----
   {squadra} {nome1} {ora} {ora-20} {giorno} {giorno-1} {data} {annifa:10} {misura:giro} {oggetto:libro} */
export const SEGNI = /\{([a-z]+)(\d+)?(?:([+-])(\d+))?(?::([a-z0-9-]+))?\}/g;
export function riempi(testo, s, ora = Date.now()) {
  return String(testo ?? '').replace(SEGNI, (tutto, k, n, segno, q, arg) => {
    const d = segno ? (segno === '-' ? -1 : 1) * +q : 0;
    if (k === 'squadra') return s.squadra;
    if (k === 'nome') return s.nomi[n - 1] || (s.nomi.length ? s.nomi[(n - 1) % s.nomi.length] : 'uno di voi');
    if (k === 'ora') return orario(ora + d * MIN);
    if (k === 'giorno') return new Intl.DateTimeFormat('it-IT', { timeZone: FUSO, weekday: 'long' }).format(ora + d * 1440 * MIN);
    if (k === 'data') return new Intl.DateTimeFormat('it-IT', { timeZone: FUSO, day: 'numeric', month: 'long' }).format(ora + d * 1440 * MIN);
    if (k === 'annifa') return String(pezzi(ora).year - arg);
    if (k === 'misura') return s.misure[arg] == null ? 'pochi' : String(s.misure[arg]);
    if (k === 'oggetto') return s.oggetti[arg]?.nome || 'quell’oggetto';
    return tutto;
  });
}
/* ---- codici a barre veri ---- */
export function codiceVero(v) {
  const c = String(v ?? '').replace(/[\s-]/g, '');
  if (/^\d{9}[\dXx]$/.test(c)) return [...c].reduce((a, x, i) => a + (10 - i) * (/x/i.test(x) ? 10 : +x), 0) % 11 === 0;
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(c)) return false;
  const p = c.padStart(13, '0'); return [...p].reduce((a, x, i) => a + +x * (i % 2 ? 3 : 1), 0) % 10 === 0;
}
const pulisciCodice = v => { const c = String(v ?? '').replace(/[\s-]/g, '').toUpperCase(); if (/^\d{9}[\dX]$/.test(c)) { const b = '978' + c.slice(0, 9), k = (10 - [...b].reduce((a, x, i) => a + +x * (i % 2 ? 3 : 1), 0) % 10) % 10; return b + k; } return c.length === 12 ? '0' + c : c; };
/* ---- colpi: conta i gruppi, non la velocità ---- */
export function gruppi(t) {
  const x = lista(t).map(Number).filter(Number.isFinite).sort((a, b) => a - b); if (!x.length) return ''; if (x.length === 1) return '1';
  const g = x.slice(1).map((v, i) => v - x[i]), o = [...g].sort((a, b) => a - b);
  let soglia = Infinity, salto = 1.45; for (let i = 1; i < o.length; i++) { const r = o[i] / Math.max(40, o[i - 1]); if (r > salto) { salto = r; soglia = (o[i] + o[i - 1]) / 2; } }
  const r = [1]; for (const v of g) v > soglia ? r.push(1) : r[r.length - 1]++; return r.join('-');
}
/* ---- la partita ---- */
export const nuova = d => ({ id: d.id, caso: d.caso, squadra: d.squadra, nomi: d.nomi || [], codice: d.codice, gettone: d.gettone, creato: d.creato, fase: 'attesa', inizio: 0, pausa: 0, fermato: 0, ultimo: 0, tappa: null, prove: [], passi: {}, provate: {}, aiuti: {}, errori: 0, oggetti: {}, misure: {}, eventi: {}, coda: [], messaggi: [], detti: [], attese: {}, dialoghi: {}, ammessi: [], domande: 0, chi: null, scelta: {}, esito: null, fine: 0, scaduto: false });
export const minuti = (s, ora) => s.inizio ? Math.max(0, ((s.fermato || ora) - s.inizio - s.pausa) / MIN) : 0;
export const haProva = (s, p) => s.prove.some(x => x.id === p);
// Una condizione: {passi:[…], prove:[…], ammessi:2, minuti:15, tappa:'x', dopo:{passo:'x',minuti:2}, nomi:2}. Vuota vuol dire subito.
export function vale(se, s, C, ora) {
  if (!se) return true;
  return lista(se.passi).every(p => s.passi[p]) && lista(se.prove).every(p => haProva(s, p)) && (se.ammessi == null || s.ammessi.length >= se.ammessi) && (se.minuti == null || minuti(s, ora) >= se.minuti) && (se.nomi == null || s.nomi.length >= se.nomi)
    && (!se.dopo || (s.passi[se.dopo.passo] && ora - s.passi[se.dopo.passo] >= se.dopo.minuti * MIN)) && (!se.tappa || (s.tappa && C.tappe.findIndex(t => t.id === s.tappa) >= C.tappe.findIndex(t => t.id === se.tappa)));
}
export const aperto = (k, s, C, ora) => !s.passi[k] && vale(C.passi[k].se, s, C, ora);
export const interroga = (s, C, ora) => !!C.persone && vale(C.persone.se, s, C, ora);
export const puoAccusare = (s, C, ora) => vale(C.accusa.se, s, C, ora);

function trova(s, C, p, ora, E) { if (haProva(s, p) || !C.prove[p]) return; const x = C.prove[p]; s.prove.push({ id: p, ora, t: riempi(x.t, s, ora), dove: riempi(x.dove, s, ora), testo: riempi(x.testo, s, ora) }); E.push({ e: 'prova', id: p, titolo: riempi(x.t, s, ora), dove: riempi(x.dove, s, ora) }); }
function dici(s, t, ora, E) { for (const x of lista(t)) { const y = riempi(x, s, ora); s.detti.push(y); if (s.detti.length > 12) s.detti.shift(); E.push({ e: 'dice', testo: y }); } }
function premio(s, C, d, ora, E) { if (!d) return; for (const p of lista(d.prove)) trova(s, C, p, ora, E); dici(s, d.dice, ora, E); }
// Fa succedere tutto quello che deve succedere adesso: tappe nuove, telefonate, messaggi
export function scatta(s, C, ora, E = []) {
  if (s.fase !== 'gioco' || s.fermato) return E;
  for (let giri = 0, mosso = true; mosso && giri < 20; giri++) {
    mosso = false; const n = C.tappe.findIndex(t => t.id === s.tappa), t = C.tappe[n + 1];
    if (t && vale(t.se, s, C, ora)) { s.tappa = t.id; mosso = true; E.push({ e: 'tappa', id: t.id, t: t.t }); premio(s, C, t, ora, E); }
    for (const [k, e] of Object.entries(C.eventi || {})) {
      if (s.eventi[k] || !vale(e.se, s, C, ora)) continue; s.eventi[k] = ora; mosso = true;
      if (e.tipo === 'voce') dici(s, e.testo, ora, E);
      else if (e.tipo === 'messaggio') { const m = { id: k, chi: e.chi, testo: riempi(e.testo, s, ora), ora }; s.messaggi.push(m); E.push({ e: 'messaggio', chi: m.chi, testo: m.testo }); premio(s, C, e.da, ora, E); }
      else { s.coda.push({ id: k, tipo: e.tipo, chi: e.chi || '', a: e.a ? riempi(`{nome${e.a}}`, s, ora) : '', righe: lista(e.testo).map(x => riempi(x, s, ora)), su: false }); if (s.coda.length === 1) E.push({ e: e.tipo }); }
    }
  }
  return E;
}
// Fra quanto la partita deve svegliarsi da sola
export function prossima(s, C, ora) {
  if (s.fase !== 'gioco' || s.fermato) return Infinity; const q = [];
  const guarda = se => { if (se?.minuti != null) q.push(s.inizio + s.pausa + se.minuti * MIN); if (se?.dopo && s.passi[se.dopo.passo]) q.push(s.passi[se.dopo.passo] + se.dopo.minuti * MIN); };
  for (const [k, e] of Object.entries(C.eventi || {})) if (!s.eventi[k]) guarda(e.se); for (const t of C.tappe) guarda(t.se); for (const p of Object.values(C.passi)) guarda(p.se); guarda(C.persone?.se); guarda(C.accusa.se);
  if (!s.scaduto) q.push(s.inizio + s.pausa + C.durata * MIN); q.push(s.ultimo + (C.spinta || 5) * MIN);
  return Math.min(...q.filter(x => x > ora));
}
export function sveglia(s, C, ora) {
  const E = []; if (s.fase !== 'gioco' || s.fermato) return E; scatta(s, C, ora, E);
  if (!s.scaduto && minuti(s, ora) >= C.durata) { s.scaduto = true; dici(s, C.scaduto || 'L’ora è passata. Non vi caccio: finite quello che state facendo, poi voglio un nome.', ora, E); }
  else if (ora - s.ultimo >= (C.spinta || 5) * MIN - 1500 && !s.coda.length) { s.ultimo = ora; const l = C.spinte || ['Vi siete fermati. Rileggete l’ultima prova ad alta voce: spesso basta.']; dici(s, l[Object.keys(s.passi).length % l.length], ora, E); E.push({ e: 'fermi' }); }
  return E;
}
/* ---- risposte ---- */
export function giusta(p, v, s) {
  if (p.tipo === 'numero') { const n = String(v ?? '').replace(/[^\d]/g, ''); return n !== '' && lista(p.risposta).some(r => String(r).replace(/[^\d]/g, '') === n); }
  if (p.tipo === 'parola') { const x = piano(v); return !!x && lista(p.risposta).some(r => piano(r) === x || (p.contiene && ` ${x} `.includes(` ${piano(r)} `))); }
  if (p.tipo === 'scelta') return String(v) === String(p.risposta);
  if (p.tipo === 'ordine') return lista(v).join() === p.risposta.join();
  if (p.tipo === 'ritmo') return gruppi(v) === p.risposta;
  if (p.tipo === 'misura') { const n = Number(v); return n >= p.min && n <= p.max; }
  if (p.tipo === 'oggetto') return codiceVero(v) && (!p.uguale || pulisciCodice(v) === s.oggetti[p.uguale]?.codice);
  return false;
}
const perche = (p, v) => p.tipo === 'oggetto' ? (!codiceVero(v) ? 'Questo codice non torna. Ricontrollate le cifre sotto le righe.' : 'Questo è un altro oggetto. Dovete ritrovare quello che avete scelto all’inizio.')
  : p.tipo === 'misura' ? (Number(v) < p.min ? 'Troppo in fretta. Rifatelo con calma, sul serio.' : 'Ci avete messo troppo. Fermate il tempo appena finite.')
    : p.tipo === 'ritmo' ? 'Non è questo il ritmo. Lasciate più spazio tra un gruppo e l’altro.' : p.no || 'Non torna. Riguardate le prove.';
function risolvi(s, C, k, ora, E, regalo) { s.passi[k] = ora; s.ultimo = ora; s.chi = null; delete s.attese[k]; E.push({ e: 'giusto', id: k, regalo: !!regalo }); premio(s, C, C.passi[k].da, ora, E); }
// Ogni gesto dei giocatori passa di qui. Cambia lo stato e restituisce quello che gli schermi devono far vedere.
export function mossa(s, C, m, ora = Date.now()) {
  const E = [], no = msg => (E.push({ e: 'no', msg, solo: true }), E), viva = s.fase === 'gioco' && !s.fermato, p = Object.hasOwn(C.passi, m.id ?? '') ? C.passi[m.id] : null;
  switch (m.t) {
    case 'nomi': if (s.fase !== 'attesa') return E; s.nomi = lista(m.v).map(x => String(x).trim().slice(0, 24)).filter(Boolean).slice(0, 6); s.squadra = String(m.squadra ?? '').trim().slice(0, 40) || s.squadra; return E;
    case 'via': if (s.fase !== 'attesa') return E; s.fase = 'apertura'; s.ultimo = ora; E.push({ e: 'apertura' }); return E;
    case 'pronti': if (s.fase !== 'apertura') return E; Object.assign(s, { fase: 'gioco', inizio: ora, ultimo: ora }); return scatta(s, C, ora, E);
    case 'ferma': if (!viva) return E; s.fermato = ora; return E;
    case 'riprendi': { if (!s.fermato) return E; const d = ora - s.fermato; s.pausa += d; s.ultimo = ora; s.fermato = 0; for (const k of Object.keys(s.attese)) delete s.attese[k]; return scatta(s, C, ora, E); }
    case 'alza': if (viva && s.coda[0]) { s.coda[0].su = true; s.ultimo = ora; } return E;
    case 'chiudi': { if (!viva || !s.coda[0]?.su) return E; const q = s.coda.shift(), e = C.eventi[q.id]; s.ultimo = ora; if (q.tipo === 'chiamata') s.messaggi.push({ id: q.id, chi: q.chi, testo: q.righe.join(' '), ora, voce: true }); premio(s, C, e?.da, ora, E); if (s.coda[0]) E.push({ e: s.coda[0].tipo }); return scatta(s, C, ora, E); }
    case 'inizia': if (viva && p && ['silenzio', 'coperto'].includes(p.tipo) && aperto(m.id, s, C, ora)) { s.attese[m.id] = ora; s.ultimo = ora; } return E;
    case 'rotto': if (s.attese[m.id]) { delete s.attese[m.id]; s.ultimo = ora; } return E;
    case 'risposta': {
      if (!viva || !p || !aperto(m.id, s, C, ora)) return E; s.ultimo = ora;
      if (p.tipo === 'cerca') { // il dito indica un punto della fotografia, in centesimi di larghezza e di altezza
        const [x, y] = String(m.v ?? '').split(',').map(Number), l = (s.trovati ||= {})[m.id] ||= [], n = p.punti.map((q, i) => [Math.hypot(q.x - x, (q.y - y) * (p.alta || 1)) / q.r, i]).filter(q => q[0] <= 1).sort((a, b) => a[0] - b[0])[0]; if (!n) return no('Qui non c’è niente di strano. O forse sì, ma non è questo.');
        if (l.includes(n[1])) return no('Questo lo avete già guardato.'); l.push(n[1]); if (p.punti.every((q, i) => !q.serve || l.includes(i))) risolvi(s, C, m.id, ora, E); else E.push({ e: 'trovato', id: m.id }); return scatta(s, C, ora, E);
      }
      if (['silenzio', 'coperto'].includes(p.tipo)) { if (!s.attese[m.id] || ora - s.attese[m.id] < p.secondi * 1000 - 1500) return no('Non ancora.'); }
      else {
        const v = Array.isArray(m.v) ? m.v.slice(0, 40).map(x => typeof x === 'number' ? x : String(x).slice(0, 60)) : String(m.v ?? '').slice(0, 80);
        if (!giusta(p, v, s)) {
          if (FISICI.has(p.tipo)) return no(perche(p, v)); const x = p.tipo === 'parola' ? piano(v) : String(v), gia = s.provate[m.id] ||= [];
          if (gia.includes(x)) return no('Questa l’avete già provata.'); gia.push(x); s.errori++; E.push({ e: 'no', msg: perche(p, v) }); return E;
        }
        if (p.tipo === 'misura') s.misure[p.salva || m.id] = Math.round(Number(v)); if (p.tipo === 'oggetto' && !p.uguale) s.oggetti[p.salva || m.id] = { codice: pulisciCodice(v), nome: p.nome || 'l’oggetto' };
      }
      risolvi(s, C, m.id, ora, E); return scatta(s, C, ora, E);
    }
    // Nessuno resta bloccato: un gesto che in quella casa non si può fare si salta senza perdere punti
    case 'salta': if (!viva || !p || !FISICI.has(p.tipo) || !aperto(m.id, s, C, ora)) return E; if (p.tipo === 'misura') s.misure[p.salva || m.id] = p.tipico; if (p.tipo === 'oggetto' && !p.uguale) s.oggetti[p.salva || m.id] = { codice: '', nome: p.nome || 'l’oggetto' }; risolvi(s, C, m.id, ora, E, true); return scatta(s, C, ora, E);
    case 'aiuto': { if (!viva || !p || !aperto(m.id, s, C, ora)) return E; const n = s.aiuti[m.id] || 0; if (n < p.aiuti.length) { s.aiuti[m.id] = n + 1; s.ultimo = ora; } return E; }
    case 'persona': if (viva && interroga(s, C, ora) && Object.hasOwn(C.persone.chi, m.chi ?? '')) { s.chi = m.chi; s.ultimo = ora; } return E;
    case 'tutti': s.chi = null; return E;
    case 'mostra': {
      if (!viva || !interroga(s, C, ora) || !Object.hasOwn(C.persone.chi, m.chi ?? '') || !haProva(s, m.prova)) return E; const P = C.persone.chi[m.chi], x = P.prove[m.prova], a = !!x?.ammette && !s.ammessi.includes(m.chi); s.chi = m.chi; s.ultimo = ora;
      const r = riempi(x?.r || P.boh || 'Non so che cosa sia. E non vedo che cosa c’entri con me.', s, ora); (s.dialoghi[m.chi] ||= []).push({ q: s.prove.find(y => y.id === m.prova).t, r, prova: m.prova }); E.push({ e: 'risponde', chi: m.chi });
      if (a) { s.ammessi.push(m.chi); E.push({ e: 'ammette', chi: m.chi }); } premio(s, C, x?.da, ora, E); return scatta(s, C, ora, E);
    }
    case 'accusa': if (!viva || !puoAccusare(s, C, ora)) return E; s.fase = 'accusa'; s.coda = []; dici(s, C.accusa.dice, ora, E); return E;
    case 'indietro': if (s.fase === 'accusa') { s.fase = 'gioco'; s.ultimo = ora; } return E;
    case 'scelta': { const d = C.accusa.domande.find(x => x.id === m.k); if (s.fase === 'accusa' && d?.opzioni.some(o => o[0] === m.v)) s.scelta[m.k] = m.v; return E; }
    case 'conferma': if (s.fase !== 'accusa') return E; if (C.accusa.domande.some(d => !s.scelta[d.id])) return no('Manca ancora una risposta.'); verdetto(s, C, ora); E.push({ e: 'fine' }); return E;
  }
  return E;
}
function verdetto(s, C, ora) {
  const D = C.accusa.domande, ok = D.filter(d => s.scelta[d.id] === d.giusta).length, primo = s.scelta[D[0].id] === D[0].giusta, aiuti = Object.values(s.aiuti).reduce((a, b) => a + b, 0), m = Math.round(minuti(s, ora));
  const punti = Math.max(0, Math.min(100, Math.round((primo ? 40 : 0) + (primo ? (D.length > 1 ? (ok - 1) / (D.length - 1) : 1) * 40 : 0) + (primo ? Math.max(0, Math.min(10, (C.durata - m) * .8)) : 0) + 10 * s.prove.length / Object.keys(C.prove).length - aiuti * 2 - s.errori)));
  s.fase = 'fine'; s.fine = ora; s.esito = { punti, titolo: C.titoli.find(([n]) => punti >= n)[1], minuti: m, aiuti, errori: s.errori, risolto: ok === D.length, primo, risposte: D.map(d => ({ t: d.t, voi: d.opzioni.find(o => o[0] === s.scelta[d.id])[1], vero: d.opzioni.find(o => o[0] === d.giusta)[1], ok: s.scelta[d.id] === d.giusta })) };
}
const url = (C, n) => n && C.media?.[n] ? '/m/' + C.media[n] : null;
/* ---- quello che ogni schermo può sapere ---- */
export function vista(s, C, ruolo, ora = Date.now()) {
  const tel = ruolo !== 'tv', viva = ['gioco', 'accusa'].includes(s.fase), t = C.tappe.find(x => x.id === s.tappa), q = s.coda[0];
  const v = { ruolo, caso: { id: C.id, titolo: C.titolo, tema: C.tema || {} }, squadra: s.squadra, nomi: s.nomi, fase: s.fase, inizio: s.inizio, durata: C.durata * MIN, pausa: s.pausa, fermato: s.fermato, detti: s.detti.slice(-6), tappa: t ? { id: t.id, t: t.t, testo: riempi(t.testo, s, ora), n: C.tappe.indexOf(t) + 1, su: C.tappe.length } : null, ammessi: s.ammessi, chi: s.chi };
  v.prove = s.prove.map(p => { const x = C.prove[p.id]; return { ...p, forma: x.forma || 'foglio', ...(url(C, x.img) ? { img: url(C, x.img) } : {}), ...(url(C, x.audio) ? { audio: url(C, x.audio) } : {}), ...(tel && x.pagine ? { pagine: x.pagine.map(q => ({ t: riempi(q.t, s, p.ora), testo: riempi(q.testo, s, p.ora), nota: q.nota || '' })) } : {}), ...(tel && x.nastro ? { nastro: x.nastro.map(q => ({ chi: q.chi, testo: q.testo, audio: url(C, q.audio) || '' })) } : {}) }; });
  if (!tel) { v.sfondo = url(C, 'sfondo'); v.vivo = { ...(url(C, 'video-sfondo') ? { video: url(C, 'video-sfondo') } : {}), ...(C.effetto ? { effetto: C.effetto } : {}) }; v.brano = url(C, 'brano'); }
  if (!tel) v.voci = Object.fromEntries(Object.entries(C.battute || {}).filter(([, n]) => url(C, n)).map(([t, n]) => [t, url(C, n)]));
  const qa = q?.su ? url(C, C.eventi[q.id]?.audio) : null; if (q) v.evento = tel ? { ...q, audio: qa } : { audio: qa, tipo: q.tipo, chi: q.tipo === 'chiamata' ? q.chi : '', a: q.a, su: q.su, righe: q.tipo === 'chiamata' && q.su ? q.righe : [] };
  if (s.fase === 'attesa') { v.occorrente = C.occorrente || []; if (!tel) v.gettone = s.gettone; else v.codice = s.codice; }
  if (s.fase === 'apertura') v.apertura = C.apertura.map(x => riempi(x, s, ora));
  if (viva && tel) {
    v.passi = Object.entries(C.passi).filter(([k]) => aperto(k, s, C, ora)).map(([k, p]) => ({ id: k, tipo: p.tipo, t: p.t, testo: riempi(p.testo, s, ora), nota: p.nota || '', mostra: p.mostra && { ...p.mostra, testo: riempi(p.mostra.testo, s, ora) }, opzioni: p.tipo === 'scelta' ? p.opzioni : p.tipo === 'ordine' ? p.voci : undefined, secondi: p.secondi, min: p.min, max: p.max, uguale: !!p.uguale, da: s.attese[k] || 0, img: url(C, p.img) || undefined, ...(p.tipo === 'cerca' ? { trovati: (s.trovati?.[k] || []).map(i => ({ x: p.punti[i].x, y: p.punti[i].y, t: p.punti[i].t, serve: !!p.punti[i].serve })), mancano: p.punti.filter((q, i) => q.serve && !s.trovati?.[k]?.includes(i)).length } : {}), fisico: FISICI.has(p.tipo), aiuti: p.aiuti.slice(0, s.aiuti[k] || 0), restano: p.aiuti.length - (s.aiuti[k] || 0) }));
    v.messaggi = s.messaggi; v.puoAccusare = puoAccusare(s, C, ora); v.codice = s.codice; v.fatti = Object.keys(s.passi).length;
  }
  if (viva && !tel) { v.messaggi = s.messaggi.slice(-1); v.attesa = Object.entries(s.attese).map(([k, da]) => ({ tipo: C.passi[k].tipo, da, secondi: C.passi[k].secondi }))[0] || null; }
  if (viva && interroga(s, C, ora)) v.persone = Object.entries(C.persone.chi).map(([k, p]) => ({ id: k, nome: p.nome, chi: p.chi, eta: p.eta, voce: p.voce || 1, img: url(C, p.img || 'volto-' + k), ammesso: s.ammessi.includes(k), dialogo: (s.dialoghi[k] || []).slice(tel ? -14 : -1).map(x => ({ q: x.q, r: x.r, prova: !!x.prova })) }));
  if (s.fase === 'accusa') { v.accusa = C.accusa.domande.map(d => ({ id: d.id, t: d.t, opzioni: d.opzioni })); v.scelta = s.scelta; }
  if (s.fase === 'fine') { v.esito = s.esito; v.finale = C.finale.map(x => riempi(x, s, s.fine)); if (C.epilogo) { const a = domaniAlle(s.fine, C.epilogo.ore ?? 8); v.epilogo = ora >= a ? { testo: riempi(C.epilogo.testo, s, s.fine) } : { apre: a }; } }
  return v;
}
