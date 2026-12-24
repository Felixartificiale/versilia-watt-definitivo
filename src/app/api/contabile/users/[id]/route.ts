import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { contabileUsers } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import {
  bloccaSeNonRedazione,
  hashContabilePassword,
  passwordValidationMessage,
} from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";
import { USER_ROLE_LABELS } from "@/lib/contabile";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function safe(row: typeof contabileUsers.$inferSelect) {
  const { passwordHash: _passwordHash, ...rest } = row;
  return rest;
}

async function contaAltriAdminAttivi(escludiId: string) {
  const rows = await db
    .select({ id: contabileUsers.id })
    .from(contabileUsers)
    .where(
      and(
        eq(contabileUsers.role, "admin"),
        eq(contabileUsers.active, true),
        ne(contabileUsers.id, escludiId),
      ),
    );
  return rows.length;
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const blocco = await bloccaSeNonRedazione();
  if (blocco) return blocco;
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  try {
    await ensureContabileTables();
    const [target] = await db
      .select()
      .from(contabileUsers)
      .where(eq(contabileUsers.id, id))
      .limit(1);
    if (!target) return NextResponse.json({ error: "Account non trovato." }, { status: 404 });

    const displayName = String(body.displayName ?? target.displayName).trim();
    if (displayName.length < 2) {
      return NextResponse.json({ error: "Inserisci il nome della persona." }, { status: 400 });
    }
    const nextRole = body.role === "admin" ? "admin" : "operator";
    const nextActive = body.active !== false;
    if (
      target.role === "admin" &&
      target.active &&
      (nextRole !== "admin" || !nextActive) &&
      (await contaAltriAdminAttivi(target.id)) === 0
    ) {
      return NextResponse.json(
        { error: "Non puoi togliere l'ultimo amministratore attivo del Contabile." },
        { status: 400 },
      );
    }
    const nextPassword = String(body.password ?? "");
    let passwordHash = target.passwordHash;
    if (nextPassword) {
      const errore = passwordValidationMessage(nextPassword);
      if (errore) return NextResponse.json({ error: errore }, { status: 400 });
      passwordHash = hashContabilePassword(nextPassword);
    }
    const [row] = await db
      .update(contabileUsers)
      .set({ displayName: displayName.slice(0, 120), role: nextRole, active: nextActive, passwordHash, updatedAt: new Date() })
      .where(eq(contabileUsers.id, target.id))
      .returning();
    const cambi: string[] = [];
    if (target.displayName !== row.displayName) cambi.push(`Nome: ${target.displayName} → ${row.displayName}`);
    if (target.role !== row.role) {
      cambi.push(
        `Ruolo: ${USER_ROLE_LABELS[target.role as "admin" | "operator"] ?? target.role} → ${USER_ROLE_LABELS[nextRole]}`,
      );
    }
    if (target.active !== row.active) cambi.push(row.active ? "Account riattivato" : "Account disattivato");
    if (nextPassword) cambi.push("Password reimpostata dalla Redazione");
    await recordAuditEvent({
      access: { tipo: "redazione" },
      action: "user_updated",
      targetType: "user",
      targetId: row.id,
      targetLabel: `${row.displayName} (@${row.username})`,
      details: cambi.length > 0 ? cambi.join(" · ") : "Account aggiornato",
    });
    return NextResponse.json(safe(row));
  } catch (errore) {
    console.error("Modifica account contabile non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const blocco = await bloccaSeNonRedazione();
  if (blocco) return blocco;
  const { id } = await ctx.params;
  try {
    await ensureContabileTables();
    const [target] = await db
      .select()
      .from(contabileUsers)
      .where(eq(contabileUsers.id, id))
      .limit(1);
    if (!target) return NextResponse.json({ error: "Account non trovato." }, { status: 404 });
    if (target.role === "admin" && target.active && (await contaAltriAdminAttivi(target.id)) === 0) {
      return NextResponse.json(
        { error: "Non puoi eliminare l'ultimo amministratore attivo del Contabile." },
        { status: 400 },
      );
    }
    await db.delete(contabileUsers).where(eq(contabileUsers.id, target.id));
    await recordAuditEvent({
      access: { tipo: "redazione" },
      action: "user_deleted",
      targetType: "user",
      targetId: target.id,
      targetLabel: `${target.displayName} (@${target.username})`,
      details: `Ruolo precedente: ${USER_ROLE_LABELS[target.role as "admin" | "operator"] ?? target.role}`,
    });
    return NextResponse.json({ ok: true });
  } catch (errore) {
    console.error("Eliminazione account contabile non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
