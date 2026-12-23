import type { Metadata } from "next";
import Link from "next/link";
import { ARTICOLI_ATTO } from "@/lib/attoCostitutivo";

export const metadata: Metadata = {
  title: "Atto costitutivo · CER Camaiore",
  description:
    "L'atto costitutivo della Comunità Energetica Rinnovabile Camaiore, sottoscritto il 29 ottobre 2025: fondatori, oggetto, soci e primo Consiglio Direttivo.",
};

const FONDATORI = [
  { nome: "Comune di Camaiore", chi: "Marcello Pierucci, Sindaco pro tempore" },
  {
    nome: "Venerabile Confraternita di Misericordia Capezzano Pianore",
    chi: "Vincenzo Palagi, amministratore unico",
  },
  { nome: "Pluriservizi Camaiore Spa", chi: "Riccardo Pardini, amministratore unico" },
  {
    nome: "Associazione Albergatori Lido di Camaiore",
    chi: "Maria Bracciotti, amministratore unico",
  },
  { nome: "Consorzio Riviera Toscana Lido di Camaiore", chi: "Marco Daddio, presidente" },
  {
    nome: "In nome proprio",
    chi: "Paolo Pardini, Daniele Tofanelli, Nicola Raffaelli, Sara Pescaglini",
  },
];

export default function StatutoPage() {
  return (
    <div className="min-h-screen bg-[#e6ddc6]">
      <header className="border-b border-[#2b211a] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[900px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link href="/" className="masthead text-[15px] tracking-[0.16em] text-[#2b211a]">
            CER Camaiore
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/burocrazia"
              className="border border-[#2b211a]/40 px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase hover:border-[#2b211a]"
            >
              ← Burocrazia
            </Link>
            <Link
              href="/#giornale"
              className="bg-[#2b211a] px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase text-[#faf5e8] hover:bg-[#566b3f]"
            >
              📰 Gazzettino
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[960px] px-4 py-8">
        <div className="paper-texture px-5 py-9 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-12">
          <div className="flex items-baseline justify-between text-[#574a3f]">
            <span className="eyebrow text-[10px]">Versilia Watt</span>
            <span className="eyebrow text-[10px]">Documento ufficiale</span>
          </div>
          <div className="rule-double mt-2" />
          <h1 className="headline mt-5 text-center text-[clamp(38px,7.5vw,72px)] leading-[0.95] font-semibold">
            L&apos;atto costitutivo
          </h1>
          <p className="mx-auto mt-4 max-w-[640px] text-center text-[19px] leading-snug italic text-balance text-[#3a2f27]">
            Il 29 ottobre 2025, nel palazzo municipale di Camaiore, nasce la Comunità Energetica
            Rinnovabile Camaiore
          </p>
          <div className="rule-double mt-5" />

          <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_1.9fr]">
            <div className="text-center">
              <img
                src="/images/logo-cer-camaiore.svg"
                alt="Logo CER Camaiore, Comunità Energetica Rinnovabile"
                className="mx-auto w-40"
              />
              <a
                href="/documenti/statuto-cer-camaiore.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block bg-[#2b211a] px-4 py-2.5 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#faf5e8] hover:bg-[#566b3f]"
              >
                Apri il PDF originale
              </a>
            </div>
            <section className="border border-[#2b211a] px-4 py-3">
              <h2 className="headline border-b border-[#2b211a] pb-1.5 text-[21px] font-semibold uppercase">
                I fondatori
              </h2>
              <dl>
                {FONDATORI.map((f) => (
                  <div key={f.nome} className="border-b border-[#2b211a]/25 py-1.5 last:border-0">
                    <dt className="text-[15.5px] leading-snug font-semibold">{f.nome}</dt>
                    <dd className="text-[15px] leading-snug text-[#574a3f]">{f.chi}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <div className="rule-double mt-7" />
          <p className="mt-3 text-center text-[17px] italic">
            «I comparenti convengono e stipulano quanto segue»
          </p>

          <div lang="it" className="np-colonne mt-5 text-[16px] leading-[1.45] sm:columns-2 sm:[column-gap:2rem]">
            {ARTICOLI_ATTO.map((a) => (
              <section key={a.n} className="mb-6">
                <h2 className="mb-2 break-after-avoid border-t border-[#2b211a] pt-2 text-left">
                  <span className="eyebrow block text-[10px] text-[#566b3f]">Articolo {a.n}</span>
                  <span className="headline block text-[22px] leading-tight font-semibold">
                    {a.titolo}
                  </span>
                </h2>
                {a.paragrafi.map((p) => (
                  <p key={p} className="mb-2">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>

          <div className="rule-thin" />
          <p className="mt-4 text-center text-[15px] leading-relaxed">
            <em>Letto, approvato e sottoscritto.</em> [Firme omesse]
            <br />
            Registrato all&apos;Agenzia delle Entrate, Ufficio Territoriale di Viareggio, il
            10/11/2025 al n. 711 serie 3.
          </p>

          <aside className="mt-6 border border-[#2b211a]/50 px-4 py-3 text-[14.5px] leading-relaxed">
            Gli articoli riportano il testo della copia per la pubblicazione, senza dati personali;
            i titoli e il riquadro dei fondatori sono a cura della redazione. Lo statuto di 21
            articoli, allegato «A» dell&apos;atto, è un documento a parte:{" "}
            <a
              href="/documenti/statuto-associazione-cer-camaiore.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline underline-offset-2"
            >
              apri lo statuto in PDF
            </a>
            .
          </aside>

          <div className="rule-double mt-8" />
          <p className="mt-3 text-center text-[11px] tracking-[0.18em] uppercase text-[#574a3f]">
            Produci · Condividi · Risparmia
          </p>
        </div>
      </main>
    </div>
  );
}
