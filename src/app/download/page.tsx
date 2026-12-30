import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Download diretto · CER Camaiore",
  description: "Scarica l'archivio completo del progetto CER Camaiore.",
};

const FILE = [
  {
    href: "/download/ISTRUZIONI-PER-ALTRA-AI.txt",
    nome: "ISTRUZIONI-PER-ALTRA-AI.txt",
    titolo: "🔑 Da incollare a un'altra AI (15 KB)",
    testo:
      "La chiave per riprendere il lavoro: un testo da copiare e incollare in una nuova conversazione. Contiene stato, funzioni, regole grafiche e cosa manca.",
    cta: "Scarica le istruzioni",
  },
  {
    href: "/download/Versilia-Watt-riepilogo.pdf",
    nome: "Versilia-Watt-riepilogo.pdf",
    titolo: "📄 Riepilogo del progetto (PDF, 4 pagine)",
    testo:
      "Tutto scritto: cos'è il progetto, cosa è fatto, cosa manca, le credenziali, le regole di stile e il codice di ripresa da incollare. Da conservare sul PC.",
    cta: "Scarica il PDF",
  },
  {
    href: "/download/1-CODICE-src.zip",
    nome: "1-CODICE-src.zip",
    titolo: "① PARTE 1 — Il codice (100 KB)",
    testo:
      "La cartella src completa, 46 file. È la parte più importante: si carica su GitHub per prima. Apri LEGGIMI.txt dentro l'archivio.",
    cta: "Scarica la parte 1",
  },
  {
    href: "/download/2-IMMAGINI-public.zip",
    nome: "2-IMMAGINI-public.zip",
    titolo: "② PARTE 2 — Le immagini (4,9 MB)",
    testo:
      "La cartella public con le 8 immagini: copertina, logo CER, Statuto, mappa cabine e foto del Comune. Senza video, per restare leggera.",
    cta: "Scarica la parte 2",
  },
  {
    href: "/download/3-CONFIGURAZIONI.zip",
    nome: "3-CONFIGURAZIONI.zip",
    titolo: "③ PARTE 3 — Configurazioni e documenti (194 KB)",
    testo:
      "package.json e gli altri file di configurazione, la cartella scripts e i documenti per te (istruzioni AI, SQL per Neon, PDF).",
    cta: "Scarica la parte 3",
  },
  {
    href: "/download/neon-pages.sql",
    nome: "neon-pages.sql",
    titolo: "Tabella pagine per Neon (21 KB)",
    testo:
      "Crea la tabella pages e carica le 8 pagine del sito. Da incollare nell'Editor SQL di Neon una volta sola.",
    cta: "Scarica il file SQL",
  },
  {
    href: "/download/neon-setup.sql",
    nome: "neon-setup.sql",
    titolo: "Database pronto per Neon (60 KB)",
    testo:
      "Crea le tabelle e carica i 29 articoli con un solo incolla nell'editor SQL di Neon. Non serve installare nulla sul PC.",
    cta: "Scarica il file di setup",
  },
  {
    href: "/download/versilia-watt-contenuti.sql",
    nome: "versilia-watt-contenuti.sql",
    titolo: "Backup dei testi (54 KB)",
    testo:
      "I 30 articoli e le 2 bozze in formato SQL: si ripristinano su qualsiasi PostgreSQL con un comando.",
    cta: "Scarica il file SQL",
  },
  {
    href: "/video/versilia-watt-presentazione.mp4",
    nome: "versilia-watt-presentazione.mp4",
    titolo: "Video di presentazione (7,5 MB)",
    testo: "La carrellata del gazzettino, 55 secondi, per l'assemblea o i social.",
    cta: "Scarica il video",
  },
  {
    href: "/images/copertina-cer.png",
    nome: "copertina-cer.png",
    titolo: "Copertina (3,8 MB)",
    testo: "L'illustrazione della prima pagina, in alta risoluzione.",
    cta: "Scarica l'immagine",
  },
  {
    href: "/download/CerCamaiore-Locandina.jpg",
    nome: "CerCamaiore-Locandina.jpg",
    titolo: "🖼️ Locandina CER Camaiore (1,0 MB)",
    testo:
      "Il manifesto pubblicitario della CER Camaiore, in alta risoluzione: per la bacheca, i social o l'assemblea. Si stampa o si condivide direttamente.",
    cta: "Scarica la locandina",
  },
  {
    href: "/download/CerCamaiore-Fumetto.jpg",
    nome: "CerCamaiore-Fumetto.jpg",
    titolo: "📖 Fumetto CER Camaiore (0,8 MB)",
    testo:
      "Le due strisce del fumetto CER Camaiore unite in un'unica immagine verticale ad alta risoluzione. Per leggere la storia o stamparla.",
    cta: "Scarica il fumetto",
  },
  {
    href: "/download/Manuale_Capo_Redattore.pdf",
    nome: "Manuale_Capo_Redattore.pdf",
    titolo: "📘 Manuale del Capo Redattore (PDF)",
    testo:
      "La guida operativa del Capo Redattore: Redazione, accessi, archivio soci, backup e testi. Impaginata con la nuova tipografia del sito.",
    cta: "Scarica il manuale",
  },
  {
    href: "/download/Manuale_Contabile.pdf",
    nome: "Manuale_Contabile.pdf",
    titolo: "📗 Manuale del Contabile (PDF)",
    testo:
      "La guida operativa del Contabile: riparti, esempi di calcolo, bonifici e controlli. Impaginata con la nuova tipografia del sito.",
    cta: "Scarica il manuale",
  },
];

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <header className="border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[900px] items-center justify-between gap-2 px-4 py-2">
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
          <p className="eyebrow mt-5 text-[12.5px] text-[#4a5f34]">Pacchetto di lavoro</p>
          <h1 className="headline mt-2 text-[clamp(28px,4.4vw,40px)] leading-tight font-semibold">
            Scarica tutto, con un clic
          </h1>
          <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-[#2f251e] italic">
            Sono file statici: il browser li salva direttamente, senza passare dal server. Se un
            link non parte, fai clic con il tasto destro e scegli «Salva link con nome».
          </p>

          <div className="mt-6 space-y-3">
            {FILE.map((f) => (
              <div key={f.href} className="border border-[#241c16]/40 p-4">
                <h2 className="headline text-[19px] leading-tight font-semibold">{f.titolo}</h2>
                <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">{f.testo}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={f.href}
                    download={f.nome}
                    className="bg-[#4a5f34] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c]"
                  >
                    {f.cta}
                  </a>
                  <a
                    href={f.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12.5px] font-semibold tracking-[0.14em] uppercase text-[#44392f] underline underline-offset-4 hover:text-[#241c16]"
                  >
                    Apri nel browser
                  </a>
                  <span className="font-mono text-[13px] text-[#44392f]">{f.nome}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-3 py-2 text-[13px] leading-snug text-[#2f251e]">
            <strong>Se il download viene bloccato:</strong> questa anteprima protetta può
            impedire i salvataggi. In quel caso apri{" "}
            <Link href="/scarica" className="underline underline-offset-2">
              la pagina Scarica
            </Link>{" "}
            e usa la copia del testo SQL negli appunti.
          </div>

          <div className="rule-double mt-7" />
          <div className="mt-5 border-2 border-[#4a5f34] p-3 text-center">
            <p className="text-[13px] leading-snug text-[#2f251e]">
              I download da questa anteprima possono essere bloccati dal token di accesso.
              In quel caso usa la pagina che costruisce l&apos;archivio nel browser:
            </p>
            <Link href="/codice" className="mt-2 inline-block bg-[#4a5f34] px-4 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8]">
              Apri /codice
            </Link>
          </div>
          <p className="mt-3 text-center text-[13px] tracking-[0.06em] uppercase text-[#44392f]">
            Produci · Condividi · Risparmia
          </p>
          <p className="mt-2 text-center">
            <Link href="/carica" className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#4a5f34] underline underline-offset-4">
              Carica un file nel deposito
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
