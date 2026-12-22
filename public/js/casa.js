// La home che risponde: quanti siete e quanto tempo avete decidono quale caso va in scena.
import { $, $$ } from './base.js';
import { anima } from './vivo.js';
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, risparmio = navigator.connection?.saveData;
const scelta = $('.scelta');
if (scelta) {
  const schede = $$('.risposta article'), n = $('#n'), nota = $('.nota-scelta'), fondi = $$('.fondale-caso'), righe = $('.righe');
  let ora = schede[0].dataset.id, giro = null;
  const tempo = () => +$('.tempo input:checked').value;
  const adatti = () => schede.filter(s => +n.value >= +s.dataset.min && +n.value <= +s.dataset.max);
  function mostra(id) {
    ora = id; for (const s of schede) s.hidden = s.dataset.id !== id;
    scelta.style.setProperty('--tono', schede.find(s => s.dataset.id === id).dataset.colore);
    for (const f of fondi) { const su = f.dataset.id === id; f.classList.toggle('su', su); if (su && !f.dataset.vivo && !calmo) { f.dataset.vivo = 1; anima(f, { effetto: f.dataset.effetto, video: risparmio ? '' : f.dataset.video }); } const v = $('video', f); if (v) su ? v.play().catch(() => {}) : v.pause(); }
    for (const b of $$('.scorta button')) { const s = schede.find(x => x.dataset.id === b.dataset.id); b.setAttribute('aria-pressed', b.dataset.id === id); b.classList.toggle('no', !adatti().includes(s)); if (b.dataset.id === id) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.clientWidth / 2 + b.clientWidth / 2, behavior: 'smooth' }); }
  }
  function conta() {
    $('#n-scritto').textContent = n.value; n.style.setProperty('--p', (n.value - 2) / 28);
    righe.style.setProperty('--n', n.value); for (const l of $$('li', righe)) l.classList.toggle('no', +n.value < +l.dataset.min || +n.value > +l.dataset.max);
  }
  // Prima chi va bene per numero e tempo; se il tempo non torna, il più vicino, e lo si dice
  function scegli(preferito) {
    conta(); const t = tempo(), v = adatti(), giusti = t ? v.filter(s => Math.abs(+s.dataset.minuti - t) <= 5) : v;
    const lista = giusti.length ? giusti : [...v].sort((a, b) => Math.abs(a.dataset.minuti - t) - Math.abs(b.dataset.minuti - t));
    const s = lista.find(x => x.dataset.id === preferito) || lista[0]; if (!s) { nota.textContent = 'Per questo numero non c’è ancora un caso.'; return; }
    mostra(s.dataset.id);
    nota.textContent = t && !giusti.length ? `In ${n.value} non c’è un caso di quella durata: questo è il più vicino.` : lista.length > 1 ? `In ${n.value} potete scegliere fra ${lista.length} casi.` : '';
  }
  const ferma = () => { clearInterval(giro); giro = null; };
  $('.domande').hidden = false;
  n.addEventListener('input', () => { ferma(); scegli(ora); });
  $('.domande').addEventListener('click', e => { const b = e.target.closest('[data-passo]'); if (!b) return; ferma(); n.value = +n.value + +b.dataset.passo; scegli(ora); });
  $('.tempo').addEventListener('change', () => { ferma(); scegli(ora); });
  $('.scorta').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ferma(); const s = schede.find(x => x.dataset.id === b.dataset.id); if (!adatti().includes(s)) n.value = Math.min(+s.dataset.max, Math.max(+s.dataset.min, +n.value)); $('.tempo input').checked = true; scegli(b.dataset.id); });
  scelta.addEventListener('focusin', ferma);
  conta(); mostra(ora);
  if (!calmo) giro = setInterval(() => { if (document.hidden || scrollY > innerHeight / 2) return; const i = (schede.findIndex(s => s.dataset.id === ora) + 1) % schede.length, s = schede[i]; n.value = s.dataset.min; conta(); mostra(s.dataset.id); nota.textContent = ''; }, 6500);
}

/* La serata raccontata: il passo al centro dello schermo comanda la scena. Se nessuno scorre, va avanti da sola */
for (const storia of $$('.storia')) {
  const passi = $$('.passi-storia li', storia), quadri = $$('.quadro', storia);
  const metti = i => { passi.forEach((p, k) => p.classList.toggle('su', k === i)); quadri.forEach((q, k) => q.classList.toggle('su', k === i)); };
  const occhio = new IntersectionObserver(v => { for (const x of v) if (x.isIntersecting) metti(passi.indexOf(x.target)); }, { rootMargin: matchMedia('(max-width:820px)').matches ? '-60% 0px -30% 0px' : '-48% 0px -48% 0px' });
  passi.forEach((p, i) => { occhio.observe(p); p.addEventListener('click', () => metti(i)); });
}
const linguette = $$('[role=tab]');
if (linguette.length) {
  const apri = b => { for (const t of linguette) { const su = t === b; t.setAttribute('aria-selected', su); t.tabIndex = su ? 0 : -1; $('#' + t.getAttribute('aria-controls')).classList.toggle('altro-pannello', !su); } };
  apri(linguette[0]);
  linguette.forEach((b, i) => { b.addEventListener('click', () => apri(b)); b.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { const t = linguette[(i + k + linguette.length) % linguette.length]; apri(t); t.focus(); } }); });
}
/* Le righe dei casi si disegnano quando arrivano in vista */
const righello = $('.righello'); if (righello) new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { righello.classList.add('vista'); o.disconnect(); } }, { threshold: .2 }).observe(righello);
