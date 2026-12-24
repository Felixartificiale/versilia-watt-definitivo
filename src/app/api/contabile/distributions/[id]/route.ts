import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contabileAllocations, contabileDistributions } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import { bloccaSeNonContabile, bloccaSeSoloOperatore } from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";
import { formatCurrency } from "@/lib/contabile";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const blocco = await bloccaSeNonContabile();
  if (blocco) return blocco;
  const { id } = await ctx.params;
  try {
    await ensureContabileTables();
    const [distribution] = await db
      .select()
      .from(contabileDistributions)
      .where(eq(contabileDistributions.id, id))
      .limit(1);
    if (!distribution) {
      return NextResponse.json({ error: "Riparto non trovato." }, { status: 404 });
    }
    const allocations = await db
      .select()
      .from(contabileAllocations)
      .where(eq(contabileAllocations.distributionId, id))
      .orderBy(asc(contabileAllocations.memberName));
    return NextResponse.json({ ...distribution, allocations });
  } catch (errore) {
    console.error("Lettura dettaglio riparto non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const blocco = await bloccaSeSoloOperatore(
    "Solo la Redazione o un amministratore del Contabile può eliminare un riparto dallo storico.",
  );
  if (blocco) return blocco;
  const { id } = await ctx.params;
  try {
    await ensureContabileTables();
    const [row] = await db
      .delete(contabileDistributions)
      .where(eq(contabileDistributions.id, id))
      .returning();
    if (!row) return NextResponse.json({ error: "Riparto non trovato." }, { status: 404 });
    await recordAuditEvent({
      action: "distribution_deleted",
      targetType: "distribution",
      targetId: row.id,
      targetLabel: row.title,
      details: `Periodo: ${row.referencePeriod} · Netto: ${formatCurrency(row.netAmount)} · ${row.recipientCount} beneficiari`,
    });
    return NextResponse.json({ ok: true });
  } catch (errore) {
    console.error("Eliminazione riparto non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
