import { db } from "@/db";
import { contabileAuditLog } from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";
import { getContabileAccess, type ContabileAccess } from "@/lib/contabile-auth";
import type { AuditAction } from "@/lib/contabile";

export type AuditActor = {
  actorType: "redazione" | "contabile";
  actorUsername: string;
  actorName: string;
  actorRole: "redazione" | "admin" | "operator";
};

export function actorFromAccess(access: ContabileAccess | null): AuditActor {
  if (!access || access.tipo === "redazione") {
    return {
      actorType: "redazione",
      actorUsername: "redazione",
      actorName: "Redazione (capo)",
      actorRole: "redazione",
    };
  }
  return {
    actorType: "contabile",
    actorUsername: access.user.username,
    actorName: access.user.displayName,
    actorRole: access.user.role,
  };
}

export async function recordAuditEvent(params: {
  access?: ContabileAccess | null;
  actor?: AuditActor;
  action: AuditAction;
  targetType?: "member" | "distribution" | "user" | "backup" | "auth";
  targetId?: string | null;
  targetLabel?: string | null;
  details?: string | null;
}): Promise<void> {
  try {
    await ensureContabileTables();
    const resolvedActor =
      params.actor ??
      actorFromAccess(params.access !== undefined ? params.access : await getContabileAccess());
    await db.insert(contabileAuditLog).values({
      actorType: resolvedActor.actorType,
      actorUsername: resolvedActor.actorUsername.slice(0, 80),
      actorName: resolvedActor.actorName.slice(0, 140),
      actorRole: resolvedActor.actorRole,
      action: params.action,
      targetType: params.targetType ?? null,
      targetId: params.targetId ? String(params.targetId).slice(0, 80) : null,
      targetLabel: params.targetLabel ? params.targetLabel.slice(0, 200) : null,
      details: params.details ? params.details.slice(0, 1000) : null,
    });
  } catch (errore) {
    // Il log non deve mai far fallire un'operazione già andata a buon fine,
    // ma lascia comunque traccia sui log del server.
    console.error("Scrittura registro operazioni Contabile non riuscita", errore);
  }
}
