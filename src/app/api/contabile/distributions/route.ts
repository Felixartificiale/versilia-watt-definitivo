import { NextRequest, NextResponse } from "next/server";
import { desc, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  contabileAllocations,
  contabileDistributions,
  contabileMembers,
} from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import { bloccaSeNonContabile } from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";
import {
  calculateCellsPreview,
  calculatePreview,
  formatCurrency,
  METHOD_LABELS,
  type CellInput,
  type CellMemberRef,
  type DistributionMethod,
  type MemberRole,
} from "@/lib/contabile";

export const dynamic = "force-dynamic";

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function parseNumber(value: unknown) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  if (typeof value !== "string") return NaN;
  return Number(value.trim().replace(",", "."));
}

export async function GET() {
  const blocco = await bloccaSeNonContabile();
  if (blocco) return blocco;
  try {
    await ensureContabileTables();
    const rows = await db
      .select()
      .from(contabileDistributions)
      .orderBy(desc(contabileDistributions.createdAt));
    return NextResponse.json(rows);
  } catch (errore) {
    console.error("Lettura riparti non riuscita", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const blocco = await bloccaSeNonContabile();
  if (blocco) return blocco;
  const body = await req.json().catch(() => ({}));
  const title = cleanText(body.title);
  const referencePeriod = cleanText(body.referencePeriod);
  const grossAmount = parseNumber(body.grossAmount);
  const reservePercent = parseNumber(body.reservePercent ?? 0);
  const method = body.method as DistributionMethod;
  const prosumerAlsoConsumer = Boolean(body.prosumerAlsoConsumer);
  const paymentDate = cleanText(body.paymentDate);
  const recipientInput: Array<Record<string, unknown>> = Array.isArray(body.recipients)
    ? body.recipients
    : [];

  if (title.length < 2 || referencePeriod.length < 2) {
    return NextResponse.json(
      { error: "Inserisci titolo e periodo di competenza." },
      { status: 400 },
    );
  }
  if (!["equal", "energy", "custom", "split_60_40", "split_60_40_energy", "cells"].includes(method)) {
    return NextResponse.json({ error: "Seleziona un criterio di riparto valido." }, { status: 400 });
  }
  if (paymentDate && !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
    return NextResponse.json({ error: "La data di erogazione non è valida." }, { status: 400 });
  }

  // --- Flusso dedicato al Riparto a celle (produttore + consumatori agganciati) ---
  if (method === "cells") {
    const rawCells: Array<Record<string, unknown>> = Array.isArray(body.cells) ? body.cells : [];
    if (rawCells.length === 0 || rawCells.length > 200) {
      return NextResponse.json(
        { error: "Inserisci almeno una cella (massimo 200 celle per riparto)." },
        { status: 400 },
      );
    }

    const normalizedCells: CellInput[] = rawCells.map((c, idx) => {
      const producerId = cleanText(c.producerId) || null;
      const consumerIds = Array.isArray(c.consumerIds)
        ? c.consumerIds.map((id) => cleanText(id)).filter(Boolean)
        : [];
      return {
        id: cleanText(c.id) || `cella-${idx + 1}`,
        name: cleanText(c.name) || `Cella ${idx + 1}`,
        gseAmount: parseNumber(c.gseAmount),
        sharePercent: parseNumber(c.sharePercent ?? 100),
        useSplit6040: c.useSplit6040 !== false,
        consumerMode: c.consumerMode === "energy" ? "energy" : "equal",
        producerId,
        consumerIds,
      };
    });

    for (const c of normalizedCells) {
      if (!Number.isFinite(c.gseAmount) || c.gseAmount <= 0) {
        return NextResponse.json(
          { error: `${c.name}: inserisci il totale ricevuto dal GSE (maggiore di zero).` },
          { status: 400 },
        );
      }
      if (!Number.isFinite(c.sharePercent) || c.sharePercent <= 0 || c.sharePercent > 100) {
        return NextResponse.json(
          { error: `${c.name}: la percentuale spettante deve essere compresa tra 1 e 100%.` },
          { status: 400 },
        );
      }
    }

    const allMemberIds = Array.from(
      new Set(
        normalizedCells.flatMap((c) => [
          ...(c.producerId ? [c.producerId] : []),
          ...c.consumerIds,
        ]),
      ),
    );
    if (allMemberIds.length === 0) {
      return NextResponse.json(
        { error: "Seleziona almeno un socio beneficiario nelle celle." },
        { status: 400 },
      );
    }

    try {
      await ensureContabileTables();
      const result = await db.transaction(async (tx) => {
        const memberRows = await tx
          .select()
          .from(contabileMembers)
          .where(inArray(contabileMembers.id, allMemberIds));
        if (memberRows.length !== allMemberIds.length) {
          throw new Error("MEMBER_NOT_FOUND");
        }
        const membersById = new Map<string, CellMemberRef>(
          memberRows.map((m) => [
            m.id,
            {
              memberId: m.id,
              name: m.name,
              role: m.role as MemberRole,
              email: m.email,
              pod: m.pod,
              iban: m.iban,
              codiceFiscale: m.codiceFiscale,
              energyKwh: Number(m.sharedEnergyKwh) || 0,
            },
          ]),
        );

        const preview = calculateCellsPreview(normalizedCells, membersById);
        if (!preview.isValid) {
          const first = preview.invalidCells[0];
          throw new Error(
            first
              ? `CELL_INVALID:${first.name}: ${first.reason}`
              : "CELL_INVALID:Controlla i dati delle celle.",
          );
        }

        const [distribution] = await tx
          .insert(contabileDistributions)
          .values({
            title,
            referencePeriod,
            paymentDate: paymentDate || null,
            grossAmount: (preview.grossCents / 100).toFixed(2),
            reservePercent: preview.reservePercent.toFixed(2),
            reserveAmount: (preview.reserveCents / 100).toFixed(2),
            netAmount: (preview.netCents / 100).toFixed(2),
            method: "cells",
            recipientCount: preview.allocations.length,
            notes: cleanText(body.notes) || null,
            cellsJson: JSON.stringify(preview.cellSummaries),
          })
          .returning();

        await tx.insert(contabileAllocations).values(
          preview.allocations.map((allocation) => ({
            distributionId: distribution.id,
            memberId: allocation.memberId,
            memberName: allocation.name,
            memberEmail: allocation.email ?? null,
            memberPod: allocation.pod ?? null,
            memberIban: allocation.iban ?? null,
            memberCodiceFiscale: allocation.codiceFiscale ?? null,
            energyKwh: allocation.energyKwh.toFixed(3),
            weight: allocation.weight.toFixed(6),
            percentage: allocation.percentage.toFixed(6),
            amount: allocation.amount.toFixed(2),
          })),
        );
        return distribution;
      });

      const dettagli = [
        `Periodo: ${referencePeriod}`,
        `${normalizedCells.length} ${normalizedCells.length === 1 ? "cella" : "celle"}`,
        `Lordo GSE: ${formatCurrency(result.grossAmount)}`,
        Number(result.reserveAmount) > 0
          ? `Trattenuto CER: ${formatCurrency(result.reserveAmount)}`
          : null,
        `Netto: ${formatCurrency(result.netAmount)}`,
        `${result.recipientCount} beneficiari`,
      ].filter(Boolean);
      await recordAuditEvent({
        action: "distribution_created",
        targetType: "distribution",
        targetId: result.id,
        targetLabel: result.title,
        details: dettagli.join(" · "),
      });
      return NextResponse.json(result, { status: 201 });
    } catch (errore) {
      if (errore instanceof Error && errore.message === "MEMBER_NOT_FOUND") {
        return NextResponse.json(
          { error: "Uno dei soci selezionati nelle celle non esiste più. Ricarica la pagina." },
          { status: 400 },
        );
      }
      if (errore instanceof Error && errore.message.startsWith("CELL_INVALID:")) {
        return NextResponse.json(
          { error: errore.message.slice("CELL_INVALID:".length) },
          { status: 400 },
        );
      }
      console.error("Salvataggio riparto a celle non riuscito", errore);
      return NextResponse.json(
        { error: "Il database non ha risposto: riprova." },
        { status: 500 },
      );
    }
  }

  if (!Number.isFinite(grossAmount) || grossAmount <= 0) {
    return NextResponse.json(
      { error: "Inserisci un importo GSE maggiore di zero." },
      { status: 400 },
    );
  }
  if (!Number.isFinite(reservePercent) || reservePercent < 0 || reservePercent > 100) {
    return NextResponse.json(
      { error: "L'accantonamento deve essere compreso tra 0 e 100%." },
      { status: 400 },
    );
  }
  if (recipientInput.length === 0) {
    return NextResponse.json(
      { error: "Seleziona almeno un socio beneficiario." },
      { status: 400 },
    );
  }

  const normalizedRecipients = recipientInput.map(
    (recipient: Record<string, unknown>) => ({
      memberId: cleanText(recipient.memberId),
      energyKwh: parseNumber(recipient.energyKwh ?? 0),
      customWeight: parseNumber(recipient.customWeight ?? 0),
    }),
  );
  if (
    normalizedRecipients.some(
      (r) =>
        !r.memberId ||
        !Number.isFinite(r.energyKwh) ||
        r.energyKwh < 0 ||
        !Number.isFinite(r.customWeight) ||
        r.customWeight < 0,
    )
  ) {
    return NextResponse.json({ error: "Controlla i dati dei soci beneficiari." }, { status: 400 });
  }
  const memberIds = normalizedRecipients.map((r) => r.memberId);
  if (new Set(memberIds).size !== memberIds.length) {
    return NextResponse.json(
      { error: "Un socio è stato selezionato più di una volta." },
      { status: 400 },
    );
  }

  try {
    await ensureContabileTables();
    const result = await db.transaction(async (tx) => {
      const memberRows = await tx
        .select()
        .from(contabileMembers)
        .where(inArray(contabileMembers.id, memberIds));
      if (memberRows.length !== memberIds.length) {
        throw new Error("MEMBER_NOT_FOUND");
      }
      const memberMap = new Map(memberRows.map((m) => [m.id, m]));
      const recipients = normalizedRecipients.map((r) => {
        const member = memberMap.get(r.memberId);
        if (!member) throw new Error("MEMBER_NOT_FOUND");
        return {
          ...r,
          name: member.name,
          role: member.role as "consumer" | "producer" | "prosumer",
          email: member.email,
          pod: member.pod,
          iban: member.iban,
          codiceFiscale: member.codiceFiscale,
        };
      });

      const preview = calculatePreview(grossAmount, reservePercent, method, recipients, {
        prosumerAlsoConsumer,
      });
      if ((method === "energy" || method === "custom") && preview.totalWeight <= 0) {
        throw new Error("INVALID_WEIGHTS");
      }
      if (
        (method === "split_60_40" || method === "split_60_40_energy") &&
        (!preview.hasProducer || !preview.hasConsumer)
      ) {
        throw new Error("INVALID_GROUPS");
      }

      const [distribution] = await tx
        .insert(contabileDistributions)
        .values({
          title,
          referencePeriod,
          paymentDate: paymentDate || null,
          grossAmount: (preview.grossCents / 100).toFixed(2),
          reservePercent: reservePercent.toFixed(2),
          reserveAmount: (preview.reserveCents / 100).toFixed(2),
          netAmount: (preview.netCents / 100).toFixed(2),
          method,
          recipientCount: recipients.length,
          notes: cleanText(body.notes) || null,
        })
        .returning();

      await tx.insert(contabileAllocations).values(
        preview.allocations.map((allocation) => ({
          distributionId: distribution.id,
          memberId: allocation.memberId,
          memberName: allocation.name,
          memberEmail: allocation.email,
          memberPod: allocation.pod,
          memberIban: allocation.iban ?? null,
          memberCodiceFiscale: allocation.codiceFiscale ?? null,
          energyKwh: allocation.energyKwh.toFixed(3),
          weight: allocation.weight.toFixed(6),
          percentage: allocation.percentage.toFixed(6),
          amount: allocation.amount.toFixed(2),
        })),
      );
      return distribution;
    });
    const split6040 = method === "split_60_40" || method === "split_60_40_energy";
    const dettagli = [
      `Periodo: ${referencePeriod}`,
      `Lordo: ${formatCurrency(result.grossAmount)}`,
      Number(result.reservePercent) > 0 ? `Accantonamento: ${result.reservePercent}%` : null,
      `Netto: ${formatCurrency(result.netAmount)}`,
      `Criterio: ${METHOD_LABELS[method] ?? method}`,
      split6040
        ? prosumerAlsoConsumer
          ? "Prosumer anche nel 40%"
          : "Prosumer solo nel 60%"
        : null,
      `${result.recipientCount} beneficiari`,
    ].filter(Boolean);
    await recordAuditEvent({
      action: "distribution_created",
      targetType: "distribution",
      targetId: result.id,
      targetLabel: result.title,
      details: dettagli.join(" · "),
    });
    return NextResponse.json(result, { status: 201 });
  } catch (errore) {
    if (errore instanceof Error && errore.message === "MEMBER_NOT_FOUND") {
      return NextResponse.json(
        { error: "Uno dei soci selezionati non esiste più. Ricarica la pagina." },
        { status: 400 },
      );
    }
    if (errore instanceof Error && errore.message === "INVALID_WEIGHTS") {
      return NextResponse.json(
        { error: "Inserisci almeno un valore maggiore di zero per il criterio scelto." },
        { status: 400 },
      );
    }
    if (errore instanceof Error && errore.message === "INVALID_GROUPS") {
      return NextResponse.json(
        {
          error:
            "Per il criterio 60 e 40 servono almeno un Produttore/Prosumer e almeno un Consumatore (oppure attiva la spunta per includere i Prosumer anche nel 40%).",
        },
        { status: 400 },
      );
    }
    console.error("Salvataggio riparto non riuscito", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
