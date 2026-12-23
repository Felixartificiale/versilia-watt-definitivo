"use client";

import { useMemo } from "react";
import type { Article } from "@/lib/types";
import { BOLLETTINO_PAGE, PAGES, QUARTA_PAGE, RETRO_PAGE, readingTime } from "@/lib/types";
import { SITE_LINKS } from "@/lib/pagineSito";
import { CAMPI_CONTATORI } from "@/lib/contatori";
import { useContatori } from "@/lib/useContatori";
import PaginaCer from "./PaginaCer";
import Link from "next/link";

interface Props {
  pageNumber: number; // 0 = sommario, 1..10 = pagine, 11 = quarta di copertina
  articles: Article[];
  editionDate: Date;
  editionNumber: number;
  onOpenArticle: (a: Article) => void;
  onJumpToPage: (n: number) => void;
  onSignup?: () => void;
  onLogin?: () => void;
  memberName?: string | null;
}

const METEO = [
  { city: "Camaiore", min: 11, max: 20, icon: "☀️" },
  { city: "Lido", min: 13, max: 19, icon: "☀️" },
  { city: "Capezzano", min: 10, max: 21, icon: "⛅" },
  { city: "Montemagno", min: 8, max: 18, icon: "⛅" },
];

const SOLE = [
  { label: "Alba", value: "06:42" },
  { label: "Tramonto", value: "19:58" },
  { label: "Irraggiamento", value: "4,8 kWh/m²" },
  { label: "Produzione CER", value: "312 kWh" },
];

function dateShort(d: Date) {
  return d.toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}


// Impagina il testo integrale di un articolo lungo: paragrafi, voci con "•",
// titoli di parte (Parte 1, Parte 2, 1., 2., 3.) ed esempi pratici in riquadro.
function CorpoLungo({ testo, onOpenArticle }: { testo: string; onOpenArticle: () => void }) {
  const blocchi = testo
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="np-cols2">
      {blocchi.map((b, i) => {
        const voce = b.startsWith("•");
        const titoloParte = /^(Parte \d|In sintesi|[1-3]\.\s)/.test(b);
        const esempio = /^Esempio pratico/.test(b);
        const corpo = voce ? b.replace(/^•\s*/, "") : b;

        if (voce) {
          const [etichetta, ...resto] = corpo.split(":");
          return (
            <p
              key={i}
              className="mb-[0.5cqw] break-inside-avoid border-l-2 border-[#566b3f] pl-[0.5cqw] [font-size:1.42cqw] leading-[1.33] text-justify"
            >
              <strong className="font-semibold">{etichetta}</strong>
              {resto.length > 0 ? `:${resto.join(":")}` : ""}
            </p>
          );
        }

        if (titoloParte) {
          return (
            <p
              key={i}
              className="headline mt-[0.6cqw] mb-[0.3cqw] break-after-avoid [font-size:2cqw] leading-tight font-semibold"
            >
              {corpo}
            </p>
          );
        }

        if (esempio) {
          return (
            <p
              key={i}
              className="headline mb-[0.3cqw] break-inside-avoid border-y border-[#2b211a] py-[0.3cqw] [font-size:1.75cqw] leading-tight font-semibold"
            >
              {corpo}
            </p>
          );
        }

        return (
          <p key={i} className="mb-[0.45cqw] [font-size:1.42cqw] leading-[1.33] text-justify">
            {corpo}
          </p>
        );
      })}
      <p className="mt-[0.3cqw]">
        <button
          onClick={onOpenArticle}
          className="eyebrow [font-size:1.1cqw] underline underline-offset-2 hover:opacity-60"
        >
          Leggi l&apos;articolo completo
        </button>
      </p>
    </div>
  );
}


const TABELLE: Record<string, { titolo: string; righe: [string, string, string][] }> = {
  "Come funzionano i soldi in una CER": {
    titolo: "I conti in tasca: due profili a confronto",
    righe: [
      ["Voce", "Produttore (6 kW)", "Consumatore (3.000 kWh)"],
      ["Investimento iniziale", "impianto + batteria", "nessuno"],
      ["Risparmio in bolletta", "~580 €/anno", "—"],
      ["Energia venduta al GSE", "~504 €/anno", "—"],
      ["Quota incentivo CER", "~288 €/anno", "~63 €/anno"],
      ["Totale beneficio annuo", "~1.372 €", "~63 €"],
      ["Con consumi più alti", "—", "~147 €/anno"],
      ["Detrazione IRPEF", "50% sull'impianto", "—"],
    ],
  },
};

function Byline({ a }: { a: Article }) {
  return (
    <p className="eyebrow [font-size:1.15cqw] text-[#574a3f]">
      di {a.author} · {readingTime(a.content)}′
    </p>
  );
}

function SectionHead({
  name,
  n,
  dateStr,
}: {
  name: string;
  n: number;
  dateStr: string;
}) {
  return (
    <div>
      <div className="eyebrow flex items-baseline justify-between [font-size:1.25cqw] text-[#574a3f]">
        <span>Versilia Watt</span>
        <span>{dateStr}</span>
      </div>
      <div className="rule-double mt-[0.6cqw]" />
      <div className="mt-[0.9cqw] text-center">
        <h2 className="headline [font-size:4.4cqw] leading-none font-semibold tracking-[0.02em] uppercase">
          {name}
        </h2>
      </div>
      <div className="rule-double mt-[0.8cqw]" />
      <div className="eyebrow flex items-baseline justify-between [font-size:1.15cqw] text-[#574a3f]">
        <span>Il gazzettino della transizione energetica</span>
        <span>Pag. {n}</span>
      </div>
    </div>
  );
}

function PageFoot({ n, name }: { n: number; name: string }) {
  return (
    <>
      <div className="mt-auto pt-[0.8cqw]">
        <div className="eyebrow flex items-baseline justify-between [font-size:1.1cqw] text-[#574a3f]">
          <span>
            Pag. {n} — {name}
          </span>
          <span>Comune di Camaiore · versiliawatt.it</span>
        </div>
        <div className="rule-double mt-[0.5cqw]" />
      </div>
    </>
  );
}

export default function NewspaperPage({
  pageNumber,
  articles,
  editionDate,
  editionNumber,
  onOpenArticle,
  onJumpToPage,
  onSignup,
  onLogin,
  memberName,
}: Props) {
  const dateStr = dateShort(editionDate);
  const contatori = useContatori();

  const pageArticles = useMemo(
    () => articles.filter((a) => a.pageNumber === pageNumber),
    [articles, pageNumber]
  );

  /* ---------------- Sommario ---------------- */
  if (pageNumber === 0) {
    return (
      <div className="np-page paper-texture flex h-full flex-col px-[5%] py-[4%]">
        <div className="rule-double" />
        <div className="mt-[2.5cqw] text-center">
          <h2 className="masthead [font-size:7cqw]">Sommario</h2>
          <p className="headline mt-[0.6cqw] [font-size:2.2cqw] italic text-[#574a3f]">
            Il gazzettino della transizione energetica del Comune di Camaiore
          </p>
        </div>
        <div className="rule-double mt-[2cqw]" />
        <div className="mt-[1.5cqw] flex flex-1 flex-col justify-center">
          {PAGES.map((p) => {
            const count = articles.filter((a) => a.pageNumber === p.n).length;
            return (
              <button
                key={p.n}
                onClick={() => onJumpToPage(p.n)}
                className="dotted-leader group py-[0.85cqw] text-left"
              >
                <span className="headline [font-size:2.1cqw] font-semibold text-[#2b211a]">
                  {p.n}
                </span>
                <span className="headline [font-size:2.1cqw] group-hover:underline">
                  {p.name}
                </span>
                <span className="eyebrow whitespace-nowrap [font-size:1.1cqw] text-[#574a3f]">
                  {count > 0 ? `${count} articoli` : "—"}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-[1.5cqw]">
          <div className="rule-thin" />
          <p className="eyebrow mt-[1cqw] text-center [font-size:1.2cqw] text-[#574a3f]">
            Produci · Condividi · Risparmia — sfoglia con le frecce o toccando i
            bordi delle pagine
          </p>
        </div>
        <PageFoot n={0} name="Sommario" />
      </div>
    );
  }

  /* ---------------- Quarta di copertina ---------------- */
  if (pageNumber === QUARTA_PAGE) {
    return (
      <div className="np-page paper-texture-dark flex h-full flex-col px-[6%] py-[4%] text-center">
        <div className="rule-double" />
        <p className="eyebrow mt-[2.5cqw] [font-size:1.4cqw] text-[#574a3f]">
          Versilia Watt · Edizione n. {editionNumber} · {dateStr}
        </p>
        <h2 className="masthead mt-[1.5cqw] [font-size:8cqw]">Entra con noi</h2>
        <div className="rule-double mt-[2cqw]" />
        <div className="flex flex-1 flex-col items-center justify-center gap-[4cqw] py-[3cqw]">
          <img
            src="/images/logo-cer-camaiore.svg"
            alt="Logo CER Camaiore, Comunità Energetica Rinnovabile"
            className="w-[30%]"
          />
          <p className="headline max-w-[80%] [font-size:3.6cqw] leading-snug font-semibold italic">
            Hai un impianto e produci più di quanto consumi? O vuoi usare
            energia pulita del territorio? C&apos;è posto anche per te.
          </p>
          <a
            href="mailto:cercamaiore@gmail.com"
            className="headline border-y border-[#2b211a] px-[3%] py-[1.2cqw] [font-size:3.2cqw] font-semibold hover:opacity-60"
          >
            cercamaiore@gmail.com
          </a>
          <div className="grid w-[86%] grid-cols-2 divide-x divide-[#2b211a]/50 [font-size:2cqw] leading-relaxed">
            <p>
              <strong className="headline block uppercase">Sportello energia</strong>
              Municipio di Camaiore
              <br />
              martedì e giovedì, 15–18
            </p>
            <p>
              <strong className="headline block uppercase">Gazebo in piazza</strong>
              sabato mattina
              <br />
              9–12
            </p>
          </div>
        </div>
        <p className="eyebrow [font-size:1.2cqw] text-[#574a3f]">
          Comunità Energetica Rinnovabile Camaiore
        </p>
        <div className="rule-double mt-[2cqw]" />
      </div>
    );
  }

  const def = PAGES.find((p) => p.n === pageNumber)!;

  /* ---------------- Prima pagina ---------------- */
  if (def.kind === "cover") {
    const featured = pageArticles.find((a) => a.isFeatured) ?? pageArticles[0];
    const secondary = pageArticles.filter((a) => a !== featured).slice(0, 2);
    const introParas = (featured?.content ?? "").split(/\n\s*\n/).slice(0, 3);
    const restParas = (featured?.content ?? "").split(/\n\s*\n/).slice(4, 6);

    return (
      <div className="np-page paper-texture flex h-full flex-col overflow-hidden px-[4.5%] py-[3%]">
        {/* Double rule top */}
        <div className="rule-double" />

        {/* Masthead */}
        <h1 className="masthead mt-[2.2cqw] text-center [font-size:9.8cqw] text-[#2b211a]">
          Versilia Watt
        </h1>

        <p className="mt-[1.6cqw] text-center [font-size:2.35cqw] leading-tight">
          Il gazzettino della transizione energetica del Comune di Camaiore
        </p>

        <div className="rule-double mt-[1.8cqw]" />

        {/* Tagline */}
        <div className="mt-[1.1cqw] flex items-center justify-between px-[4%]">
          {["Produci", "Condividi", "Risparmia"].map((t, i) => (
            <span key={t} className="flex items-center gap-[0.9cqw]">
              {i > 0 && (
                <span className="[font-size:1.6cqw] leading-none">●</span>
              )}
              <span className="eyebrow [font-size:1.75cqw] tracking-[0.3em] text-[#2b211a]">
                {t}
              </span>
            </span>
          ))}
        </div>
        <div className="rule-thin mt-[1.1cqw]" />

        {/* Big title */}
        <h2 className="headline mt-[1.4cqw] text-center [font-size:9.4cqw] leading-[0.92] font-semibold tracking-[-0.01em] uppercase">
          CER Camaiore
        </h2>

        <div className="rule-double mt-[1.2cqw]" />

        {/* Collegamenti alle pagine del sito */}
        <nav
          aria-label="Collegamenti"
          className="mt-[0.7cqw] flex flex-wrap items-center justify-center gap-x-[1.35cqw] gap-y-[0.35cqw] border-b border-[#2b211a]/60 pb-[0.45cqw]"
        >
          {SITE_LINKS.map((l) => (
            <Link
              key={l.slug}
              href={`/${l.slug}`}
              className="eyebrow [font-size:1.02cqw] tracking-[0.2em] text-[#2b211a] underline-offset-4 hover:underline"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Three columns */}
        <div className="cover-grid mt-[1.4cqw] min-h-0 flex-1 overflow-hidden">
          {/* Left: logo + intro + CTA */}
          <div className="flex flex-col">
            {/* Logo CER Camaiore: apre l'atto costitutivo in stile gazzettino */}
            <Link
              href="/statuto"
              className="relative z-20 mx-auto mb-[0.8cqw] block w-[58%] max-w-[190px] cursor-pointer transition-opacity hover:opacity-80"
              aria-label="CER Camaiore — leggi l'atto costitutivo"
            >
              <img
                src="/images/logo-cer-camaiore.svg"
                alt="Logo CER Camaiore, Comunità Energetica Rinnovabile"
                className="w-full"
              />
            </Link>
            <p className="eyebrow mb-[0.5cqw] text-center [font-size:1.05cqw] text-[#566b3f]">
              A cura della Comunità Ecologica di Camaiore
            </p>
            <div className="space-y-[0.7cqw] [font-size:1.95cqw] leading-[1.32]">
              {introParas.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="cover-cta mt-[1.6cqw] space-y-[0.55cqw] text-center">
              {[
                "Hai un impianto fotovoltaico a casa e una produzione in eccesso?",
                "Ti piacerebbe dell'energia pulita a costi ridotti?",
              ].map((q) => (
                <button
                  key={q}
                  data-articolo={featured?.id}
                  onClick={() => (featured ? onOpenArticle(featured) : null)}
                  className="headline block w-full [font-size:2.1cqw] leading-snug tracking-[0.02em] uppercase underline decoration-1 underline-offset-[0.25em] transition-opacity hover:opacity-60"
                >
                  {q}
                </button>
              ))}
              <button
                onClick={() => onJumpToPage(QUARTA_PAGE)}
                className="headline block w-full [font-size:2.1cqw] tracking-[0.06em] uppercase underline decoration-1 underline-offset-[0.25em] transition-opacity hover:opacity-60"
              >
                Entra con noi
              </button>
            </div>
          </div>

          {/* Center: boxed heading + uppercase text */}
          <div className="flex flex-col">
            <div className="border border-[#2b211a] px-[0.9cqw] py-[0.7cqw] text-center">
              <p className="headline [font-size:1.85cqw] leading-tight font-semibold tracking-[0.02em] uppercase italic">
                Perché entrare a far parte della nostra associazione
              </p>
            </div>
            <div className="mt-[0.9cqw] space-y-[0.55cqw] text-justify [font-size:1.4cqw] leading-[1.35] uppercase">
              {[
                "Negli ultimi anni si sente parlare sempre più spesso di transizione ecologica e di risparmio in bolletta, ma c'è uno strumento concreto che permette a cittadini, imprese ed enti locali di diventare protagonisti attivi del cambiamento.",
                "Non serve stravolgere le proprie abitudini né cambiare fornitore di energia elettrica: si continua a pagare la propria bolletta come sempre, ma si entra in un circuito virtuoso che premia l'energia condivisa a livello locale.",
                ...restParas,
              ].map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <button
              onClick={() => onJumpToPage(2)}
              className="eyebrow mt-[0.9cqw] self-start [font-size:1.15cqw] underline underline-offset-2 hover:opacity-60"
            >
              Leggi la pagina 2
            </button>
          </div>

          {/* Right: iscrizione + illustrazione + bollettino */}
          <div className="flex flex-col">
            {memberName ? (
              <p className="eyebrow mb-[0.6cqw] text-center [font-size:1.05cqw] text-[#574a3f]">
                Ciao, {memberName} · sei dei nostri
              </p>
            ) : null}
            <div className="mb-[0.7cqw] grid grid-cols-2 gap-[0.5cqw]">
              {memberName ? (
                <button
                  onClick={onSignup}
                  className="col-span-2 border border-[#2b211a]/50 px-[0.5cqw] py-[0.45cqw] text-center text-[1.1cqw] font-semibold tracking-[0.16em] uppercase transition-colors hover:border-[#2b211a]"
                >
                  Il mio profilo
                </button>
              ) : (
                <>
                  <Link
                    href="/burocrazia"
                    className="border border-[#566b3f] bg-[#566b3f] px-[0.5cqw] py-[0.45cqw] text-center text-[1.1cqw] font-semibold tracking-[0.16em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c]"
                  >
                    Iscriviti
                  </Link>
                  <button
                    onClick={onLogin}
                    className="border border-[#2b211a] px-[0.5cqw] py-[0.45cqw] text-center text-[1.1cqw] font-semibold tracking-[0.16em] uppercase transition-colors hover:bg-[#2b211a] hover:text-[#faf5e8]"
                  >
                    Accedi
                  </button>
                </>
              )}
            </div>
            <button
              data-articolo={featured?.id}
                  onClick={() => (featured ? onOpenArticle(featured) : null)}
              className="group block overflow-hidden"
            >
              <img
                src="/images/copertina-cer.png"
                alt="Il quartiere energetico di Camaiore: tetti fotovoltaici, colonnina di ricarica e orti condivisi"
                className="cover-art np-photo transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </button>
            <button
              onClick={() => onJumpToPage(BOLLETTINO_PAGE)}
              className="headline mt-[1.1cqw] text-center [font-size:3.4cqw] leading-[1.05] font-semibold uppercase underline decoration-1 underline-offset-[0.18em]"
            >
              Il Bollettino
              <br />
              del Sole
            </button>
            <div className="cover-sole mt-[0.8cqw] space-y-[0.25cqw] [font-size:1.2cqw]">
              {SOLE.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline justify-between border-b border-[#2b211a]/25 pb-[0.15cqw]"
                >
                  <span className="uppercase">{s.label}</span>
                  <span className="font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-[0.9cqw]">
          <div className="eyebrow flex items-baseline justify-between [font-size:1.05cqw] text-[#574a3f]">
            <span>
              Anno III · N. {editionNumber} · {dateStr}
            </span>
            <span>Pag. 1 — Prima pagina</span>
          </div>
          <div className="rule-double mt-[0.5cqw]" />
        </div>
      </div>
    );
  }

  /* ---------------- Il Bollettino del Sole (ultima pagina) ---------------- */
  if (def.kind === "last") {
    return (
      <div className="np-page paper-texture flex h-full flex-col overflow-hidden px-[4.5%] py-[3%]">
        <SectionHead name="Il Bollettino del Sole" n={BOLLETTINO_PAGE} dateStr={dateStr} />

        <div className="mt-[1.4cqw] text-center">
          <p className="headline [font-size:2.1cqw] italic text-[#3a2f27]">
            «Dati, non promesse: il sole di Camaiore mese per mese.»
          </p>
        </div>

        <div className="np-2col mt-[1.4cqw] min-h-0 flex-1 overflow-hidden">
          {/* Sole data */}
          <div className="border border-[#2b211a] px-[2%] py-[1.2cqw]">
            <h3 className="headline [font-size:2.4cqw] font-semibold uppercase">
              Il sole di oggi
            </h3>
            <div className="rule-thin mt-[0.5cqw] mb-[0.6cqw]" />
            <div className="space-y-[0.45cqw] [font-size:1.55cqw]">
              {SOLE.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline justify-between border-b border-[#2b211a]/20 pb-[0.25cqw]"
                >
                  <span className="uppercase">{s.label}</span>
                  <span className="font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
            <h3 className="headline mt-[1.2cqw] [font-size:2.2cqw] font-semibold uppercase">
              Meteo
            </h3>
            <div className="rule-thin mt-[0.5cqw] mb-[0.6cqw]" />
            <div className="space-y-[0.35cqw] [font-size:1.5cqw]">
              {METEO.map((m) => (
                <div key={m.city} className="flex items-baseline justify-between">
                  <span className="uppercase">{m.city}</span>
                  <span>
                    {m.min}° / <strong>{m.max}°</strong> {m.icon}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-[1cqw] [font-size:1.35cqw] leading-snug italic text-[#3a2f27]">
              Cielo sereno, brezza da ovest nel pomeriggio. Condizioni ottimali
              per la produzione fotovoltaica.
            </p>
          </div>

          {/* Articles */}
          <div className="flex flex-col gap-[0.9cqw] overflow-hidden">
            {pageArticles.map((a) => (
              <article
                key={a.id}
                className="group cursor-pointer border-b border-[#2b211a]/20 pb-[0.8cqw] last:border-0"
                data-articolo={a.id}
                  onClick={() => onOpenArticle(a)}
              >
                <span className="eyebrow [font-size:1.05cqw] text-[#574a3f]">
                  {a.category}
                </span>
                <h4 className="headline [font-size:2.15cqw] leading-tight font-semibold group-hover:underline">
                  {a.title}
                </h4>
                <p className="mt-[0.3cqw] line-clamp-3 [font-size:1.45cqw] leading-[1.3]">
                  {a.subtitle}
                </p>
                <Byline a={a} />
              </article>
            ))}
            {pageArticles.length === 0 && (
              <p className="[font-size:1.6cqw] italic text-[#574a3f]">
                Nessun articolo in questa pagina.
              </p>
            )}
          </div>
        </div>

        {/* Numbers strip */}
        <div className="np-4col mt-[1.1cqw] border-t border-[#2b211a]/30 pt-[0.8cqw]">
          {CAMPI_CONTATORI.map(({ chiave, etichetta }) => (
            <div key={chiave} className="text-center">
              <p className="headline [font-size:2.5cqw] font-semibold">
                {contatori?.[chiave] ?? "—"}
              </p>
              <p className="eyebrow [font-size:1.05cqw] text-[#574a3f]">{etichetta}</p>
            </div>
          ))}
        </div>

        <PageFoot n={BOLLETTINO_PAGE} name="Il Bollettino del Sole" />
      </div>
    );
  }

  /* ---------------- Retro / colophon ---------------- */
  if (def.kind === "back") {
    return (
      <div className="np-page paper-texture-dark flex h-full flex-col px-[6%] py-[3.5%]">
        <SectionHead name="Retro" n={RETRO_PAGE} dateStr={dateStr} />
        <div className="mt-[2cqw] flex flex-1 flex-col items-center justify-center text-center">
          <h3 className="headline [font-size:3.2cqw] font-semibold uppercase">
            Colophon
          </h3>
          <div className="rule-thin mt-[0.8cqw] w-[40%]" />
          <div className="mt-[1.4cqw] max-w-[85%] space-y-[0.8cqw] [font-size:1.65cqw] leading-[1.45]">
            <p>
              <strong>Versilia Watt</strong> — Il gazzettino della transizione
              energetica del Comune di Camaiore. Edizione n. 1.
            </p>
            <p className="eyebrow [font-size:1.3cqw] text-[#566b3f]">
              Caporedattore
            </p>
            <img
              src="/images/colophon.jpg"
              alt="Redazione Versilia Watt — CER Camaiore"
              className="np-photo mx-auto mt-[0.6cqw] aspect-[16/9] w-[78%] object-cover"
            />
            <p className="pt-[0.4cqw]">
              Redazione: cercamaiore@gmail.com
            </p>
            <p className="italic">
              Produci, condividi, risparmia. Nessuna promessa di guadagno: solo
              energia condivisa, misurata e rendicontata.
            </p>
          </div>

          <div className="mt-[2cqw] grid w-full grid-cols-2 gap-[0.7cqw] text-left">
            {articles
              .filter((a) => a.pageNumber === RETRO_PAGE)
              .map((a) => (
                <button
                  key={a.id}
                  data-articolo={a.id}
                  onClick={() => onOpenArticle(a)}
                  className="border border-[#2b211a]/40 px-[0.8cqw] py-[0.6cqw] text-left transition-colors hover:bg-[#2b211a]/5"
                >
                  <span className="eyebrow [font-size:0.95cqw] text-[#574a3f]">
                    {a.category}
                  </span>
                  <span className="headline block [font-size:1.5cqw] leading-tight font-semibold">
                    {a.title}
                  </span>
                </button>
              ))}
          </div>

          <p className="mt-[1.8cqw] [font-size:1.4cqw] italic text-[#574a3f]">
            Arrivederci al prossimo bollettino.
          </p>
        </div>
        <PageFoot n={RETRO_PAGE} name="Retro" />
      </div>
    );
  }

  /* ---------------- Pagine di sezione ---------------- */
  const lead = pageArticles[0];
  const rest = pageArticles.slice(1);

  return (
    <div className="np-page paper-texture flex h-full flex-col overflow-hidden px-[4.5%] py-[3%]">
      <SectionHead name={def.name} n={def.n} dateStr={dateStr} />

      {pageArticles.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="headline [font-size:3cqw] font-semibold italic">
            Pagina in allestimento
          </p>
          <p className="mt-[1cqw] max-w-[70%] [font-size:1.8cqw] text-[#574a3f]">
            La redazione sta preparando gli articoli di questa sezione. Apri il
            pannello Redazione per pubblicarne uno.
          </p>
        </div>
      ) : pageNumber === 2 && pageArticles.length === 2 ? (
        <PaginaCer apertura={lead} spalla={rest[0]} onOpenArticle={onOpenArticle} />
      ) : (
        <div className="mt-[1.5cqw] flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Articolo unico e lungo: testo integrale impaginato */}
          {pageArticles.length === 1 && pageArticles[0].content.length > 2000 ? (
            <article data-articolo={pageArticles[0].id}
            onClick={() => onOpenArticle(pageArticles[0])}>
              <h2 className="headline [font-size:3.5cqw] leading-[1.02] font-semibold">
                {pageArticles[0].title}
              </h2>
              <p className="mt-[0.4cqw] [font-size:1.9cqw] leading-snug italic text-[#3a2f27]">
                {pageArticles[0].subtitle}
              </p>
              <div className="mt-[0.35cqw] flex items-center gap-[0.7cqw]">
                {pageArticles[0].imageUrl && (
                  <img
                    src={pageArticles[0].imageUrl}
                    alt={pageArticles[0].title}
                    className="np-photo h-[6.5cqw] w-[24%] shrink-0 object-cover"
                    loading="lazy"
                  />
                )}
                <p className="[font-size:1.25cqw] leading-[1.3] text-[#574a3f]">
                  Testo integrale, senza tagli. Categoria: {pageArticles[0].category} ·{" "}
                  {pageArticles[0].content.split(/\s+/).length} parole · a cura di{" "}
                  {pageArticles[0].author}. Tocca il titolo per la lettura a schermo intero.
                </p>
              </div>
              <div className="rule-thin mt-[0.35cqw]" />
              {Object.entries(TABELLE)
                .filter(([chiave]) => pageArticles[0].title.startsWith(chiave))
                .map(([chiave, t]) => (
                  <div key={chiave} className="mt-[0.3cqw]">
                    <p className="headline [font-size:1.5cqw] font-semibold uppercase">
                      {t.titolo}
                    </p>
                    <table className="mt-[0.2cqw] w-full border-collapse [font-size:1.05cqw]">
                      <thead>
                        <tr className="border-y border-[#2b211a]">
                          {t.righe[0].map((c, i) => (
                            <th
                              key={i}
                              className={`px-[0.3cqw] py-[0.15cqw] text-left font-semibold uppercase ${
                                i === 0 ? "w-[38%]" : "text-right"
                              }`}
                            >
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {t.righe.slice(1).map((r, ri) => (
                          <tr key={ri} className="border-b border-[#2b211a]/20">
                            {r.map((c, ci) => (
                              <td
                                key={ci}
                                className={`px-[0.3cqw] py-[0.12cqw] ${
                                  ci === 0 ? "" : "text-right tabular-nums"
                                }`}
                              >
                                {c}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-[0.15cqw] [font-size:0.9cqw] italic text-[#574a3f]">
                      Stime indicative su tariffe medie italiane; gli importi dipendono da statuto,
                      prezzi e zona. Non sono una garanzia di guadagno.
                    </p>
                  </div>
                ))}
              <div className="rule-thin mt-[0.4cqw] mb-[0.4cqw]" />
              <CorpoLungo testo={pageArticles[0].content} onOpenArticle={() => {}} />
            </article>
          ) : (
          <>
          {/* Lead */}
          {lead && rest.length === 0 ? (
            <article
              className="group flex h-full cursor-pointer flex-col"
              data-articolo={lead.id}
              onClick={() => onOpenArticle(lead)}
            >
              <p className="eyebrow [font-size:1.3cqw] text-[#566b3f]">
                {lead.category || def.name}
              </p>
              <h2 className="headline mt-[0.3cqw] [font-size:4.2cqw] leading-[1.03] font-semibold group-hover:underline">
                {lead.title}
              </h2>
              {lead.subtitle && (
                <p className="mt-[0.5cqw] [font-size:2.1cqw] leading-snug italic text-[#3a2f27]">
                  {lead.subtitle}
                </p>
              )}
              <div className="mt-[0.6cqw] border-y border-[#2b211a]/25 py-[0.35cqw]">
                <Byline a={lead} />
              </div>
              {lead.imageUrl && (
                <img
                  src={lead.imageUrl}
                  alt={lead.title}
                  className="np-photo mt-[0.9cqw] aspect-[1.85/1] w-full shrink-0 object-cover transition-transform duration-500 group-hover:scale-[1.01]"
                  loading="lazy"
                />
              )}
              <div className="np-2col mt-[1cqw] flex-1 overflow-hidden [font-size:1.75cqw] leading-[1.42] text-justify">
                {lead.content.split(/\n\s*\n/).map((para, i) => (
                  <p key={i} className="mb-[0.65cqw]">
                    {para.trim()}
                  </p>
                ))}
              </div>
              <p className="mt-[0.5cqw] text-right [font-size:1.25cqw] italic text-[#566b3f]">
                Clicca per aprire l’articolo a tutto schermo →
              </p>
            </article>
          ) : lead ? (
            <article
              className="group cursor-pointer"
              data-articolo={lead.id}
              onClick={() => onOpenArticle(lead)}
            >
              <h2 className="headline [font-size:4.1cqw] leading-[1.02] font-semibold group-hover:underline">
                {lead.title}
              </h2>
              <p className="mt-[0.6cqw] [font-size:2.2cqw] leading-snug italic text-[#3a2f27]">
                {lead.subtitle}
              </p>
              <div className="mt-[1cqw] flex gap-[1.2cqw]">
                {lead.imageUrl && (
                  <img
                    src={lead.imageUrl}
                    alt={lead.title}
                    className="np-photo aspect-[1.35/1] w-[38%] shrink-0 object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="[font-size:1.95cqw] leading-[1.38] text-justify">
                    {lead.content.split(/\n\s*\n/).slice(0, 3).join(" ")}
                  </p>
                  <div className="mt-[0.6cqw]">
                    <Byline a={lead} />
                  </div>
                </div>
              </div>
            </article>
          ) : null}

          {/* Rest */}
          <div className="mt-[1.2cqw] border-t border-[#2b211a]/30 pt-[0.9cqw]">
            {rest.length > 0 && (
              <article
                className="group cursor-pointer"
                data-articolo={rest[0].id}
                onClick={() => onOpenArticle(rest[0])}
              >
                <div className="flex gap-[1.1cqw]">
                  {rest[0].imageUrl && (
                    <img
                      src={rest[0].imageUrl}
                      alt={rest[0].title}
                      className="np-photo aspect-[1.4/1] w-[34%] shrink-0 object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="headline [font-size:2.4cqw] leading-tight font-semibold group-hover:underline">
                      {rest[0].title}
                    </h3>
                    <p className="mt-[0.3cqw] [font-size:1.5cqw] leading-[1.3] italic text-[#3a2f27]">
                      {rest[0].subtitle}
                    </p>
                    <div className="mt-[0.4cqw]">
                      <p className="line-clamp-[5] [font-size:1.75cqw] leading-[1.36] text-justify">
                        {rest[0].content.split(/\n\s*\n/).slice(0, 2).join(" ")}
                      </p>
                      <Byline a={rest[0]} />
                    </div>
                  </div>
                </div>
              </article>
            )}
            {rest.length > 1 && (
              <div className="np-2col mt-[1cqw] border-t border-[#2b211a]/20 pt-[0.9cqw]">
                {rest.slice(1).map((a) => (
                  <article
                    key={a.id}
                    className="group cursor-pointer"
                    data-articolo={a.id}
                  onClick={() => onOpenArticle(a)}
                  >
                    <h3 className="headline [font-size:2.2cqw] leading-tight font-semibold group-hover:underline">
                      {a.title}
                    </h3>
                    <p className="mt-[0.3cqw] [font-size:1.75cqw] leading-[1.34] text-justify">
                      {a.content.split(/\n\s*\n/)[0]}
                    </p>
                    <Byline a={a} />
                  </article>
                ))}
              </div>
            )}
          </div>
          </>
          )}
        </div>
      )}

      <div className="mt-[1cqw] border-t border-[#2b211a]/40 pt-[0.7cqw]">
        <div className="np-4col [font-size:1.2cqw]">
          {CAMPI_CONTATORI.map(({ chiave, etichetta }) => (
            <div key={chiave} className="flex items-baseline justify-between gap-[0.5cqw]">
              <span className="uppercase text-[#574a3f]">{etichetta}</span>
              <span className="headline whitespace-nowrap [font-size:1.6cqw] font-semibold">
                {contatori?.[chiave] ?? "—"}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-[0.5cqw] text-center [font-size:1.25cqw] italic text-[#574a3f]">
          Sportello energia: martedì e giovedì 15–18 · sabato in piazza 9–12
        </p>
      </div>

      <PageFoot n={def.n} name={def.name} />
    </div>
  );
}
