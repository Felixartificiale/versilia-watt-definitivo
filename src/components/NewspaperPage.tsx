"use client";

import { useMemo } from "react";
import type { Article } from "@/lib/types";
import { BOLLETTINO_PAGE, PAGES, QUARTA_PAGE, RETRO_PAGE, readingTime } from "@/lib/types";
import { SITE_LINKS } from "@/lib/pagineSito";
import { CAMPI_CONTATORI } from "@/lib/contatori";
import { useContatori } from "@/lib/useContatori";
import type { Contatori } from "@/lib/contatori";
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
              className="mb-[0.5cqw] break-inside-avoid border-l-2 border-[#4a5f34] pl-[0.5cqw] [font-size:15px] leading-[1.33] text-left"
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
              className="headline mt-[0.6cqw] mb-[0.3cqw] break-after-avoid [font-size:17px] leading-tight font-semibold"
            >
              {corpo}
            </p>
          );
        }

        if (esempio) {
          return (
            <p
              key={i}
              className="headline mb-[0.3cqw] break-inside-avoid border-y border-[#241c16] py-[0.3cqw] [font-size:15px] leading-tight font-semibold"
            >
              {corpo}
            </p>
          );
        }

        return (
          <p key={i} className="mb-[0.45cqw] [font-size:15px] leading-[1.33] text-left">
            {corpo}
          </p>
        );
      })}
      <p className="mt-[0.3cqw]">
        <button
          onClick={onOpenArticle}
          className="eyebrow [font-size:12px] underline underline-offset-2 hover:opacity-60"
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
    <p className="eyebrow [font-size:12px] text-[#44392f]">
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
      <div className="eyebrow flex items-baseline justify-between [font-size:12.5px] text-[#44392f]">
        <span>Versilia Watt</span>
        <span>{dateStr}</span>
      </div>
      <div className="rule-double mt-[0.6cqw]" />
      <div className="mt-[0.9cqw] text-center">
        <h2 className="headline [font-size:26px] leading-none font-semibold tracking-[0.02em] uppercase">
          {name}
        </h2>
      </div>
      <div className="rule-double mt-[0.8cqw]" />
      <div className="eyebrow flex items-baseline justify-between [font-size:12px] text-[#44392f]">
        <span>Il gazzettino della transizione energetica</span>
        <span>Pag. {n}</span>
      </div>
    </div>
  );
}

// Foto nuove che sostituiscono quelle in archivio per le pagine 3 e 4
// (personaggi ringiovaniti, su richiesta della redazione).
const PAGINA_FOTO: Record<number, string> = {
  3: "/images/gazzettino/pag03.jpg",
  4: "/images/gazzettino/pag04.jpg",
};

// Scorci del territorio da aggiungere in basso, centrati e sempre nello
// stesso punto, per le pagine 8–12: solo decorazione.
const PAGINA_DECOR: Record<number, { src: string; alt: string }> = {
  8: {
    src: "/images/gazzettino/decor-pag08.jpg",
    alt: "Scorcio di Camaiore: la piazza con la chiesa e i tetti fotovoltaici, le Apuane sullo sfondo",
  },
  9: {
    src: "/images/gazzettino/decor-pag09.jpg",
    alt: "Scorcio della costa versiliese: la spiaggia, il pontile del Lido e le Apuane",
  },
  10: {
    src: "/images/gazzettino/decor-pag10.jpg",
    alt: "Scorcio di una chiesa in pietra del territorio di Camaiore",
  },
  11: {
    src: "/images/gazzettino/decor-pag11.jpg",
    alt: "Scorcio di una chiesa in pietra in collina, tra ulivi e cipressi",
  },
  12: {
    src: "/images/gazzettino/decor-pag12.jpg",
    alt: "Scorcio di un borgo collinare di Camaiore tra gli uliveti, con le Apuane sullo sfondo",
  },
};

// Piè di pagina unico per tutte le pagine: stessa riga, stessa altezza,
// sempre in fondo al foglio grazie al blocco mt-auto + shrink-0.
// Riferimento: pagina 3 («Fotovoltaico»). Tutte le altre pagine copiano
// questa altezza: stessa spaziatura, stessa riga doppia, stessa riga di
// contatori e stesso piè di pagina.
function PageFoot({
  n,
  name,
  left,
  right,
}: {
  n: number;
  name: string;
  left?: string;
  right?: string;
}) {
  return (
    <div className="shrink-0 pt-[0.8cqw]">
      <div className="rule-double" />
      <div className="eyebrow mt-[0.55cqw] flex items-baseline justify-between gap-[1cqw] [font-size:11.5px] text-[#44392f]">
        <span className="truncate">{left ?? `Pag. ${n} — ${name}`}</span>
        <span className="truncate">{right ?? "Comune di Camaiore · cercamaiore.it"}</span>
      </div>
    </div>
  );
}

// Blocco di fondo unico, identico in ogni pagina del gazzettino:
// contatori + sportello energia + piè di pagina, con la stessa altezza e
// la stessa spaziatura della pagina 3 (assunta come riferimento).
function BloccoFondo({
  n,
  name,
  left,
  right,
  contatori,
}: {
  n: number;
  name: string;
  left?: string;
  right?: string;
  contatori: Contatori | null;
}) {
  return (
    <div className="mt-auto shrink-0 pt-[1cqw]">
      <div className="border-t border-[#241c16]/40 pt-[0.7cqw]">
        <div className="np-4col [font-size:12.5px]">
          {CAMPI_CONTATORI.map(({ chiave, etichetta }) => (
            <div key={chiave} className="flex items-baseline justify-between gap-[0.5cqw]">
              <span className="uppercase text-[#44392f]">{etichetta}</span>
              <span className="headline whitespace-nowrap [font-size:13px] font-semibold">
                {contatori?.[chiave] ?? "—"}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-[0.5cqw] text-center [font-size:12.5px] italic text-[#44392f]">
          Sportello energia: martedì e giovedì 15–18 · sabato in piazza 9–12
        </p>
      </div>
      <PageFoot n={n} name={name} left={left} right={right} />
    </div>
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
          <h2 className="masthead [font-size:32px]">Sommario</h2>
          <p className="headline mt-[0.6cqw] [font-size:18px] italic text-[#44392f]">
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
                <span className="headline [font-size:17px] font-semibold text-[#241c16]">
                  {p.n}
                </span>
                <span className="headline [font-size:17px] group-hover:underline">
                  {p.name}
                </span>
                <span className="eyebrow whitespace-nowrap [font-size:12px] text-[#44392f]">
                  {count > 0 ? `${count} articoli` : "—"}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-[1.5cqw]">
          <div className="rule-thin" />
          <p className="eyebrow mt-[1cqw] text-center [font-size:12.5px] text-[#44392f]">
            Produci · Condividi · Risparmia — sfoglia con le frecce o toccando i
            bordi delle pagine
          </p>
        </div>
        <BloccoFondo
          n={0}
          name="Sommario"
          contatori={contatori}
        />
      </div>
    );
  }

  /* ---------------- Quarta di copertina ---------------- */
  if (pageNumber === QUARTA_PAGE) {
    return (
      <div className="np-page paper-texture-dark flex h-full flex-col px-[6%] py-[4%] text-center">
        <div className="rule-double" />
        <p className="eyebrow mt-[2.5cqw] [font-size:13px] text-[#44392f]">
          Versilia Watt · Edizione n. {editionNumber} · {dateStr}
        </p>
        <h2 className="masthead mt-[1.5cqw] [font-size:34px]">Entra con noi</h2>
        <div className="rule-double mt-[2cqw]" />
        <div className="flex flex-1 flex-col items-center justify-center gap-[4cqw] py-[3cqw]">
          <img
            src="/images/logo-cer-camaiore.svg"
            alt="Logo CER Camaiore, Comunità Energetica Rinnovabile"
            className="w-[30%]"
          />
          <p className="headline max-w-[80%] [font-size:23px] leading-snug font-semibold italic">
            Hai un impianto e produci più di quanto consumi? O vuoi usare
            energia pulita del territorio? C&apos;è posto anche per te.
          </p>
          <a
            href="mailto:cercamaiore@gmail.com"
            className="headline border-y border-[#241c16] px-[3%] py-[1.2cqw] [font-size:22px] font-semibold hover:opacity-60"
          >
            cercamaiore@gmail.com
          </a>
          <p className="[font-size:17px] leading-relaxed">
            <strong className="headline block uppercase">Sportello energia</strong>
            Municipio di Camaiore
            <br />
            martedì e giovedì, 15–18
          </p>
        </div>
        <BloccoFondo
          n={QUARTA_PAGE}
          name="Quarta di copertina"
          contatori={contatori}
        />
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
      <div className="np-page paper-texture flex h-full flex-col px-[4.5%] py-[3%]">
        {/* Double rule top */}
        <div className="rule-double" />

        {/* Masthead */}
        <h1 className="masthead mt-[2.2cqw] text-center [font-size:34px] text-[#241c16]">
          Versilia Watt
        </h1>

        <p className="mt-[1.6cqw] text-center [font-size:16px] leading-tight">
          Il gazzettino della transizione energetica del Comune di Camaiore
        </p>

        <div className="rule-double mt-[1.8cqw]" />

        {/* Tagline */}
        <div className="mt-[1.1cqw] flex items-center justify-between px-[4%]">
          {["Produci", "Condividi", "Risparmia"].map((t, i) => (
            <span key={t} className="flex items-center gap-[0.9cqw]">
              {i > 0 && (
                <span className="[font-size:13px] leading-none">●</span>
              )}
              <span className="eyebrow [font-size:15px] tracking-[0.12em] text-[#241c16]">
                {t}
              </span>
            </span>
          ))}
        </div>
        <div className="rule-thin mt-[1.1cqw]" />

        {/* Big title */}
        <h2 className="headline mt-[1.4cqw] text-center [font-size:32px] leading-[0.92] font-semibold tracking-[-0.01em] uppercase">
          CER Camaiore
        </h2>

        <div className="rule-double mt-[1.2cqw]" />

        {/* Collegamenti alle pagine del sito */}
        <nav
          aria-label="Collegamenti"
          className="mt-[0.7cqw] flex flex-wrap items-center justify-center gap-x-[1.35cqw] gap-y-[0.35cqw] border-b border-[#241c16]/60 pb-[0.45cqw]"
        >
          {SITE_LINKS.map((l) => (
            <Link
              key={l.slug}
              href={`/${l.slug}`}
              className="eyebrow [font-size:12px] tracking-[0.07em] text-[#241c16] underline-offset-4 hover:underline"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Three columns */}
        <div className="cover-grid mt-[1.4cqw] flex-1">
          {/* Left: logo + intro + CTA (min-h-0 + overflow-hidden: il testo
              non spinge mai il foglio oltre la sua altezza) */}
          <div className="flex min-h-0 flex-col overflow-hidden">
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
            <p className="eyebrow mb-[0.5cqw] text-center [font-size:12px] text-[#4a5f34]">
              A cura della Comunità Ecologica di Camaiore
            </p>
            <div className="space-y-[0.7cqw] [font-size:15px] leading-[1.32]">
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
                  className="headline block w-full [font-size:17px] leading-snug tracking-[0.02em] uppercase underline decoration-1 underline-offset-[0.25em] transition-opacity hover:opacity-60"
                >
                  {q}
                </button>
              ))}
              <button
                onClick={() => onJumpToPage(QUARTA_PAGE)}
                className="headline block w-full [font-size:17px] tracking-[0.06em] uppercase underline decoration-1 underline-offset-[0.25em] transition-opacity hover:opacity-60"
              >
                Entra con noi
              </button>
            </div>
          </div>

          {/* Center: boxed heading + testo di apertura */}
          <div className="flex min-h-0 flex-col overflow-hidden">
            <div className="border border-[#241c16] px-[0.9cqw] py-[0.7cqw] text-center">
              <p className="headline [font-size:16px] leading-tight font-semibold tracking-[0.02em] uppercase italic">
                Perché entrare a far parte della nostra associazione
              </p>
            </div>
            <div className="mt-3 space-y-3 text-left [font-size:15px] leading-[1.48]">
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
              className="eyebrow mt-[0.9cqw] self-start [font-size:12px] underline underline-offset-2 hover:opacity-60"
            >
              Leggi la pagina 2
            </button>
          </div>

          {/* Right: iscrizione + illustrazione + bollettino */}
          <div className="flex min-h-0 flex-col overflow-hidden">
            {memberName ? (
              <p className="eyebrow mb-[0.6cqw] text-center [font-size:12px] text-[#44392f]">
                Ciao, {memberName} · sei dei nostri
              </p>
            ) : null}
            <div className="mb-[0.7cqw] grid grid-cols-2 gap-[0.5cqw]">
              {memberName ? (
                <button
                  onClick={onSignup}
                  className="col-span-2 border border-[#241c16]/50 px-2 py-2 text-center text-[12px] font-semibold tracking-[0.06em] uppercase transition-colors hover:border-[#241c16]"
                >
                  Il mio profilo
                </button>
              ) : (
                <>
                  <Link
                    href="/iscriviti"
                    className="border border-[#4a5f34] bg-[#4a5f34] px-2 py-2 text-center text-[12px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c]"
                  >
                    Iscriviti
                  </Link>
                  <button
                    onClick={onLogin}
                    className="border border-[#241c16] px-2 py-2 text-center text-[12px] font-semibold tracking-[0.06em] uppercase transition-colors hover:bg-[#241c16] hover:text-[#faf5e8]"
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
              className="headline mt-[1.1cqw] text-center [font-size:23px] leading-[1.05] font-semibold uppercase underline decoration-1 underline-offset-[0.18em]"
            >
              Il Bollettino
              <br />
              del Sole
            </button>
            <div className="cover-sole mt-[0.8cqw] space-y-[0.25cqw] [font-size:12.5px]">
              {SOLE.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline justify-between border-b border-[#241c16]/25 pb-[0.15cqw]"
                >
                  <span className="uppercase">{s.label}</span>
                  <span className="font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <BloccoFondo
          n={1}
          name="Prima pagina"
          left={`Anno III · N. ${editionNumber} · ${dateStr}`}
          right="Pag. 1 — Prima pagina"
          contatori={contatori}
        />
      </div>
    );
  }

  /* ---------------- Il Bollettino del Sole (ultima pagina) ---------------- */
  if (def.kind === "last") {
    return (
      <div className="np-page paper-texture flex h-full flex-col px-[4.5%] py-[3%]">
        <SectionHead name="Il Bollettino del Sole" n={BOLLETTINO_PAGE} dateStr={dateStr} />

        <div className="mt-[1.4cqw] text-center">
          <p className="headline [font-size:17px] italic text-[#2f251e]">
            «Dati, non promesse: il sole di Camaiore mese per mese.»
          </p>
        </div>

        <div className="np-2col mt-[1.4cqw] flex-1">
          {/* Sole data */}
          <div className="border border-[#241c16] px-[2%] py-[1.2cqw]">
            <h3 className="headline [font-size:19px] font-semibold uppercase">
              Il sole di oggi
            </h3>
            <div className="rule-thin mt-[0.5cqw] mb-[0.6cqw]" />
            <div className="space-y-[0.45cqw] [font-size:14.5px]">
              {SOLE.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline justify-between border-b border-[#241c16]/20 pb-[0.25cqw]"
                >
                  <span className="uppercase">{s.label}</span>
                  <span className="font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
            <h3 className="headline mt-[1.2cqw] [font-size:18px] font-semibold uppercase">
              Meteo
            </h3>
            <div className="rule-thin mt-[0.5cqw] mb-[0.6cqw]" />
            <div className="space-y-[0.35cqw] [font-size:14px]">
              {METEO.map((m) => (
                <div key={m.city} className="flex items-baseline justify-between">
                  <span className="uppercase">{m.city}</span>
                  <span>
                    {m.min}° / <strong>{m.max}°</strong> {m.icon}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-[1cqw] [font-size:13px] leading-snug italic text-[#2f251e]">
              Cielo sereno, brezza da ovest nel pomeriggio. Condizioni ottimali
              per la produzione fotovoltaica.
            </p>
          </div>

          {/* Articles */}
          <div className="flex flex-col gap-[0.9cqw]">
            {pageArticles.map((a) => (
              <article
                key={a.id}
                className="group cursor-pointer border-b border-[#241c16]/20 pb-[0.8cqw] last:border-0"
                data-articolo={a.id}
                  onClick={() => onOpenArticle(a)}
              >
                <span className="eyebrow [font-size:12px] text-[#44392f]">
                  {a.category}
                </span>
                <h4 className="headline [font-size:18px] leading-tight font-semibold group-hover:underline">
                  {a.title}
                </h4>
                <p className="mt-[0.3cqw] line-clamp-3 [font-size:15px] leading-[1.3]">
                  {a.subtitle}
                </p>
                <Byline a={a} />
              </article>
            ))}
            {pageArticles.length === 0 && (
              <p className="[font-size:13px] italic text-[#44392f]">
                Nessun articolo in questa pagina.
              </p>
            )}
          </div>
        </div>

        {PAGINA_DECOR[BOLLETTINO_PAGE] && (
          <figure className="mx-auto mt-[1cqw] w-[48%] shrink-0">
            <img
              src={PAGINA_DECOR[BOLLETTINO_PAGE].src}
              alt={PAGINA_DECOR[BOLLETTINO_PAGE].alt}
              className="np-photo aspect-[16/8] w-full border border-[#241c16]/30 object-cover"
              loading="lazy"
            />
          </figure>
        )}

        <BloccoFondo
          n={BOLLETTINO_PAGE}
          name="Il Bollettino del Sole"
          contatori={contatori}
        />
      </div>
    );
  }

  /* ---------------- Retro / colophon ---------------- */
  if (def.kind === "back") {
    return (
      <div className="np-page paper-texture-dark flex h-full flex-col px-[6%] py-[3.5%]">
        <SectionHead name="Retro" n={RETRO_PAGE} dateStr={dateStr} />
        <div className="mt-[2cqw] flex flex-1 flex-col items-center justify-center text-center">
          <h3 className="headline [font-size:22px] font-semibold uppercase">
            Colophon
          </h3>
          <div className="rule-thin mt-[0.8cqw] w-[40%]" />
          <div className="mt-[1.4cqw] max-w-[85%] space-y-[0.8cqw] [font-size:15px] leading-[1.45]">
            <p>
              <strong>Versilia Watt</strong> — Il gazzettino della transizione
              energetica del Comune di Camaiore. Edizione n. 1.
            </p>
            <p className="eyebrow [font-size:15px] text-[#4a5f34]">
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
                  className="border border-[#241c16]/40 px-[0.8cqw] py-[0.6cqw] text-left transition-colors hover:bg-[#241c16]/5"
                >
                  <span className="eyebrow [font-size:11.5px] text-[#44392f]">
                    {a.category}
                  </span>
                  <span className="headline block [font-size:14px] leading-tight font-semibold">
                    {a.title}
                  </span>
                </button>
              ))}
          </div>

          <p className="mt-[1.8cqw] [font-size:13px] italic text-[#44392f]">
            Arrivederci al prossimo bollettino.
          </p>
        </div>
        <BloccoFondo n={RETRO_PAGE} name="Retro" contatori={contatori} />
      </div>
    );
  }

  /* ---------------- Pagine di sezione ---------------- */
  const lead = pageArticles[0];
  const rest = pageArticles.slice(1);
  // Foto sostitutiva per la pagina (3 e 4), se prevista.
  const fotoLead = PAGINA_FOTO[pageNumber] ?? lead?.imageUrl;

  return (
    <div className="np-page paper-texture flex h-full flex-col px-[4.5%] py-[3%]">
      <SectionHead name={def.name} n={def.n} dateStr={dateStr} />

      {pageArticles.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="headline [font-size:22px] font-semibold italic">
            Pagina in allestimento
          </p>
          <p className="mt-[1cqw] max-w-[70%] [font-size:15px] text-[#44392f]">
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
              <h2 className="headline [font-size:24px] leading-[1.02] font-semibold">
                {pageArticles[0].title}
              </h2>
              <p className="mt-[0.4cqw] [font-size:15px] leading-snug italic text-[#2f251e]">
                {pageArticles[0].subtitle}
              </p>
              <div className="mt-[0.35cqw] flex items-center gap-[0.7cqw]">
                {fotoLead && (
                  <img
                    src={fotoLead}
                    alt={pageArticles[0].title}
                    className="np-photo h-20 w-[24%] shrink-0 object-cover"
                    loading="lazy"
                  />
                )}
                <p className="[font-size:12.5px] leading-[1.3] text-[#44392f]">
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
                    <p className="headline [font-size:14px] font-semibold uppercase">
                      {t.titolo}
                    </p>
                    <table className="mt-[0.2cqw] w-full border-collapse [font-size:12px]">
                      <thead>
                        <tr className="border-y border-[#241c16]">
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
                          <tr key={ri} className="border-b border-[#241c16]/20">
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
                    <p className="mt-[0.15cqw] [font-size:11.5px] italic text-[#44392f]">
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
              <p className="eyebrow [font-size:15px] text-[#4a5f34]">
                {lead.category || def.name}
              </p>
              <h2 className="headline mt-[0.3cqw] [font-size:26px] leading-[1.03] font-semibold group-hover:underline">
                {lead.title}
              </h2>
              {lead.subtitle && (
                <p className="mt-[0.5cqw] [font-size:17px] leading-snug italic text-[#2f251e]">
                  {lead.subtitle}
                </p>
              )}
              <div className="mt-[0.6cqw] border-y border-[#241c16]/25 py-[0.35cqw]">
                <Byline a={lead} />
              </div>
              {fotoLead && (
                <img
                  src={fotoLead}
                  alt={lead.title}
                  className="np-photo mt-[0.9cqw] aspect-[1.85/1] w-full shrink-0 object-cover transition-transform duration-500 group-hover:scale-[1.01]"
                  loading="lazy"
                />
              )}
              <div className="np-2col mt-[1cqw] flex-1 overflow-hidden [font-size:15px] leading-[1.42] text-left">
                {lead.content.split(/\n\s*\n/).map((para, i) => (
                  <p key={i} className="mb-[0.65cqw]">
                    {para.trim()}
                  </p>
                ))}
              </div>
              <p className="mt-[0.5cqw] text-right [font-size:12.5px] italic text-[#4a5f34]">
                Clicca per aprire l’articolo a tutto schermo →
              </p>
            </article>
          ) : lead ? (
            <article
              className="group cursor-pointer"
              data-articolo={lead.id}
              onClick={() => onOpenArticle(lead)}
            >
              <h2 className="headline [font-size:25px] leading-[1.02] font-semibold group-hover:underline">
                {lead.title}
              </h2>
              <p className="mt-[0.6cqw] [font-size:18px] leading-snug italic text-[#2f251e]">
                {lead.subtitle}
              </p>
              <div className="mt-[1cqw] flex gap-[1.2cqw]">
                {fotoLead && (
                  <img
                    src={fotoLead}
                    alt={lead.title}
                    className="np-photo aspect-[1.35/1] w-[38%] shrink-0 object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    loading="lazy"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="[font-size:15px] leading-[1.38] text-left">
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
          <div className="mt-[1.2cqw] border-t border-[#241c16]/30 pt-[0.9cqw]">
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
                    <h3 className="headline [font-size:19px] leading-tight font-semibold group-hover:underline">
                      {rest[0].title}
                    </h3>
                    <p className="mt-[0.3cqw] [font-size:14px] leading-[1.3] italic text-[#2f251e]">
                      {rest[0].subtitle}
                    </p>
                    <div className="mt-[0.4cqw]">
                      <p className="line-clamp-[5] [font-size:15px] leading-[1.36] text-left">
                        {rest[0].content.split(/\n\s*\n/).slice(0, 2).join(" ")}
                      </p>
                      <Byline a={rest[0]} />
                    </div>
                  </div>
                </div>
              </article>
            )}
            {rest.length > 1 && (
              <div className="np-2col mt-[1cqw] border-t border-[#241c16]/20 pt-[0.9cqw]">
                {rest.slice(1).map((a) => (
                  <article
                    key={a.id}
                    className="group cursor-pointer"
                    data-articolo={a.id}
                  onClick={() => onOpenArticle(a)}
                  >
                    <h3 className="headline [font-size:18px] leading-tight font-semibold group-hover:underline">
                      {a.title}
                    </h3>
                    <p className="mt-[0.3cqw] [font-size:15px] leading-[1.34] text-left">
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

      {PAGINA_DECOR[pageNumber] && (
        <figure className="mx-auto mt-[0.9cqw] w-[54%] shrink-0">
          <img
            src={PAGINA_DECOR[pageNumber].src}
            alt={PAGINA_DECOR[pageNumber].alt}
            className="np-photo aspect-[16/8] w-full border border-[#241c16]/30 object-cover"
            loading="lazy"
          />
        </figure>
      )}

      {/* Blocco di fondo identico a tutte le pagine, ricalcando la pagina 3:
          contatori + sportello + piè di pagina, sempre allineati in basso. */}
      <BloccoFondo
        n={def.n}
        name={def.name}
        contatori={contatori}
      />
    </div>
  );
}
