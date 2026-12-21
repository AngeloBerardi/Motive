# Motive

Gialli da giocare in casa. Sito, account, libreria, inviti, regia con assistente, telefoni delle vittime, schermo di sala e area di gestione. Gira su un solo Cloudflare Worker, senza framework.

## Dove sta che cosa

| Cartella | Contenuto |
|---|---|
| `src/index.js` | Rotte, sicurezza delle richieste, pulizia notturna |
| `src/api.js` | API del gioco: invitati, telefoni, TV, regia |
| `src/pagine/` | Pagine del sito, dell'area clienti e della gestione |
| `src/gioco/serata.js` | Regole della serata: fasi, buste, permessi, assenze |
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
npm run contenuti:chiudi   # cifra di nuovo in public/c
```

## Lavorare in locale

Serve Node 22 e un file `.dev.vars`:

```
CONTENT_KEY="…"
ADMIN_SETUP_CODE="un-codice-di-prova"
```

```sh
npm install
npm run avvia    # http://localhost:8787
npm run prova    # prova completa, con Chrome installato e un database locale nuovo
```

## Pubblicare

```sh
npx wrangler login
npm run pubblica
```

Segreti del Worker (`npx wrangler secret put NOME`):

| Nome | A che cosa serve |
|---|---|
| `CONTENT_KEY` | Apre i contenuti dei casi. Obbligatorio |
| `ADMIN_SETUP_CODE` | Attiva la gestione su `/gestione/attiva`, una volta sola |
| `RESEND_API_KEY`, `MITTENTE` | Email automatiche. Facoltativi: senza, i link per la password si creano dalla gestione |
| `MODELLO_IA` | Modello Workers AI da provare per primo. Facoltativo |

## Limiti attuali

I casi si prendono gratis: non c'è un sistema di pagamento, e un prodotto con prezzo maggiore di zero non si può acquistare.
