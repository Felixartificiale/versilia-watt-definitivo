import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

// Legge i file di codice dal progetto per incorporarli in una pagina:
// così il browser può costruire lo ZIP da solo, senza scaricare nulla
// dal server (che è protetto da token).

export type FileSorgente = { percorso: string; contenuto: string };
export type FileBinario = { percorso: string; base64: string };

const CARTELLE = ["src"];
const FILE_RADICE = [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "next.config.ts",
  "postcss.config.mjs",
  "eslint.config.mjs",
  "drizzle.config.json",
  "vercel.json",
  "README.md",
  "DEPLOY.md",
  "PUBBLICAZIONE.md",
  "Dockerfile",
  "docker-compose.yml",
  ".gitignore",
];
const ESTENSIONI = new Set([".ts", ".tsx", ".css", ".mjs", ".json", ".svg", ".md"]);

async function raccogli(cartella: string, relativo: string): Promise<FileSorgente[]> {
  const voci = await readdir(cartella, { withFileTypes: true }).catch(() => []);
  const out: FileSorgente[] = [];

  for (const v of voci) {
    if (v.name.startsWith(".") && v.name !== ".gitignore") continue;
    const assoluto = path.join(cartella, v.name);
    const percorso = path.posix.join(relativo, v.name);

    if (v.isDirectory()) {
      if (v.name === "node_modules" || v.name === ".next") continue;
      out.push(...(await raccogli(assoluto, percorso)));
      continue;
    }
    if (!ESTENSIONI.has(path.extname(v.name))) continue;
    const info = await stat(assoluto).catch(() => null);
    if (!info || info.size > 500 * 1024) continue;
    out.push({ percorso, contenuto: await readFile(assoluto, "utf8") });
  }
  return out;
}

export async function leggiSorgenti(): Promise<{
  file: FileSorgente[];
  immagini: FileBinario[];
  totale: number;
}> {
  const radice = process.cwd();
  const file: FileSorgente[] = [];

  for (const cartella of CARTELLE) {
    file.push(
      ...(await raccogli(
        path.join(/* turbopackIgnore: true */ radice, cartella),
        cartella
      ))
    );
  }
  for (const nome of FILE_RADICE) {
    const contenuto = await readFile(
      path.join(/* turbopackIgnore: true */ radice, nome),
      "utf8"
    ).catch(() => null);
    if (contenuto) file.push({ percorso: nome, contenuto });
  }

  // Solo le immagini vettoriali (leggere): copertina e foto restano fuori.
  const immagini: FileBinario[] = [];
  for (const nome of ["logo-cer-camaiore.svg", "statuto-cer.svg", "mappa-cabine.svg"]) {
    const buf = await readFile(
      path.join(/* turbopackIgnore: true */ radice, "public/images", nome)
    ).catch(() => null);
    if (buf) immagini.push({ percorso: `public/images/${nome}`, base64: buf.toString("base64") });
  }

  const totale = file.reduce((t, f) => t + f.contenuto.length, 0);
  return { file: file.sort((a, b) => a.percorso.localeCompare(b.percorso)), immagini, totale };
}
