import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import PrintSheets from "@/components/PrintSheets";
import PrintButton from "@/components/PrintButton";
import { issueNumber } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Stampa · Versilia Watt",
  description: "Il fascicolo completo di Versilia Watt in pagine pronte per la stampa o il PDF.",
};

export default async function StampaPage() {
  // Caricamento lato server: la pagina non dipende da richieste del browser.
  const righe = await db
    .select()
    .from(articles)
    .orderBy(asc(articles.pageNumber), asc(articles.id));
  const pubblicati = righe.filter((a) => a.status !== "draft");
  const edizione = new Date();

  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <div className="no-print sticky top-0 z-20 border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[1000px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <span className="masthead text-[15px] tracking-[0.06em]">Versilia Watt — stampa</span>
          <div className="flex flex-wrap items-center gap-2">
            <PrintButton />
            <Link
              href="/scarica"
              className="border border-[#241c16]/50 px-4 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:border-[#241c16]"
            >
              Altri download
            </Link>
            <Link
              href="/"
              className="px-2 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f] underline underline-offset-4 hover:text-[#241c16]"
            >
              ← Gazzettino
            </Link>
          </div>
        </div>
        <p className="mx-auto max-w-[1000px] px-4 pb-2 text-[13px] text-[#44392f] italic">
          Nel pannello di stampa scegli «Salva come PDF» per ottenere il file da inviare ai soci.
        </p>
      </div>

      <main className="mx-auto max-w-[1000px] px-3 py-5">
        <PrintSheets
          articles={pubblicati}
          editionDate={edizione}
          editionNumber={issueNumber(edizione)}
        />
      </main>
    </div>
  );
}
