import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { contabileAllocations, contabileDistributions } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import { bloccaSeNonContabile } from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";
import { formatCurrency, safeFilename } from "@/lib/contabile";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function csvCell(value: string | number | null | undefined) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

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

    const headers = [
      "Socio",
      "Email",
      "POD",
      "IBAN",
      "Codice fiscale",
      "Energia (kWh)",
      "Quota (%)",
      "Importo (€)",
    ];
    const lines = [
      headers.map(csvCell).join(";"),
      ...allocations.map((a) =>
        [
          a.memberName,
          a.memberEmail ?? "",
          a.memberPod ?? "",
          a.memberIban ?? "",
          a.memberCodiceFiscale ?? "",
          a.energyKwh,
          a.percentage,
          a.amount,
        ]
          .map(csvCell)
          .join(";"),
      ),
    ];
    await recordAuditEvent({
      action: "distribution_csv_exported",
      targetType: "distribution",
      targetId: distribution.id,
      targetLabel: distribution.title,
      details: `Periodo: ${distribution.referencePeriod} · Netto: ${formatCurrency(distribution.netAmount)} · ${allocations.length} bonifici`,
    });
    const csv = `\uFEFF${lines.join("\r\n")}`;
    const nome = `bonifici-${safeFilename(distribution.title)}-${distribution.referencePeriod}.csv`;
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${nome}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (errore) {
    console.error("Export CSV bonifici non riuscito", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
