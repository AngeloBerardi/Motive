import { html, campo, id, adesso, vai, Errore, data, euro, giornoLungo, gettone, intesta, annota, crudo } from '../lib/base.js';
import { sito } from './telaio.js';
import { CASO, casoDi } from './pubbliche.js';
import * as O from './partite.js';
import { byte, leggi } from '../lib/contenuti.js';
import { crea, invitatiDi, presente, tocca, FASI, FAM } from '../gioco/serata.js';
export const MATERIALI = [
  ['Prima di tutto', [['01-guida-della-regia', 'Guida della regia', 'Preparazione, fasi, aiuti e imprevisti. Leggila per prima.', 'solo per chi conduce'], ['02-copioni-rebecca-e-alessio', 'Copioni di Rebecca e Alessio', 'Che cosa fanno e dicono le due vittime, prima e dopo il brindisi.', 'solo per chi conduce']]],
  ['Per il tavolo', [['03-invito-del-corvo', 'Biglietto del Corvo', 'Da mandare o consegnare prima della serata.', ''], ['04-segnabicchiere', 'Segnabicchiere e nomi', 'Un cartoncino per ogni calice e un cartellino da indossare.', ''], ['05-lettere-1-9', 'Lettere da 1 a 9', 'Il fascicolo che ogni ospite riceve all’inizio.', '2 copie o più'], ['06-lettere-10-13', 'Lettere da 10 a 13', 'Tre sotto l’albero, una nella borsa di Rebecca.', 'non leggerle prima'], ['07-carte', 'Carte mezzo e traccia', 'Quattro per giocatore, da ritagliare.', ''], ['08-scatola-di-diego', 'La scatola di Diego', 'Quaderno, ricevuta e appunto da chiudere a chiave.', 'non leggerla prima'], ['09-verbali', 'Verbali delle famiglie', 'Il modulo per l’accusa finale.', '']]],
  ['Copia su carta, se manca la rete', [['10-schede-e-buste', 'Schede e buste dei personaggi', 'Tutto quello che gli invitati leggono sul telefono.', 'contiene la soluzione'], ['11-fascicolo-dei-telefoni', 'Fascicolo dei telefoni', 'Le prove indispensabili dei due telefoni, divise per round.', '']]],
  ['Alla fine', [['12-soluzione', 'Soluzione completa', 'Cronologia, moventi e segreti di tutti.', 'contiene la soluzione']]]];
const FILE = { 'camera-oscura': new Set(['camera-oscura.pdf']), [CASO.id]: new Set([...MATERIALI.flatMap(g => g[1].map(x => x[0] + '.pdf')), 'tutto.zip']) };
export async function haLicenza(c, p) { if (!await c.env.DB.prepare("SELECT 1 AS x FROM licenze WHERE utente = ? AND prodotto = ? AND stato = 'attiva'").bind(c.utente.id, p).first()) throw new Errore(403, 'Questo caso non è nella tua libreria.'); }
const prodotto = async (c, p) => { const r = await c.env.DB.prepare('SELECT * FROM prodotti WHERE id = ?').bind(p).first(); if (!r) throw new Errore(404, 'Caso non trovato.'); return r; };
export async function acquista(c, p, e) {
  const r = await prodotto(c, p);
  if (await c.env.DB.prepare("SELECT 1 AS x FROM licenze WHERE utente = ? AND prodotto = ? AND stato = 'attiva'").bind(c.utente.id, p).first()) return vai(`/libreria/${p}?ok=gia`);
  if (r.stato !== 'pubblicato') throw new Errore(404, 'Questo caso non è ancora disponibile.');
  return sito(c, { titolo: 'Conferma', stato: e ? 422 : 200, corpo: html`<section class="largo cassa"><div><h1>Conferma</h1>${e && html`<p class="avviso no" role="alert">${e}</p>`}<form method="post" class="modulo"><p>Il caso viene collegato a <b>${c.utente.email}</b>.</p><label class="spunta"><input type="checkbox" name="consenso" value="1" required><span>Voglio ricevere subito il contenuto digitale e so che, da quel momento, non vale più il recesso di 14 giorni. Accetto le <a href="/condizioni" target="_blank">condizioni</a>.</span></label><button class="tasto">Aggiungi alla libreria</button></form></div><aside class="scontrino"><img src="${casoDi(p).img}" alt="" width="1100" height="720"><h2>${casoDi(p).titolo}</h2><p>${casoDi(p).sotto}</p><dl><div><dt>Caso completo</dt><dd>${euro(r.prezzo)}</dd></div><div class="tot"><dt>Totale</dt><dd>${(r.prezzo / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}</dd></div></dl></aside></section>` });
}
export async function acquistaInvia(c, p) {
  const r = await prodotto(c, p), f = await c.rq.formData();
  if (r.stato !== 'pubblicato') throw new Errore(404, 'Questo caso non è ancora disponibile.');
  if (r.prezzo > 0) throw new Errore(409, 'I pagamenti non sono attivi: questo caso non si può ancora acquistare.');
  if (!f.get('consenso')) return acquista(c, p, 'Per continuare serve la tua conferma.');
  const o = id(), ora = adesso();
  const vecchia = await c.env.DB.prepare('SELECT stato FROM licenze WHERE utente = ? AND prodotto = ?').bind(c.utente.id, p).first();
  if (vecchia?.stato === 'attiva') return vai(`/libreria/${p}?ok=gia`);
  if (vecchia) throw new Errore(403, 'La licenza di questo caso è stata sospesa. Scrivi all’assistenza.');
  await c.env.DB.batch([c.env.DB.prepare('INSERT INTO ordini (id, numero, utente, prodotto, totale, creato, consenso) SELECT ?, COALESCE(MAX(numero), 1000) + 1, ?, ?, ?, ?, ? FROM ordini').bind(o, c.utente.id, p, r.prezzo, ora, ora), c.env.DB.prepare('INSERT INTO licenze (id, utente, prodotto, ordine, creato) VALUES (?, ?, ?, ?, ?)').bind(id(), c.utente.id, p, o, ora)]);
  return vai(`/libreria/${p}?ok=acquistato`);
}
export async function ordine(c, o) {
  const r = await c.env.DB.prepare('SELECT * FROM ordini WHERE id = ? AND utente = ?').bind(o, c.utente.id).first(); if (!r) throw new Errore(404, 'Ordine non trovato.');
  return sito(c, { titolo: `Ordine ${r.numero}`, js: [], corpo: html`<section class="largo stretto"><h1>Ordine ${r.numero}</h1><dl class="riepilogo"><div><dt>Data</dt><dd>${data(r.creato)}</dd></div><div><dt>Intestato a</dt><dd>${c.utente.nome}, ${c.utente.email}</dd></div><div><dt>Caso</dt><dd>${casoDi(r.prodotto).titolo}</dd></div><div><dt>Totale</dt><dd>${(r.totale / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}</dd></div><div><dt>Consegna</dt><dd>Contenuto digitale, disponibile da subito. Consenso dato il ${data(r.consenso)}.</dd></div></dl><p class="azioni"><a class="tasto" href="/libreria/${r.prodotto}">Apri il caso</a><button class="tasto vuoto" type="button" data-stampa>Stampa</button></p></section>` });
}
const statoSerata = s => s.fase >= 11 ? 'Conclusa' : s.fase >= 2 ? 'In corso' : 'In preparazione';
const rigaSerata = s => html`<li><a href="/serate/${s.id}"><b>${s.titolo}</b><span>${giornoLungo(s.giorno)}, ore ${s.ora}</span></a><span class="etichetta">${statoSerata(s)}</span></li>`;
export async function libreria(c) {
  const L = (await c.env.DB.prepare("SELECT * FROM licenze WHERE utente = ? AND stato = 'attiva' ORDER BY creato DESC").bind(c.utente.id).all()).results;
  const S = (await c.env.DB.prepare('SELECT id, titolo, giorno, ora, fase FROM serate WHERE utente = ? ORDER BY giorno DESC').bind(c.utente.id).all()).results;
  return sito(c, { titolo: 'La tua libreria', corpo: html`<section class="largo"><h1>La tua libreria</h1>${L.length ? L.map(l => html`<article class="mio-caso"><img src="${casoDi(l.prodotto).img}" alt="" width="1100" height="720"><div><h2>${casoDi(l.prodotto).titolo}</h2><p>${casoDi(l.prodotto).sotto}. Tuo dal ${data(l.creato)}.</p><div class="azioni">${l.prodotto === 'camera-oscura' ? html`<a class="tasto" href="/libreria/camera-oscura">Fogli e partite</a>` : html`<a class="tasto" href="/serate/nuova?caso=${l.prodotto}">Crea una serata</a><a class="tasto vuoto" href="/libreria/${l.prodotto}">Materiali</a>`}</div></div></article>`) : html`<div class="vuoto"><p>Non hai ancora nessun caso. Per ora sono gratis.</p><div class="azioni"><a class="tasto" href="/casi/camera-oscura">Camera oscura, da 2 a 4</a><a class="tasto" href="/casi/murder-at-christmas">Murder at Christmas, da 12 a 18</a></div></div>`}${S.length ? html`<h2>Le tue serate</h2><ul class="elenco serate">${S.map(rigaSerata)}</ul>` : ''}</section>` });
}
export async function materiali(c, p) {
  await haLicenza(c, p); if (p === 'camera-oscura') return O.materiali(c);
  const S = (await c.env.DB.prepare('SELECT id, titolo, giorno, ora, fase FROM serate WHERE utente = ? AND prodotto = ? ORDER BY giorno DESC').bind(c.utente.id, p).all()).results;
  return sito(c, { titolo: CASO.titolo, corpo: html`<section class="largo"><h1>${CASO.titolo}</h1><p class="guida">I fascicoli sono in ordine di utilizzo, in A4, pensati per la stampa in bianco e nero.</p><div class="azioni"><a class="tasto" href="/libreria/${p}/scarica/tutto.zip" download>Scarica tutto</a><a class="tasto vuoto" href="/serate/nuova?caso=${p}">Crea una serata</a></div>
${MATERIALI.map(([t, v]) => html`<h2>${t}</h2><ul class="fascicoli">${v.map(([f, n, d, a]) => html`<li><a href="/libreria/${p}/scarica/${f}.pdf" download><b>${n}</b><span>${d}</span>${a && html`<em>${a}</em>`}<i>PDF</i></a></li>`)}</ul>`)}${S.length ? html`<h2>Le tue serate con questo caso</h2><ul class="elenco serate">${S.map(rigaSerata)}</ul>` : ''}</section>` });
}
export async function scarica(c, p, f) {
  await haLicenza(c, p); if (!FILE[p]?.has(f)) throw new Errore(404, 'File non trovato.');
  const b = await byte(c.env, (p === 'camera-oscura' ? 'co/stampe/' : 'stampe/') + f);
  return new Response(b, { headers: intesta({ 'Content-Type': f.endsWith('.zip') ? 'application/zip' : 'application/pdf', 'Content-Disposition': `attachment; filename="${f === 'tutto.zip' ? 'Murder at Christmas.zip' : f === 'camera-oscura.pdf' ? 'Camera oscura, otto fogli.pdf' : f}"`, 'Cache-Control': 'private, no-store' }) });
}
const modulo = (v, tasto) => html`<label>Nome della serata<input name="titolo" maxlength="80" value="${v.titolo || ''}" placeholder="Il Natale dai Rossi" required></label><div class="coppia"><label>Giorno<input type="date" name="giorno" value="${v.giorno || ''}" required></label><label>Ora<input type="time" name="ora" value="${v.ora || '15:00'}" required></label></div><label>Dove<input name="luogo" maxlength="160" value="${v.luogo || ''}" required></label><label>Messaggio per gli invitati (facoltativo)<textarea name="messaggio" rows="3" maxlength="600">${v.messaggio || ''}</textarea></label><button class="tasto">${tasto}</button>`;
const leggiModulo = async c => { const f = await c.rq.formData(); return { titolo: campo(f.get('titolo'), 80), giorno: campo(f.get('giorno'), 10), ora: campo(f.get('ora'), 5), luogo: campo(f.get('luogo'), 160), messaggio: campo(f.get('messaggio'), 600) }; };
const valido = v => v.titolo && v.luogo && /^\d{4}-\d\d-\d\d$/.test(v.giorno) && /^\d\d:\d\d$/.test(v.ora);
export async function nuovaSerata(c, e, v = {}) { await haLicenza(c, CASO.id); return sito(c, { titolo: 'Nuova serata', stato: e ? 422 : 200, corpo: html`<section class="largo stretto"><h1>Nuova serata</h1><p>Sono le informazioni che gli invitati leggono nel loro invito. Potrai cambiarle.</p>${e && html`<p class="avviso no" role="alert">${e}</p>`}<form method="post" class="modulo">${modulo(v, 'Crea la serata')}</form></section>` }); }
export async function nuovaSerataInvia(c) {
  await haLicenza(c, CASO.id); const v = await leggiModulo(c); if (!valido(v)) return nuovaSerata(c, 'Compila nome, giorno, ora e luogo.', v);
  if ((await c.env.DB.prepare('SELECT COUNT(*) AS n FROM serate WHERE utente = ?').bind(c.utente.id).first()).n >= 40) return nuovaSerata(c, 'Hai raggiunto il massimo di 40 serate. Elimina quelle vecchie per crearne altre.', v);
  return vai(`/serate/${await crea(c.env, c.utente.id, { ...v, prodotto: CASO.id })}?ok=serata`);
}
export async function serataMia(c, s) { const r = await c.env.DB.prepare('SELECT * FROM serate WHERE id = ?').bind(s).first(); if (!r || (r.utente !== c.utente.id && c.utente.ruolo !== 'admin')) throw new Errore(404, 'Serata non trovata.'); return r; }
export async function serata(c, sid) {
  const s = await serataMia(c, sid), I = await invitatiDi(c.env, sid), B = await leggi(c.env, 'base'), o = c.url.origin;
  const per = Object.fromEntries(I.map(i => [i.personaggio, i]));
  const ess = B.personaggi.filter(p => p.tipo !== 'facoltativo'), mancano = ess.filter(p => !presente(per[p.id])), n = I.filter(presente).length, si = I.filter(i => presente(i) && i.risposta === 'si').length;
  const riga = p => {
    const i = per[p.id], link = `${o}/i/${i.gettone}`, msg = p.tipo === 'vittima' ? `Conduci con me «${s.titolo}». Sarai ${p.nome} ${p.cognome}. Qui trovi la tua parte e la regia: ${link}` : `Sei invitato a «${s.titolo}», ${giornoLungo(s.giorno)} alle ${s.ora}. Sarai ${p.nome} ${p.cognome}. Questo link è solo tuo, non girarlo a nessuno: ${link}`;
    return html`<li class="posto${i.assente ? ' via' : ''}"><div class="chi"><b>${p.nome} ${p.cognome}</b><span>${p.ruolo}</span>${p.tipo === 'facoltativo' && html`<em>facoltativo</em>`}</div><label><span class="nascosto">Chi interpreta ${p.nome}</span><input name="n-${p.id}" value="${i.nome}" maxlength="60" placeholder="Nome dell’ospite" form="posti" autocomplete="off"></label><div class="stato">${i.assente ? 'Assente' : !i.nome ? 'Da assegnare' : i.risposta === 'si' ? 'Ci sarà' : i.risposta === 'no' ? 'Non viene' : i.visto ? 'Invito letto' : 'Da invitare'}${i.nota && html`<small>${i.nota}</small>`}</div><div class="mosse">${i.nome && !i.assente ? html`<button type="button" class="link" data-copia="${msg}">Copia invito</button><a class="link" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<details class="altro"><summary aria-label="Altre azioni per ${p.nome}">Altro</summary><div>${i.nome && !i.assente ? html`<a href="/i/${i.gettone}" target="_blank">Apri la sua pagina</a>` : ''}<button form="az-${p.id}" name="a" value="rigenera">Nuovo link</button>${p.tipo !== 'vittima' ? html`<button form="az-${p.id}" name="a" value="${i.assente ? 'presente' : 'assente'}">${i.assente ? 'Rimetti in gioco' : 'Segna assente'}</button>` : ''}</div></details></div></li>`;
  };
  const gruppo = (t, d, f) => html`<h3>${t}</h3><p class="piano">${d}</p><ul class="posti">${B.personaggi.filter(f).map(riga)}</ul>`;
  return sito(c, { titolo: s.titolo, js: ['copia'], corpo: html`<section class="largo"><div class="testata"><div><h1>${s.titolo}</h1><p>${giornoLungo(s.giorno)}, ore ${s.ora}. ${s.luogo}</p></div><a class="tasto" href="/regia/${s.id}">Apri la regia</a></div>
<dl class="dati"><div><dt>Giocatori</dt><dd>${n}</dd></div><div><dt>Confermati</dt><dd>${si}</dd></div><div><dt>Fase</dt><dd>${s.fase < 2 ? 'Preparazione' : s.fase >= 11 ? 'Conclusa' : 'In corso'}</dd></div></dl>
${mancano.length ? html`<p class="avviso">Mancano ${mancano.length === 1 ? 'un personaggio indispensabile' : mancano.length + ' personaggi indispensabili'}: ${mancano.map(p => p.nome).join(', ')}.</p>` : html`<p class="avviso ok">Tutti i personaggi indispensabili sono assegnati.</p>`}
<form id="posti" method="post" action="/serate/${s.id}/posti"></form>${B.personaggi.map(p => html`<form id="az-${p.id}" method="post" action="/serate/${s.id}/invitato/${p.id}"></form>`)}
<h2>I personaggi</h2>${gruppo('Le vittime', 'Muoiono al brindisi e conducono il gioco. Di solito sei tu, con una persona di fiducia.', p => p.tipo === 'vittima')}${gruppo('Montecchi', 'Indagano sui Capuleti, con il telefono di Rebecca.', p => p.fam === 'M' && p.tipo !== 'vittima')}${gruppo('Capuleti', 'Indagano sui Montecchi, con il telefono di Alessio.', p => p.fam === 'C' && p.tipo !== 'vittima')}<div class="salva"><button class="tasto" form="posti">Salva i nomi</button></div>
<div class="due"><div><h2>Schermi della serata</h2><ul class="schermi"><li><div><b>Telefono di Rebecca</b><span>Per i Montecchi. Aprilo su un dispositivo da lasciare sul tavolo.</span></div><button type="button" class="link" data-copia="${o}/telefono/${s.tel_rebecca}">Copia link</button><a class="link" href="/telefono/${s.tel_rebecca}" target="_blank">Apri</a></li><li><div><b>Telefono di Alessio</b><span>Per i Capuleti.</span></div><button type="button" class="link" data-copia="${o}/telefono/${s.tel_alessio}">Copia link</button><a class="link" href="/telefono/${s.tel_alessio}" target="_blank">Apri</a></li><li><div><b>TV o tablet di sala</b><span>Vai su ${o.replace(/^https?:\/\//, '')}/tv e scrivi il codice <strong>${s.tv_codice}</strong></span></div><a class="link" href="/tv/${s.tv_codice}" target="_blank">Apri</a></li></ul></div>
<div><h2>Oggetti da preparare</h2><p>Oltre ai materiali stampati servono tre oggetti di scena. Vanno nella busta con le carte.</p><ul class="segni">${B.personaggi.filter(p => p.oggetto).map(p => html`<li><b>${p.nome}</b>: ${p.oggetto}</li>`)}</ul><p><a href="/libreria/${s.prodotto}">Scarica i materiali</a></p></div></div>
<details class="impostazioni"><summary>Modifica o elimina la serata</summary><form method="post" action="/serate/${s.id}/dati" class="modulo">${modulo(s, 'Salva')}</form><form method="post" action="/serate/${s.id}/ricomincia" data-conferma="Riportare la serata all’inizio? Si cancellano bacheche, verbali, avvisi e foto. Nomi e inviti restano."><button class="tasto vuoto">Riporta all’inizio</button></form><form method="post" action="/serate/${s.id}/elimina" data-conferma="Eliminare per sempre la serata e tutti gli inviti?"><button class="tasto pericolo">Elimina la serata</button></form></details></section>` });
}
export async function serataAzione(c, sid, a, extra) {
  const s = await serataMia(c, sid), DB = c.env.DB, qui = `/serate/${sid}`;
  if (a === 'dati') { const v = await leggiModulo(c); if (!valido(v)) throw new Errore(422, 'Compila nome, giorno, ora e luogo.'); await DB.prepare('UPDATE serate SET titolo = ?, giorno = ?, ora = ?, luogo = ?, messaggio = ?, rev = rev + 1 WHERE id = ?').bind(v.titolo, v.giorno, v.ora, v.luogo, v.messaggio, sid).run(); return vai(qui + '?ok=salvato'); }
  if (a === 'posti') { const f = await c.rq.formData(), q = []; for (const i of await invitatiDi(c.env, sid)) if (f.has('n-' + i.personaggio)) { const n = campo(f.get('n-' + i.personaggio), 60); if (n !== i.nome) q.push(DB.prepare("UPDATE invitati SET nome = ?, assente = CASE WHEN ? = '' THEN assente ELSE 0 END, risposta = '', visto = NULL, nota = '' WHERE id = ?").bind(n, n, i.id)); } if (q.length) await DB.batch([...q, tocca(c.env, sid)]); return vai(qui + '?ok=salvato'); }
  if (a === 'invitato') {
    const f = await c.rq.formData(), z = f.get('a'); if (!/^[a-z]+$/.test(extra)) throw new Errore(404, 'Personaggio non trovato.');
    if (z === 'rigenera') { await DB.batch([DB.prepare('UPDATE invitati SET gettone = ?, visto = NULL WHERE serata = ? AND personaggio = ?').bind(gettone(24), sid, extra), tocca(c.env, sid)]); return vai(qui + '?ok=rigenerato'); }
    if (z === 'assente' || z === 'presente') { await DB.batch([DB.prepare("UPDATE invitati SET assente = ? WHERE serata = ? AND personaggio = ? AND personaggio NOT IN ('rebecca', 'alessio')").bind(z === 'assente' ? 1 : 0, sid, extra), tocca(c.env, sid)]); return vai(qui + '?ok=salvato'); }
  }
  if (a === 'ricomincia') { await DB.batch([DB.prepare("UPDATE serate SET fase = 0, fase_da = ?, tv = '{}', foto = NULL, chiusa = NULL, spoiler = 0, rev = rev + 1 WHERE id = ?").bind(adesso(), sid), ...['bacheca', 'verbali', 'annunci', 'dialoghi'].map(t => DB.prepare(`DELETE FROM ${t} WHERE serata = ?`).bind(sid))]); return vai(qui + '?ok=salvato'); }
  if (a === 'elimina') { await DB.prepare('DELETE FROM serate WHERE id = ?').bind(sid).run(); return vai('/libreria?ok=eliminata'); }
  throw new Errore(404, 'Azione non trovata.');
}
export { FASI, FAM, annota, crudo };
