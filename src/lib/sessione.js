import { adesso, GIORNO, cookie, gettone, id, impronta, mettiCookie, uguali } from './base.js';
const NOME = '__Host-motive', DURATA = 30 * GIORNO;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
// La password viene allungata nel browser (PBKDF2, 310.000 giri): qui arriva solo una chiave derivata, che salviamo di nuovo salata.
async function deriva(chiave, sale) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(chiave), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sale), iterations: 4000 }, k, 256));
}
export const chiaveValida = c => /^[A-Za-z0-9+/]{43}=$/.test(c || '');
export async function nuovaImpronta(chiave) { const sale = gettone(24); return { sale, impronta: await deriva(chiave, sale) }; }
export async function verifica(utente, chiave) { const d = await deriva(chiave, utente?.sale || 'nessuno'); return !!utente && await uguali(d, utente.impronta); }
export async function apri(env, utente, rq) {
  const g = gettone(40), ora = adesso();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessioni VALUES (?, ?, ?, ?, ?)').bind(await impronta(g), utente, ora, ora + DURATA, (rq.headers.get('User-Agent') || '').slice(0, 160)),
    env.DB.prepare('UPDATE utenti SET ultimo = ? WHERE id = ?').bind(ora, utente)]);
  return mettiCookie(NOME, g, DURATA / 1000);
}
export async function leggiSessione(env, rq) {
  const g = cookie(rq, NOME); if (!g) return null;
  const h = await impronta(g);
  const r = await env.DB.prepare('SELECT u.id, u.email, u.nome, u.ruolo, u.creato, s.id AS sessione, s.scade FROM sessioni s JOIN utenti u ON u.id = s.utente WHERE s.id = ? AND s.scade > ? AND u.sospeso = 0').bind(h, adesso()).first();
  return r || null;
}
export async function chiudi(env, rq) { const g = cookie(rq, NOME); if (g) await env.DB.prepare('DELETE FROM sessioni WHERE id = ?').bind(await impronta(g)).run(); return mettiCookie(NOME, '', 0); }
export async function nuovoRecupero(env, utente) {
  const g = gettone(40);
  await env.DB.batch([env.DB.prepare('DELETE FROM recuperi WHERE utente = ?').bind(utente), env.DB.prepare('INSERT INTO recuperi VALUES (?, ?, ?)').bind(await impronta(g), utente, adesso() + 2 * GIORNO)]);
  return g;
}
export { id };
