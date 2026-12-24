import { NextResponse } from "next/server";
import { clearContabileCookie } from "@/lib/contabile-auth";

export const dynamic = "force-dynamic";

export async function POST() {
  await clearContabileCookie();
  return NextResponse.json({ ok: true });
}
