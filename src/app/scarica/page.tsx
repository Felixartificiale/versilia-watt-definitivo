import type { Metadata } from "next";
import Link from "next/link";
import AccessoBackup from "@/components/AccessoBackup";
import ScaricaPacchetto from "@/components/ScaricaPacchetto";
import { getCurrentMember } from "@/lib/auth";
import { creaPacchetto } from "@/lib/pacchetto";
import { passwordPredefinitaInUso } from "@/lib/redazione";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scarica e conserva · CER Camaiore",
  description:
    "Scarica il giornale, il backup dei contenuti e il progetto completo di Versilia Watt.",
};

export default async function ScaricaPage() {
  const [pacchetto, membro] = await Promise.all([creaPacchetto(), getCurrentMember()]);
  const oggi = new Date().toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });


  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <div
        className="pointer-events-none fixed inset-0 opacity-50"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 0%, rgba(250,245,232,0.9), transparent 65%), repeating-linear-gradient(90deg, rgba(43,33,26,0.02) 0 1px, transparent 1px 90px)",
        }}
      />

      <header className="relative z-10 border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[1000px] items-center justify-between gap-3 px-4 py-2">
          <Link href="/" className="masthead text-[15px] tracking-[0.06em] text-[#241c16]">
            CER Camaiore
          </Link>
          <Link
            href="/"
            className="border border-[#241c16]/40 px-2.5 py-1 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] transition-colors hover:border-[#241c16]"
          >
            ← Torna al gazzettino
          </Link>
        </div>
      </header>

      <main className="relative z-10 px-4 py-8">
        <div className="mx-auto max-w-[1000px]">
          <div className="paper-texture px-5 py-8 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-10 sm:py-10">
            <div className="rule-double" />
            <p className="eyebrow mt-5 text-[12.5px] text-[#4a5f34]">Archivio e copie</p>
            <h1 className="headline mt-2 text-[clamp(30px,4.6vw,44px)] leading-[1.05] font-semibold">
              Salva il giornale e portalo con te
            </h1>
            <p className="mt-3 max-w-3xl text-[16px] leading-relaxed text-[#2f251e] italic">
              Da qui scarichi tutto: il numero da stampare, i contenuti della redazione e il
              progetto completo. Aggiornato al {oggi}.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ["Articoli", pacchetto.riepilogo.articoli],
                ["Bozze", pacchetto.completo ? pacchetto.riepilogo.bozze : "—"],
                ["Commenti", pacchetto.riepilogo.commenti],
                ["Soci", pacchetto.riepilogo.soci ?? "—"],
              ].map(([label, valore]) => (
                <div key={String(label)} className="border border-[#241c16]/35 px-3 py-2 text-center">
                  <p className="headline text-[22px] leading-none font-semibold">{valore}</p>
                  <p className="eyebrow mt-1 text-[12px] text-[#44392f]">{label}</p>
                </div>
              ))}
            </div>

            <div className="rule-thin mt-6" />

            <div className="mt-6">
              {!pacchetto.completo && (
                <AccessoBackup passwordDaImpostare={passwordPredefinitaInUso()} />
              )}
              <ScaricaPacchetto pacchetto={pacchetto} />
            </div>

            <div className="mt-6 border border-[#241c16]/35 p-4">
              <h2 className="headline text-[19px] leading-tight font-semibold">
                Video di presentazione
              </h2>
              <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">
                La carrellata del gazzettino in 55 secondi: copertina, sfogliata delle doppie
                pagine, redazione e pagine del sito. Da mostrare in assemblea.
              </p>
              <video
                controls
                preload="metadata"
                className="mt-3 w-full border border-[#241c16]/30 bg-black"
                src="/video/versilia-watt-presentazione.mp4"
              />
              <a
                href="/video/versilia-watt-presentazione.mp4"
                download
                className="mt-2 inline-block border border-[#241c16]/50 px-4 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:border-[#241c16]"
              >
                Scarica il video (MP4)
              </a>
            </div>

            <div className="mt-5 border-2 border-[#241c16] p-4">
              <h2 className="headline text-[20px] leading-tight font-semibold">
                Il download è bloccato? Copia il testo
              </h2>
              <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">
                Alcune anteprime protette impediscono ai siti di salvare file. Questa via
                funziona sempre: apri la pagina del formato, premi <strong>Copia tutto</strong>,
                incolla in un file di testo e salvalo con il nome indicato.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {[
                  ["json", "Apri il JSON come testo"],
                  ["sql", "Apri l'SQL come testo"],
                  ["csv", "Apri il CSV come testo"],
                ].map(([formato, etichetta]) => (
                  <a
                    key={formato}
                    href={`/scarica/testo/${formato}`}
                    target="_blank"
                    rel="noreferrer"
                    className="border border-[#241c16]/50 px-3 py-2.5 text-center text-[12.5px] font-semibold tracking-[0.14em] uppercase hover:border-[#241c16]"
                  >
                    {etichetta}
                  </a>
                ))}
              </div>
              <p className="mt-2 text-[13px] leading-snug text-[#44392f]">
                Si apre in una nuova scheda: il contenuto è testo semplice, non un download.
              </p>
            </div>

            <div className="mt-8 border border-[#241c16]/40 bg-[#241c16]/[0.03] p-4">
              <h2 className="headline text-[18px] font-semibold uppercase">Conservare e ripristinare</h2>
              <ol className="mt-2 space-y-1.5 text-[14px] leading-snug text-[#2f251e]">
                <li>
                  <strong>1.</strong> Scarica il backup <strong>SQL</strong> ogni volta che pubblichi
                  nuovi articoli: è la copia più completa e si ripristina in un comando.
                </li>
                <li>
                  <strong>2.</strong> Conserva anche lo <strong>ZIP del progetto</strong>: contiene il
                  codice e le immagini, non i testi.
                </li>
                <li>
                  <strong>3.</strong> Per ripristinare i contenuti su un altro computer:
                  <code className="mx-1 bg-[#241c16]/10 px-1">
                    psql &quot;$DATABASE_URL&quot; -f versilia-watt-...sql
                  </code>
                </li>
                <li>
                  <strong>4.</strong> Per mostrare il giornale ai soci senza computer: usa la
                  versione stampabile e salva in PDF, poi condividi il file.
                </li>
              </ol>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <Link
                href="/"
                className="border border-[#241c16]/50 px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase transition-colors hover:border-[#241c16]"
              >
                Sfoglia il gazzettino
              </Link>
              <Link
                href="/iscriviti"
                className="bg-[#241c16] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] transition-colors hover:bg-[#4a5f34]"
              >
                Iscriviti
              </Link>
            </div>

            <div className="rule-double mt-8" />
            <p className="mt-3 text-center text-[13px] tracking-[0.06em] uppercase text-[#44392f]">
              Produci · Condividi · Risparmia{membro ? ` · ciao ${membro.name}` : ""}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
