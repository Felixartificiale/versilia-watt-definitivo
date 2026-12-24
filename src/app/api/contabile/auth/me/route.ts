import { NextResponse } from "next/server";
import { getContabileAccess } from "@/lib/contabile-auth";
import { ensureContabileTables } from "@/lib/contabile-db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureContabileTables();
  } catch {
    // Se il database non risponde, la pagina mostrerà l'errore al primo uso.
  }
  const access = await getContabileAccess();
  if (!access) return NextResponse.json({ user: null, viaRedazione: false });
  if (access.tipo === "redazione") {
    return NextResponse.json({
      user: { id: "redazione", username: "redazione", displayName: "Redazione (capo)", role: "admin" },
      viaRedazione: true,
    });
  }
  return NextResponse.json({ user: access.user, viaRedazione: false });
}
