// Pagine dei casi fatti con il motore: vetrina, libreria, partita, schermo e telefono. Una sola volta per tutti i casi.
import { html, dataOra, data, campo, id, adesso, vai, codice, gettone } from '../lib/base.js';
import { sito, schermo } from './telaio.js';
import { visibile } from './pubbliche.js';
import * as Z from './feste.js';
export async function caso(c, K) {
  if (K.tipo === 'festa') return Z.caso(c, K); const { azione } = await visibile(c, K), P = K.presenta;
  return sito(c, { titolo: K.titolo, pubblica: true, classe: 'indagine', descrizione: P.descrizione, corpo: html`
<section class="caso-testa"><img class="fondale" src="${K.img}" alt="" width="1600" height="900"><div class="largo"><h1>${K.titolo}</h1><p class="sotto">${K.sotto}</p><p class="guida">${P.guida}</p><div class="azioni">${azione}</div><dl class="dati"><div><dt>Giocatori</dt><dd>${K.giocatori}</dd></div><div><dt>Durata</dt><dd>${K.durata}</dd></div><div><dt>Età</dt><dd>${K.eta}</dd></div><div><dt>Preparazione</dt><dd>${K.preparazione}</dd></div></dl></div></section>
<section class="largo due">${P.blocchi.map(([t, x]) => html`<div><h2>${t}</h2><p>${x}</p></div>`)}</section>
<section class="largo due"><div><h2>Che cosa serve</h2><ul class="segni"><li>Un telefono, meglio se carico</li>${K.occorrente.map(x => html`<li>${x}</li>`)}<li>Una TV o un computer, se volete: rende di più, ma non è obbligatorio</li></ul></div><div><h2>Prima di scegliere</h2><p>${P.avvertenze}</p><p>Quello che scrivete liberamente ai personaggi riceve una risposta da un’intelligenza artificiale. Prove, tempi e soluzione li tiene il gioco.</p></div></section>
<section class="largo chiusura"><h2>Casa vostra ha già tutto quello che serve.</h2>${azione}</section>` });
}
const riga = p => { const e = p.esito && JSON.parse(p.esito); return html`<li><a href="/partite/${p.id}"><b>${p.squadra}</b><span>${dataOra(p.creato)}${e ? `. ${e.titolo}, ${e.punti} punti` : ''}</span></a><span class="etichetta">${e ? (e.risolto ? 'Risolto' : 'Finita') : p.iniziata ? 'In corso' : 'Da giocare'}</span></li>`; };
export async function materiali(c, K, e) {
  const P = (await c.env.DB.prepare('SELECT * FROM partite WHERE utente = ? AND prodotto = ? ORDER BY creato DESC LIMIT 40').bind(c.utente.id, K.id).all()).results;
  return sito(c, { titolo: K.titolo, stato: e ? 422 : 200, classe: 'indagine', corpo: html`<section class="largo"><h1>${K.titolo}</h1><p class="guida">${K.tipo === 'festa' ? 'Nessuno deve registrarsi, tranne te. Si può giocare senza stampare niente.' : 'Non c’è niente da stampare. Mettete queste cose sul tavolo e cominciate.'}</p>${e && html`<p class="avviso no" role="alert">${e}</p>`}
${Z.KIT[K.id] && html`<p>${Z.KIT[K.id][1]}</p><p><a class="tasto vuoto" href="/kit/${K.id}.pdf" download>Scarica il kit in PDF</a></p>`}<div class="due"><div><h2>${K.tipo === 'festa' ? 'Che cosa serve' : 'Sul tavolo'}</h2><ul class="segni">${K.occorrente.map(x => html`<li>${x}</li>`)}</ul></div><div><h2>La partita</h2><form method="post" action="/partite" class="modulo"><input type="hidden" name="caso" value="${K.id}"><label>${K.tipo === 'festa' ? 'Come si chiama la partita?' : 'Come si chiama la squadra?'}<input name="squadra" maxlength="40" placeholder="${K.tipo === 'festa' ? 'Quelli del terzo piano' : 'Gli insonni'}" required></label><button class="tasto">${K.tipo === 'festa' ? 'Crea la partita' : 'Crea la partita'}</button></form></div></div>${P.length ? html`<h2>Le vostre partite</h2><ul class="elenco serate">${P.map(riga)}</ul>` : ''}</section>` });
}
export async function crea(c, K, squadra, sala) {
  const p = { id: id(), caso: K.id, squadra, codice: codice(6), gettone: gettone(24), creato: adesso() };
  await c.env.DB.prepare('INSERT INTO partite (id, utente, prodotto, squadra, codice, gettone, creato) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(p.id, c.utente.id, K.id, p.squadra, p.codice, p.gettone, p.creato).run();
  await sala(c.env, { id: p.id, prodotto: K.id }).prepara(p); return vai('/partite/' + p.id);
}
export function partita(c, K, p, e) {
  if (K.tipo === 'festa') return Z.partita(c, K, p, e);
  return sito(c, { titolo: p.squadra, js: ['copia'], classe: 'indagine', corpo: html`<section class="largo"><h1>${p.squadra}</h1><p class="guida">${e ? `${e.titolo}. ${e.punti} punti in ${e.minuti} minuti.` : 'Il telefono è tutto quello che serve. Lo schermo grande aggiunge atmosfera.'}</p>
<ol class="passi"><li><h2>Il telefono</h2><p>Chi vuole può aprire la partita anche sul suo: vedrete le stesse cose.</p><div class="azioni"><a class="tasto" href="/co/t/${p.gettone}">Gioca su questo telefono</a><button type="button" class="link" data-copia="${c.url.origin}/co/t/${p.gettone}">Copia il link per gli altri</button></div></li>
<li><h2>Lo schermo, se volete</h2><p>Sulla TV aprite <b>${c.url.host}/tv</b> e scrivete questo codice. Oppure collegate un computer con il cavo.</p><p class="codicione">${p.codice}</p><div class="azioni"><a class="tasto vuoto" href="/co/tv/${p.codice}" target="_blank">Apri lo schermo qui</a></div></li></ol>
<details class="impostazioni"><summary>Ricomincia o elimina la partita</summary><form method="post" action="/partite/${p.id}/ricomincia" data-conferma="Riportare la partita all’inizio? Si perdono prove, tempo e risultato."><button class="tasto vuoto">Riporta all’inizio</button></form><form method="post" action="/partite/${p.id}/elimina" data-conferma="Eliminare per sempre la partita?"><button class="tasto pericolo">Elimina la partita</button></form></details></section>` });
}
const PERMESSI = { 'Permissions-Policy': 'camera=(self), microphone=(self), accelerometer=(self), gyroscope=(self), geolocation=(), payment=()' };
const corpo = html`<div id="app"></div><noscript>Per giocare serve JavaScript.</noscript>`;
export const tv = (c, K, k) => K.tipo === 'festa' ? Z.tv(c, K, k) : schermo(c, { titolo: K.titolo, js: ['ind-schermo'], css: ['ind-schermo'], classe: 'ind-tv', dati: k, corpo });
export const telefono = (c, K, g, p) => K.tipo === 'festa' ? Z.telefono(c, K, p.codice, g) : schermo(c, { titolo: K.titolo, js: ['ind-tel'], css: ['ind'], classe: 'ind-tel', dati: g, corpo, testate: PERMESSI });
export { data, campo };
