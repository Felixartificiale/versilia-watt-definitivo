import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { contabileUsers } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import {
  getCurrentContabileUser,
  hashContabilePassword,
  passwordValidationMessage,
  verifyContabilePassword,
} from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentContabileUser();
  if (!user) {
    return NextResponse.json(
      { error: "Accesso riservato: entra in Contabile con il tuo account." },
      { status: 401 },
    );
  }
  const body = await req.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword ?? "");
  const newPassword = String(body.newPassword ?? "");
  const errore = passwordValidationMessage(newPassword);
  if (errore) return NextResponse.json({ error: errore }, { status: 400 });
  try {
    await ensureContabileTables();
    const [row] = await db
      .select()
      .from(contabileUsers)
      .where(eq(contabileUsers.id, user.id))
      .limit(1);
    if (!row || !verifyContabilePassword(currentPassword, row.passwordHash)) {
      return NextResponse.json({ error: "Password attuale non corretta." }, { status: 400 });
    }
    await db
      .update(contabileUsers)
      .set({ passwordHash: hashContabilePassword(newPassword), updatedAt: new Date() })
      .where(eq(contabileUsers.id, user.id));
    await recordAuditEvent({
      actor: {
        actorType: "contabile",
        actorUsername: user.username,
        actorName: user.displayName,
        actorRole: user.role,
      },
      action: "password_changed",
      targetType: "auth",
      targetId: user.id,
      targetLabel: `@${user.username}`,
      details: "Password personale aggiornata autonomamente",
    });
    return NextResponse.json({ ok: true });
  } catch (erroreDb) {
    console.error("Cambio password contabile non riuscito", erroreDb);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
