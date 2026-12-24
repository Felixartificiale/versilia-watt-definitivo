import { NextResponse } from "next/server";
import { bloccaSeNonRedazione, clearContabileCookie } from "@/lib/contabile-auth";
import { restoreBackup, validateBackup } from "@/lib/contabile-backup";
import { recordAuditEvent } from "@/lib/contabile-audit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const blocco = await bloccaSeNonRedazione();
  if (blocco) return blocco;
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Seleziona un file di backup JSON." }, { status: 400 });
    }
    if (file.size === 0 || file.size > 25 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Il file è vuoto o supera il limite di 25 MB." },
        { status: 400 },
      );
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      return NextResponse.json(
        { error: "Il file selezionato non contiene JSON valido." },
        { status: 400 },
      );
    }
    const backup = validateBackup(parsed);
    await restoreBackup(backup);
    await clearContabileCookie();
    await recordAuditEvent({
      access: { tipo: "redazione" },
      action: "backup_imported",
      targetType: "backup",
      targetLabel: file.name || "Backup JSON",
      details: `Ripristinati ${backup.data.members.length} soci, ${backup.data.distributions.length} riparti, ${backup.data.users.length} account`,
    });
    return NextResponse.json({
      ok: true,
      counts: {
        users: backup.data.users.length,
        members: backup.data.members.length,
        distributions: backup.data.distributions.length,
        allocations: backup.data.allocations.length,
      },
    });
  } catch (errore) {
    console.error("Import backup contabile non riuscito", errore);
    return NextResponse.json(
      { error: errore instanceof Error ? errore.message : "Impossibile ripristinare il backup." },
      { status: 400 },
    );
  }
}
