// Home, elenco dei casi e «Come funziona». La home racconta che cos'è Motive con una stanza in cui la luce cambia mentre si scorre;
// i casi stanno in una pagina loro, divisi per modo di giocare; «Come funziona» è la guida pratica.
import { html } from '../lib/base.js';
import { sito } from './telaio.js';
import { CASI, altriCasi } from './pubbliche.js';

// Ogni caso: colore, effetto sulla fotografia, frase di lancio, stile, minuti, che cosa ha solo lui, a chi piace
const TONO = {
  'vagone-nove': ['#f2b84b', 'nebbia', 'Un treno di spie, una frontiera all’alba. Vince chi mente meglio.', 'traditori', 90, 'Una radio che trasmette in cifra: il messaggio si legge solo se tre di voi si dicono il numero giusto.', 'bluffare e tenere il punto quando tutti vi guardano'],
  'ultima-neve': ['#a9cdf0', 'neve', 'Una valanga chiude la strada, l’orchestra suona e qualcuno ha del veleno.', 'traditori', 90, 'Le camere dell’albergo: ci si entra a frugare quando chi ci dorme è distratto.', 'curiosare nelle cose degli altri senza farvi beccare'],
  'lotto-tredici': ['#4fd1a0', 'polvere', 'Un diamante passa di tasca in tasca. Qualcuno muore a ogni rilancio.', 'traditori', 90, 'Aste vere a squadre, con un catalogo pieno di falsi da smascherare.', 'rischiare, rilanciare e litigare sui soldi (finti)'],
  'chi-abitava-qui': ['#e3a869', 'luce@60,30', 'La scena del delitto è casa vostra: porte, muri e libri compresi.', 'indagini', 80, 'Le prove si rifanno con quello che avete in casa: un bicchiere, uno specchio, un libro.', 'alzarvi, provare e toccare con mano'],
  'camera-oscura': ['#ff5a45', 'luce@28,32', 'Un fotografo morto, dodici scatti, tre bugiardi.', 'indagini', 60, 'Un rullino da sviluppare muovendo il telefono, alla luce rossa dello schermo.', 'gli enigmi, i dettagli e gli interrogatori'],
  'murder-at-christmas': ['#e86a7e', 'neve', 'Due famiglie, un brindisi, due calici a terra.', 'personaggi', 240, 'Due telefoni delle vittime da frugare, e le lettere di un anonimo che sa tutto di tutti.', 'travestirvi e restare nella parte per ore'],
};
const STILI = {
  indagini: { nome: 'Tutti dalla stessa parte', corto: 'Una squadra contro il caso', quanti: 'Da 2 a 5', tempo: 'circa un’ora', testo: 'Siete voi gli investigatori. Cercate, provate, interrogate, e alla fine fate un nome. Se sbagliate, sbagliate insieme.', fatti: [['Si gioca', 'insieme, contro il caso'], ['Chi conduce', 'nessuno: fa tutto il gioco'], ['Si rigioca', 'una volta sola, poi con altri amici']] },
  traditori: { nome: 'L’assassino è tra voi', corto: 'Qualcuno di voi mente', quanti: 'Da 6 a 30', tempo: 'un’ora e mezza', testo: 'Il telefono decide in segreto chi uccide. Gli altri devono scoprirlo parlando, prima di finire sulla lista. Chi muore torna da spirito e continua a giocare.', fatti: [['Si gioca', 'a squadre, con dei traditori in mezzo'], ['Chi conduce', 'uno di voi preme i tasti, e gioca anche lui'], ['Si rigioca', 'quante volte volete: cambia tutto']] },
  personaggi: { nome: 'Ognuno ha una parte', corto: 'Una storia da recitare', quanti: 'Da 12 a 18', tempo: 'quattro ore', testo: 'Personaggi scritti uno per uno, con segreti, parenti e conti in sospeso. Si arriva già vestiti, e si resta nella parte fino alla fine.', fatti: [['Si gioca', 'due famiglie, una contro l’altra'], ['Chi conduce', 'due di voi, che fanno anche le vittime'], ['Si rigioca', 'con un altro gruppo']] },
};
const COPERTINE = { indagini: '/img/modi/indagini.webp', traditori: '/img/modi/traditori.webp', personaggi: '/img/modi/personaggi.webp' };
const casi = async c => [...await altriCasi(c), CASI['camera-oscura'], CASI['murder-at-christmas']].map(k => {
  const [colore, effetto, frase, stile, minuti, solo = '', piace = ''] = TONO[k.id] || ['#d7dee5', 'polvere', k.presenta?.descrizione || '', k.tipo === 'festa' ? 'traditori' : 'indagini', 90], n = String(k.giocatori).match(/\d+/g).map(Number);
  return { id: k.id, titolo: k.titolo, img: k.img, giocatori: k.giocatori, durata: k.durata, min: n[0], max: n[1] ?? n[0], minuti, colore, effetto, frase, stile, solo, piace, video: k.motore ? `/copertina/${k.id}` : '' }; });
const gruppi = L => Object.entries(STILI).map(([id, s]) => [id, s, L.filter(k => k.stile === id)]).filter(g => g[2].length);
const fondo = k => html`<span class="fondo-caso" data-effetto="${k.effetto}" data-video="${k.video}"><img src="${k.img}" alt="" loading="lazy"></span>`;

/* ---- home: luci, ore del giorno, inquadratura e volo del Corvo li tiene public/js/serata.js ---- */
const palco = html`<div class="palco" aria-hidden="true"><img class="foto" src="/img/scena/tutto.webp" alt="" width="1920" height="1280"><canvas></canvas><canvas class="volo"></canvas></div>`;
const messaggio = (chi, testo, rosso) => html`<figure class="messaggio${rosso ? ' rosso' : ''}"><figcaption>${chi}</figcaption><blockquote>${testo}</blockquote></figure>`;
const RACCONTO = [
  ['quando', 'Quando vi va', 'Una mattina di pioggia, il dopopranzo della domenica, una sera in cui non danno niente. Basta avere qualcuno con cui giocare.', html`<ol class="ore"><li>Mattina</li><li>Pomeriggio</li><li>Sera</li></ol>`],
  ['tv', 'La TV apre il caso', 'Video, voci e prove arrivano sullo schermo di casa. Nessuno deve studiare le regole prima.'],
  ['telefoni', 'Ognuno ha il suo segreto', 'Si entra dal telefono, senza installare niente. Quello che leggete lo vedete solo voi.', messaggio('Sul tuo telefono', 'Eri già stato in questa casa. Non dirlo.')],
  ['assassino', 'A qualcuno arriva altro', 'In certi casi l’assassino è uno di voi, e lo sa solo lui. In altri siete tutti dalla stessa parte.', messaggio('Solo per te', 'Sei tu. Non farti scoprire.', true)],
  ['delitto', 'Poi qualcuno cade', 'Si parla, si mente, si controllano gli alibi. Le prove finiscono sul tavolo una alla volta.'],
  ['verdetto', 'Alla fine fate un nome', 'E il caso vi racconta com’è andata davvero.', html`<p class="azioni"><a class="tasto" href="/casi">Scegliete un caso</a><a class="tasto vuoto" href="/come-funziona">Come funziona</a></p>`],
];
export async function vetrina(c) {
  const L = await casi(c);
  return sito(c, { titolo: 'Motive', pubblica: true, js: ['serata'], css: ['casa'], classe: 'casa', descrizione: 'Motive: gialli da giocare a casa con chi volete, da 2 a 30 persone. La TV racconta la storia, i telefoni custodiscono i segreti, voi scoprite chi è stato.', corpo: html`
<section class="serata">${palco}<ol class="atti"><li class="atto" data-stato="corvo"><div><div class="nome" aria-hidden="true"><i><img src="/img/corvo.webp" alt="" width="302" height="270"></i><img class="scritta" src="/img/scritta.webp" alt="" width="870" height="180"></div><h1>Gialli da giocare insieme, a casa vostra</h1><p>Avete voglia di fare qualcosa di diverso? C’è un caso aperto e tocca a voi risolverlo. Bastano due persone, si arriva a trenta.</p><p class="scorri">Scorrete</p></div></li>
${RACCONTO.map(([stato, titolo, testo, extra = '']) => html`<li class="atto" data-stato="${stato}"><div><h2>${titolo}</h2><p>${testo}</p>${extra}</div></li>`)}</ol></section>

<section class="largo modi"><h2>Come vi va di giocare?</h2><ul>${gruppi(L).map(([id, s, l]) => html`<li><a href="/casi#${id}"><span class="foto-modo"><img src="${COPERTINE[id]}" alt="" width="864" height="1152" loading="lazy"></span><span><b>${s.nome}</b><em>${s.quanti}, ${s.tempo}</em><span>${s.testo}</span><i>${l.length === 1 ? 'Un caso' : `${['', '', 'Due', 'Tre', 'Quattro', 'Cinque'][l.length] || l.length} casi`}</i></span></a></li>`)}</ul></section>

<section class="largo serve"><h2>Che cosa serve</h2><dl><div><dt>Uno schermo</dt><dd>La TV del salotto, oppure un computer appoggiato sul tavolo.</dd></div><div><dt>I vostri telefoni</dt><dd>Niente da installare: si inquadra un quadrato e si è dentro.</dd></div><div><dt>Qualcuno con cui giocare</dt><dd>Un’amica, i colleghi, tutta la famiglia. Il caso giusto cambia con quanti siete.</dd></div></dl>
<div class="azioni"><a class="tasto" href="/casi">Guardate i casi</a></div></section>` });
}

/* ---- elenco dei casi, per modo di giocare ---- */
export async function elenco(c) {
  const G = gruppi(await casi(c));
  return sito(c, { titolo: 'I casi', pubblica: true, js: ['casi'], css: ['casa'], classe: 'casa casi', descrizione: 'Tutti i gialli di Motive divisi per modo di giocare: indagini di squadra, giochi con un traditore e storie con i personaggi, da 2 a 30 persone.', corpo: html`
<section class="largo apertura"><h1>I casi</h1><p class="guida">Non si giocano tutti allo stesso modo. Diteci quanti siete e quanto tempo avete, al resto pensiamo noi.</p>
<form class="filtro" hidden><label for="quanti">Siamo in <output for="quanti">tanti o pochi</output></label><input type="range" id="quanti" min="1" max="30" value="1"><fieldset><legend>Abbiamo</legend>${[[999, 'Tutto il tempo'], [90, 'Un’ora e mezza'], [60, 'Un’ora']].map(([v, t], i) => html`<label><input type="radio" name="tempo" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`)}</fieldset><p role="status"></p></form></section>
${G.map(([id, s, l]) => html`<section class="stile" id="${id}"><div class="largo"><header><h2>${s.nome}</h2><p>${s.testo}</p><dl>${s.fatti.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl></header>
<ul>${l.map(k => html`<li style="--c:${k.colore}" data-min="${k.min}" data-max="${k.max}" data-minuti="${k.minuti}"><a href="/casi/${k.id}">${fondo(k)}<span class="sopra"><b>${k.titolo}</b><span class="misure">${k.giocatori} persone, ${k.durata}</span></span></a><div><p class="frase">${k.frase}</p>${k.solo && html`<p><strong>Solo qui.</strong> ${k.solo}</p><p><strong>Fa per voi se</strong> vi piace ${k.piace}.</p>`}</div></li>`)}</ul></div></section>`)}
<section class="largo chiusura"><h2>Indecisi?</h2><p>In due o tre cominciate da una indagine: si impara giocando. Se siete tanti e volete ridere, prendete un caso con l’assassino tra voi.</p><div class="azioni"><a class="tasto vuoto" href="/come-funziona">Come si gioca, passo per passo</a></div></section>` });
}

/* ---- guida pratica ---- */
const GUIDA = {
  indagini: { passi: [['tv', 'i1', 'Collegate lo schermo', 'Sulla TV aprite HOST/tv e scrivete il codice della partita. Poi inquadrate il quadrato con il telefono.'], ['tv', 'i2', 'Ascoltate com’è andata', 'Il caso si presenta da solo: chi è morto, dove, chi c’era. Mettetevi comodi.'], ['tv', 'i3', 'Mettete le mani sulle prove', 'Il telefono diventa quello che serve: una torcia, una vaschetta, una lente. Le cose da fare sono vere, non solo da leggere.'], ['tel', 'i4', 'Parlate con chi sa', 'Scrivete le domande con parole vostre. I sospettati rispondono, e qualcuno mente.']],
    fine: 'Quando siete sicuri fate un nome, un modo e un perché. Il caso vi dice quanto ci siete andati vicino.', serve: ['Un telefono carico', 'Una TV o un computer. In «Chi abitava qui» se ne può fare a meno', '«Camera oscura»: otto fogli da stampare', '«Chi abitava qui»: un libro, un bicchiere d’acqua, uno specchio'], prima: '5 o 10 minuti' },
  traditori: { passi: [['tv', 't1', 'Entrate tutti', 'Ognuno inquadra lo schermo, scrive il nome e risponde a qualche domanda su di sé. Quelle risposte diventeranno indizi.'], ['tel', 't2', 'Leggete chi siete, di nascosto', 'Un personaggio, una squadra, un segreto. Qualcuno scopre anche di dover uccidere.'], ['tel', 't3', 'Alzatevi e parlate', 'Per scambiarsi informazioni ci si dice un codice a voce, di persona. Attenti a chi lo date.'], ['tv', 't4', 'Riunitevi e votate', 'Lo schermo mostra chi è morto e un indizio su chi è stato. Se siete d’accordo, scatta l’arresto.']],
    fine: 'Si va avanti per tre atti. Alla fine lo schermo racconta chi ha ucciso chi, minuto per minuto.', serve: ['Un telefono carico a testa', 'Una TV o un computer che vedano tutti', 'Un po’ di spazio per muoversi, meglio due stanze', 'Se volete, il kit da stampare che trovate con il caso'], prima: '10 minuti' },
  personaggi: { passi: [['tel', 'p1', 'Mandate gli inviti', 'Qualche giorno prima assegnate le parti. Ognuno riceve un link con chi è, che cosa nasconde e come vestirsi.'], ['tv', 'p2', 'Preparate la stanza', 'Un calice a testa con il nome, in fila. Lo schermo tiene il conto di chi c’è e di quanto manca.'], ['tel', 'p3', 'Frugate e confrontate', 'Lettere anonime, i telefoni delle vittime, una bacheca per famiglia. Ogni round porta qualcosa di nuovo.'], ['tv', 'p4', 'Scrivete il verbale', 'Ogni famiglia consegna una sola versione, senza ripensamenti.']],
    fine: 'Lo schermo mette i verbali accanto alla verità, con le prove vere.', serve: ['Due persone che fanno le vittime e poi conducono', 'Una stampante o una copisteria: circa 80 fogli', 'Un calice a testa e qualcosa da brindare', 'Due telefoni o tablet per le prove'], prima: '2 ore' },
};
const INTOPPI = [['Manca qualcuno', 'Con l’assassino tra voi si gioca con chi c’è. Nelle storie con i personaggi il gioco vi dice quali parti si possono togliere.'], ['Si scarica un telefono', 'Riaprite lo stesso link su un altro: la partita è dove l’avevate lasciata.'], ['Cade la rete', 'La partita aspetta. Appena torna la connessione, ricaricate la pagina.'], ['La TV non apre il sito', 'Collegate un computer con il cavo HDMI, oppure appoggiatelo sul tavolo.'], ['Siete bloccati', 'Nelle indagini e nelle storie con i personaggi ci sono gli aiuti, dal più leggero al più chiaro. Chiederli non è barare.']];
export async function comeFunziona(c) {
  const G = gruppi(await casi(c));
  return sito(c, { titolo: 'Come funziona', pubblica: true, css: ['casa'], classe: 'casa manuale', descrizione: 'Che cosa serve per giocare a Motive e che cosa succede, passo per passo, nei tre modi di giocare.', corpo: html`
<section class="largo testata"><h1>Come funziona</h1><p>Scegliete il modo di giocare: qui sotto c’è che cosa succede, che cosa serve e quanto ci vuole. Le immagini vengono dai giochi, senza anticipare niente.</p></section>
<div class="largo linguette">${G.map(([id], i) => html`<input type="radio" name="modo" id="m-${id}"${i ? '' : ' checked'}>`)}<div class="scelta">${G.map(([id, s]) => html`<label for="m-${id}"><b>${s.nome}</b><span>${s.quanti}, ${s.tempo}</span></label>`)}</div>
${G.map(([id, s, l]) => { const g = GUIDA[id]; return html`<section class="modo" data-modo="${id}"><h2>${s.nome}</h2><ol>${g.passi.map(([dove, img, t, d]) => html`<li class="${dove}"><figure><img src="/img/guida/${img}.webp" alt="" loading="lazy"><figcaption>${dove === 'tv' ? 'Sullo schermo' : 'Sul telefono'}</figcaption></figure><div><h3>${t}</h3><p>${d.replace('HOST', c.url.host)}</p></div></li>`)}</ol><p class="fine">${g.fine}</p>
<div class="scheda"><div><h3>Tenete pronto</h3><ul>${g.serve.map(x => html`<li>${x}</li>`)}</ul></div><dl><div><dt>Preparazione</dt><dd>${g.prima}</dd></div><div><dt>Partita</dt><dd>${s.tempo}</dd></div><div><dt>Chi conduce</dt><dd>${s.fatti[1][1]}</dd></div></dl><div><h3>I casi</h3><p>${l.map(k => html`<a href="/casi/${k.id}">${k.titolo}</a>`)}</p></div></div></section>`; })}</div>
<section class="largo intoppi"><h2>Se qualcosa va storto</h2><dl>${INTOPPI.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl><p>Non basta? C’è l’<a href="/assistenza">assistenza</a>, e le <a href="/domande">domande più comuni</a>.</p><div class="azioni"><a class="tasto" href="/casi">Guardate i casi</a></div></section>` });
}
