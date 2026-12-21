// Una partita di un caso del motore: tiene lo stato, lo salva e collega schermo e telefoni in tempo reale. Le regole stanno in motore.js.
import { DurableObject } from 'cloudflare:workers';
import { leggiCaso } from '../lib/contenuti.js';
import { campo, id } from '../lib/base.js';
import { piano, risponde } from './sospettati.js';
import * as M from './motore.js';
import * as F from './festa.js';
const GIORNO = 864e5, SOLO_TEL = new Set(['no', 'fermi', 'privato']);
export class Indagine extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get('s'); }); }
  async prepara(d) { this.s = M.nuova(d); await this.salva(); }
  async cancella() { for (const w of this.ctx.getWebSockets()) w.close(4004, 'Partita eliminata'); this.s = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  caso() { return leggiCaso(this.env, this.s.caso); }
  async fetch(rq) {
    if (!this.s) return new Response('Partita non trovata', { status: 404 }); if (this.ctx.getWebSockets().length > 14) return new Response('Troppi schermi collegati', { status: 429 });
    const C = await this.caso(), ruolo = rq.headers.get('X-Ruolo') === 'tv' ? 'tv' : 'tel', [a, b] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(b, [ruolo]); b.serializeAttachment({ ruolo, id: id() }); b.send(JSON.stringify({ t: 'stato', s: M.vista(this.s, C, ruolo), ora: Date.now() })); this.presenze();
    return new Response(null, { status: 101, webSocket: a });
  }
  invia(m, a) { const x = JSON.stringify(m); for (const w of this.ctx.getWebSockets(a)) try { w.send(x); } catch { /* già chiuso */ } }
  presenze(meno) { const n = r => this.ctx.getWebSockets(r).filter(w => w !== meno && w.readyState === 1).length; this.invia({ t: 'chi', tv: n('tv'), tel: n('tel') }); }
  async salva(E = [], da) {
    const s = this.s, C = await this.caso(), ora = Date.now(); await this.ctx.storage.put('s', s);
    for (const r of ['tv', 'tel']) if (this.ctx.getWebSockets(r).length) this.invia({ t: 'stato', s: M.vista(s, C, r, ora), ora }, r);
    for (const { solo, ...e } of E) { const m = { t: 'evento', ...e }; if (solo && da) try { da.send(JSON.stringify(m)); } catch { /* chiuso */ } else this.invia(m, SOLO_TEL.has(e.e) ? 'tel' : undefined); }
    const q = M.prossima(s, C, ora); await this.ctx.storage.setAlarm(Math.max(ora + 300, Number.isFinite(q) ? q + 120 : ora + 45 * GIORNO));
  }
  async alarm() {
    const s = this.s; if (!s) return; if (s.fase !== 'gioco' || s.fermato) { const t = Date.now() - (s.ultimo || s.creato); if (t > 40 * GIORNO) await this.ctx.storage.deleteAll(); else await this.ctx.storage.setAlarm(Date.now() + 45 * GIORNO); return; }
    await this.salva(M.sveglia(s, await this.caso(), Date.now()));
  }
  webSocketClose(w) { this.presenze(w); }
  webSocketError(w) { this.presenze(w); }
  async webSocketMessage(w, testo) {
    if (typeof testo !== 'string' || testo.length > 2000 || !this.s) return; let m; try { m = JSON.parse(testo); } catch { return; } if (!m || typeof m !== 'object') return;
    const { ruolo } = w.deserializeAttachment(), s = this.s, C = await this.caso(), ora = Date.now();
    if (ruolo === 'tv') { if (m.t !== 'pronti' || s.fase !== 'apertura' || ora - s.ultimo < 15000) return; }
    if (m.t === 'ricomincia') { if (s.fase !== 'fine') return; await this.env.DB.prepare('UPDATE partite SET iniziata = NULL, finita = NULL, esito = NULL WHERE id = ?').bind(s.id).run(); this.s = M.nuova(s); return this.salva(); }
    if (m.t === 'rileggi') { this.presenze(); return this.salva(); }
    if (m.t === 'chiedi') return this.chiedi(w, m, C);
    const prima = s.fase, E = M.mossa(s, C, m, ora);
    if (prima === 'apertura' && s.fase === 'gioco') await this.env.DB.prepare('UPDATE partite SET iniziata = ? WHERE id = ?').bind(ora, s.id).run();
    if (prima !== 'fine' && s.fase === 'fine') { const e = s.esito; await this.env.DB.prepare('UPDATE partite SET finita = ?, esito = ? WHERE id = ?').bind(ora, JSON.stringify({ punti: e.punti, titolo: e.titolo, minuti: e.minuti, aiuti: e.aiuti, risolto: e.risolto }), s.id).run(); }
    return this.salva(E, w);
  }
  async chiedi(w, m, C) {
    const s = this.s, no = msg => w.send(JSON.stringify({ t: 'evento', e: 'no', msg })), q = campo(m.q, 220), p = Object.hasOwn(C.persone?.chi || {}, m.chi ?? '') && C.persone.chi[m.chi];
    if (!p || q.length < 2 || s.fase !== 'gioco' || s.fermato || !M.interroga(s, C, Date.now())) return; if (this.occupato) return no('Una domanda alla volta: sta ancora scrivendo.');
    const d = s.dialoghi[m.chi] ||= []; if (d.some(x => piano(x.q) === piano(q))) return no('Questa l’avete già chiesta.'); if (s.domande >= 45) return no('Avete finito le domande. Adesso servono prove da mostrare.');
    this.occupato = true; s.domande++; s.chi = m.chi; s.ultimo = Date.now(); this.invia({ t: 'evento', e: 'scrive', chi: m.chi, q }); let r;
    try { r = await risponde(this.env, p, s.ammessi.includes(m.chi), d, q, C.persone.scena); } finally { this.occupato = false; }
    if (this.s !== s || s.fase !== 'gioco') return; d.push({ q, r }); if (d.length > 30) d.shift(); return this.salva([{ e: 'risponde', chi: m.chi }]);
  }
}
// Avvisa le pagine di una serata appena qualcosa cambia, così non devono chiederlo di continuo
export class Campanello extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  fetch() { if (this.ctx.getWebSockets().length > 80) return new Response('Troppi collegamenti', { status: 429 }); const [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); return new Response(null, { status: 101, webSocket: a }); }
  suona() { for (const w of this.ctx.getWebSockets()) try { w.send('nuovo'); } catch { /* chiuso */ } }
  webSocketMessage() { /* le pagine ascoltano soltanto */ }
}
export const suona = (c, sid) => sid && c.env.CAMPANELLO && c.ctx.waitUntil(c.env.CAMPANELLO.get(c.env.CAMPANELLO.idFromName(sid)).suona().catch(e => console.warn('campanello', e.message)));
export const ascolta = (c, sid) => c.env.CAMPANELLO.get(c.env.CAMPANELLO.idFromName(sid)).fetch(new Request('https://campanello.interno/', { headers: { Upgrade: 'websocket' } }));

// Una festa dal vivo, fino a trenta telefoni e uno schermo. Le regole stanno in festa.js
export class Festa extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get('s'); }); }
  async prepara(d) { await this.ctx.storage.deleteAll(); this.s = F.nuova(d); await this.salva(); }
  async cancella() { for (const w of this.ctx.getWebSockets()) w.close(4004, 'Serata eliminata'); this.s = null; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  caso() { return leggiCaso(this.env, this.s.caso); }
  chi(k) { return k && this.s ? Object.values(this.s.g).find(p => p.k === k && !p.via) : null; }
  async entra(d) { if (!this.s) return { no: 'Questa serata non esiste più.' }; const r = F.entra(this.s, await this.caso(), d, Date.now()); if (r.no) return r; await this.salva(); return { k: r.p.k, id: r.p.id }; }
  async metti(k, b) { const p = this.chi(k); if (!p) return false; await this.ctx.storage.put('v:' + p.id, b); p.volto = Date.now(); await this.salva(); return true; }
  async volto(id) { return this.s ? await this.ctx.storage.get('v:' + id) : null; }
  async fetch(rq) {
    if (!this.s) return new Response('Serata non trovata', { status: 404 }); if (this.ctx.getWebSockets().length > 90) return new Response('Troppi schermi collegati', { status: 429 });
    const h = rq.headers, tv = h.get('X-Ruolo') === 'tv', host = !tv && h.get('X-Host') === this.s.gettone, p = tv ? null : this.chi(h.get('X-Pid')), [a, b] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(b, [tv ? 'tv' : 'tel']); const t = { tv, host, pid: p?.id || null, id: id() }; b.serializeAttachment(t); b.send(JSON.stringify({ t: 'stato', s: F.vista(this.s, await this.caso(), t.pid, t.host, tv), ora: Date.now() })); return new Response(null, { status: 101, webSocket: a });
  }
  async salva(E = [], da) {
    const s = this.s, C = await this.caso(), ora = Date.now(); await this.ctx.storage.put('s', s); const W = this.ctx.getWebSockets().map(w => [w, w.deserializeAttachment()]), manda = (w, m) => { try { w.send(JSON.stringify(m)); } catch { /* chiuso */ } };
    for (const [w, t] of W) manda(w, { t: 'stato', s: F.vista(s, C, t.pid, t.host, t.tv, ora), ora });
    for (const { a, solo, ...e } of E) { const m = { t: 'evento', ...e }; if (solo && da) { manda(da, m); continue; } for (const [w, t] of W) if (a === 'tutti' || (a === 'tv' ? t.tv : t.pid === a)) manda(w, m); }
    const q = F.prossima(s); await this.ctx.storage.setAlarm(Number.isFinite(q) ? Math.max(ora + 300, q + 80) : s.fase === 'fine' && !s.pulita ? s.fine + GIORNO : (s.ultimo || s.creato || ora) + 45 * GIORNO);
  }
  async alarm() {
    const s = this.s, ora = Date.now(); if (!s) return; if (s.fase === 'fine' && !s.pulita && ora >= s.fine + GIORNO - 1000) { s.pulita = true; for (const p of Object.values(s.g)) { await this.ctx.storage.delete('v:' + p.id); p.volto = false; } return this.salva(); }
    if (!Number.isFinite(F.prossima(s))) { if (ora - (s.ultimo || s.creato) > 44 * GIORNO) await this.ctx.storage.deleteAll(); else await this.ctx.storage.setAlarm(ora + 45 * GIORNO); return; }
    const E = F.scatta(s, await this.caso(), ora); await this.chiusa(); await this.salva(E);
  }
  async chiusa() { const s = this.s; if (s.fase !== 'fine' || s.scritta) return; s.scritta = true; const e = s.esito, v = e.squadre.filter(q => q.vince).map(q => q.nome).join(' e '); await this.env.DB.prepare('UPDATE partite SET finita = ?, esito = ? WHERE id = ?').bind(Date.now(), JSON.stringify({ punti: e.squadre[0].punti, titolo: v, minuti: e.minuti, aiuti: 0, risolto: !e.fuga }), s.id).run(); }
  async webSocketMessage(w, testo) {
    if (typeof testo !== 'string' || testo.length > 1200 || !this.s) return; let m; try { m = JSON.parse(testo); } catch { return; } if (!m || typeof m !== 'object') return; const t = w.deserializeAttachment(), s = this.s; if (t.tv || (!t.host && !t.pid)) return;
    const prima = s.fase, E = F.mossa(s, await this.caso(), m, t.pid, t.host, Date.now()); for (const e of E) if (e.a == null) e.solo = true;
    if (prima === 'attesa' && s.fase === 'apertura') await this.env.DB.prepare('UPDATE partite SET iniziata = ? WHERE id = ?').bind(Date.now(), s.id).run(); await this.chiusa(); return this.salva(E, w);
  }
  webSocketClose() { /* il telefono si ricollega da solo */ }
}
