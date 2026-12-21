// Pubblica su Cloudflare: migrazioni del database, poi il sito. Richiede «npx wrangler login» o CLOUDFLARE_API_TOKEN.
import { spawnSync } from 'node:child_process';
const w = (...a) => { const r = spawnSync('node_modules/.bin/wrangler', a, { stdio: 'inherit' }); if (r.status) process.exit(r.status); };
w('d1', 'migrations', 'apply', 'motive', '--remote'); w('deploy');
