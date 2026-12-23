// Pagine e ingressi delle feste dal vivo, da 6 a 30 persone.
import { html, campo, id, gettone, json, Errore, freno, ip, intesta } from '../lib/base.js';
import { sito, schermo } from './telaio.js';
import { visibile, CASI } from './pubbliche.js';
import { FOTO } from '../lib/foto.js';
import { TIPI_FESTA } from '../gioco/festa.js';
import { partitaDaCodice } from './partite.js';
// Il materiale da stampare: facoltativo, senza segreti dentro
export const KIT = { 'ultima-neve': ['Kit dell’Aurora', 'Trenta chiavi d’albergo, il menu della partita, i cartelli delle stanze e l’invito. La partita funziona anche senza. Con le chiavi in tasca, però, è un’altra cosa.'], 'lotto-tredici': ['Kit di Villa Morgana', 'Le palette numerate per rilanciare, il catalogo da sfogliare, il cartellino della teca e l’invito. La partita funziona anche senza. Con le palette in mano, però, si rilancia di più.'], 'vagone-nove': ['Kit del vagone nove', 'Trenta passaporti da compilare, il biglietto d’invito, i cartelli del treno e la tabella per decifrare a mano. La partita funziona anche senza. Ma un passaporto da mostrare aiuta a mentire.'] };
const stanza = (c, p) => c.env.FESTA.get(c.env.FESTA.idFromName(p.id)), corpo = html`<div id="app"></div><noscript>Per giocare serve JavaScript.</noscript>`;
const trova = async (c, k) => { const p = /^[A-Z0-9]{6}$/.test(k) && await partitaDaCodice(c.env, k); if (!p || CASI[p.prodotto]?.tipo !== 'festa') { await freno(c.env, 'festa|' + ip(c.rq), 60, 600); throw new Errore(404, 'Questa partita non esiste più. Controlla il codice con chi ti ha invitato.'); } return p; };
export async function caso(c, K) {
  const { azione } = await visibile(c, K), P = K.presenta;
  return sito(c, { titolo: K.titolo, pubblica: true, classe: 'indagine', descrizione: P.descrizione, corpo: html`
<section class="caso-testa"><img class="fondale foto-vera" src="${K.img}" alt="" width="1280" height="900"><div class="largo"><h1>${K.titolo}</h1><p class="sotto">${K.sotto}</p><p class="guida">${P.guida}</p><div class="azioni">${azione}</div><dl class="dati"><div><dt>Giocatori</dt><dd>${K.giocatori}</dd></div><div><dt>Durata</dt><dd>${K.durata}</dd></div><div><dt>Età</dt><dd>${K.eta}</dd></div><div><dt>Preparazione</dt><dd>${K.preparazione}</dd></div></dl></div></section>
<section class="largo due">${P.blocchi.map(([t, x]) => html`<div><h2>${t}</h2><p>${x}</p></div>`)}</section>
<section class="largo"><h2>Come va la partita</h2><ol class="passi"><li><h2>Entrate dal telefono</h2><p>Inquadrate il quadrato sulla TV, scrivete il nome e rispondete a dieci domande su di voi. Se volete, vi fate una foto: servirà per il manifesto dei ricercati.</p></li><li><h2>Scoprite chi siete</h2><p>Squadra, personaggio, segreto. Qualcuno scopre anche di dover uccidere.</p></li><li><h2>Parlate, in tre atti</h2><p>Per avere informazioni vi scambiate un codice a voce, di persona. Ognuno ha una missione che lo costringe a parlare con chi non conosce.</p></li><li><h2>Votate</h2><p>A ogni assemblea la TV mostra le vittime e una prova. Decidete chi arrestare. Alla fine si scopre com’è andata davvero, minuto per minuto.</p></li></ol></section>
<section class="largo due"><div><h2>Che cosa serve</h2><ul class="segni">${K.occorrente.map(x => html`<li>${x}</li>`)}</ul></div><div><h2>Prima di scegliere</h2><p>${P.avvertenze}</p><p>Chi muore continua a giocare: diventa uno spirito e può sussurrare un nome ai vivi. Le foto degli ospiti si cancellano da sole il giorno dopo.</p></div></section>
<section class="largo chiusura"><h2>A ogni partita l’assassino è un altro.</h2>${azione}</section>` });
}
export function partita(c, K, p, e) {
  const u = `${c.url.origin}/f/${p.codice}`;
  return sito(c, { titolo: p.squadra, js: ['copia'], classe: 'indagine', corpo: html`<section class="largo"><h1>${p.squadra}</h1><p class="guida">${e ? `Hanno vinto: ${e.titolo}. ${e.risolto ? 'Gli assassini sono stati presi.' : 'Qualche assassino l’ha fatta franca.'}` : 'Accendi lo schermo, apri la tua regia, fai entrare gli ospiti.'}</p>
<ol class="passi"><li><h2>Lo schermo</h2><p>Sulla TV apri <b>${c.url.host}/tv</b> e scrivi questo codice. Oppure collega un computer con il cavo.</p><p class="codicione">${p.codice}</p><div class="azioni"><a class="tasto vuoto" href="/co/tv/${p.codice}" target="_blank">Apri lo schermo qui</a></div></li>
<li><h2>Il tuo telefono</h2><p>Da qui dai il via alla partita e, se vuoi, giochi anche tu: nemmeno la regia sa chi sono gli assassini. Questo link è solo tuo.</p><div class="azioni"><a class="tasto" href="/co/t/${p.gettone}">Apri la regia</a></div></li>
<li><h2>Gli ospiti</h2><p>Inquadrano il quadrato sulla TV. Se qualcuno non ci riesce, mandagli questo link.</p><div class="azioni"><button type="button" class="link" data-copia="${u}">Copia il link per gli ospiti</button></div></li></ol>
<h2>Se volete, da stampare</h2><p>${KIT[K.id]?.[1] || ''}</p><div class="azioni"><a class="tasto vuoto" href="/kit/${K.id}.pdf" download>Scarica il kit in PDF</a></div>
<details class="impostazioni"><summary>Ricomincia o elimina la partita</summary><form method="post" action="/partite/${p.id}/ricomincia" data-conferma="Ricominciare da capo? Gli ospiti dovranno rientrare."><button class="tasto vuoto">Ricomincia da capo</button></form><form method="post" action="/partite/${p.id}/elimina" data-conferma="Eliminare per sempre la partita?"><button class="tasto pericolo">Elimina la partita</button></form></details></section>` });
}
const PERMESSI = { 'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=()' };
export const tv = (c, K, k) => schermo(c, { titolo: K.titolo, js: ['fes-schermo'], css: ['fes-schermo'], classe: 'fes-tv', dati: k, corpo });
export const telefono = (c, K, k, g = '') => schermo(c, { titolo: K.titolo, js: ['fes-tel'], css: ['fes'], classe: 'fes-tel', dati: `${k}.${g}`, corpo, testate: PERMESSI });
export async function invito(c, k) { const p = await trova(c, k.toUpperCase()); return telefono(c, CASI[p.prodotto], p.codice); }
export async function api(c, [k, a, x]) {
  const p = await trova(c, k || ''), S = stanza(c, p), post = c.rq.method === 'POST';
  if (!post && a === 'domande') return json({ titolo: CASI[p.prodotto].titolo, serata: p.squadra, domande: TIPI_FESTA });
  if (!post && a === 'volto' && /^[a-z0-9]{16}$/.test(x || '')) { const b = await S.volto(x); if (!b) throw new Errore(404, 'Foto non trovata.'); return new Response(b, { headers: intesta({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' }) }); }
  if (post && a === 'entra') { await freno(c.env, 'entra|' + p.id, 200, 3600); const t = await c.rq.text(); if (t.length > 3000) throw new Errore(413, 'Richiesta troppo grande.'); let d; try { d = JSON.parse(t); } catch { throw new Errore(400, 'Richiesta non valida.'); } const r = await S.entra({ id: id(), k: gettone(24), nome: campo(d?.nome, 40), f: !!d?.f, tratti: d?.tratti && typeof d.tratti === 'object' ? d.tratti : {} }); if (r.no) throw new Errore(409, r.no); return json(r); }
  if (post && a === 'volto') { const b = await c.rq.arrayBuffer(), u = new Uint8Array(b); if (b.byteLength < 100 || b.byteLength > 120000 || u[0] !== 0xff || u[1] !== 0xd8) throw new Errore(422, 'Questa foto non va bene. Riprova.'); if (!await S.metti(String(x || ''), b)) throw new Errore(403, 'Prima entra nella partita.'); return json({ ok: true }); }
  throw new Errore(404, 'Non trovato.');
}
export const fotografie = c => sito(c, { titolo: 'Fotografie', pubblica: true, descrizione: 'Da dove vengono le fotografie dei casi Motive.', corpo: html`<section class="largo stretto prosa"><h1>Fotografie</h1><p>Nelle feste dal vivo usiamo fotografie vere, di pubblico dominio o a uso libero. Vengono da Wikimedia Commons. Grazie a chi le ha scattate e a chi le conserva.</p><table><thead><tr><th>Che cosa si vede</th><th>Chi l’ha scattata o la conserva</th><th>Uso</th></tr></thead><tbody>${Object.values(FOTO).map(([f, t, a, l]) => html`<tr><td><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, '_'))}" rel="noopener">${t}</a></td><td>${a}</td><td>${l}</td></tr>`)}</tbody></table></section>` });
