// Avvia il sito in locale: applica le migrazioni al database di prova e lancia il server.
import { spawnSync, spawn } from 'node:child_process';
await import('./schermo.mjs');
const porta = process.env.PORTA || '8787', w = 'node_modules/.bin/wrangler', env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
spawnSync(w, ['d1', 'migrations', 'apply', 'motive', '--local'], { stdio: 'inherit', env });
spawn(w, ['dev', '--port', porta, '--local'], { stdio: 'inherit', env });
