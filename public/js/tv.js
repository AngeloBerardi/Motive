// Lo schermo di sala di Murder at Christmas: scene, tempo, lettere e la voce del Corvo.
import { esc, $, righe, chiedi, segui, finito, restaAcceso } from './base.js';
import * as Su from './co-suono.js';
import { Corvo } from './co-corvo.js';
import { anima } from './vivo.js';
const k = document.body.dataset.gettone, app = $('#app'), fx = Su.fx, attendi = ms => new Promise(r => setTimeout(r, ms)), fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;
let D = null, scarto = 0, cod = '', vista = '', scena = '', acceso = false, voce = true, detti = new Set(), annuncio = 0, giro = 0;
app.innerHTML = `<div id="palco"><div id="foto"></div><div id="velo"></div><div id="mezzo"></div><canvas id="corvo" width="620" height="560"></canvas><p id="sotto" aria-live="polite"></p><p id="annuncio" role="status"></p></div>
<div id="soglia"><img src="/co/corvo.webp" alt="" width="1208" height="1080"><button class="tasto" data-voce="1" autofocus>Accendi, parla il Corvo</button><button class="tasto vuoto" data-voce="0">Accendi, le frasi le dite voi</button><p>Alza il volume. Con il telecomando premi OK.</p></div>`;
const palco = $('#palco'), mezzo = $('#mezzo'), corvo = new Corvo($('#corvo')), adesso = () => Date.now() - scarto;
const misura = () => { const q = Math.min(innerWidth / 1920, innerHeight / 1080); palco.style.transform = `translate(${(innerWidth - 1920 * q) / 2}px,${(innerHeight - 1080 * q) / 2}px) scale(${q})`; }; addEventListener('resize', misura); misura();
const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, file = n => `/api/tv/${k}/m/${n}`;
// Per ogni fase: musica, tensione, rumori di fondo, scena da mostrare
const CLIMA = { prologo: [.55, 0, { pioggia: 0 }], calici: [.35, 1, {}], brindisi: [0, 0, { ronzio: .25 }], r1: [.42, 0, {}], r2: [.45, 0, {}], r3: [.5, 1, {}], verbale: [.4, 1, {}], tredicesima: [0, 0, { ronzio: .3 }], verita: [.5, 0, {}], chiuso: [.7, 0, {}] };
const nomeScena = () => D.faseInfo.n < 2 ? 'attesa' : D.faseInfo.id;
function sfondo() {
  const n = nomeScena(); if (n === scena) return; scena = n; const s = D.scene?.[n] || D.scene?.attesa || {}, c = document.createElement('div'); c.className = 'viva'; if (s.foto) { const i = new Image(); i.src = file(s.foto); i.alt = ''; i.onerror = () => i.remove(); c.append(i); }
  const vecchie = [...$('#foto').children]; $('#foto').append(c); void c.offsetWidth; c.classList.add('su'); setTimeout(() => vecchie.forEach(x => x.remove()), 1600);
  anima(c, { video: s.video && file(s.video), effetto: s.effetto || (s.foto ? '' : 'luci') }); const [m, t, a] = CLIMA[n] || [.5, 0, {}]; Su.suona(m, t); Su.ambiente(a); palco.dataset.scena = n;
}
async function parla(n, testo) { if (!acceso || !voce || detti.has(n)) return; detti.add(n); const p = $('#sotto'); if (testo) { p.textContent = testo; p.classList.add('su'); } await Su.battuta(file(n + '.mp3'), { testo: testo || '' }); await attendi(1400); if (p.textContent === testo) p.classList.remove('su'); }
// La lettera si scrive da sola e, se il Corvo la legge, tiene il suo passo
async function batti(t, el, n) {
  const io = ++giro; el.innerHTML = righe(t); const pezzi = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) pezzi.push([w.currentNode, w.currentNode.textContent]); const tot = t.length, scorri = () => { const f = $('.tv-lettera'); if (f) f.scrollTop = f.scrollHeight; };
  if (fermo) { if (acceso && voce) Su.battuta(file(`lettera-${n}.mp3`)); return; } pezzi.forEach(x => { x[0].textContent = ''; }); let letta = false, passo = 38; if (acceso && voce) { const p = file(`lettera-${n}.mp3`); passo = Math.max(30, (D.durate?.[n] || tot * .062) * 1000 / tot); letta = true; Su.battuta(p); await attendi(500); }
  for (const [nodo, testo] of pezzi) for (let j = 1; j <= testo.length; j++) { if (io !== giro || !el.isConnected) return; nodo.textContent = testo.slice(0, j); if (acceso && !letta && j % 2 === 0 && testo[j - 1] !== ' ') fx('tasto'); if (j % 12 === 0) scorri(); await attendi(passo); } scorri();
}
function disegna() {
  sfondo(); const f = D.faseInfo, l = D.lettera, a = D.annuncio && adesso() - D.annuncio.creato < 90000 ? D.annuncio : null, chiave = JSON.stringify([f.n, l]);
  const p = $('#annuncio'); p.classList.toggle('su', !!a); if (a) { p.textContent = a.testo; if (a.id !== annuncio) { annuncio = a.id; if (acceso) fx('squillo'); } }
  if (chiave === vista) return; vista = chiave; giro++; if (acceso) { Su.zitto(); $('#sotto').classList.remove('su'); } palco.dataset.vista = l ? 'lettera' : 'fase';
  if (l?.chiusa) { cod = ''; mezzo.innerHTML = `<div class="tv-codice"><h1>La dodicesima lettera</h1><p>È chiusa da un codice di quattro cifre.</p><output aria-live="polite">${'<i></i>'.repeat(4)}</output><div class="tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0].map(x => `<button data-c="${x}">${x === 'C' ? 'Cancella' : x}</button>`).join('')}</div></div>`; if (acceso) { fx('serratura'); parla('chiusa'); } return; }
  if (l) { mezzo.innerHTML = '<div class="tv-lettera"><div class="foglio grande"></div></div>'; if (acceso) { fx('carta'); corvo.sbatti(); } batti(l.testo, $('.foglio'), l.n); return; }
  mezzo.innerHTML = `<div class="tv-fase">${f.n < 2 ? `<h1>${esc(D.titolo)}</h1><p>Il gioco sta per cominciare.</p>` : f.id === 'chiuso' ? '<h1>Caso chiuso</h1><p>La verità, adesso, la sapete tutti.</p>' : `<h1>${esc(f.t)}</h1><p>${esc(f.domanda || f.sotto)}</p>${f.ora ? `<p class="storia-ora">Nella storia sono le ${f.ora}</p>` : ''}${f.min ? '<b class="conto"></b>' : ''}`}</div>`;
  if (acceso) entra(f);
}
// Chi accende la TV a metà fase non risente la frase d'apertura
function entra(f) {
  if (adesso() - f.da > 60000) return; ({ calici: () => fx('ala'), brindisi: () => { fx('colpo'); fx('tuono', .7); palco.classList.add('lampo'); setTimeout(() => palco.classList.remove('lampo'), 1000); }, r1: () => fx('colpo'), r2: () => fx('colpo'), r3: () => fx('colpo'), verbale: () => fx('carta'), tredicesima: () => fx('serratura'), chiuso: () => fx('giusto') }[f.id] || (() => fx('ala')))(); corvo.sbatti();
  const t = D.frasi?.[f.id]; if (t) setTimeout(() => D.faseInfo.id === f.id && !D.lettera && parla(f.id, /^r\d$|^chiuso$/.test(f.id) ? '' : t), 1600);
}
const punti = () => [...document.querySelectorAll('output i')];
async function mostra() { const o = punti(); o.forEach((x, i) => x.classList.toggle('si', i < cod.length)); if (cod.length < 4) return; const v = cod; cod = ''; const r = await chiedi(`tv/${k}/codice`, { codice: v }).catch(() => ({})); if (r.ok) { fx('giusto'); return carica(); } fx('no'); $('output')?.classList.add('no'); setTimeout(() => { $('output')?.classList.remove('no'); punti().forEach(x => x.classList.remove('si')); }, 700); }
const cifra = x => { fx('tasto'); cod = x === 'C' ? '' : (cod + x).slice(0, 4); mostra(); };
async function accendi(v) { voce = v; const p = document.documentElement; try { await (p.requestFullscreen?.() ?? p.webkitRequestFullscreen?.()); } catch { /* alcune TV sono già a tutto schermo */ } await Promise.race([Su.accendi(), attendi(1500)]); $('#soglia').remove(); acceso = true; scena = ''; vista = ''; $('#foto').innerHTML = ''; if (D) disegna(); }
document.addEventListener('click', e => { const v = e.target.closest('[data-voce]'); if (v) return accendi(v.dataset.voce === '1'); const b = e.target.closest('[data-c]'); if (b) cifra(b.dataset.c); else if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); });
document.addEventListener('keydown', e => { if (!$('.tv-codice')) return; if (/^\d$/.test(e.key)) cifra(e.key); if (e.key === 'Backspace') cifra('C'); });
async function carica() { const r = await chiedi(`tv/${k}/stato`, undefined, D ? { 'X-Rev': String(D.rev) } : {}); scarto = Date.now() - r.ora; if (r.faseInfo) D = r; disegna(); }
// Il tempo sta nell'obiettivo del Corvo e, in grande, negli ultimi cinque minuti
setInterval(() => {
  if (!D) return; const f = D.faseInfo, tot = f.min * 60, r = f.min && !D.lettera ? (f.da + f.min * 60000 - adesso()) / 1000 : null; const t = r == null ? '' : r > 0 ? mm(r) : '0:00', c = $('.conto'); if (c) { c.textContent = t; c.classList.toggle('poco', r < 300); } corvo.testo = t; corvo.frazione = r == null ? 1 : Math.max(0, r / tot); corvo.allarme = r != null && r < 300; if (r == null || !acceso) return;
  if (f.id === 'calici' && r < 61 && r > 50) parla('minuto', 'Un minuto al brindisi.'); if (/^r\d$/.test(f.id)) { if (r < 300 && r > 285) { if (!detti.has('5' + f.id)) { detti.add('5' + f.id); detti.delete('cinque'); parla('cinque', 'Mancano cinque minuti.'); Su.suona(.55, 2); } } if (r < 0 && r > -8 && !detti.has('0' + f.id)) { detti.add('0' + f.id); detti.delete('scaduto'); parla('scaduto', 'Tempo scaduto.'); } }
}, 500);
let ult = 0; requestAnimationFrame(function passo(t) { requestAnimationFrame(passo); if (t - ult < 45) return; ult = t; corvo.disegna(t); });
try { await carica(); restaAcceso(); $('#soglia button')?.focus(); segui(carica, () => 5000, 'tv/' + k); } catch (e) { finito(e.message); }
