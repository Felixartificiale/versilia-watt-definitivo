import type { Article } from "@/lib/types";
import { readingTime } from "@/lib/types";

interface Props {
  apertura: Article;
  spalla: Article;
  onOpenArticle: (a: Article) => void;
}

const paragrafi = (testo: string) =>
  testo
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

function Firma({ a }: { a: Article }) {
  return (
    <p className="eyebrow [font-size:1.15cqw] text-[#574a3f]">
      di {a.author} · {readingTime(a.content)}′
    </p>
  );
}

// Pagina 2, «La CER»: articolo di apertura e articolo di spalla impaginati
// come un quotidiano, con i testi su colonne che riempiono il foglio.
export default function PaginaCer({ apertura, spalla, onOpenArticle }: Props) {
  return (
    <div className="mt-[1.3cqw] flex min-h-0 flex-1 flex-col overflow-hidden">
      <article
        className="group cursor-pointer"
        data-articolo={apertura.id}
        onClick={() => onOpenArticle(apertura)}
      >
        <div className="text-center">
          <h2 className="headline [font-size:4.9cqw] leading-[1.02] font-semibold text-balance group-hover:underline">
            {apertura.title}
          </h2>
          <p className="mx-auto mt-[0.7cqw] max-w-[88%] [font-size:2.1cqw] leading-snug italic text-balance text-[#3a2f27]">
            {apertura.subtitle}
          </p>
          <div className="mt-[0.8cqw] border-y border-[#2b211a]/40 py-[0.4cqw]">
            <Firma a={apertura} />
          </div>
        </div>
        {apertura.imageUrl && (
          <img
            src={apertura.imageUrl}
            alt={apertura.title}
            className="np-photo mt-[1.1cqw] h-[37cqw] w-full object-cover object-[50%_65%]"
          />
        )}
        <div className="np-colonne mt-[1.9cqw] columns-3 [font-size:1.72cqw] leading-[1.36]">
          {paragrafi(apertura.content).map((p, i) => (
            <p key={i} className={i === 0 ? "drop-cap" : "indent-[1.4em]"}>
              {p}
            </p>
          ))}
        </div>
      </article>

      <div className="rule-double mt-[1.4cqw] shrink-0" />

      <article
        className="group mt-[1cqw] cursor-pointer"
        data-articolo={spalla.id}
        onClick={() => onOpenArticle(spalla)}
      >
        <h3 className="headline [font-size:3.1cqw] leading-tight font-semibold group-hover:underline">
          {spalla.title}
        </h3>
        <p className="mt-[0.3cqw] [font-size:1.75cqw] leading-snug italic text-[#3a2f27]">
          {spalla.subtitle}
        </p>
        <div className="np-colonne mt-[0.8cqw] columns-2 [font-size:1.72cqw] leading-[1.36]">
          {paragrafi(spalla.content).map((p, i) => (
            <p key={i} className={i === 0 ? "" : "indent-[1.4em]"}>
              {p}
            </p>
          ))}
        </div>
        <div className="mt-[0.5cqw]">
          <Firma a={spalla} />
        </div>
      </article>
    </div>
  );
}
