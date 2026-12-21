// Attrezzi comuni: HTML con testo sempre protetto, risposte, cookie, casualità, date.
export class Html { constructor(t) { this.t = t; } toString() { return this.t; } }
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const crudo = t => new Html(String(t ?? ''));
const pezzo = v => v == null || v === false || v === true ? '' : v instanceof Html ? v.t : Array.isArray(v) ? v.map(pezzo).join('') : esc(v);
export const html = (s, ...v) => new Html(s.reduce((a, x, i) => a + x + (i < v.length ? pezzo(v[i]) : ''), ''));

const SICUREZZA = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' wss:; media-src 'self' blob:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; manifest-src 'self'",
};
export const intesta = (h = {}) => ({ ...SICUREZZA, ...h });
export const pagina = (corpo, stato = 200, h = {}) => new Response('<!doctype html>' + corpo, { status: stato, headers: intesta({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', ...h }) });
export const json = (d, stato = 200, h = {}) => new Response(JSON.stringify(d), { status: stato, headers: intesta({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', ...h }) });
export const vai = (dove, h = {}) => new Response(null, { status: 303, headers: intesta({ Location: dove, 'Cache-Control': 'no-store', ...h }) });
export class Errore extends Error { constructor(stato, msg) { super(msg); this.stato = stato; } }

export const adesso = () => Date.now();
export const GIORNO = 864e5;
const ALFA = 'abcdefghijkmnpqrstuvwxyz23456789';
export function gettone(n = 26) { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => ALFA[x % 32]).join(''); }
export const codice = n => gettone(n).toUpperCase().replace(/I/g, 'X').replace(/L/g, 'Y');
export const id = () => gettone(16);
const esa = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const impronta = async t => esa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
export async function uguali(a, b) { const [x, y] = await Promise.all([impronta('c|' + a), impronta('c|' + b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }

export const cookie = (rq, n) => { for (const p of (rq.headers.get('Cookie') || '').split(/; */)) { const i = p.indexOf('='); if (p.slice(0, i) === n) return p.slice(i + 1); } return null; };
export const mettiCookie = (n, v, secondi) => `${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${secondi}`;

const FD = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', year: 'numeric' });
const FO = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const data = t => t ? FD.format(new Date(t)) : '';
export const dataOra = t => t ? FO.format(new Date(t)) : '';
const FG = new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const giornoLungo = g => { const d = new Date(g + 'T00:00:00Z'); return isNaN(d) ? g : FG.format(d); };
export const euro = c => c === 0 ? 'Gratis' : (c / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });

// Campo di testo ripulito e limitato
export const campo = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
export const emailValida = e => /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,24}$/i.test(e);

// Freno ai tentativi ripetuti
export async function freno(env, chiave, max, secondi) {
  const ora = adesso(), k = await impronta('f|' + chiave);
  const r = await env.DB.prepare('INSERT INTO tentativi (chiave, conta, scade) VALUES (?1, 1, ?2) ON CONFLICT(chiave) DO UPDATE SET conta = CASE WHEN scade < ?3 THEN 1 ELSE conta + 1 END, scade = CASE WHEN scade < ?3 THEN ?2 ELSE scade END RETURNING conta').bind(k, ora + secondi * 1000, ora).first();
  if (r.conta > max) throw new Errore(429, 'Troppi tentativi. Aspetta qualche minuto e riprova.');
}
export const ip = rq => rq.headers.get('CF-Connecting-IP') || 'locale';
export const annota = (env, utente, azione, dettaglio = '') => env.DB.prepare('INSERT INTO registro VALUES (?, ?, ?, ?, ?)').bind(id(), utente, azione, campo(dettaglio, 300), adesso()).run();
