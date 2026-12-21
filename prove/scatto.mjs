// Fotografa una o più pagine: node prove/scatto.mjs <larghezza> <percorso> [percorso…]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [l, ...vie] = process.argv.slice(2), base = process.env.BASE || 'http://localhost:8787';
mkdirSync('prove/schermate', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] }), p = await b.newPage({ viewport: { width: +l, height: +l < 600 ? 860 : 900 } });
p.on('console', m => m.type() === 'error' && console.log('errore', m.text())); p.on('pageerror', e => console.log('errore', e.message));
for (const v of vie) { await p.goto(base + v, { waitUntil: 'networkidle' }); const n = await p.evaluate(() => { document.querySelectorAll('img[loading]').forEach(i => { i.loading = 'eager'; }); return document.documentElement.scrollWidth - innerWidth; }); await p.waitForTimeout(500); const f = `prove/schermate/${l}-${v.replace(/\W+/g, '_') || 'home'}.png`; await p.screenshot({ path: f, fullPage: true }); console.log(f, n > 0 ? `sborda di ${n}px` : ''); }
await b.close();
