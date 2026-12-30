import type { Metadata } from "next";
import Link from "next/link";
import DepositoFile from "@/components/DepositoFile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Deposito file · CER Camaiore",
  description: "Carica un archivio perché venga letto e modificato.",
};

export default function CaricaPage() {
  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <header className="border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[860px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link href="/" className="masthead text-[15px] tracking-[0.06em] text-[#241c16]">
            CER Camaiore
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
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

      <main className="mx-auto max-w-[860px] px-4 py-8">
        <div className="paper-texture px-5 py-8 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-9">
          <div className="rule-double" />
          <p className="eyebrow mt-5 text-[12.5px] text-[#4a5f34]">Passaggio di lavoro</p>
          <h1 className="headline mt-2 text-[clamp(27px,4.2vw,38px)] leading-tight font-semibold">
            Deposito file
          </h1>
          <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-[#2f251e] italic">
            Carica qui un archivio: viene salvato nella cartella <code>uploads/</code> del
            progetto. Al messaggio successivo potrò aprirlo, leggerlo e modificarlo.
          </p>

          <div className="mt-5 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-3 py-2.5 text-[13px] leading-snug text-[#2f251e]">
            <strong>Deposito della redazione.</strong> Carica qui le immagini e i documenti da
            inserire nel gazzettino. Dopo il caricamento, indica in chat o per email il nome del
            file: verrà impaginato nella pagina scelta.&nbsp;
            <strong>Come funziona:</strong>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4">
              <li>carichi lo ZIP qui sopra</li>
              <li>mi scrivi in chat il nome del file (lo vedi nell&apos;elenco)</li>
              <li>lo apro, lo confronto con il progetto e ti dico cosa c&apos;è e cosa manca</li>
              <li>se serve, produco un archivio aggiornato da scaricare</li>
            </ol>
          </div>

          <div className="mt-6">
            <DepositoFile />
          </div>

          <div className="mt-7 border border-[#241c16]/35 p-3">
            <p className="text-[12px] leading-snug text-[#2f251e]">
              <strong>Attenzione:</strong> il deposito vive nello stesso ambiente di lavoro del
              progetto. Se l&apos;ambiente viene azzerato, i file caricati spariscono. Tieni sempre
              una copia sul tuo computer: il deposito serve per lavorare insieme, non come backup.
            </p>
          </div>

          <div className="rule-double mt-7" />
          <p className="mt-3 text-center text-[13px] tracking-[0.06em] uppercase text-[#44392f]">
            Produci · Condividi · Risparmia
          </p>
        </div>
      </main>
    </div>
  );
}
