import { esc, $, $$, righe, pare, chiedi, dillo, prova, memoria, segui, finito, orario, giorno, VOCI, leggiVerbale } from './base.js';
const g = document.body.dataset.gettone, K = 'i.' + g.slice(0, 8); let D = null, vista = location.hash.slice(1) || 'io', persona = null, viste = memoria.leggi(K + '.viste', []), note = memoria.leggi(K + '.note', {}), coperta = false;
const BUSTE = [['sera', 'La busta del gioco', 'Si apre quando lo decide la regia, di solito la sera prima.'], ['r1', 'Primo round', 'Si apre dopo il brindisi.'], ['r2', 'Secondo round', 'Si apre con la seconda lettera.'], ['r3', 'Terzo round', 'Si apre alle sette della storia.'], ['fine', 'La verità', 'Si apre a gioco finito.']];
const FAM = { M: 'Montecchi', C: 'Capuleti' };
const chi = id => D.personaggi.find(p => p.id === id);
const nomeDi = id => { const p = chi(id); return p ? p.nome + ' ' + p.cognome : id; };
const lista = a => `<ul>${(a || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const sez = (t, c) => c ? `<section><h3>${t}</h3>${c}</section>` : '';
// Le parti lunghe della scheda si aprono con un tocco e restano come le hai lasciate
const apre = (t, c, su) => { if (!c) return ''; const a = memoria.leggi(K + '.parti', {})[t] ?? su; return `<details class="parte" data-parte="${esc(t)}" ${a ? 'open' : ''}><summary><h3>${t}</h3></summary><div>${c}</div></details>`; };
function testa() {
  const p = chi(D.io.id), f = D.faseInfo;
  return `<header class="tessera"><div><h1>${esc(p.nome)} <span>${esc(p.cognome)}</span></h1><p>${esc(p.ruolo)}</p></div><button class="tondo" data-copri aria-label="Copri lo schermo">Copri</button></header>${f.n >= 2 && f.n < 11 ? `<p class="ora-storia"><b>${esc(f.t)}</b>${f.ora ? ` · nella storia sono le ${f.ora}` : ''}${f.domanda ? `<span>${esc(f.domanda)}</span>` : ''}</p>` : ''}`;
}
function invito() {
  const s = D.serata, r = D.io.risposta;
  return `<section class="convocazione"><h2>${esc(s.titolo)}</h2><p><b>${giorno(s.giorno)}, ore ${s.orario}</b><br>${esc(s.luogo)}</p>${s.messaggio ? righe(s.messaggio) : ''}<form data-risposta><fieldset><legend>Ci sarai?</legend><label><input type="radio" name="risposta" value="si" ${r === 'si' ? 'checked' : ''} required><span>Ci sarò</span></label><label><input type="radio" name="risposta" value="no" ${r === 'no' ? 'checked' : ''}><span>Non posso</span></label></fieldset><label>Una nota per chi organizza (facoltativa)<input name="nota" maxlength="200" value="${esc(D.io.nota)}"></label><button class="tasto">${r ? 'Aggiorna la risposta' : 'Rispondi'}</button></form></section>`;
}
function busta([k, t, quando]) {
  if (!D.buste.includes(k)) return `<div class="busta chiusa"><h3>${t}</h3><p>${quando}</p></div>`;
  const b = D.scheda.buste[k], nuova = !viste.includes(k);
  const dentro = `${pare(b.comune)}${b.passi ? `<ol class="orari">${b.passi.map(([q, x]) => `<li><b>${esc(q)}</b><p>${esc(x)}</p></li>`).join('')}</ol>` : ''}${b.punti ? lista(b.punti) : ''}${b.teste?.length ? `<div class="testimonianza"><h4>${esc(b.teste[0])}</h4>${b.teste.slice(1).map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}${(b.eredita || []).map(e => `<div class="testimonianza"><h4>${esc(e.da)} oggi non c’è: la sua testimonianza passa a te</h4>${e.teste.slice(1).map(x => `<p>${esc(x)}</p>`).join('')}</div>`).join('')}${b.verita ? pare(b.verita) : ''}${b.cronologia ? `<h4>Minuto per minuto</h4><ul class="crono">${b.cronologia.map(([o, x]) => `<li><b>${esc(o)}</b>${esc(x)}</li>`).join('')}</ul>` : ''}${b.segreti ? `<h4>I segreti di tutti</h4><ul class="crono larga">${b.segreti.map(([n, x]) => `<li><b>${esc(n)}</b>${esc(x)}</li>`).join('')}</ul>` : ''}${b.epilogo ? `<h4>Che cosa ti succede dopo</h4><p>${esc(b.epilogo)}</p>` : ''}${b.messaggi?.length ? `<details><summary>I tuoi messaggi, com’erano nei telefoni</summary><p>Li hai scritti tu nella storia: chi indaga potrebbe averli davanti.</p><ul class="crono larga">${b.messaggi.map(m => `<li><b>${esc(m[0])}${m[1] ? ', ' + esc(m[1]) : ''}</b>${esc(m[2])}</li>`).join('')}</ul></details>` : ''}`;
  return `<details class="busta" data-busta="${k}" ${nuova ? '' : memoria.leggi(K + '.ap', '') === k ? 'open' : ''}><summary><h3>${t}</h3>${nuova ? '<em>nuova</em>' : ''}</summary><div>${dentro}</div></details>`;
}
function io() {
  const s = D.scheda;
  if (D.io.regia) return `${D.faseInfo.n < 2 ? invito() : ''}<section class="alla-regia"><h2>Conduci tu</h2><p>Il tuo personaggio muore al brindisi. Dopo diventi uno spirito e guidi il gioco dalla regia.</p><a class="tasto" href="/i/${g}/regia">Apri la regia</a></section>${sez('Chi sei', pare(s.sei))}${sez('Da vivi', `<ol class="orari">${s.copione.map(([q, x]) => `<li><b>${esc(q)}</b><p>${esc(x)}</p></li>`).join('')}</ol>`)}${sez('Da spiriti', `<ol class="orari">${s.spirito.map(([q, x]) => `<li><b>${esc(q)}</b><p>${esc(x)}</p></li>`).join('')}</ol>`)}`;
  const b = BUSTE.map(busta).join('');
  const carte = `<div class="carte">${[['mezzo', 'Mezzo'], ['traccia', 'Traccia']].flatMap(([k, n]) => s.carte[k].map(([t, d]) => `<div class="carta ${k}"><small>${n}</small><b>${esc(t)}</b><p>${esc(d)}</p></div>`)).join('')}</div>`;
  const scheda = `<div class="breve">${s.breve.map(([t, x]) => `<div><h4>${esc(t)}</h4><p>${esc(x)}</p></div>`).join('')}</div>${apre('Chi sei', pare(s.sei), true)}${apre('Il tuo segreto', pare(s.segreto), true)}${apre('Che cosa sai', pare(s.sai))}${apre('Che cosa non sai', pare(s.nonsai))}${apre('Che cosa vuoi', pare(s.vuoi))}${apre('Le persone intorno a te', `<dl class="gente">${s.persone.map(([p, x]) => `<div><dt>${esc(nomeDi(p))}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>`)}${apre('Come recitare', pare(s.recita) + `<ul class="frasi">${s.frasi.map(f => `<li>«${esc(f)}»</li>`).join('')}</ul>`)}${apre('Come vestirti', lista(s.indossa))}${apre('Se ti chiedono', `<dl class="gente">${s.domande.map(([q, r]) => `<div><dt>${esc(q)}</dt><dd>«${esc(r)}»</dd></div>`).join('')}</dl>`)}${sez('Le tue quattro carte', carte)}`;
  const presto = D.faseInfo.n < 2;
  return presto ? `${invito()}${scheda}<section><h3>Le buste</h3>${b}</section>` : `<section><h3>Le tue buste</h3>${b}</section>${scheda}`;
}
function mondo() {
  if (persona) { const p = chi(persona), n = note[persona] || ''; return `<button class="link" data-persona="">Tutti i personaggi</button><section class="ritratto"><h2>${esc(p.nome)} ${esc(p.cognome)}</h2><p class="motto">«${esc(p.motto)}»</p>${p.giocatore ? `<p>Lo interpreta ${esc(p.giocatore)}.</p>` : p.vittima ? '' : '<p>Oggi non è in gioco.</p>'}${pare(p.pubblico)}</section>${D.io.regia ? '' : `<label class="appunti">I tuoi appunti<textarea rows="5" data-nota="${p.id}" maxlength="2000">${esc(n)}</textarea><small>Restano solo su questo dispositivo.</small></label>`}`; }
  const f = k => `<h3>${FAM[k]}</h3><ul class="gente-elenco">${D.personaggi.filter(p => p.fam === k).map(p => `<li class="${p.assente && !p.vittima ? 'via' : ''}"><button data-persona="${p.id}"><b>${esc(p.nome)} ${esc(p.cognome)}</b><span>${esc(p.giocatore || (p.vittima ? '' : 'non in gioco'))}</span><p>${esc(p.legame)}</p>${note[p.id] ? '<i>appunti</i>' : ''}</button></li>`).join('')}</ul>`;
  return `<h2>Le due famiglie</h2>${f('M')}${f('C')}<details class="storia"><summary>La storia fin qui</summary><div class="prosa">${D.storia}</div></details><details class="storia"><summary>Come si gioca</summary><div class="prosa">${D.regole}</div></details>`;
}
const lettere = () => `<h2>Le lettere del Corvo</h2><p>Ognuna è arrivata a una famiglia, e parlava dell’altra.</p>${[...D.lettere].reverse().map(l => `<details class="missiva" ${l.n > 9 ? 'open' : ''}><summary><b>${l.n}</b><span>${l.quando ? `${esc(l.quando)}, a: ${esc(l.a)}` : 'Oggi'}</span></summary><div class="foglio">${righe(l.testo)}</div>${l.seguito ? `<p class="seguito">${esc(l.seguito)}</p>` : ''}</details>`).join('')}`;
function famiglia() {
  if (D.io.regia) return '';
  const n = D.faseInfo.n, fam = FAM[D.io.fam];
  if (n < 5) return `<h2>La bacheca dei ${fam}</h2><div class="vuoto"><p>Si apre dopo il brindisi. Qui raccoglierete le prove trovate nel telefono e quelle strappate agli altri.</p></div>`;
  let v = '';
  if (n >= 8) { const x = D.verbale; v = x.inviato || n > 8 ? `<section class="verbale"><h2>Il vostro verbale</h2>${x.inviato ? `<p>Consegnato alle ${orario(x.inviato)}.</p>` : '<p>Non è stato consegnato in tempo. Questa è l’ultima bozza.</p>'}${leggiVerbale(x.dati)}</section>` : `<section class="verbale"><h2>Il verbale</h2><p>Una sola versione per tutta la famiglia. Scrive una persona sola: quando salva, gli altri vedono la bozza.</p><form data-verbale>${VOCI.map(([t, c]) => `<fieldset><legend>${t}</legend>${c.map(([k, et]) => `<label>${et}${k.endsWith('chi') || ['doppio', 'corvo', 'complice'].includes(k) ? `<select name="${k}"><option value="">Scegli</option>${D.personaggi.map(p => `<option ${x.dati[k] === p.nome + ' ' + p.cognome ? 'selected' : ''}>${esc(p.nome + ' ' + p.cognome)}</option>`).join('')}</select>` : `<textarea name="${k}" rows="2" maxlength="600">${esc(x.dati[k])}</textarea>`}</label>`).join('')}</fieldset>`).join('')}<div class="azioni"><button class="tasto vuoto" name="come" value="bozza">Salva la bozza</button><button class="tasto" name="come" value="invia">Consegna il verbale</button></div></form></section>`; }
  const T = { prova: 'Prova', sospetto: 'Sospetto', orario: 'Orario' };
  return `${v}<h2>La bacheca dei ${fam}</h2>${n <= 10 ? `<details class="nuova-voce"><summary>Aggiungi una prova</summary><form data-voce><label>Che cosa avete scoperto<input name="titolo" maxlength="120" required></label><label>Dettagli<textarea name="testo" rows="3" maxlength="800"></textarea></label><div class="coppia"><label>Tipo<select name="tipo"><option value="prova">Prova</option><option value="sospetto">Sospetto</option><option value="orario">Orario</option></select></label><label>Riguarda<select name="persona"><option value="">Nessuno in particolare</option>${D.personaggi.map(p => `<option value="${p.id}">${esc(p.nome)} ${esc(p.cognome)}</option>`).join('')}</select></label></div><button class="tasto">Metti in bacheca</button></form></details>` : ''}${D.bacheca.length ? `<ul class="bacheca">${[...D.bacheca].reverse().map(b => `<li class="${b.tipo}"><header><em>${T[b.tipo]}</em><time>${orario(b.creato)}</time></header><b>${esc(b.titolo)}</b>${b.foto ? `<img src="/api/i/${g}/prova/${b.foto}" alt="" loading="lazy">` : ''}${b.testo ? righe(b.testo) : ''}${b.persona ? `<p class="su-chi">${esc(nomeDi(b.persona))}</p>` : ''}<footer>${esc(b.autore)}<button class="link" data-togli="${b.id}">Togli</button></footer></li>`).join('')}</ul>` : '<div class="vuoto"><p>Ancora niente. Tenete premuto un messaggio o una foto nel telefono per mandarli qui, oppure scrivete quello che vi hanno detto.</p></div>'}`;
}
function avvisi() { const v = memoria.leggi(K + '.avv', 0), n = D.annunci.filter(a => a.creato > v); return n.length ? `<div class="annuncio" role="alert">${n.map(a => `<p>${esc(a.testo)}</p>`).join('')}<button class="tasto piccolo" data-letto>Ho letto</button></div>` : ''; }
const VISTE = { io, mondo, lettere, famiglia };
function disegna(tieni) {
  const y = scrollY; if (!VISTE[vista] || (vista === 'famiglia' && D.io.regia)) vista = 'io';
  const nav = [['io', 'La mia parte'], ['mondo', 'Personaggi'], ['lettere', 'Lettere'], ...(D.io.regia ? [] : [['famiglia', 'Famiglia']])], nuove = BUSTE.some(b => D.buste.includes(b[0]) && !viste.includes(b[0])) && !D.io.regia;
  $('#app').innerHTML = `${testa()}${avvisi()}<main class="vista">${VISTE[vista]()}</main><nav class="barra-gioco" aria-label="Sezioni">${nav.map(([k, t]) => `<button data-vista="${k}" ${k === vista ? 'aria-current="page"' : ''}>${t}${k === 'io' && nuove ? '<i aria-label="novità"></i>' : ''}</button>`).join('')}</nav>`;
  if (tieni) scrollTo(0, y); else scrollTo(0, 0);
}
async function carica(tieni) { const n = await chiedi(`i/${g}/stato`), primo = !D; D = n; const att = document.activeElement; if (!primo && att && /^(INPUT|TEXTAREA|SELECT)$/.test(att.tagName) && att.closest('#app')) { D.sospeso = true; return; } disegna(tieni); }
document.addEventListener('focusout', () => setTimeout(() => { if (D?.sospeso && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && !$('form[data-verbale]') && !$('details.nuova-voce[open]')) { D.sospeso = false; disegna(true); } }, 150));
document.addEventListener('click', async e => {
  const t = e.target, v = t.closest('[data-vista]'); if (v) { vista = v.dataset.vista; persona = null; history.replaceState(null, '', '#' + vista); return disegna(); }
  const p = t.closest('[data-persona]'); if (p) { persona = p.dataset.persona || null; return disegna(); }
  if (t.closest('[data-copri]')) { coperta = true; const d = document.createElement('button'); d.className = 'coperta'; d.innerHTML = '<img src="/img/corvo.webp" alt="" width="151" height="135"><b>Pagina coperta</b><span>Tocca per riaprirla</span>'; d.onclick = () => { coperta = false; d.remove(); }; document.body.append(d); d.focus(); return; }
  if (t.closest('[data-letto]')) { memoria.metti(K + '.avv', Math.max(...D.annunci.map(a => a.creato))); return disegna(true); }
  const z = t.closest('[data-togli]'); if (z && await prova(() => chiedi(`i/${g}/togli`, { id: z.dataset.togli }), 'Tolta dalla bacheca.')) carica(true);
});
document.addEventListener('toggle', e => { const k = e.target.dataset?.busta; if (!k) return; if (e.target.open) { memoria.metti(K + '.ap', k); if (!viste.includes(k)) { viste.push(k); memoria.metti(K + '.viste', viste); e.target.querySelector('em')?.remove(); if (BUSTE.every(b => !D.buste.includes(b[0]) || viste.includes(b[0]))) $('.barra-gioco i')?.remove(); } } else if (memoria.leggi(K + '.ap', '') === k) memoria.metti(K + '.ap', ''); }, true);
document.addEventListener('input', e => { const n = e.target.dataset?.nota; if (n) { note[n] = e.target.value; if (!note[n].trim()) delete note[n]; memoria.metti(K + '.note', note); } });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), b = e.submitter; if (b) b.disabled = true;
  let ok = null;
  if ('risposta' in f.dataset) ok = await prova(() => chiedi(`i/${g}/risposta`, d), 'Risposta inviata.');
  if ('voce' in f.dataset) ok = await prova(() => chiedi(`i/${g}/bacheca`, d), 'È in bacheca.');
  if ('verbale' in f.dataset) { const inv = b?.value === 'invia'; if (inv && !confirm('Consegnare il verbale? Dopo non si può più cambiare.')) { b.disabled = false; return; } delete d.come; ok = await prova(() => chiedi(`i/${g}/verbale`, { dati: d, invia: inv }), inv ? 'Verbale consegnato.' : 'Bozza salvata.'); }
  if (b) b.disabled = false; if (ok) { document.activeElement?.blur(); await carica(true).catch(x => dillo(x.message, true)); disegna(true); }
});
try { await carica(); segui(async () => { const p = await chiedi(`i/${g}/polso`); if (p.rev !== D.rev) { const f = D.faseInfo.n; await carica(true); if (D.faseInfo.n > f && !coperta) dillo(`Si passa a: ${D.faseInfo.t}`); } }, () => D.faseInfo.n < 2 || D.faseInfo.n > 10 ? 60000 : 12000, 'i/' + g); } catch (e) { finito(e.message); }

document.addEventListener('toggle', e => { const p = e.target.dataset?.parte; if (!p) return; const v = memoria.leggi(K + '.parti', {}); v[p] = e.target.open; memoria.metti(K + '.parti', v); }, true);
