// Attrezzi per i casi del motore. I casi in chiaro stanno in casi/aperti/ e non entrano nel repository.
//   node strumenti/caso.mjs nuovo <id> "Titolo"   crea un caso da riempire
//   node strumenti/caso.mjs controlla [id]        struttura, percorso, orari, sicurezza, linguaggio
//   node strumenti/caso.mjs chiudi [id]           controlla, cifra in public/n/ e aggiorna la scheda pubblica
//   node strumenti/caso.mjs apri                  decifra tutto in casi/aperti/
//   node strumenti/caso.mjs chiave                crea una chiave nuova, se non c'è
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, appendFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import { controlla } from './controllo.mjs';
import { controllaFesta } from './controllo-feste.mjs';
import { FOTO } from '../src/lib/foto.js';
const A = 'casi/aperti/', N = 'public/n/', I = 'src/casi/indice.json', [cosa, id, titolo] = process.argv.slice(2);
const via = m => { console.error(m); process.exit(1); }, J = f => JSON.parse(readFileSync(f, 'utf8')), tutti = () => id ? [id] : readdirSync(A).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
const segreta = () => process.env.CASI_KEY || (existsSync('.dev.vars') && /CASI_KEY="?([^"\n]+)/.exec(readFileSync('.dev.vars', 'utf8'))?.[1]);
const chiave = async () => { const k = segreta(); if (!k) via('Manca CASI_KEY nel file .dev.vars. Creane una con: npm run caso chiave'); return crypto.subtle.importKey('raw', Buffer.from(k, 'base64'), 'AES-GCM', false, ['encrypt', 'decrypt']); };
if (id && !/^[a-z0-9-]{3,40}$/.test(id)) via('L’id può avere solo minuscole, numeri e trattini.');
function mostra(k) { const C = J(`${A}${k}.json`), r = C.tipo === 'festa' ? controllaFesta(C, FOTO) : controlla(C); console.log(`\n${k}`); for (const x of r.bene) console.log('  ok      ', x); for (const x of r.occhio) console.log('  occhio  ', x); for (const x of r.no) console.log('  ERRORE  ', x); return !r.no.length; }
// Immagini e voci: si mettono in casi/materiali/<id>/<nome>.webp|jpg|mp3|mp4 e «chiudi» le cifra in public/n/m/
const M = 'casi/materiali/', TOGLI = /\.(webp|jpg|mp3|mp4)$/;
async function materiali(x, k) {
  const f = `${A}${x}.json`, C = J(f), D = M + x + '/', c = existsSync(D) ? readdirSync(D).filter(n => TOGLI.test(n)) : []; if (!c.length) return; mkdirSync(N + 'm', { recursive: true }); C.media ||= {};
  for (const n of c) { const nome = n.replace(TOGLI, ''), est = n.split('.').pop(), v = C.media[nome]?.split('.')[0] || Buffer.from(crypto.getRandomValues(new Uint8Array(10))).toString('hex'), iv = crypto.getRandomValues(new Uint8Array(12)); C.media[nome] = `${v}.${est}`; writeFileSync(`${N}m/${v}.bin`, Buffer.concat([iv, Buffer.from(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: Buffer.from(v) }, k, readFileSync(D + n)))])); }
  writeFileSync(f, JSON.stringify(C, null, 1)); console.log(`  materiali: ${c.length}`);
}
if (cosa === 'nuovo') {
  if (!id || !titolo) via('Uso: npm run caso nuovo <id> "Titolo"'); mkdirSync(A, { recursive: true }); if (existsSync(`${A}${id}.json`)) via('Questo caso esiste già.');
  writeFileSync(`${A}${id}.json`, readFileSync('casi/modello.json', 'utf8').replaceAll('ID-DEL-CASO', id).replaceAll('TITOLO DEL CASO', titolo.replace(/["\\]/g, ''))); console.log(`Creato ${A}${id}.json: è un caso piccolo ma completo. Cambialo un pezzo alla volta e controllalo con: npm run caso controlla ${id}`);
} else if (cosa === 'controlla') { const v = tutti().map(mostra); process.exit(v.every(Boolean) ? 0 : 1); }
else if (cosa === 'chiudi') {
  const k = await chiave(), ind = J(I); mkdirSync(N, { recursive: true });
  for (const x of tutti()) {
    await materiali(x, k); if (!mostra(x)) via('\nNon lo chiudo finché ci sono errori.'); const C = J(`${A}${x}.json`), iv = crypto.getRandomValues(new Uint8Array(12)); if (C.id !== x) via(`Il file si chiama ${x}, ma dentro l’id è ${C.id}.`);
    writeFileSync(`${N}${x}.bin`, Buffer.concat([iv, Buffer.from(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: Buffer.from(x) }, k, Buffer.from(JSON.stringify(C))))]));
    ind[x] = { id: x, tipo: C.tipo || 'indagine', titolo: C.titolo, sotto: C.sotto, giocatori: C.giocatori, durata: `${C.durata} minuti`, eta: C.eta, preparazione: C.preparazione || '5 minuti', img: existsSync(`public/img/${x}.webp`) ? `/img/${x}.webp` : C.foto ? '/foto/' + C.foto.copertina : '/img/camera-oscura.webp', presenta: C.presenta, occorrente: C.occorrente || [] }; console.log(`  chiuso   ${N}${x}.bin`);
  }
  writeFileSync(I, JSON.stringify(ind, null, 1) + '\n');
} else if (cosa === 'apri') { const k = await chiave(); mkdirSync(A, { recursive: true }); for (const f of readdirSync(N).filter(f => f.endsWith('.bin'))) { const x = f.replace(/\.bin$/, ''), b = readFileSync(N + f); if (existsSync(`${A}${x}.json`) && !process.argv.includes('--sovrascrivi')) { console.log(`${x}: c’è già una copia aperta, la lascio com’è (--sovrascrivi per sostituirla)`); continue; } writeFileSync(`${A}${x}.json`, JSON.stringify(JSON.parse(Buffer.from(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: Buffer.from(x) }, k, b.subarray(12))).toString()), null, 2)); console.log(`${x}: aperto`); } }
else if (cosa === 'chiave') { if (segreta()) via('La chiave c’è già in .dev.vars.'); appendFileSync('.dev.vars', `CASI_KEY="${Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64')}"\n`); console.log('Chiave creata in .dev.vars. Tienine una copia al sicuro: senza, i casi chiusi non si aprono più.'); }
else via('Uso: npm run caso nuovo | controlla | chiudi | apri | chiave');
