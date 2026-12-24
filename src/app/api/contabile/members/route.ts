import { NextRequest, NextResponse } from "next/server";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { contabileMembers } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import { bloccaSeNonContabile, getContabileAccess } from "@/lib/contabile-auth";
import { recordAuditEvent } from "@/lib/contabile-audit";
import {
  codiceFiscaleValido,
  ibanValido,
  normaliseCodiceFiscale,
  normaliseIban,
  ROLE_LABELS,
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

function csvCell(value: string | number | null | undefined) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function generaCsv(rows: Array<Record<string, string | number | null | undefined>>) {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  return [
    headers.map(csvCell).join(";"),
    ...rows.map((row) => headers.map((h) => csvCell(row[h])).join(";")),
  ].join("\r\n");
}

export async function GET(req: NextRequest) {
  const blocco = await bloccaSeNonContabile();
  if (blocco) return blocco;
  try {
    await ensureContabileTables();
    const rows = await db
      .select()
      .from(contabileMembers)
      .orderBy(desc(contabileMembers.active), asc(contabileMembers.name));

    const formato = new URL(req.url).searchParams.get("formato");
    if (formato === "csv") {
      await recordAuditEvent({
        action: "members_csv_exported",
        targetType: "member",
        targetLabel: `Archivio soci (${rows.length})`,
        details: `Esportato elenco CSV con ${rows.length} soci`,
      });
      const csv = generaCsv(
        rows.map((r) => ({
          Nome: r.name,
          Email: r.email ?? "",
          POD: r.pod ?? "",
          IBAN: r.iban ?? "",
          "Codice fiscale": r.codiceFiscale ?? "",
          Tipologia: ROLE_LABELS[r.role as MemberRole] ?? r.role,
          "Energia condivisa (kWh)": r.sharedEnergyKwh,
          Attivo: r.active ? "sì" : "no",
          Note: r.notes ?? "",
        })),
      );
      return new Response(`\uFEFF${csv}`, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="contabile-soci-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }
    return NextResponse.json(rows);
  } catch (errore) {
    console.error("Lettura soci contabile non riuscita", errore);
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

  // IBAN/CF: solo Redazione o contabile admin possono inserirli.
  if ((iban || codiceFiscale)) {
    const access = await getContabileAccess();
    const puoDatiSensibili =
      access?.tipo === "redazione" ||
      (access?.tipo === "contabile" && access.user.role === "admin");
    if (!puoDatiSensibili) {
      return NextResponse.json(
        { error: "IBAN e codice fiscale si inseriscono dalla Redazione (cassaforte) o da un amministratore del Contabile." },
        { status: 403 },
      );
    }
  }

  try {
    await ensureContabileTables();
    const [row] = await db
      .insert(contabileMembers)
      .values({
        name,
        email: email || null,
        pod: pod || null,
        iban: iban || null,
        codiceFiscale: codiceFiscale || null,
        role,
        sharedEnergyKwh: energy.toFixed(3),
        active: body.active !== false,
        notes: cleanText(body.notes) || null,
      })
      .returning();
    const parti = [
      `Tipologia: ${ROLE_LABELS[role as MemberRole] ?? role}`,
      pod ? `POD: ${pod}` : null,
      `kWh: ${energy.toFixed(3)}`,
      iban ? "IBAN inserito" : "senza IBAN",
      codiceFiscale ? "CF inserito" : "senza CF",
    ].filter(Boolean);
    await recordAuditEvent({
      action: "member_created",
      targetType: "member",
      targetId: row.id,
      targetLabel: row.name,
      details: parti.join(" · "),
    });
    return NextResponse.json(row, { status: 201 });
  } catch (errore) {
    console.error("Inserimento socio contabile non riuscito", errore);
    return NextResponse.json(
      { error: "Il database non ha risposto: riprova." },
      { status: 500 },
    );
  }
}
