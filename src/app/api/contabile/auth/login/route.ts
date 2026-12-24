import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { contabileUsers } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import {
  normalizeUsername,
  setContabileCookie,
  toSessionUser,
  verifyContabilePassword,
} from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const username = normalizeUsername(String(body.username ?? ""));
  const password = String(body.password ?? "");
  if (!username || !password) {
    return NextResponse.json(
      { error: "Inserisci nome utente e password." },
      { status: 400 },
    );
  }
  try {
    await ensureContabileTables();
    const [row] = await db
      .select()
      .from(contabileUsers)
      .where(eq(contabileUsers.username, username))
      .limit(1);
    if (!row || !row.active || !verifyContabilePassword(password, row.passwordHash)) {
      // Registra tentativi falliti su account esistenti (utile per rilevare accessi impropri).
      if (row) {
        await recordAuditEvent({
          actor: {
            actorType: "contabile",
            actorUsername: row.username,
            actorName: row.displayName,
            actorRole: row.role === "admin" ? "admin" : "operator",
          },
          action: "login_failed",
          targetType: "auth",
          targetId: row.id,
          targetLabel: `@${row.username}`,
          details: row.active ? "Password errata" : "Account disattivato",
        });
      }
      return NextResponse.json(
        { error: "Nome utente o password non corretti." },
        { status: 401 },
      );
    }
    await setContabileCookie(row.id);
    await recordAuditEvent({
      actor: {
        actorType: "contabile",
        actorUsername: row.username,
        actorName: row.displayName,
        actorRole: row.role === "admin" ? "admin" : "operator",
      },
      action: "login",
      targetType: "auth",
      targetId: row.id,
      targetLabel: `@${row.username}`,
      details: "Accesso effettuato con credenziali personali",
    });
    return NextResponse.json({ ok: true, user: toSessionUser(row) });
  } catch (errore) {
    console.error("Login contabile non riuscito", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova tra poco." },
      { status: 500 },
    );
  }
}
