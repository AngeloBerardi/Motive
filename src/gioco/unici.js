// Quello che ogni festa ha solo per sé: le camere da frugare, il catalogo da esaminare, i messaggi da decifrare.
// Si accende dal file del caso con «camere», «catalogo» o «radio». Solo regole, come festa.js.
import { tutti, vivi, attivi, loro, caso, mischia, nota, segna, nome, tratto, frase, NASCOSTI } from './festa.js';
export const SPAZI = { comodino: 'Comodino', armadio: 'Armadio', valigia: 'Valigia', scrivania: 'Scrivania' };
export const stanza = pg => (Math.floor(pg / 10) + 1) * 100 + pg % 10 + 1;
// Sulla scrivania c'è sempre qualcosa di vero su chi dorme lì
const TRACCE = {
  freddo: ['Un biglietto di auguri di compleanno', 'Un biglietto di auguri di compleanno'], caffe: ['Due tazzine sporche, di oggi', 'Una tazzina, neanche finita'], animale: ['Una fotografia con un animale, un po’ mossa', 'Una lettera: «Da noi niente bestie, lo sai»'],
  musica: ['Uno spartito pieno di segni a matita', 'Un invito a suonare, con scritto sopra «magari sapessi»'], mare: ['Una conchiglia usata come fermacarte', 'Una pigna usata come fermacarte'], alba: ['Una sveglia puntata presto', 'Una sveglia girata contro il muro'],
};
const LUNGO = 3, PULITO = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').toUpperCase();
// Cifrario a tre rotori: ogni lettera va avanti di quanto dice il suo rotore. La chiave gira divisa tra gli ospiti
export function cifra(t, k, segno = 1) { let i = 0; return [...PULITO(t)].map(c => c >= 'A' && c <= 'Z' ? String.fromCharCode(65 + (c.charCodeAt(0) - 65 + segno * k[i++ % LUNGO] + 260) % 26) : c).join(''); }
export function inizio(s, C) { if (C.radio) mischia(tutti(s)).forEach((p, i) => { p.rotore = i % LUNGO; }); if (C.camere) { s.boccette = []; s.portiere = []; } if (C.catalogo) for (const q of s.sq) q.perizie = {}; }
export function arrivo(s, C, p) { if (C.radio) { const n = [0, 1, 2].map(r => vivi(s).filter(x => x.rotore === r).length); p.rotore = n.indexOf(Math.min(...n)); } }
export function nuovoAtto(s, C) {
  if (C.catalogo) for (const q of s.sq) { q.lente = PERIZIE; q.banco = BANCO; }
  if (!C.radio) return; s.radio = null; const K = attivi(s); if (!K.length) return; const k = caso(K), usati = s.radioUsati ||= [], puliti = vivi(s).filter(p => !loro(p)); let t = null;
  if (s.atto === 2 && puliti.length) { const a = mischia([k.nome, caso(puliti).nome]); t = `Tra ${a[0]} e ${a[1]} uno solo è innocente`; }
  else { const x = tratto(s, k, [...usati, ...s.indizi.filter(i => i.da === k.id).map(i => i.k)]); if (x) { usati.push(x); t = `${s.quanti === 1 ? 'Chi uccide' : 'Uno di quelli che uccidono'} ${frase(x, k.tratti[x])}`; } }
  // Niente rotori uguali tra loro: altrimenti basta provarne uno
  if (t) { s.radio = { t, k: mischia([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, LUNGO), sq: [] }; for (const p of vivi(s)) p.usato.rotore = s.radio.k[p.rotore ?? 0]; }
}
const PERIZIE = 5, BANCO = 2, COSTO = 4;
// Dopo il primo delitto di ogni assassino restano in giro due boccette: una è sua, l'altra è finita in camera di chi non c'entra
export function dopoDelitto(s, C, da) {
  if (!C.camere || s.boccette.some(b => b.da === da)) return; const dove = () => caso(Object.keys(SPAZI)), l = vivi(s).filter(p => !loro(p) && !s.boccette.some(b => b.chi === p.id)); s.boccette.push({ chi: da, dove: dove(), da }); if (l.length) s.boccette.push({ chi: caso(l).id, dove: dove(), da: null });
}
// Durante un'asta i gettoni già offerti non si possono spendere altrove
const offerti = (s, p) => s.numero?.tipo === 'asta' && s.numero.sq === p.sq ? s.numero.n : 0;
const squadra = (s, p, t, ora, E, chi) => { s.sq[p.sq].esiti.push({ t, ora, chi }); for (const x of tutti(s)) if (x.sq === p.sq) E.push({ a: x.id, e: 'esito', t }); };
// Restituisce null se la mossa non riguarda questo file
export function mossa(s, C, m, p, no, E, ora) {
  const su = s.fase === 'atto' && !s.fermato, io = p.stato === 'vivo', tempo = su || (s.fase === 'assemblea' && !s.fermato), altro = Object.hasOwn(s.g, String(m.chi)) && !s.g[m.chi].via ? s.g[m.chi] : null;
  switch (m.t) {
    case 'camera': { if (!C.camere || !su || !io || !altro || altro === p) return E; if (p.usato.camera) return no('Una camera per atto. Il portiere ha già alzato gli occhi.'); p.usato.camera = { chi: altro.id, viste: [] }; if (!s.portiere.some(x => x.atto === s.atto && x.chi === altro.id)) s.portiere.push({ chi: altro.id, atto: s.atto }); nota(s, altro.id, 'Qualcuno è entrato nella tua camera. Le tue cose non sono dove le avevi lasciate.', ora); E.push({ a: altro.id, e: 'frugata' }); return E; }
    case 'fruga': {
      const u = p.usato.camera; if (!C.camere || !su || !io || !u || !Object.hasOwn(SPAZI, m.dove ?? '') || u.viste.some(x => x.dove === m.dove)) return E; if (u.viste.length >= 2) return no('Passi in corridoio. Non c’è tempo per altro.'); const x = s.g[u.chi], g = C.personaggi[x.pg].stanza; let t = g[m.dove] && `${g[m.dove]}.`, prova = false;
      if (m.dove === 'scrivania') { const k = mischia(NASCOSTI).find(k => !((p.sa[x.id] ||= {})[k] != null)) || caso(NASCOSTI), v = x.tratti[k]; (p.sa[x.id] ||= {})[k] = v; t = `${TRACCE[k][v ? 0 : 1]}. ${x.nome} ${frase(k, v)}.`; }
      if (s.boccette.some(b => b.chi === x.id && b.dove === m.dove)) { prova = true; t = C.camere.boccetta; squadra(s, p, `Camera ${stanza(x.pg)}, di ${x.nome}. ${C.camere.boccetta}`, ora, E, p.nome); segna(s, ora, `${p.nome} trova una boccetta nella camera di ${x.nome}.`); }
      u.viste.push({ dove: m.dove, t, prova }); nota(s, p.id, `Camera ${stanza(x.pg)}, di ${x.nome}. ${SPAZI[m.dove]}: ${t}`, ora); return E;
    }
    case 'sposta': { const b = s.boccette?.find(b => b.da === p.id); if (!b || !su || !io || !altro || altro === p) return E; if (p.usato.camera) return no('In questo atto sei già entrato in una camera.'); if (altro.ruolo === 'assassino' || altro.complice) return no('È dei vostri. Meglio di no.'); p.usato.camera = { chi: altro.id, viste: [], messa: true }; b.chi = altro.id; b.dove = caso(Object.keys(SPAZI)); if (!s.portiere.some(x => x.atto === s.atto && x.chi === altro.id)) s.portiere.push({ chi: altro.id, atto: s.atto }); nota(s, p.id, `La boccetta adesso è in camera di ${altro.nome}.`, ora); nota(s, altro.id, 'Qualcuno è entrato nella tua camera. Non manca niente. Forse c’è qualcosa in più.', ora); segna(s, ora, `${p.nome} nasconde la boccetta in camera di ${altro.nome}.`); E.push({ a: altro.id, e: 'frugata' }); return E; }
    case 'perizia': {
      const i = +m.n, L = C.catalogo?.[i], q = s.sq[p.sq]; if (!L || L.vuoto || !tempo || !io || typeof m.v !== 'boolean') return E; if (q.perizie[i]) return no('Su questo lotto la squadra si è già espressa.'); if (!q.lente) return no('Per questo atto basta perizie. Le altre alla prossima.'); q.lente--;
      const ok = m.v === !L.falso; q.perizie[i] = { v: m.v, ok }; q.gettoni = Math.max(offerti(s, p), q.gettoni + (ok ? 1 : -1)); squadra(s, p, `${L.nome}: ${ok ? 'perizia giusta, un gettone in più' : 'perizia sbagliata, un gettone in meno'}. ${L.perche}`, ora, E, p.nome); return E;
    }
    case 'banco': { const q = s.sq[p.sq]; if (!C.catalogo || !tempo || !io) return E; if (!q.banco) return no('Il banco ha chiuso per questo atto.'); if (q.gettoni - offerti(s, p) < COSTO) return no(offerti(s, p) ? 'Quei gettoni sono già sul tavolo dell’asta.' : `Servono ${COSTO} gettoni.`); q.banco--; q.gettoni -= COSTO; q.indagini++; squadra(s, p, `${p.nome} compra un’indagine al banco per ${COSTO} gettoni.`, ora, E, p.nome); return E; }
    case 'decifra': {
      const R = s.radio, k = (Array.isArray(m.k) ? m.k : []).map(Number); if (!R || !tempo || !io) return E; if (R.sq.includes(p.sq)) return no('La vostra squadra l’ha già letto.'); if (k.join() !== R.k.join()) return no('Ancora rumore. Uno dei tre numeri è sbagliato. O qualcuno vi ha mentito.');
      R.sq.push(p.sq); s.sq[p.sq].punti += R.sq.length === 1 ? 2 : 1; squadra(s, p, `Messaggio intercettato: ${R.t}.`, ora, E, p.nome); segna(s, ora, `${s.sq[p.sq].nome} decifra il messaggio della radio.`); E.push({ a: 'tv', e: 'decifrato', nome: s.sq[p.sq].nome }); return E;
    }
  }
  return null;
}
export function vista(s, C, v, p, tv) {
  if (C.camere && s.fase !== 'attesa') { for (const x of v.gente) if (s.g[x.id].pg != null) x.camera = stanza(s.g[x.id].pg); if (s.fase === 'assemblea') v.portiere = s.portiere.filter(x => x.atto === s.atto).map(x => x.chi); }
  if (C.catalogo && s.fase !== 'attesa') { const q = p?.sq != null ? s.sq[p.sq] : null; v.catalogo = C.catalogo.map((L, i) => ({ n: i + 1, nome: L.nome, epoca: L.epoca, testo: L.testo, fig: L.fig, vuoto: !!L.vuoto, ...(C.media?.['cat' + (i + 1)] ? { img: '/m/' + C.media['cat' + (i + 1)] } : {}), ...(q?.perizie[i] ? { ...q.perizie[i], perche: L.perche } : {}) })); if (q) { v.mia.lente = q.lente ?? 0; v.mia.banco = q.banco ?? 0; } }
  if (C.radio && ['atto', 'assemblea'].includes(s.fase) && s.radio) { const R = s.radio; v.radio = { t: cifra(R.t, R.k), quanti: R.sq.length, ...(p?.sq != null && R.sq.includes(p.sq) ? { k: R.k } : {}) }; }
  if (tv && v.radio) v.radioTesto = C.radio.testo;
  if (p && s.fase !== 'attesa') { if (C.radio && p.rotore != null) v.io.rotore = p.rotore; if (C.camere) { v.io.camere = true; if (loro(p) && s.boccette.some(b => b.da === p.id)) v.io.boccetta = s.boccette.find(b => b.da === p.id).chi; } if (C.documento) v.io.documento = C.documento; if (p.pg != null && C.personaggi[p.pg].dire) v.io.dire = C.personaggi[p.pg].dire; }
}
