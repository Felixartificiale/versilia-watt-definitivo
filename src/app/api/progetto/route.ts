import { NextResponse } from "next/server";
import { bloccaSeNonAutenticato } from "@/lib/redazione";
import { leggiSorgenti } from "@/lib/sorgenti";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// I dati servono solo al pannello della redazione; la pagina /codice continua
// a leggere gli stessi file lato server come prima.
export async function GET() {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  try {
    const dati = await leggiSorgenti();
    return NextResponse.json(dati, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Non è stato possibile leggere i file del progetto." },
      { status: 500 }
    );
  }
}
