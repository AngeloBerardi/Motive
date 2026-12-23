// Il filtro dell'elenco: quanti siete e quanto tempo avete. I casi che non vanno bene si spengono, non spariscono.
import { $, $$ } from './base.js';
import { anima } from './vivo.js';
const f = $('.filtro'), n = $('#quanti'), voce = $('output', f), stato = $('[role=status]', f), casi = $$('.stile li');
f.hidden = false;
function filtra() {
  const q = +n.value, t = +f.elements.tempo.value; let buoni = 0;
  voce.textContent = q < 2 ? 'tanti o pochi' : q === 30 ? '30' : q;
  for (const c of casi) { const d = c.dataset, ok = (q < 2 || (q >= +d.min && q <= +d.max)) && +d.minuti <= t; c.classList.toggle('no', !ok); buoni += ok; }
  for (const s of $$('.stile')) s.classList.toggle('no', !$('li:not(.no)', s));
  stato.textContent = q < 2 && t > 900 ? '' : buoni ? (buoni === 1 ? 'Un caso fa per voi.' : `${buoni} casi fanno per voi.`) : 'Così è difficile. Provate con un po’ più di tempo.';
  n.style.setProperty('--p', (q - 1) / 29);
}
f.addEventListener('input', filtra); f.addEventListener('submit', e => e.preventDefault()); filtra();
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { const risparmio = navigator.connection?.saveData, occhio = new IntersectionObserver(v => { for (const x of v) { const f = x.target, video = $('video', f);
  if (x.isIntersecting) { if (!f.dataset.vivo) { f.dataset.vivo = 1; anima(f, { effetto: f.dataset.effetto, video: risparmio ? '' : f.dataset.video }); } else video?.play().catch(() => {}); } else video?.pause(); } }, { threshold: .25 });
  for (const f of $$('.fondo-caso')) occhio.observe(f); }
