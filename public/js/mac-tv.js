// La sala di Murder at Christmas: la tavola dei calici sta sempre in basso, sopra passa la serata.
import { $, $$, esc, righe, chiedi, segui, finito, restaAcceso } from './base.js';
import * as Su from './co-suono.js';
import { Corvo } from './co-corvo.js';
import { anima } from './vivo.js';
const K = document.body.dataset.gettone, app = $('#app'), calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const attendi = ms => new Promise(r => setTimeout(r, ms));
let D = null, scarto = 0, scena = '', cod = '', acceso = false, buio = false, letta = null, ripiega = 0, sfoglia = false, narra = true, sfondo = null; const detti = new Set();
app.innerHTML = `<div id="palco"><div id="fondo"><img src="/img/calici.webp" alt=""></div><div id="velo"></div><canvas id="corvo" width="620" height="560"></canvas><div id="mezzo"></div><div id="tavola" aria-hidden="true"></div><p id="avviso" role="status"></p><div id="buio"><h2></h2></div><p id="detto" aria-live="polite"></p><button id="accendi">Accendi la sala</button><button id="muta" hidden>Accendi senza la voce del Corvo</button></div>`;
const palco = $('#palco'), mezzo = $('#mezzo'), corvo = new Corvo($('#corvo'));
const misura = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); palco.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; };
addEventListener('resize', misura); misura();
const mm = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const resta = () => D.faseInfo.min ? Math.max(0, D.faseInfo.da + D.faseInfo.min * 60000 - (Date.now() - scarto)) : 0;

/* La tavola: un calice a testa. Rebecca a un capo, Alessio all'altro, come sulla credenza vera */
const calice = `<svg viewBox="0 0 60 190"><defs><clipPath id="coppa"><path d="M15 6C12 50 14 92 30 104C46 92 48 50 45 6Z"/></clipPath></defs><g clip-path="url(#coppa)"><rect class="vino" x="0" y="0" width="60" height="110"/><circle class="bolla b1" cx="26" cy="96" r="1.4"/><circle class="bolla b2" cx="34" cy="90" r="1.1"/><circle class="bolla b3" cx="30" cy="100" r="1"/></g><path class="vetro" d="M15 6C12 50 14 92 30 104C46 92 48 50 45 6Z"/><path class="vetro" d="M30 104V172M12 178C18 170 42 170 48 178C42 184 18 184 12 178Z"/><path class="riflesso" d="M20 14C18 40 19 68 24 86"/></svg>`;
function tavola() {
  const t = D.tavola.filter(p => p.chi || p.id === 'rebecca' || p.id === 'alessio' || D.faseInfo.n < 2);
  const resto = t.filter(p => !['rebecca', 'alessio'].includes(p.id)), M = resto.filter(p => p.fam === 'M'), C = resto.filter(p => p.fam === 'C'), fila = [t.find(p => p.id === 'rebecca')];
  while (M.length || C.length) { if (C.length) fila.push(C.shift()); if (M.length) fila.push(M.shift()); }
  fila.push(t.find(p => p.id === 'alessio'));
  const chiave = fila.filter(Boolean).map(p => p.id).join(); const n = $('#tavola');
  if (n.dataset.f !== chiave) { n.dataset.f = chiave; n.innerHTML = fila.filter(Boolean).map((p, i) => `<figure data-id="${p.id}" style="--i:${i}">${calice}<figcaption>${esc(p.nome)}</figcaption></figure>`).join(''); }
  for (const f of $$('figure', n)) { const p = D.tavola.find(x => x.id === f.dataset.id); f.classList.toggle('caduto', p.vittima && !buio); f.classList.toggle('colpevole', D.faseInfo.n === 11 && !!D.colpevoli?.includes(p.id)); }
  livello();
}
function livello() {
  if (!D) return; const n = D.faseInfo.n, k = n < 3 ? 0 : n === 3 ? Math.min(1, 1 - resta() / (D.faseInfo.min * 60000)) : 1;
  $('#tavola').style.setProperty('--pieno', (104 - k * 72).toFixed(1) + 'px');
}

/* Il Corvo parla: una frase per fase, una volta sola */
async function frase(n, mostra = true) {
  const x = D.frasi?.[n]; if (!x || !acceso || !narra || detti.has(n)) return; detti.add(n); const p = $('#detto'); if (mostra) { p.textContent = x.t; p.classList.add('su'); palco.classList.add('parla'); } if (x.voce) await Su.battuta(x.voce, { testo: x.t }); else await attendi(1800 + x.t.length * 70); await attendi(1300); if (p.textContent === x.t) { p.classList.remove('su'); palco.classList.remove('parla'); }
}
/* Ogni fase può avere la sua fotografia, ferma o in movimento. Senza, resta il fondo dei calici */
function fondale() {
  const s = D.scene, u = s?.foto || ''; if (u === sfondo) return; sfondo = u; const c = $('#fondo'); c.classList.toggle('scena', !!u); c.innerHTML = `<img src="${u || '/img/calici.webp'}" alt="">`; anima(c, u ? { video: s.video, effetto: s.effetto } : { effetto: 'polvere' });
}

/* Le scene */
const testa = sotto => { const f = D.faseInfo; return `<header><h1>${esc(f.t)}</h1>${sotto === false ? '' : `<p>${esc(f.sotto)}</p>`}${f.ora ? `<small>Nella storia sono le ${f.ora}</small>` : ''}</header>`; };
const cast = fam => `<div><h2>${fam === 'M' ? 'Montecchi' : 'Capuleti'}</h2><ul>${D.tavola.filter(p => p.fam === fam && p.chi).map((p, i) => `<li style="--i:${i}"><b>${esc(p.chi)}</b><span>${esc(p.nome)}</span></li>`).join('')}</ul></div>`;
const bacheca = fam => `<div class="bacheca"><h2>${fam === 'M' ? 'Montecchi' : 'Capuleti'}</h2><div class="pezzi">${Array.from({ length: Math.min(D.prove[fam], 24) }, (_, i) => `<i style="--g:${((i * 47) % 13) - 6}deg"></i>`).join('')}</div><p><b>${D.prove[fam]}</b> ${D.prove[fam] === 1 ? 'prova' : 'prove'} in bacheca</p></div>`;
const S = {
  inizio: () => `<div class="titolo"><h1>Murder at Christmas</h1><p>Il brindisi di Nonna Ada</p><small>${esc(D.titolo)}</small></div>`,
  prologo: () => `${testa()}<div class="cast">${cast('M')}${cast('C')}</div>`,
  calici: () => `${testa()}<p class="grande">I calici sono sulla credenza.<br>Non guardate chi si muove.</p>`,
  brindisi: () => `<div class="titolo brindisi"><h1>Al 19 dicembre</h1><p>A chi c’è, e a chi manca.</p></div>`,
  round: () => `${testa(false)}<p class="domanda">${esc(D.faseInfo.sotto)}</p><div class="due">${bacheca('M')}${bacheca('C')}</div>`,
  verbale: () => `${testa()}<div class="due">${['M', 'C'].map(f => `<div class="busta ${D.consegnati[f] ? 'chiusa' : ''}"><h2>${f === 'M' ? 'Montecchi' : 'Capuleti'}</h2><p>${D.consegnati[f] ? 'Verbale consegnato' : 'Stanno decidendo'}</p><i></i></div>`).join('')}</div>`,
  tredicesima: () => `<div class="titolo"><h1>La tredicesima lettera</h1><p>Quella che nessuno aspettava.</p></div>`,
};
const nome = () => { const n = D.faseInfo.n; return n < 2 ? 'inizio' : n === 2 ? 'prologo' : n === 3 ? 'calici' : n === 4 ? 'brindisi' : n < 8 ? 'round' : n === 8 ? 'verbale' : n === 9 ? 'tredicesima' : 'verita'; };

/* Le lettere del Corvo, battute a macchina */
async function batti(testo, el, chiave) {
  el.innerHTML = righe(testo); const voce = narra && acceso && D.lettera?.voce, passo = voce && D.lettera.dura ? Math.max(30, D.lettera.dura * 2000 / testo.length) : 42; if (voce) Su.battuta(voce);
  if (!calmo) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodi = []; while (w.nextNode()) nodi.push([w.currentNode, w.currentNode.textContent]); nodi.forEach(x => { x[0].textContent = ''; });
    let k = 0; for (const [n, t] of nodi) for (let j = 0; j < t.length; j += 2) { if (scena !== chiave) return; n.textContent = t.slice(0, j + 2); if (!voce && k++ % 3 === 0) Su.fx('tasto'); el.scrollTop = el.scrollHeight; await attendi(passo); }
  }
  clearTimeout(ripiega); ripiega = setTimeout(() => { if (scena === chiave) { letta = D.lettera.n; scena = ''; disegna(); } }, 75000);
}

/* La verità: un capitolo alla volta, con le prove vere. Si avanza dalla regia, dal telecomando o toccando */
const gettati = new Map(); async function blob(url) { if (!gettati.has(url)) gettati.set(url, fetch(url).then(r => r.ok ? r.blob() : Promise.reject()).then(URL.createObjectURL).catch(() => { gettati.delete(url); return ''; })); return gettati.get(url); }
async function capitolo(p, chiave) {
  mezzo.innerHTML = `<article class="capitolo ${p.media.length ? '' : 'solo'}"><div class="racconto"><h1>${esc(p.t)}</h1>${p.testo.map((t, i) => `<p style="--i:${i}">${esc(t)}</p>`).join('')}</div><div class="reperti n${p.media.length}">${p.media.map((m, i) => `<figure style="--i:${i};--g:${[-3, 2.5, -1.5][i % 3]}deg">${m.video ? '<video muted loop autoplay playsinline></video>' : '<img alt="">'}</figure>`).join('')}</div></article>`;
  const r = $('.racconto'); if (r.scrollHeight > 640) r.classList.add('fitto');
  Su.fx('carta'); if (p.voce) Su.battuta(p.voce);
  const nodi = $$('.reperti figure > *'); for (let i = 0; i < p.media.length; i++) { const u = await blob(p.media[i].url); if (scena !== chiave) return; nodi[i].src = u; nodi[i].parentNode.classList.add('su'); if (p.media[i].video) nodi[i].play().catch(() => {}); }
}
function confronto(p) {
  const una = !p.alessio || p.rebecca === p.alessio && p.t !== 'Il Corvo', voci = f => p.famiglie[f].map(x => x || 'Non indicato');
  const col = (titolo, v, i) => `<section><h2>${titolo}</h2><p class="vero">${esc(v)}</p>${['M', 'C'].map(f => `<div class="risposta"><small>${f === 'M' ? 'I Montecchi hanno scritto' : 'I Capuleti hanno scritto'}</small><p>${esc(voci(f)[Math.min(i, p.famiglie[f].length - 1)])}</p></div>`).join('')}</section>`;
  const solo = p.t === 'Doppiogiochista', T = p.t === 'Il Corvo' ? ['Rebecca', 'Alessio'] : ['La morte di Rebecca', 'La morte di Alessio'];
  mezzo.innerHTML = `<article class="confronto"><h1>${esc(p.t)}</h1><div class="${solo || una && p.t === 'Doppiogiochista' ? 'una' : ''}">${solo ? col('La risposta', p.rebecca, 0) : col(T[0], p.rebecca, 0) + col(T[1], p.alessio, 1)}</div></article>`;
  Su.fx('impulso'); setTimeout(() => { if (mezzo.querySelector('.confronto')) { mezzo.querySelector('.confronto').classList.add('svelato'); Su.fx('giusto'); } }, calmo ? 0 : 4200);
}
const finale = () => `<div class="titolo fine"><h1>Caso chiuso</h1><p>La verità, adesso, la sapete tutti.</p><small>Grazie per aver brindato.</small></div>${D.foto ? '<figure class="gruppo"><img alt="La foto di gruppo di stasera"></figure>' : ''}`;

/* Il buio del brindisi: quando si apre il primo round, i due calici cadono */
async function cadono() {
  buio = true; tavola(); const b = $('#buio'), h = $('h2', b); Su.suona(0); Su.brano(null);
  if (D.scene?.colpo) new Image().src = D.scene.colpo; palco.classList.add('spento'); Su.fx('stacca'); await attendi(1600);
  for (const [id, t] of [['rebecca', 'Rebecca'], ['alessio', 'Alessio']]) { const f = $(`#tavola figure[data-id="${id}"]`); f?.classList.add('caduto'); Su.fx('colpo'); h.textContent = t; h.classList.remove('su'); void h.offsetWidth; h.classList.add('su'); await attendi(3000); }
  h.textContent = 'Due calici a terra.'; await attendi(2600); h.textContent = '';
  if (D.scene?.colpo) { const c = $('#fondo'); c.classList.add('scena'); c.innerHTML = `<img src="${D.scene.colpo}" alt="">`; anima(c, {}); sfondo = null; palco.classList.add('colpo'); await attendi(7000); palco.classList.remove('colpo'); }
  palco.classList.remove('spento'); buio = false; scena = ''; Su.fx('luce'); disegna();
}

function disegna() {
  if (!D || buio) return; fondale(); const f = D.faseInfo, l = D.lettera, a = D.annuncio && Date.now() - scarto - D.annuncio.creato < 90000 ? D.annuncio : null;
  palco.dataset.fase = nome(); tavola();
  const av = $('#avviso'); if (av.dataset.id !== String(a?.id || '')) { av.dataset.id = a?.id || ''; av.textContent = a?.testo || ''; if (a) Su.fx('squillo'); }
  const chiusa = !!l?.chiusa, carta = l && !chiusa && f.n < 10 && letta !== l.n;
  const chiave = chiusa ? 'codice' : carta ? 'lettera' + l.n : f.n >= 10 ? (f.n === 11 && !sfoglia ? 'finale' : 'passo' + f.n + '.' + D.passo) : nome() + f.n;
  palco.classList.toggle('a-carta', carta || chiusa);
  if (chiave === scena) { if (scena.startsWith('round')) $('.due', mezzo).innerHTML = bacheca('M') + bacheca('C'); if (scena.startsWith('verbale')) for (const [i, k] of ['M', 'C'].entries()) { const n = $$('.busta', mezzo)[i]; if (D.consegnati[k] && !n.classList.contains('chiusa')) { n.classList.add('chiusa'); $('p', n).textContent = 'Verbale consegnato'; Su.fx('serratura'); } } return; }
  if (scena.startsWith('lettera') && scena !== chiave) Su.zitto(); scena = chiave; clearTimeout(ripiega); $('#detto').classList.remove('su'); palco.classList.remove('parla');
  if (chiusa) { cod = ''; mezzo.innerHTML = `<div class="tv-codice"><h1>La dodicesima lettera</h1><p>È chiusa da un codice di quattro cifre.</p><output aria-live="polite">${'<i></i>'.repeat(4)}</output><div class="tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0].map(x => `<button data-c="${x}">${x === 'C' ? 'Cancella' : x}</button>`).join('')}</div></div>`; frase('chiusa', false); return; }
  if (carta) { mezzo.innerHTML = '<div class="foglio"></div>'; Su.fx('carta'); batti(l.testo, $('.foglio'), chiave); return; }
  if (chiave === 'finale') { mezzo.innerHTML = finale(); if (D.foto) blob(D.foto).then(u => { const i = $('.gruppo img'); if (i && u) { i.src = u; i.parentNode.classList.add('su'); } }); Su.brano(true); frase('chiuso', false); return; }
  if (f.n >= 10) { const p = D.passi[D.passo]; Su.brano(null); return p.tipo === 'capitolo' ? capitolo(p, chiave) : confronto(p); }
  mezzo.innerHTML = S[nome()](); Su.brano(f.n <= 2 ? true : null); if (Date.now() - scarto - f.da < 240000) setTimeout(() => scena === chiave && (D.parla || !/^r\d$/.test(f.id)) && frase(f.id, !/^r\d$/.test(f.id)), 1500);
}

/* Tempo, musica e Corvo */
let ultimo = -1;
setInterval(() => {
  if (!D) return; const f = D.faseInfo, r = resta(), timed = f.min && f.n < 10; livello();
  corvo.testo = timed ? mm(Math.ceil(r / 1000)) : ''; corvo.frazione = timed ? r / (f.min * 60000) : 0; corvo.allarme = timed && r < 300000;
  if (!acceso || buio) return; const round = f.n >= 5 && f.n <= 8;
  Su.suona(round ? .4 : f.n === 4 ? .2 : f.n === 3 ? .25 : 0, round && r < 60000 ? 2 : round && r < 300000 ? 1 : f.n === 3 ? 1 : 0);
  const s = Math.ceil(r / 1000); if (timed && s <= 10 && s > 0 && s !== ultimo) { ultimo = s; Su.fx('tic'); }
  if (f.n === 4 && Math.random() < .03) Su.fx('impulso'); if (f.n === 3 && s <= 60 && s > 50) frase('minuto');
  if (f.n >= 5 && f.n <= 7) { if (s <= 300 && s > 290 && !detti.has('5.' + f.n)) { detti.add('5.' + f.n); detti.delete('cinque'); frase('cinque'); } if (!s && Date.now() - scarto - f.da - f.min * 60000 < 9000 && !detti.has('0.' + f.n)) { detti.add('0.' + f.n); detti.delete('scaduto'); frase('scaduto'); } }
}, 500);
let prima = 0; (function giro(t) { requestAnimationFrame(giro); if (t - prima < 45) return; prima = t || 0; corvo.disegna(t || 0); })(0);

async function codice() { const o = $$('output i', mezzo); o.forEach((x, i) => x.classList.toggle('si', i < cod.length)); if (cod.length < 4) return; const v = cod; cod = ''; const r = await chiedi(`tv/${K}/codice`, { codice: v }).catch(() => ({})); if (r.ok) { Su.fx('serratura'); return carica(); } Su.fx('no'); $('output')?.classList.add('no'); setTimeout(() => { $('output')?.classList.remove('no'); $$('output i').forEach(x => x.classList.remove('si')); }, 700); }
function sposta(k) { if (!D?.passi) return; if (D.faseInfo.n === 11 && !sfoglia) { sfoglia = true; if (k > 0) D.passo = 0; return disegna(); } const p = Math.max(0, Math.min(D.passi.length - 1, D.passo + k)); if (p !== D.passo) { D.passo = p; disegna(); } }
$('#accendi').onclick = $('#muta').onclick = async e => { e.stopPropagation(); narra = e.currentTarget.id === 'accendi'; acceso = true; $('#accendi').remove(); $('#muta').remove(); document.documentElement.requestFullscreen?.().catch(() => {}); await Promise.race([Su.accendi(), attendi(1500)]); Su.ambiente({ ronzio: .06 }); scena = ''; disegna(); };
document.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { cod = b.dataset.c === 'C' ? '' : (cod + b.dataset.c).slice(0, 4); Su.fx('tasto'); codice(); } else if (D?.faseInfo.n >= 10) sposta(e.clientX < innerWidth / 3 ? -1 : 1); });
document.addEventListener('keydown', e => { if ($('.tv-codice')) { if (/^\d$/.test(e.key)) { cod = (cod + e.key).slice(0, 4); codice(); } if (e.key === 'Backspace') { cod = ''; codice(); } return; } if (['ArrowRight', 'PageDown'].includes(e.key)) sposta(1); if (['ArrowLeft', 'PageUp'].includes(e.key)) sposta(-1); });
let passoRegia = null;
async function carica() {
  const r = await chiedi(`tv/${K}/stato`, undefined, D ? { 'X-Rev': String(D.rev) } : {}); scarto = Date.now() - r.ora;
  if (r.faseInfo) {
    const prima = D; const passo = r.passi && prima?.passi && r.passo === passoRegia ? prima.passo : r.passo; passoRegia = r.passo; sfoglia = r.faseInfo.n === 11 && (sfoglia || prima?.faseInfo.n === 11 && r.passo !== prima.passoRegia); D = { ...r, passo, passoRegia: r.passo }; if ($('#muta')) $('#muta').hidden = !r.parla;
    if (prima && prima.faseInfo.n === 4 && r.faseInfo.n === 5 && acceso && !calmo) { letta = null; return cadono(); }
    if (prima && prima.faseInfo.n !== r.faseInfo.n) { letta = null; if (r.faseInfo.n > 4) Su.fx('prova'); }
    if (prima?.lettera?.n !== r.lettera?.n) letta = null;
  }
  disegna();
}
try { await carica(); restaAcceso(); segui(carica, () => 5000, 'tv/' + K); } catch (e) { finito(e.message); }
