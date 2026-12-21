export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const righe = t => String(t || '').split('\n\n').map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
export const pare = a => (a || []).map(x => x.startsWith('## ') ? `<h4>${esc(x.slice(3))}</h4>` : `<p>${esc(x)}</p>`).join('');
export class Guasto extends Error { constructor(m, s) { super(m); this.stato = s; } }
export async function chiedi(via, dati, extra = {}) {
  let r; try { r = await fetch('/api/' + via, dati === undefined ? { headers: extra } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati) }); } catch { throw new Guasto('Non c’è connessione.', 0); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Guasto(j.errore || 'Qualcosa non va. Riprova.', r.status); return j;
}
let tt; export function dillo(m, male) { let e = $('#dillo'); if (!e) { e = document.createElement('div'); e.id = 'dillo'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = m; e.className = 'su' + (male ? ' male' : ''); clearTimeout(tt); tt = setTimeout(() => { e.className = ''; }, 3800); }
export const prova = async (f, ok) => { try { const r = await f(); if (ok) dillo(ok); return r; } catch (e) { dillo(e.message, true); return null; } };
export const memoria = { leggi(k, d) { try { return JSON.parse(localStorage.getItem('motive.' + k)) ?? d; } catch { return d; } }, metti(k, v) { try { localStorage.setItem('motive.' + k, JSON.stringify(v)); } catch { /* memoria piena o bloccata: si continua senza */ } } };
// Controllo periodico: chiama f() e segnala quando la connessione cade
export function segui(f, ogni, campanello) {
  let v = true, giro, su = false; const rete = ok => { if (ok === v) return; v = ok; document.body.classList.toggle('senza-rete', !ok); };
  const batti = async () => { clearTimeout(giro); if (!document.hidden) { try { await f(); rete(true); } catch (e) { rete(e.stato !== 0); if ([403, 404, 410].includes(e.stato)) return finito(e.message); } } giro = setTimeout(batti, su ? Math.max(60000, ogni()) : ogni()); };
  if (campanello) suonami(campanello, () => batti(), x => { if (su && !x) { su = false; batti(); } su = x; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) batti(); }); addEventListener('online', batti); giro = setTimeout(batti, ogni()); return batti;
}
// Il campanello avvisa appena la serata cambia. Se non c'è, si torna a chiedere ogni pochi secondi
export function suonami(via, nuovo, stato) {
  let w, prove = 0; const apri = () => { try { w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/campanello/${via}`); } catch { return; } let vivo = Date.now(); const b = setInterval(() => { if (Date.now() - vivo > 80000) w.close(); else if (w.readyState === 1) w.send('ping'); }, 30000);
    w.onopen = () => { prove = 0; stato(true); nuovo(); }; w.onmessage = e => { vivo = Date.now(); if (e.data === 'nuovo') nuovo(); }; w.onclose = () => { clearInterval(b); stato(false); if (prove < 8) setTimeout(apri, Math.min(60000, 2000 * 2 ** prove++)); }; }; apri();
}
export function finito(m) { $('#app').innerHTML = `<div class="attesa"><img src="/img/corvo.webp" alt="" width="151" height="135"><h1>Pagina non disponibile</h1><p>${esc(m)}</p></div>`; }
export const orario = t => new Date(t).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
let sveglio; export async function restaAcceso() { const f = async () => { try { sveglio = await navigator.wakeLock?.request('screen'); } catch { sveglio = null; } }; await f(); document.addEventListener('visibilitychange', () => { if (!document.hidden && (!sveglio || sveglio.released)) f(); }); }
export const giorno = g => new Date(g + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
// Verbale: stesse voci per chi scrive e per chi legge
export const VOCI = [['La morte di Rebecca', [['rebecca_chi', 'Chi è stato'], ['rebecca_arma', 'Con che cosa'], ['rebecca_traccia', 'Traccia lasciata'], ['rebecca_movente', 'Perché']]], ['La morte di Alessio', [['alessio_chi', 'Chi è stato'], ['alessio_arma', 'Con che cosa'], ['alessio_traccia', 'Traccia lasciata'], ['alessio_movente', 'Perché']]], ['Il resto', [['doppio', 'Chi faceva il doppio gioco'], ['corvo', 'Chi era il Corvo'], ['complice', 'Chi lo aiutava'], ['altro', 'Che cos’altro avete capito']]]];
export const leggiVerbale = d => VOCI.map(([t, v]) => `<h4>${t}</h4><dl class="voci">${v.map(([k, n]) => `<div><dt>${n}</dt><dd>${esc(d[k]) || 'Non indicato'}</dd></div>`).join('')}</dl>`).join('');
