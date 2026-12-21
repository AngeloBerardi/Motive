// La password non lascia mai il browser: inviamo una chiave derivata (PBKDF2-SHA256, 310.000 giri).
const te = new TextEncoder();
async function deriva(password, email) {
  const k = await crypto.subtle.importKey('raw', te.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('motive:' + email.trim().toLowerCase()), iterations: 310000 }, k, 256);
  return btoa(String.fromCharCode(...new Uint8Array(b)));
}
for (const f of document.querySelectorAll('[data-chiavi]')) f.addEventListener('submit', async e => {
  e.preventDefault(); if (f.dataset.invio) return; f.dataset.invio = 1;
  const t = e.submitter || f.querySelector('button'), v = t.textContent; t.disabled = true; t.textContent = 'Un momento…';
  try {
    const email = (f.querySelector('[data-email]') || f.querySelector('[name=email]')).value;
    for (const i of f.querySelectorAll('[data-password]')) { const h = document.createElement('input'); h.type = 'hidden'; h.name = i.dataset.password; h.value = await deriva(i.value, email); f.append(h); }
    f.submit();
  } catch { t.disabled = false; t.textContent = v; delete f.dataset.invio; alert('Il browser non riesce a proteggere la password. Aggiornalo o provane un altro.'); }
});
