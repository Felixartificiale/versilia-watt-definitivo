import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CopiaTesto from "@/components/CopiaTesto";
import { creaPacchetto } from "@/lib/pacchetto";

export const dynamic = "force-dynamic";

const FORMATI = {
  json: { etichetta: "JSON", mime: "application/json", estensione: "json" },
  sql: { etichetta: "SQL", mime: "application/sql", estensione: "sql" },
  csv: { etichetta: "CSV", mime: "text/csv", estensione: "csv" },
} as const;

type Formato = keyof typeof FORMATI;

export const metadata: Metadata = {
  title: "Testo del backup · CER Camaiore",
};

export default async function TestoPage({ params }: { params: Promise<{ formato: string }> }) {
  const { formato } = await params;
  if (!(formato in FORMATI)) notFound();

  const chiave = formato as Formato;
  const pacchetto = await creaPacchetto();
  const testo = pacchetto[chiave];
  const data = new Date().toISOString().slice(0, 10);
  const nomeFile = `versilia-watt-${data}.${FORMATI[chiave].estensione}`;

  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <header className="border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[1000px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link href="/" className="masthead text-[15px] tracking-[0.06em] text-[#241c16]">
            CER Camaiore
          </Link>
          <Link
            href="/scarica"
            className="border border-[#241c16]/40 px-2.5 py-1 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] hover:border-[#241c16]"
          >
            ← Altri download
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1000px] px-4 py-8">
        <div className="paper-texture px-5 py-7 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-9">
          <div className="rule-double" />
          <p className="eyebrow mt-4 text-[12.5px] text-[#4a5f34]">Copia di sicurezza · {FORMATI[chiave].etichetta}</p>
          <h1 className="headline mt-2 text-[clamp(26px,4vw,38px)] leading-tight font-semibold">
            Contenuto del file {FORMATI[chiave].etichetta}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[#2f251e] italic">
            Questa pagina contiene l&apos;intero file come testo. Non serve scaricare nulla:
            premi <strong>Copia tutto</strong>, apri un file di testo sul tuo computer, incolla e
            salva come <code className="bg-[#241c16]/10 px-1">{nomeFile}</code>.
          </p>
          <div className="rule-thin mt-4" />
          <div className="mt-4">
            <CopiaTesto testo={testo} nomeFile={nomeFile} />
          </div>
          <p className="mt-4 text-[12px] leading-snug text-[#44392f]">
            Comandi utili: <strong>Ctrl+A</strong> seleziona tutto il riquadro,{" "}
            <strong>Ctrl+C</strong> copia. Su Mac usa <strong>Cmd</strong> al posto di Ctrl.
            Per il SQL il ripristino è: <code className="bg-[#241c16]/10 px-1">psql &quot;$DATABASE_URL&quot; -f {nomeFile}</code>.
          </p>
          <div className="rule-double mt-6" />
        </div>
      </main>
    </div>
  );
}
