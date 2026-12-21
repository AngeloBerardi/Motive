// Regole di una serata: fasi, buste, accessi, eredità delle testimonianze.
import { adesso, codice, cookie, Errore, gettone, id, impronta } from '../lib/base.js';
import { leggi } from '../lib/contenuti.js';
export const FASI = ['preparazione', 'vigilia', 'prologo', 'calici', 'brindisi', 'r1', 'r2', 'r3', 'verbale', 'tredicesima', 'verita', 'chiuso'];
export const BUSTE = [['sera', 1, 'La busta del gioco'], ['r1', 5, 'Primo round'], ['r2', 6, 'Secondo round'], ['r3', 7, 'Terzo round'], ['fine', 10, 'La verità']];
export const aperte = f => BUSTE.filter(b => f >= b[1]).map(b => b[0]);
export const round = f => f >= 7 ? 3 : f === 6 ? 2 : f === 5 ? 1 : 0;
export const lettereAperte = f => [[10, 5], [11, 6], [12, 8], [13, 9]].filter(x => f >= x[1]).map(x => x[0]);
export const FAM = { M: 'Montecchi', C: 'Capuleti' };
const POSTI = ['alessio', 'agnese', 'gregorio', 'simona', 'bruno', 'diego', 'fausto', 'sonia', 'vanessa', 'rebecca', 'donatella', 'irene', 'camilla', 'davide', 'monica', 'viola', 'debora', 'javier'];
export async function crea(env, utente, d) {
  const s = id(), ora = adesso();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO serate (id, utente, prodotto, titolo, giorno, ora, luogo, messaggio, fase_da, tv_codice, tel_rebecca, tel_alessio, creato) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(s, utente, d.prodotto, d.titolo, d.giorno, d.ora, d.luogo, d.messaggio, ora, codice(6), gettone(24), gettone(24), ora),
    ...POSTI.map(p => env.DB.prepare('INSERT INTO invitati (id, serata, personaggio, gettone) VALUES (?, ?, ?, ?)').bind(id(), s, p, gettone(24)))]);
  return s;
}
export const invitatiDi = async (env, s) => (await env.DB.prepare('SELECT * FROM invitati WHERE serata = ?').bind(s).all()).results;
export const tocca = (env, s) => env.DB.prepare('UPDATE serate SET rev = rev + 1 WHERE id = ?').bind(s);
// Un personaggio è in gioco se ha un nome e non è segnato assente
export const presente = i => !!i.nome && !i.assente;
const COREGIA = '__Host-regia';
export async function permessoRegia(env, rq, utente, sid) {
  const s = await env.DB.prepare('SELECT * FROM serate WHERE id = ?').bind(sid).first();
  if (!s) throw new Errore(404, 'Serata non trovata.');
  if (utente && (s.utente === utente.id || utente.ruolo === 'admin')) return s;
  const g = cookie(rq, COREGIA);
  if (g) { const v = await env.DB.prepare("SELECT 1 AS x FROM invitati WHERE gettone = ? AND serata = ? AND personaggio IN ('rebecca', 'alessio') AND assente = 0").bind(g, sid).first(); if (v) return s; }
  throw new Errore(utente ? 403 : 401, 'Questa regia non è tua.');
}
export const cookieRegia = COREGIA;
export async function daInvito(env, g) {
  if (!/^[a-z0-9]{24}$/.test(g)) throw new Errore(404, 'Questo invito non esiste.');
  const i = await env.DB.prepare('SELECT * FROM invitati WHERE gettone = ?').bind(g).first();
  if (!i) throw new Errore(404, 'Questo invito non è più valido. Chiedi il nuovo link a chi organizza.');
  const s = await env.DB.prepare('SELECT * FROM serate WHERE id = ?').bind(i.serata).first();
  return { i, s };
}
export async function daTelefono(env, g) {
  if (!/^[a-z0-9]{24}$/.test(g)) throw new Errore(404, 'Telefono non trovato.');
  const s = await env.DB.prepare('SELECT * FROM serate WHERE tel_rebecca = ?1 OR tel_alessio = ?1').bind(g).first();
  if (!s) throw new Errore(404, 'Telefono non trovato.');
  const di = s.tel_rebecca === g ? 'rebecca' : 'alessio';
  return { s, di, fam: di === 'rebecca' ? 'M' : 'C' };
}
// Le testimonianze di chi manca passano al parente indicato dal caso
export async function schedaPer(env, i, s, invitati) {
  const x = await leggi(env, 's-' + i.personaggio), base = await leggi(env, 'base');
  if (x.tipo === 'regia') return { ...x, buste: undefined };
  const ap = aperte(s.fase), buste = {};
  for (const b of ap) buste[b] = structuredClone(x.buste[b]);
  if (ap.includes('r2')) for (const p of base.personaggi.filter(p => p.erede === i.personaggio)) {
    const m = invitati.find(v => v.personaggio === p.id); if (m && presente(m)) continue;
    const y = await leggi(env, 's-' + p.id);
    for (const b of ['r2', 'r3']) if (buste[b] && y.buste[b].teste?.length) (buste[b].eredita ||= []).push({ da: `${p.nome} ${p.cognome}`, teste: y.buste[b].teste });
  }
  const { buste: _, ...scheda } = x;
  return { ...scheda, buste };
}
export const statoTv = s => { try { return JSON.parse(s.tv) || {}; } catch { return {}; } };
export { impronta };
