document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copia]'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copia); } catch { const t = document.createElement('textarea'); t.value = b.dataset.copia; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  const v = b.textContent; b.textContent = 'Copiato'; setTimeout(() => { b.textContent = v; }, 1600);
});
