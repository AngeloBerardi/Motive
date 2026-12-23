// Il Corvo in volo: lo stesso disegno del marchio, tagliato in pezzi. Arriva, si posa sul nome, poi segue il racconto.
import { PEZZI, pezzi, carica, via, foglio } from './co-corvo.js';
const L = 1208, H = 1080, C = [683, 497], SPALLA = [640, 440], ZAMPE = [[610, 800], [700, 742], [800, 742], [1010, 880], [1010, 1080], [560, 1080], [585, 900]];
let corpo, zampe, lente, ala; const scuri = {}, scura = p => foglio(c => { c.drawImage(p, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(5,8,13,.74)'; c.fillRect(0, 0, L, H); }); const pronto = carica.then(() => {
  corpo = foglio(c => { c.drawImage(pezzi.base, 0, 0); c.globalCompositeOperation = 'destination-out'; via(c, ZAMPE); c.fill(); });
  zampe = foglio(c => { via(c, ZAMPE); c.clip(); c.drawImage(pezzi.base, 0, 0); });
  // l'obiettivo torna sopra l'ala, così l'attaccatura non si vede
  lente = foglio(c => { c.beginPath(); c.arc(C[0] + 8, C[1] + 8, 208, 0, 7); c.clip(); c.drawImage(pezzi.base, 0, 0); }); for (const k in PEZZI) scuri[k] = scura(pezzi[k]); ala = true;
});
const morbido = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x), mischia = (a, b, k) => a + (b - a) * k;
// volo: 1 in aria, 0 posato. battito: fase dell'ala
export function dipingi(c, { x, y, h, volo = 0, battito = 0, giro = 0, occhio = 0, t = 0, verso = 1 }) {
  if (!ala) return; const k = h / H, v = morbido(volo), su = Math.sin(battito);
  c.save(); c.translate(x, y); c.scale(k * verso, k); c.rotate(giro + v * .42); c.translate(-C[0], -C[1]);
  // Le penne si aprono a ventaglio: quelle esterne si muovono di più e arrivano dopo
  const penne = lontana => { let i = 0; for (const n in PEZZI) { const [, , a, r] = PEZZI[n], f = Math.sin(battito - i * .16), quieto = Math.sin(t * 1.1 + r) * a * .4, apre = (i - 2) * .05 * v; c.save(); c.translate(SPALLA[0] + (lontana ? 95 : 0), SPALLA[1] - (lontana ? 40 : 0)); c.rotate(quieto * (1 - v) + v * ((lontana ? .3 : -.42) - f * (lontana ? .8 : 1.05) + apre)); const s = 1 + v * (.62 - Math.abs(f) * .1); c.scale(s, s * mischia(1, .62 + .5 * Math.abs(f), v)); c.translate(-SPALLA[0], -SPALLA[1]); c.drawImage((lontana ? scuri : pezzi)[n], 0, 0); c.restore(); i++; } };
  if (v > .02) { c.save(); c.globalAlpha = v; penne(true); c.restore(); }
  if (v < .98) { c.save(); c.translate(720, 780); c.rotate(v * .9); c.scale(1, 1 - v * .5); c.globalAlpha = 1 - v; c.translate(-720, -780); c.drawImage(zampe, 0, 0); c.restore(); }
  c.drawImage(corpo, 0, su * 8 * v);
  c.save(); c.translate(835, 325); c.rotate(-v * .34 + occhio + Math.sin(t * .8) * .008); c.translate(-835, -325); c.drawImage(pezzi.becco, 0, 0); c.drawImage(pezzi.testa, 0, 0); c.restore();
  penne(false); c.drawImage(lente, 0, su * 8 * v); c.restore();
}

/* Il Corvo che segue la pagina. dove(): dà il trespolo del momento { x, y, h } in punti della tela (y = dove poggiano le zampe) */
const PIEDI = .475;
export class Volo {
  constructor(tela, posato = () => {}) { this.tela = tela; this.c = tela.getContext('2d'); this.posato = posato; this.meta = ''; this.v = 1; this.verso = -1; this.fase = 0; this.schegge = []; this.radente = 0; }
  misura() { const d = Math.min(devicePixelRatio || 1, 2); this.d = d; this.w = this.tela.clientWidth; this.a = this.tela.clientHeight; this.tela.width = this.w * d; this.tela.height = this.a * d; }
  vai(meta, durata = 1.5) {
    if (this.meta === meta) return; const primo = !this.meta; this.meta = meta; this.k = 0; this.durata = primo ? 3 : durata; this.primo = primo; this.giu = false;
    this.da = primo ? { x: this.w * 1.08, y: this.a * .3, h: this.a * .07 } : { x: this.x, y: this.y, h: this.h };
  }
  passa() { this.radente = .001; }
  spargi(n) { for (let i = 0; i < n; i++) this.schegge.push({ x: this.x + (Math.random() - .5) * this.h * .7, y: this.y - this.h * Math.random() * .5, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 50, g: Math.random() * 6, vg: (Math.random() - .5) * 7, l: this.h * (.05 + Math.random() * .07), vita: 1.6 + Math.random() }); }
  passo(dt, t, dove) {
    const c = this.c, T = dove(this.meta); c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, this.w, this.a); if (!T) return;
    T.y -= T.h * PIEDI;
    if (this.k < 1) {
      this.k = Math.min(1, this.k + dt / this.durata); const k = this.k, e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, D = this.da, x0 = this.x ?? D.x;
      let x, y;
      if (this.primo) { // giro largo: entra da lontano, attraversa, vira e plana sul nome
        const P = [[D.x, D.y], [this.w * .62, this.a * .02], [T.x - this.w * .3, this.a * .22], [T.x, T.y]], m = 1 - e, b = [m * m * m, 3 * m * m * e, 3 * m * e * e, e * e * e]; x = P.reduce((s, p, i) => s + p[0] * b[i], 0); y = P.reduce((s, p, i) => s + p[1] * b[i], 0);
      } else { x = mischia(D.x, T.x, e); y = mischia(D.y, T.y, e) - Math.sin(e * Math.PI) * Math.min(this.a * .16, Math.hypot(D.x - T.x, D.y - T.y) * .35); }
      const vx = x - x0, vuole = k > .8 ? 1 : Math.abs(vx) < .4 ? this.verso : Math.sign(vx); this.verso += (vuole - this.verso) * Math.min(1, dt * 9);
      this.x = x; this.y = y; this.h = mischia(D.h, T.h, e); this.v = Math.min(morbido(k / .14), 1 - morbido((k - .84) / .16)); if (this.primo && k < .84) this.v = 1;
      if (k === 1) { this.verso = 1; this.spargi(this.primo ? 9 : 4); this.posato(this.meta); }
    } else { this.x = T.x; this.y = T.y; this.h = T.h; this.v = 0; this.verso = 1; }
    this.fase += dt * (this.k > .72 ? 15 : 11);
    const s = Math.abs(this.verso) < .12 ? .12 * (Math.sign(this.verso) || 1) : this.verso;
    if (this.x > -this.h * 2 && this.x < this.w + this.h * 2 && this.y > -this.h * 2 && this.y < this.a + this.h) dipingi(c, { x: this.x, y: this.y, h: this.h, volo: this.v, battito: this.fase, t, verso: s, occhio: this.v ? 0 : Math.sin(t * .5) > .8 ? .07 : 0 });
    // le schegge che perde quando si posa
    this.schegge = this.schegge.filter(p => { p.vita -= dt; if (p.vita <= 0) return false; p.vy += 90 * dt; p.vx *= .99; p.x += (p.vx + Math.sin(p.g) * 25) * dt; p.y += p.vy * dt; p.g += p.vg * dt; c.save(); c.globalAlpha = Math.min(1, p.vita); c.translate(p.x, p.y); c.rotate(p.g); c.scale(1, Math.cos(p.g * 1.7)); c.fillStyle = Math.cos(p.g * 1.7) > 0 ? '#aab6c0' : '#46525c'; c.beginPath(); c.moveTo(0, -p.l); c.lineTo(p.l * .3, p.l * .5); c.lineTo(-p.l * .25, p.l * .8); c.fill(); c.restore(); return true; });
    // il passaggio radente: attraversa lo schermo a un palmo dal naso. Si disegna in piccolo: ingrandito resta sfocato, come da vicino
    if (this.radente) { this.radente += dt / 1.05; if (this.radente >= 1) { this.radente = 0; return; }
      this.lastra ??= Object.assign(document.createElement('canvas'), { width: 420, height: 380 }); const z = this.lastra.getContext('2d'), h = Math.max(this.a, this.w * .5) * 1.7, w = h * 420 / 380;
      z.globalCompositeOperation = 'source-over'; z.clearRect(0, 0, 420, 380); dipingi(z, { x: 215, y: 205, h: 215, volo: 1, battito: 2 + this.radente * 8, giro: -.15 }); z.globalCompositeOperation = 'source-atop'; z.fillStyle = 'rgba(3,5,8,.72)'; z.fillRect(0, 0, 420, 380);
      c.drawImage(this.lastra, mischia(-w, this.w, this.radente), this.a * (.5 - Math.sin(this.radente * 3.1) * .2) - h / 2, w, h); }
  }
}
export { pronto, morbido, mischia };
