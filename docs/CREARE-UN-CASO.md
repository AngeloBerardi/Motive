# Creare un caso nuovo

Un caso è un solo file JSON. Pagina di presentazione, telefono, TV, tempi, interrogatori e punteggio li fa il motore: non si scrive codice.

Ci sono due formati. Le **indagini di squadra**, da 1 a 6 persone, hanno una storia e una soluzione scritte. Le **feste dal vivo**, da 6 a 30 persone, hanno un’ambientazione scritta e delitti che succedono davvero durante la serata. Murder at Christmas e Camera oscura hanno ancora un loro codice.

## In cinque comandi

```sh
npm run caso nuovo il-mio-caso "Il mio caso"   # parte da un caso piccolo ma completo
npm run caso controlla il-mio-caso             # dice che cosa non va, e lo gioca da solo
npm run caso chiudi il-mio-caso                # lo cifra e prepara la scheda pubblica
npm run avvia                                  # per provarlo
npm run prova:indagine il-mio-caso             # lo gioca nel browser, su un database nuovo
```

I casi in chiaro restano in `casi/aperti/`, fuori dal repository. In `public/n/` va solo la versione cifrata con `CASI_KEY`. La copertina è `public/img/<id>.webp`, 1600×900. Un caso nuovo nasce **nascosto**: si prova e si pubblica da Gestione, Casi.

## Scriverlo in quest'ordine

1. **La verità**, in `cronologia`: ora, chi, dove, che cosa. Il controllo confronta con questa tutti gli orari dei testi.
2. **L'accusa**: chi, come, perché. In `serve` metti le prove che portano a ogni risposta.
3. **Le prove.** Ogni sospettato mente su una cosa precisa, e una prova lo smentisce.
4. **I gesti.** Per ognuno chiediti: che cosa scopre la squadra facendolo davvero? Se la risposta è «niente», toglilo.
5. **Le parole**, alla fine, leggendole ad alta voce.

## I passi

| `tipo` | Che cosa fanno i giocatori | Campi |
|---|---|---|
| `numero`, `parola` | Scrivono la risposta | `risposta` (anche un elenco), `contiene` |
| `scelta` | Scelgono | `opzioni`, `risposta` |
| `ordine` | Mettono in fila | `voci`, `risposta` |
| `oggetto` | Adottano una cosa di casa dal codice a barre. Con `uguale` devono ritrovare proprio quella | `salva`, `nome`, `uguale` |
| `misura` | Cronometrano un gesto. Il loro tempo entra nella storia | `salva`, `min`, `tipico`, `max` |
| `ritmo` | Bussano | `risposta`, come `3-1-2` |
| `silenzio` | Tacciono, e il telefono li ascolta | `secondi` |
| `cerca` | Frugano in una fotografia con il dito | `img`, `alta` (altezza diviso larghezza), `punti` con `x`, `y`, `r` in centesimi e `t`; `serve: true` per i dettagli che contano |
| `coperto` | Girano il telefono e parlano tra loro | `secondi` |

A ogni passo si può aggiungere `mostra`: `specchio` (testo da leggere allo specchio) o `freccia` (da guardare attraverso un bicchiere d'acqua).

Tutti vogliono `t`, `testo`, tre `aiuti` (l'ultimo dice la risposta), `stima` in minuti e di solito `da`: le `prove` che arrivano e quello che il Corvo `dice`.

**Nessuno resta bloccato.** I gesti fisici hanno sempre «Non possiamo farlo», che non costa punti.

## Quando succede qualcosa

`se` si usa per passi, tappe, eventi, persone e accusa. Le condizioni si sommano: `passi`, `prove`, `ammessi`, `minuti` dall'inizio, `dopo` (minuti da un passo), `nomi` (quanti giocatori), `tappa`.

Gli `eventi` sono `chiamata` (il telefono squilla davvero), `messaggio`, `voce` (il Corvo) e `privato` (un segreto per un solo giocatore, il numero `a`).

L'`epilogo` si apre la mattina dopo, all'ora scritta in `ore`.

## Testi che cambiano

`{squadra}` `{nome1}` `{ora}` `{ora-20}` `{giorno}` `{data}` `{annifa:10}` `{misura:giro}` `{oggetto:libro}`

Con `{ora}` un personaggio può dire l'ora che c'è davvero sull'orologio di chi gioca.

## Come si scrive

- Frasi che diresti a un amico. Se leggendo ad alta voce inciampi, spezzala.
- Il Corvo dà del voi, è asciutto, ogni tanto ironico. Non spiega le battute.
- Ogni personaggio parla a modo suo. Coprendo il nome si deve capire chi è.
- Solo i documenti ufficiali possono suonare ufficiali: segnali con `"burocratico": true`.
- Niente frasi da locandina.
- I gesti si fanno in casa, a luci basse: niente fiamme, coltelli, sedie su cui salire, cose da bere o vicini veri da disturbare.

## Le feste dal vivo

Stesso file JSON, con `"tipo": "festa"`. Le regole sono in `src/gioco/festa.js` e non cambiano da una festa all'altra. Si scrivono:

- `apertura`, tre `atti`, `assemblea`, tre `finale` (`presi`, `meta`, `fuga`)
- `personaggi`, trenta: `cognome`, `mestiere` (`cuoco/cuoca` se cambia), `pubblico`, `segreto`. Il segreto diventa il movente se quella persona uccide, quindi va scritto senza «tu»
- `squadre`, cinque nomi, e almeno otto `parole` da far dire agli altri senza che se ne accorgano
- `colpo`: come si uccide, detto a chi deve farlo
- `foto`: nomi presi da `src/lib/foto.js`, dove ogni fotografia ha autore e licenza

- `numeri`: il momento in cui tutta la stanza fa la stessa cosa. Tre tipi: `ballo` (ci si accoppia prima che finisca la musica), `asta` (le squadre comprano lotti a scatola chiusa, vedi `lotti`), `controllo` (uno parla davanti a tutti, gli altri votano se mente). Ogni festa dovrebbe averne uno suo
- `gesti`: cose vere da ottenere dagli altri. Ogni voce ha la richiesta e la frase di conferma, che finisce con «È vero?»
- `frasi`: che cosa dice chi conduce quando qualcuno muore, squilla un telefono, salta la luce

All’inizio ognuno riceve anche il segreto di un altro, senza sapere di chi è. Per questo ogni `segreto` deve far pensare al `mestiere` di chi lo nasconde.

Tre varianti si accendono dal file: `buio` (gli atti in cui salta la luce), `gemma` (un oggetto che passa di tasca in tasca), `recluta` (gli assassini possono far cambiare parte a qualcuno).

### Una cosa che c'è solo lì

Ogni festa deve avere una scheda tutta sua sul telefono. Le regole sono in `src/gioco/unici.js`, i disegni in `public/js/fes-unici.js`. Se ne accende una per caso:

- `camere`: ogni personaggio ha una `stanza` con `comodino`, `armadio` e `valigia`. La valigia allude al segreto senza dirlo. Una volta per atto si entra in una camera e si aprono due cose. Dopo un delitto restano in giro due boccette: una è di chi ha ucciso, l’altra no
- `catalogo`: lotti con `nome`, `epoca`, `testo`, `falso`, `perche` e `fig`. Un falso si tradisce con un dettaglio verificabile nel testo. Le foto si chiamano `cat1`, `cat2` e così via
- `radio`: a ogni atto un messaggio vero in cifra. La chiave è fatta di tre numeri, divisi tra i telefoni

`dire` è la battuta con cui un personaggio attacca discorso. `documento` è come ci si presenta: `chiave`, `paletta` o `passaporto`. Il kit da stampare si impagina con `npm run kit` e non deve contenere segreti.

**Gli indizi non si scrivono.** Nascono dalle risposte vere degli ospiti e da chi ha parlato con chi. Il controllo gioca 24 serate finte e si ferma se una prova vera dice il falso o se un telefono riceve un segreto non suo.

Prova nel browser: `npm run prova:festa <id> 30`.

## Fotografie e voci

I file stanno in `casi/materiali/<id>/<nome>.webp`, `.jpg` o `.mp3`, fuori dal repository. `npm run caso chiudi` li cifra in `public/n/m/` con un nome casuale: il telefono riceve l’indirizzo solo quando la partita ci arriva.

- Una prova può avere `img` e `audio`, con il nome del file. Anche gli eventi hanno `audio`. I volti delle persone si chiamano `volto-<id>`, lo sfondo della TV `sfondo`.
- Le fotografie della TV possono muoversi. Un video muto in tondo si chiama `video-<nome>.mp4` (per esempio `video-copertina.mp4`, `video-sfondo.mp4`). Senza video si può usare un effetto: `foto.effetti` nelle feste, `effetto` nelle indagini. Ci sono `neve`, `pioggia`, `polvere`, `nebbia`, `fuoco@x,y` e `luce@x,y`, con x e y da 0 a 100.
- `battute` collega una frase scritta al suo audio. La frase deve essere identica, senza parti che cambiano come `{squadra}`.
- Nelle feste: `copertina`, `apertura`, `atto1`, `atto2`, `atto3`, `assemblea`, `fine`, `lotto1` e così via.

Se un file manca, il gioco usa il testo o la fotografia d’archivio. Niente si rompe.

Una prova può anche avere `pagine` da sfogliare (`t`, `testo`, `nota` a mano) e `nastro`, cioè messaggi da riascoltare (`testo`, `audio`).

**Una prova mostra fatti, non conclusioni.** Se il testo dice già che cosa significa, chi gioca non ha più niente da scoprire. Meglio due prove che si contraddicono.

### Trucco delle voci

`strumenti/voci/trucco.py` prende una lettura pulita e la mette addosso a una persona: timbro meno regolare, pause diverse, un respiro, una stanza intorno. Ogni personaggio ha la sua ricetta (`corvo`, `olga`, `direttore`, `capotreno`…). `lettore.py` legge un testo in italiano con Kokoro, un modello libero con licenza Apache 2.0: serve per le voci che mancano.
