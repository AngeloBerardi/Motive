// Home e «Come funziona»: che cos'è Motive, raccontato con una sola tavola fotografata in cui le luci si accendono mentre si scorre.
import { html } from '../lib/base.js';
import { sito } from './telaio.js';
import { CASI, altriCasi } from './pubbliche.js';

// Tono di ogni caso: colore, effetto sulla fotografia, frase di lancio e formato
const TONO = {
  'vagone-nove': ['#f2b84b', 'nebbia', 'Un treno di spie, una frontiera all’alba. Vince chi mente meglio.', 'festa', 90],
  'ultima-neve': ['#a9cdf0', 'neve', 'Una valanga chiude la strada, l’orchestra suona e qualcuno ha del veleno.', 'festa', 90],
  'lotto-tredici': ['#4fd1a0', 'polvere', 'Un diamante passa di tasca in tasca. Qualcuno muore a ogni rilancio.', 'festa', 90],
  'chi-abitava-qui': ['#e3a869', 'luce@60,30', 'La scena del delitto è casa vostra: porte, muri e libri compresi.', 'indagine', 65],
  'camera-oscura': ['#ff5a45', 'luce@28,32', 'Un fotografo morto, dodici scatti, tre bugiardi.', 'indagine', 60],
  'murder-at-christmas': ['#e86a7e', 'neve', 'Due famiglie, un brindisi, due calici a terra.', 'grande', 240],
};
const FORMATI = {
  indagine: ['Davanti alla TV', 'Da 2 a 5, circa un’ora. Siete gli investigatori.'],
  festa: ['La festa', 'Da 6 a 30, un’ora e mezza. Gli assassini si estraggono a sorte.'],
  grande: ['La grande serata', 'Da 12 a 18, un pomeriggio. Personaggi scritti e due famiglie.'],
};
const casi = async c => {
  const l = [...await altriCasi(c), CASI['camera-oscura'], CASI['murder-at-christmas']];
  return l.map(k => { const [colore, effetto, frase, formato, minuti] = TONO[k.id] || ['#d7dee5', 'polvere', k.presenta?.descrizione || '', 'festa', 90], n = String(k.giocatori).match(/\d+/g).map(Number);
    return { id: k.id, titolo: k.titolo, img: k.img, giocatori: k.giocatori, durata: k.durata, min: n[0], max: n[1] ?? n[0], minuti, colore, effetto, frase, formato, video: k.motore ? `/copertina/${k.id}` : '' }; });
};

/* ---- la tavola: stati di luce e inquadratura li tiene public/js/serata.js ---- */
const palco = html`<div class="palco" aria-hidden="true"><img class="foto" src="/img/scena/tutto.webp" alt="" width="1920" height="1080"><canvas></canvas></div>`;
const atto = ([stato, titolo, testo, extra = ''], i, h = 'h2') => html`<li class="atto" data-stato="${stato}"><div>${h === 'h1' && !i ? html`<h1>${titolo}</h1>` : h === 'h3' ? html`<h3>${titolo}</h3>` : html`<h2>${titolo}</h2>`}<p>${testo}</p>${extra}</div></li>`;
const messaggio = (chi, testo, rosso) => html`<figure class="messaggio${rosso ? ' rosso' : ''}"><figcaption>${chi}</figcaption><blockquote>${testo}</blockquote></figure>`;

const SERATA = [
  ['buio', 'Un giallo da giocare a casa vostra', 'Motive trasforma una sera con gli amici in un’indagine: la TV racconta la storia, i telefoni custodiscono i segreti, e la verità la dovete tirare fuori voi.', html`<p class="scorri">Scorrete: la serata comincia</p>`],
  ['tv', 'La TV apre il caso', 'Video, voce e prove arrivano sullo schermo di casa. Nessuno deve studiare un copione o fare da conduttore.'],
  ['telefoni', 'Ognuno ha il suo segreto', 'Si entra dal telefono, senza installare niente. Quello che leggete lo vedete solo voi.', messaggio('Sul tuo telefono', 'Eri già stato in questa casa. Non dirlo.')],
  ['assassino', 'A qualcuno arriva altro', 'Nelle feste gli assassini si estraggono a sorte fra voi. Nei casi da piccoli gruppi siete invece gli investigatori.', messaggio('Solo per te', 'Sei tu. Uccidi prima del secondo brindisi.', true)],
  ['delitto', 'Poi qualcuno cade', 'La TV annuncia la vittima e mette in tavola una prova. Si parla, si mente, si controllano gli alibi.'],
  ['verdetto', 'Alla fine si vota', 'Fate il nome, e il caso vi racconta come è andata davvero. Poi se ne parla fino a tardi.', html`<p class="azioni"><a class="tasto" href="#casi">Scegliete il caso</a><a class="tasto vuoto" href="/come-funziona">Come funziona</a></p>`],
];

export async function vetrina(c) {
  const L = await casi(c);
  return sito(c, { titolo: 'Motive', pubblica: true, js: ['serata'], css: ['casa'], classe: 'casa', descrizione: 'Motive: gialli da giocare in casa, da 2 a 30 persone. La TV racconta, i telefoni custodiscono i segreti, voi scoprite chi è stato.', corpo: html`
<section class="serata">${palco}<ol class="atti">${SERATA.map((a, i) => atto(a, i, 'h1'))}</ol></section>

<section class="largo locandine" id="casi"><h2>${L.length === 6 ? 'Sei' : L.length} storie, da 2 a 30 persone</h2>
<ul>${L.map(k => html`<li style="--c:${k.colore}"><a href="/casi/${k.id}"><span class="fondo-caso" data-effetto="${k.effetto}" data-video="${k.video}"><img src="${k.img}" alt="" loading="lazy"></span><span class="sopra"><b>${k.titolo}</b><span class="frase">${k.frase}</span><span class="misure">${k.giocatori} giocatori, ${k.durata}</span></span></a></li>`)}</ul></section>

<section class="largo serve"><h2>Che cosa vi serve</h2><dl><div><dt>Uno schermo</dt><dd>Una TV con il browser, oppure un computer sul tavolo.</dd></div><div><dt>I vostri telefoni</dt><dd>Niente da installare: si entra inquadrando un quadrato.</dd></div><div><dt>Una sera</dt><dd>Da un’ora a un pomeriggio intero, secondo la storia che scegliete.</dd></div></dl>
<div class="azioni"><a class="tasto" href="#casi">Scegliete il caso</a></div></section>` });
}

const PASSI = {
  indagine: [['tv', 'Accendete lo schermo', 'Sulla TV scrivete il codice della partita, poi inquadrate il quadrato con il telefono. Da lì il telefono fa da telecomando.'], ['telefoni', 'Guardate la scena', 'Il caso si apre sulla TV. Sul telefono arrivano le prove e le domande da fare ai sospettati.'], ['buio', 'Fate le prove sul serio', 'Rifate un gesto, ascoltate il silenzio, leggete un codice su un libro. Il tempo intanto scorre.'], ['verdetto', 'Date il verdetto', 'Un nome, un modo e un perché. Poi il caso vi racconta come è andata.']],
  festa: [['tv', 'Entrate tutti dal telefono', 'Ognuno inquadra la TV, scrive il nome e risponde a dieci domande su di sé. Serviranno.'], ['assassino', 'Scoprite chi siete', 'Squadra, personaggio, segreto. Qualcuno scopre anche di dover uccidere.'], ['telefoni', 'Parlate, e state attenti', 'Le informazioni si scambiano a voce, con un codice. Anche il veleno passa da lì.'], ['delitto', 'Votate', 'A ogni assemblea la TV mostra le vittime e una prova. Decidete chi arrestare.']],
  grande: [['buio', 'Mandate gli inviti', 'Ogni invitato riceve un link con il suo personaggio, che cosa nasconde e come vestirsi.'], ['delitto', 'Riempite i calici', 'Uno a testa, col nome, in fila sulla credenza. La TV tiene il conto di chi c’è.'], ['telefoni', 'Leggete il Corvo', 'Lettere anonime, due telefoni delle vittime da frugare, una bacheca per famiglia.'], ['verdetto', 'Scoprite la verità', 'Ogni famiglia consegna un verbale. La TV lo mette accanto a come è andata, con le prove vere.']],
};

export async function comeFunziona(c) {
  const L = await casi(c);
  return sito(c, { titolo: 'Come funziona', pubblica: true, js: ['serata'], css: ['casa'], classe: 'casa guida-gioco', descrizione: 'I tre modi di giocare a Motive: davanti alla TV, la festa con assassini estratti a sorte e la grande serata con i personaggi.', corpo: html`
<section class="largo apertura"><h1>Tre modi di finire nei guai</h1><p class="guida">Dipende da quanti siete. Non serve saper recitare né aver già condotto un gioco: tempi, prove e soluzione li tiene il sito.</p>
<nav class="formati" aria-label="I modi di giocare">${Object.entries(FORMATI).map(([k, [t, d]]) => html`<a href="#${k}"><b>${t}</b><span>${d}</span></a>`)}</nav></section>
<section class="serata">${palco}<ol class="atti">${Object.entries(FORMATI).flatMap(([f, [t, d]]) => { const l = L.filter(k => k.formato === f); return l.length ? [html`<li class="atto capo" data-stato="buio" id="${f}"><div><h2>${t}</h2><p>${d}</p><p class="di-qui">${l.map(k => html`<a href="/casi/${k.id}" style="--c:${k.colore}">${k.titolo}</a>`)}</p>${PRIMA[f]}</div></li>`, ...PASSI[f].map((a, i) => atto(a, i, 'h3'))] : []; })}</ol></section>
<section class="largo chiusura"><h2>Se qualcosa va storto</h2><p>Un invitato non viene, la rete cade, un telefono si scarica: si rientra dallo stesso link e la partita è dove l’avevate lasciata. Per il resto c’è la <a href="/assistenza">pagina di assistenza</a>.</p><div class="azioni"><a class="tasto" href="/#casi">Scegliete il caso</a></div></section>` });
}
const PRIMA = {
  indagine: html`<p class="prima"><b>Prima di cominciare:</b> Camera oscura chiede otto fogli stampati. Chi abitava qui niente stampe, ma un libro, un bicchiere d’acqua e uno specchio. La TV per Chi abitava qui è facoltativa.</p>`,
  festa: html`<p class="prima"><b>Prima di cominciare:</b> un telefono carico a testa, una TV o un computer ben visibile e due stanze o un salone. Chi muore continua a giocare da spirito.</p>`,
  grande: html`<p class="prima"><b>Prima di cominciare:</b> circa due ore di preparazione, una stampante, un calice a testa e due telefoni o tablet per le prove. Chi organizza assegna i personaggi dalla propria libreria e poi conduce dalla regia.</p>`,
};
