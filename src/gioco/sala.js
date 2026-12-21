// Una partita di «Camera oscura»: tiene il tempo, le prove e gli enigmi, e collega schermo e telefoni in tempo reale.
import { DurableObject } from 'cloudflare:workers';
import { leggi } from '../lib/contenuti.js';
import { campo, id } from '../lib/base.js';
import { piano, risponde } from './sospettati.js';
const MIN = 60000, ORA = 60 * MIN, CUE = { 30: 81, 20: 90, 15: 82, 10: 83, 5: 84, 2: 91, 1: 85 }, SPINTA = 150000;
const GIUSTO = [27, 28, 30, 31, 32, 33, 34, 36, 37], SBAGLIATO = [39, 40, 42, 43, 46, 48, 49], FERMI = [51, 52, 53, 55, 56, 57, 58, 59, 61];
const SCHERMI = { stanza: 1, tavolo: 1, nastro: 1, rullino: 2, sviluppo: 2, persone: 3, interroga: 3, video: 3 }, VIVI = new Set(['p', 'z', 'cap', 'foto', 'd', 'j', 'a', 'scrive', 'sotto', 'leva']);
const caso = a => { const b = crypto.getRandomValues(new Uint32Array(1)); return a[b[0] % a.length]; }, cifre = s => String(s).replace(/\D/g, '');
const nuovo = d => ({ ...d, fase: 'attesa', atto: 0, inizio: 0, durata: ORA, pausa: 0, fermato: 0, schermo: 'attesa', prove: [], risolti: {}, provate: {}, aiuti: {}, errori: 0, ultimo: 0, usate: [], cue: [], extra: false, fogli: 0, dialoghi: { livia: [], nico: [], corrado: [] }, chi: null, ammessi: [], domande: 0, sviluppo: null, corrente: null, scelta: {}, esito: null, nomi: d.nomi || [], tentativi: 0 });

export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get('s'); this.G = await leggi(env, 'co/gioco').catch(() => null); });
  }
  async prepara(d) { this.s = nuovo(d); await this.salva(); }
  async cancella() { for (const w of this.ctx.getWebSockets()) w.close(4004, 'Partita eliminata'); this.s = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  // Una fotografia si può aprire solo quando la partita ci è arrivata
  puo(n) { const s = this.s; if (!s) return false; if (n === 'p12') return !!s.risolti.sviluppo; if (n === 'fin1') return ['finale', 'fine'].includes(s.fase); if (/^p\d\d$/.test(n)) return s.atto >= 2 || ['p01', 'p02', 'p03', 'p07', 'p10'].includes(n); return true; }
  async fetch(rq) {
    if (!this.s) return new Response('Partita non trovata', { status: 404 });
    const ruolo = rq.headers.get('X-Ruolo') === 'tv' ? 'tv' : 'tel', [a, b] = Object.values(new WebSocketPair());
    if (this.ctx.getWebSockets().length > 14) return new Response('Troppi schermi collegati', { status: 429 });
    this.ctx.acceptWebSocket(b, [ruolo]); b.serializeAttachment({ ruolo, id: id() });
    b.send(JSON.stringify({ t: 'stato', s: await this.vista(ruolo), ora: Date.now() })); await this.presenze();
    return new Response(null, { status: 101, webSocket: a });
  }
  invia(m, a) { const x = JSON.stringify(m); for (const w of this.ctx.getWebSockets(a)) try { w.send(x); } catch { /* già chiuso */ } }
  dette(l) { return l.map(n => ({ n, testo: this.G?.voci[n - 1] || '' })); }
  voce(...n) { this.invia({ t: 'voce', n: this.dette(n.flat()) }, 'tv'); }
  poi(...n) { this.invia({ t: 'dopo', n: this.dette(n) }, 'tv'); }
  una(lista) { const l = lista.filter(x => !this.s.usate.includes(x)), n = caso(l.length ? l : lista); this.s.usate.push(n); if (this.s.usate.length > 40) this.s.usate.shift(); return n; }
  async presenze(meno) { const n = r => this.ctx.getWebSockets(r).filter(w => w !== meno && w.readyState === 1).length; this.invia({ t: 'chi', tv: n('tv'), tel: n('tel') }); }
  resta(ora = Date.now()) { const s = this.s; return s.inizio ? Math.max(0, s.inizio + s.durata + s.pausa - (s.fermato || ora)) : s.durata; }
  async vista(ruolo) {
    const s = this.s, G = await leggi(this.env, 'co/gioco'), tel = ruolo === 'tel';
    const v = { ruolo, squadra: s.squadra, nomi: s.nomi, fase: s.fase, atto: s.atto, schermo: s.schermo, inizio: s.inizio, durata: s.durata, pausa: s.pausa, fermato: s.fermato, fogli: s.fogli, extra: s.extra, chi: s.chi, corrente: s.corrente && { fatte: s.corrente.fatte, da: s.corrente.da, ...(tel ? {} : { serie: s.corrente.serie }) }, scelta: s.scelta, ammessi: s.ammessi, sviluppo: s.sviluppo && { ...s.sviluppo, giusto: undefined }, puoAccusare: s.atto === 3, pronto: s.pronto || false,
      prove: s.prove.map(p => { const [t, dove, testo] = G.prove[p]; return { id: p, t, dove, testo }; }), risolti: Object.keys(s.risolti),
      enigmi: Object.entries(G.enigmi).filter(([k, e]) => e.atto <= s.atto && (e.atto > 1 || s.prove.includes(k))).map(([k, e]) => ({ id: k, t: e.t, tipo: e.tipo, cifre: e.cifre, atto: e.atto, fogli: e.fogli, fatto: !!s.risolti[k], aiuti: e.aiuti.slice(0, s.aiuti[k] || 0), restano: e.aiuti.length - (s.aiuti[k] || 0) })),
      dialoghi: Object.fromEntries(Object.entries(s.dialoghi).map(([k, d]) => [k, d.slice(tel ? -12 : -1)])),
      sospettati: Object.fromEntries(Object.entries(G.sospettati).map(([k, p]) => [k, { nome: p.nome, chi: p.chi, eta: p.eta, voce: p.voce }])) };
    if (tel) v.codice = s.codice; else { v.gettone = s.gettone; v.punti = G.punti; }
    if (s.fase === 'accusa') v.accusa = { come: G.accusa.comi, perche: G.accusa.perchi };
    if (!tel && s.atto === 3) v.video = G.video;
    if (!tel && s.prove.includes('nastro')) v.impulsi = G.enigmi.nastro.risposta[0];
    if (tel && s.prove.includes('nastro')) v.numero = G.enigmi.nastro.cifre;
    if (!tel && s.fase === 'attesa') v.benvenuto = this.dette([1, 2, 3, 4, 5, 7]);
    if (!tel && s.fase === 'film') v.introduzione = this.dette([8, 9, 10, 11, 12, 13, 14, 15]);
    if (s.esito) { v.esito = { ...s.esito, voci: this.dette(s.esito.voci) }; v.finale = G.finale.map(([i, x, n]) => [i, x, n && this.dette([n])[0]]); if (!tel) v.saluti = this.dette([107, 108, 109]); }
    return v;
  }
  async salva() {
    const s = this.s; await this.ctx.storage.put('s', s);
    for (const r of ['tv', 'tel']) if (this.ctx.getWebSockets(r).length) this.invia({ t: 'stato', s: await this.vista(r), ora: Date.now() }, r);
    await this.sveglia();
  }
  // Il prossimo momento in cui la partita deve fare qualcosa da sola
  async sveglia() {
    const s = this.s, ora = Date.now(); let q;
    if (s.fase === 'film') q = s.film + 170000;
    else if (['gioco', 'accusa'].includes(s.fase) && s.inizio && !s.fermato) {
      const fine = s.inizio + s.durata + s.pausa, m = Object.keys(CUE).map(Number).filter(x => !s.cue.includes(x) && fine - x * MIN > ora).map(x => fine - x * MIN);
      q = Math.min(fine, ...m, ...(s.fase === 'gioco' ? [Math.max(ora + 1000, s.ultimo + SPINTA)] : []));
    } else q = ora + 45 * 24 * ORA;
    await this.ctx.storage.setAlarm(Math.max(q, ora + 250));
  }
  async alarm() {
    const s = this.s, ora = Date.now(); if (!s) return;
    if (['attesa', 'fine'].includes(s.fase) || s.fermato) { if (ora - (s.ultimo || s.creato) > 40 * 24 * ORA) return this.ctx.storage.deleteAll(); return this.sveglia(); }
    if (s.fase === 'film') { await this.via(); return this.salva(); }
    if (!s.inizio) return this.sveglia();
    const r = this.resta(ora), m = Math.round(r / MIN);
    if (r <= 400) {
      if (!s.extra) { s.extra = true; s.durata += 5 * MIN; s.cue = s.cue.filter(x => x > 5).concat(5); this.voce(86, 87); this.invia({ t: 'evento', e: 'extra' }); if (s.fase === 'gioco') await this.accusa(); }
      else if (s.fase === 'accusa') { this.voce(86); await this.verdetto(); }
      else await this.accusa();
      return this.salva();
    }
    const c = Object.keys(CUE).map(Number).find(x => !s.cue.includes(x) && Math.abs(r - x * MIN) < 4000);
    if (c) { s.cue.push(...Object.keys(CUE).map(Number).filter(x => x >= c && !s.cue.includes(x))); this.voce(CUE[c]); this.invia({ t: 'evento', e: 'minuti', m }); }
    else if (s.fase === 'gioco' && ora - s.ultimo >= SPINTA - 1500) { s.ultimo = ora; const conta = (s.schermo === 'nastro' || (s.atto === 2 && s.risolti.ora && !s.risolti.bottiglia)) && !s.usate.includes(60); if (conta) s.usate.push(60); this.voce(conta ? 60 : this.una(FERMI)); this.invia({ t: 'evento', e: 'fermi' }, 'tel'); }
    return this.salva();
  }
  async via() { const s = this.s; if (s.fase !== 'film') return; const ora = Date.now(); Object.assign(s, { fase: 'gioco', atto: 1, schermo: 'stanza', inizio: ora, ultimo: ora, fogli: 1 }); this.voce(80); await this.env.DB.prepare('UPDATE partite SET iniziata = ? WHERE id = ?').bind(ora, s.id).run(); }
  async prova(p, G) { const s = this.s; if (s.prove.includes(p) || !G.prove[p]) return false; s.prove.push(p); s.ultimo = Date.now(); const [t, dove, testo] = G.prove[p]; this.invia({ t: 'evento', e: 'prova', id: p, titolo: t, dove, testo }); return true; }
  gira(n, G) { const s = this.s; if (s.fogli >= n) return; s.fogli = n; this.invia({ t: 'evento', e: 'fogli', n }); }
  async webSocketClose(w) { await this.presenze(w); }
  async webSocketError(w) { await this.presenze(w); }
  async webSocketMessage(w, testo) {
    if (typeof testo !== 'string' || testo.length > 1500 || !this.s) return; let m; try { m = JSON.parse(testo); } catch { return; }
    const { ruolo } = w.deserializeAttachment(), s = this.s;
    // Gesti in diretta: passano e basta
    if (m.l) { if (VIVI.has(m.l)) for (const x of this.ctx.getWebSockets(ruolo === 'tv' ? 'tel' : 'tv')) try { x.send(testo); } catch { /* chiuso */ } return; }
    const G = await leggi(this.env, 'co/gioco'), ora = Date.now(), dice = (e, x = {}) => w.send(JSON.stringify({ t: 'evento', e, ...x })), viva = s.fase === 'gioco' && !s.fermato;
    if (ruolo === 'tv') {
      if (m.t === 'filmfinito' && s.fase === 'film' && ora - s.film > 20000) { await this.via(); return this.salva(); }
      if (m.t === 'trova' && viva && s.atto === 1 && ['aspiratore', 'mensola', 'cassetto', 'nastro', 'cestino', 'stampe'].includes(m.p)) return this.trova(m.p, G);
      if (m.t === 'finefilm' && s.fase === 'finale') { s.fase = 'fine'; s.schermo = 'giornale'; return this.salva(); }
      return;
    }
    switch (m.t) {
      case 'nomi': if (s.fase !== 'attesa') return; s.nomi = (Array.isArray(m.v) ? m.v : []).slice(0, 6).map(x => campo(x, 24)).filter(Boolean); s.squadra = campo(m.squadra, 40) || s.squadra; return this.salva();
      case 'via': if (s.fase !== 'attesa') return; if (!this.ctx.getWebSockets('tv').length) return dice('no', { msg: 'Prima apri lo schermo sulla TV.' }); Object.assign(s, { fase: 'film', film: ora, schermo: 'film', ultimo: ora }); return this.salva();
      case 'salta': if (s.fase === 'film') { await this.via(); return this.salva(); } if (s.fase === 'finale') { s.fase = 'fine'; s.schermo = 'giornale'; return this.salva(); } return;
      case 'ferma': if (s.fase !== 'gioco' || s.fermato) return; s.fermato = ora; this.voce(88); return this.salva();
      case 'riprendi': if (!s.fermato) return; s.pausa += ora - s.fermato; s.ultimo = ora; s.fermato = 0; this.voce(89); return this.salva();
      case 'ripeti': this.invia({ t: 'ripeti' }, 'tv'); return;
      case 'ricomincia': if (s.fase !== 'fine') return; this.s = nuovo({ id: s.id, codice: s.codice, gettone: s.gettone, squadra: s.squadra, nomi: s.nomi, creato: s.creato }); return this.salva();
      case 'schermo': if (!viva || !(SCHERMI[m.v] <= s.atto) || s.corrente) return; if (m.v === 'tavolo' && !s.prove.includes('cassetto')) return; if (m.v === 'nastro' && !s.prove.includes('nastro')) return; if (m.v === 'interroga') return; s.schermo = m.v; return this.salva();
      case 'interroga': return this.interroga(m, viva, G, dice);
      case 'aiuto': return this.aiuto(m.id, viva, G);
      case 'risposta': return this.risposta(m, viva, G, dice);
      case 'immergi': { const v = s.sviluppo; if (!viva || s.atto !== 2 || !v || v.da || s.risolti.sviluppo) return; v.da = ora; v.esito = null; s.ultimo = ora; s.schermo = 'sviluppo'; return this.salva(); }
      case 'togli': return this.togli(m, viva, G);
      case 'leva': return this.leva(m, G);
      case 'accusa': if (!viva || s.atto !== 3) return; await this.accusa(); return this.salva();
      case 'indietro': if (s.fase !== 'accusa' || s.extra) return; s.fase = 'gioco'; s.schermo = 'persone'; s.ultimo = ora; return this.salva();
      case 'scelta': { if (s.fase !== 'accusa') return; const ok = { chi: Object.keys(G.sospettati), come: G.accusa.comi.map(x => x[0]), perche: G.accusa.perchi.map(x => x[0]) }[m.k]; if (!ok?.includes(m.v)) return; const intera = s.scelta.chi && s.scelta.come && s.scelta.perche; s.scelta[m.k] = m.v; if (!intera && s.scelta.chi && s.scelta.come && s.scelta.perche) this.voce(96); return this.salva(); }
      case 'conferma': if (s.fase !== 'accusa') return; if (!s.scelta.chi || !s.scelta.come || !s.scelta.perche) { this.voce(95); return; } await this.verdetto(); return this.salva();
    }
  }
  async trova(p, G) {
    const s = this.s; if (!await this.prova(p, G)) return;
    if (p === 'cestino' || p === 'cassetto') this.gira(3, G);
    if (p === 'nastro') this.gira(3, G);
    if (s.prove.length === 1) this.voce(33); else if (p === 'cassetto' && !s.usate.includes(22)) { s.usate.push(22); this.voce(22); }
    return this.salva();
  }
  sbaglia(msg, costa = true) { const s = this.s; s.errori++; s.ultimo = Date.now(); if (costa) { s.durata -= MIN; s.usate.includes(44) ? this.voce(this.una(SBAGLIATO)) : (s.usate.push(44), this.voce(38, 44)); } else this.voce(this.una(SBAGLIATO)); this.invia({ t: 'evento', e: 'no', msg, costa }); }
  async risposta(m, viva, G, dice) {
    const s = this.s, e = G.enigmi[m.id]; if (!viva || !e || e.atto > s.atto || s.risolti[m.id] || e.tipo === 'sviluppo') return;
    if (e.atto === 1 && !s.prove.includes(m.id)) return;
    let v = String(m.v ?? '').slice(0, 60); v = e.tipo === 'coppia' ? cifre(v.replace('-', '|')) && v.split('-').map(Number).sort((a, b) => a - b).join('-') : e.tipo === 'qr' ? v.toUpperCase().replace(/[^A-Z0-9-]/g, '') : cifre(v);
    const buone = e.tipo === 'qr' ? [G.qr] : e.risposta; if (!v) return;
    if (e.tipo !== 'qr' && (s.provate[m.id] || []).includes(v)) { this.voce(45); return dice('no', { msg: 'Questa risposta l’avete già provata.' }); }
    if (!buone.includes(v)) { (s.provate[m.id] ||= []).push(v); if (e.tipo === 'qr') return dice('no', { msg: 'Questo codice non fa parte del caso.' }); const n = s.provate[m.id].length; this.sbaglia(n === 1 && m.id !== 'nastro' ? 'Non è così.' : 'Non è così. Un minuto in meno.', n > 1); return this.salva(); }
    await this.risolvi(m.id, G); return this.salva();
  }
  async risolvi(k, G, regalo = false) {
    const s = this.s; s.risolti[k] = Date.now(); s.ultimo = Date.now(); this.invia({ t: 'evento', e: 'giusto', id: k });
    const dopo = { cassetto: ['rullino'], nastro: ['segreteria'], sviluppo: ['scatto12'], ora: ['ora'], copie: ['copie'], bottiglia: ['bottiglia'], video: ['video'], registro: ['registro'] }[k];
    const fatti = x => x.every(y => s.risolti[y]); let voci = regalo ? [] : [this.una(GIUSTO)];
    for (const p of dopo) await this.prova(p, G);
    if (s.atto === 1 && fatti(['cassetto', 'nastro'])) {
      for (const p of ['aspiratore', 'mensola', 'cestino', 'stampe']) if (!s.prove.includes(p)) s.prove.push(p);
      s.atto = 2; s.schermo = 'rullino'; const pel = caso([0, 1, 2]), gr = caso([0, 1, 2, 3]); s.sviluppo = { pellicola: G.sviluppo.pellicole[pel], gradi: G.sviluppo.gradi[gr], giusto: G.sviluppo.tabella[pel][gr], da: 0, esito: null }; this.gira(5, G); voci.push(16, 17);
    } else if (s.atto === 2 && fatti(['sviluppo', 'ora', 'copie', 'bottiglia'])) {
      s.atto = 3; s.schermo = 'persone'; this.gira(8, G); const r = this.resta() / MIN; voci.push(18, 19); if (r > 34) voci.unshift(29); else if (r < 20) voci.push(93);
      if (r > 27) s.buio = true;
    } else if (k === 'sviluppo') s.schermo = 'rullino';
    this.voce(voci); this.pronti();
  }
  pronti() { const s = this.s; if (s.pronto || s.atto !== 3) return; if (s.risolti.video && s.risolti.registro && s.ammessi.length >= 2) { s.pronto = true; this.voce(24); } }
  async togli(m, viva, G) {
    const s = this.s, v = s.sviluppo; if (!viva || !v?.da || s.risolti.sviluppo) return;
    const sec = (Date.now() - v.da) / 1000, moto = Math.min(1, Math.max(0, +m.moto || 0)), d = sec - v.giusto; if (sec < 3) return;
    v.da = 0; s.ultimo = Date.now(); s.tentativi++;
    if (moto < .45) v.esito = 'macchie'; else if (d < -4.5) v.esito = 'chiara'; else if (d > 4.5) v.esito = 'nera'; else v.esito = 'giusta';
    if (v.esito === 'giusta') { this.invia({ t: 'evento', e: 'sviluppata' }); await this.risolvi('sviluppo', G); }
    else { this.voce(this.una([40, 42, 46, 49])); this.invia({ t: 'evento', e: 'no', msg: { macchie: 'È venuta a macchie: la vaschetta va mossa per tutto il tempo.', chiara: 'Troppo presto: l’immagine è rimasta pallida.', nera: 'Troppo tardi: il foglio è diventato nero.' }[v.esito] }); }
    return this.salva();
  }
  async aiuto(k, viva, G) {
    const s = this.s, e = G.enigmi[k], n = (s.aiuti[k] || 0) + 1; if (!viva || !e || e.atto > s.atto || s.risolti[k] || n > e.aiuti.length) return; if (e.atto === 1 && !s.prove.includes(k)) return;
    s.aiuti[k] = n; s.ultimo = Date.now(); this.voce(n === 1 ? 62 : n === 2 ? 63 : 65);
    if (n === 3 && ['sviluppo', 'registro'].includes(k)) { if (s.sviluppo) s.sviluppo.da = 0; await this.risolvi(k, G, true); }
    return this.salva();
  }
  async interroga(m, viva, G, dice) {
    const s = this.s, p = Object.hasOwn(G.sospettati, m.chi) && G.sospettati[m.chi]; if (!viva || s.atto !== 3 || !p || s.corrente) return; const d = s.dialoghi[m.chi];
    if (!m.q && !m.prova) { const nuovo = !d.length && s.chi !== m.chi; s.chi = m.chi; s.schermo = 'interroga'; if (nuovo) this.voce({ livia: 69, nico: 70, corrado: 71 }[m.chi]); return this.salva(); }
    if (this.occupato) return dice('no', { msg: 'Una domanda alla volta: sta ancora rispondendo.' });
    const x = m.prova && (s.prove.includes(m.prova) || ['foglio 6', 'foglio 7'].includes(G.prove[m.prova]?.[1])) ? m.prova : null, q = x ? '' : campo(m.q, 220); if (!x && q.length < 2) return;
    s.chi = m.chi; s.schermo = 'interroga'; s.ultimo = Date.now();
    let r, ammette = false;
    if (x) { const c = p.prove[x]; r = c?.r || caso(['Non so che cosa sia. E non vedo che cosa c’entri con me.', 'Interessante. Ma non ho niente da dire, su questo.', 'Se pensate che voglia dire qualcosa, ditemi voi che cosa.']); ammette = !!c?.ammette && !s.ammessi.includes(m.chi); }
    else {
      if (s.domande >= 45) return dice('no', { msg: 'Avete fatto tutte le domande possibili. Ora servono prove da mostrare.' });
      if (d.some(y => piano(y.q) === piano(q))) { this.voce(78); return dice('no', { msg: 'Questa domanda l’avete già fatta.' }); }
      this.occupato = true; this.invia({ t: 'evento', e: 'domanda', chi: m.chi, q }); s.domande++;
      try { r = await risponde(this.env, p, s.ammessi.includes(m.chi), d, q); } finally { this.occupato = false; }
      if (s.fase !== 'gioco') return;
    }
    if (x && !s.prove.includes(x)) s.prove.push(x);
    const nome = x && G.prove[x][0]; d.push({ q: x ? `Mostrate: ${nome}` : q, r, prova: x || undefined, n: s.domande }); if (d.length > 30) d.shift();
    this.invia({ t: 'evento', e: 'risposta', chi: m.chi, q: x ? nome : q, r, prova: !!x });
    if (ammette) { s.ammessi.push(m.chi); await this.prova(m.chi + '-parla', G); this.poi(p.prove[x].voce || caso([28, 34, 35])); this.pronti(); if (s.buio && s.ammessi.length === 1) this.spegni(); }
    else if (!x && d.length === 3) this.poi({ livia: 75, nico: 76, corrado: 77 }[m.chi]);
    else if (x && !p.prove[x] && !s.usate.includes(79)) { s.usate.push(79); this.poi(79); }
    return this.salva();
  }
  // La complicazione per chi corre: salta la corrente
  spegni() { const s = this.s; s.buio = false; const g = []; while (g.length < 5) { const n = caso([0, 1, 2, 3, 4]); if (n !== g.at(-1)) g.push(n); } s.corrente = { serie: g, fatte: 0, da: Date.now() + 9000 }; }
  async leva(m, G) {
    const s = this.s, c = s.corrente; if (!c || s.fase !== 'gioco') return; s.ultimo = Date.now();
    if (+m.v === c.serie[c.fatte]) { c.fatte++; if (c.fatte >= c.serie.length) { s.corrente = null; this.invia({ t: 'evento', e: 'luce' }); this.voce(37); } } else { c.fatte = 0; this.invia({ t: 'evento', e: 'scossa' }); }
    return this.salva();
  }
  async accusa() { const s = this.s; s.fase = 'accusa'; s.schermo = 'accusa'; s.corrente = null; this.voce(s.extra ? [94] : [21, 94]); }
  async verdetto() {
    const s = this.s, G = await leggi(this.env, 'co/gioco'), A = G.accusa, c = s.scelta, chi = c.chi === A.chi, come = c.come === A.come, perche = c.perche === A.perche, resta = this.resta();
    const aiuti = Object.values(s.aiuti).reduce((a, b) => a + b, 0), punti = Math.max(0, Math.min(100, Math.round((chi ? 40 : 0) + (chi && come ? 18 : 0) + (chi && perche ? 18 : 0) + (chi ? Math.min(14, (s.extra ? 0 : resta / MIN) * .9) : 0) + Math.min(10, s.prove.length * .5) - aiuti * 2.5 - s.errori * 1.5)));
    const titolo = G.titoli.find(([n]) => punti >= n)[1], minuti = Math.round(((s.fermato || Date.now()) - s.inizio - s.pausa) / MIN);
    s.esito = { chi, come, perche, punti, titolo, aiuti, errori: s.errori, minuti, prove: s.prove.length, tot: Object.keys(G.prove).length, scelta: { chi: G.sospettati[c.chi]?.nome || 'Nessuno' }, vero: { chi: G.sospettati[A.chi].nome, come: G.accusa.comi.find(x => x[0] === A.come)[1], perche: G.accusa.perchi.find(x => x[0] === A.perche)[1] }, resta };
    s.fase = 'finale'; s.schermo = 'finale';
    s.esito.voci = [98, chi && come && perche ? 99 : chi && come ? 101 : chi ? 100 : 103, ...(chi && !s.extra && resta < 70000 ? [102] : []), 104];
    await this.env.DB.prepare('UPDATE partite SET finita = ?, esito = ? WHERE id = ?').bind(Date.now(), JSON.stringify({ punti, titolo, minuti, aiuti, risolto: chi && come && perche }), s.id).run();
  }
}
