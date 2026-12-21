document.addEventListener('submit', e => { const m = e.target.dataset.conferma; if (m && !confirm(m)) e.preventDefault(); });
document.addEventListener('click', async e => {
  const s = e.target.closest('[data-stampa]'); if (s) return print();
  document.querySelectorAll('details.altro[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
});
if (location.search.includes('ok=')) { const u = new URL(location); u.searchParams.delete('ok'); u.searchParams.delete('link'); history.replaceState(null, '', u); }
