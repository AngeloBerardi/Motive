// Fotografie vere, di pubblico dominio, da Wikimedia Commons. La prima volta si scaricano, poi restano nel database.
import { Errore, adesso, intesta } from './base.js';
const H = 'Carol M. Highsmith, Library of Congress', D = 'Pubblico dominio', Z = 'CC0';
export const FOTO = {
  caux: ['Grand Hotel de Caux, late 19th Century.jpg', 'Grand Hotel de Caux, Svizzera', 'Detroit Publishing Co., Library of Congress', D], salone: ["Alabama Governor's Mansion by Highsmith 05.jpg", 'Sala da pranzo, Montgomery', H, D], ballo: ['Willard Hotel ballroom.jpg', 'Sala da ballo del Willard Hotel, Washington', H, D], scala: ["Alabama Governor's Mansion by Highsmith 04.jpg", 'Scalone, Montgomery', H, D], camino: ['Timberline-Lodge-Interior-13025.jpg', 'Timberline Lodge, Oregon', H, D],
  cristallo: ['Crystal Room in the historic Willard Hotel.jpg', 'Sala dei cristalli del Willard Hotel, Washington', H, D], pranzo: ['Marble House in Newport Dining Room 01.jpg', 'Marble House, Newport', H, D], serra: ['White House, Conservatory LCCN96512664.jpg', 'Giardino d’inverno, Washington', 'Frances Benjamin Johnston, Library of Congress', D], biblioteca: ['LOC Main Reading Room Highsmith.jpg', 'Sala di lettura, Library of Congress', H, D], diamante: ['Oppenheimer Diamond.jpg', 'Diamante Oppenheimer', 'Alkivar', Z],
  locomotiva: ['ATSF 5000 Madam Queen.jpg', 'Locomotiva a vapore, New Mexico, 1943', 'Jack Delano, Library of Congress', D], stazione: ['Port Adelaide Railway Station(GN01792).jpg', 'Stazione di Port Adelaide', 'The History Trust of South Australia', Z], carrozza: ['Interior of Railway Carriage Lounge(GN09281).jpg', 'Carrozza salotto, 1929', 'The History Trust of South Australia', Z], officina: ['Chicago and Northwestern railroad locomotive shop fsac.1a34676u.jpg', 'Officina ferroviaria, Chicago, 1942', 'Jack Delano, Library of Congress', D],
};
const testa = t => intesta({ 'Content-Type': t, 'Cache-Control': 'public, max-age=2592000, immutable' });
export async function foto(c, k) {
  if (!Object.hasOwn(FOTO, k)) throw new Errore(404, 'Fotografia non trovata.');
  const r = await c.env.DB.prepare('SELECT tipo, dati FROM foto WHERE k = ?').bind(k).first(); if (r) return new Response(new Uint8Array(r.dati), { headers: testa(r.tipo) });
  const u = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(FOTO[k][0])}?width=1280`; let f; try { f = await fetch(u, { headers: { 'User-Agent': 'Motive/1.2 (https://motive.gialli.workers.dev; gioco da casa)' } }); } catch (e) { console.warn('foto', k, e.message); }
  const t = f?.headers.get('Content-Type') || ''; if (!f?.ok || !/^image\/(jpeg|png|webp)$/.test(t)) throw new Errore(404, 'Fotografia non disponibile.'); const b = await f.arrayBuffer(); if (b.byteLength > 1800000) throw new Errore(404, 'Fotografia troppo grande.');
  c.ctx.waitUntil(c.env.DB.prepare('INSERT INTO foto VALUES (?, ?, ?, ?) ON CONFLICT(k) DO NOTHING').bind(k, t, b, adesso()).run().catch(e => console.warn('foto', k, e.message))); return new Response(b, { headers: testa(t) });
}
