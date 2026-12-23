import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { generaCsv, generaDumpSql, raccogliDati } from "@/lib/esporta";

// Il pacchetto viene incorporato nell'HTML della pagina /scarica: così il
// browser può costruire i file da solo, senza fare richieste di rete (che
// l'anteprima protetta blocca con 403).

export type FileTesto = { percorso: string; contenuto: string };

const CARTELLE = ["src", "scripts"];
const FILE_RADICE = [
  "README.md",
  "DEPLOY.md",
  "Dockerfile",
  "docker-compose.yml",
  "vercel.json",
  ".dockerignore",
  "package.json",
  "tsconfig.json",
  "next.config.ts",
  "postcss.config.mjs",
  "eslint.config.mjs",
  "drizzle.config.json",
];
const ESTENSIONI = new Set([".ts", ".tsx", ".mjs", ".css", ".json"]);

async function raccogliCartella(cartella: string, relativo: string): Promise<FileTesto[]> {
  const voci = await readdir(cartella, { withFileTypes: true }).catch(() => []);
  const accumulati: FileTesto[] = [];

  for (const voce of voci) {
    if (voce.name.startsWith(".")) continue;
    const assoluto = path.join(cartella, voce.name);
    const percorso = path.posix.join(relativo, voce.name);

    if (voce.isDirectory()) {
      if (voce.name === "node_modules" || voce.name === ".next") continue;
      accumulati.push(...(await raccogliCartella(assoluto, percorso)));
      continue;
    }

    if (!ESTENSIONI.has(path.extname(voce.name))) continue;
    const info = await stat(assoluto).catch(() => null);
    if (!info || info.size > 400 * 1024) continue;
    accumulati.push({ percorso, contenuto: await readFile(assoluto, "utf8") });
  }

  return accumulati;
}

const ISTRUZIONI = (contenuti: string) => `VERSILIA WATT — il tuo giornale
================================

Questo archivio è stato generato dal browser, senza connessione al server.

Contenuto:
  dati/versilia-watt.json    articoli e commenti (con accesso Redazione anche bozze e soci)
  dati/versilia-watt.sql     backup da ripristinare su PostgreSQL
  dati/versilia-watt.csv     tabella per Excel / Google Fogli
  LEGGIMI.txt                questo file

RIPRISTINARE I CONTENUTI
------------------------
psql "$DATABASE_URL" -f dati/versilia-watt.sql

COME AVERE IL GIORNALE IN PDF
-----------------------------
Apri la pagina "Stampa" del sito e scegli "Salva come PDF" nel pannello di
stampa del browser: ottieni il fascicolo completo da inviare ai soci.

CONTENUTI IN QUESTO BACKUP
--------------------------
${contenuti}

Versilia Watt — Comunità Ecologica di Camaiore
Produci, condividi, risparmia.
`;

const ISTRUZIONI_PROGETTO = `VERSILIA WATT — progetto (codice sorgente)
==========================================

Contenuto:
  src/            codice dell'applicazione
  scripts/        script di popolamento del database
  public/         illustrazione di copertina (versione alleggerita)
  package.json    dipendenze e comandi
  *.config.*      configurazioni

COME FARLO GIRARE SUL TUO PC
----------------------------
1. Installa Node.js 20+ e PostgreSQL.
2. Scompatta l'archivio ed entra nella cartella.
3. Copia .env.example in .env e imposta DATABASE_URL.
4. npm install
5. npx drizzle-kit push
6. node scripts/seed.mjs      (facoltativo: contenuti di esempio)
7. npm run dev                (sviluppo)
   oppure: npm run build && npm start

I CONTENUTI NON SONO QUI
------------------------
Gli articoli stanno nel database: usa l'archivio "Contenuti" (JSON o SQL)
e ripristinalo con: psql "$DATABASE_URL" -f versilia-watt.sql

L'illustrazione inclusa è una versione alleggerita (720 px). Per la qualità
stampa sostituisci public/images/copertina-cer.png con il file originale.

Versilia Watt — Comunità Ecologica di Camaiore
`;

export type Pacchetto = {
  completo: boolean;
  json: string;
  sql: string;
  csv: string;
  sorgenti: FileTesto[];
  immagini: { percorso: string; base64: string }[];
  istruzioni: string;
  istruzioniProgetto: string;
  riepilogo: {
    articoli: number;
    bozze: number;
    commenti: number;
    soci: number | null;
    letture: number;
    fileSorgente: number;
  };
};

async function immagineBase64(assoluto: string, percorso: string) {
  const buffer = await readFile(assoluto).catch(() => null);
  if (!buffer) return null;
  if (buffer.byteLength > 400 * 1024) return null;
  return { percorso, base64: buffer.toString("base64") };
}

export async function creaPacchetto(): Promise<Pacchetto> {
  const [dati, sql, csv] = await Promise.all([
    raccogliDati(),
    generaDumpSql(),
    generaCsv(),
  ]);

  const sorgenti: FileTesto[] = [];
  for (const cartella of CARTELLE) {
    sorgenti.push(
      ...(await raccogliCartella(
        path.join(/* turbopackIgnore: true */ process.cwd(), cartella),
        cartella
      ))
    );
  }
  for (const file of FILE_RADICE) {
    const contenuto = await readFile(
      path.join(/* turbopackIgnore: true */ process.cwd(), file),
      "utf8"
    ).catch(() => null);
    if (contenuto) sorgenti.push({ percorso: file, contenuto });
  }

  const immagini = (
    await Promise.all([
      immagineBase64(
        path.join(
          /* turbopackIgnore: true */ process.cwd(),
          "public/images/copertina-cer-small.png"
        ),
        "public/images/copertina-cer.png"
      ),
    ])
  ).filter((x): x is { percorso: string; base64: string } => x !== null);

  const riepilogo = {
    articoli: dati.statistiche.articoli,
    bozze: dati.statistiche.bozze,
    commenti: dati.statistiche.commenti,
    soci: dati.statistiche.soci,
    letture: dati.statistiche.letture,
    fileSorgente: sorgenti.length,
  };

  return {
    completo: dati.completo,
    json: JSON.stringify(dati, null, 2),
    sql,
    csv,
    sorgenti,
    immagini,
    istruzioni: ISTRUZIONI(
      `${riepilogo.articoli} articoli (di cui ${riepilogo.bozze} bozze), ` +
        `${riepilogo.commenti} commenti, ` +
        (dati.completo ? `${riepilogo.soci} soci, ` : "copia pubblica senza bozze né soci, ") +
        `${riepilogo.letture} letture registrate.`
    ),
    istruzioniProgetto: ISTRUZIONI_PROGETTO,
    riepilogo,
  };
}
