import type { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Download diretto · CER Camaiore",
  description: "Scarica l'archivio completo del progetto CER Camaiore.",
};

const LOCANDINA = {
  href: "/download/CerCamaiore-Locandina.jpg",
  nome: "CerCamaiore-Locandina.jpg",
  titolo: "🖼️ Locandina CER Camaiore (0,3 MB)",
  testo:
    "Il manifesto della CER Camaiore con i personaggi ringiovaniti. Risoluzione 864 × 1152 px: ottima per telefono, social e stampa piccola; per un manifesto grande serve il file originale ad alta risoluzione.",
  cta: "Scarica la locandina",
  classeAnteprima: "h-56 w-auto max-w-full border border-[#241c16]/30 object-contain",
};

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
          <p className="eyebrow mt-5 text-[12.5px] text-[#4a5f34]">Materiale CER Camaiore</p>
          <h1 className="headline mt-2 text-[clamp(28px,4.4vw,40px)] leading-tight font-semibold">
            Locandina e fumetto
          </h1>
          <p className="mt-2 max-w-2xl text-[15.5px] leading-relaxed text-[#2f251e] italic">
            Gli materiali della CER Camaiore da scaricare, stampare e condividere. Il browser li
            salva direttamente, senza passare dal server. Se un link non parte, fai clic con il
            tasto destro e scegli «Salva link con nome».
          </p>

          <div className="mt-6 space-y-4">
            <div className="border border-[#241c16]/40 p-4">
              <h2 className="headline text-[19px] leading-tight font-semibold">{LOCANDINA.titolo}</h2>
              <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">{LOCANDINA.testo}</p>
              <img
                src={LOCANDINA.href}
                alt="Locandina della CER Camaiore"
                className={`mt-3 bg-[#f2ead6] ${LOCANDINA.classeAnteprima}`}
                loading="lazy"
              />
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <a
                  href={LOCANDINA.href}
                  download={LOCANDINA.nome}
                  className="bg-[#4a5f34] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c]"
                >
                  {LOCANDINA.cta}
                </a>
                <a
                  href={LOCANDINA.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12.5px] font-semibold tracking-[0.14em] uppercase text-[#44392f] underline underline-offset-4 hover:text-[#241c16]"
                >
                  Apri nel browser
                </a>
                <span className="font-mono text-[13px] text-[#44392f]">{LOCANDINA.nome}</span>
              </div>
            </div>

            {/* Fumetto: pagina 1 a sinistra, pagina 2 a destra, con cornice
                e ombra al centro come un albo aperto sul tavolo. */}
            <div className="border border-[#241c16]/40 p-4">
              <h2 className="headline text-[19px] leading-tight font-semibold">
                📖 Fumetto CER Camaiore — pagina aperta (0,8 MB)
              </h2>
              <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">
                Otto vignette in due pagine affiancate: a sinistra chi non ha pannelli scopre che
                può aderire gratis come consumatore, a destra come funziona lo sportello e perché
                conviene iscriversi. Cornice in stile gazzettino e ombra della piega al centro.
              </p>
              <div className="no-scrollbar mt-3 overflow-x-auto pb-1">
                <div className="fumetto-spread mx-auto max-w-[860px] min-w-[520px]">
                  <div className="fumetto-pagine">
                    <img
                      src="/download/CerCamaiore-Fumetto-01.jpg"
                      alt="Fumetto CER Camaiore, pagina 1"
                      className="block h-auto w-full"
                      loading="lazy"
                    />
                    <img
                      src="/download/CerCamaiore-Fumetto-02.jpg"
                      alt="Fumetto CER Camaiore, pagina 2"
                      className="block h-auto w-full"
                      loading="lazy"
                    />
                    <span className="fumetto-piega" aria-hidden="true" />
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a
                  href="/download/CerCamaiore-Fumetto.jpg"
                  download="CerCamaiore-Fumetto.jpg"
                  className="bg-[#4a5f34] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c]"
                >
                  Scarica il fumetto
                </a>
                <a
                  href="/download/CerCamaiore-Fumetto.jpg"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[12.5px] font-semibold tracking-[0.14em] uppercase text-[#44392f] underline underline-offset-4 hover:text-[#241c16]"
                >
                  Apri nel browser
                </a>
                <span className="font-mono text-[13px] text-[#44392f]">
                  CerCamaiore-Fumetto.jpg
                </span>
              </div>
              <p className="mt-2 text-[12.5px] text-[#44392f]">
                Pagine singole:{" "}
                <a
                  href="/download/CerCamaiore-Fumetto-01.jpg"
                  download="CerCamaiore-Fumetto-01.jpg"
                  className="underline underline-offset-2 hover:text-[#241c16]"
                >
                  pagina 1
                </a>{" "}
                ·{" "}
                <a
                  href="/download/CerCamaiore-Fumetto-02.jpg"
                  download="CerCamaiore-Fumetto-02.jpg"
                  className="underline underline-offset-2 hover:text-[#241c16]"
                >
                  pagina 2
                </a>
              </p>
            </div>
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
