// Controlla un caso prima che lo giochi qualcuno: struttura, percorso, orari, sicurezza, linguaggio.
import * as M from '../src/gioco/motore.js';
const MIN = 60000, lista = x => x == null ? [] : Array.isArray(x) ? x : [x];
const BUROCRATESE = ['al fine di', 'effettuare', 'effettuato', 'procedere a', 'recarsi', 'presso', 'in data', 'suddett', 'sopracitat', 'altresì', 'qualora', 'pertanto', 'rinvenut', 'in quanto', 'nonché', 'onde evitare', 'provvedere a', 'è necessario che', 'si prega', 'usufruire', 'mediante', 'tale oggetto', 'suindicat', 'cliccare', 'visualizzare', 'selezionare l’opzione'];
const STANCO = ['non è solo', 'non è soltanto', 'in un mondo', 'niente è come sembra', 'un viaggio', 'immergetevi', 'mozzafiato', 'avvolto nel mistero', 'ombre del passato'];
const PERICOLI = ['candela', 'accendin', 'fiamma', 'fuoco', 'coltell', 'forbic', 'svitat', 'presa elettrica', 'corrente elettrica', 'balcone', 'davanzale', 'arrampic', 'scaletta', 'sedia per', 'bevete', 'ingoi', 'bendat', 'al buio completo', 'chiudete a chiave', 'suonate al vicino', 'bussate al vicino'];
export function controlla(C) {
  const no = [], occhio = [], bene = []; const E = m => no.push(m), W = m => occhio.push(m);
  for (const k of ['id', 'titolo', 'giocatori', 'durata', 'eta', 'presenta', 'apertura', 'tappe', 'prove', 'passi', 'accusa', 'titoli', 'finale', 'cronologia']) if (C[k] == null) E(`manca «${k}»`);
  if (no.length) return { no, occhio, bene }; if (!/^[a-z0-9-]{3,40}$/.test(C.id)) E('l’id può avere solo minuscole, numeri e trattini');
  const P = Object.entries(C.passi), dati = new Set(), nota = (d, dove) => { for (const p of lista(d?.prove)) { C.prove[p] ? dati.add(p) : E(`${dove}: dà la prova «${p}», che non esiste`); } };
  const se = (x, dove) => { if (!x) return; for (const p of lista(x.passi)) if (!C.passi[p]) E(`${dove}: aspetta il passo «${p}», che non esiste`); for (const p of lista(x.prove)) if (!C.prove[p]) E(`${dove}: aspetta la prova «${p}», che non esiste`); if (x.tappa && !C.tappe.some(t => t.id === x.tappa)) E(`${dove}: aspetta la tappa «${x.tappa}», che non esiste`); if (x.dopo && !C.passi[x.dopo.passo]) E(`${dove}: aspetta il passo «${x.dopo.passo}», che non esiste`); const altro = Object.keys(x).filter(k => !['passi', 'prove', 'ammessi', 'minuti', 'nomi', 'dopo', 'tappa'].includes(k)); if (altro.length) E(`${dove}: condizione sconosciuta: ${altro}`); };
  /* struttura */
  const misure = new Set(), oggetti = new Set(P.filter(([, p]) => p.tipo === 'oggetto' && !p.uguale).map(([k, p]) => p.salva || k));
  for (const [k, p] of P) {
    const q = `passo «${k}»`; if (!M.TIPI[p.tipo]) { E(`${q}: tipo «${p.tipo}» sconosciuto`); continue; } se(p.se, q); nota(p.da, q);
    if (!p.t || !p.testo) E(`${q}: servono titolo e testo`); if (p.aiuti?.length !== 3) E(`${q}: servono tre aiuti, dal più leggero alla risposta`);
    if (['parola', 'numero', 'scelta', 'ordine', 'ritmo'].includes(p.tipo) && p.risposta == null) E(`${q}: manca la risposta`);
    if (p.tipo === 'scelta' && !p.opzioni?.some(o => o[0] === p.risposta)) E(`${q}: la risposta non è tra le opzioni`); if (p.tipo === 'ordine' && [...p.risposta].sort().join() !== p.voci?.map(v => v[0]).sort().join()) E(`${q}: ordine e voci non corrispondono`);
    if (p.tipo === 'cerca') { if (!p.img || !(p.punti?.filter(q => q.serve).length > 1)) E(`${q}: servono una fotografia e almeno due dettagli da trovare`); for (const x of p.punti || []) if (!(x.x >= 0 && x.x <= 100 && x.y >= 0 && x.y <= 100 && x.r > 0 && x.t)) E(`${q}: punto scritto male`); }
    if (p.tipo === 'ritmo' && !/^\d(-\d)+$/.test(p.risposta)) E(`${q}: il ritmo si scrive come 3-1-2, con almeno due gruppi`); if (p.tipo === 'misura') { misure.add(p.salva || k); if (!(p.min < p.tipico && p.tipico < p.max)) E(`${q}: serve min < tipico < max`); }
    if (['silenzio', 'coperto'].includes(p.tipo) && !(p.secondi >= 5 && p.secondi <= 120)) E(`${q}: i secondi vanno da 5 a 120`); if (p.uguale && !oggetti.has(p.uguale)) E(`${q}: ritrova «${p.uguale}», che nessuno ha adottato`);
    if (M.FISICI.has(p.tipo) || p.mostra) for (const w of PERICOLI) if (`${p.testo} ${p.nota || ''} ${lista(p.aiuti).join(' ')}`.toLowerCase().includes(w)) W(`${q}: chiede un gesto vero e nomina «${w}». È sicuro farlo in casa, a luci basse?`);
    if (['parola', 'numero'].includes(p.tipo)) for (const [i, a] of p.aiuti.slice(0, 2).entries()) for (const r of lista(p.risposta)) if (M.piano(r).length > 1 && ` ${M.piano(a)} `.includes(` ${M.piano(r)} `)) E(`${q}: l’aiuto ${i + 1} dà già la risposta`);
  }
  for (const t of C.tappe) { se(t.se, `tappa «${t.id}»`); nota(t.prove ? t : null, `tappa «${t.id}»`); }
  for (const [k, e] of Object.entries(C.eventi || {})) { if (!M.EVENTI.has(e.tipo)) E(`evento «${k}»: tipo «${e.tipo}» sconosciuto`); se(e.se, `evento «${k}»`); nota(e.da, `evento «${k}»`); if (e.tipo === 'privato' && e.a > 1 && !(e.se?.nomi >= e.a)) E(`evento «${k}»: è per il giocatore ${e.a}, ma non controlla che ci sia (se.nomi)`); if (e.tipo === 'privato' && e.da) E(`evento «${k}»: una busta privata non può dare prove a tutti`); }
  se(C.persone?.se, 'persone'); se(C.accusa.se, 'accusa');
  for (const [k, p] of Object.entries(C.persone?.chi || {})) { for (const x of ['nome', 'chi', 'eta', 'indole', 'sa', 'nasconde', 'base', 'temi']) if (p[x] == null) E(`persona «${k}»: manca «${x}»`); for (const [x, r] of Object.entries(p.prove || {})) { if (!C.prove[x]) E(`persona «${k}»: risponde alla prova «${x}», che non esiste`); nota(r.da, `persona «${k}»`); } if (Object.values(p.prove || {}).filter(r => r.ammette).length > 1) W(`persona «${k}»: ammette con più di una prova`); }
  for (const p of Object.keys(C.prove)) if (!dati.has(p)) E(`prova «${p}»: nessuno la fa trovare`);
  for (const d of C.accusa.domande) { if (!d.opzioni.some(o => o[0] === d.giusta)) E(`accusa «${d.id}»: la risposta giusta non è tra le opzioni`); if (!d.serve?.length) E(`accusa «${d.id}»: scrivi in «serve» le prove che portano alla risposta`); for (const p of lista(d.serve)) if (!C.prove[p]) E(`accusa «${d.id}»: serve «${p}», che non esiste`); }
  if (C.titoli.at(-1)[0] !== 0) E('l’ultimo titolo deve partire da 0 punti');
  /* segni nei testi */
  const testi = []; (function gira(x, via) { if (typeof x === 'string') testi.push([via, x]); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) gira(v, via ? `${via}.${k}` : k); })({ presenta: C.presenta, occorrente: C.occorrente, apertura: C.apertura, tappe: C.tappe, prove: C.prove, passi: C.passi, eventi: C.eventi, persone: C.persone, accusa: C.accusa, finale: C.finale, epilogo: C.epilogo, spinte: C.spinte }, '');
  for (const [v, t] of testi) for (const m of t.matchAll(/\{[^}]*\}/g)) { const x = new RegExp(`^${M.SEGNI.source}$`).exec(m[0]); if (!x || !['squadra', 'nome', 'ora', 'giorno', 'data', 'annifa', 'misura', 'oggetto'].includes(x[1])) E(`${v}: segno sconosciuto ${m[0]}`); else if (x[1] === 'misura' && !misure.has(x[5])) E(`${v}: usa la misura «${x[5]}», che nessuno prende`); else if (x[1] === 'oggetto' && !oggetti.has(x[5])) E(`${v}: usa l’oggetto «${x[5]}», che nessuno adotta`); }
  /* orari */
  const CR = C.cronologia, ore = new Set(CR.map(r => r[0].padStart(5, '0'))), luogo = {};
  for (const [o, chi, dove] of CR) { const k = o + chi; if (luogo[k] && luogo[k] !== dove) E(`cronologia: alle ${o} ${chi} è in due posti, ${luogo[k]} e ${dove}`); luogo[k] = dove; }
  for (const [v, t] of testi) if (!v.startsWith('presenta')) for (const m of t.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)) if (!ore.has(m[0].padStart(5, '0'))) E(`${v}: l’orario ${m[0]} non è nella cronologia`);
  /* linguaggio */
  const formale = v => /^prove\.([^.]+)/.exec(v) && C.prove[/^prove\.([^.]+)/.exec(v)[1]]?.burocratico;
  for (const [v, t] of testi) {
    if (/\.(tipo|id|risposta|giusta|salva|uguale|forma|come|se)(\.|$)/.test(v) || formale(v) || /persone\.chi\.[^.]+\.(sa|nasconde|dopo|indole|temi\.\d+\.0)/.test(v) || v === 'persone.scena') continue; const b = t.toLowerCase();
    for (const w of BUROCRATESE) if (b.includes(w)) W(`${v}: «${w.trim()}» suona da ufficio`); for (const w of STANCO) if (b.includes(w)) W(`${v}: «${w}» è una frase già sentita`);
    for (const f of t.split(/(?<=[.!?…»])\s+|\n/)) { const n = f.split(/\s+/).length; if (n > 30) W(`${v}: frase di ${n} parole, difficile da leggere ad alta voce: «${f.slice(0, 50)}…»`); } if (/[—–]/.test(t)) W(`${v}: togli la lineetta, spezza la frase`); if (/\bE'|perche'|\bpiu'/.test(t)) W(`${v}: accento scritto con l’apostrofo`);
  }
  /* la soluzione non deve scappare */
  const fuori = JSON.stringify([C.presenta, C.titolo, C.sotto, C.occorrente, C.apertura]).toLowerCase(); for (const x of C.segreti || []) if (fuori.includes(x.toLowerCase())) E(`la presentazione svela «${x}»`);
  if (!no.length) { const g = [2, 1].map(n => gioca(C, n)); for (const x of g) { x.no.forEach(E); x.occhio.forEach(W); } const s = g[0]; bene.push(`percorso completo: ${s.passi} passi, ${s.prove} prove su ${Object.keys(C.prove).length}, circa ${Math.round(s.minuti)} minuti`, `gesti veri: ${P.filter(([, p]) => M.FISICI.has(p.tipo) || p.mostra).length} su ${P.length}`); if (s.minuti > C.durata * .95) W(`dura circa ${Math.round(s.minuti)} minuti, ma il caso ne dichiara ${C.durata}`); if (s.minuti < C.durata * .5) W(`dura circa ${Math.round(s.minuti)} minuti: per ${C.durata} è corto`); }
  return { no: [...new Set(no)], occhio: [...new Set(occhio)], bene };
}
const EAN = '9788804668237';
// La risposta giusta a un passo, come la darebbe una squadra che ha capito
export function risposta(p) { return p.tipo === 'misura' ? p.tipico : p.tipo === 'oggetto' ? EAN : p.tipo === 'ritmo' ? p.risposta.split('-').reduce((a, n) => { let t = (a.at(-1) ?? -800) + 800; for (let i = 0; i < +n; i++) { a.push(t); t += 220; } return a; }, []) : lista(p.risposta).length > 1 && p.tipo !== 'ordine' ? p.risposta[0] : p.risposta; }
// Gioca il caso da solo, con le stesse regole del server, e segnala i vicoli ciechi
export function gioca(C, persone = 2, { salta = false } = {}) {
  const no = [], occhio = []; let ora = Date.UTC(2026, 0, 15, 20); const s = M.nuova({ id: 'x', caso: C.id, squadra: 'Prova', nomi: ['Anna', 'Bruno', 'Carla'].slice(0, persone), codice: 'X', gettone: 'x', creato: ora });
  const m = (t, x = {}) => M.mossa(s, C, { t, ...x }, ora), ini = ora; m('via'); ora += 2 * MIN; m('pronti'); let fermo = 0, presto = null; const visti = new Set();
  for (let g = 0; g < 600 && s.fase === 'gioco'; g++) {
    M.sveglia(s, C, ora); if (!presto && M.puoAccusare(s, C, ora)) presto = C.accusa.domande.flatMap(d => (d.serve || []).filter(p => !M.haProva(s, p)).map(p => `si può accusare senza aver visto «${p}», che serve per «${d.t}»`));
    const prima = JSON.stringify([Object.keys(s.passi), s.prove.length, s.ammessi, s.coda.length, s.eventi]);
    if (s.coda[0]) { m('alza'); ora += .7 * MIN; m('chiudi'); }
    else {
      const k = Object.keys(C.passi).find(x => M.aperto(x, s, C, ora));
      if (k) { const p = C.passi[k]; ora += (p.stima ?? 4) * MIN; if (salta && M.FISICI.has(p.tipo)) m('salta', { id: k }); else if (p.tipo === 'cerca') p.punti.filter(q => q.serve).forEach(q => m('risposta', { id: k, v: `${q.x},${q.y}` })); else if (['silenzio', 'coperto'].includes(p.tipo)) { m('inizia', { id: k }); ora += p.secondi * 1000; m('risposta', { id: k }); } else m('risposta', { id: k, v: risposta(p) }); if (!s.passi[k]) { no.push(`il passo «${k}» non accetta la sua stessa risposta`); break; } }
      else if (M.interroga(s, C, ora)) { let f = false; for (const [c, p] of Object.entries(C.persone.chi)) for (const x of Object.keys(p.prove)) if (!f && M.haProva(s, x) && !visti.has(c + x)) { visti.add(c + x); ora += 1.2 * MIN; m('mostra', { chi: c, prova: x }); f = true; } }
    }
    if (prima === JSON.stringify([Object.keys(s.passi), s.prove.length, s.ammessi, s.coda.length, s.eventi])) { if (++fermo > 30) { if (M.puoAccusare(s, C, ora)) break; no.push(`con ${persone} ${persone === 1 ? 'persona' : 'persone'} la partita si blocca: passi ${Object.keys(s.passi)}; prove mancanti ${Object.keys(C.prove).filter(p => !M.haProva(s, p))}`); break; } ora += .5 * MIN; } else fermo = 0;
    if (M.puoAccusare(s, C, ora) && !Object.keys(C.passi).some(x => M.aperto(x, s, C, ora)) && !s.coda.length && fermo > 2) break;
  }
  if (!no.length) no.push(...presto || ['non si arriva mai all’accusa']);
  for (const p of Object.keys(C.prove)) if (!no.length && !M.haProva(s, p)) occhio.push(`la prova «${p}» è facoltativa: si può finire senza trovarla`);
  for (const k of Object.keys(C.passi)) if (!no.length && !s.passi[k]) no.push(`il passo «${k}» non si apre mai`); if (!no.length && s.tappa !== C.tappe.at(-1).id) no.push(`l’ultima tappa raggiunta è «${s.tappa}»`);
  const min = M.minuti(s, ora); m('accusa'); for (const d of C.accusa.domande) m('scelta', { k: d.id, v: d.giusta }); m('conferma'); if (!no.length && s.esito?.punti < C.titoli[0][0]) occhio.push(`una partita perfetta vale ${s.esito?.punti} punti e non arriva al titolo più alto`);
  return { no: [...new Set(no)], occhio, passi: Object.keys(s.passi).length, prove: s.prove.length, minuti: min, s, ini };
}
