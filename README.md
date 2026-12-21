# Motive

Gialli da giocare in casa. Sito, account, libreria, inviti, regia con assistente, telefoni delle vittime, schermo di sala e area di gestione. Gira su un solo Cloudflare Worker, senza framework.

## Dove sta che cosa

| Cartella | Contenuto |
|---|---|
| `src/index.js` | Rotte, sicurezza delle richieste, pulizia notturna |
| `src/api.js` | API del gioco: invitati, telefoni, TV, regia |
| `src/pagine/` | Pagine del sito, dell'area clienti e della gestione |
| `src/gioco/serata.js` | Regole della serata: fasi, buste, permessi, assenze |
| `src/gioco/sala.js` | Una partita di Camera oscura: Durable Object con tempo, enigmi, prove e collegamento in tempo reale |
| `src/gioco/sospettati.js` | Interrogatori: risposte scritte per le prove, modello per le domande libere |
| `src/pagine/partite.js` | Pagina del caso, partite, schermo TV e telefono di Camera oscura |
| `public/js/co-*.js` | Schermo (`tv`), telefono (`tel`), suoni sintetizzati e Corvo animato |
| `public/co/voce/` | Le 109 battute del Corvo |
| `src/gioco/motore.js` | Regole comuni a tutti i casi d'indagine nuovi: nessun caso è scritto qui |
| `src/gioco/indagine.js` | Partita in tempo reale di un caso del motore, e campanello delle serate |
| `src/gioco/festa.js` | Regole delle feste dal vivo, da 6 a 30 persone |
| `src/pagine/feste.js`, `public/js/fes-*.js` | Pagine, telefono e schermo delle feste |
| `src/lib/foto.js` | Fotografie di pubblico dominio: autore, licenza, copia nel database |
| `src/pagine/indagini.js` | Pagine dei casi del motore, uguali per tutti |
| `src/casi/indice.json` | Schede pubbliche dei casi del motore, scritte da `npm run caso chiudi` |
| `public/js/ind-*.js` | Telefono (`tel`) e schermo (`tv`) dei casi del motore |
| `src/lib/` | Sessioni, contenuti cifrati, assistente, email |
| `public/` | Stili, script, immagini, caratteri, telefono (`tel/`) |
| `public/c/` | Contenuti riservati dei casi, **cifrati** |
| `migrazioni/` | Schema del database D1 |
| `strumenti/` | Avvio locale, cifratura, stampe, pubblicazione |
| `prove/` | Prova completa nel browser |

## Contenuti riservati

Schede, soluzione, telefoni, fotografie e PDF stanno in `contenuti/aperti/`, che non entra mai nel repository. Nel repository c'è solo la versione cifrata (AES-GCM) in `public/c/`. La chiave è il segreto `CONTENT_KEY`: senza quella i contenuti non si aprono, e se si perde vanno cifrati di nuovo.

```sh
npm run contenuti:apri     # decifra in contenuti/aperti
npm run stampe             # rigenera i PDF e l'archivio
npm run fogli              # rigenera gli otto fogli di Camera oscura
npm run contenuti:chiudi   # cifra di nuovo in public/c
```

I casi del motore stanno in `casi/aperti/` e, cifrati, in `public/n/`. Hanno una chiave loro, `CASI_KEY`. Come si crea un caso: [docs/CREARE-UN-CASO.md](docs/CREARE-UN-CASO.md).

## Lavorare in locale

Serve Node 22 e un file `.dev.vars`:

```
CONTENT_KEY="…"
CASI_KEY="…"
ADMIN_SETUP_CODE="un-codice-di-prova"
```

```sh
npm install
npm run avvia    # http://localhost:8787
npm run prova:motore   # regole, controlli e assistente, in un secondo
npm run prova    # prova completa, con Chrome installato e un database locale nuovo
```

`npm run prova:camera` gioca una partita intera di Camera oscura con uno schermo e un telefono. Vuole anch'essa un database nuovo.

## Camera oscura

Ogni partita è un Durable Object (`Sala`). Lo schermo entra con il codice di sei caratteri, i telefoni con il link del quadrato. Il server decide tempo, prove, errori e finale; i gesti dal vivo (torcia, disco, manopola) passano da telefono a schermo senza essere salvati. Le fotografie si aprono solo quando la partita ci arriva. I sospettati non conoscono la soluzione: il modello riceve soltanto quello che il personaggio può dire, e se non risponde si usano le battute scritte.

Musica, pioggia ed effetti nascono nel browser. La voce del Corvo è sintetica, generata con MiniMax: prima di vendere il caso va verificata la licenza d'uso commerciale del piano usato.

## Aggiornamenti in tempo reale

Le pagine di Murder at Christmas ascoltano un campanello (`/api/campanello/…`) che suona quando la serata cambia. Finché è collegato chiedono lo stato una volta al minuto. Se cade, tornano a chiederlo ogni pochi secondi.

## Pubblicare

```sh
npx wrangler login
npm run pubblica
```

Segreti del Worker (`npx wrangler secret put NOME`):

| Nome | A che cosa serve |
|---|---|
| `CONTENT_KEY` | Apre i contenuti dei casi. Obbligatorio |
| `CASI_KEY` | Apre i casi del motore. Senza, quei casi restano spenti e il resto funziona |
| `ADMIN_SETUP_CODE` | Attiva la gestione su `/gestione/attiva`, una volta sola |
| `RESEND_API_KEY`, `MITTENTE` | Email automatiche. Facoltativi: senza, i link per la password si creano dalla gestione |
| `MODELLO_IA` | Modello Workers AI da provare per primo. Facoltativo |

## Limiti attuali

I casi si prendono gratis: non c'è un sistema di pagamento, e un prodotto con prezzo maggiore di zero non si può acquistare.
