import { esc, $, righe, chiedi, segui, finito, restaAcceso } from './base.js';
const k = document.body.dataset.gettone; let D = null, scritta = '', scarto = 0, cod = '';
const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function batti(t, el) { const r = matchMedia('(prefers-reduced-motion: reduce)').matches; el.innerHTML = righe(t); if (r) return; const n = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (w.nextNode()) n.push([w.currentNode, w.currentNode.textContent]); n.forEach(x => { x[0].textContent = ''; }); let i = 0, j = 0; (function giro() { if (!el.isConnected || i >= n.length) return; j += 2; n[i][0].textContent = n[i][1].slice(0, j); if (j >= n[i][1].length) { i++; j = 0; } setTimeout(giro, 38); })(); }
function disegna() {
  const f = D.faseInfo, l = D.lettera, a = D.annuncio && Date.now() - scarto - D.annuncio.creato < 90000 ? D.annuncio : null;
  const chiave = JSON.stringify([f.n, l, a?.id]); if (chiave === scritta) return; scritta = chiave;
  const app = $('#app');
  if (l?.chiusa) { cod = ''; app.innerHTML = `<div class="tv-codice"><h1>La dodicesima lettera</h1><p>È chiusa da un codice di quattro cifre.</p><output aria-live="polite">${'<i></i>'.repeat(4)}</output><div class="tasti">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0].map(x => `<button data-c="${x}">${x === 'C' ? 'Cancella' : x}</button>`).join('')}</div></div>`; return; }
  if (l) { app.innerHTML = `<div class="tv-lettera"><div class="foglio grande"></div></div>`; batti(l.testo, $('.foglio')); return; }
  app.innerHTML = `<div class="tv-fase"><img src="/img/corvo.webp" alt="" width="302" height="270"><div>${f.n < 2 ? `<h1>${esc(D.titolo)}</h1><p>Il gioco sta per cominciare.</p>` : f.n === 11 ? '<h1>Caso chiuso</h1><p>La verità, adesso, la sapete tutti.</p>' : `<h1>${esc(f.t)}</h1><p>${esc(f.domanda || f.sotto)}</p>${f.ora ? `<p class="storia-ora">Nella storia sono le ${f.ora}</p>` : ''}${f.min ? '<b class="conto"></b>' : ''}`}</div></div>${a ? `<p class="tv-avviso">${esc(a.testo)}</p>` : ''}`;
}
async function mostra() { const o = $$i(); o.forEach((x, i) => x.classList.toggle('si', i < cod.length)); if (cod.length < 4) return; const v = cod; cod = ''; const r = await chiedi(`tv/${k}/codice`, { codice: v }).catch(() => ({})); if (r.ok) return carica(); $('output')?.classList.add('no'); setTimeout(() => { $('output')?.classList.remove('no'); $$i().forEach(x => x.classList.remove('si')); }, 700); }
const $$i = () => [...document.querySelectorAll('output i')];
document.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { cod = b.dataset.c === 'C' ? '' : (cod + b.dataset.c).slice(0, 4); mostra(); } else if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); });
document.addEventListener('keydown', e => { if (!$('.tv-codice')) return; if (/^\d$/.test(e.key)) { cod = (cod + e.key).slice(0, 4); mostra(); } if (e.key === 'Backspace') { cod = ''; mostra(); } });
async function carica() { const r = await chiedi(`tv/${k}/stato`, undefined, D ? { 'X-Rev': String(D.rev) } : {}); scarto = Date.now() - r.ora; if (r.faseInfo) D = r; disegna(); }
setInterval(() => { const c = $('.conto'); if (!c || !D) return; const r = D.faseInfo.da + D.faseInfo.min * 60000 - (Date.now() - scarto); c.textContent = r > 0 ? mm(r / 1000) : 'Tempo scaduto'; c.classList.toggle('poco', r < 300000); }, 500);
try { await carica(); restaAcceso(); segui(carica, () => 5000, 'tv/' + k); } catch (e) { finito(e.message); }
