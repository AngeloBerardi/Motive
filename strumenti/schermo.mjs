// Prepara lo schermo TV per i browser delle televisioni, spesso fermi a versioni vecchie: un solo file, sintassi abbassata.
import { build } from 'esbuild';
await build({ entryPoints: { 'js/co-schermo': 'public/js/co-tv.js', 'css/co-schermo': 'public/css/co.css' }, outdir: 'public', bundle: true, minify: true, target: ['chrome63'], format: 'esm', external: ['/font/*'], legalComments: 'inline', charset: 'utf8', logLevel: 'warning' });
