import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SignupForm from "@/components/SignupForm";
import ContatoreVisite from "@/components/ContatoreVisite";
import { SITE_LINKS, SITO_PAGES, getSitoPage } from "@/lib/pagineSito";
import { paginaDaDb } from "@/lib/pagineDb";

export const dynamic = "force-dynamic";

const AREA_RISERVATA = "area-riservata";

export function generateStaticParams() {
  return [...SITO_PAGES.map((p) => ({ slug: p.slug })), { slug: AREA_RISERVATA }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === AREA_RISERVATA) {
    return {
      title: "Area riservata · CER Camaiore",
      description:
        "Iscriviti alla Comunità Ecologica di Camaiore: energia rinnovabile condivisa, sportello energia e assemblee aperte ai soci.",
    };
  }
  const page = await paginaDaDb(slug);
  return {
    title: page ? `${page.label} · CER Camaiore` : "CER Camaiore",
    description: page?.intro || undefined,
  };
}

export default async function SitoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const areaRiservata = slug === AREA_RISERVATA;
  const page = await paginaDaDb(slug);

  if (!areaRiservata && !page) notFound();

  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <div
        className="pointer-events-none fixed inset-0 opacity-50"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 0%, rgba(250,245,232,0.9), transparent 65%), repeating-linear-gradient(90deg, rgba(43,33,26,0.02) 0 1px, transparent 1px 90px)",
        }}
      />

      {/*
        Niente testata con «CER Camaiore» + tasto Gazzettino duplicato:
        il selettore Gazzettino/Sito sta in alto a destra (layout) e le
        sezioni stanno nella colonna di sinistra, come un indice.
        Su mobile la colonna diventa una riga scorrevole in cima.
      */}
      <main className="relative z-10 px-4 py-5">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid items-start gap-5 lg:grid-cols-[218px_minmax(0,1fr)]">
            <aside className="border border-[#241c16]/50 bg-[#faf5e8] px-4 py-3 lg:sticky lg:top-16 lg:px-4 lg:py-4">
              <p className="masthead text-[17px] tracking-[0.05em] text-[#241c16]">
                CER Camaiore
              </p>
              <p className="eyebrow mt-1 hidden text-[10.5px] text-[#4a5f34] lg:block">
                Produci · Condividi · Risparmia
              </p>
              <nav
                aria-label="Sezioni del sito"
                className="no-scrollbar mt-2 flex gap-x-4 overflow-x-auto lg:mt-3 lg:flex-col lg:gap-x-0 lg:overflow-visible"
              >
                {SITE_LINKS.map((l) => {
                  const active = l.slug === slug;
                  return (
                    <Link
                      key={l.slug}
                      href={`/${l.slug}`}
                      aria-current={active ? "page" : undefined}
                      className={`py-1 whitespace-nowrap text-[11.5px] font-semibold tracking-[0.07em] uppercase transition-colors lg:border-b lg:border-[#241c16]/15 lg:py-2 ${
                        active
                          ? "text-[#241c16] underline decoration-[#4a5f34] decoration-2 underline-offset-4 lg:border-l-2 lg:border-l-[#4a5f34] lg:pl-2 lg:no-underline"
                          : "text-[#44392f] hover:text-[#241c16] lg:pl-2"
                      }`}
                    >
                      {l.label}
                    </Link>
                  );
                })}
              </nav>
            </aside>

            <div className="paper-texture min-w-0 px-5 py-7 shadow-[0_18px_40px_-24px_rgba(43,33,26,0.5)] sm:px-10 sm:py-10">
            <div className="rule-double" />

            <p className="eyebrow mt-5 text-[12.5px] text-[#4a5f34]">
              {areaRiservata ? "Soci" : page!.kicker}
            </p>
            <h1 className="headline mt-2 text-[clamp(30px,4.6vw,46px)] leading-[1.05] font-semibold">
              {areaRiservata ? "Area riservata" : page!.title}
            </h1>
            {!areaRiservata && page!.intro && (
              <p className="mt-4 max-w-3xl text-[18px] leading-relaxed text-[#2f251e] italic">
                {page!.intro}
              </p>
            )}

            <div className="rule-thin mt-6" />

            {!areaRiservata && page!.fotoAngolo && (
              <figure className="mt-5 ml-auto w-[52%] max-w-[270px]">
                <img
                  src={page!.fotoAngolo.src}
                  alt={page!.fotoAngolo.alt}
                  className="np-photo aspect-[16/10] w-full object-cover"
                  loading="lazy"
                />
                <figcaption className="eyebrow mt-1.5 text-[11px] text-[#44392f]">
                  {page!.fotoAngolo.caption}
                </figcaption>
              </figure>
            )}

            {!areaRiservata && page!.hero && (
              <figure className="mt-6">
                <img
                  src={page!.hero.src}
                  alt={page!.hero.alt}
                  className="np-photo aspect-[16/9] w-full object-cover"
                />
                <figcaption className="eyebrow mt-1.5 text-[12px] text-[#44392f]">
                  {page!.hero.caption}
                </figcaption>
              </figure>
            )}

            {areaRiservata ? (
              <div className="mt-6 grid gap-8 sm:grid-cols-[1fr_320px]">
                <div>
                  <SignupForm />
                </div>
                <aside className="flex flex-col gap-4">
                {/* Mappa delle cabine primarie — in basso a destra */}
                <figure className="border border-[#241c16]/40 p-3">
                  <a
                    href="https://mappe.gse.it/portal/apps/experiencebuilder/experience/?id=7cdfc4cfb0bb4beead292e9290fdeebd"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Apri la mappa del GSE"
                    className="block"
                  >
                    <img
                      src="/images/mappa-cabine.svg"
                      alt="Mappa delle aree di copertura delle cabine primarie del Comune di Camaiore: zona litorale e zona collinare, con il confine tra le due aree"
                      className="w-full"
                      loading="lazy"
                    />
                  </a>
                  <figcaption className="mt-2 text-[12px] leading-snug text-[#2f251e]">
                    <strong>Cerca la tua cabina primaria</strong> e verifica che si colleghi a
                    questo sito. La mappa indica le aree di copertura: zona litorale (Lido,
                    Capezzano) e zona collinare (centro, Orbicciano).
                    <a
                      href="https://mappe.gse.it/portal/apps/experiencebuilder/experience/?id=7cdfc4cfb0bb4beead292e9290fdeebd"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 block text-[13px] font-semibold tracking-[0.14em] uppercase text-[#4a5f34] underline underline-offset-4 hover:text-[#3d4d2c]"
                    >
                      Apri la mappa sul sito del GSE ↗
                    </a>
                    <span className="mt-1 block text-[12.5px] text-[#44392f]">
                      mappe.gse.it · portale ufficiale
                    </span>
                  </figcaption>
                </figure>
                </aside>
              </div>
            ) : (
              <>
                {page!.documenti && page!.documenti.length > 0 && (
                  <div
                    className={`mt-7 grid gap-4 ${
                      page!.documenti.length === 3 ? "lg:grid-cols-3" : "sm:grid-cols-2"
                    }`}
                  >
                    {page!.documenti.map((d) => (
                      <a
                        key={d.url}
                        href={d.url}
                        target={d.url.endsWith(".pdf") ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        className="flex items-center gap-4 border border-[#241c16]/35 p-4 transition-colors hover:bg-[#241c16]/[0.04]"
                      >
                        <svg viewBox="0 0 40 52" aria-hidden="true" className="h-14 w-11 shrink-0">
                          <path d="M2 2h24l12 12v36H2Z" fill="#e3eada" stroke="#526957" />
                          <path d="M26 2v12h12M9 22h21M9 29h21M9 36h15" fill="none" stroke="#526957" strokeWidth="2" />
                        </svg>
                        <span className="min-w-0">
                          <strong className="headline block text-[17px] leading-tight">{d.titolo}</strong>
                          <span className="mt-1 block text-[13.5px] leading-snug text-[#2f251e]">{d.testo}</span>
                          <span className="eyebrow mt-1.5 block text-[12px] text-[#4a5f34]">{d.etichetta} →</span>
                        </span>
                      </a>
                    ))}
                  </div>
                )}

                {page!.bullets && !page!.bulletsAfterSections && (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {page!.bullets.map((b) => (
                      <div key={b.title} className="border border-[#241c16]/35 p-4">
                        <h2 className="headline text-[17px] leading-tight font-semibold uppercase">
                          {b.title}
                        </h2>
                        <p className="mt-2 text-[14px] leading-snug text-[#2f251e]">{b.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-8 space-y-7">
                  {page!.sections.map((s) => {
                    const numerata = /^[1-9]\.\s/.test(s.h);
                    return (
                      <section
                        key={s.h}
                        className={
                          numerata
                            ? "border-t-2 border-[#241c16] pt-4 first:border-t-0 first:pt-0"
                            : ""
                        }
                      >
                        <h2 className="headline text-[26px] leading-tight font-semibold">
                          {s.h}
                        </h2>
                        <div className={numerata ? "mt-3 space-y-2.5" : "mt-2 space-y-3"}>
                          {s.p.map((par, i) => {
                            // Le voci con "Etichetta:" diventano voci di elenco in evidenza.
                            const voce = numerata && /^[A-ZÈÉ][^:]{3,60}:/.test(par);
                            const [testoForte, ...resto] = par.split(":");
                            return voce ? (
                              <p
                                key={i}
                                className="border-l-2 border-[#4a5f34] pl-3 text-[15.5px] leading-[1.7] text-[#241c16]"
                              >
                                <strong className="headline text-[17px] font-semibold">
                                  {testoForte}
                                </strong>
                                <span>: {resto.join(":").trim()}</span>
                              </p>
                            ) : (
                              <p key={i} className="text-[17.5px] leading-[1.75] text-[#241c16]">
                                {par}
                              </p>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>

                {page!.bullets && page!.bulletsAfterSections && (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {page!.bullets.map((b) => (
                      <div key={b.title} className="border border-[#241c16]/35 p-4">
                        <h2 className="headline text-[17px] leading-tight font-semibold uppercase">
                          {b.title}
                        </h2>
                        <p className="mt-2 text-[14px] leading-snug text-[#2f251e]">{b.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {page!.loghi && page!.loghi.length > 0 && (
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {page!.loghi.map((l, i) => (
                      <div
                        key={i}
                        className="flex min-h-[150px] flex-col items-center justify-center border border-dashed border-[#241c16]/40 p-4 text-center"
                      >
                        <p className="eyebrow text-[12.5px] text-[#44392f]">{l.nome}</p>
                        <p className="mt-2 text-[13px] leading-snug text-[#2f251e]">{l.testo}</p>
                      </div>
                    ))}
                  </div>
                )}

                {page!.documento && (
                  <a
                    href={page!.documento.url}
                    className="mt-7 flex flex-col gap-4 border-2 border-[#1B4B8F] bg-white/60 p-4 transition-colors hover:bg-[#1B4B8F]/5 sm:flex-row sm:items-center"
                  >
                    <img
                      src={page!.documento.immagine}
                      alt={page!.documento.titolo}
                      className="h-28 w-28 shrink-0 object-contain sm:h-32 sm:w-32"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="eyebrow text-[12px] text-[#1B4B8F]">Documento</p>
                      <h2 className="headline mt-1 text-[22px] leading-tight font-semibold">
                        {page!.documento.titolo}
                      </h2>
                      <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">
                        {page!.documento.testo}
                      </p>
                      <span className="mt-2 inline-block bg-[#1B4B8F] px-4 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-white">
                        {page!.documento.etichetta} →
                      </span>
                      {page!.documento.nota && (
                        <p className="mt-1.5 text-[12.5px] text-[#44392f] italic">
                          {page!.documento.nota}
                        </p>
                      )}
                    </div>
                  </a>
                )}

                {page!.elenco && (
                  <div className="mt-7 border-t-2 border-[#241c16] pt-4">
                    <h2 className="headline text-[22px] font-semibold">{page!.elenco.titolo}</h2>
                    <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                      {page!.elenco.voci.map((v) => (
                        <li key={v} className="flex gap-2 text-[16px] leading-snug">
                          <span className="text-[#4a5f34]">●</span>
                          <span>{v}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {page!.citazione && (
                  <blockquote className="mt-7 border-y-2 border-[#241c16] py-4">
                    <p className="headline text-[20px] leading-snug italic sm:text-[23px]">
                      «{page!.citazione.testo}»
                    </p>
                    <footer className="mt-3">
                      <span className="eyebrow block text-[12.5px] text-[#241c16]">
                        {page!.citazione.autore}
                      </span>
                      <span className="block text-[13px] text-[#44392f]">
                        {page!.citazione.ruolo}
                      </span>
                    </footer>
                  </blockquote>
                )}

                {page!.riquadro && (
                  <div className="mt-7 border-2 border-[#241c16] p-4 sm:p-5">
                    <h2 className="headline text-[20px] leading-tight font-semibold uppercase">
                      {page!.riquadro.titolo}
                    </h2>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#2f251e]">
                      {page!.riquadro.testo}
                    </p>
                    {page!.riquadro.email && (
                      <a
                        href={`mailto:${page!.riquadro.email}?subject=Richiesta modulo adesione CER Camaiore`}
                        className="mt-3 inline-flex flex-wrap items-center gap-2 bg-[#4a5f34] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c]"
                      >
                        {page!.riquadro.emailLabel ?? "Scrivi una mail"}
                        <span className="normal-case tracking-normal underline underline-offset-2">
                          {page!.riquadro.email}
                        </span>
                      </a>
                    )}
                  </div>
                )}

                {page!.gallery && page!.gallery.length > 0 && (
                  <div className="mt-7">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {page!.gallery.map((foto) => (
                        <figure key={foto.src}>
                          <img
                            src={foto.src}
                            alt={foto.alt}
                            className="np-photo aspect-[4/3] w-full object-cover"
                            loading="lazy"
                          />
                          <figcaption className="eyebrow mt-1.5 text-[12px] text-[#44392f]">
                            {foto.caption}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                {page!.closing && (
                  <div className="mt-8 border border-[#241c16]/40 bg-[#241c16]/[0.03] p-4">
                    <p className="text-[15px] leading-relaxed text-[#241c16] italic">
                      {page!.closing}
                    </p>
                  </div>
                )}

                {page!.fonte && (
                  <p className="mt-5 border-t border-[#241c16]/30 pt-3 text-[12px] leading-snug text-[#44392f]">
                    {page!.fonte.testo}{" "}
                    <a
                      href={page!.fonte.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold underline underline-offset-4 hover:text-[#241c16]"
                    >
                      {page!.fonte.etichetta} ↗
                    </a>
                  </p>
                )}

                {slug !== "riunioni" && (
                  <div className="mt-8 flex flex-wrap gap-2">
                    {slug !== "iscriviti" && (
                      <Link
                        href="/iscriviti"
                        className="bg-[#4a5f34] px-5 py-2.5 text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c]"
                      >
                        Iscriviti
                      </Link>
                    )}
                    <Link
                      href="/contattaci"
                      className="border border-[#241c16]/50 px-5 py-2.5 text-[12.5px] font-semibold tracking-[0.07em] uppercase transition-colors hover:border-[#241c16]"
                    >
                      Contattaci
                    </Link>
                  </div>
                )}

                {page!.immagineFinale &&
                  (page!.immagineFinale.align === "destra" ? (
                    <figure className="mt-8 ml-auto w-full sm:w-[52%]">
                      <img
                        src={page!.immagineFinale.src}
                        alt={page!.immagineFinale.alt}
                        className="np-photo aspect-[16/9] w-full object-cover"
                        loading="lazy"
                      />
                    </figure>
                  ) : (
                    <img
                      src={page!.immagineFinale.src}
                      alt={page!.immagineFinale.alt}
                      className="np-photo mt-8 aspect-[16/9] w-full object-cover"
                      loading="lazy"
                    />
                  ))}
              </>
            )}

            <div className="rule-double mt-8" />
            <p className="mt-3 text-center text-[13px] tracking-[0.06em] uppercase text-[#44392f]">
              Produci · Condividi · Risparmia
            </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {SITE_LINKS.filter((l) => l.slug !== slug).map((l) => (
              <Link
                key={l.slug}
                href={`/${l.slug}`}
                className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f] hover:text-[#241c16]"
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-[#241c16] bg-[#f2ead6] px-4 py-5 text-center">
        <p className="masthead text-[20px] text-[#241c16]">CER Camaiore</p>
        <p className="mt-1 text-[13px] tracking-[0.14em] uppercase text-[#44392f]">
          Comunità Ecologica di Camaiore · cercamaiore@gmail.com
        </p>
        <p className="mt-1 text-[12.5px] tracking-[0.06em] uppercase text-[#44392f]/80">
          Produci · Condividi · Risparmia
        </p>
        <div>
          <ContatoreVisite variant="footer" />
        </div>
      </footer>
    </div>
  );
}
