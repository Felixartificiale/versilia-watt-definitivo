import { NextResponse } from "next/server";
import { bloccaSeNonRedazione } from "@/lib/contabile-auth";
import { createBackup } from "@/lib/contabile-backup";
import { recordAuditEvent } from "@/lib/contabile-audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const blocco = await bloccaSeNonRedazione();
  if (blocco) return blocco;
  try {
    const backup = await createBackup();
    await recordAuditEvent({
      access: { tipo: "redazione" },
      action: "backup_exported",
      targetType: "backup",
      targetLabel: "Backup completo JSON",
      details: `${backup.data.members.length} soci · ${backup.data.distributions.length} riparti · ${backup.data.users.length} account`,
    });
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
    return new Response(JSON.stringify(backup, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="backup-contabile-${stamp}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (errore) {
    console.error("Export backup contabile non riuscito", errore);
    return NextResponse.json(
      { error: "Impossibile creare il backup." },
      { status: 500 },
    );
  }
}
