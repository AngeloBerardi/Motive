// I contenuti riservati sono file cifrati accanto al sito: li apre solo il server, con la chiave CONTENT_KEY.
import { Errore, intesta } from './base.js';
let chiave = null, chiaveDa = null; const memoria = new Map();
export async function byte(env, nome) {
  if (!env.CONTENT_KEY) throw new Errore(503, 'I contenuti del caso non sono ancora attivi su questo sito.');
  if (chiaveDa !== env.CONTENT_KEY) { chiave = await crypto.subtle.importKey('raw', Uint8Array.from(atob(env.CONTENT_KEY.trim()), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']); chiaveDa = env.CONTENT_KEY; memoria.clear(); }
  const r = await env.ASSETS.fetch(new Request('https://contenuti.interno/c/' + nome.split('/').map(encodeURIComponent).join('/') + '.bin'));
  if (!r.ok) throw new Errore(404, 'Contenuto non trovato.');
  const b = await r.arrayBuffer();
  try { return await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: new TextEncoder().encode(nome) }, chiave, b.slice(12)); }
  catch { throw new Errore(503, 'I contenuti del caso non si aprono: la chiave del sito non è quella giusta.'); }
}
export async function leggi(env, nome) {
  const k = nome + '.json';
  if (!memoria.has(k)) memoria.set(k, JSON.parse(new TextDecoder().decode(await byte(env, k))));
  return memoria.get(k);
}
// Quale round serve per vedere una prova
export const PROVE = { 'a-greg-giallo': 1, 'a-greg-orologio': 1, 'r-ire-braccialetto': 1, 'r-regali-ire': 1, 'x-nomi': 1, 'a-incendio': 2, 'a-scatola': 2, 'a-incendio2': 3, 'r-auto': 3, 'calici-1': 1, 'calici-2': 2, 'calici-3': 3 };

// Le fotografie dei social nei telefoni: si vedono da subito, qualcuna è la stessa in tutti e due
export const SOCIALE = { 'q-r1': 11, 'q-a6': 11, 'q-r5': 12, 'q-r4': 13, 'q-r3': 14, 'q-a9': 14, 'q-r11': 15, 'q-a8': 15, 'q-r16': 16, 'q-a12': 16, 'q-r10': 17, 'q-r18': 18, 'q-a3': 19, 'q-a14': 19, 'q-a4': 20, 'q-r12': 21, 'q-a7': 22 };

// Immagini e voci dei casi: /m/<id>.<tipo>. L'id è un numero lungo che si riceve solo quando la partita ci arriva
const TIPI = { webp: 'image/webp', jpg: 'image/jpeg', mp3: 'audio/mpeg', mp4: 'video/mp4' };
export async function materiale(env, nome) {
  const x = /^([a-z0-9]{20})\.(webp|jpg|mp3|mp4)$/.exec(nome); if (!x) throw new Errore(404, 'Materiale non trovato.'); const k = await apriChiave(env);
  const r = await env.ASSETS.fetch(new Request(`https://contenuti.interno/n/m/${x[1]}.bin`)); if (!r.ok) throw new Errore(404, 'Materiale non trovato.'); const b = await r.arrayBuffer();
  let d; try { d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: new TextEncoder().encode(x[1]) }, k, b.slice(12)); } catch { throw new Errore(503, 'Il materiale non si apre.'); } return new Response(d, { headers: intesta({ 'Content-Type': TIPI[x[2]], 'Cache-Control': 'private, max-age=86400' }) });
}
// I casi del motore stanno in /n/, un file per caso, con una chiave loro: CASI_KEY. Così ogni gruppo di contenuti ha la sua.
let chiaveCasi = null, casiDa = null; const casi = new Map();
async function apriChiave(env) {
  if (!env.CASI_KEY) throw new Errore(503, 'Questo caso non è ancora attivo su questo sito.');
  if (casiDa !== env.CASI_KEY) { chiaveCasi = await crypto.subtle.importKey('raw', Uint8Array.from(atob(env.CASI_KEY.trim()), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']); casiDa = env.CASI_KEY; casi.clear(); }
  return chiaveCasi;
}
export async function leggiCaso(env, caso) {
  await apriChiave(env);
  if (casi.has(caso)) return casi.get(caso);
  const r = await env.ASSETS.fetch(new Request(`https://contenuti.interno/n/${encodeURIComponent(caso)}.bin`)); if (!r.ok) throw new Errore(404, 'Caso non trovato.'); const b = await r.arrayBuffer();
  let t; try { t = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: new TextEncoder().encode(caso) }, chiaveCasi, b.slice(12)); } catch { throw new Errore(503, 'Il caso non si apre: la chiave del sito non è quella giusta.'); }
  const C = JSON.parse(new TextDecoder().decode(t)); casi.set(caso, C); return C;
}

// Il video di copertina di un caso pubblicato: è la sua pubblicità, si può vedere anche senza partita
export async function copertina(env, id) {
  if (!/^[a-z0-9-]{3,40}$/.test(id) || !await env.DB.prepare("SELECT 1 AS x FROM prodotti WHERE id = ? AND stato = 'pubblicato'").bind(id).first()) throw new Errore(404, 'Materiale non trovato.');
  const C = await leggiCaso(env, id), m = C.media?.['video-copertina'] || C.media?.['video-sfondo']; if (!m) throw new Errore(404, 'Materiale non trovato.');
  return materiale(env, m);
}
