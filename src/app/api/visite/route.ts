import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { siteVisits, siteVisitsDaily } from "@/db/schema";
import { redazioneAutenticata } from "@/lib/redazione";

export const dynamic = "force-dynamic";

const RIGA = 1;

function oggiItalia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
}

let tabellePronte: Promise<void> | null = null;

function ensureVisitTables(): Promise<void> {
  tabellePronte ??= (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS site_visits (
        id integer PRIMARY KEY,
        total_visits integer NOT NULL DEFAULT 0,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS site_visits_daily (
        day date PRIMARY KEY,
        visits integer NOT NULL DEFAULT 0
      )`);
  })().catch((err) => {
    tabellePronte = null;
    throw err;
  });
  return tabellePronte;
}

async function leggiVisite() {
  const oggi = oggiItalia();
  const [[totRow], [dayRow]] = await Promise.all([
    db.select({ total: siteVisits.totalVisits }).from(siteVisits).where(eq(siteVisits.id, RIGA)),
    db.select({ visits: siteVisitsDaily.visits }).from(siteVisitsDaily).where(eq(siteVisitsDaily.day, oggi)),
  ]);
  return {
    total: totRow?.total ?? 0,
    today: dayRow?.visits ?? 0,
  };
}

export async function GET() {
  try {
    await ensureVisitTables();
    const dati = await leggiVisite();
    return NextResponse.json(dati, { headers: { "Cache-Control": "no-store" } });
  } catch (errore) {
    console.error("Lettura contatore visite non riuscita", errore);
    return NextResponse.json({ total: 0, today: 0 }, { status: 200 });
  }
}

export async function POST() {
  try {
    await ensureVisitTables();
    const oggi = oggiItalia();
    const [[totRow], [dayRow]] = await Promise.all([
      db
        .insert(siteVisits)
        .values({ id: RIGA, totalVisits: 1, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: siteVisits.id,
          set: {
            totalVisits: sql`${siteVisits.totalVisits} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning({ total: siteVisits.totalVisits }),
      db
        .insert(siteVisitsDaily)
        .values({ day: oggi, visits: 1 })
        .onConflictDoUpdate({
          target: siteVisitsDaily.day,
          set: {
            visits: sql`${siteVisitsDaily.visits} + 1`,
          },
        })
        .returning({ visits: siteVisitsDaily.visits }),
    ]);
    return NextResponse.json(
      {
        total: totRow?.total ?? 1,
        today: dayRow?.visits ?? 1,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (errore) {
    console.error("Incremento contatore visite non riuscito", errore);
    return NextResponse.json({ error: "Contatore visite non disponibile." }, { status: 500 });
  }
}

/** Permette alla Redazione di impostare un valore iniziale (es. recupero storico). */
export async function PUT(req: Request) {
  if (!(await redazioneAutenticata())) {
    return NextResponse.json(
      { error: "Sessione scaduta: rientra in Redazione con la password." },
      { status: 401 },
    );
  }
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const parsed = Number(body?.total);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 10_000_000) {
    return NextResponse.json(
      { error: "Inserisci un numero intero positivo (massimo 10.000.000)." },
      { status: 400 },
    );
  }
  try {
    await ensureVisitTables();
    await db
      .insert(siteVisits)
      .values({ id: RIGA, totalVisits: parsed, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteVisits.id,
        set: { totalVisits: parsed, updatedAt: new Date() },
      });
    const dati = await leggiVisite();
    return NextResponse.json(dati, { headers: { "Cache-Control": "no-store" } });
  } catch (errore) {
    console.error("Aggiornamento contatore visite non riuscito", errore);
    return NextResponse.json({ error: "Il database non ha risposto: riprova." }, { status: 500 });
  }
}
