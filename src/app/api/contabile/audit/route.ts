import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { contabileAuditLog } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import { bloccaSeNonRedazione } from "@/lib/contabile-auth";
import { AUDIT_ACTION_LABELS, AUDIT_ACTOR_ROLE_LABELS } from "@/lib/contabile";

export const dynamic = "force-dynamic";

function csvCell(value: string | number | null | undefined) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function formatIsoItalian(date: Date | string) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return String(date);
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Europe/Rome",
  }).format(d);
}

/**
 * Registro operazioni del Contabile (report per il Consiglio Direttivo).
 * Consultabile ed esportabile SOLO dalla Redazione (cassaforte).
 * Non esistono endpoint di modifica o cancellazione: il registro è sola-aggiunta.
 */
export async function GET(req: NextRequest) {
  const blocco = await bloccaSeNonRedazione();
  if (blocco) return blocco;

  const sp = new URL(req.url).searchParams;
  const actor = (sp.get("actor") ?? "").trim().toLowerCase();
  const action = (sp.get("action") ?? "").trim();
  const from = (sp.get("from") ?? "").trim();
  const to = (sp.get("to") ?? "").trim();
  const formato = (sp.get("formato") ?? "").trim();
  const rawLimit = Number(sp.get("limit") ?? (formato === "csv" ? 2000 : 250));
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(1, Math.floor(rawLimit)), 5000)
    : 250;

  const conditions: SQL[] = [];
  if (actor) {
    conditions.push(eq(contabileAuditLog.actorUsername, actor));
  }
  if (action) {
    conditions.push(eq(contabileAuditLog.action, action));
  }
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) {
    conditions.push(gte(contabileAuditLog.createdAt, new Date(`${from}T00:00:00.000Z`)));
  }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    conditions.push(lte(contabileAuditLog.createdAt, new Date(`${to}T23:59:59.999Z`)));
  }

  try {
    await ensureContabileTables();
    const baseQuery = db.select().from(contabileAuditLog);
    const rows = await (conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery)
      .orderBy(desc(contabileAuditLog.createdAt))
      .limit(limit);

    if (formato === "csv") {
      const headers = [
        "Data e ora",
        "Operatore",
        "Username",
        "Ruolo",
        "Operazione",
        "Oggetto",
        "Dettagli",
      ];
      const lines = [
        headers.map(csvCell).join(";"),
        ...rows.map((r) =>
          [
            formatIsoItalian(r.createdAt),
            r.actorName,
            `@${r.actorUsername}`,
            AUDIT_ACTOR_ROLE_LABELS[r.actorRole] ?? r.actorRole,
            AUDIT_ACTION_LABELS[r.action] ?? r.action,
            r.targetLabel ?? "",
            r.details ?? "",
          ]
            .map(csvCell)
            .join(";"),
        ),
      ];
      const csv = `\uFEFF${lines.join("\r\n")}`;
      const stamp = new Date().toISOString().slice(0, 10);
      return new Response(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="registro-operazioni-contabile-${stamp}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(rows);
  } catch (errore) {
    console.error("Lettura registro operazioni contabile non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
