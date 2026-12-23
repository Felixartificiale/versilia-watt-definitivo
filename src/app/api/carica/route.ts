import { NextResponse } from "next/server";
import { mkdir, readdir, stat, unlink, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { bloccaSeNonAutenticato } from "@/lib/redazione";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CARTELLA = path.join(process.cwd(), "uploads");
const MAX_BYTE = 80 * 1024 * 1024; // 80 MB
const AMMESSI = [".zip", ".txt", ".json", ".md", ".sql", ".csv", ".png", ".jpg", ".jpeg", ".pdf"];

// Su Vercel il disco è di sola lettura: la cartella non si può creare né scrivere.
function nonDisponibile(errore: unknown) {
  console.error("Deposito file non disponibile:", errore);
  return NextResponse.json(
    { error: "Il deposito non è disponibile su questo server: qui i file non si possono salvare." },
    { status: 503 }
  );
}

type FileCaricato = { nome: string; byte: number; data: string };

function nomeSicuro(nome: string): string {
  const base = path.basename(nome).replace(/[^\w.\- ]+/g, "_");
  return base.slice(0, 120) || "file";
}

async function elenco(): Promise<FileCaricato[]> {
  await mkdir(CARTELLA, { recursive: true });
  const voci = await readdir(CARTELLA, { withFileTypes: true });
  const files: FileCaricato[] = [];
  for (const v of voci) {
    if (!v.isFile() || v.name === "LEGGIMI.txt") continue;
    const info = await stat(path.join(CARTELLA, v.name));
    files.push({ nome: v.name, byte: info.size, data: info.mtime.toISOString() });
  }
  return files.sort((a, b) => b.data.localeCompare(a.data));
}

export async function GET(req: Request) {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  const nome = new URL(req.url).searchParams.get("file");

  // Senza parametro: elenco dei file
  if (!nome) {
    try {
      return NextResponse.json({ file: await elenco() });
    } catch (e) {
      return nonDisponibile(e);
    }
  }

  // Con parametro: restituisce il file (usato dal pulsante di scaricamento)
  const sicuro = nomeSicuro(nome);
  const assoluto = path.join(CARTELLA, sicuro);
  if (!assoluto.startsWith(CARTELLA)) {
    return NextResponse.json({ error: "Percorso non valido" }, { status: 400 });
  }
  const dati = await readFile(assoluto).catch(() => null);
  if (!dati) return NextResponse.json({ error: "File non trovato" }, { status: 404 });

  return new Response(new Uint8Array(dati), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${sicuro}"`,
      "Content-Length": String(dati.byteLength),
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: Request) {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  let modulo: FormData;
  try {
    modulo = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invio non valido: riprova." }, { status: 400 });
  }

  const file = modulo.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Nessun file ricevuto." }, { status: 400 });
  }
  if (file.size > MAX_BYTE) {
    return NextResponse.json(
      { error: `File troppo grande: massimo ${Math.round(MAX_BYTE / 1024 / 1024)} MB.` },
      { status: 413 }
    );
  }

  const estensione = path.extname(file.name).toLowerCase();
  if (!AMMESSI.includes(estensione)) {
    return NextResponse.json(
      { error: `Tipo non ammesso (${estensione || "senza estensione"}). Consentiti: ${AMMESSI.join(", ")}.` },
      { status: 415 }
    );
  }

  const base = nomeSicuro(file.name);
  const marchio = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const nome = `${marchio}__${base}`;

  const contenuto = Buffer.from(await file.arrayBuffer());
  try {
    await mkdir(CARTELLA, { recursive: true });
    await writeFile(path.join(CARTELLA, nome), contenuto);
  } catch (e) {
    return nonDisponibile(e);
  }

  return NextResponse.json(
    {
      ok: true,
      nome,
      byte: contenuto.byteLength,
      percorso: path.join("uploads", nome),
      messaggio: "File salvato nella cartella uploads del progetto.",
    },
    { status: 201 }
  );
}

export async function DELETE(req: Request) {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  const nome = new URL(req.url).searchParams.get("file");
  if (!nome) return NextResponse.json({ error: "Nome mancante" }, { status: 400 });

  const assoluto = path.join(CARTELLA, nomeSicuro(nome));
  if (!assoluto.startsWith(CARTELLA)) {
    return NextResponse.json({ error: "Percorso non valido" }, { status: 400 });
  }
  await unlink(assoluto).catch(() => null);
  return NextResponse.json({ ok: true });
}
