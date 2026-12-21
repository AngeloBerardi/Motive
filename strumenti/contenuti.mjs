// Cifra e decifra i contenuti riservati dei casi (schede, soluzioni, telefoni, stampe).
// contenuti/aperti/ resta solo sul computer di chi scrive; nel repository entrano i file cifrati in public/c/.
import { readdir, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
const APERTI = 'contenuti/aperti', CHIUSI = 'public/c';
const chiaveTesto = process.env.CONTENT_KEY || (existsSync('.dev.vars') ? /CONTENT_KEY="?([^"\n]+)/.exec(await readFile('.dev.vars', 'utf8'))?.[1] : null);
if (!chiaveTesto) { console.error('Manca CONTENT_KEY (variabile d’ambiente o file .dev.vars).'); process.exit(1); }
const chiave = await crypto.subtle.importKey('raw', Buffer.from(chiaveTesto, 'base64'), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function elenco(dir, base = '') {
  const o = [];
  for (const f of await readdir(dir, { withFileTypes: true })) f.isDirectory() ? o.push(...await elenco(`${dir}/${f.name}`, `${base}${f.name}/`)) : o.push(base + f.name);
  return o;
}
const azione = process.argv[2];
if (azione === 'chiudi') {
  await rm(CHIUSI, { recursive: true, force: true });
  for (const f of await elenco(APERTI)) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: Buffer.from(f) }, chiave, await readFile(`${APERTI}/${f}`));
    await mkdir(`${CHIUSI}/${f}`.replace(/\/[^/]+$/, ''), { recursive: true });
    await writeFile(`${CHIUSI}/${f}.bin`, Buffer.concat([iv, Buffer.from(c)]));
  }
  console.log('Contenuti cifrati in', CHIUSI);
} else if (azione === 'apri') {
  for (const f of await elenco(CHIUSI)) {
    const b = await readFile(`${CHIUSI}/${f}`), nome = f.replace(/\.bin$/, '');
    const c = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: Buffer.from(nome) }, chiave, b.subarray(12));
    await mkdir(`${APERTI}/${nome}`.replace(/\/[^/]+$/, ''), { recursive: true });
    await writeFile(`${APERTI}/${nome}`, Buffer.from(c));
  }
  console.log('Contenuti aperti in', APERTI);
} else { console.error('Uso: npm run contenuti:apri | contenuti:chiudi'); process.exit(1); }
