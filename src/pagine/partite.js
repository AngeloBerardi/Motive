// «Camera oscura»: pagina del caso, partite, schermo TV, telefono e collegamento in tempo reale.
import { html, campo, id, adesso, vai, Errore, data, dataOra, euro, gettone, codice, intesta, freno, ip } from '../lib/base.js';
import { sito, schermo } from './telaio.js';
import { haLicenza } from './cliente.js';
import { byte } from '../lib/contenuti.js';
import { CASI, visibile } from './pubbliche.js';
import * as N from './indagini.js';
const CO = CASI['camera-oscura'], sala = (env, p) => { const d = p.prodotto === 'camera-oscura' ? env.SALA : CASI[p.prodotto]?.tipo === 'festa' ? env.FESTA : env.INDAGINE; return d.get(d.idFromName(p.id)); }, delMotore = p => CASI[p.prodotto]?.motore && CASI[p.prodotto];
const daCodice = (env, k) => env.DB.prepare('SELECT * FROM partite WHERE codice = ?').bind(k).first();
const daGettone = (env, g) => env.DB.prepare('SELECT * FROM partite WHERE gettone = ?').bind(g).first();
export const partitaDaCodice = daCodice; export const eCodicePartita = async (env, k) => !!await daCodice(env, k);

export async function caso(c) {
  const { azione } = await visibile(c, CO);
  return sito(c, { titolo: CO.titolo, pubblica: true, classe: 'oscura', descrizione: 'Un giallo da risolvere in sessanta minuti, in due, tre o quattro. La TV fa la regia, il telefono è il telecomando, otto fogli fanno il resto.', corpo: html`
<section class="caso-testa"><img class="fondale" src="${CO.img}" alt="" width="1600" height="900"><div class="largo"><h1>Camera oscura</h1><p class="sotto">Il dodicesimo scatto</p><p class="guida">Novembre 1987. Un fotografo viene trovato morto sotto la luce rossa. Nella sua macchina ci sono dodici scatti. L’ultimo segna un’ora in cui lui era già morto.</p><div class="azioni">${azione}</div><dl class="dati"><div><dt>Giocatori</dt><dd>${CO.giocatori}</dd></div><div><dt>Durata</dt><dd>${CO.durata}</dd></div><div><dt>Età</dt><dd>${CO.eta}</dd></div><div><dt>Preparazione</dt><dd>5 minuti</dd></div></dl></div></section>
<section class="largo due"><div><h2>Conduce il Corvo</h2><p>Nessuno deve fare la regia. Il Corvo parla dalla TV, tiene il tempo, si accorge se siete fermi e, se correte troppo, trova il modo di complicarvi la partita.</p><p>Voi avete otto fogli, una penna e un telefono. Quello che fate con il telefono succede sullo schermo: la torcia illumina la stanza, il disco compone il numero, la manopola riavvolge il nastro.</p></div><div><h2>Tre persone, tre versioni</h2><p>La moglie, l’assistente, il gallerista. Avevano tutti la chiave dello studio. Li interrogate con parole vostre, e rispondono sullo schermo. Mentono tutti e tre, ma uno solo per il motivo che cercate.</p></div></section>
<section class="largo"><h2>Come si gioca</h2><ol class="passi"><li><h2>Stampa otto fogli</h2><p>Solo fronte, in bianco e nero. Mettili sul tavolo a faccia in giù.</p></li><li><h2>Accendi la TV</h2><p>Apri Motive nel browser della TV, o collega un computer con il cavo, e scrivi il codice della partita. Alza il volume.</p></li><li><h2>Inquadra il quadrato sullo schermo</h2><p>Il telefono diventa il telecomando. Se volete, potete collegarne più di uno.</p></li></ol></section>
<section class="largo due"><div><h2>Che cosa serve</h2><ul class="segni"><li>Una TV con il browser, oppure un computer o un tablet grande</li><li>Un telefono con la fotocamera</li><li>Otto fogli A4 stampati, una penna, un tavolo</li><li>Luci basse, ma non spente: dovete leggere</li></ul></div><div><h2>Prima di scegliere</h2><p>La storia parla di un omicidio, senza scene esplicite. Ci sono lampi di luce sullo schermo. Le risposte dei sospettati alle domande libere sono scritte al momento da un’intelligenza artificiale: le prove, il tempo e la soluzione no.</p></div></section>
<section class="largo chiusura"><h2>Un’ora sola. Poi il Corvo vuole un nome.</h2>${azione}</section>` });
}
const riga = p => { const e = p.esito && JSON.parse(p.esito); return html`<li><a href="/partite/${p.id}"><b>${p.squadra}</b><span>${dataOra(p.creato)}${e ? `. ${e.titolo}, ${e.punti} punti` : ''}</span></a><span class="etichetta">${e ? (e.risolto ? 'Risolto' : 'Finita') : p.iniziata ? 'In corso' : 'Da giocare'}</span></li>`; };
export async function materiali(c, e) {
  const P = (await c.env.DB.prepare("SELECT * FROM partite WHERE utente = ? AND prodotto = 'camera-oscura' ORDER BY creato DESC LIMIT 40").bind(c.utente.id).all()).results;
  return sito(c, { titolo: CO.titolo, stato: e ? 422 : 200, classe: 'oscura', corpo: html`<section class="largo"><h1>Camera oscura</h1><p class="guida">Stampate i fogli senza leggerli, poi create la partita.</p>${e && html`<p class="avviso no" role="alert">${e}</p>`}
<div class="due"><div><h2>1. I fogli</h2><p>Otto pagine A4, solo fronte, in bianco e nero. Stampate al 100%, senza «adatta alla pagina»: due fogli devono combaciare tra loro.</p><div class="azioni"><a class="tasto" href="/libreria/camera-oscura/scarica/camera-oscura.pdf" download>Scarica gli otto fogli</a></div></div>
<div><h2>2. La partita</h2><form method="post" action="/partite" class="modulo"><label>Nome della squadra<input name="squadra" maxlength="40" placeholder="Gli insonni" required></label><button class="tasto">Crea la partita</button></form></div></div>${P.length ? html`<h2>Le vostre partite</h2><ul class="elenco serate">${P.map(riga)}</ul>` : ''}</section>` });
}
export async function crea(c) {
  const f = await c.rq.formData(), squadra = campo(f.get('squadra'), 40), K = f.get('caso') ? Object.hasOwn(CASI, f.get('caso')) && CASI[f.get('caso')] : CO; if (!K || !(K.motore || K === CO)) throw new Errore(404, 'Caso non trovato.');
  await haLicenza(c, K.id); const torna = e => K.motore ? N.materiali(c, K, e) : materiali(c, e); if (!squadra) return torna('Scrivi il nome della squadra.');
  if ((await c.env.DB.prepare('SELECT COUNT(*) AS n FROM partite WHERE utente = ?').bind(c.utente.id).first()).n >= 40) return torna('Hai raggiunto il massimo di 40 partite. Elimina quelle vecchie per crearne altre.');
  if (K.motore) return N.crea(c, K, squadra, sala);
  const p = { id: id(), prodotto: CO.id, squadra, codice: codice(6), gettone: gettone(24), creato: adesso() };
  await c.env.DB.prepare('INSERT INTO partite (id, utente, prodotto, squadra, codice, gettone, creato) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(p.id, c.utente.id, CO.id, p.squadra, p.codice, p.gettone, p.creato).run();
  await sala(c.env, p).prepara(p); return vai('/partite/' + p.id);
}
const mia = async (c, x) => { const p = await c.env.DB.prepare('SELECT * FROM partite WHERE id = ? AND utente = ?').bind(x, c.utente.id).first(); if (!p) throw new Errore(404, 'Partita non trovata.'); return p; };
export async function partita(c, x) {
  const p = await mia(c, x), e = p.esito && JSON.parse(p.esito), host = c.url.host; if (delMotore(p)) return N.partita(c, delMotore(p), p, e);
  return sito(c, { titolo: p.squadra, js: ['copia'], classe: 'oscura', corpo: html`<section class="largo"><h1>${p.squadra}</h1>${e ? html`<p class="guida">${e.titolo}. ${e.punti} punti in ${e.minuti} minuti.</p>` : html`<p class="guida">Tutto pronto in tre mosse.</p>`}
<ol class="passi"><li><h2>Fogli sul tavolo</h2><p>Gli otto fogli a faccia in giù, in ordine, il numero 1 in cima. Una penna vicino. <a href="/libreria/camera-oscura/scarica/camera-oscura.pdf" download>Scarica i fogli</a></p></li>
<li><h2>Schermo acceso</h2><p>Sulla TV apri <b>${host}/tv</b> e scrivi questo codice.</p><p class="codicione">${p.codice}</p><p>Se la TV non ha un browser, collega un computer con il cavo HDMI e apri lo schermo da qui.</p><div class="azioni"><a class="tasto" href="/co/tv/${p.codice}" target="_blank">Apri lo schermo qui</a></div></li>
<li><h2>Telefono collegato</h2><p>Inquadra con la fotocamera il quadrato che compare sullo schermo. Se non funziona, apri il link sul telefono.</p><p><button type="button" class="link" data-copia="${c.url.origin}/co/t/${p.gettone}">Copia il link del telefono</button> &nbsp; <a class="link" href="/co/t/${p.gettone}" target="_blank">Aprilo su questo dispositivo</a></p></li></ol>
<details class="impostazioni"><summary>Ricomincia o elimina la partita</summary><form method="post" action="/partite/${p.id}/ricomincia" data-conferma="Riportare la partita all’inizio? Si perdono prove, tempo e risultato."><button class="tasto vuoto">Riporta all’inizio</button></form><form method="post" action="/partite/${p.id}/elimina" data-conferma="Eliminare per sempre la partita?"><button class="tasto pericolo">Elimina la partita</button></form></details></section>` });
}
export async function azione(c, x, a) {
  const p = await mia(c, x);
  if (a === 'ricomincia') { await c.env.DB.prepare('UPDATE partite SET iniziata = NULL, finita = NULL, esito = NULL WHERE id = ?').bind(p.id).run(); await sala(c.env, p).prepara({ id: p.id, caso: p.prodotto, squadra: p.squadra, codice: p.codice, gettone: p.gettone, creato: p.creato }); return vai(`/partite/${p.id}?ok=salvato`); }
  if (a === 'elimina') { await sala(c.env, p).cancella(); await c.env.DB.prepare('DELETE FROM partite WHERE id = ?').bind(p.id).run(); return vai(`/libreria/${p.prodotto}?ok=partitavia`); }
  throw new Errore(404, 'Azione non trovata.');
}
const guscio = (c, o) => schermo(c, { css: ['co'], corpo: html`<div id="app"></div><noscript>Per giocare serve JavaScript.</noscript>`, ...o });
export async function tv(c, k) { const p = await daCodice(c.env, k); if (!p) throw new Errore(404, 'Questa partita non esiste più. Controlla il codice.'); if (delMotore(p)) return N.tv(c, delMotore(p), k); return guscio(c, { titolo: 'Camera oscura', js: ['co-schermo'], css: ['co-schermo'], classe: 'co-tv', dati: k }); }
export async function telefono(c, g) { const p = await daGettone(c.env, g); if (!p) throw new Errore(404, 'Questa partita non esiste più. Inquadra di nuovo il quadrato sullo schermo.'); if (delMotore(p)) return N.telefono(c, delMotore(p), g, p); return guscio(c, { titolo: 'Camera oscura', js: ['co-tel'], classe: 'co-tel', dati: g }); }
// Pagina aperta inquadrando il codice del foglio: lo riporta alla partita aperta su questo telefono
export const quadrato = (c, x) => guscio(c, { titolo: 'Camera oscura', js: ['co-quadrato'], classe: 'co-tel', dati: campo(x, 40) });
export async function presa(c) {
  if (c.rq.headers.get('Upgrade') !== 'websocket') throw new Errore(426, 'Serve un collegamento in tempo reale.');
  if (c.rq.headers.get('Origin') !== c.url.origin) throw new Errore(403, 'Richiesta rifiutata.');
  const k = c.url.searchParams.get('k'), g = c.url.searchParams.get('g'), [f, chi, capo] = (c.url.searchParams.get('f') || '').split('.'), p = k || f ? await daCodice(c.env, k || f) : g ? await daGettone(c.env, g) : null;
  if (!p) { await freno(c.env, 'presa|' + ip(c.rq), 30, 600); throw new Errore(404, 'Partita non trovata.'); }
  const h = new Headers(c.rq.headers); h.set('X-Ruolo', k ? 'tv' : 'tel'); h.set('X-Pid', chi || ''); h.set('X-Host', capo || ''); h.delete('Cookie');
  return sala(c.env, p).fetch(new Request(c.rq, { headers: h }));
}
export async function immagine(c, n) {
  const k = c.url.searchParams.get('k'), g = c.url.searchParams.get('g'), p = k ? await daCodice(c.env, k) : g ? await daGettone(c.env, g) : null;
  if (!p || p.prodotto !== CO.id || !/^[a-z0-9-]{3,20}$/.test(n)) throw new Errore(404, 'Immagine non trovata.');
  if (!await sala(c.env, p).puo(n)) throw new Errore(423, 'Questa immagine si apre più avanti.');
  const v = n.startsWith('v-'); return new Response(await byte(c.env, `co/img/${n}.${v ? 'mp4' : 'webp'}`), { headers: intesta({ 'Content-Type': v ? 'video/mp4' : 'image/webp', 'Cache-Control': 'private, max-age=86400' }) });
}
export { data, euro };
