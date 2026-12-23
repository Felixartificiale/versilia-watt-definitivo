import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { contatori } from "@/db/schema";
import {
  CAMPI_CONTATORI,
  CONTATORI_INIZIALI,
  LUNGHEZZA_MASSIMA,
  type Contatori,
} from "@/lib/contatori";
import { redazioneAutenticata } from "@/lib/redazione";

export const dynamic = "force-dynamic";

const RIGA = 1;
const colonne = {
  energia: contatori.energia,
  co2: contatori.co2,
  risparmio: contatori.risparmio,
  soci: contatori.soci,
};

// Codice Postgres "la tabella non esiste": normale prima del primo salvataggio.
function tabellaMancante(errore: unknown): boolean {
  const e = errore as { code?: string; cause?: { code?: string } };
  return e?.code === "42P01" || e?.cause?.code === "42P01";
}

export async function GET() {
  try {
    const [riga] = await db.select(colonne).from(contatori).where(eq(contatori.id, RIGA));
    return NextResponse.json(riga ?? CONTATORI_INIZIALI);
  } catch (errore) {
    if (tabellaMancante(errore)) return NextResponse.json(CONTATORI_INIZIALI);
    console.error("Lettura contatori non riuscita", errore);
    return NextResponse.json({ error: "Contatori non disponibili." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await redazioneAutenticata())) {
    return NextResponse.json(
      { error: "Sessione scaduta: rientra in Redazione con la password." },
      { status: 401 },
    );
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const nuovi = {} as Contatori;
  for (const { chiave, etichetta } of CAMPI_CONTATORI) {
    const grezzo = body?.[chiave];
    const valore = typeof grezzo === "string" ? grezzo.trim() : "";
    if (!/\d/.test(valore) || valore.length > LUNGHEZZA_MASSIMA) {
      return NextResponse.json(
        { error: `«${etichetta}»: inserisci un numero (massimo ${LUNGHEZZA_MASSIMA} caratteri).` },
        { status: 400 },
      );
    }
    nuovi[chiave] = valore;
  }

  try {
    // La tabella si crea da sola: non serve l'editor SQL di Neon.
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS contatori (
        id integer PRIMARY KEY,
        energia text NOT NULL,
        co2 text NOT NULL,
        risparmio text NOT NULL,
        soci text NOT NULL,
        updated_at timestamptz DEFAULT now() NOT NULL
      )`);
    const [salvati] = await db
      .insert(contatori)
      .values({ id: RIGA, ...nuovi })
      .onConflictDoUpdate({ target: contatori.id, set: { ...nuovi, updatedAt: new Date() } })
      .returning(colonne);
    return NextResponse.json(salvati);
  } catch (errore) {
    console.error("Salvataggio contatori non riuscito", errore);
    return NextResponse.json({ error: "Il database non ha risposto: riprova." }, { status: 500 });
  }
}
