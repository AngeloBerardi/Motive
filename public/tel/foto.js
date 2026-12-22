/* Immagini del telefono: le fotografie arrivano dal server, i documenti (scontrini, lettere, schermate) sono impaginati qui. */
(function () {
  const cache = new Map();
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function wrap(w, h, inner, o = {}) {
    const grain = o.grain ?? 0.18;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs>
<filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${o.seed || 3}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 ${grain} 0"/></filter>
<filter id="bl"><feGaussianBlur stdDeviation="${o.blur ?? 14}"/></filter>
<filter id="bl2"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="6" dy="14" stdDeviation="14" flood-opacity=".45"/></filter>
<radialGradient id="vg" cx="50%" cy="48%" r="75%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="${o.vig ?? .55}"/></radialGradient>
<linearGradient id="wood" x1="0" y1="0" x2="1" y2=".2"><stop offset="0" stop-color="#5a3a22"/><stop offset=".5" stop-color="#6d4629"/><stop offset="1" stop-color="#4a2f1b"/></linearGradient>
<pattern id="wg" width="300" height="40" patternUnits="userSpaceOnUse"><path d="M0 20 Q75 8 150 20 T300 20" stroke="#3b2414" stroke-opacity=".35" fill="none" stroke-width="3"/><path d="M0 34 Q90 26 170 36 T300 32" stroke="#7a5233" stroke-opacity=".3" fill="none" stroke-width="2"/></pattern>
<pattern id="cloth" width="60" height="60" patternUnits="userSpaceOnUse"><rect width="60" height="60" fill="#7d1d22"/><path d="M0 0H60M0 30H60M0 0V60M30 0V60" stroke="#5c1015" stroke-width="10" opacity=".5"/></pattern>
${o.defs || ''}
</defs>
${inner}
<rect width="${w}" height="${h}" fill="url(#vg)"/>
<rect width="${w}" height="${h}" filter="url(#gr)" opacity=".9"/>
${o.overlay || ''}
</svg>`;
  }

  function textLines(lines, x, y, size, lh, fam, col, rot = 0, anchor = 'start', weight = 400) {
    return `<g transform="rotate(${rot} ${x} ${y})">` + lines.map((l, i) =>
      `<text x="${x}" y="${y + i * lh}" font-family="${fam}" font-size="${size}" fill="${col}" text-anchor="${anchor}" font-weight="${weight}">${esc(l)}</text>`).join('') + `</g>`;
  }

  function wrapText(t, max) {
    const out = [];
    for (const par of String(t).split('\n')) {
      if (!par.trim()) { out.push(''); continue; }
      let line = '';
      for (const w of par.split(' ')) { if ((line + ' ' + w).trim().length > max) { out.push(line.trim()); line = w; } else line += ' ' + w; }
      out.push(line.trim());
    }
    return out;
  }

  const SF = 'GSF, Roboto, Arial, sans-serif', HF = 'Mano, Caveat, cursive', MF = 'Mono, monospace', SER = 'Georgia, serif';

  const T = {
    // foglio scritto a mano su un tavolo
    carta(p) {
      const w = 900, h = 1200, lines = wrapText(p.testo, p.max || 30);
      const fs = p.fs || 46, lh = fs * 1.25;
      const ph = Math.min(1050, 140 + lines.length * lh + 60);
      const bg = p.sfondo === 'tovaglia' ? `<rect width="${w}" height="${h}" fill="url(#cloth)"/>` : `<rect width="${w}" height="${h}" fill="url(#wood)"/><rect width="${w}" height="${h}" fill="url(#wg)"/>`;
      const paper = p.carta || '#f3ecdc';
      const righe = p.righe ? Array.from({ length: Math.floor((ph - 60) / lh) }, (_, i) => `<line x1="20" x2="${w - 160}" y1="${100 + i * lh + 12}" y2="${100 + i * lh + 12}" stroke="#9fb6d6" stroke-width="2" opacity=".6"/>`).join('') : '';
      return wrap(w, h, `${bg}
<g transform="translate(80 ${(h - ph) / 2}) rotate(${p.ruota ?? -2} 370 ${ph / 2})" filter="url(#sh)">
<rect width="${w - 160}" height="${ph}" fill="${paper}" rx="4"/>${righe}
${p.titolo ? textLines([p.titolo], 40, 80, fs * 1.1, 0, HF, p.inchiostro || '#1d2f6b', 0, 'start', 700) : ''}
${textLines(lines, 40, p.titolo ? 80 + lh * 1.3 : 90, fs, lh, p.font === 'mono' ? MF : HF, p.inchiostro || '#1d2f6b')}
</g>
${p.oggetto === 'penna' ? `<g transform="rotate(-30 700 1050)"><rect x="560" y="1040" width="320" height="22" rx="10" fill="#222"/><rect x="560" y="1040" width="60" height="22" fill="#c8a24a"/></g>` : ''}
${p.oggetto === 'tazza' ? `<circle cx="790" cy="140" r="90" fill="#eee" filter="url(#sh)"/><circle cx="790" cy="140" r="70" fill="#3b2516"/>` : ''}`, { vig: .6 });
    },
    scontrino(p) {
      const w = 900, h = 1200, L = p.righe; const ph = 160 + L.length * 40 + 120;
      return wrap(w, h, `<rect width="${w}" height="${h}" fill="${p.sfondo || '#2f3640'}"/>
<g transform="translate(210 ${(h - ph) / 2}) rotate(${p.ruota ?? 3} 240 ${ph / 2})" filter="url(#sh)">
<path d="M0 0H480V${ph}l-20 -12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12-20-12-20 12Z" fill="#f4f2ee"/>
<text x="240" y="70" font-family="${MF}" font-size="30" text-anchor="middle" font-weight="700" fill="#222">${esc(p.negozio)}</text>
<text x="240" y="108" font-family="${MF}" font-size="18" text-anchor="middle" fill="#444">${esc(p.sotto || '')}</text>
${L.map((l, i) => `<text x="30" y="${170 + i * 40}" font-family="${MF}" font-size="22" fill="#2a2a2a" xml:space="preserve">${esc(l)}</text>`).join('')}
</g>`, { vig: .45 });
    },
    // documento stampato (polizza, lettera, testamento)
    documento(p) {
      const w = 900, h = 1200, lines = wrapText(p.testo, 48);
      return wrap(w, h, `<rect width="${w}" height="${h}" fill="#3a3a3c"/>
<g transform="rotate(${p.ruota ?? -1.5} 450 600)" filter="url(#sh)"><rect x="90" y="70" width="720" height="1060" fill="#fbfbf8"/>
<rect x="90" y="70" width="720" height="90" fill="${p.colore || '#18406b'}"/>
<text x="130" y="128" font-family="${SF}" font-size="30" fill="#fff" font-weight="700">${esc(p.testata)}</text>
<text x="130" y="220" font-family="${SF}" font-size="28" fill="#111" font-weight="700">${esc(p.titolo)}</text>
${lines.map((l, i) => `<text x="130" y="${275 + i * 34}" font-family="${p.serif ? SER : SF}" font-size="21" fill="#333">${esc(l)}</text>`).join('')}
${p.firma ? `<text x="560" y="1060" font-family="${HF}" font-size="46" fill="#1d2f6b">${esc(p.firma)}</text>` : ''}
${p.timbro ? `<circle cx="300" cy="1030" r="62" fill="none" stroke="#b03a2e" stroke-width="5" opacity=".7"/><text x="300" y="1038" font-family="${SF}" font-size="16" fill="#b03a2e" text-anchor="middle" opacity=".8">${esc(p.timbro)}</text>` : ''}
</g>`, { vig: .4, grain: .12 });
    },
    giornale(p) {
      const w = 900, h = 1200, lines = wrapText(p.testo, 40);
      return wrap(w, h, `<rect width="${w}" height="${h}" fill="url(#wood)"/>
<g transform="rotate(${p.ruota ?? 2.5} 450 600)" filter="url(#sh)"><path d="M120 150 L780 140 L792 1060 L110 1075 Z" fill="#e9e3d3"/>
<text x="150" y="215" font-family="${SER}" font-size="22" fill="#555">${esc(p.testata)}</text>
<line x1="150" y1="232" x2="760" y2="228" stroke="#333" stroke-width="2"/>
${wrapText(p.titolo, 26).map((l, i) => `<text x="150" y="${300 + i * 56}" font-family="${SER}" font-size="50" font-weight="700" fill="#111">${esc(l)}</text>`).join('')}
${lines.map((l, i) => `<text x="150" y="${480 + i * 34}" font-family="${SER}" font-size="23" fill="#2b2b2b">${esc(l)}</text>`).join('')}
${p.foto ? `<rect x="150" y="${500 + lines.length * 34}" width="610" height="300" fill="#8d877b"/>` : ''}
</g>`, { vig: .55 });
    },
    // schermata (screenshot) di testo, es. conversazione o pagina web
    schermata(p) {
      const w = 900, h = 1950, lines = wrapText(p.testo, 38);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${p.fondo || '#111b21'}"/>
<rect width="${w}" height="190" fill="${p.barra || '#1f2c34'}"/><text x="40" y="140" font-family="${SF}" font-size="46" fill="#e9edef" font-weight="600">${esc(p.titolo)}</text>
${lines.map((l, i) => `<text x="50" y="${290 + i * 52}" font-family="${SF}" font-size="38" fill="#e9edef">${esc(l)}</text>`).join('')}</svg>`;
    },
    // foglio di calcolo fotografato dallo schermo
    tabella(p) {
      const w = 1200, h = 900, R = p.righe;
      return wrap(w, h, `<rect width="${w}" height="${h}" fill="#1a1d22"/><g transform="rotate(-2 600 450)"><rect x="80" y="70" width="1040" height="760" fill="#f7f9fb" filter="url(#sh)"/>
<rect x="80" y="70" width="1040" height="60" fill="#1e7e45"/><text x="110" y="110" font-family="${SF}" font-size="26" fill="#fff">${esc(p.titolo)}</text>
${R.map((row, i) => row.map((c, j) => `<rect x="${110 + j * 250}" y="${160 + i * 48}" width="250" height="48" fill="${i === 0 ? '#e3e8ee' : (p.evidenzia || []).includes(i) ? '#fff3b0' : '#fff'}" stroke="#cfd6dd"/><text x="${120 + j * 250}" y="${192 + i * 48}" font-family="${SF}" font-size="21" fill="#222" font-weight="${i === 0 ? 700 : 400}">${esc(c)}</text>`).join('')).join('')}</g>`, { vig: .6, grain: .25 });
    },
  };

  T.frase = p => {
    const lines = wrapText(p.testo, 20), y = 540 - (lines.length - 1) * 44;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><rect width="1000" height="1000" fill="${p.col}"/><path d="M0 1000 1000 0V1000Z" fill="#fff" opacity=".06"/><g font-family="${SF}" fill="#fff" text-anchor="middle">${lines.map((l, i) => `<text x="500" y="${y + i * 92}" font-size="76" font-weight="600">${esc(l)}</text>`).join('')}<text x="500" y="930" font-size="32" opacity=".7">${esc(p.chi)}</text></g></svg>`;
  };
  const G = document.body.dataset.gettone, VERE = new Set(['a-greg-giallo', 'a-greg-orologio', 'r-ire-braccialetto', 'r-regali-ire', 'x-nomi', 'a-incendio', 'a-scatola', 'a-incendio2', 'r-auto', 'x-gruppo', 'q-r1', 'q-a6', 'q-r5', 'q-r4', 'q-r3', 'q-a9', 'q-r11', 'q-a8', 'q-r16', 'q-a12', 'q-r10', 'q-r18', 'q-a3', 'q-a14', 'q-a4', 'q-r12', 'q-a7']);
  const VUOTO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720"><defs><radialGradient id="g" cx="60%" cy="40%"><stop stop-color="#6b4a2a"/><stop offset=".6" stop-color="#2b1d18"/><stop offset="1" stop-color="#0f0b0b"/></radialGradient></defs><rect width="1280" height="720" fill="url(#g)"/></svg>`;
  window.FOTO = {
    vera: id => VERE.has(id), via: id => `/api/t/${G}/prova/${id}`,
    svg(ph) {
      if (!cache.has(ph.id)) cache.set(ph.id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(T[ph.tipo] ? T[ph.tipo](ph.p || {}) : VUOTO));
      return cache.get(ph.id);
    },
    src(ph) { return VERE.has(ph.id) ? FOTO.via(ph.id) : FOTO.svg(ph); },
    img(ph, cls = '') { return `<img class="${cls}" src="${FOTO.src(ph)}" alt="${esc(ph.didascalia || '').replace(/"/g, '&quot;')}" loading="lazy" decoding="async">`; },
  };
})();
