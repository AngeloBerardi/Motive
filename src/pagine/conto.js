import { html, campo, emailValida, id, adesso, freno, ip, vai, Errore, impronta, data, dataOra, json, annota, GIORNO } from '../lib/base.js';
import { sito } from './telaio.js';
import { apri, chiudi, chiaveValida, nuovaImpronta, verifica, nuovoRecupero } from '../lib/sessione.js';
import { invia, postaAttiva } from '../lib/posta.js';
const dopo = v => /^\/(?!\/)[\w\-/?=&.%]*$/.test(v || '') ? v : '/libreria';
const senzaJs = html`<noscript><p class="avviso no">Per proteggere la tua password serve JavaScript. Attivalo e ricarica la pagina.</p></noscript>`;
const cassetta = (c, titolo, corpo, stato = 200) => sito(c, { titolo, stato, js: ['chiave'], corpo: html`<section class="largo accesso">${corpo}</section>` });
const allarme = e => e && html`<p class="avviso no" role="alert">${e}</p>`;
const pw = (et, nome, auto) => html`<label>${et}<input type="password" data-password="${nome}" autocomplete="${auto}" minlength="10" maxlength="200" required></label>`;
export const accedi = (c, e, v = {}) => cassetta(c, 'Accedi', html`<h1>Accedi</h1>${allarme(e)}${senzaJs}<form method="post" action="/accedi" class="modulo" data-chiavi><input type="hidden" name="poi" value="${dopo(v.poi || c.url.searchParams.get('poi'))}"><label>Email<input type="email" name="email" autocomplete="username" value="${v.email || ''}" required autofocus></label>${pw('Password', 'chiave', 'current-password')}<button class="tasto">Accedi</button></form><p><a href="/recupero">Password dimenticata</a></p><p>Non hai un account? <a href="/registrati?poi=${encodeURIComponent(dopo(v.poi || c.url.searchParams.get('poi')))}">Crealo adesso</a></p>`, e ? 422 : 200);
export async function accediInvia(c) {
  const f = await c.rq.formData(), email = campo(f.get('email')).toLowerCase(), k = String(f.get('chiave') || ''), poi = dopo(f.get('poi'));
  await freno(c.env, 'accedi|' + ip(c.rq), 30, 900); await freno(c.env, 'accedi|' + email, 10, 900);
  const u = await c.env.DB.prepare('SELECT * FROM utenti WHERE email = ?').bind(email).first();
  if (!await verifica(u, chiaveValida(k) ? k : 'x') || !u) return accedi(c, 'Email o password non corrette.', { email, poi });
  if (u.sospeso) return accedi(c, 'Questo account è sospeso. Scrivi all’assistenza.', { email, poi });
  return vai(poi === '/libreria' && u.ruolo === 'admin' ? '/gestione' : poi, { 'Set-Cookie': await apri(c.env, u.id, c.rq) });
}
export const registrati = (c, e, v = {}) => cassetta(c, 'Crea un account', html`<h1>Crea un account</h1><p>Serve a tenere insieme i tuoi casi, i materiali e le serate. Chi inviti non deve registrarsi.</p>${allarme(e)}${senzaJs}<form method="post" action="/registrati" class="modulo" data-chiavi><input type="hidden" name="poi" value="${dopo(v.poi || c.url.searchParams.get('poi'))}"><label>Nome<input name="nome" autocomplete="name" maxlength="80" value="${v.nome || ''}" required autofocus></label><label>Email<input type="email" name="email" autocomplete="username" maxlength="200" value="${v.email || ''}" required></label>${pw('Password', 'chiave', 'new-password')}<small>Almeno 10 caratteri.</small><label class="spunta"><input type="checkbox" name="condizioni" value="1" required><span>Ho almeno 16 anni e accetto le <a href="/condizioni" target="_blank">condizioni</a>. Ho letto l’<a href="/privacy" target="_blank">informativa privacy</a>.</span></label><button class="tasto">Crea l’account</button></form><p>Hai già un account? <a href="/accedi">Accedi</a></p>`, e ? 422 : 200);
export async function registratiInvia(c) {
  const f = await c.rq.formData(), v = { nome: campo(f.get('nome'), 80), email: campo(f.get('email'), 200).toLowerCase(), poi: dopo(f.get('poi')) }, k = String(f.get('chiave') || '');
  if (!v.nome || !emailValida(v.email) || !f.get('condizioni')) return registrati(c, 'Controlla nome ed email e accetta le condizioni.', v);
  if (!chiaveValida(k)) return registrati(c, 'La password non è arrivata nel modo giusto. Ricarica la pagina e riprova.', v);
  await freno(c.env, 'registrati|' + ip(c.rq), 8, 3600);
  if (await c.env.DB.prepare('SELECT 1 AS x FROM utenti WHERE email = ?').bind(v.email).first()) return registrati(c, 'Esiste già un account con questa email. Accedi, o recupera la password.', v);
  const u = id(), s = await nuovaImpronta(k);
  await c.env.DB.prepare('INSERT INTO utenti (id, email, nome, sale, impronta, creato) VALUES (?, ?, ?, ?, ?, ?)').bind(u, v.email, v.nome, s.sale, s.impronta, adesso()).run();
  return vai(v.poi + (v.poi.includes('?') ? '&' : '?') + 'ok=benvenuto', { 'Set-Cookie': await apri(c.env, u, c.rq) });
}
export const esci = async c => vai('/?ok=uscito', { 'Set-Cookie': await chiudi(c.env, c.rq) });
export const recupero = (c, fatto) => cassetta(c, 'Password dimenticata', fatto ? html`<h1>Controlla l’email</h1><p>${postaAttiva(c.env) ? 'Se esiste un account con questo indirizzo, tra poco ricevi un link per scegliere una nuova password. Vale due giorni.' : 'Se esiste un account con questo indirizzo, la richiesta è arrivata a chi gestisce Motive, che ti manda un link per scegliere una nuova password.'}</p><p><a href="/accedi">Torna all’accesso</a></p>` : html`<h1>Password dimenticata</h1><p>Scrivi l’email del tuo account.</p><form method="post" class="modulo"><label>Email<input type="email" name="email" autocomplete="username" required autofocus></label><button class="tasto">Chiedi il link</button></form>`);
export async function recuperoInvia(c) {
  const email = campo((await c.rq.formData()).get('email'), 200).toLowerCase();
  await freno(c.env, 'recupero|' + ip(c.rq), 6, 3600);
  const u = emailValida(email) && await c.env.DB.prepare('SELECT id, nome FROM utenti WHERE email = ? AND sospeso = 0').bind(email).first();
  if (u) {
    if (postaAttiva(c.env)) { const g = await nuovoRecupero(c.env, u.id); c.ctx.waitUntil(invia(c.env, email, 'La tua nuova password Motive', `Ciao ${u.nome},\n\nper scegliere una nuova password apri questo link entro due giorni:\n${c.url.origin}/nuova-password/${g}\n\nSe non l’hai chiesto tu, ignora questo messaggio: la password resta quella di prima.\n\nMotive`)); }
    else if (!await c.env.DB.prepare("SELECT 1 AS x FROM richieste WHERE utente = ? AND tipo = 'password' AND stato = 'aperta'").bind(u.id).first()) await c.env.DB.prepare("INSERT INTO richieste (id, utente, tipo, nome, email, testo, creato) VALUES (?, ?, 'password', ?, ?, 'Ha chiesto di cambiare la password.', ?)").bind(id(), u.id, u.nome, email, adesso()).run();
  }
  return recupero(c, true);
}
const recuperoDi = async (c, g) => { const r = await c.env.DB.prepare('SELECT r.id, u.id AS utente, u.email FROM recuperi r JOIN utenti u ON u.id = r.utente WHERE r.id = ? AND r.scade > ?').bind(await impronta(g), adesso()).first(); if (!r) throw new Errore(404, 'Questo link è scaduto o è già stato usato. Chiedine uno nuovo dalla pagina di accesso.'); return r; };
export async function nuovaPassword(c, g) { const r = await recuperoDi(c, g); return cassetta(c, 'Nuova password', html`<h1>Scegli una nuova password</h1>${senzaJs}<form method="post" class="modulo" data-chiavi><input type="hidden" data-email value="${r.email}"><input type="email" value="${r.email}" autocomplete="username" readonly aria-label="Email">${pw('Nuova password', 'chiave', 'new-password')}<small>Almeno 10 caratteri.</small><button class="tasto">Salva e accedi</button></form>`); }
export async function nuovaPasswordInvia(c, g) {
  const r = await recuperoDi(c, g), k = String((await c.rq.formData()).get('chiave') || ''); if (!chiaveValida(k)) throw new Errore(422, 'La password non è arrivata nel modo giusto. Riprova.');
  const s = await nuovaImpronta(k);
  await c.env.DB.batch([c.env.DB.prepare('UPDATE utenti SET sale = ?, impronta = ? WHERE id = ?').bind(s.sale, s.impronta, r.utente), c.env.DB.prepare('DELETE FROM recuperi WHERE utente = ?').bind(r.utente), c.env.DB.prepare('DELETE FROM sessioni WHERE utente = ?').bind(r.utente)]);
  return vai('/libreria?ok=password', { 'Set-Cookie': await apri(c.env, r.utente, c.rq) });
}
export async function conto(c, e) {
  const u = c.utente, S = (await c.env.DB.prepare('SELECT id, creato, agente FROM sessioni WHERE utente = ? AND scade > ? ORDER BY creato DESC').bind(u.id, adesso()).all()).results;
  const O = (await c.env.DB.prepare('SELECT * FROM ordini WHERE utente = ? ORDER BY creato DESC').bind(u.id).all()).results;
  const nome = a => /iPhone|iPad/.test(a) ? 'iPhone o iPad' : /Android/.test(a) ? 'Android' : /Mac/.test(a) ? 'Mac' : /Windows/.test(a) ? 'Windows' : 'Altro dispositivo';
  return sito(c, { titolo: 'Il tuo account', stato: e ? 422 : 200, js: ['chiave'], corpo: html`<section class="largo stretto"><h1>Il tuo account</h1>${allarme(e)}
<form method="post" action="/conto/nome" class="modulo riga"><label>Nome<input name="nome" value="${u.nome}" maxlength="80" required></label><button class="tasto vuoto">Salva</button></form><p>Email: ${u.email}</p><form method="post" action="/esci"><button class="tasto vuoto">Esci</button></form>
<h2>Ordini</h2>${O.length ? html`<ul class="elenco">${O.map(o => html`<li><a href="/ordini/${o.id}">Ordine ${o.numero}</a><span>${data(o.creato)}</span></li>`)}</ul>` : html`<p>Non hai ancora preso nessun caso.</p>`}
<h2>Password</h2><form method="post" action="/conto/password" class="modulo" data-chiavi><input type="hidden" data-email value="${u.email}">${pw('Password attuale', 'vecchia', 'current-password')}${pw('Nuova password', 'chiave', 'new-password')}<small>Almeno 10 caratteri.</small><button class="tasto vuoto">Cambia password</button></form>
<h2>Dispositivi collegati</h2><ul class="elenco">${S.map(s => html`<li><span>${nome(s.agente || '')}${s.id === u.sessione ? ' (questo)' : ''}</span><span>dal ${dataOra(s.creato)}</span></li>`)}</ul>${S.length > 1 && html`<form method="post" action="/conto/scollega"><button class="tasto vuoto">Scollega gli altri</button></form>`}
<h2>I tuoi dati</h2><p><a href="/conto/dati.json" download="motive-i-miei-dati.json">Scarica una copia dei dati</a></p>${u.ruolo !== 'admin' ? html`<details><summary>Elimina l’account</summary><p>Si cancellano account, libreria, serate e inviti. Non si può tornare indietro.</p><form method="post" action="/conto/elimina" class="modulo" data-chiavi><input type="hidden" data-email value="${u.email}">${pw('Conferma con la password', 'chiave', 'current-password')}<button class="tasto pericolo">Elimina per sempre</button></form></details>` : ''}</section>` });
}
export async function contoAzione(c, a) {
  const f = await c.rq.formData(), u = c.utente, DB = c.env.DB;
  if (a === 'nome') { const n = campo(f.get('nome'), 80); if (!n) return conto(c, 'Scrivi un nome.'); await DB.prepare('UPDATE utenti SET nome = ? WHERE id = ?').bind(n, u.id).run(); return vai('/conto?ok=salvato'); }
  if (a === 'scollega') { await DB.prepare('DELETE FROM sessioni WHERE utente = ? AND id <> ?').bind(u.id, u.sessione).run(); return vai('/conto?ok=scollegati'); }
  await freno(c.env, 'conto|' + u.id, 10, 900);
  const pieno = await DB.prepare('SELECT * FROM utenti WHERE id = ?').bind(u.id).first();
  if (a === 'password') {
    const k = String(f.get('chiave') || ''); if (!await verifica(pieno, String(f.get('vecchia') || ''))) return conto(c, 'La password attuale non è corretta.'); if (!chiaveValida(k)) return conto(c, 'La nuova password non è arrivata nel modo giusto. Riprova.');
    const s = await nuovaImpronta(k); await DB.batch([DB.prepare('UPDATE utenti SET sale = ?, impronta = ? WHERE id = ?').bind(s.sale, s.impronta, u.id), DB.prepare('DELETE FROM sessioni WHERE utente = ? AND id <> ?').bind(u.id, u.sessione)]); return vai('/conto?ok=password');
  }
  if (a === 'elimina' && u.ruolo !== 'admin') {
    if (!await verifica(pieno, String(f.get('chiave') || ''))) return conto(c, 'La password non è corretta: l’account non è stato eliminato.');
    await DB.batch([DB.prepare("UPDATE richieste SET nome = '', email = 'eliminata' WHERE utente = ?").bind(u.id), DB.prepare('DELETE FROM utenti WHERE id = ?').bind(u.id)]); return vai('/?ok=eliminato', { 'Set-Cookie': await chiudi(c.env, c.rq) });
  }
  throw new Errore(404, 'Azione non trovata.');
}
export async function datiMiei(c) {
  const q = (s, ...b) => c.env.DB.prepare(s).bind(...b).all().then(r => r.results), u = c.utente.id;
  return json({ account: { nome: c.utente.nome, email: c.utente.email, creato: new Date(c.utente.creato) }, ordini: await q('SELECT numero, prodotto, totale, stato, creato FROM ordini WHERE utente = ?', u), casi: await q('SELECT prodotto, stato, creato FROM licenze WHERE utente = ?', u), serate: await q('SELECT id, titolo, giorno, ora, luogo, messaggio, creato, chiusa FROM serate WHERE utente = ?', u), invitati: await q("SELECT i.serata, i.personaggio, i.nome, i.risposta, i.nota FROM invitati i JOIN serate s ON s.id = i.serata WHERE s.utente = ? AND i.nome <> ''", u), dialoghi: await q('SELECT d.serata, d.chi, d.testo, d.creato FROM dialoghi d JOIN serate s ON s.id = d.serata WHERE s.utente = ?', u), assistenza: await q('SELECT testo, stato, creato FROM richieste WHERE utente = ?', u) }, 200, { 'Content-Disposition': 'attachment; filename="motive-i-miei-dati.json"' });
}
export { GIORNO, annota };
