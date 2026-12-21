// Collegamento in tempo reale, orologio e piccoli attrezzi comuni a schermo e telefono.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
export const attendi = ms => new Promise(r => setTimeout(r, ms));
let scarto = 0; export const ora = () => Date.now() + scarto;
export const resta = s => s.inizio ? Math.max(0, s.inizio + s.durata + s.pausa - (s.fermato || ora())) : s.durata;
export const mmss = ms => { const t = Math.ceil(ms / 1000); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
export function collega(chiave, valore, { stato, messaggio, rete }) {
  let w, prove = 0, vivo = 0, timer, morto = false;
  const apri = () => {
    if (morto) return; clearTimeout(timer);
    w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/co/ws?${chiave}=${encodeURIComponent(valore)}`);
    w.onopen = () => { prove = 0; vivo = Date.now(); rete?.(true); };
    w.onmessage = e => { vivo = Date.now(); if (e.data === 'pong') return; const m = JSON.parse(e.data); if (m.t === 'stato') { scarto = m.ora - Date.now(); stato(m.s); } else messaggio(m); };
    w.onclose = e => { rete?.(false); if (e.code === 4004) { morto = true; location.href = '/'; return; } timer = setTimeout(apri, Math.min(8000, 500 * 1.7 ** prove++)); };
  };
  setInterval(() => { if (w?.readyState === 1) { if (Date.now() - vivo > 45000) w.close(); else w.send('ping'); } }, 15000);
  addEventListener('online', () => w?.readyState > 1 && apri()); document.addEventListener('visibilitychange', () => { if (!document.hidden && w?.readyState > 1) apri(); });
  apri();
  return { invia: m => { if (w?.readyState === 1) { w.send(JSON.stringify(m)); return true; } return false; } };
}
// Lo schermo non deve spegnersi durante la partita
let blocco; export async function sveglio() { try { blocco = await navigator.wakeLock?.request('screen'); } catch { /* non disponibile */ } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && blocco) sveglio(); });
// Disco del telefono: l’uno a destra, lo zero in basso, il fermo tra i due
export const disco = () => `<svg viewBox="-160 -160 320 320" class="disco" data-disco><circle r="156" class="corpo"/>${Array.from({ length: 10 }, (_, i) => { const a = -i * Math.PI / 6; return `<text x="${Math.cos(a) * 116}" y="${Math.sin(a) * 116 + 9}">${(i + 1) % 10}</text>`; }).join('')}<g class="ruota">${Array.from({ length: 10 }, (_, i) => { const a = -i * Math.PI / 6; return `<circle cx="${Math.cos(a) * 116}" cy="${Math.sin(a) * 116}" r="24" class="foro" data-c="${(i + 1) % 10}" data-i="${i}"/>`; }).join('')}<circle r="72" class="centro"/></g><path d="M100 82L146 116" class="fermo"/></svg>`;
