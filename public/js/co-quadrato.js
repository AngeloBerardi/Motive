// Il codice completato a penna sul foglio porta qui: si torna alla partita aperta su questo telefono.
const x = document.body.dataset.gettone; let g = null; try { g = localStorage.getItem('camera-oscura'); } catch { /* memoria non disponibile */ }
if (g && /^[a-z0-9]{20,40}$/.test(g)) location.replace(`/co/t/${g}#x=${encodeURIComponent(x)}`);
else document.getElementById('app').innerHTML = '<div class="vuoto-tel"><h1>Quadrato aperto</h1><p>Questo telefono non è collegato alla partita. Inquadralo con il telefono che state usando come telecomando.</p></div>';
