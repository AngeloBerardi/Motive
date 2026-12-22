// API del gioco: ogni risposta contiene solo ciò che quella persona può vedere in quel momento.
import { json, campo, id, adesso, Errore, freno, ip, intesta } from './lib/base.js';
import { leggi, byte, PROVE, SOCIALE } from './lib/contenuti.js';
import { FASI, aperte, round, lettereAperte, FAM, invitatiDi, presente, tocca, permessoRegia, daInvito, daTelefono, schedaPer, statoTv } from './gioco/serata.js';
import { rispondi, giornoIa } from './lib/ia.js';
import { suona, ascolta } from './gioco/indagine.js';
const corpo = async rq => { const t = await rq.text(); if (t.length > 900000) throw new Errore(413, 'Il contenuto è troppo grande.'); try { return JSON.parse(t || '{}'); } catch { throw new Errore(400, 'Richiesta non valida.'); } };
const polso = s => ({ rev: s.rev, fase: s.fase, ora: adesso() });
const pubblici = (B, I, fase) => B.personaggi.map(p => { const i = I.find(x => x.personaggio === p.id); return { id: p.id, nome: p.nome, cognome: p.cognome, fam: p.fam, ruolo: p.ruolo, motto: p.motto, legame: p.legame, pubblico: p.pubblico, vittima: fase >= 4 && p.tipo === 'vittima', giocatore: presente(i) ? i.nome : '', assente: !presente(i) }; });
const voci = async (env, sid, fam) => (await env.DB.prepare('SELECT id, fam, autore, tipo, titolo, testo, foto, persona, creato FROM bacheca WHERE serata = ? AND fam = ? ORDER BY creato').bind(sid, fam).all()).results;
const verbale = async (env, sid, fam) => { const v = await env.DB.prepare('SELECT dati, inviato, aggiornato FROM verbali WHERE serata = ? AND fam = ?').bind(sid, fam).first(); return v ? { dati: JSON.parse(v.dati), inviato: v.inviato, aggiornato: v.aggiornato } : { dati: {}, inviato: null, aggiornato: 0 }; };
const annunci = async (env, sid, fam) => (await env.DB.prepare("SELECT id, a, testo, creato FROM annunci WHERE serata = ? AND (a = 'tutti' OR a = ?) ORDER BY creato DESC LIMIT 30").bind(sid, fam || 'x').all()).results;
const fasePubblica = (R, s) => { const f = R.fasi[s.fase]; return { n: s.fase, id: f.id, t: f.t, sotto: f.sotto, ora: f.ora, min: f.min, da: s.fase_da, domanda: f.domanda || null }; };
const VERBALE = ['rebecca_chi', 'rebecca_arma', 'rebecca_traccia', 'rebecca_movente', 'alessio_chi', 'alessio_arma', 'alessio_traccia', 'alessio_movente', 'doppio', 'corvo', 'complice', 'altro'];

async function invito(c, g, a, x) {
  const { i, s } = await daInvito(c.env, g), DB = c.env.DB, post = c.rq.method === 'POST'; c.serata = s.id;
  if (!post && a === 'polso') return json(polso(s));
  if (s.chiusa && adesso() - s.chiusa > 30 * 864e5) throw new Errore(410, 'Questa serata è finita da più di un mese e la pagina è stata chiusa.');
  const B = await leggi(c.env, 'base'), io = B.personaggi.find(p => p.id === i.personaggio);
  if (!post && a === 'stato') {
    if (!i.nome || i.assente) throw new Errore(403, 'Il tuo personaggio non è in gioco. Scrivi a chi ti ha invitato.');
    if (!i.visto) await DB.batch([DB.prepare('UPDATE invitati SET visto = ? WHERE id = ?').bind(adesso(), i.id)]);
    const [R, I] = await Promise.all([leggi(c.env, 'regia'), invitatiDi(c.env, s.id)]), regia = io.tipo === 'vittima', ap = aperte(s.fase);
    const [b, v, an, scheda] = await Promise.all([regia ? [] : voci(c.env, s.id, io.fam), regia ? null : verbale(c.env, s.id, io.fam), annunci(c.env, s.id, io.fam), schedaPer(c.env, i, s, I)]);
    return json({ ...polso(s), serata: { titolo: s.titolo, giorno: s.giorno, orario: s.ora, luogo: s.luogo, messaggio: s.messaggio }, faseInfo: fasePubblica(R, s), io: { id: i.personaggio, nome: i.nome, risposta: i.risposta, nota: i.nota, fam: io.fam, regia }, scheda, personaggi: pubblici(B, I, s.fase), storia: B.storia, regole: B.regole, lettere: [...B.lettere, ...R.ultime.filter(l => lettereAperte(s.fase).includes(l.n))], buste: ap, bacheca: b, verbale: v, verbaleAperto: s.fase === 8, annunci: an });
  }
  if (post && a === 'risposta') { const d = await corpo(c.rq), r = d.risposta === 'si' ? 'si' : 'no'; await DB.batch([DB.prepare('UPDATE invitati SET risposta = ?, nota = ? WHERE id = ?').bind(r, campo(d.nota, 200), i.id), tocca(c.env, s.id)]); return json({ ok: true }); }
  if (!post && a === 'prova') { const f = await DB.prepare('SELECT 1 AS x FROM bacheca WHERE serata = ? AND fam = ? AND foto = ?').bind(s.id, io.fam, x).first(); if (!f) throw new Errore(404, 'Prova non trovata.'); return prova(c, s, 3, x); }
  if (io.tipo === 'vittima') throw new Errore(403, 'Usa la regia.');
  return bachecaEVerbale(c, s, io.fam, `${io.nome}`, a, post);
}
async function bachecaEVerbale(c, s, fam, autore, a, post) {
  const DB = c.env.DB;
  if (post && a === 'bacheca') {
    if (s.fase < 5 || s.fase > 10) throw new Errore(409, 'La bacheca si apre con il primo round.');
    const d = await corpo(c.rq); await freno(c.env, `bacheca|${s.id}|${fam}`, 60, 300);
    if ((await DB.prepare('SELECT COUNT(*) AS n FROM bacheca WHERE serata = ? AND fam = ?').bind(s.id, fam).first()).n >= 150) throw new Errore(409, 'La bacheca è piena: eliminate le prove che non servono.');
    const foto = PROVE[d.foto] && PROVE[d.foto] <= round(s.fase) ? d.foto : d.foto === 'x-gruppo' && s.foto ? 'x-gruppo' : null, t = campo(d.titolo, 120) || 'Prova', B = await leggi(c.env, 'base');
    await DB.batch([DB.prepare('INSERT INTO bacheca VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id(), s.id, fam, autore, ['prova', 'sospetto', 'orario'].includes(d.tipo) ? d.tipo : 'prova', t, campo(d.testo, 800), foto, B.personaggi.some(p => p.id === d.persona) ? d.persona : null, adesso()), tocca(c.env, s.id)]);
    return json({ ok: true });
  }
  if (post && a === 'togli') { const d = await corpo(c.rq); await DB.batch([DB.prepare('DELETE FROM bacheca WHERE id = ? AND serata = ? AND fam = ?').bind(campo(d.id, 20), s.id, fam), tocca(c.env, s.id)]); return json({ ok: true }); }
  if (post && a === 'verbale') {
    if (s.fase !== 8) throw new Errore(409, 'Il verbale si scrive quando lo dice la regia.');
    const d = await corpo(c.rq), v = await verbale(c.env, s.id, fam); if (v.inviato) throw new Errore(409, 'Il verbale è già stato consegnato.');
    const dati = Object.fromEntries(VERBALE.map(k => [k, campo(d.dati?.[k], 600)]));
    await DB.batch([DB.prepare('INSERT INTO verbali VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(serata, fam) DO UPDATE SET dati = ?3, inviato = ?4, aggiornato = ?5').bind(s.id, fam, JSON.stringify(dati), d.invia ? adesso() : null, adesso()), tocca(c.env, s.id)]);
    return json({ ok: true });
  }
  throw new Errore(404, 'Azione non trovata.');
}
async function telefono(c, g, a, x) {
  const { s, di, fam } = await daTelefono(c.env, g), r = round(s.fase), post = c.rq.method === 'POST'; c.serata = s.id;
  if (post) return bachecaEVerbale(c, s, fam, `Telefono di ${di === 'rebecca' ? 'Rebecca' : 'Alessio'}`, a, true);
  if (a === 'stato') { const R = await leggi(c.env, 'regia'); return json({ ...polso(s), round: r, chiuso: s.fase > 10, pin: null, foto: !!s.foto, nome: di === 'rebecca' ? 'Rebecca' : 'Alessio', a: FAM[fam], faseInfo: fasePubblica(R, s) }); }
  if (!r) throw new Errore(423, 'Il telefono è ancora bloccato.');
  if (a === 'dati') return new Response(await byte(c.env, `t-${di}-${r}.json`), { headers: intesta({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' }) });
  if (a === 'pin') { await freno(c.env, 'pin|' + g, 40, 600); const R = await leggi(c.env, 'regia'); return json({ ok: c.url.searchParams.get('v') === R.codici[di === 'rebecca' ? 0 : 1][1] }); }
  if (a === 'prova') return prova(c, s, r, x);
  throw new Errore(404, 'Non trovato.');
}
async function prova(c, s, r, x) {
  if (x === 'x-gruppo') { if (!s.foto) throw new Errore(404, 'Foto non trovata.'); return new Response(Uint8Array.from(atob(s.foto), z => z.charCodeAt(0)), { headers: intesta({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=300' }) }); }
  if (Object.hasOwn(SOCIALE, x)) return new Response(await byte(c.env, `media/social-${SOCIALE[x]}.jpg`), { headers: intesta({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' }) });
  if (!PROVE[x] || PROVE[x] > r) throw new Errore(404, 'Prova non trovata.');
  const video = x.startsWith('calici'), b = await byte(c.env, `media/${x}.${video ? 'mp4' : 'jpg'}`), h = { 'Content-Type': video ? 'video/mp4' : 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'Accept-Ranges': 'bytes' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(c.rq.headers.get('Range') || '');
  if (m && (m[1] || m[2])) { const n = b.byteLength, da = m[1] ? +m[1] : Math.max(0, n - +m[2]), al = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1; if (da >= n || da > al) return new Response(null, { status: 416, headers: intesta({ 'Content-Range': `bytes */${n}` }) }); return new Response(b.slice(da, al + 1), { status: 206, headers: intesta({ ...h, 'Content-Range': `bytes ${da}-${al}/${n}` }) }); }
  return new Response(b, { headers: intesta(h) });
}
async function tv(c, k, a, x) {
  if (!/^[A-Z0-9]{6}$/.test(k)) throw new Errore(404, 'Codice non trovato.');
  if (a === 'stato' && !c.rq.headers.get('X-Rev')) await freno(c.env, 'tv|' + ip(c.rq), 60, 600);
  const s = await c.env.DB.prepare('SELECT * FROM serate WHERE tv_codice = ?').bind(k).first(); if (!s) throw new Errore(404, 'Codice non trovato.'); c.serata = s.id;
  const R = await leggi(c.env, 'regia'), t = statoTv(s);
  if (c.rq.method === 'POST' && a === 'codice') { await freno(c.env, 'tvcod|' + s.id, 60, 600); const d = await corpo(c.rq), ok = t.lettera === 12 && campo(d.codice, 8) === R.codici[2][1]; if (ok) await c.env.DB.batch([c.env.DB.prepare('UPDATE serate SET tv = ?, rev = rev + 1 WHERE id = ?').bind(JSON.stringify({ lettera: 12, aperta: true }), s.id)]); return json({ ok }); }
  if (!c.rq.method.startsWith('POST') && a === 'media') return mediaSala(c, s, R, t, x);
  if (a !== 'stato') throw new Errore(404, 'Non trovato.');
  if (c.rq.headers.get('X-Rev') === String(s.rev)) return json(polso(s));
  let lettera = null; if (t.lettera) { const l = R.ultime.find(x => x.n === t.lettera); lettera = t.lettera === 12 && !t.aperta ? { n: 12, chiusa: true } : { n: l.n, testo: l.testo, voce: voceSala(c, k, R, 'lettera-' + l.n), dura: R.sala?.durate?.['lettera-' + l.n] || 0 }; }
  return json({ ...polso(s), titolo: s.titolo, faseInfo: fasePubblica(R, s), lettera, annuncio: (await annunci(c.env, s.id, 'x'))[0] || null, ...await sala(c, k, s, R, t) });
}
// Quello che la sala mostra oltre a fase e lettere: chi c'è, quanto lavorano le famiglie e, solo alla fine, la verità
const voceSala = (c, k, R, n) => R.sala?.voci?.[n] ? `/api/tv/${k}/media/voce-${n}` : null;
async function sala(c, k, s, R, t) {
  const [B, I, conta, verb] = await Promise.all([leggi(c.env, 'base'), invitatiDi(c.env, s.id),
    c.env.DB.prepare('SELECT fam, COUNT(*) AS n FROM bacheca WHERE serata = ? GROUP BY fam').bind(s.id).all(),
    Promise.all(['M', 'C'].map(f => verbale(c.env, s.id, f)))]);
  const n = Object.fromEntries(conta.results.map(x => [x.fam, x.n]));
  const tavola = B.personaggi.map(p => { const i = I.find(y => y.personaggio === p.id); return { id: p.id, nome: p.nome, fam: p.fam, chi: i && presente(i) ? i.nome : null, vittima: s.fase >= 5 && p.tipo === 'vittima' }; });
  const f = R.fasi[s.fase].id, out = { parla: Object.keys(R.sala?.voci || {}).length > 0, frasi: Object.fromEntries([f, 'minuto', 'cinque', 'scaduto', 'chiusa'].filter(x => R.sala?.frasi?.[x]).map(x => [x, { t: R.sala.frasi[x], voce: voceSala(c, k, R, 'fase-' + x) }])), scene: R.sala?.scene?.[s.fase < 2 ? 'attesa' : f] ? Object.fromEntries(Object.entries(R.sala.scene[s.fase < 2 ? 'attesa' : f]).map(([a, b]) => [a, a === 'effetto' ? b : `/api/tv/${k}/media/${b}`])) : null, tavola, prove: { M: n.M || 0, C: n.C || 0 }, consegnati: { M: !!verb[0].inviato, C: !!verb[1].inviato } };
  if (s.fase < 10) return out;
  const via = x => `/api/tv/${k}/media/${x}`, passi = [];
  for (const riga of R.verita) { if (riga.startsWith('## ')) { const titolo = riga.slice(3); passi.push({ tipo: 'capitolo', t: titolo, testo: [], media: (R.sala?.capitoli?.[titolo] || []).map(x => ({ url: via(x), video: x.endsWith('.mp4') })), voce: voceSala(c, k, R, 'verita-' + (passi.length + 1)) }); } else passi.at(-1)?.testo.push(riga); }
  const chiavi = ['chi', 'arma', 'traccia', 'movente'];
  R.verbale.forEach(([voce, r, a], i) => {
    const famiglie = Object.fromEntries(['M', 'C'].map((f, j) => { const d = verb[j].dati; return [f, i < 4 ? [d['rebecca_' + chiavi[i]] || '', d['alessio_' + chiavi[i]] || ''] : i === 4 ? [d.doppio || ''] : [d.corvo || '', d.complice || '']]; }));
    passi.push({ tipo: 'riga', t: voce, rebecca: r, alessio: a, famiglie });
  });
  return { ...out, passi, passo: Math.min(t.passo || 0, passi.length - 1), colpevoli: R.sala?.colpevoli || [], foto: s.foto ? via('gruppo') : null };
}
async function mediaSala(c, s, R, t, x) {
  const testa = tipo => ({ headers: intesta({ 'Content-Type': tipo, 'Cache-Control': 'private, max-age=3600' }) });
  const voce = /^voce-(lettera|verita)-(\d+)$/.exec(x || '');
  if (voce) { if (voce[1] === 'lettera' ? t.lettera !== +voce[2] : s.fase < 10) throw new Errore(404, 'Non ancora.'); return new Response(await byte(c.env, `media/${x}.mp3`), testa('audio/mpeg')); }
  const frase = /^voce-fase-([a-z0-9]+)$/.exec(x || ''); if (frase) { if (!R.sala?.voci?.['fase-' + frase[1]]) throw new Errore(404, 'Non trovato.'); return new Response(await byte(c.env, `media/${x}.mp3`), testa('audio/mpeg')); }
  const sc = R.sala?.scene?.[s.fase < 2 ? 'attesa' : R.fasi[s.fase].id]; if (sc && (x === sc.foto || x === sc.video || x === sc.colpo)) return new Response(await byte(c.env, 'media/' + x), testa(x.endsWith('.mp4') ? 'video/mp4' : 'image/webp'));
  if (s.fase < 10) throw new Errore(404, 'Non ancora.');
  if (x === 'gruppo' && s.foto) return new Response(Uint8Array.from(atob(s.foto), z => z.charCodeAt(0)), testa('image/jpeg'));
  if (!Object.values(R.sala?.capitoli || {}).flat().includes(x)) throw new Errore(404, 'Materiale non trovato.');
  return new Response(await byte(c.env, 'media/' + x), testa(x.endsWith('.mp4') ? 'video/mp4' : 'image/jpeg'));
}
async function regia(c, sid, a, x) {
  const s = await permessoRegia(c.env, c.rq, c.utente, sid), DB = c.env.DB, post = c.rq.method === 'POST'; c.serata = s.id;
  if (!post && a === 'polso') return json(polso(s));
  const [R, B] = await Promise.all([leggi(c.env, 'regia'), leggi(c.env, 'base')]);
  if (!post && a === 'stato') {
    const [I, bm, bc, vm, vc, an, d] = await Promise.all([invitatiDi(c.env, sid), voci(c.env, sid, 'M'), voci(c.env, sid, 'C'), verbale(c.env, sid, 'M'), verbale(c.env, sid, 'C'), DB.prepare('SELECT id, a, testo, creato FROM annunci WHERE serata = ? ORDER BY creato DESC LIMIT 20').bind(sid).all(), DB.prepare('SELECT id, chi, testo, azione, creato FROM dialoghi WHERE serata = ? ORDER BY creato DESC LIMIT 30').bind(sid).all()]);
    const sa = s.spoiler || s.fase >= 10;
    return json({ ...polso(s), serata: { id: s.id, titolo: s.titolo, giorno: s.giorno, orario: s.ora, luogo: s.luogo, tv: s.tv_codice, rebecca: s.tel_rebecca, alessio: s.tel_alessio, mia: c.utente?.id === s.utente, foto: !!s.foto }, da: s.fase_da, fasi: R.fasi, aiuti: R.aiuti, faq: R.faq, codici: R.codici, tv: statoTv(s), spoiler: !!s.spoiler, soluzione: sa ? { verita: R.verita, cronologia: R.cronologia, verbale: R.verbale, vince: R.vince } : null, lettere: [...R.ultime].filter(l => s.spoiler || [[10, 5], [11, 6], [12, 7], [13, 9]].some(x => x[0] === l.n && s.fase >= x[1])), personaggi: B.personaggi.map(p => { const i = I.find(x => x.personaggio === p.id); return { id: p.id, nome: p.nome, cognome: p.cognome, fam: p.fam, tipo: p.tipo, ruolo: p.ruolo, giocatore: i.nome, assente: !!i.assente, risposta: i.risposta, visto: i.visto, nota: i.nota, gettone: p.tipo === 'vittima' ? null : i.gettone }; }), bacheche: { M: bm, C: bc }, verbali: { M: vm, C: vc }, annunci: an.results, dialogo: d.results.reverse().map(x => ({ ...x, azione: x.azione ? JSON.parse(x.azione) : null })) });
  }
  if (!post) { if (a === 'foto') return prova(c, s, 3, 'x-gruppo'); if (a === 'prova') return prova(c, s, 3, x); throw new Errore(404, 'Non trovato.'); }
  const d = await corpo(c.rq);
  if (a === 'fase') {
    const n = +d.fase; if (!Number.isInteger(n) || n < 0 || n >= FASI.length) throw new Errore(422, 'Fase non valida.');
    if (+d.da !== s.fase) return json({ ok: false, motivo: 'La fase è già cambiata su un altro dispositivo.' });
    const l = R.fasi[n].lettera, t = n > s.fase ? (l && l !== 13 ? { lettera: l } : {}) : statoTv(s);
    await DB.prepare('UPDATE serate SET fase = ?, fase_da = ?, tv = ?, chiusa = ?, rev = rev + 1 WHERE id = ?').bind(n, adesso(), JSON.stringify(n === s.fase ? statoTv(s) : t), n === 11 ? adesso() : null, sid).run(); return json({ ok: true });
  }
  if (a === 'tv' && d.passo !== undefined) { const p = +d.passo; if (s.fase < 10 || !Number.isInteger(p) || p < 0 || p > 30) throw new Errore(422, 'Passo non valido.'); await DB.prepare('UPDATE serate SET tv = ?, rev = rev + 1 WHERE id = ?').bind(JSON.stringify({ passo: p }), sid).run(); return json({ ok: true }); }
  if (a === 'tv') { const l = +d.lettera || 0; if (l && ![10, 11, 12, 13].includes(l)) throw new Errore(422, 'Lettera non valida.'); await DB.prepare('UPDATE serate SET tv = ?, rev = rev + 1 WHERE id = ?').bind(JSON.stringify(l ? { lettera: l, aperta: !!d.aperta } : {}), sid).run(); return json({ ok: true }); }
  if (a === 'annuncio' || a === 'aiuto') {
    let t = campo(d.testo, 280); if (a === 'aiuto') { const x = R.aiuti.find(y => y.id === d.id); t = x?.gradi[Math.min(3, Math.max(1, +d.grado || 1)) - 1]; }
    if (!t) throw new Errore(422, 'Scrivi un messaggio.');
    await DB.batch([DB.prepare('INSERT INTO annunci VALUES (?, ?, ?, ?, ?)').bind(id(), sid, ['M', 'C'].includes(d.a) ? d.a : 'tutti', t, adesso()), tocca(c.env, sid)]); return json({ ok: true });
  }
  if (a === 'assente') { const p = B.personaggi.find(y => y.id === d.personaggio && y.tipo !== 'vittima'); if (!p) throw new Errore(422, 'Personaggio non valido.'); await DB.batch([DB.prepare('UPDATE invitati SET assente = ? WHERE serata = ? AND personaggio = ?').bind(d.presente ? 0 : 1, sid, p.id), tocca(c.env, sid)]); return json({ ok: true }); }
  if (a === 'spoiler') { await DB.prepare('UPDATE serate SET spoiler = ?, rev = rev + 1 WHERE id = ?').bind(d.mostra ? 1 : 0, sid).run(); return json({ ok: true }); }
  if (a === 'riapri') { if (!FAM[d.fam]) throw new Errore(422, 'Famiglia non valida.'); await DB.batch([DB.prepare('UPDATE verbali SET inviato = NULL WHERE serata = ? AND fam = ?').bind(sid, d.fam), tocca(c.env, sid)]); return json({ ok: true }); }
  if (a === 'foto') { const f = String(d.foto || ''); if (!f) { await DB.prepare('UPDATE serate SET foto = NULL, rev = rev + 1 WHERE id = ?').bind(sid).run(); return json({ ok: true }); } if (!/^\/9j\/[A-Za-z0-9+/=]+$/.test(f) || f.length > 700000) throw new Errore(422, 'La foto non è valida o è troppo grande.'); await DB.prepare('UPDATE serate SET foto = ?, rev = rev + 1 WHERE id = ?').bind(f, sid).run(); return json({ ok: true }); }
  if (a === 'assistente') {
    const t = campo(d.testo, 600); if (t.length < 2) throw new Errore(422, 'Scrivi una domanda.'); await freno(c.env, 'ia|' + sid, 60, 3600);
    const [I, st] = await Promise.all([invitatiDi(c.env, sid), DB.prepare('SELECT chi, testo FROM dialoghi WHERE serata = ? ORDER BY creato DESC LIMIT 6').bind(sid).all()]);
    const [bm, bc, vm, vc, an] = await Promise.all([voci(c.env, sid, 'M'), voci(c.env, sid, 'C'), verbale(c.env, sid, 'M'), verbale(c.env, sid, 'C'), DB.prepare('SELECT a, testo, creato FROM annunci WHERE serata = ? ORDER BY creato').bind(sid).all()]);
    const r = await rispondi(c.env, { R, base: B, s, fase: R.fasi[s.fase], invitati: I, spoiler: !!s.spoiler || s.fase >= 10, bacheche: { M: bm, C: bc }, verbali: { M: vm, C: vc }, annunci: an.results, ora: adesso() }, st.results.reverse(), t), ora = adesso(), g = giornoIa();
    await DB.batch([DB.prepare('INSERT INTO dialoghi VALUES (?, ?, ?, ?, NULL, ?)').bind(id(), sid, 'regia', t, ora), DB.prepare('INSERT INTO dialoghi VALUES (?, ?, ?, ?, ?, ?)').bind(id(), sid, 'assistente', r.testo, r.azione ? JSON.stringify(r.azione) : null, ora + 1), DB.prepare('INSERT INTO uso_ia VALUES (?1, 1, ?2) ON CONFLICT(giorno) DO UPDATE SET domande = domande + 1, locali = locali + ?2').bind(g, r.fonte === 'manuale' ? 1 : 0)]);
    return json({ testo: r.testo, azione: r.azione, fonte: r.fonte });
  }
  throw new Errore(404, 'Azione non trovata.');
}
async function smista(c, [chi, k, a, x]) {
  if (chi === 'i') return invito(c, k, a, x); if (chi === 't') return telefono(c, k, a, x); if (chi === 'tv') return tv(c, k, a, x); if (chi === 'regia') return regia(c, k, a, x);
  throw new Errore(404, 'Non trovato.');
}
// Collegamento che avvisa quando la serata cambia: chi può leggere una pagina può anche ascoltarla
async function campanello(c, [, chi, k]) {
  if (c.rq.headers.get('Upgrade') !== 'websocket') throw new Errore(426, 'Serve un collegamento in tempo reale.'); if (c.rq.headers.get('Origin') !== c.url.origin) throw new Errore(403, 'Richiesta rifiutata.');
  let s; if (chi === 'i') s = (await daInvito(c.env, k)).s; else if (chi === 't') s = (await daTelefono(c.env, k)).s; else if (chi === 'regia') s = await permessoRegia(c.env, c.rq, c.utente, k); else if (chi === 'tv' && /^[A-Z0-9]{6}$/.test(k)) { await freno(c.env, 'tv|' + ip(c.rq), 60, 600); s = await c.env.DB.prepare('SELECT id FROM serate WHERE tv_codice = ?').bind(k).first(); }
  if (!s) throw new Errore(404, 'Serata non trovata.'); return ascolta(c, s.id);
}
export async function api(c, p) {
  if (p[0] === 'campanello') return campanello(c, p);
  const r = await smista(c, p); if (c.rq.method === 'POST' && r.ok) suona(c, c.serata); return r;
}
