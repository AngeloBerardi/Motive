import { Errore, vai, json, adesso, GIORNO } from './lib/base.js';
import { leggiSessione } from './lib/sessione.js';
import { errore } from './pagine/telaio.js';
import * as P from './pagine/pubbliche.js';
import * as H from './pagine/casa.js';
import * as C from './pagine/conto.js';
import * as L from './pagine/cliente.js';
import * as G from './pagine/gestione.js';
import * as K from './pagine/gioco.js';
import * as O from './pagine/partite.js';
import { api } from './api.js';
export { Sala } from './gioco/sala.js';
export { Indagine, Festa, Campanello } from './gioco/indagine.js';
import { suona } from './gioco/indagine.js';
import * as N from './pagine/indagini.js';
import * as Z from './pagine/feste.js';
import { foto } from './lib/foto.js';
import { materiale, copertina } from './lib/contenuti.js';
const STATICHE = /^\/(css|js|img|font|tel|kit|co\/voce|co\/corvo)\//;
const PUBBLICHE = ['/', '/casi/murder-at-christmas', '/casi/camera-oscura', '/come-funziona', '/domande', '/assistenza', '/privacy', '/condizioni', '/fotografie'];
// Ogni rotta: metodo, percorso, livello (0 chiunque, 1 cliente, 2 gestione), funzione
const R = [
  ['GET', '/', 0, H.vetrina], ['GET', '/casi', 0, () => new Response(null, { status: 302, headers: { Location: '/#casi' } })], ['GET', '/casi/murder-at-christmas', 0, P.caso], ['GET', '/come-funziona', 0, H.comeFunziona], ['GET', '/domande', 0, P.domande], ['GET', '/privacy', 0, P.privacy], ['GET', '/condizioni', 0, P.condizioni], ['GET', '/fotografie', 0, Z.fotografie], ['GET', '/assistenza', 0, c => P.assistenza(c)], ['POST', '/assistenza', 0, P.assistenzaInvia],
  ['GET', '/accedi', 0, c => c.utente ? vai('/libreria') : C.accedi(c)], ['POST', '/accedi', 0, C.accediInvia], ['GET', '/registrati', 0, c => c.utente ? vai('/libreria') : C.registrati(c)], ['POST', '/registrati', 0, C.registratiInvia], ['POST', '/esci', 0, C.esci], ['GET', '/recupero', 0, c => C.recupero(c)], ['POST', '/recupero', 0, C.recuperoInvia], ['GET', '/nuova-password/:g', 0, C.nuovaPassword], ['POST', '/nuova-password/:g', 0, C.nuovaPasswordInvia],
  ['GET', '/conto', 1, c => C.conto(c)], ['GET', '/conto/dati.json', 1, C.datiMiei], ['POST', '/conto/:a', 1, C.contoAzione],
  ['GET', '/acquista/:p', 1, (c, p) => L.acquista(c, p)], ['POST', '/acquista/:p', 1, L.acquistaInvia], ['GET', '/ordini/:o', 1, L.ordine], ['GET', '/libreria', 1, L.libreria], ['GET', '/libreria/:p', 1, L.materiali], ['GET', '/libreria/:p/scarica/:f', 1, L.scarica],
  ['GET', '/serate/nuova', 1, c => L.nuovaSerata(c)], ['POST', '/serate/nuova', 1, L.nuovaSerataInvia], ['GET', '/serate/:s', 1, L.serata], ['POST', '/serate/:s/:a', 1, L.serataAzione], ['POST', '/serate/:s/:a/:x', 1, L.serataAzione],
  ['GET', '/casi/camera-oscura', 0, O.caso], ['GET', '/casi/:p', 0, (c, p) => { const k = Object.hasOwn(P.CASI, p) && P.CASI[p]; if (!k?.motore) throw new Errore(404, 'Questo caso non esiste.'); return N.caso(c, k); }], ['POST', '/partite', 1, O.crea], ['GET', '/partite/:p', 1, O.partita], ['POST', '/partite/:p/:a', 1, O.azione], ['GET', '/co/tv/:k', 0, O.tv], ['GET', '/co/t/:g', 0, O.telefono], ['GET', '/f/:k', 0, Z.invito], ['GET', '/co/x/:x', 0, O.quadrato],
  ['GET', '/regia/:s', 0, K.regia], ['GET', '/i/:g', 0, K.ospite], ['GET', '/i/:g/regia', 0, K.coregia], ['GET', '/telefono/:g', 0, K.telefono], ['GET', '/tv', 0, c => K.tvCodice(c)], ['POST', '/tv', 0, K.tvCodiceInvia], ['GET', '/tv/:k', 0, K.tv],
  ['GET', '/gestione/attiva', 0, c => G.attiva(c)], ['POST', '/gestione/attiva', 0, G.attivaInvia], ['GET', '/gestione', 2, c => G.gestione(c)], ['GET', '/gestione/ordini.csv', 2, G.ordiniCsv], ['GET', '/gestione/:v', 2, G.gestione], ['GET', '/gestione/:v/:x', 2, G.gestione], ['POST', '/gestione/:v', 2, G.gestioneInvia], ['POST', '/gestione/:v/:x', 2, G.gestioneInvia],
].map(([m, p, l, f]) => ({ m, l, f, rx: new RegExp('^' + p.replace(/\./g, '\\.').replace(/:\w+/g, '([^/]+)') + '$') }));
async function servi(c) {
  const { url, rq, env } = c, via = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') || '/' : url.pathname;
  if (via !== url.pathname) return Response.redirect(url.origin + via + url.search, 301);
  if (STATICHE.test(via)) return env.ASSETS.fetch(rq);
  if (via === '/manifest.webmanifest') return json({ name: 'Motive', short_name: 'Motive', start_url: '/libreria', display: 'standalone', background_color: '#060708', theme_color: '#060708', lang: 'it', icons: [192, 512].map(n => ({ src: `/img/icona-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }, 200, { 'Content-Type': 'application/manifest+json', 'Cache-Control': 'public, max-age=86400' });
  if (via === '/favicon.ico') return env.ASSETS.fetch(new Request(url.origin + '/img/icona-32.png'));
  if (via === '/robots.txt') return new Response(`User-agent: *\nDisallow: /i/\nDisallow: /regia/\nDisallow: /telefono/\nDisallow: /tv/\nDisallow: /co/\nDisallow: /f/\nDisallow: /partite\nDisallow: /gestione\nDisallow: /libreria\nDisallow: /serate\nDisallow: /conto\nSitemap: ${url.origin}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (via === '/sitemap.xml') return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...PUBBLICHE, ...await P.pubblicati(c)].map(p => `<url><loc>${url.origin}${p}</loc></url>`).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
  if (via === '/api/co/ws') return O.presa(c);
  if (via.startsWith('/foto/')) return foto(c, via.slice(6)); if (via.startsWith('/m/')) return materiale(env, via.slice(3)); if (via.startsWith('/copertina/')) return copertina(env, via.slice(11));
  if (via.startsWith('/api/co/img/')) return O.immagine(c, via.slice(12));
  if (!['GET', 'HEAD', 'POST'].includes(rq.method)) throw new Errore(405, 'Metodo non consentito.');
  // Le richieste che modificano qualcosa devono partire da questo sito
  if (rq.method === 'POST') { const o = rq.headers.get('Origin'); if (o !== url.origin) throw new Errore(403, 'Richiesta rifiutata: ricarica la pagina e riprova.'); }
  if (via.startsWith('/api/festa/')) return Z.api(c, via.slice(11).split('/'));
  c.utente = await leggiSessione(env, rq);
  if (via.startsWith('/api/')) return api(c, via.slice(5).split('/').map(decodeURIComponent));
  const m = rq.method === 'HEAD' ? 'GET' : rq.method;
  for (const r of R) {
    if (r.m !== m) continue; const x = r.rx.exec(via); if (!x) continue;
    if (r.l && !c.utente) return m === 'GET' ? vai('/accedi?poi=' + encodeURIComponent(via + url.search)) : vai('/accedi');
    if (r.l === 2 && c.utente.ruolo !== 'admin') throw new Errore(404, 'Questa pagina non esiste.');
    const esito = await r.f(c, ...x.slice(1).map(decodeURIComponent)); if (m === 'POST') { const z = /^\/serate\/([a-z0-9]{16})\//.exec(via); if (z) suona(c, z[1]); } return esito;
  }
  throw new Errore(404, 'Questa pagina non esiste, o è stata spostata.');
}
export default {
  async fetch(rq, env, ctx) {
    const c = { rq, env, ctx, url: new URL(rq.url), utente: null };
    try { return await servi(c); }
    catch (e) {
      const stato = e instanceof Errore ? e.stato : e instanceof URIError ? 400 : 500, msg = e instanceof Errore ? e.message : 'C’è stato un problema da parte nostra. Riprova tra poco.';
      if (stato === 500) console.error(JSON.stringify({ percorso: c.url.pathname.replace(/\/[a-z0-9]{20,}/g, '/…'), errore: e.stack || String(e) }));
      return c.url.pathname.startsWith('/api/') ? json({ errore: msg }, stato) : errore(c, stato, msg);
    }
  },
  // Pulizia notturna: accessi scaduti, tentativi, serate chiuse o abbandonate da sei mesi, richieste vecchie di un anno
  async scheduled(_, env) {
    const o = adesso(), q = (s, ...b) => env.DB.prepare(s).bind(...b);
    await env.DB.batch([q('DELETE FROM sessioni WHERE scade < ?', o), q('DELETE FROM recuperi WHERE scade < ?', o), q('DELETE FROM tentativi WHERE scade < ?', o), q('DELETE FROM serate WHERE chiusa < ? OR (chiusa IS NULL AND giorno < ?)', o - 180 * GIORNO, new Date(o - 180 * GIORNO).toISOString().slice(0, 10)), q('DELETE FROM partite WHERE creato < ?', o - 180 * GIORNO), q('DELETE FROM richieste WHERE creato < ?', o - 365 * GIORNO), q('DELETE FROM registro WHERE creato < ?', o - 365 * GIORNO)]);
  },
};
