// La tavola: cinque fotografie della stessa scena, una per luce, sommate dalla scheda grafica.
// Scorrendo cambiano le luci accese e l'inquadratura. Senza WebGL resta la fotografia intera.
import { $, $$ } from './base.js';
import { anima } from './vivo.js';
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, stretto = matchMedia('(max-width:820px)');

// dove stanno i telefoni nella fotografia (da sinistra, dall'alto): il quarto è quello dell'assassino
const TEL = [[.38, .936], [.4085, .672], [.4257, .515], [.5916, .674], [.5745, .517]];
//          notte candele tv telefoni assassino  delitto   centro    zoom
const STATI = {
  buio:      { l: [.75, 1.1, 0, 0, 0],     d: 0, c: [.38, .55, 1.24] },
  tv:        { l: [.7, .65, 1.15, 0, 0], d: 0, c: [.4, .28, 1.55] },
  telefoni:  { l: [.6, .7, .3, 1.15, 0], d: 0, c: [.42, .7, 1.55] },
  assassino: { l: [.16, .3, 0, 0, 1.3],  d: 0, c: [.52, .82, 1.95] },
  delitto:   { l: [.5, .5, .2, .2, 0],   d: 1, c: [.49, .64, 1.85] },
  verdetto:  { l: [1, 1, 1, 1, 1],       d: 0, c: [.39, .45, 1.14] },
};
const V = `attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;u.y=1.-u.y;gl_Position=vec4(p,0,1);}`;
const F = `precision highp float;varying vec2 u;uniform sampler2D s0,s1,s2,s3,s4,s5;uniform float w[5];uniform float q[5];uniform vec2 tel[5];uniform float d,t,forma;uniform vec3 cam;uniform vec2 copri;
vec3 lin(sampler2D s,vec2 v){vec3 c=texture2D(s,v).rgb;return c*c;}
float caso(vec2 v){return fract(sin(dot(v,vec2(12.99,78.23)))*43758.55);}
void main(){vec2 v=(u-.5)*copri/cam.z+cam.xy;
 float num=0.,den=0.;for(int i=0;i<5;i++){vec2 x=(v-tel[i])*vec2(1.78,1.);float k=exp(-dot(x,x)*160.)+1e-5;num+=k*q[i];den+=k;}
 float f=1.+.09*sin(t*11.3)*sin(t*7.1)+.05*sin(t*23.7);
 vec3 c=lin(s0,v)*w[0]+lin(s1,v)*w[1]*f+lin(s2,v)*w[2]*(1.+.04*sin(t*31.))+lin(s3,v)*w[3]*num/den+lin(s4,v)*w[4];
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
  const nomi = ['base', 'candele', 'tv', 'telefoni', 'assassino', 'dopo'];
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
  const uw = U('w'), uq = U('q'), ud = U('d'), ut = U('t'), uc = U('cam'), uk = U('copri'), uf = U('forma');

  function misura() { const d = Math.min(devicePixelRatio || 1, 1.5); tela.width = Math.round(tela.clientWidth * d); tela.height = Math.round(tela.clientHeight * d); g.viewport(0, 0, tela.width, tela.height); }
  new ResizeObserver(misura).observe(tela); misura();

  const atti = $$('.atto', serata);
  const ora = { l: [0, 0, 0, 0, 0], d: 0, c: [...STATI.buio.c], q: [0, 0, 0, 0, 0] };
  let attivo = 0, da = performance.now(), prima = 0, visto = true, topo = [0, 0];
  new IntersectionObserver(v => { visto = v[0].isIntersecting; if (visto) requestAnimationFrame(giro); }).observe(serata);
  addEventListener('pointermove', e => { topo = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; }, { passive: true });
  function quale() {
    const mira = innerHeight * (stretto.matches ? .78 : .55); let k = 0, m = 1e9;
    atti.forEach((a, i) => { const r = a.firstElementChild.getBoundingClientRect(), x = Math.abs(r.top + r.height / 2 - mira); if (x < m) { m = x; k = i; } });
    if (k !== attivo) { attivo = k; da = performance.now(); }
    atti.forEach((a, i) => a.classList.toggle('su', i === k));
  }
  addEventListener('scroll', quale, { passive: true }); quale();

  function giro(o) {
    if (!visto) return; requestAnimationFrame(giro);
    if (o - prima < 30) return; const dt = Math.min(.1, (o - prima) / 1000); prima = o;
    const nome = atti[attivo].dataset.stato, S = STATI[nome], eta = (o - da) / 1000, piano = 1 - Math.exp(-dt * 2.2), svelto = 1 - Math.exp(-dt * 4.5);
    ora.l = ora.l.map((v, i) => v + (S.l[i] - v) * svelto); ora.d += (S.d - ora.d) * svelto;
    // i telefoni si accendono uno alla volta
    ora.q = ora.q.map((v, i) => v + ((S.l[3] && (nome !== 'telefoni' || eta > .35 + [0, 3, 1, 4, 2][i] * .42) ? 1 : 0) - v) * (1 - Math.exp(-dt * 9)));
    const [x0, y, z0] = S.c, x = stretto.matches ? (nome === 'assassino' ? .6 : nome === 'delitto' ? .57 : .5) : x0, z = stretto.matches ? 1 + (z0 - 1) * .75 : z0;
    ora.c = ora.c.map((v, i) => v + ([x, y, z][i] - v) * piano);
    const forma = tela.width / tela.height, k = forma > 16 / 9 ? [1, 16 / 9 / forma] : [forma / (16 / 9), 1];
    const s = o / 1000, zz = ora.c[2] * (1.015 + .012 * Math.sin(s * .21));
    const stringi = (v, a) => Math.min(1 - a, Math.max(a, v));
    const cx = stringi(ora.c[0] + Math.sin(s * .13) * .004 + topo[0] * .012, k[0] / zz / 2), cy = stringi(ora.c[1] + topo[1] * .008, k[1] / zz / 2);
    g.uniform1fv(uw, ora.l); g.uniform1fv(uq, ora.q); g.uniform1f(ud, ora.d); g.uniform1f(ut, s % 100); g.uniform1f(uf, tela.width);
    g.uniform3f(uc, cx, cy, zz); g.uniform2f(uk, k[0], k[1]); g.drawArrays(g.TRIANGLES, 0, 3);
    serata.classList.add('viva');
  }
  requestAnimationFrame(giro);
}

/* Le locandine dei casi prendono vita quando arrivano in vista */
if (!calmo) { const risparmio = navigator.connection?.saveData, occhio = new IntersectionObserver(v => { for (const x of v) { const f = x.target, video = $('video', f);
  if (x.isIntersecting) { if (!f.dataset.vivo) { f.dataset.vivo = 1; anima(f, { effetto: f.dataset.effetto, video: risparmio ? '' : f.dataset.video }); } else video?.play().catch(() => {}); } else video?.pause(); } }, { threshold: .25 });
  for (const f of $$('.fondo-caso')) occhio.observe(f); }
