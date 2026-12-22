import JSZip from "jszip";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INCLUDE = [
  "README.md",
  "DEPLOY.md",
  "Dockerfile",
  "docker-compose.yml",
  "vercel.json",
  "src",
  "public",
  "scripts",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next.config.ts",
  "postcss.config.mjs",
  "eslint.config.mjs",
  "drizzle.config.json",
];

const ESCLUDI = new Set(["node_modules", ".next", ".git", ".env"]);

async function aggiungiPercorso(
  zip: JSZip,
  assoluto: string,
  relativo: string
): Promise<void> {
  const info = await stat(assoluto).catch(() => null);
  if (!info) return;

  if (info.isDirectory()) {
    const voci = await readdir(assoluto, { withFileTypes: true });
    for (const voce of voci) {
      if (voce.name.startsWith(".") || ESCLUDI.has(voce.name)) continue;
      await aggiungiPercorso(
        zip,
        path.join(assoluto, voce.name),
        path.posix.join(relativo, voce.name)
      );
    }
    return;
  }

  // Evita di includere file enormi o generati.
  if (info.size > 12 * 1024 * 1024) return;
  const contenuto = await readFile(assoluto);
  zip.file(relativo, contenuto);
}

const ISTRUZIONI = `VERSILIA WATT — progetto completo
=================================

Contenuto dell'archivio:
  src/            codice dell'applicazione (pagine, API, componenti)
  public/         immagini, compresa l'illustrazione della prima pagina
  scripts/        script di popolamento del database
  package.json    dipendenze e comandi
  *.config.*      configurazioni di Next.js, Tailwind, Drizzle, TypeScript

COME FARLO GIRARE SUL TUO PC
----------------------------
1. Installa Node.js 20 o superiore e PostgreSQL.
2. Scompatta l'archivio ed entra nella cartella.
3. Copia .env.example in .env e imposta DATABASE_URL con i tuoi dati
   (utente, password, host, porta, nome del database).
4. npm install
5. npx drizzle-kit push        (crea le tabelle)
6. node scripts/seed.mjs       (facoltativo: carica i contenuti di esempio)
7. npm run dev                 (sviluppo, http://localhost:3000)
   oppure: npm run build && npm start   (versione definitiva)

CONTENUTI
---------
Gli articoli sono nel database PostgreSQL, non nei file: per portarli con te
usa la voce "Backup dei contenuti" (JSON o SQL) della pagina /scarica.
Per ripristinarli: psql "$DATABASE_URL" -f versilia-watt-AAAA-MM-GG.sql

PUBBLICAZIONE ONLINE
--------------------
Il progetto si pubblica su Vercel (o qualsiasi host Node.js): collega il
repository, imposta la variabile DATABASE_URL e il gioco è fatto.

Versilia Watt — Comunità Ecologica di Camaiore
Produci, condividi, risparmia.
`;

export async function GET() {
  const radice = process.cwd();
  const zip = new JSZip();

  for (const voce of INCLUDE) {
    await aggiungiPercorso(zip, path.join(/* turbopackIgnore: true */ radice, voce), voce);
  }

  zip.file("LEGGIMI.txt", ISTRUZIONI);
  zip.file(
    ".env.example",
    (await readFile(path.join(process.cwd(), ".env.example"), "utf8").catch(
      () => "DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/versilia_watt\n"
    ))
  );

  const buffer = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="versilia-watt-progetto.zip"',
      "Content-Length": String(buffer.byteLength),
      "Cache-Control": "no-store",
    },
  });
}
