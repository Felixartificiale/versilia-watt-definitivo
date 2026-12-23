# Versilia Watt

Il gazzettino della transizione energetica del Comune di Camaiore, sfogliabile online come un
giornale di carta: doppie pagine con effetto sfoglia, articoli, archivio, iscrizione dei soci e
un pannello di redazione per pubblicare i contenuti.

Stack: **Next.js 16** (App Router) · **PostgreSQL** con **Drizzle ORM** · **Tailwind CSS 4**.

---

## 1. Avvio rapido

```bash
npm install
cp .env.example .env        # imposta DATABASE_URL
npx drizzle-kit push        # crea le tabelle
node scripts/seed.mjs       # facoltativo: contenuti di esempio
npm run dev                 # http://localhost:3000
```

Versione definitiva:

```bash
npm run build
npm start
```

Variabili d'ambiente richieste:

| Variabile | Significato |
|---|---|
| `DATABASE_URL` | stringa di connessione PostgreSQL |

Facoltativa: `AUTH_SECRET` per firmare i cookie di sessione dei soci (se assente viene
ricavata da `DATABASE_URL`).

**Da impostare in produzione**: `REDAZIONE_PASSWORD`. Finché vale quella predefinita, che è
pubblica nel codice, il backup con bozze e dati dei soci resta disattivato.

---

## 2. Come è fatta la cartella

```
src/
  app/
    page.tsx                    home + sfogliabile + pannello redazione
    layout.tsx                  font, metadati, stili globali
    globals.css                 tema editoriale, carta, sfogliatura 3D, stampa
    [slug]/page.tsx             pagine del sito: chi-siamo, attivita, riunioni,
                                burocrazia, partner, contattaci, iscriviti,
                                area-riservata
    scarica/page.tsx            archivio copie + backup copiabili come testo
    scarica/testo/[formato]/    JSON / SQL / CSV mostrati come testo (senza download)
    stampa/page.tsx             fascicolo in A4, stampa o "Salva come PDF"
    api/
      articles/[...]            elenco, dettaglio, commenti
      auth/[signup|login|me|logout]  soci: registrazione e sessione
      esporta/                  download diretti (JSON, SQL, CSV, ZIP progetto)
      health/                   verifica di stato
  components/                   libro, pagine, modale articolo, ticker, form, pannello
  db/
    index.ts                    connessione Drizzle
    schema.ts                   tabelle: articles, comments, members
  lib/
    types.ts                    pagine del gazzettino, categorie, formattazione
    pagineSito.ts               testi delle pagine del sito e collegamenti
    auth.ts                     hash password, cookie di sessione
    esporta.ts / pacchetto.ts   generazione dei backup
scripts/
  seed.mjs                      popolamento iniziale (importa pagine-extra)
  pagine-extra.mjs              articoli delle pagine 9, 10 e 11
public/images/                  illustrazione di copertina
```

---

## 3. Il gazzettino

15 facciate: **Sommario**, **Prima pagina**, La CER, Fotovoltaico, Risparmio, Territorio,
Ambiente, Il Comune, Domande, Voci dei soci, Numeri e trasparenza, Agenda,
**Il Bollettino del Sole**, **Retro**, **Quarta di copertina**.

Navigazione:

- frecce `←` `→` della tastiera
- frecce ai lati del foglio, o pulsanti `‹` `›` sotto il libro
- linguette in basso per saltare a una sezione
- swipe su smartphone e tablet

Le pagine del gazzettino sono definite in `src/lib/types.ts` (`PAGES`, `TOTAL_PAGES`); per
aggiungerne una basta estendere la lista e creare il contenuto corrispondente.

---

## 4. Redazione

Il pulsante **✎ Redazione** apre il pannello per:

- creare un articolo scegliendo pagina, categoria, autore e immagine
- **Salva come bozza** (resta in database e non compare nel giornale)
- **Pubblica ora** (va online subito)
- modificare o eliminare articoli esistenti

Bozze e articoli pubblicati sono distinti dal campo `status` della tabella `articles`.

I quattro **contatori della Comunità** (energia condivisa, soci, CO₂ evitata, risparmio)
si modificano dal pannello Redazione e sono salvati nel database, tabella `contatori`:
bollettino, piè di pagina e ticker mostrano gli stessi valori a tutti i visitatori.
La tabella viene creata automaticamente al primo salvataggio.

---

## 5. Soci

`/iscriviti` registra un socio con nome, email e password (hash scrypt con sale). La sessione è
un cookie `httpOnly` firmato con HMAC, valido 30 giorni. `/api/auth/me` restituisce il socio
collegato; `/api/auth/logout` chiude la sessione.

---

## 6. Backup e conservazione

Dalla pagina `/scarica`:

- **Archivio contenuti**: JSON + SQL + CSV + istruzioni, costruito dal browser
- **Progetto completo**: codice, script e illustrazione
- **File singoli**, con la possibilità di **copiare il testo** (via utile quando un ambiente
  blocca i download: `/scarica/testo/json`, `/scarica/testo/sql`, `/scarica/testo/csv`)
- **Giornale in PDF**: `/stampa` → Stampa → Salva come PDF

Ripristino del database:

```bash
psql "$DATABASE_URL" -f versilia-watt-AAAA-MM-GG.sql
```

---

## 7. Pubblicazione

Guida completa: **`DEPLOY.md`**. In sintesi servono un database PostgreSQL (Neon, Supabase,
Railway) e un host (Vercel oppure un server con Docker).

- **Vercel (consigliato)**: importa il repository, imposta `DATABASE_URL` e `AUTH_SECRET`,
  poi esegui `npx drizzle-kit push` una volta puntando al database di produzione.
- **Docker**: `docker compose up -d --build` con `AUTH_SECRET` in `.env.docker`; lo schema
  viene applicato automaticamente all'avvio (`scripts/entrypoint.sh`).
- **Host Node.js**: `npm ci && npx drizzle-kit push && npm run build && npm start`.

Verifica finale: `GET /api/health` deve rispondere `{"ok":true}`.

---

Versilia Watt — Comunità Ecologica di Camaiore
Prudici, condividi, risparmia.
