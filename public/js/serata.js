// Il salotto: sette fotografie della stessa stanza, una per luce, sommate dalla scheda grafica.
// Scorrendo cambiano le luci accese, l'ora del giorno e l'inquadratura. Il Corvo vola sopra tutto questo.
// Senza WebGL, o con le animazioni spente, resta la fotografia intera con il logo fermo.
import { $, $$ } from './base.js';
import { Volo, pronto } from './volo.js';
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, stretto = matchMedia('(max-width:820px)');

// Punti della fotografia (da sinistra, dall'alto): i telefoni, il quarto è quello dell'assassino, e il bordo della TV dove si posa il Corvo
const TEL = [[.3693, .9641], [.3628, .7671], [.3984, .6477], [.6151, .9472], [.6333, .7306]], TRESPOLO = [.585, .2215], LATI = 3 / 2;
//          notte lampada tv telefoni assassino  sole      delitto   centro    zoom
const STATI = {
  corvo:     { l: [1, 1.7, .5, 0, 0],   g: 0, d: 0, c: [.36, .5, 1.12] },
  quando:    { l: [1, 1.5, .2, 0, 0],     g: 1, d: 0, c: [.42, .44, 1.04] },
  tv:        { l: [.7, .22, 1.2, 0, 0],     g: 0, d: 0, c: [.4, .3, 1.75] },
  telefoni:  { l: [.55, .5, .3, 1.2, 0],   g: 0, d: 0, c: [.4, .8, 1.6] },
  assassino: { l: [.16, .1, 0, 0, 1.35],   g: 0, d: 0, c: [.5, .92, 2.05] },
  delitto:   { l: [.5, .4, .2, .2, 0],     g: 0, d: 1, c: [.5, .74, 1.8] },
  verdetto:  { l: [1.1, 1.5, 1.1, 1, .4],  g: 0, d: 0, c: [.4, .4, 1.2] },
};
// le ore del giorno: colore del sole, e quanto restano accese le luci di casa
const ORE = [{ s: [1.9, 1.5, 1.05], l: .1 }, { s: [1.75, 1.75, 1.72], l: .08 }, { s: [.05, .05, .09], l: 1 }];
const V = `attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0,1);}`;
const F = `precision highp float;varying vec2 u;uniform sampler2D s0,s1,s2,s3,s4,s5,s6;uniform vec3 sole;uniform float w[5];uniform float q[5];uniform vec2 tel[5];uniform float d,t,forma;uniform vec3 cam;uniform vec2 copri;
vec3 lin(sampler2D s,vec2 v){vec3 c=texture2D(s,v).rgb;return c*c;}
float caso(vec2 v){return fract(sin(dot(v,vec2(12.99,78.23)))*43758.55);}
void main(){vec2 v=(u-.5)*copri/cam.z+cam.xy;
 float num=0.,den=0.;for(int i=0;i<5;i++){vec2 x=(v-tel[i])*vec2(1.5,1.);float k=exp(-dot(x,x)*190.)+1e-5;num+=k*q[i];den+=k;}
 float f=1.+.09*sin(t*11.3)*sin(t*7.1)+.05*sin(t*23.7);
 vec3 c=lin(s0,v)*w[0]+lin(s1,v)*w[1]*f+lin(s2,v)*w[2]*(1.+.04*sin(t*31.))+lin(s3,v)*w[3]*num/den+lin(s4,v)*w[4]+lin(s6,v)*sole;
 c=mix(c,lin(s5,v)*(.9+.1*f),d);
 c=c*(1.+c*.12)/(1.+c*.1);
 vec2 o=u-.5;c*=1.-dot(o,o)*.55;
 c=sqrt(max(c,0.))+(caso(u*forma+fract(t))-.5)*.022;
 gl_FragColor=vec4(c,1);}`;

const serata = $('.serata');
if (serata && !calmo) avvia().catch(() => {});

async function avvia() {
  const tela = $('.palco canvas', serata), g = tela.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  if (!g) return;
  const nomi = ['base', 'lampada', 'tv', 'telefoni', 'assassino', 'dopo', 'giorno'];
  const foto = await Promise.all(nomi.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `/img/scena/${n}.webp`; })));
  const P = g.createProgram();
  for (const [tipo, testo] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]]) { const s = g.createShader(tipo); g.shaderSource(s, testo); g.compileShader(s); g.attachShader(P, s); }
  g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return; g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const U = n => g.getUniformLocation(P, n);
  foto.forEach((img, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture());
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img); g.uniform1i(U('s' + i), i); });
  g.uniform2fv(U('tel'), TEL.flat());
  const uw = U('w'), uq = U('q'), ud = U('d'), ut = U('t'), uc = U('cam'), uk = U('copri'), uf = U('forma'), us = U('sole');
  const cielo = $('.palco .volo', serata), posto = $('.nome i', serata), volo = new Volo(cielo, () => serata.classList.add('posato')), ore = $$('.ore li', serata); let corvo = false;
  pronto.then(() => { corvo = true; serata.classList.add('in-volo'); });

  function misura() { const d = Math.min(devicePixelRatio || 1, 1.5); tela.width = Math.round(tela.clientWidth * d); tela.height = Math.round(tela.clientHeight * d); g.viewport(0, 0, tela.width, tela.height); volo.misura(); }
  new ResizeObserver(misura).observe(tela); misura();

  const atti = $$('.atto', serata);
  const ora = { l: [0, 0, 0, 0, 0], d: 0, c: [...STATI.corvo.c], q: [0, 0, 0, 0, 0], s: [0, 0, 0] };
  let attivo = 0, da = performance.now(), prima = 0, visto = true, topo = [0, 0];
  new IntersectionObserver(v => { visto = v[0].isIntersecting; if (visto) requestAnimationFrame(giro); }).observe(serata);
  addEventListener('pointermove', e => { topo = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; }, { passive: true });
  function quale() {
    const mira = innerHeight * (stretto.matches ? .78 : .55); let k = 0, m = 1e9;
    atti.forEach((a, i) => { const r = a.firstElementChild.getBoundingClientRect(), x = Math.abs(r.top + r.height / 2 - mira); if (x < m) { m = x; k = i; } });
    if (k !== attivo) { attivo = k; da = performance.now(); if (corvo && atti[k].dataset.stato === 'delitto') volo.passa(); }
    atti.forEach((a, i) => a.classList.toggle('su', i === k));
  }
  addEventListener('scroll', quale, { passive: true }); quale();

  function giro(o) {
    if (!visto) return; requestAnimationFrame(giro);
    if (o - prima < 30) return; const dt = Math.min(.1, (o - prima) / 1000); prima = o;
    const nome = atti[attivo].dataset.stato, S = STATI[nome], eta = (o - da) / 1000, piano = 1 - Math.exp(-dt * 2.2), svelto = 1 - Math.exp(-dt * 4.5);
    // mattina, pomeriggio, sera: girano da sole finché si resta su quel passo
    const quando = Math.floor(eta / 2.8) % 3, O = S.g ? ORE[quando] : null, lento = 1 - Math.exp(-dt * 2.6);
    ora.s = ora.s.map((v, i) => v + ((O ? O.s[i] : 0) - v) * lento); if (O) ore.forEach((x, i) => x.classList.toggle('su', i === quando));
    ora.l = ora.l.map((v, i) => v + (S.l[i] * (O && i < 3 ? O.l : 1) - v) * (O ? lento : svelto)); ora.d += (S.d - ora.d) * svelto;
    // i telefoni si accendono uno alla volta
    ora.q = ora.q.map((v, i) => v + ((S.l[3] && (nome !== 'telefoni' || eta > .35 + [0, 3, 1, 4, 2][i] * .42) ? 1 : 0) - v) * (1 - Math.exp(-dt * 9)));
    const [x0, y, z0] = S.c, x = stretto.matches ? (nome === 'assassino' ? .6 : nome === 'delitto' ? .55 : nome === 'corvo' ? .42 : .5) : x0, z = stretto.matches ? 1 + (z0 - 1) * .75 : z0;
    ora.c = ora.c.map((v, i) => v + ([x, y, z][i] - v) * piano);
    const forma = tela.width / tela.height, k = forma > LATI ? [1, LATI / forma] : [forma / LATI, 1];
    const s = o / 1000, zz = ora.c[2] * (1.015 + .012 * Math.sin(s * .21));
    const stringi = (v, a) => Math.min(1 - a, Math.max(a, v));
    const cx = stringi(ora.c[0] + Math.sin(s * .13) * .004 + topo[0] * .012, k[0] / zz / 2), cy = stringi(ora.c[1] + topo[1] * .008, k[1] / zz / 2);
    g.uniform1fv(uw, ora.l); g.uniform1fv(uq, ora.q); g.uniform1f(ud, ora.d); g.uniform3fv(us, ora.s); g.uniform1f(ut, s % 100); g.uniform1f(uf, tela.width);
    g.uniform3f(uc, cx, cy, zz); g.uniform2f(uk, k[0], k[1]); g.drawArrays(g.TRIANGLES, 0, 3);
    serata.classList.add('viva');
    if (!corvo) return;
    // sul nome finché si resta all'inizio, poi sul bordo della TV, seguendo l'inquadratura
    volo.vai(attivo ? 'tv' : 'nome');
    volo.passo(dt, s, meta => { const R = cielo.getBoundingClientRect();
      if (meta === 'nome') { const r = posto.getBoundingClientRect(); return { x: r.left + r.width / 2 - R.left, y: r.bottom - R.top, h: r.height }; }
      const w = tela.clientWidth, a = tela.clientHeight, alto = .135 * zz / k[1] * a;
      return { x: ((TRESPOLO[0] - cx) * zz / k[0] + .5) * w, y: ((TRESPOLO[1] - cy) * zz / k[1] + .5) * a + alto * .02, h: alto }; });
  }
  requestAnimationFrame(giro);
}
