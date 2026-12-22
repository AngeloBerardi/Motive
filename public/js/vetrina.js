// Vetrina: «quanti siete?» tiene solo i casi adatti, e le copertine si muovono un poco.
import { $, $$ } from './base.js';
import { anima } from './vivo.js';
const carte = $$('.copertina'), quanti = $('.quanti');
if (quanti) {
  quanti.hidden = false;
  quanti.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const [da, a] = b.dataset.q.split('-').map(Number); let n = 0;
    for (const x of $$('button', quanti)) x.setAttribute('aria-pressed', x === b);
    for (const k of carte) { const [min, max] = k.dataset.g.split('-').map(Number); k.hidden = !!da && (max < da || min > a); if (!k.hidden) n++; }
    $('output', quanti).textContent = da ? `${n} ${n === 1 ? 'caso' : 'casi'} per voi` : '';
  });
}
// L'effetto parte solo quando la copertina si vede
const guarda = new IntersectionObserver(v => { for (const x of v) if (x.isIntersecting) { guarda.unobserve(x.target); anima(x.target, { effetto: x.target.dataset.effetto }); } }, { threshold: .35 });
for (const n of $$('[data-effetto]')) guarda.observe(n);
