// Home e «Come funziona»: si parte da quanti siete e da quanto tempo avete, e il caso giusto prende la scena.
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

/* ---- la scena disegnata: un televisore e un telefono che recitano il passo che state leggendo ---- */
const tel = (x, classe = '') => html`<div class="s-tel ${classe}"><i class="s-tacca"></i>${x}</div>`;
const tv = (img, x) => html`<div class="s-tv">${img && html`<img src="/img/${img}.webp" alt="" loading="lazy">`}<div class="s-dentro">${x}</div></div>`;
const SCENE = {
  indagine: [
    ['Accendete lo schermo', 'Sulla TV scrivete il codice della partita, poi inquadrate il quadrato con il telefono. Da lì il telefono è il telecomando.', () => html`${tv('camera-oscura', html`<b class="s-codice">${[...'K7M2QX'].map((l, i) => html`<i style="--i:${i}">${l}</i>`)}</b>`)}${tel(html`<span class="s-mirino"></span><small>Inquadra il quadrato</small>`)}`],
    ['Guardate la scena', 'Il caso si apre sulla TV. Sul telefono arrivano le prove e le domande da fare ai sospettati.', () => html`${tv('chi-abitava-qui', html`<p class="s-didascalia">«La cucina era chiusa dall’interno.»</p>`)}${tel(html`<p class="s-msg">Dov’eri alle nove?</p><p class="s-msg lui">Ero al telefono.</p><p class="s-msg">Con chi?</p><p class="s-msg lui punti"><i></i><i></i><i></i></p>`)}`],
    ['Fate le prove sul serio', 'Rifate un gesto, ascoltate il silenzio, leggete un codice su un libro. Il tempo intanto scorre.', () => html`${tv('camera-oscura', html`<b class="s-tempo">41:07</b><span class="s-barra"><i></i></span>`)}${tel(html`<span class="s-onda">${Array.from({ length: 14 }, (_, i) => html`<i style="--i:${i}"></i>`)}</span><small>Fate silenzio</small>`)}`],
    ['Date il verdetto', 'Un nome, un modo e un perché. Poi il caso vi racconta come è andata.', () => html`${tv('', html`<ul class="s-verdetto"><li style="--i:0">Chi</li><li style="--i:1">Come</li><li style="--i:2">Perché</li></ul>`)}${tel(html`<b class="s-bottone">Accuso</b>`)}`],
  ],
  festa: [
    ['Entrate tutti dal telefono', 'Ognuno inquadra la TV, scrive il nome e risponde a dieci domande su di sé. Serviranno.', () => html`${tv('ultima-neve', html`<span class="s-ospiti">${[...'MELTGASNVRPD'].map((l, i) => html`<i style="--i:${i}">${l}</i>`)}</span>`)}${tel(html`<small>Porti gli occhiali?</small><b class="s-bottone">Sì</b><b class="s-bottone vuoto">No</b>`)}`],
    ['Scoprite chi siete', 'Squadra, personaggio, segreto. Qualcuno scopre anche di dover uccidere.', () => html`${tv('lotto-tredici', html`<p class="s-didascalia">Guardate il vostro telefono. Da soli.</p>`)}${tel(html`<span class="s-carta"><span class="davanti">?</span><span class="dietro">Sei tu<br>l’assassino</span></span>`)}`],
    ['Parlate, e state attenti', 'Le informazioni si scambiano a voce, con un codice. Anche il veleno passa da lì.', () => html`${tv('vagone-nove', html`<p class="s-vittima">Una vittima<br>in carrozza</p>`)}${tel(html`<small>Il tuo codice</small><b class="s-cifre">4 8 1 5</b>`, 'uno')}${tel(html`<small>Scrivi il suo</small><b class="s-cifre scrive">4 8 1 5</b>`, 'due')}`],
    ['Votate', 'A ogni assemblea la TV mostra le vittime e una prova. Decidete chi arrestare.', () => html`${tv('', html`<ul class="s-voti">${[['Marta', 78], ['Elio', 44], ['Pia', 17]].map(([n, v], i) => html`<li style="--v:${v}%;--i:${i}"><span>${n}</span><i></i></li>`)}</ul>`)}${tel(html`<small>Chi arrestiamo?</small><b class="s-bottone">Marta</b><b class="s-bottone vuoto">Elio</b>`)}`],
  ],
  grande: [
    ['Mandate gli inviti', 'Ogni invitato riceve un link con il suo personaggio, che cosa nasconde e come vestirsi.', () => html`${tv('calici', html`<p class="s-didascalia">19 dicembre, ore 15.</p>`)}${tel(html`<small>Sei invitato</small><b class="s-titolo">Diego</b><p class="s-msg lui">Hai un segreto.</p><b class="s-bottone">Ci sarò</b>`)}`],
    ['Riempite i calici', 'Uno a testa, col nome, in fila sulla credenza. La TV tiene il conto di chi c’è.', () => html`${tv('', html`<span class="s-calici">${Array.from({ length: 9 }, (_, i) => html`<i style="--i:${i}"></i>`)}</span>`)}${tel(html`<small>Regia</small><b class="s-bottone">Avanti</b>`)}`],
    ['Leggete il Corvo', 'Lettere anonime, due telefoni delle vittime da frugare, una bacheca per famiglia.', () => html`${tv('', html`<p class="s-lettera">Decima. Se leggete questa, avete già brindato.</p>`)}${tel(html`<p class="s-msg lui">Ti devo parlare.</p><p class="s-msg">Non qui.</p><p class="s-msg lui punti"><i></i><i></i><i></i></p>`)}`],
    ['Scoprite la verità', 'Ogni famiglia consegna un verbale. La TV lo mette accanto a come è andata, con le prove vere.', () => html`${tv('sala-mac', html``)}${tel(html`<small>Verbale</small><b class="s-bottone">Consegna</b>`)}`],
  ],
};
const scena = (f, conTitolo) => html`<div class="storia" data-storia="${f}"><div class="palco-storia" aria-hidden="true">${SCENE[f].map(([, , disegno], i) => html`<div class="quadro${i ? '' : ' su'}">${disegno()}</div>`)}</div><ol class="passi-storia">${SCENE[f].map(([t, x], i) => html`<li class="${i ? '' : 'su'}"><h3>${conTitolo ? '' : ''}${t}</h3><p>${x}</p></li>`)}</ol></div>`;

export async function vetrina(c) {
  const L = await casi(c), primo = L[0];
  return sito(c, { titolo: 'Motive', pubblica: true, js: ['casa'], css: ['casa'], classe: 'casa', descrizione: 'Gialli da giocare in casa, da 2 a 30 persone. Dite quanti siete e quanto tempo avete: il caso giusto lo troviamo noi.', corpo: html`
<section class="scelta" style="--tono:${primo.colore}">
<div class="fondali" aria-hidden="true">${L.map((k, i) => html`<div class="fondale-caso${i ? '' : ' su'}" data-id="${k.id}" data-effetto="${k.effetto}" data-video="${k.video}"><img src="${k.img}" alt=""${i ? html` loading="lazy"` : ''}></div>`)}</div>
<div class="largo"><h1>Qualcuno a tavola ha un movente.</h1>
<div class="domande" hidden><div class="quanti-siete"><label for="n">Stasera siete</label><div class="contatore"><button type="button" data-passo="-1" aria-label="Uno in meno">−</button><output id="n-scritto" for="n">${primo.min}</output><button type="button" data-passo="1" aria-label="Uno in più">+</button></div><input type="range" id="n" min="2" max="30" value="${primo.min}"></div>
<fieldset class="tempo"><legend>e avete</legend>${[['0', 'non importa'], ['65', 'un’ora'], ['90', 'un’ora e mezza'], ['240', 'tutto il pomeriggio']].map(([v, t]) => html`<label><input type="radio" name="tempo" value="${v}"${v === '0' ? html` checked` : ''}><span>${t}</span></label>`)}</fieldset></div>
<div class="risposta" aria-live="polite">${L.map((k, i) => html`<article data-id="${k.id}" data-min="${k.min}" data-max="${k.max}" data-minuti="${k.minuti}" data-colore="${k.colore}" data-titolo="${k.titolo}"${i ? html` hidden` : ''}><h2>${k.titolo}</h2><p>${k.frase}</p><p class="misure"><span>${k.giocatori} giocatori</span><span>${k.durata}</span><span>${FORMATI[k.formato][0]}</span></p><a class="tasto" href="/casi/${k.id}">Entra nel caso</a></article>`)}<p class="nota-scelta"></p></div>
<div class="scorta" role="group" aria-label="Tutti i casi">${L.map((k, i) => html`<button type="button" data-id="${k.id}" aria-pressed="${!i}" style="--c:${k.colore}"><img src="${k.img}" alt="" loading="lazy"><span>${k.titolo}</span></button>`)}</div></div></section>

<section class="largo righello" id="casi"><h2>Sei casi, da due a trenta persone</h2><p>La riga verticale segna quanti siete: chi la tocca fa per voi.</p>
<div class="righe" style="--n:${primo.min}"><div class="asse" aria-hidden="true">${[2, 6, 12, 18, 24, 30].map(n => html`<span style="--x:${n}">${n}</span>`)}</div>
<ul>${[...L].sort((a, b) => a.min - b.min || a.max - b.max).map(k => html`<li data-min="${k.min}" data-max="${k.max}" style="--c:${k.colore};--da:${k.min};--a:${k.max}"><a href="/casi/${k.id}"><img src="${k.img}" alt="" loading="lazy"><span class="nome"><b>${k.titolo}</b><small>${k.giocatori}, ${k.durata}</small></span><span class="pista"><i></i></span></a></li>`)}</ul></div></section>

<section class="largo serate" id="come"><h2>Che cosa succede in salotto</h2>
<div class="formati" role="tablist">${Object.entries(FORMATI).map(([k, [t, d]], i) => html`<button type="button" role="tab" id="t-${k}" aria-controls="p-${k}" aria-selected="${!i}" data-formato="${k}"><b>${t}</b><span>${d}</span></button>`)}</div>
${Object.keys(FORMATI).map((k, i) => html`<div role="tabpanel" id="p-${k}" aria-labelledby="t-${k}" class="pannello${i ? ' altro-pannello' : ''}">${scena(k)}</div>`)}</section>

<section class="largo chiusura"><h2>L’assassino ha già accettato l’invito.</h2><div class="azioni"><a class="tasto" href="#">Scegliete il caso</a><a class="tasto vuoto" href="/come-funziona">Come funziona</a></div></section>` });
}

export async function comeFunziona(c) {
  const L = await casi(c);
  return sito(c, { titolo: 'Come funziona', pubblica: true, js: ['casa'], css: ['casa'], classe: 'casa guida-gioco', descrizione: 'I tre modi di giocare a Motive: davanti alla TV, la festa con assassini estratti a sorte e la grande serata con i personaggi.', corpo: html`
<section class="largo"><h1>Tre modi di finire nei guai</h1><p class="guida">Dipende da quanti siete. Non serve saper recitare né aver già condotto un gioco: tempi, prove e soluzione li tiene il sito.</p>
<nav class="formati" aria-label="I modi di giocare">${Object.entries(FORMATI).map(([k, [t, d]]) => html`<a href="#${k}"><b>${t}</b><span>${d}</span></a>`)}</nav></section>
${Object.entries(FORMATI).map(([f, [t, d]]) => { const l = L.filter(k => k.formato === f); return l.length ? html`<section class="largo capo-formato" id="${f}"><h2>${t}</h2><p>${d}</p><div class="di-qui">${l.map(k => html`<a href="/casi/${k.id}" style="--c:${k.colore}"><img src="${k.img}" alt="" loading="lazy"><span>${k.titolo}</span></a>`)}</div>${scena(f)}${PRIMA[f]}</section>` : ''; })}
<section class="largo chiusura"><h2>Se qualcosa va storto</h2><p>Un invitato non viene, la rete cade, un telefono si scarica: si rientra dallo stesso link e la partita è dove l’avevate lasciata. Per il resto c’è la <a href="/assistenza">pagina di assistenza</a>.</p><div class="azioni"><a class="tasto" href="/">Scegliete il caso</a></div></section>` });
}
const PRIMA = {
  indagine: html`<p class="prima"><b>Prima di cominciare:</b> Camera oscura chiede otto fogli stampati. Chi abitava qui niente stampe, ma un libro, un bicchiere d’acqua e uno specchio. La TV per Chi abitava qui è facoltativa.</p>`,
  festa: html`<p class="prima"><b>Prima di cominciare:</b> un telefono carico a testa, una TV o un computer ben visibile e due stanze o un salone. Chi muore continua a giocare da spirito.</p>`,
  grande: html`<p class="prima"><b>Prima di cominciare:</b> circa due ore di preparazione, una stampante, un calice a testa e due telefoni o tablet per le prove. Chi organizza assegna i personaggi dalla propria libreria e poi conduce dalla regia.</p>`,
};
