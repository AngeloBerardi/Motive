// L'obiettivo del corvo: mostra gli appunti nascosti sotto la lettera.
for (const l of document.querySelectorAll('[data-lente]')) {
  let mossa = false;
  const metti = (x, y) => { l.style.setProperty('--lx', x + 'px'); l.style.setProperty('--ly', y + 'px'); };
  const da = e => { const r = l.getBoundingClientRect(); mossa = true; metti(e.clientX - r.left, e.clientY - r.top); };
  l.addEventListener('pointermove', da); l.addEventListener('pointerdown', da);
  const tappe = () => [...l.querySelectorAll('.nota')].map(n => [n.offsetLeft + n.offsetWidth / 2, n.offsetTop + n.offsetHeight / 2]);
  document.fonts.ready.then(() => {
    metti(...tappe()[0]); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now(); (function giro(t) {
      if (mossa || !l.isConnected) return; const P = tappe(), k = Math.max(0, t - t0) / 3200, i = Math.floor(k), f = Math.max(0, (k - i - .55) / .45), e = f * f * (3 - 2 * f), a = P[i % P.length], b = P[(i + 1) % P.length];
      metti(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e); if (k < P.length * 2) requestAnimationFrame(giro);
    })(t0);
  });
}
