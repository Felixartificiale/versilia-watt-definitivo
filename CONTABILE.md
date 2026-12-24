# Contabile dentro Versilia Watt

Il Contabile della CER (riparti GSE, archivio soci, bonifici) vive **dentro** il
sito Versilia Watt, e la **Redazione fa da cassaforte**: è da lì che si creano gli
account dei contabili e si custodiscono IBAN e codici fiscali.

- **Indirizzo del Contabile:** `/contabile`
- **Tasto in alto:** nel gazzettino, **€ Contabile** accanto a ✎ Redazione (apre `/contabile`)
- **Cassaforte:** Redazione → sezione **Contabile** in alto (account contabili e archivio soci)

---

## Chi fa cosa

| Ruolo | Dove entra | Cosa può fare |
|---|---|---|
| **Capo redattore** (tu) | Redazione | Tutto: crea/disattiva gli account dei contabili, gestisce l'archivio soci **con IBAN e codice fiscale**, consulta e stampa il **Registro operazioni per il Consiglio**, scarica e ripristina i backup |
| **Amministratore contabile** | `/contabile` | Riparti, soci (anche IBAN/CF ed eliminazioni), storico e CSV bonifici |
| **Operatore contabile** | `/contabile` | Riparti, soci (senza toccare IBAN/CF e **senza poter eliminare soci né riparti**), storico e CSV bonifici, cambio della propria password |
| **Socio del sito** | gazzettino | Legge e commenta. **Non vede mai** i dati del Contabile |
| **Visitatore** | sito | Solo le pagine pubbliche |

Il capo redattore entra in Contabile **senza un secondo login**: basta essere dentro
la Redazione. Gli altri usano nome utente e password propri.

---

## Prima volta: come si attiva

1. **Pubblica** questo ramo (Vercel fa il deploy).
2. Apri il sito → **Redazione** → bottone **Contabile**.
3. Le tabelle del Contabile si creano **da sole** al primo accesso. Se preferisci farlo a
   mano, incolla `scripts/contabile-setup.sql` nell'**SQL Editor di Neon** e premi **Run**.
4. Crea il primo account contabile in *Contabile · Accessi*.

### Variabili d'ambiente su Vercel

| Variabile | Serve a | Obbligatoria |
|---|---|---|
| `DATABASE_URL` | Database Neon (già presente) | sì |
| `REDAZIONE_PASSWORD` | Password della Redazione | **sì, cambiala subito** |
| `CONTABILE_SESSION_SECRET` | Firma dei cookie dei contabili, 32+ caratteri | consigliata |
| `AUTH_SECRET` | Firma dei cookie dei soci (già in uso) | consigliata |

> **Importante:** se `REDAZIONE_PASSWORD` non è impostata, vale quella scritta nel codice
> (`versilia2026`), che quindi è pubblica. Impostala su Vercel prima di usare il Contabile
> con dati veri.

---

## Uso quotidiano

### 1. Preparare l'archivio soci (Redazione → Contabile → Archivio soci)

Per ogni socio: nome e cognome, email, **POD**, **IBAN**, **codice fiscale**, tipologia
(consumatore / produttore / prosumer), kWh condivisi abituali.

IBAN e codice fiscale sono i dati più delicati: per questo si scrivono **solo** dalla
Redazione (o da un amministratore del Contabile). Un operatore li vede ma non può
modificarli.

### 2. Fare un riparto (Contabile → Nuovo riparto)

1. Titolo, periodo di competenza, importo GSE, eventuale accantonamento %.
2. Criterio di riparto: quote uguali, a kWh, quote personalizzate, **60 e 40**
   (60% ai produttori, 40% ai consumatori, in quote uguali o a kWh), oppure **A celle**
   (per ogni cella di autoconsumo: totale pagato dal GSE, percentuale spettante, casella
   60 e 40, produttore e consumatori agganciati; con più celle in uno stesso riparto e
   consolidamento automatico dei bonifici per socio). Di default nei 60/40 globali i
   **Prosumer** partecipano solo alla quota Produttori (60%), perché immettono in rete
   l'esubero al netto del proprio autoconsumo; se il regolamento della CER lo prevede,
   una casella permette di includerli anche nella quota Consumatori (40%).
3. Spunta i soci beneficiari e controlla i kWh.
4. L'anteprima mostra le quote: **la somma quadra sempre al centesimo**.
5. Salva: il riparto finisce nello storico con la fotografia dei dati di quel momento
   (se un socio cambia IBAN, lo storico vecchio resta com'era).

### 3. Pagare (Contabile → Storico → CSV bonifici)

Il CSV contiene intestatario, **IBAN**, codice fiscale e importo pronto per l'home banking.

---

## Archivio soci via WhatsApp e passaggio di consegne

- **Esporta CSV soci** (Archivio soci): il foglio con tutti i dati, IBAN e CF compresi.
- **Scarica backup JSON**: archivio completo — soci, riparti, quote e account (le password
  sono cifrate, non in chiaro). È **il file da consegnare** a fine mandato.
- **Ripristina un backup**: ricarica tutto. Accetta anche i backup di **Cantabile**
  (`cer-riparto-tip-backup`), quindi i dati del vecchio programma si portano qui senza
  perdere niente. Il ripristino **sostituisce** i dati attuali: scarica prima un backup.

### Trasferire i dati da Cantabile

1. Nel vecchio Cantabile: *Impostazioni → Backup → Esporta* (file `.json`).
2. Qui: *Redazione → Contabile → Archivio soci → Ripristina un backup*.
3. Soci, storico e account arrivano tutti. IBAN e codice fiscale in Cantabile non
   c'erano: li completi qui, socio per socio.

> **Attenzione, dati sensibili.** Il backup contiene IBAN e codici fiscali. Su WhatsApp
> mandalo solo a te stesso o a chi riceve le consegne, e **non** in gruppi. Meglio ancora:
> chiavetta o password del telefono. Conserva il file fuori dal sito.

---

## Come è protetto l'archivio soci

- **Nessun dato del Contabile esce dal sito**: le esportazioni pubbliche (`/api/esporta`)
  contengono solo articoli e pagine. IBAN e CF stanno in tabelle `contabile_*` separate.
- **Ogni API controlla chi sei**: senza accesso risponde 401; le operazioni riservate alla
  Redazione rispondono 403.
- **Password dei contabili** cifrate con scrypt (stesso formato di Cantabile).
- **Cookie** `httpOnly`, 7 giorni per i contabili; sessione Redazione 12 ore.
- **Registro operazioni per il Consiglio (Audit Log)**: ogni accesso, cambio password,
  modifica o eliminazione di socio, riparto salvato o eliminato, download di CSV
  bonifici e backup viene registrato nella tabella `contabile_audit_log` (non
  cancellabile dagli operatori) e stampabile/esportabile dalla cassaforte della Redazione.
- **L'ultimo amministratore** non si può eliminare, così il Contabile non resta senza guida.
- I riparti passano da una **transazione**: o si salva tutto, o niente.

---

## File del Contabile

```
src/lib/contabile.ts            tipi, calcolo riparti, validazione IBAN/CF, CSV
src/lib/contabile-auth.ts       password scrypt, cookie, accessi e permessi
src/lib/contabile-audit.ts      registro operazioni (append-only)
src/lib/contabile-db.ts         creazione automatica delle tabelle
src/lib/contabile-backup.ts     export/import JSON (compatibile Cantabile)
src/app/api/contabile/          API: auth, users, members, distributions, backup, audit
src/app/contabile/page.tsx      schermata di ingresso e pannello
src/components/Contabile*.tsx   dashboard, soci, nuovo riparto, storico, accessi, registro
scripts/contabile-setup.sql    SQL da lanciare a mano su Neon (facoltativo)
```

Tabelle nuove: `contabile_users`, `contabile_members`, `contabile_distributions`,
`contabile_allocations`, `contabile_audit_log`. Nessuna tabella esistente è stata modificata.

---

## Contatori (punto 3 della richiesta)

I contatori della Comunità restano come sono: **quattro caselle** in Redazione →
Gazzettino → *Contatori della Comunità* (energia, CO₂, risparmio, soci), salvate nel
database e mostrate in home. Non sono stati toccati, in attesa di sapere quali numeri
vuoi davvero: quando li definisci, si aggiungono o si tolgono cambiando l'elenco in
`src/lib/contatori.ts`.

## Modifica dei testi (punto 4 della richiesta)

La modifica dei testi **non è stata semplificata**: funziona già in due posti separati —
*Gazzettino* per gli articoli e *Pagine del sito* per Chi siamo, Burocrazia, Partner…
Unirli sarebbe una riscrittura larga proprio della parte che oggi funziona, quindi resta
com'è finché non decidi tu cosa togliere.
