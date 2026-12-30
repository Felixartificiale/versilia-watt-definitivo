import type { Metadata } from "next";
import Link from "next/link";
import ScaricaCodice from "@/components/ScaricaCodice";
import { leggiSorgenti } from "@/lib/sorgenti";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Codice sorgente · CER Camaiore",
  description: "Scarica il codice del progetto, composto direttamente dal browser.",
};

export default async function CodicePage() {
  const { file, immagini, totale } = await leggiSorgenti();

  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <header className="border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[900px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link href="/" className="masthead text-[15px] tracking-[0.06em] text-[#241c16]">
            CER Camaiore
          </Link>
          <Link
            href="/"
            className="border border-[#241c16]/40 px-2.5 py-1 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:border-[#241c16]"
          >
            ← Gazzettino
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[900px] px-4 py-8">
        <div className="paper-texture px-5 py-8 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-9">
          <div className="rule-double" />
          <p className="eyebrow mt-5 text-[12.5px] text-[#4a5f34]">Codice sorgente</p>
          <h1 className="headline mt-2 text-[clamp(27px,4.2vw,38px)] leading-tight font-semibold">
            Portati via il progetto
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#2f251e] italic">
            Questa pagina contiene il codice del giornale. Il pulsante qui sotto costruisce
            l&apos;archivio <strong>dentro il tuo browser</strong>: funziona anche quando i
            download dal server vengono bloccati.
          </p>

          <div className="mt-5 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-3 py-2.5 text-[13px] leading-snug text-[#2f251e]">
            <strong>Se il pulsante non parte</strong>, usa l&apos;elenco qui sotto: apri un file,
            premi <em>Copia</em> e incollalo sul tuo PC nello stesso percorso. Il codice sono solo
            testi: si possono sempre copiare.
          </div>

          <div className="mt-6">
            <ScaricaCodice file={file} immagini={immagini} totale={totale} />
          </div>

          <div className="rule-double mt-8" />
          <p className="mt-3 text-center text-[13px] tracking-[0.06em] uppercase text-[#44392f]">
            Produci · Condividi · Risparmia
          </p>
        </div>
      </main>
    </div>
  );
}
