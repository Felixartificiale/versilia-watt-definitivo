import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { contabileMembers } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import { bloccaSeNonContabile, getContabileAccess } from "@/lib/contabile-auth";
import {
  codiceFiscaleValido,
  ibanValido,
  normaliseCodiceFiscale,
  normaliseIban,
} from "@/lib/contabile";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function parseNumber(value: unknown) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  if (typeof value !== "string") return NaN;
  return Number(value.trim().replace(",", "."));
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const blocco = await bloccaSeNonContabile();
  if (blocco) return blocco;
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const name = cleanText(body.name);
  const email = cleanText(body.email);
  const pod = cleanText(body.pod).toUpperCase();
  const iban = cleanText(body.iban) ? normaliseIban(cleanText(body.iban)) : "";
  const codiceFiscale = cleanText(body.codiceFiscale)
    ? normaliseCodiceFiscale(cleanText(body.codiceFiscale))
    : "";
  const energy = parseNumber(body.sharedEnergyKwh ?? 0);
  const role = body.role;

  if (name.length < 2) {
    return NextResponse.json({ error: "Inserisci il nome completo del socio." }, { status: 400 });
  }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "L'indirizzo email non sembra valido." }, { status: 400 });
  }
  if (iban && !ibanValido(iban)) {
    return NextResponse.json(
      { error: "L'IBAN non sembra valido: controlla paese, cifre di controllo e lunghezza." },
      { status: 400 },
    );
  }
  if (codiceFiscale && !codiceFiscaleValido(codiceFiscale)) {
    return NextResponse.json(
      { error: "Il codice fiscale non sembra valido (16 caratteri)." },
      { status: 400 },
    );
  }
  if (!Number.isFinite(energy) || energy < 0) {
    return NextResponse.json(
      { error: "L'energia condivisa deve essere un numero positivo." },
      { status: 400 },
    );
  }
  if (!["consumer", "producer", "prosumer"].includes(role)) {
    return NextResponse.json({ error: "Seleziona una tipologia valida." }, { status: 400 });
  }

  try {
    await ensureContabileTables();
    const [attuale] = await db
      .select()
      .from(contabileMembers)
      .where(eq(contabileMembers.id, id))
      .limit(1);
    if (!attuale) return NextResponse.json({ error: "Socio non trovato." }, { status: 404 });

    // IBAN/CF: se cambiano rispetto al valore salvato, serve Redazione/admin.
    const sensibiliCambiano =
      (iban || null) !== (attuale.iban ?? null) ||
      (codiceFiscale || null) !== (attuale.codiceFiscale ?? null);
    if (sensibiliCambiano) {
      const access = await getContabileAccess();
      const puoDatiSensibili =
        access?.tipo === "redazione" ||
        (access?.tipo === "contabile" && access.user.role === "admin");
      if (!puoDatiSensibili) {
        return NextResponse.json(
          { error: "IBAN e codice fiscale si modificano dalla Redazione (cassaforte) o da un amministratore del Contabile." },
          { status: 403 },
        );
      }
    }

    const [row] = await db
      .update(contabileMembers)
      .set({
        name,
        email: email || null,
        pod: pod || null,
        iban: iban || null,
        codiceFiscale: codiceFiscale || null,
        role,
        sharedEnergyKwh: energy.toFixed(3),
        active: body.active !== false,
        notes: cleanText(body.notes) || null,
        updatedAt: new Date(),
      })
      .where(eq(contabileMembers.id, id))
      .returning();
    return NextResponse.json(row);
  } catch (errore) {
    console.error("Modifica socio contabile non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const blocco = await bloccaSeNonContabile();
  if (blocco) return blocco;
  const { id } = await ctx.params;
  try {
    await ensureContabileTables();
    const [row] = await db
      .delete(contabileMembers)
      .where(eq(contabileMembers.id, id))
      .returning();
    if (!row) return NextResponse.json({ error: "Socio non trovato." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (errore) {
    console.error("Eliminazione socio contabile non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
