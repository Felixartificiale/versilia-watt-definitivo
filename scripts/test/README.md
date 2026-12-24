# Test del Contabile

Questi file servono a **provare il Contabile per intero senza installare PostgreSQL**
(né toccare il database vero di Neon). Usano PGlite, che è un PostgreSQL vero che gira
dentro Node.

## 1. Test della logica e del database (il più rapido)

Prova calcolo dei riparti, quadratura al centesimo, validazione di IBAN e codice fiscale,
e le tabelle del Contabile su un Postgres reale (comprese le regole di cancellazione).

```bash
npm install --no-save @electric-sql/pglite
DATABASE_URL=postgresql://x npx tsx scripts/test/contabile.test.ts
```

Deve concludersi con **TUTTI I TEST SUPERATI**.

## 2. Prova end-to-end dell'app vera (facoltativa)

`pg-shim.mjs` è un piccolo server che parla il protocollo di Postgres appoggiandosi a
PGlite: permette di far girare il sito compilato contro un database vero, in locale.

```bash
npm install --no-save @electric-sql/pglite
npm run build

# terminale 1 — il finto Postgres
PG_PORT=55432 node scripts/test/pg-shim.mjs

# terminale 2 — il sito, collegato a quel database
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/versilia_watt \
REDAZIONE_PASSWORD=prova-redazione-2026 \
AUTH_SECRET=chiave-di-prova-lunga-abbastanza-1234 \
npx next start -p 3100
```

Poi da un terzo terminale si possono chiamare le API come farebbe il browser:

```bash
# login in Redazione (la cassaforte)
curl -s -c /tmp/red.txt -X POST http://127.0.0.1:3100/api/redazione \
  -H "Content-Type: application/json" -d '{"password":"prova-redazione-2026"}'

# creare un account contabile
curl -s -b /tmp/red.txt -X POST http://127.0.0.1:3100/api/contabile/users \
  -H "Content-Type: application/json" \
  -d '{"username":"marco.rossi","displayName":"Marco Rossi","password":"Contabile2026","role":"admin"}'
```

> Questi strumenti sono **solo per le prove in locale**. Non servono in produzione e non
> vengono usati dal sito: il database vero resta quello di Neon.
