import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contabileUsers } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import {
  bloccaSeNonRedazione,
  hashContabilePassword,
  normalizeUsername,
  passwordValidationMessage,
  usernameValidationMessage,
} from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";
import { USER_ROLE_LABELS } from "@/lib/contabile";

export const dynamic = "force-dynamic";

function safe(row: typeof contabileUsers.$inferSelect) {
  const { passwordHash: _passwordHash, ...rest } = row;
  return rest;
}

export async function GET() {
  const blocco = await bloccaSeNonRedazione();
  if (blocco) return blocco;
  try {
    await ensureContabileTables();
    const rows = await db
      .select()
      .from(contabileUsers)
      .orderBy(asc(contabileUsers.username));
    return NextResponse.json(rows.map(safe));
  } catch (errore) {
    console.error("Lettura account contabili non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const blocco = await bloccaSeNonRedazione();
  if (blocco) return blocco;
  const body = await req.json().catch(() => ({}));
  const username = normalizeUsername(String(body.username ?? ""));
  const displayName = String(body.displayName ?? "").trim();
  const password = String(body.password ?? "");
  const role = body.role === "admin" ? "admin" : "operator";

  const erroreUsername = usernameValidationMessage(username);
  const errorePassword = passwordValidationMessage(password);
  if (erroreUsername || errorePassword || displayName.length < 2) {
    return NextResponse.json(
      { error: erroreUsername || errorePassword || "Inserisci il nome della persona." },
      { status: 400 },
    );
  }
  try {
    await ensureContabileTables();
    const [esiste] = await db
      .select({ id: contabileUsers.id })
      .from(contabileUsers)
      .where(eq(contabileUsers.username, username))
      .limit(1);
    if (esiste) {
      return NextResponse.json(
        { error: "Esiste già un account con questo nome utente." },
        { status: 409 },
      );
    }
    const [row] = await db
      .insert(contabileUsers)
      .values({
        username,
        displayName: displayName.slice(0, 120),
        passwordHash: hashContabilePassword(password),
        role,
        active: body.active !== false,
      })
      .returning();
    await recordAuditEvent({
      access: { tipo: "redazione" },
      action: "user_created",
      targetType: "user",
      targetId: row.id,
      targetLabel: `${row.displayName} (@${row.username})`,
      details: `Ruolo: ${USER_ROLE_LABELS[role]}`,
    });
    return NextResponse.json(safe(row), { status: 201 });
  } catch (errore) {
    console.error("Creazione account contabile non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
