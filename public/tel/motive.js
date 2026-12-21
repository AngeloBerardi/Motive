/* Collega il telefono alla serata: round e PIN dal server, prove mandate alla bacheca della famiglia. */
(function () {
  const G = document.body.dataset.gettone, di = document.body.dataset.tel, K = 'motive.tel.' + G.slice(0, 12), { $, h, esc, S, F } = SYS;
  const via = async (a, dati) => { const r = await fetch(`/api/t/${G}/${a}`, dati && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati) }); const j = await r.json(); if (!r.ok) throw Object.assign(new Error(j.errore), { stato: r.status }); return j; };
  let st, prima, acceso = false;
  function fermo(ic, t, p) { let e = $('.fermo'); if (!e) { e = h('<div class="fermo"></div>'); document.body.append(e); } e.innerHTML = `<span class="sym">${ic}</span><b>${t}</b><p>${p}</p>`; }
  async function prepara() {
    const d = await via('dati');
    if (!st.foto) d.foto = d.foto.filter(f => f.id !== 'x-gruppo');
    TEL.def(di, d); S.inizio[S.round] = S.inizio[S.round] || Date.now();
    $('.fermo')?.remove(); acceso = true; SYS.avvio();
    if (S.round < st.round) SYS.impostaRound(st.round);
    const aspetta = setInterval(() => { if (!S.sbloccato) return; clearInterval(aspetta); if (S.viste.dritta) return; S.viste.dritta = 1; SYS.save(); setTimeout(() => SYS.toast('Tieni premuto un messaggio o una foto per mandarlo in bacheca'), 900); }, 800);
  }
  // Il campanello avvisa quando cambia qualcosa; se manca, si torna a chiedere ogni cinque secondi
  let orologio, suona = false, prove = 0;
  (function ascolta() { let w; try { w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/campanello/t/${document.body.dataset.gettone}`); } catch { return; } const b = setInterval(() => w.readyState === 1 && w.send('ping'), 30000); w.onopen = () => { suona = true; prove = 0; }; w.onmessage = e => { if (e.data === 'nuovo') giro(); }; w.onclose = () => { suona = false; clearInterval(b); if (prove < 8) setTimeout(ascolta, Math.min(60000, 2000 * 2 ** prove++)); }; })();
  async function giro() {
    clearTimeout(orologio);
    try {
      st = await via('stato'); $('.rete')?.remove();
      if (st.round < S.round || (!st.round && acceso)) { localStorage.removeItem(K); if (acceso) return location.reload(); }
      if (!st.round) fermo('lock', `Telefono di ${esc(st.nome)}`, `Va ai ${esc(st.a)}. Si accende da solo quando comincia il primo round.`);
      else if (!acceso) await prepara();
      else if (st.round > S.round) { SYS.save(); return location.reload(); } else if (st.foto !== prima) { SYS.save(); return location.reload(); }
      prima = st.foto;
    } catch (e) {
      if (e.stato === 404 || e.stato === 410) return fermo('block', 'Telefono non disponibile', esc(e.message));
      if (!acceso) fermo('wifi_off', 'Nessuna connessione', 'Riprovo tra qualche secondo.'); else if (!$('.rete')) $('#device').append(h('<div class="rete">Connessione assente. Le app funzionano, la bacheca no.</div>'));
    }
    clearTimeout(orologio); orologio = setTimeout(giro, suona ? 60000 : 5000);
  }
  /* ---------- pressione lunga: manda alla bacheca ---------- */
  const pulito = e => { const c = e.cloneNode(true); c.querySelectorAll('.sym,.tm,.who,.fwd,button,.r').forEach(x => x.remove()); return c.innerText?.trim() || c.textContent.replace(/\s+/g, ' ').trim(); };
  function cosa(t) {
    const app = t.closest('.appwin'); if (!app) return null;
    const v = t.closest('.viewer:not(.vplayer)'); if (v || t.closest('.vplayer')) { const w = v || t.closest('.vplayer'), id = $('.ph img', w)?.dataset.foto, f = id && SYS.D.foto.find(x => x.id === id); return { titolo: f?.didascalia || (f?.p?.titolo || f?.p?.testata || f?.p?.negozio) || (f ? 'Foto' : 'Video dei calici'), testo: f ? `Foto del ${F.completa(f._t)}${f.p?.testo ? '\n' + f.p.testo : ''}` : 'Video nel telefono', foto: id && FOTO.vera(id) ? id : '' }; }
    const s = app.lastElementChild.closest('.scr') || [...app.querySelectorAll('.scr')].pop(), dove = ($('.tb .t', s)?.childNodes[0]?.textContent || '').trim();
    const b = t.closest('.bub'); if (b) { const gi = (() => { let x = b; while ((x = x.previousElementSibling)) if (x.matches('.dayp')) return x.textContent; return ''; })(), io = b.matches('.out'), f = $('[data-f]', b)?.dataset.f; return { titolo: `Messaggio con ${dove}`, testo: `${io ? SYS.D.proprietario.breve : $('.who', b)?.textContent || dove}: ${pulito(b) || 'foto'}\n${gi} ${($('.tm', b)?.textContent.match(/\d\d:\d\d/) || [''])[0]}`.trim(), foto: f && FOTO.vera(f) ? f : '' }; }
    const n = t.closest('.noteview,.mailview'); if (n) return { titolo: ($('h2', n)?.textContent || dove || 'Nota').trim(), testo: pulito(n).slice(0, 700), foto: '' };
    const r = t.closest('.row[data-k],.it[data-k],.evrow,.body .row:not([data-c])'); if (r) return { titolo: `Da ${dove || 'telefono'}`, testo: r.innerText.replace(/\n+/g, ' · ').trim().slice(0, 500), foto: '' };
    return null;
  }
  function manda(x) {
    if (!x || $('.manda')) return; navigator.vibrate?.(25);
    const e = h(`<div class="manda"><form><h3>Manda alla bacheca</h3><blockquote>${esc(x.testo || x.titolo)}</blockquote><label>Titolo<input name="titolo" maxlength="120" value="${esc(x.titolo)}"></label><label>Perché è importante? (facoltativo)<textarea name="nota" rows="2" maxlength="200"></textarea></label><div><button type="button" data-x>Annulla</button><button type="submit">Manda</button></div></form></div>`);
    $('[data-x]', e).onclick = () => e.remove(); e.onclick = y => { if (y.target === e) e.remove(); };
    $('form', e).onsubmit = async y => { y.preventDefault(); const f = new FormData(y.target), b = $('[type=submit]', e); b.disabled = true; try { await via('bacheca', { tipo: 'prova', titolo: f.get('titolo'), testo: [x.testo, f.get('nota')].filter(Boolean).join('\n\n'), foto: x.foto }); e.remove(); SYS.toast('È nella bacheca della famiglia'); } catch (z) { b.disabled = false; SYS.toast(z.message || 'Nessuna connessione'); } };
    $('#device').append(e);
  }
  let tl, x0, y0;
  const molla = () => clearTimeout(tl);
  document.addEventListener('pointerdown', e => { molla(); if (e.target.closest('.manda')) return; x0 = e.clientX; y0 = e.clientY; const t = e.target; tl = setTimeout(() => { const c = cosa(t); if (!c) return; const z = ev => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', z, { capture: true, once: true }); addEventListener('pointerup', () => setTimeout(() => removeEventListener('click', z, true), 80), { once: true, capture: true }); manda(c); }, 550); }, true);
  document.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 9) molla(); }, true);
  ['pointerup', 'pointercancel'].forEach(v => document.addEventListener(v, molla, true));
  document.addEventListener('contextmenu', e => { if (e.target.closest('#device')) e.preventDefault(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-bacheca]'); if (b) { const v = b.closest('.appwin').querySelector('.viewer'); $('.scrim')?.click(); manda(cosa($('.ph', v) || v)); } }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); }); navigator.wakeLock?.request('screen').catch(() => {});
  giro();
})();
