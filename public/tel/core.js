/* Motore del telefono: stato, orologio della storia, round, visibilità dei contenuti, ricerca, notifiche, UI di sistema. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const sym = (n, f) => `<span class="sym${f ? ' f' : ''}">${n}</span>`;

  /* ---------- stato persistente ---------- */
  const KEY = 'motive.tel.' + document.body.dataset.gettone.slice(0, 12);
  const DEF = { tel: document.body.dataset.tel, round: 1, inizio: {}, letti: {}, opz: { appuntoPatto: true, videoDoppio: true }, viste: {}, ultimoTick: null, sbloccato: false };
  let S;
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); S.opz = Object.assign({}, DEF.opz, S.opz); } catch (e) { S = { ...DEF }; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

  /* ---------- tempo della storia ---------- */
  const ROUND_ORA = { 1: '2026-12-19 16:15', 2: '2026-12-19 17:30', 3: '2026-12-19 18:45' };
  const ROUND_FINE = { 1: '2026-12-19 17:29', 2: '2026-12-19 18:44', 3: '2026-12-19 19:59' };
  const P = s => { const [d, t = '00:00'] = s.split(' '); const [y, m, g] = d.split('-').map(Number); const [hh, mm] = t.split(':').map(Number); return new Date(y, m - 1, g, hh, mm); };
  function ora() {
    const base = P(ROUND_ORA[S.round]);
    const st = S.inizio[S.round] || Date.now();
    const t = new Date(base.getTime() + (Date.now() - st));
    const fine = P(ROUND_FINE[S.round]);
    return t > fine ? fine : t;
  }
  const GG = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'], GGL = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const MM = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'], MML = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  const p2 = n => String(n).padStart(2, '0');
  const F = {
    hm: d => `${p2(d.getHours())}:${p2(d.getMinutes())}`,
    breve(d) { // stile elenco chat/mail: ora se oggi, "ieri", giorno settimana, data
      const n = ora(), g0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), diff = (g0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5;
      if (diff <= 0) return F.hm(d); if (diff === 1) return 'Ieri'; if (diff < 7) return GGL[d.getDay()][0].toUpperCase() + GGL[d.getDay()].slice(1);
      return d.getFullYear() === n.getFullYear() ? `${d.getDate()} ${MM[d.getMonth()]}` : `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`;
    },
    giorno(d) { const n = ora(), g0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()), diff = Math.round((g0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
      if (diff === 0) return 'Oggi'; if (diff === 1) return 'Ieri'; return `${d.getDate()} ${MML[d.getMonth()]} ${d.getFullYear()}`; },
    data: d => `${GG[d.getDay()]} ${d.getDate()} ${MM[d.getMonth()]}`,
    lunga: d => `${GGL[d.getDay()]} ${d.getDate()} ${MML[d.getMonth()]} ${d.getFullYear()}`,
    completa: d => `${d.getDate()} ${MM[d.getMonth()]} ${d.getFullYear()}, ${F.hm(d)}`,
  };

  /* ---------- dati del telefono e visibilità ---------- */
  const TEL = window.TEL = { dati: {}, def(id, d) { this.dati[id] = d; } };
  let D = null; // telefono attivo
  // un elemento si vede se il suo round è sbloccato e la sua ora è già passata
  function vis(it) {
    if (!it) return false;
    if ((it.round || 1) > S.round) return false;
    if (it.opz && !S.opz[it.opz]) return false;
    if (it._t && it._t > ora()) return false;
    return true;
  }
  function prepara(d) {
    const T = s => s ? P(s) : null;
    const msgs = (arr, base) => arr.map((m, i) => { const o = Object.assign({ t: m[0], da: m[1], testo: m[2] || '' }, m[3] || {}); o._t = T(o.t); o._k = base + ':' + i; return o; });
    (d.chat || []).forEach(c => { c.msg = msgs(c.msg, 'c:' + c.id); });
    (d.sms || []).forEach(c => { c.msg = msgs(c.msg, 's:' + c.id); });
    if (d.segnale) { d.segnale.msg = msgs(d.segnale.msg, 'sg').map(m => Object.assign(m, { round: Math.max(m.round || 1, d.segnale.round || 2) })); }
    const lst = (arr, pre, map) => (arr || []).map((x, i) => { const o = map ? map(x) : x; o._t = T(o.t); o._k = o._k || pre + ':' + (o.id || i); return o; });
    d.chiamate = lst(d.chiamate, 'k', x => Array.isArray(x) ? Object.assign({ t: x[0], con: x[1], tipo: x[2], dur: x[3] }, x[4] || {}) : x);
    d.mail = lst(d.mail, 'm'); d.mail.forEach(m => { m.da = m.da || { nome: d.proprietario.nome, mail: d.proprietario.mail }; }); d.note = lst(d.note, 'n'); d.foto = lst(d.foto, 'f'); d.eventi = lst(d.eventi, 'e');
    d.registratore = lst(d.registratore, 'v'); d.file = lst(d.file, 'fl'); d.avvisi = lst(d.avvisi, 'a');
    if (d.mappe) d.mappe.cronologia = lst(d.mappe.cronologia, 'mp', x => Array.isArray(x) ? Object.assign({ t: x[0], luogo: x[1], ind: x[2], dur: x[3] }, x[4] || {}) : x);
    if (d.web) { d.web.cronologia = lst(d.web.cronologia, 'w', x => Array.isArray(x) ? Object.assign({ t: x[0], titolo: x[1], url: x[2] }, x[3] || {}) : x); d.web.ricerche = lst(d.web.ricerche, 'q', x => Array.isArray(x) ? Object.assign({ t: x[0], q: x[1] }, x[2] || {}) : x); }
    if (d.banca) d.banca.mov = lst(d.banca.mov, 'b', x => Array.isArray(x) ? Object.assign({ t: x[0], desc: x[1], imp: x[2], cat: x[3] }, x[4] || {}) : x);
    if (d.insta) { d.insta.post = lst(d.insta.post, 'ip'); d.insta.storie = lst(d.insta.storie, 'is'); (d.insta.dm || []).forEach(c => { c.msg = msgs(c.msg, 'id:' + c.id); }); d.insta.notifiche = lst(d.insta.notifiche, 'in'); }
    if (d.shop) d.shop.ordini = lst(d.shop.ordini, 'o');
    if (d.musica) d.musica.recenti = lst(d.musica.recenti, 'mu');
    if (d.casa) d.casa.registro = lst(d.casa.registro, 'h', x => Array.isArray(x) ? Object.assign({ t: x[0], testo: x[1] }, x[2] || {}) : x);
    if (d.salute) d.salute.giorni = lst(d.salute.giorni, 'hs');
    d.contatti.forEach(c => { c.nomeC = c.nome + (c.cognome ? ' ' + c.cognome : ''); });
    d._prep = true;
  }
  const contatto = id => D.contatti.find(c => c.id === id) || { id, nome: id, nomeC: id, col: '#777' };
  const nomeDi = id => id === 'me' ? 'Tu' : (contatto(id).nomeC);
  const COLORI = ['#c2185b', '#7b1fa2', '#3949ab', '#0288d1', '#00897b', '#689f38', '#f57c00', '#6d4c41', '#5e35b1', '#d81b60', '#00838f', '#ef6c00'];
  function colore(id) { const c = D.contatti.find(x => x.id === id); if (c && c.col) return c.col; let s = 0; for (const ch of String(id)) s += ch.charCodeAt(0); return COLORI[s % COLORI.length]; }
  function avatar(id, cls = '') {
    const c = contatto(id), n = (c.nome || '?').replace(/[^A-Za-zÀ-ÿ0-9]/g, '');
    if (c.foto) { const f = D.foto.find(x => x.id === c.foto) || { id: c.foto, tipo: 'luci', p: {} }; return `<div class="av ${cls}" style="background-image:url('${FOTO.src(f)}')"></div>`; }
    return `<div class="av ${cls}" style="background:${colore(id)}">${esc((n[0] || '?').toUpperCase())}</div>`;
  }

  // l'avatar del padrone del telefono (barra di ricerca, "Il mio profilo", storie, impostazioni)
  function avatarMio(cls = '', extra = '') {
    const id = S.tel, st = extra ? ';' + extra : '';
    return `<div class="av ${cls}" style="background:${D.tema.accC}${st}">${esc((D.proprietario.breve || '?')[0])}</div>`;
  }

  /* ---------- ricerca globale ---------- */
  // parole chiave: quelle fisse più quelle che si aggiungono col round (es. il video che diventa leggibile)
  function kwDi(it) { let k = it.kw || ''; if (it.kwR) for (const r in it.kwR) if (+r <= S.round) k += ' ' + it.kwR[r]; return k; }
  function indice() {
    const out = [], add = (app, k, titolo, sotto, testo, it, apri, ic) => out.push({ app, k, titolo, sotto, testo: norm(testo + ' ' + kwDi(it)), kw: norm(kwDi(it)), it, apri, ic });
    D.chat.forEach(c => c.msg.forEach((m, i) => add('wazzapp', m._k, chatNome(c), (m.da === 'me' ? 'Tu: ' : c.gruppo ? nomeDi(m.da).split(' ')[0] + ': ' : '') + (m.testo || (m.voce ? 'Messaggio vocale' : 'Foto')), [m.testo, m.voce && m.voce.tr, m.foto && fotoTesto(m.foto), chatNome(c), m.da !== 'me' ? nomeDi(m.da) : ''].join(' '), m, { app: 'wazzapp', chat: c.id, msg: i }, 'chat')));
    if (D.segnale) D.segnale.msg.forEach((m, i) => add('segnale', m._k, D.segnale.nome, (m.da === 'me' ? 'Tu: ' : '') + m.testo, m.testo + ' ' + D.segnale.nome, m, { app: 'segnale', msg: i }, 'lock'));
    D.sms.forEach(c => c.msg.forEach((m, i) => add('messaggi', m._k, nomeDi(c.id), m.testo, m.testo + ' ' + nomeDi(c.id), m, { app: 'messaggi', chat: c.id, msg: i }, 'sms')));
    D.mail.forEach(m => add('mail', m._k, m.ogg, m.da.nome + ' · ' + m.testo.slice(0, 60), [m.ogg, m.testo, m.da.nome, m.da.mail, (m.all || []).map(a => a.nome).join(' ')].join(' '), m, { app: 'mail', id: m.id }, 'mail'));
    D.note.forEach(n => add('note', n._k, n.titolo || n.testo.slice(0, 30), n.testo.slice(0, 70), n.titolo + ' ' + n.testo, n, { app: 'note', id: n.id }, 'note'));
    D.foto.forEach(f => add('foto', f._k, f.didascalia || 'Foto', (f.luogo || '') + ' · ' + F.completa(f._t), fotoTesto(f.id), f, { app: 'foto', id: f.id }, 'foto'));
    D.eventi.forEach(e => add('calendario', e._k, e.titolo, F.completa(e._t) + (e.luogo ? ' · ' + e.luogo : ''), [e.titolo, e.luogo, e.note].join(' '), e, { app: 'calendario', id: e._k }, 'event'));
    D.chiamate.forEach(c => add('telefono', c._k, nomeDi(c.con), ({ in: 'Chiamata ricevuta', out: 'Chiamata effettuata', persa: 'Chiamata persa' })[c.tipo] + ' · ' + F.completa(c._t), nomeDi(c.con) + ' ' + (c.tr || ''), c, { app: 'telefono' }, 'call'));
    D.registratore.forEach(v => add('registratore', v._k, v.titolo, F.completa(v._t) + ' · ' + v.dur, v.titolo + ' ' + v.tr, v, { app: 'registratore', id: v._k }, 'mic'));
    D.file.forEach(f => add('file', f._k, f.nome, f.desc || '', f.nome + ' ' + (f.testo || ''), f, { app: 'file', id: f._k }, 'draft'));
    if (D.mappe) D.mappe.cronologia.forEach(m => add('mappe', m._k, m.luogo, F.completa(m._t), m.luogo + ' ' + m.ind + ' ' + (m.nota || ''), m, { app: 'mappe', id: m._k }, 'location_on'));
    if (D.mappe) (D.mappe.salvati || []).forEach((s, i) => { s._k = s._k || 'ms:' + i; add('mappe', s._k, s.nome, s.ind, s.nome + ' ' + s.ind + ' ' + (s.nota || ''), s, { app: 'mappe' }, 'bookmark'); });
    if (D.web) { D.web.cronologia.forEach(w => add('browser', w._k, w.titolo, w.url, w.titolo + ' ' + w.url, w, { app: 'browser', id: w._k }, 'public')); D.web.ricerche.forEach(w => add('browser', w._k, w.q, 'Ricerca · ' + F.completa(w._t), w.q, w, { app: 'browser' }, 'search')); }
    if (D.banca) D.banca.mov.forEach(b => add('banca', b._k, b.desc, F.completa(b._t) + ' · ' + euro(b.imp), b.desc + ' ' + (b.nota || ''), b, { app: 'banca', id: b._k }, 'payments'));
    if (D.insta) { D.insta.post.forEach(p => add('insta', p._k, 'Post di ' + D.insta.utente, p.testo, p.testo + ' ' + (p.commenti || []).map(c => c.join(' ')).join(' ') + ' ' + fotoTesto(p.foto), p, { app: 'insta', post: p._k }, 'photo_camera'));
      D.insta.storie.forEach(p => add('insta', p._k, 'Storia', p.testo || '', (p.testo || '') + ' ' + (p.viste || []).join(' ') + ' ' + fotoTesto(p.foto), p, { app: 'insta', storia: p._k }, 'motion_photos_on'));
      (D.insta.dm || []).forEach(c => c.msg.forEach((m, i) => add('insta', m._k, 'Direct · ' + c.nome, m.testo, m.testo + ' ' + c.nome, m, { app: 'insta', dm: c.id }, 'send'))); }
    if (D.shop) D.shop.ordini.forEach(o => add('shop', o._k, o.articolo, 'Ordine · ' + F.completa(o._t), o.articolo + ' ' + (o.nota || ''), o, { app: 'shop' }, 'shopping_bag'));
    if (D.casa) D.casa.registro.forEach(r => add('casa', r._k, r.testo, F.completa(r._t), r.testo, r, { app: 'casa' }, 'home'));
    return out;
  }
  function fotoTesto(id) { const f = D.foto.find(x => x.id === id); if (!f) return ''; const p = f.p || {}; return [f.didascalia, f.luogo, kwDi(f), p.testo, p.titolo, p.negozio, (p.righe || []).join ? (p.righe || []).map(r => Array.isArray(r) ? r.join(' ') : r).join(' ') : '', (p.lato1 || []).join(' '), (p.lato2 || []).join(' '), (p.nomi || []).join(' '), p.nota1, p.nota2, p.insegna, p.scritta].filter(Boolean).join(' '); }
  function cerca(q, max) {
    const parole = norm(q).split(/\s+/).filter(w => w.length > 1);
    if (!parole.length) return [];
    const out = [];
    for (const e of indice()) {
      if (!vis(e.it)) continue;
      let sc = 0; for (const w of parole) { const re = new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); if (re.test(e.testo)) sc += 3; else if (e.testo.includes(w)) sc += 1; else { sc = -1; break; } if (e.kw && re.test(e.kw)) sc += 6; }
      if (sc > 0) out.push(Object.assign({ sc }, e));
    }
    // il contorno (rumore) viene sempre dopo gli indizi veri
    out.sort((a, b) => (a.it.rumore || 0) - (b.it.rumore || 0) || b.sc - a.sc || (b.it._t || 0) - (a.it._t || 0));
    return max ? out.slice(0, max) : out;
  }

  /* ---------- notifiche ---------- */
  let notifiche = []; // {id, app, titolo, testo, t, apri}
  function notificaDa(e) { return e; }
  function raccogliNotifiche(da, a, live) {
    const nuove = [], morte = D.proprietario.morte ? P(D.proprietario.morte) : null;
    const inRange = it => it._t && it._t > da && it._t <= a && vis(it);
    D.chat.forEach(c => c.msg.forEach((m, i) => { if (m.da !== 'me' && inRange(m) && !c.muta && (!morte || m._t > morte)) nuove.push({ id: m._k, app: 'wazzapp', titolo: c.gruppo ? chatNome(c) : nomeDi(m.da), testo: (c.gruppo ? nomeDi(m.da).split(' ')[0] + ': ' : '') + (m.testo || (m.voce ? '🎤 Messaggio vocale (' + m.voce.dur + ')' : '📷 Foto')), t: m._t, apri: { app: 'wazzapp', chat: c.id }, chiave: 'c:' + c.id }); }));
    D.sms.forEach(c => c.msg.forEach(m => { if (m.da !== 'me' && inRange(m) && (!morte || m._t > morte)) nuove.push({ id: m._k, app: 'messaggi', titolo: nomeDi(c.id), testo: m.testo, t: m._t, apri: { app: 'messaggi', chat: c.id } }); }));
    D.chiamate.forEach(c => { if (c.tipo === 'persa' && inRange(c)) nuove.push({ id: c._k, app: 'telefono', titolo: 'Chiamata persa', testo: nomeDi(c.con), t: c._t, apri: { app: 'telefono' } }); });
    D.mail.forEach(m => { if (m.cartella === 'inbox' && inRange(m) && (!morte || m._t > morte)) nuove.push({ id: m._k, app: 'mail', titolo: m.da.nome, testo: m.ogg, t: m._t, apri: { app: 'mail', id: m.id } }); });
    D.eventi.forEach(e => { if (e.avviso && inRange(e)) nuove.push({ id: e._k, app: 'calendario', titolo: e.titolo, testo: F.hm(e._t) + (e.luogo ? ' · ' + e.luogo : ''), t: e._t, apri: { app: 'calendario', id: e._k } }); });
    D.avvisi.forEach(e => { if (!e.round && inRange(e)) nuove.push({ id: e._k, app: e.app, titolo: e.titolo, testo: e.testo, t: e._t, apri: e.apri || { app: e.app } }); });
    if (D.insta) D.insta.notifiche.forEach(e => { if (inRange(e)) nuove.push({ id: e._k, app: 'insta', titolo: 'Istanti', testo: e.testo, t: e._t, apri: { app: 'insta' } }); });
    return nuove;
  }
  // elementi sbloccati dal round anche se datati nel passato: una notifica "riepilogo" per app
  function notificheRound(r) {
    const per = {};
    const add = (app, it) => { if ((it.round || 1) === r && it._t <= ora()) per[app] = (per[app] || 0) + 1; };
    D.chat.forEach(c => c.msg.forEach(m => add('wazzapp', m))); if (D.segnale) D.segnale.msg.forEach(m => add('segnale', m)); D.sms.forEach(c => c.msg.forEach(m => add('messaggi', m)));
    D.mail.forEach(m => add('mail', m)); D.note.forEach(m => add('note', m)); D.foto.forEach(m => add('foto', m)); D.registratore.forEach(m => add('registratore', m));
    D.eventi.forEach(m => add('calendario', m)); D.file.forEach(m => add('file', m));
    const T = { segnale: ['Riserbo', 'messaggi da leggere'], wazzapp: ['Backup delle chat ripristinato', 'nuovi messaggi recuperati'], messaggi: ['Messaggi sincronizzati', 'nuovi messaggi'], mail: ['Sincronizzazione completata', 'nuove email scaricate'], note: ['Note sincronizzate', 'note ripristinate dal backup'], foto: ['Backup completato', 'elementi ripristinati dalla Cartella protetta'], registratore: ['Registrazioni', 'registrazioni recuperate'], calendario: ['Calendario sincronizzato', 'eventi aggiornati'], file: ['Download', 'file recuperati'] };
    const proprie = D.avvisi.filter(a => a.round === r).map(a => ({ id: a._k, app: a.app, titolo: a.titolo, testo: a.testo, t: ora(), apri: a.apri || { app: a.app } }));
    return [...proprie, ...Object.entries(per).map(([app, n]) => ({ id: 'r' + r + app, app, titolo: T[app][0], testo: n + ' ' + T[app][1], t: ora(), apri: { app } }))];
  }

  /* ---------- app: registro e icone ---------- */
  const APPS = window.APPS = {};
  const ICONE = {
    telefono: `<div class="ico" style="background:#1d4ed8;color:#fff">${sym('call', 1)}</div>`,
    messaggi: `<div class="ico" style="background:#0369a1;color:#e0f2fe">${sym('chat', 1)}</div>`,
    wazzapp: `<div class="ico" style="background:#0f766e;color:#d5fff6">${sym('chat_bubble', 1)}</div>`,
    browser: `<div class="ico" style="background:#334155;color:#dbeafe">${sym('public', 1)}</div>`,
    fotocamera: `<div class="ico" style="background:#3c4043;color:#e8eaed">${sym('photo_camera', 1)}</div>`,
    foto: `<div class="ico" style="background:#7c2d4a;color:#ffe1ea">${sym('photo_library', 1)}</div>`,
    mail: `<div class="ico" style="background:#9a3412;color:#ffedd5">${sym('mail', 1)}</div>`,
    calendario: `<div class="ico" style="background:#fff;color:#1a73e8;font-weight:700;font-size:22px">19</div>`,
    mappe: `<div class="ico" style="background:#3f6212;color:#ecfccb">${sym('location_on', 1)}</div>`,
    note: `<div class="ico" style="background:#a16207;color:#fef9c3">${sym('edit_note', 1)}</div>`,
    orologio: `<div class="ico" style="background:#174ea6;color:#d2e3fc">${sym('schedule')}</div>`,
    meteo: `<div class="ico" style="background:linear-gradient(#4f7ccf,#8fb3e8);color:#fff">${sym('partly_cloudy_night', 1)}</div>`,
    contatti: `<div class="ico" style="background:#d3e3fd;color:#0842a0">${sym('person', 1)}</div>`,
    impostazioni: `<div class="ico" style="background:#c4c7c5;color:#1f1f1f">${sym('settings', 1)}</div>`,
    calcolatrice: `<div class="ico" style="background:#a8c7fa;color:#062e6f">${sym('calculate', 1)}</div>`,
    file: `<div class="ico" style="background:#d3e3fd;color:#0b57d0">${sym('folder', 1)}</div>`,
    insta: `<div class="ico" style="background:#6d28d9;color:#ede9fe">${sym('auto_mode', 1)}</div>`,
    musica: `<div class="ico" style="background:#155e75;color:#cffafe">${sym('graphic_eq', 1)}</div>`,
    shop: `<div class="ico" style="background:#44403c;color:#fde68a">${sym('shopping_cart', 1)}</div>`,
    banca: `<div class="ico" style="background:linear-gradient(135deg,#0f4c81,#1d7a8c);color:#fff">${sym('account_balance', 1)}</div>`,
    casa: `<div class="ico" style="background:#1e3a5f;color:#dbeafe">${sym('home', 1)}</div>`,
    salute: `<div class="ico" style="background:#9f1239;color:#ffe4e6">${sym('favorite', 1)}</div>`,
    registratore: `<div class="ico" style="background:#ffdad6;color:#b3261e">${sym('mic', 1)}</div>`,
    segnale: `<div class="ico" style="background:#312e81;color:#e0e7ff">${sym('lock', 1)}</div>`,
  };
  const NOMI = { telefono: 'Telefono', messaggi: 'Messaggi', wazzapp: 'Ciao', browser: 'Naviga', fotocamera: 'Fotocamera', foto: 'Foto', mail: 'Mail', calendario: 'Calendario', mappe: 'Mappe', note: 'Note', orologio: 'Orologio', meteo: 'Meteo', contatti: 'Contatti', impostazioni: 'Impostazioni', calcolatrice: 'Calcolatrice', file: 'File', insta: 'Istanti', musica: 'Ascolti', shop: 'Acquisti', banca: 'Banca Smart', casa: 'Casa', salute: 'Fit', registratore: 'Registratore', segnale: 'Riserbo' };
  const icona = (id, size) => (ICONE[id] || ICONE.impostazioni);
  function iconaPiccola(id) { return `<div class="ai" style="transform:scale(.62);transform-origin:0 0;width:58px;height:58px;margin:0 -22px -22px 0">${icona(id)}</div>`; }
  function badge(id) {
    if (id === 'wazzapp') return D.chat.reduce((n, c) => n + nonLetti(c), 0);
    if (id === 'messaggi') return D.sms.reduce((n, c) => n + nonLetti(c), 0);
    if (id === 'telefono') return D.chiamate.filter(c => c.tipo === 'persa' && vis(c) && !S.letti['k'] && D.proprietario.morte && c._t > P(D.proprietario.morte)).length;
    if (id === 'mail') return D.mail.filter(m => m.cartella === 'inbox' && vis(m) && !m.letta && !S.letti[m._k]).length;
    return 0;
  }
  function nonLetti(c) {
    const morte = D.proprietario.morte ? P(D.proprietario.morte) : null; const visti = S.letti[c.id] || 0;
    return c.msg.filter(m => m.da !== 'me' && vis(m) && ((morte && m._t > morte) || m.nonletto) && m._t.getTime() > visti).length;
  }
  function chatNome(c) { return c.gruppo ? c.gruppo.nome : (c.alias || nomeDi(c.id)); }
  const euro = n => (n < 0 ? '−' : '+') + ' ' + Math.abs(n).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

  /* ---------- finestre e navigazione ---------- */
  const stack = [];          // finestre visibili [{app, el, schermate:[]}], l'ultima è in primo piano
  const vive = new Map();    // app lasciate in memoria (si riaprono dov'erano)
  let recenti = [];          // ordine delle app recenti
  const EASE = 'cubic-bezier(.2,0,0,1)', EASE_IN = 'cubic-bezier(.3,0,.8,.15)', EASE_OUT = 'cubic-bezier(.05,.7,.1,1)';
  const W = () => $('#device').clientWidth, H = () => $('#device').clientHeight;
  function rettIcona(id) {
    if (!id) return null;
    const d = $('#device').getBoundingClientRect();
    const sorgenti = $('#drawer').classList.contains('open') ? '#drawer' : '#home';
    const el = $$(`${sorgenti} .app-ic[data-app="${id}"] .ico`).find(i => { const r = i.getBoundingClientRect(); return r.width && r.left >= d.left - 2 && r.right <= d.right + 2; });
    if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left - d.left, y: r.top - d.top, w: r.width, h: r.height };
  }
  // fotogramma in cui la finestra a tutto schermo coincide con il rettangolo dell'icona
  function versoIcona(r) {
    const w = W(), hh = H(); r = r || { x: w * .36, y: hh * .42, w: w * .28, h: w * .28 };
    const s = r.w / w, ch = r.h / s, top = (hh - ch) / 2;
    return { transform: `translate(${r.x}px, ${r.y - top * s}px) scale(${s})`, clipPath: `inset(${top}px 0px ${top}px 0px round ${Math.min(ch, w) / 2}px)` };
  }
  const PIENO = { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 0px)' };
  function sfondoHome(indietroAnim) {
    const k = [{ transform: 'scale(.9)', opacity: .55 }, { transform: 'scale(1)', opacity: 1 }];
    $('#home').animate(indietroAnim ? k : k.slice().reverse(), { duration: 360, easing: EASE_OUT });
  }
  function splash(el, id, entra) {
    const s = h(`<div class="splash">${icona(id)}</div>`); el.appendChild(s);
    const a = s.animate(entra ? [{ opacity: 1, offset: 0 }, { opacity: 1, offset: .25 }, { opacity: 0, offset: 1 }] : [{ opacity: 0, offset: 0 }, { opacity: 1, offset: .7 }, { opacity: 1 }], { duration: entra ? 380 : 300, fill: 'forwards' });
    if (entra) a.onfinish = () => s.remove(); return s;
  }
  function ricorda(id) { recenti = [id, ...recenti.filter(x => x !== id)].slice(0, 7); }
  // toglie una finestra dallo schermo tenendola in memoria
  function parcheggia(win) {
    win.el.getAnimations().forEach(a => a.cancel()); win.el.querySelectorAll('.splash').forEach(x => x.remove());
    win.el.style.transform = ''; win.el.style.clipPath = ''; win.el.style.borderRadius = '';
    win.el.querySelectorAll('video').forEach(v => v.pause());
    win.el.remove(); vive.set(win.app, win);
  }
  function dimentica() { vive.clear(); recenti = []; }
  function apriApp(id, opz = {}, origine) {
    if (!APPS[id] || (APPS[id].se && !APPS[id].se())) return toast('App non disponibile');
    const daHome = !stack.length || !!origine || $('#drawer').classList.contains('open');
    const rett = origine && origine.querySelector('.ico') ? (() => { const r = origine.querySelector('.ico').getBoundingClientRect(), d = $('#device').getBoundingClientRect(); return { x: r.left - d.left, y: r.top - d.top, w: r.width, h: r.height }; })() : rettIcona(id);
    chiudiTendina(); chiudiRecenti(false);
    const deep = Object.keys(opz).some(k => !['app'].includes(k));
    let win = !deep ? vive.get(id) : null;
    vive.delete(id);
    if (daHome) { while (stack.length) parcheggia(stack.pop()); }
    else { const i = stack.findIndex(w => w.app === id); if (i >= 0) stack.splice(i, 1)[0].el.remove(); }
    const nuova = !win;
    if (nuova) win = { app: id, el: h(`<div class="appwin ${APPS[id].cls || ''}"></div>`), schermate: [] };
    $('#apps').appendChild(win.el); stack.push(win); ricorda(id);
    barre(APPS[id].chiara);
    if (nuova) APPS[id].apri(win, opz);
    if (daHome) {
      win.el.animate([versoIcona(rett), PIENO], { duration: 420, easing: EASE_OUT }); splash(win.el, id, true); sfondoHome(false);
    } else win.el.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: 340, easing: EASE_OUT });
    setTimeout(() => { if (stack.includes(win)) { $('#drawer').classList.remove('open'); $('#drawer').style.transform = ''; } }, 430);
  }
  // una schermata dentro l'app
  function schermata(win, html, anim = true) {
    const prima = win.schermate[win.schermate.length - 1];
    const el = h(`<div class="scr">${html}</div>`);
    win.el.appendChild(el); win.schermate.push(el);
    if (anim && prima && !win.fermo && stack.includes(win)) {
      el.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: 340, easing: EASE_OUT });
      prima.animate([{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: 'translateX(-22%)', filter: 'brightness(.55)' }], { duration: 340, easing: EASE_OUT });
    }
    el.querySelectorAll('[data-back]').forEach(b => b.onclick = indietro);
   
    return el;
  }
  // ridisegna la schermata in primo piano senza animazione e senza perdere la posizione
  function ridisegna(win, fn) {
    const vecchia = win.schermate[win.schermate.length - 1];
    const pos = vecchia ? [...vecchia.querySelectorAll('.body,.msgs')].map(e => e.scrollTop) : [];
    win.fermo = true; if (vecchia) { win.schermate.pop(); vecchia.remove(); }
    fn(); win.fermo = false;
    const nuova = win.schermate[win.schermate.length - 1];
    if (nuova) nuova.querySelectorAll('.body,.msgs').forEach((e, i) => { e.scrollTop = pos[i] || 0; });
  }
  // porta un elemento al centro scorrendo solo il suo contenitore (scrollIntoView sposterebbe tutto il telefono)
  function centra(el) {
    const box = el && el.closest('.body,.msgs,.list'); if (!box) return;
    const a = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    box.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  }
  function indietro() {
    if ($('.pinpad')) return;
    if ($('#recents').classList.contains('open')) return chiudiRecenti(true);
    if ($('#shade').classList.contains('open')) return chiudiTendina();
    const w = stack[stack.length - 1];
    if (!w) { if ($('#drawer').classList.contains('open')) chiudiCassetto(); return; }
    const top = w.el.lastElementChild;
    if (top && top.dataset.overlay) { if (top.chiudi) top.chiudi(); else { top.remove(); const s = w.el.querySelector('.scrim'); if (s) s.remove(); } return; }
    if (w.schermate.length > 1) {
      const el = w.schermate.pop(); el.style.pointerEvents = 'none'; el.style.zIndex = 2;
      el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], { duration: 280, easing: EASE, fill: 'forwards' }).onfinish = () => el.remove();
      const cur = w.schermate[w.schermate.length - 1]; if (cur._onshow) cur._onshow();
      const ora_ = w.schermate[w.schermate.length - 1];
      ora_.animate([{ transform: 'translateX(-22%)', filter: 'brightness(.55)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], { duration: 280, easing: EASE });
      return;
    }
    if (stack.length > 1) {
      stack.pop(); w.el.style.pointerEvents = 'none';
      w.el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], { duration: 280, easing: EASE }).onfinish = () => parcheggia(w);
      barre(APPS[stack[stack.length - 1].app].chiara); return;
    }
    home();
  }
  function home(da) {
    chiudiTendina(); chiudiRecenti(false);
    if ($('#drawer').classList.contains('open') && !stack.length) return chiudiCassetto();
    $('#drawer').classList.remove('open'); $('#drawer').style.transform = '';
    const w = stack.pop();
    while (stack.length) parcheggia(stack.shift());
    barre(false);
    if (!w) { vaiPagina(0); return; }
    aggiornaHome();
    w.el.style.pointerEvents = 'none';
    splash(w.el, w.app, false); sfondoHome(true);
    w.el.animate([da || PIENO, versoIcona(rettIcona(w.app))], { duration: 340, easing: EASE, fill: 'forwards' }).onfinish = () => { if (!stack.includes(w)) { parcheggia(w); w.el.style.pointerEvents = ''; } };
    w.el.style.transform = '';
  }
  /* ---------- app recenti ---------- */
  function apriRecenti() {
    const R = $('#recents');
    const attiva = stack[stack.length - 1];
    while (stack.length) parcheggia(stack.pop());
    $('#drawer').classList.remove('open'); chiudiTendina(); barre(false);
    const lista = recenti.filter(id => vive.has(id)).reverse();
    R.innerHTML = lista.length ? `<div class="rc-strip">${lista.map(id => `<div class="rc" data-app="${id}"><div class="rc-h">${iconaPiccola(id)}<span>${esc(NOMI[id] || 'Cerca')}</span></div><div class="rc-v"></div></div>`).join('')}</div><button class="rc-clear">Cancella tutto</button>` : '<div class="rc-empty">Nessun elemento recente</div>';
    R.classList.add('open');
    const scala = .68;
    $$('.rc', R).forEach(c => {
      const win = vive.get(c.dataset.app), v = $('.rc-v', c);
      v.style.width = W() * scala + 'px'; v.style.height = H() * scala + 'px';
      const guscio = h(`<div class="rc-shell" style="width:${W()}px;height:${H()}px;transform:scale(${scala})"></div>`);
      guscio.appendChild(win.el); v.appendChild(guscio);
      win.el.querySelectorAll('.body,.msgs').forEach(e => { if (e._pos != null) e.scrollTop = e._pos; });
      let y0 = null, x0, dy = 0;
      c.onpointerdown = e => { y0 = e.clientY; x0 = e.clientX; dy = 0; };
      c.onpointermove = e => { if (y0 == null) return; dy = e.clientY - y0; if (dy < -10 && Math.abs(dy) > Math.abs(e.clientX - x0)) { c.style.transform = `translateY(${dy}px)`; c.style.opacity = 1 + dy / 500; } };
      c.onpointercancel = () => { y0 = null; c.style.transform = ''; c.style.opacity = ''; };
      c.onpointerup = e => {
        if (y0 == null) return; const mosso = Math.hypot(e.clientX - x0, e.clientY - y0); y0 = null;
        if (dy < -120) { c.animate([{ transform: c.style.transform }, { transform: `translateY(-${H()}px)`, opacity: 0 }], { duration: 220, easing: EASE_IN }).onfinish = () => { const id = c.dataset.app; recenti = recenti.filter(x => x !== id); vive.delete(id); c.remove(); if (!$$('.rc', R).length) chiudiRecenti(true); }; return; }
        c.style.transform = ''; c.style.opacity = '';
        if (mosso < 8) riapri(c.dataset.app, $('.rc-v', c));
      };
    });
    const strip = $('.rc-strip', R); if (strip) strip.scrollLeft = 1e5;
    const clr = $('.rc-clear', R); if (clr) clr.onclick = () => { dimentica(); chiudiRecenti(true); };
    R.onclick = e => { if (e.target === R || e.target.classList.contains('rc-strip') || e.target.classList.contains('rc-empty')) chiudiRecenti(true); };
    R.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    if (attiva) { const c = R.querySelector(`.rc[data-app="${attiva.app}"] .rc-v`); c && c.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 320, easing: EASE_OUT }); }
  }
  function riapri(id, v) {
    const win = vive.get(id); if (!win) return;
    const r = v.getBoundingClientRect(), d = $('#device').getBoundingClientRect();
    const s = r.width / W();
    vive.delete(id); $('#recents').classList.remove('open');
    $('#apps').appendChild(win.el); $('#recents').innerHTML = ''; stack.push(win); ricorda(id); barre(APPS[id].chiara);
    win.el.animate([{ transform: `translate(${r.left - d.left}px, ${r.top - d.top}px) scale(${s})`, borderRadius: '40px' }, { transform: 'translate(0px,0px) scale(1)', borderRadius: '0px' }], { duration: 340, easing: EASE_OUT });
  }
  function chiudiRecenti(versoHome) {
    const R = $('#recents'); if (!R || !R.classList.contains('open')) return;
    $$('.rc', R).forEach(c => { const w = vive.get(c.dataset.app); if (w) w.el.remove(); });
    R.classList.remove('open'); R.innerHTML = '';
    if (versoHome) { aggiornaHome(); sfondoHome(true); }
  }
  function overlay(win, html, cls = 'sheet') {
    const scrim = h('<div class="scrim"></div>'), el = h(`<div class="${cls}" data-overlay="1">${html}</div>`);
    let chiuso = false;
    const chiudi = () => {
      if (chiuso) return; chiuso = true; delete el.dataset.overlay; el.style.pointerEvents = scrim.style.pointerEvents = 'none';
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      el.animate(cls === 'sheet' ? [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }] : [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: EASE_IN, fill: 'forwards' }).onfinish = () => { scrim.remove(); el.remove(); };
    };
    scrim.onclick = chiudi; win.el.append(scrim, el); el.chiudi = chiudi;
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    const inp = el.querySelector('input'); if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { const ok = el.querySelector('[data-ok]'); ok && ok.click(); } });
    return el;
  }


  /* ---------- UI di sistema ---------- */
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2200); }
  function barre(chiara) { $('#statusbar').classList.toggle('dark', !!chiara); $('#navbar').classList.toggle('dark', !!chiara); }
  function batteria() { const r = D.batteria || 60; const min = (ora() - P(ROUND_ORA[1])) / 60000; return Math.max(4, Math.round(r - min / 9)); }
  function statusBar() {
    const n = ora(), b = batteria();
    const ic = [...new Set(notifiche.slice(0, 4).map(x => x.app))].map(a => `<span class="sym ni f">${({ wazzapp: 'chat', messaggi: 'sms', telefono: 'phone_missed', mail: 'mail', calendario: 'event', insta: 'favorite', note: 'sticky_note_2', foto: 'cloud_done' })[a] || 'notifications'}</span>`).join('');
    $('#statusbar').innerHTML = `<div class="l"><span>${F.hm(n)}</span>${ic}</div><div class="cam"></div><div class="r">${sym('signal_cellular_alt', 1)}${sym('wifi', 1)}<span class="bat">${sym(b < 20 ? 'battery_2_bar' : b < 50 ? 'battery_4_bar' : 'battery_6_bar', 1)}${b}%</span></div>`;
  }
  function ncard(n) {
    return `<button class="ncard" data-n="${esc(n.id)}">${iconaPiccola(n.app)}<div class="bd"><div class="top"><span>${esc(NOMI[n.app] || n.app)}</span>·<span>${F.hm(n.t)}</span></div><div class="tt">${esc(n.titolo)}</div><div class="tx">${esc(n.testo)}</div></div></button>`;
  }
  function apriNotifica(id) { const n = notifiche.find(x => x.id === id); if (!n) return; notifiche = notifiche.filter(x => x !== n); salvaNot(); sblocca(() => apriApp(n.apri.app, n.apri)); }
  function salvaNot() { S.viste.not = notifiche.map(n => ({ ...n, t: n.t.getTime() })); save(); }
  function caricaNot() { notifiche = (S.viste.not || []).map(n => ({ ...n, t: new Date(n.t) })); }

  function lockScreen() {
    const n = ora(), el = $('#lock');
    el.innerHTML = `<div class="wall" style="${D.tema.sfondo}"></div><div class="shade"></div>
<div class="clock">${p2(n.getHours())}<br>${p2(n.getMinutes())}</div>
<div class="date">${F.data(n)} · ${sym('partly_cloudy_night')} ${D.meteo ? D.meteo.ora : 3}°C</div>
<div class="ntf">${notifiche.slice(0, 5).map(ncard).join('')}${notifiche.length > 5 ? `<div style="text-align:center;font-size:13px;color:#fff;opacity:.8;padding:8px">+${notifiche.length - 5} notifiche</div>` : ''}</div>
<div class="bottom"><div class="fp">${sym('fingerprint')}</div><div class="hint">Scorri verso l'alto per sbloccare</div></div>
<div class="owner">${esc(D.proprietario.lockInfo || '')}</div>`;
    $$('.ncard', el).forEach(b => b.onclick = () => apriNotifica(b.dataset.n));
    $('.fp', el).onclick = () => sblocca();
  }
  // il PIN si controlla sul server: qui non c'è
  const pinAttivo = () => true;
  const pinOk = async v => (await (await fetch(`/api/t/${document.body.dataset.gettone}/pin?v=${v}`)).json()).ok;
  let pinErr = 0, pinFino = 0; // dopo 5 errori il tastierino si ferma per un minuto
  let dopoSblocco = null;
  function sblocca(cb) {
    if (S.sbloccato) { cb && cb(); return; }
    if (pinAttivo()) {
      dopoSblocco = cb;
      const pad = h(`<div class="pinpad"><div class="pt">Inserisci il PIN</div><div class="dots"></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button>${k}</button>`).join('')}<button class="act" data-a="x">Annulla</button><button>0</button><button class="act" data-a="d">${sym('backspace')}</button></div></div>`);
      let v = '';
      const dots = () => { $('.dots', pad).innerHTML = '<i></i>'.repeat(v.length); };
      $$('button', pad).forEach(b => b.onclick = () => {
        if (b.dataset.a === 'x') return pad.remove(); if (Date.now() < pinFino) { $('.pt', pad).textContent = 'Troppi tentativi · riprova tra ' + Math.ceil((pinFino - Date.now()) / 1000) + ' s'; return; } if (b.dataset.a === 'd') { v = v.slice(0, -1); return dots(); }
        if (v.length > 3) return; v += b.textContent; dots(); if (v.length < 4) return;
        pinOk(v).then(ok => {
          if (ok) { pinErr = 0; pad.remove(); return fatto(); }
          pinErr++; if (pinErr >= 5) { pinErr = 0; pinFino = Date.now() + 60000; } $('.pt', pad).textContent = ok === undefined ? 'Troppi tentativi · aspetta un momento' : pinFino > Date.now() ? 'Troppi tentativi · riprova tra 60 s' : 'PIN errato';
          navigator.vibrate && navigator.vibrate(200); v = ''; setTimeout(dots, 300);
        }).catch(() => { $('.pt', pad).textContent = 'Nessuna connessione · riprova'; v = ''; dots(); });
      });
      $('#lock').appendChild(pad);
      const fatto = () => { S.sbloccato = true; save(); $('#lock').classList.add('gone'); aggiornaHome(); const c = dopoSblocco; dopoSblocco = null; c && setTimeout(c, 200); };
      return;
    }
    S.sbloccato = true; save(); $('#lock').classList.add('gone'); aggiornaHome(); cb && setTimeout(cb, 200);
  }
  function blocca() { S.sbloccato = false; save(); chiudiRecenti(false); while (stack.length) parcheggia(stack.pop()); chiudiTendina(); chiudiCassetto(); pagina = 0; lockScreen(); $('#lock').classList.remove('gone'); barre(false); }

  function appIc(id, etichetta = true) {
    const b = badge(id);
    return `<button class="app-ic" data-app="${id}"><div class="wrap">${icona(id)}${b ? `<span class="badge">${b > 99 ? '99+' : b}</span>` : ''}</div>${etichetta ? `<span class="lbl">${NOMI[id]}</span>` : ''}</button>`;
  }
  function elencoApp() { return Object.keys(NOMI).filter(a => APPS[a] && (!APPS[a].se || APPS[a].se())); }
  const DOCK = ['telefono', 'messaggi', 'wazzapp', 'browser', 'fotocamera'];
  let pagina = 0;
  function vaiPagina(p) {
    pagina = Math.max(0, Math.min(1, p));
    const el = $('#home .pages'); if (!el) return;
    el.style.transition = ''; el.style.transform = `translateX(${-pagina * 100}%)`;
    $$('#home .dots i').forEach((i, n) => i.classList.toggle('on', n === pagina));
  }
  function widgets(n) {
    const prossimi = D.eventi.filter(e => (e.round || 1) <= S.round && e._t > n && !e.tutto).sort((a, b) => a._t - b._t).slice(0, 3);
    const anno = D.foto.filter(f => vis(f) && !f.rumore && !f.video && !f.cartella && f._t < P('2026-09-01 00:00') && !['documento', 'schermata', 'tabella'].includes(f.tipo)).sort((a, b) => b._t - a._t)[0];
    return `<div class="wg-row"><button class="wg wg-clock" data-app="orologio"><b>${p2(n.getHours())}<br>${p2(n.getMinutes())}</b></button>
<button class="wg wg-meteo" data-app="meteo">${sym('partly_cloudy_night', 1)}<b>${D.meteo ? D.meteo.ora : 3}°</b><span>Roma · poco nuvoloso</span></button></div>
<button class="wg wg-cal" data-app="calendario"><span class="wg-t">${F.data(n)}</span>${prossimi.length ? prossimi.map(e => `<span class="wg-ev"><i style="background:${e.col || 'var(--acc)'}"></i><span>${esc(e.titolo)}<small>${F.data(e._t)} · ${F.hm(e._t)}</small></span></span>`).join('') : '<span class="wg-ev">Nessun evento in programma</span>'}</button>
${anno ? `<button class="wg wg-foto" data-ricordo="${anno.id}">${FOTO.img(anno)}<span>Ricordi · ${F.completa(anno._t).split(',')[0]}</span></button>` : ''}`;
  }
  function aggiornaHome() {
    const n = ora(), el = $('#home'), ev = D.eventi.filter(e => vis(e) || ((e.round || 1) <= S.round && e._t > n)).filter(e => e._t > n && e._t - n < 6 * 36e5).sort((a, b) => a._t - b._t)[0];
    const grid = (D.home || ['mail', 'calendario', 'foto', 'mappe', 'insta', 'note', 'musica', 'banca', 'orologio', 'meteo', 'shop', 'impostazioni']).filter(a => APPS[a] && (!APPS[a].se || APPS[a].se()));
    const altre = elencoApp().filter(a => !grid.includes(a) && !DOCK.includes(a)).slice(0, 8);
    el.innerHTML = `<div class="wall" style="${D.tema.sfondo}"></div>
<div class="pages" style="transform:translateX(${-pagina * 100}%)">
<section class="pag"><div class="glance"><div class="d">${F.data(n)}</div><div class="w">${sym('partly_cloudy_night')} ${D.meteo ? D.meteo.ora : 3}°C · Roma</div>${ev ? `<div class="ev">${sym('event')} ${esc(ev.titolo)} · ${F.hm(ev._t)}</div>` : ''}</div>
<div class="grid">${grid.map(a => appIc(a)).join('')}</div></section>
<section class="pag due"><div class="wgs">${widgets(n)}</div><div class="grid">${altre.map(a => appIc(a)).join('')}</div></section></div>
<div class="dots"><i class="${pagina ? '' : 'on'}"></i><i class="${pagina ? 'on' : ''}"></i></div>
<div class="dock">${DOCK.map(a => appIc(a, false)).join('')}</div>
<button class="gsearch"><span class="ic">${sym('search')}</span><span class="t">Cerca nel telefono</span><span class="ic">${sym('mic')}</span><span class="ic">${sym('center_focus_weak')}</span></button>`;
    $$('.app-ic', el).forEach(b => b.onclick = () => apriApp(b.dataset.app, {}, b));
    $$('.wg[data-app]', el).forEach(b => b.onclick = () => apriApp(b.dataset.app));
    $$('[data-ricordo]', el).forEach(b => b.onclick = () => apriApp('foto', { id: b.dataset.ricordo }));
    $('.gsearch', el).onclick = () => apriApp('cerca');
   
  }
  /* ---------- cassetto ---------- */
  function riempiCassetto() {
    const el = $('#drawer'); const lista = elencoApp().sort((a, b) => NOMI[a].localeCompare(NOMI[b]));
    const sugg = [...recenti, ...DOCK].filter((a, i, v) => NOMI[a] && v.indexOf(a) === i).slice(0, 4);
    el.innerHTML = `<div class="ds">${sym('search')}<input placeholder="Cerca app"></div><div class="list"><div class="grid sugg">${sugg.map(a => appIc(a)).join('')}</div><div class="grid tutte">${lista.map(a => appIc(a)).join('')}</div></div>`;
    $$('.app-ic', el).forEach(b => b.onclick = () => apriApp(b.dataset.app, {}, b));
    $('input', el).oninput = e => { const q = norm(e.target.value); $('.sugg', el).style.display = q ? 'none' : ''; $$('.tutte .app-ic', el).forEach(b => b.style.display = norm(NOMI[b.dataset.app]).includes(q) ? '' : 'none'); };
  }
  function apriCassetto() { const el = $('#drawer'); if (!el.classList.contains('open')) riempiCassetto(); el.style.transition = ''; el.style.transform = ''; el.classList.add('open'); }
  function chiudiCassetto() { const el = $('#drawer'); el.style.transition = ''; el.style.transform = ''; el.classList.remove('open'); const i = $('input', el); i && i.blur(); }

  /* ---------- tendina ---------- */
  const TILE = [
    ['net', 'wifi', 'Internet', 'Casa Ada 5G'], ['bt', 'bluetooth', 'Bluetooth', ''], ['torcia', 'flashlight_on', 'Torcia', ''], ['dnd', 'do_not_disturb_on', 'Non disturbare', ''],
  ];
  const tiles = { net: true, bt: false, torcia: false, dnd: false };
  let luce = 1;
  function riempiTendina() {
    const el = $('#shade'), n = ora();
    el.innerHTML = `<div class="qhead"><div><div class="big">${F.hm(n)}</div><div>${F.data(n)}</div></div><div style="display:flex;gap:4px"><button class="ib" data-q="set">${sym('settings')}</button><button class="ib" data-q="lock">${sym('power_settings_new')}</button></div></div>
<div class="tiles">${TILE.map(t => `<button class="tile ${tiles[t[0]] ? 'on' : ''}" data-tile="${t[0]}">${sym(t[1], tiles[t[0]])}<div><div class="t1">${t[2]}</div><div class="t2">${t[3] || (tiles[t[0]] ? 'On' : 'Off')}</div></div></button>`).join('')}</div>
<div class="bright"><i style="right:${(1 - luce) * 100}%">${sym('brightness_medium')}</i></div>
<div class="nlist">${notifiche.length ? notifiche.map(ncard).join('') : '<div class="empty" style="padding:30px">Nessuna notifica</div>'}</div>
<div class="nact"><button data-q="gest">Gestisci</button><button data-q="clr">Cancella tutto</button></div><div class="maniglia"></div>`;
    $$('.ncard', el).forEach(b => { b.onclick = () => apriNotifica(b.dataset.n); scorriVia(b, () => { notifiche = notifiche.filter(x => x.id !== b.dataset.n); (S.viste.chiuse = S.viste.chiuse || []).push(b.dataset.n); salvaNot(); statusBar(); b.remove(); }); });
    $$('.tile', el).forEach(b => b.onclick = () => { const k = b.dataset.tile; tiles[k] = !tiles[k]; b.classList.toggle('on', tiles[k]); if (k !== 'net') $('.t2', b).textContent = tiles[k] ? 'On' : 'Off'; if (k === 'torcia') toast(tiles[k] ? 'Torcia accesa' : 'Torcia spenta'); });
    const bar = $('.bright', el);
    const regola = e => { const r = bar.getBoundingClientRect(); luce = Math.max(.12, Math.min(1, (e.clientX - r.left) / r.width)); $('i', bar).style.right = (1 - luce) * 100 + '%'; $('#dim').style.opacity = (1 - luce) * .75; };
    bar.onpointerdown = e => { bar.setPointerCapture(e.pointerId); regola(e); bar.onpointermove = regola; };
    bar.onpointerup = bar.onpointercancel = () => { bar.onpointermove = null; };
    el.querySelector('[data-q=clr]').onclick = () => {
      const cs = $$('.ncard', el); cs.forEach((c, i) => c.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(110%)', opacity: 0 }], { duration: 220, delay: i * 40, easing: EASE_IN, fill: 'forwards' }));
      setTimeout(() => { S.viste.chiuse = (S.viste.chiuse || []).concat(notifiche.map(n => n.id)); notifiche = []; salvaNot(); statusBar(); chiudiTendina(); }, 240 + cs.length * 40);
    };
    el.querySelector('[data-q=set]').onclick = () => { chiudiTendina(); sblocca(() => apriApp('impostazioni')); };
    el.querySelector('[data-q=lock]').onclick = () => { chiudiTendina(); blocca(); };
    el.querySelector('[data-q=gest]').onclick = () => { chiudiTendina(); sblocca(() => apriApp('impostazioni', { sez: 'notifiche' })); };
  }
  function apriTendina() { const el = $('#shade'); if (!el.classList.contains('open')) riempiTendina(); el.style.transition = ''; el.style.transform = ''; el.classList.add('open'); }
  function chiudiTendina() { const el = $('#shade'); if (!el) return; el.style.transition = ''; el.style.transform = ''; el.classList.remove('open'); }
  // scorri via una notifica di lato
  function scorriVia(el, via) {
    let x0 = null, y0, dx = 0, preso = false;
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; dx = 0; preso = false; });
    el.addEventListener('pointermove', e => { if (x0 == null) return; dx = e.clientX - x0; if (!preso && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - y0)) { preso = true; el.setPointerCapture(e.pointerId); } if (preso) { el.style.transform = `translateX(${dx}px)`; el.style.opacity = 1 - Math.abs(dx) / 420; } });
    const fine = () => { if (x0 == null) return; x0 = null; if (!preso) return; mangiaClick(); if (Math.abs(dx) > 110) el.animate([{ transform: el.style.transform }, { transform: `translateX(${Math.sign(dx) * 120}%)`, opacity: 0 }], { duration: 160 }).onfinish = via; else { el.animate([{ transform: el.style.transform }, { transform: 'translateX(0)' }], { duration: 220, easing: EASE_OUT }); el.style.transform = ''; el.style.opacity = ''; } };
    el.addEventListener('pointerup', fine); el.addEventListener('pointercancel', fine);
  }
  let huT;
  function headsUp(n) {
    if (tiles.dnd) return;
    const el = $('#headsup'); el.innerHTML = ncard(n); el.classList.add('show');
    $('.ncard', el).onclick = () => { el.classList.remove('show'); apriNotifica(n.id); };
    scorriVia($('.ncard', el), () => el.classList.remove('show'));
    clearTimeout(huT); huT = setTimeout(() => el.classList.remove('show'), 4200);
    if (navigator.vibrate) navigator.vibrate([0, 60, 80, 60]);
    suono();
  }
  let actx;
  function suono() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(880, actx.currentTime); o.frequency.setValueAtTime(1320, actx.currentTime + .09); g.gain.setValueAtTime(.0001, actx.currentTime); g.gain.exponentialRampToValueAtTime(.12, actx.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + .35); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + .4); } catch (e) { } }

  /* ---------- gesti: tutto segue il dito ---------- */
  function mangiaClick() {
    const stop = e => { e.stopPropagation(); e.preventDefault(); };
    window.addEventListener('click', stop, true); setTimeout(() => window.removeEventListener('click', stop, true), 60);
  }
  function gesti() {
    const dev = $('#device');
    let g = null; // gesto in corso
    const aperto = id => $(id).classList.contains('open');
    const rilascia = (el, t) => { el.style.transition = ''; el.style.transform = t || ''; };
    function scegli(g0, dx, dy) { // quale gesto è, una volta capita la direzione
      const vert = Math.abs(dy) > Math.abs(dx), su = dy < 0, t = g0.target, w = stack[stack.length - 1];
      if (aperto('#recents')) return null;
      if (aperto('#shade')) { const l = t.closest('.nlist'); const fondo = !l || l.scrollTop + l.clientHeight >= l.scrollHeight - 2; return vert && su && fondo && !t.closest('.bright') ? 'chiudiTendina' : null; }
      if (g0.zona === 'top' && vert && !su) return 'tendina';
      if (!S.sbloccato) return vert && su && !t.closest('.pinpad') ? 'blocco' : null;
      if (g0.zona === 'basso' && vert && su) return (w || aperto('#drawer')) ? (w ? 'casa' : 'chiudiCassetto') : 'basso';
      if ((g0.zona === 'sx' && dx > 0 || g0.zona === 'dx' && dx < 0) && !vert && (w || aperto('#drawer'))) return 'indietro';
      if (aperto('#drawer') && !w) { const l = t.closest('.list'); return vert && !su && (!l || l.scrollTop <= 0) ? 'chiudiCassetto' : null; }
      if (!w) { if (vert) return su ? 'cassetto' : 'tendina'; return 'pagine'; }
      return null;
    }
    dev.addEventListener('pointerdown', e => {
      if (g || e.button > 0 || e.target.closest('.manda')) return;
      const r = dev.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const libera = !stack.length || !S.sbloccato;
      const zona = y < (libera ? 60 : 38) ? 'top' : y > r.height - 34 ? 'basso' : x < 22 ? 'sx' : x > r.width - 22 ? 'dx' : null;
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0, tipo: undefined, zona, target: e.target, y1: y, fermoDa: performance.now() };
    }, true);
    dev.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return;
      const now = performance.now(), dt = Math.max(1, now - g.t), dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      g.vx = (e.clientX - g.x) / dt; g.vy = (e.clientY - g.y) / dt;
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 3) g.fermoDa = now;
      g.x = e.clientX; g.y = e.clientY; g.t = now;
      if (g.tipo === undefined) {
        if (Math.hypot(dx, dy) < 10) return;
        g.tipo = scegli(g, dx, dy);
        if (!g.tipo) return;
        try { dev.setPointerCapture(e.pointerId); } catch (x) { }
        if (g.tipo === 'tendina' && !aperto('#shade')) riempiTendina();
        if (g.tipo === 'cassetto') riempiCassetto();
        if (g.tipo === 'indietro') $('#backhint').className = g.zona;
        if (g.tipo === 'casa') g.win = stack[stack.length - 1];
      }
      if (!g.tipo) return;
      const hh = H(), ww = W();
      const drag = (el, t) => { el.style.transition = 'none'; el.style.transform = t; };
      if (g.tipo === 'tendina') drag($('#shade'), `translateY(${Math.min(0, -hh + Math.max(0, dy) * 1.7)}px)`);
      if (g.tipo === 'chiudiTendina') drag($('#shade'), `translateY(${Math.min(0, dy)}px)`);
      if (g.tipo === 'cassetto') drag($('#drawer'), `translateY(${Math.max(0, hh + dy * 1.6)}px)`);
      if (g.tipo === 'chiudiCassetto') drag($('#drawer'), `translateY(${Math.max(0, g.zona === 'basso' ? hh * Math.min(1, -dy / hh * 2) : dy)}px)`);
      if (g.tipo === 'blocco') { const l = $('#lock'); l.style.transition = 'none'; l.style.transform = `translateY(${Math.min(0, dy * .7)}px)`; l.style.opacity = Math.max(.15, 1 + dy / (hh * .6)); }
      if (g.tipo === 'pagine') { const resist = (pagina === 0 && dx > 0) || (pagina === 1 && dx < 0) ? .25 : 1; const el = $('#home .pages'); drag(el, `translateX(${-pagina * ww + dx * resist}px)`); }
      if (g.tipo === 'casa') {
        const d = Math.max(0, -dy), s = Math.max(.42, 1 - d / hh * .95);
        g.k = { transform: `translate(${ww * (1 - s) / 2 + dx * .8}px, ${hh * (1 - s) - d * .62}px) scale(${s})`, clipPath: `inset(0px 0px 0px 0px round ${Math.min(44, d / 3)}px)` };
        g.win.el.style.transform = g.k.transform; g.win.el.style.clipPath = g.k.clipPath;
      }
      if (g.tipo === 'indietro') {
        const d = Math.min(1, Math.abs(dx) / 90), b = $('#backhint'); b.style.top = g.y1 + 'px'; b.style.opacity = d; b.style.transform = `translate(${(g.zona === 'sx' ? 1 : -1) * (d * 46 - 46)}px,-50%)`; b.classList.toggle('pronto', d >= .7);
        const w = stack[stack.length - 1]; if (w) w.el.style.transform = `translateX(${(g.zona === 'sx' ? 1 : -1) * d * 14}px) scale(${1 - d * .04})`;
      }
    }, true);
    const fine = (e, annulla) => {
      if (!g || e.pointerId !== g.id) return;
      const G = g; g = null;
      const dx = (annulla ? G.x : e.clientX) - G.x0, dy = (annulla ? G.y : e.clientY) - G.y0, hh = H(), ww = W();
      const veloce = v => !annulla && Math.abs(v) > .45;
      if (!G.tipo) return;
      mangiaClick();
      if (G.tipo === 'tendina') { if (!annulla && (dy > hh * .18 || (veloce(G.vy) && G.vy > 0))) apriTendina(); else chiudiTendina(); }
      if (G.tipo === 'chiudiTendina') { if (!annulla && (-dy > hh * .18 || (veloce(G.vy) && G.vy < 0))) chiudiTendina(); else rilascia($('#shade')); }
      if (G.tipo === 'cassetto') { if (!annulla && (-dy > hh * .18 || (veloce(G.vy) && G.vy < 0))) { $('#drawer').classList.add('open'); rilascia($('#drawer')); } else chiudiCassetto(); }
      if (G.tipo === 'chiudiCassetto') { if (!annulla && (Math.abs(dy) > hh * .16 || veloce(G.vy))) chiudiCassetto(); else rilascia($('#drawer')); }
      if (G.tipo === 'blocco') { const l = $('#lock'); l.style.transition = ''; l.style.transform = ''; l.style.opacity = ''; if (!annulla && (-dy > hh * .16 || (veloce(G.vy) && G.vy < 0))) sblocca(); }
      if (G.tipo === 'pagine') vaiPagina(pagina + ((-dx > ww * .22 || (veloce(G.vx) && G.vx < 0)) ? 1 : (dx > ww * .22 || (veloce(G.vx) && G.vx > 0)) ? -1 : 0));
      if (G.tipo === 'basso') { if (!annulla && performance.now() - G.fermoDa > 180) apriRecenti(); else if (!annulla && -dy > 40) apriCassetto(); }
      if (G.tipo === 'casa') {
        const k = G.k || PIENO, fermo = performance.now() - G.fermoDa > 180;
        if (!annulla && fermo && -dy > hh * .1) apriRecenti();
        else if (!annulla && (-dy > hh * .16 || (G.vy < -.4))) { G.win.el.style.clipPath = ''; home(k); }
        else { G.win.el.style.transform = ''; G.win.el.style.clipPath = ''; G.win.el.animate([k, PIENO], { duration: 280, easing: EASE_OUT }); }
      }
      if (G.tipo === 'indietro') {
        const b = $('#backhint'), pronto = b.classList.contains('pronto') && !annulla; b.className = ''; b.style.opacity = 0;
        const w = stack[stack.length - 1]; if (w) w.el.style.transform = '';
        if (pronto) indietro();
      }
    };
    dev.addEventListener('pointerup', e => fine(e, false), true);
    dev.addEventListener('pointercancel', e => fine(e, true), true);
    // quando un gesto parte dall'alto di una lista, la lista non deve scorrere
    dev.addEventListener('touchmove', e => { if (g && g.tipo && e.cancelable) e.preventDefault(); else if (g && g.tipo === undefined && e.cancelable) { const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0; if (Math.hypot(dx, dy) > 4 && scegli(g, dx, dy)) e.preventDefault(); } }, { passive: false });
    // il contenitore non deve mai scorrere (tastiera, messa a fuoco, animazioni)
    dev.addEventListener('scroll', e => { const t = e.target; if (t === dev || t.matches && t.matches('.appwin,.scr,.layer,#home,#apps')) { if (t.scrollTop) t.scrollTop = 0; if (t.scrollLeft) t.scrollLeft = 0; } }, true);
    // onda al tocco, come sui telefoni veri
    dev.addEventListener('pointerdown', e => {
      const b = e.target.closest('.row,.set-row,.evrow,.ib,.chip,.tile,.btabs button,.pinpad .keys button,.calc .k button,.note,.btn,.nact button,.tl .it,.tile2,.fab,.dialog .acts button,.wg,.tasto');
      if (!b) return;
      const r = b.getBoundingClientRect(), d = dev.getBoundingClientRect();
      const o = h(`<div class="onda" style="left:${r.left - d.left}px;top:${r.top - d.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(b.matches('.btabs button') ? b.querySelector('.pi') : b).borderRadius}"><i></i></div>`);
      const m = Math.hypot(r.width, r.height) * 2, i = o.firstChild; i.style.cssText = `width:${m}px;height:${m}px;left:${e.clientX - r.left - m / 2}px;top:${e.clientY - r.top - m / 2}px`;
      const via = () => { o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => o.remove(); ['pointerup', 'pointercancel'].forEach(v => window.removeEventListener(v, via, true)); };
      ['pointerup', 'pointercancel'].forEach(v => window.addEventListener(v, via, true));
      $('#onde').appendChild(o); setTimeout(() => o.remove(), 1200);
    }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') indietro(); });
  }

  /* ---------- ciclo dell'orologio ---------- */
  let ultimoMinuto = '';
  function tick(iniziale) {
    const n = ora(), prima = S.ultimoTick ? new Date(S.ultimoTick) : P(ROUND_ORA[1]);
    if (n > prima) {
      const nuove = raccogliNotifiche(prima, n, true).filter(x => !notifiche.some(y => y.id === x.id) && !(S.viste.chiuse || []).includes(x.id));
      if (nuove.length) {
        notifiche = [...nuove.sort((a, b) => b.t - a.t), ...notifiche];
        salvaNot();
        if (!iniziale) headsUp(nuove[0]);
      }
      S.ultimoTick = n.getTime(); save();
    }
    statusBar();
    if (!S.sbloccato) { const c = $('#lock .clock'); if (c) c.innerHTML = `${p2(n.getHours())}<br>${p2(n.getMinutes())}`; }
    const minuto = F.hm(n);
    if (!iniziale && minuto !== ultimoMinuto && !stack.length && !$('#recents').classList.contains('open')) aggiornaHome();
    ultimoMinuto = minuto;
  }
  function aggiornaTutto() { statusBar(); if (!S.sbloccato) lockScreen(); aggiornaHome(); }

  function impostaRound(r) {
    const vecchio = S.round;
    S.round = r; S.inizio[r] = Date.now(); if (r !== vecchio) dimentica();
    if (r !== vecchio) { S.ultimoTick = Math.min(S.ultimoTick || 0, P(ROUND_ORA[r]).getTime() - 60000); }
    save();
    if (r > vecchio) { const extra = notificheRound(r); notifiche = [...extra, ...notifiche]; salvaNot(); }
    tick(true); aggiornaTutto();
    if (r > vecchio) { const nn = notifiche[0]; if (nn) headsUp(nn); }
  }

  /* ---------- avvio ---------- */
  function avvio() {
    document.body.insertAdjacentHTML('beforeend', `<div id="device"><div id="home" class="layer"></div><div id="drawer" class="layer"></div><div id="recents" class="layer"></div><div id="apps" class="layer"></div><div id="lock" class="layer"></div><div id="shade" class="layer"></div><div id="headsup"></div><div id="statusbar"></div><div id="navbar"><div class="pill"></div></div><div id="toast"></div><div id="backhint"><span class="sym">arrow_back</span></div><div id="onde"></div><div id="dim"></div></div>`);
    gesti();
    D = TEL.dati[S.tel]; if (!D._prep) prepara(D);
    const t = D.tema, rs = document.documentElement.style;
    rs.setProperty('--acc', t.acc); rs.setProperty('--acc2', t.acc2); rs.setProperty('--on-acc', t.onAcc); rs.setProperty('--acc-c', t.accC);
    if (!S.inizio[S.round]) { S.inizio[S.round] = Date.now(); save(); }
    caricaNot();
    if (!S.ultimoTick) { // prima accensione: le notifiche arrivate dopo la morte del proprietario sono già sul telefono
      S.ultimoTick = (D.proprietario.morte ? P(D.proprietario.morte) : P(ROUND_ORA[1])).getTime(); save();
    }
    tick(true);
    try { if (pinAttivo() && !sessionStorage.getItem(KEY)) S.sbloccato = false; sessionStorage.setItem(KEY, '1'); } catch (e) { }
    lockScreen(); aggiornaHome(); statusBar();
    if (S.sbloccato) $('#lock').classList.add('gone');
    const boot = h(`<div class="boot"><div class="g">${esc(D.proprietario.boot || '')}</div></div>`); $('#device').appendChild(boot);
    setTimeout(() => { boot.classList.add('out'); setTimeout(() => boot.remove(), 700); }, 700);
    setInterval(() => tick(false), 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(false); });
  }

  // API per le app
  window.SYS = { pinAttivo, ridisegna, centra, dimentica, apriRecenti, kwDi, $, $$, h, esc, norm, sym, S, save, ora, P, F, p2, vis, contatto, nomeDi, avatar, avatarMio, colore, chatNome, nonLetti, cerca, apriApp, schermata, overlay, indietro, home, toast, barre, euro, NOMI, icona, aggiornaHome, aggiornaTutto, impostaRound, blocca, notifiche: () => notifiche, setNotifiche: n => { notifiche = n; salvaNot(); }, get D() { return D; }, ROUND_ORA, avvio };
})();
