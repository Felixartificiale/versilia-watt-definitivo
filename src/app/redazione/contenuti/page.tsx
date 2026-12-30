import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { redazioneAutenticata } from "@/lib/redazione";
import { PAGES, readingTime } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contenuti · Redazione CER Camaiore",
  description: "Analisi dei testi del gazzettino: lunghezze, sezioni, articoli da rivedere.",
};

function parole(testo: string): number {
  return testo.trim().split(/\s+/).filter(Boolean).length;
}

function dataIt(d: Date): string {
  return new Date(d).toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default async function ContenutiPage() {
  const tutte = await db
    .select()
    .from(articles)
    .orderBy(asc(articles.pageNumber), asc(articles.id));
  // Le bozze si vedono solo dopo l'accesso alla Redazione.
  const righe = (await redazioneAutenticata()) ? tutte : tutte.filter((a) => a.status !== "draft");

  const pubblicati = righe.filter((a) => a.status !== "draft");
  const bozze = righe.filter((a) => a.status === "draft");
  const totaleParole = pubblicati.reduce((t, a) => t + parole(a.content), 0);

  // Candidati alla riscrittura: testi brevi oppure senza sommario/immagine,
  // e comunque i cinque più corti (utili come punto di partenza).
  const incompleti = pubblicati.filter(
    (a) => parole(a.content) < 120 || !a.subtitle?.trim() || !a.imageUrl?.trim()
  );
  const piuBrevi = [...pubblicati]
    .sort((a, b) => parole(a.content) - parole(b.content))
    .slice(0, 5);
  const daRivedere = Array.from(
    new Map([...incompleti, ...piuBrevi].map((a) => [a.id, a])).values()
  ).sort((a, b) => parole(a.content) - parole(b.content));

  const perPagina = PAGES.map((pagina) => ({
    ...pagina,
    articoli: righe.filter((a) => a.pageNumber === pagina.n),
  }));

  const mediaParole = pubblicati.length ? Math.round(totaleParole / pubblicati.length) : 0;

  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <header className="border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link href="/" className="masthead text-[15px] tracking-[0.06em] text-[#241c16]">
            CER Camaiore
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/redazione"
              className="border border-[#241c16]/40 px-2.5 py-1 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:border-[#241c16]"
            >
              Redazione
            </Link>
            <Link
              href="/"
              className="border border-[#241c16]/40 px-2.5 py-1 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:border-[#241c16]"
            >
              ← Gazzettino
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 py-8">
        <div className="paper-texture px-5 py-8 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-9">
          <div className="rule-double" />
          <p className="eyebrow mt-5 text-[12.5px] text-[#4a5f34]">Analisi dei contenuti</p>
          <h1 className="headline mt-2 text-[clamp(28px,4.4vw,42px)] leading-tight font-semibold">
            Tutti i testi del gazzettino
          </h1>
          <p className="mt-2 max-w-3xl text-[16px] leading-relaxed text-[#2f251e] italic">
            Una vista da redazione: lunghezza dei testi, sezioni, articoli da riscrivere. Da qui
            puoi aprire ogni pezzo nell&apos;editor e modificarlo.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Pubblicati", pubblicati.length],
              ["Bozze", bozze.length],
              ["Parole totali", totaleParole.toLocaleString("it-IT")],
              ["Media parole", mediaParole],
            ].map(([k, v]) => (
              <div key={String(k)} className="border border-[#241c16]/35 px-3 py-2 text-center">
                <p className="headline text-[22px] leading-none font-semibold">{v}</p>
                <p className="eyebrow mt-1 text-[12px] text-[#44392f]">{k}</p>
              </div>
            ))}
          </div>

          {daRivedere.length > 0 && (
            <div className="mt-6 border border-[#241c16] p-4">
              <h2 className="headline text-[19px] font-semibold">
                Da rivedere ({daRivedere.length})
              </h2>
              <p className="mt-1 text-[13px] leading-snug text-[#2f251e]">
                I testi più brevi, più quelli senza sommario o immagine: i candidati naturali per
                la riscrittura di oggi.
              </p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {daRivedere.map((a) => (
                  <li key={a.id} className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="min-w-0">
                      <span className="eyebrow mr-1 text-[12px] text-[#44392f]">
                        p.{a.pageNumber}
                      </span>
                      <span className="font-semibold">{a.title}</span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-[12.5px] text-[#44392f]">
                      {parole(a.content)} parole
                    </span>
                    <Link
                      href={`/?edit=${a.id}`}
                      className="shrink-0 text-[12.5px] font-semibold tracking-[0.14em] uppercase underline underline-offset-4 hover:text-[#4a5f34]"
                    >
                      Riscrivi
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 space-y-7">
            {perPagina.map((pagina) => (
              <section key={pagina.n}>
                <div className="flex items-baseline justify-between gap-3 border-b-2 border-[#241c16] pb-1">
                  <h2 className="headline text-[21px] font-semibold">
                    {pagina.n}. {pagina.name}
                  </h2>
                  <span className="eyebrow text-[12px] text-[#44392f]">
                    {pagina.articoli.length} articoli
                  </span>
                </div>

                {pagina.articoli.length === 0 ? (
                  <p className="mt-2 text-[14px] italic text-[#44392f]">
                    Pagina senza articoli.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#241c16]/15">
                    {pagina.articoli.map((a) => (
                      <li key={a.id} className="py-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                          <p className="eyebrow text-[12px] text-[#44392f]">
                            {a.category} · {dataIt(a.publishedAt)}
                            {a.status === "draft" && (
                              <span className="ml-1 border border-[#44392f] px-1 text-[11.5px]">
                                BOZZA
                              </span>
                            )}
                          </p>
                          <p className="text-[13px] tabular-nums text-[#44392f]">
                            {parole(a.content)} parole · {a.content.length} caratteri ·{" "}
                            {readingTime(a.content)}′
                          </p>
                        </div>

                        <details className="group mt-0.5">
                          <summary className="cursor-pointer list-none">
                            <span className="headline text-[18px] leading-tight font-semibold group-open:text-[#4a5f34]">
                              {a.title}
                            </span>
                            <span className="ml-2 text-[12.5px] tracking-[0.14em] uppercase text-[#44392f] underline underline-offset-4">
                              apri testo
                            </span>
                            {!a.subtitle?.trim() && (
                              <span className="ml-2 border border-[#a31621] px-1 text-[11.5px] tracking-[0.1em] uppercase text-[#a31621]">
                                senza sommario
                              </span>
                            )}
                            {!a.imageUrl?.trim() && (
                              <span className="ml-2 border border-[#a31621] px-1 text-[11.5px] tracking-[0.1em] uppercase text-[#a31621]">
                                senza immagine
                              </span>
                            )}
                          </summary>
                          {a.subtitle && (
                            <p className="mt-1 text-[14px] italic text-[#2f251e]">{a.subtitle}</p>
                          )}
                          <div className="mt-2 max-h-[420px] overflow-y-auto border-l-2 border-[#241c16]/20 pl-3">
                            {a.content.split(/\n\s*\n/).map((par, i) => (
                              <p key={i} className="mb-2 text-[14px] leading-relaxed last:mb-0">
                                {par}
                              </p>
                            ))}
                          </div>
                        </details>

                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                          <Link
                            href={`/?edit=${a.id}`}
                            className="text-[12.5px] font-semibold tracking-[0.14em] uppercase text-[#4a5f34] underline underline-offset-4 hover:text-[#3d4d2c]"
                          >
                            Modifica nell&apos;editor
                          </Link>
                          <span className="text-[12.5px] uppercase tracking-[0.14em] text-[#44392f]">
                            {a.author}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="rule-double mt-8" />
          <p className="mt-3 text-center text-[13px] tracking-[0.06em] uppercase text-[#44392f]">
            Le modifiche pubblicate compaiono subito nel gazzettino
          </p>
        </div>
      </main>
    </div>
  );
}
