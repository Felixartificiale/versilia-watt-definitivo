import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Statuto · CER Camaiore",
  description:
    "Statuto della Comunità Ecologica di Camaiore: finalità, soci, organi, assemblea e ripartizione degli incentivi.",
};

const ARTICOLI = [
  {
    n: "Art. 1",
    titolo: "Costituzione e denominazione",
    testo:
      "È costituita l'associazione senza scopo di lucro «Comunità Ecologica di Camaiore», che opera con il nome di Versilia Watt. L'associazione ha sede nel Comune di Camaiore e non ha fini di lucro.",
  },
  {
    n: "Art. 2",
    titolo: "Finalità",
    testo:
      "L'associazione promuove la produzione, l'autoconsumo e la condivisione di energia rinnovabile sul territorio comunale, la riduzione dei consumi, la lotta alla povertà energetica e la diffusione della cultura dell'energia condivisa, in particolare attraverso una Comunità Energetica Rinnovabile (CER).",
  },
  {
    n: "Art. 3",
    titolo: "Attività",
    testo:
      "Per il raggiungimento delle finalità l'associazione: gestisce lo sportello energia; realizza attività di informazione e formazione, anche nelle scuole; accompagna i soci nelle pratiche di adesione; collabora con il Comune, le imprese e le associazioni del territorio; redige e pubblica il gazzettino «Versilia Watt».",
  },
  {
    n: "Art. 4",
    titolo: "Soci",
    testo:
      "Possono aderire persone fisiche, imprese, enti e associazioni che abbiano un'utenza elettrica nella zona di riferimento della comunità. L'adesione è gratuita ed è subordinata all'accettazione del presente statuto. La quota associativa annuale è stabilita dall'assemblea.",
  },
  {
    n: "Art. 5",
    titolo: "Diritti e doveri dei soci",
    testo:
      "I soci partecipano alle assemblee, votano il bilancio, consultano i dati di produzione e di ripartizione degli incentivi e possono recedere in ogni momento senza penali. Sono tenuti al rispetto dello statuto e del regolamento.",
  },
  {
    n: "Art. 6",
    titolo: "Organi dell'associazione",
    testo:
      "Sono organi dell'associazione: l'Assemblea dei soci, il Consiglio Direttivo e il Collegio dei revisori. Le cariche sono gratuite.",
  },
  {
    n: "Art. 7",
    titolo: "Assemblea dei soci",
    testo:
      "L'assemblea è convocata almeno una volta l'anno; le sedute sono aperte ai soci e il verbale è pubblicato entro tre giorni. Delibera sul bilancio, sullo statuto, sul regolamento e sulla ripartizione degli incentivi.",
  },
  {
    n: "Art. 8",
    titolo: "Consiglio Direttivo",
    testo:
      "Il Consiglio Direttivo è composto dai soci eletti dall'assemblea e resta in carica tre anni. Al suo interno sono nominati il Presidente e il Vicepresidente. Il Consiglio dà attuazione alle delibere assembleari e cura la gestione ordinaria.",
  },
  {
    n: "Art. 9",
    titolo: "Ripartizione degli incentivi",
    testo:
      "Gli incentivi riconosciuti dal GSE sull'energia condivisa sono ripartiti secondo il regolamento approvato dall'assemblea, che destina una quota alla gestione, una ai soci produttori, una ai soci consumatori e una a progetti sociali e ambientali sul territorio.",
  },
  {
    n: "Art. 10",
    titolo: "Trasparenza",
    testo:
      "Bilancio, verbali e dati di produzione sono depositati presso la sede e consultabili dai soci. L'associazione pubblica periodicamente i dati di produzione, condivisione e ripartizione degli incentivi.",
  },
  {
    n: "Art. 11",
    titolo: "Modifiche allo statuto e scioglimento",
    testo:
      "Le modifiche allo statuto sono deliberate dall'assemblea con la maggioranza qualificata prevista dal regolamento. In caso di scioglimento, il patrimonio residuo è devoluto ad associazioni con finalità analoghe.",
  },
];

export default function StatutoPage() {
  return (
    <div className="min-h-screen bg-[#e6ddc6]">
      <header className="border-b border-[#2b211a] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[900px] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <Link href="/" className="masthead text-[15px] tracking-[0.16em] text-[#2b211a]">
            Versilia Watt
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/burocrazia"
              className="border border-[#2b211a]/40 px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] uppercase hover:border-[#2b211a]"
            >
              ← Iscriviti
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

      <main className="mx-auto max-w-[820px] px-4 py-8">
        <div className="paper-texture px-5 py-9 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-12">
          <div className="rule-double" />

          <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:items-center">
            <img
              src="/images/statuto-cer.svg"
              alt="Statuto CER Camaiore"
              className="h-28 w-28 shrink-0"
            />
            <div className="text-center sm:text-left">
              <p className="eyebrow text-[10px] text-[#1B4B8F]">Documento ufficiale</p>
              <h1 className="headline mt-1 text-[clamp(26px,4vw,38px)] leading-tight font-semibold">
                Statuto dell&apos;associazione
              </h1>
              <p className="mt-1 text-[13px] tracking-[0.1em] uppercase text-[#574a3f]">
                Comunità Ecologica di Camaiore · Versilia Watt
              </p>
            </div>
          </div>

          <div className="rule-thin mt-6" />

          <p className="mt-4 text-[15.5px] leading-relaxed text-[#3a2f27] italic">
            Testo sintetico dello statuto per la consultazione online. Il documento integrale,
            firmato dai soci fondatori, è depositato presso la sede dell&apos;associazione e
            disponibile allo sportello energia.
          </p>

          <div className="mt-7 space-y-5">
            {ARTICOLI.map((a) => (
              <section key={a.n}>
                <div className="flex items-baseline gap-3">
                  <span className="eyebrow shrink-0 text-[9px] text-[#1B4B8F]">{a.n}</span>
                  <h2 className="headline text-[18px] leading-tight font-semibold">{a.titolo}</h2>
                </div>
                <p className="mt-1.5 border-l-2 border-[#1B4B8F]/30 pl-3 text-[15px] leading-relaxed">
                  {a.testo}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-8 border border-[#1B4B8F]/40 bg-[#1B4B8F]/5 p-4">
            <p className="text-[14px] leading-relaxed">
              <strong>Per richiedere il testo integrale</strong> o chiarimenti sugli articoli, scrivi
              allo sportello energia oppure partecipa a una delle assemblee: le sedute sono aperte ai
              soci e il verbale viene pubblicato.
            </p>
            <Link
              href="/contattaci"
              className="mt-2 inline-block bg-[#566b3f] px-4 py-2.5 text-[10px] font-semibold tracking-[0.18em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c]"
            >
              Contatta lo sportello
            </Link>
          </div>

          <div className="rule-double mt-8" />
          <p className="mt-3 text-center text-[11px] tracking-[0.18em] uppercase text-[#574a3f]">
            Prudici · Condividi · Risparmia
          </p>
        </div>
      </main>
    </div>
  );
}
