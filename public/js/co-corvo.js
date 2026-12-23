// Il Corvo: le sfaccettature del disegno originale tagliate in pezzi e mosse come una marionetta.
import { livello } from './co-suono.js';
const L = 1208, H = 1080, C = [683, 497];
export const PEZZI = { // contorno, perno, ampiezza del movimento, ritardo
  p1: [[[0, 40], [30, 60], [470, 205], [500, 250], [545, 330], [520, 322], [135, 252], [0, 100]], [600, 420], .055, 0], p2: [[[280, 5], [720, 250], [700, 285], [640, 270], [490, 215], [340, 175], [280, 40]], [690, 420], .045, .5], p3: [[[20, 225], [520, 312], [560, 400], [200, 395], [20, 260]], [600, 440], .05, .9], p4: [[[130, 385], [505, 372], [500, 450], [310, 505], [130, 420]], [600, 470], .045, 1.3], p5: [[[275, 505], [480, 445], [490, 540], [430, 580], [275, 535]], [600, 500], .04, 1.7],
};
const TESTA = [[690, 295], [690, 90], [1208, 90], [1208, 262], [1050, 285], [1000, 345], [860, 372], [780, 300]], BECCO = [[972, 217], [1010, 222], [1085, 219], [1130, 222], [1168, 233], [1165, 252], [1010, 262], [982, 238]];
export const via = (c, p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
export const foglio = f => { const k = document.createElement('canvas'); k.width = L; k.height = H; f(k.getContext('2d')); return k; };
export let pezzi; export const carica = new Promise((ok, no) => { const i = new Image(); i.onload = () => {
  const taglio = p => foglio(c => { via(c, p); c.clip(); c.drawImage(i, 0, 0, L, H); }), togli = (c, p) => { c.globalCompositeOperation = 'destination-out'; via(c, p); c.fill(); c.globalCompositeOperation = 'source-over'; };
  pezzi = { base: foglio(c => { c.drawImage(i, 0, 0, L, H); for (const k in PEZZI) togli(c, PEZZI[k][0]); togli(c, [[690, 250], [690, 80], [1208, 80], [1208, 270], [1000, 290], [850, 330], [770, 290], [705, 290]]); }), testa: foglio(c => { c.drawImage(taglio(TESTA), 0, 0); togli(c, BECCO); }), becco: taglio(BECCO) };
  for (const k in PEZZI) pezzi[k] = taglio(PEZZI[k][0]); ok();
}; i.onerror = no; i.src = '/co/corvo.webp'; });
export class Corvo {
  constructor(tela) { this.t = tela; this.c = tela.getContext('2d'); this.bocca = 0; this.gx = this.gy = 0; this.sx = this.sy = 0; this.ali = 0; this.ciglio = 0; this.prossimo = 2; this.testo = ''; this.frazione = 1; this.allarme = false; this.via = performance.now(); this.inclina = 0; this.tinta = '#d7dee5'; carica.then(() => { this.pronto = true; }, () => {}); }
  guarda(x, y) { this.gx = x; this.gy = y; } sbatti() { this.ali = 1; }
  disegna(ora) {
    if (!this.pronto) return; const c = this.c, t = (ora - this.via) / 1000, w = this.t.width, h = this.t.height, k = Math.min(w / (L + 60), h / (H + 60)); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, (w - L * k) / 2, (h - H * k) / 2);
    const v = livello(); this.bocca += (v - this.bocca) * .5; this.sx += (this.gx - this.sx) * .06; this.sy += (this.gy - this.sy) * .06; this.ali *= .955; const fiato = Math.sin(t * 1.5) * 4;
    if (t > this.prossimo) { this.ciglio = 1; this.prossimo = t + 2 + Math.random() * 5; if (Math.random() < .3) this.inclina = (Math.random() - .5) * .09; } this.ciglio *= .82;
    for (const n in PEZZI) { const [, [px, py], a, r] = PEZZI[n], g = Math.sin(t * 1.1 + r) * a * .45 - this.ali * (.22 + r * .06) * Math.abs(Math.sin(ora / 62)) - this.bocca * a * .5; c.save(); c.translate(px, py + fiato * .5); c.rotate(g); c.drawImage(pezzi[n], -px, -py); c.restore(); }
    c.drawImage(pezzi.base, 0, fiato * .25);
    c.save(); c.translate(835, 325 + fiato * .4); c.rotate(this.sy * .07 + this.inclina * .7 + Math.sin(t * .8) * .008 - this.bocca * .035); c.translate(this.sx * 7 - 835, -325);
    c.save(); c.translate(985, 222); c.rotate(this.bocca * .24); c.fillStyle = '#0a0c0e'; via(c, [[-8, -4], [150, -2], [120, 14], [10, 14]]); c.fill(); c.drawImage(pezzi.becco, -985, -222); c.restore(); c.drawImage(pezzi.testa, 0, 0);
    const o = Math.max(this.ciglio > .25 ? 1 : 0, 0); c.save(); c.translate(945, 181); c.fillStyle = '#14181b'; if (o) { c.beginPath(); c.ellipse(0, 0, 20, 17, 0, 0, 7); c.fill(); c.fillStyle = '#d7dee5'; c.fillRect(-15, 0, 30, 3); } else { c.fillStyle = '#0a0c0e'; c.beginPath(); c.arc(this.sx * 6 + 1, this.sy * 5, 5.5, 0, 7); c.fill(); if (this.allarme) { c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ff4433'; c.beginPath(); c.ellipse(0, 0, 16, 14, 0, 0, 7); c.fill(); } } c.restore(); c.restore();
    this.obiettivo(c, t, fiato * .25);
  }
  // Nell'obiettivo passa il tempo: anello che si consuma, diaframma, cifre
  obiettivo(c, t, dy) {
    c.save(); c.translate(C[0], C[1] + dy); if (this.testo) {
      const r = 148, g = c.createRadialGradient(-50, -60, 10, 0, 0, r); g.addColorStop(0, '#2b3a45'); g.addColorStop(.55, '#0d1419'); g.addColorStop(1, '#040607'); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = g; c.fill(); c.save(); c.clip();
      const ap = .62 + this.bocca * .16; c.strokeStyle = 'rgba(180,200,215,.13)'; c.fillStyle = 'rgba(10,14,17,.75)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { c.save(); c.rotate(i * Math.PI * 2 / 7 + t * .05); c.beginPath(); c.moveTo(r * ap, -r * 1.2); c.lineTo(r * 1.4, -r * 1.2); c.lineTo(r * 1.4, r); c.lineTo(r * ap * .98, r * .5); c.closePath(); c.fill(); c.stroke(); c.restore(); }
      c.globalAlpha = .55; const s = c.createLinearGradient(-90, -110, 20, 20); s.addColorStop(0, 'rgba(210,232,245,.6)'); s.addColorStop(1, 'rgba(210,232,245,0)'); c.fillStyle = s; c.beginPath(); c.ellipse(-48 + this.sx * 8, -62 + this.sy * 8, 66, 36, -.7, 0, 7); c.fill(); c.globalAlpha = 1; c.restore();
      c.lineWidth = 9; c.strokeStyle = 'rgba(215,222,229,.16)'; c.beginPath(); c.arc(0, 0, r - 10, 0, 7); c.stroke(); c.strokeStyle = this.allarme ? '#ff5a45' : this.tinta; c.beginPath(); c.arc(0, 0, r - 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.001, this.frazione)); c.stroke();
      c.fillStyle = this.allarme ? '#ffb3a8' : '#f3f6f8'; c.font = '500 86px Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#000'; c.shadowBlur = 14; const [m, s2] = this.testo.split(':'); if (s2) { c.textAlign = 'right'; c.fillText(m, -9, 5); c.textAlign = 'center'; c.fillText(':', 0, 0); c.textAlign = 'left'; c.fillText(s2, 9, 5); } else c.fillText(this.testo, 0, 5);
    } else { c.globalAlpha = .16 + this.bocca * .5; const g = c.createRadialGradient(-30, -40, 0, 0, 0, 130); g.addColorStop(0, '#bfe4ff'); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 130, 0, 7); c.fill(); }
    c.restore();
  }
}
