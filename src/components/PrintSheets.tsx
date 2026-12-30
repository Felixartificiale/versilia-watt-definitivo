"use client";

import NewspaperPage from "@/components/NewspaperPage";
import type { Article } from "@/lib/types";
import { TOTAL_PAGES } from "@/lib/types";

// La stampa parte dalla prima pagina (niente Sommario).
const PAGINE = Array.from({ length: TOTAL_PAGES - 1 }, (_, i) => i + 1);

interface Props {
  articles: Article[];
  editionDate: Date;
  editionNumber: number;
}

// I gestori di eventi vivono qui, nel componente client: il server passa solo dati.
export default function PrintSheets({ articles, editionDate, editionNumber }: Props) {
  return (
    <div className="space-y-6">
      {PAGINE.map((n) => (
        <div
          key={n}
          className="print-sheet paper-texture mx-auto min-h-[297mm] w-full max-w-[820px] border border-[#241c16]/15 shadow-[0_14px_30px_-22px_rgba(36,28,22,0.5)]"
        >
          <NewspaperPage
            pageNumber={n}
            articles={articles}
            editionDate={editionDate}
            editionNumber={editionNumber}
            onOpenArticle={() => undefined}
            onJumpToPage={() => undefined}
          />
        </div>
      ))}
    </div>
  );
}
