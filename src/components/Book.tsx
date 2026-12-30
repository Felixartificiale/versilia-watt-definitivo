"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Article } from "@/lib/types";
import { TOTAL_PAGES, pageLabel } from "@/lib/types";
import NewspaperPage from "./NewspaperPage";
import ZoomBar from "./ZoomBar";

interface BookProps {
  articles: Article[];
  editionDate: Date;
  editionNumber: number;
  onOpenArticle: (a: Article) => void;
  onSignup: () => void;
  onLogin: () => void;
  memberName: string | null;
}

// Il gazzettino parte dalla prima pagina e sfoglia una pagina alla volta:
// foglio largo e testo in px/rem, senza riduzioni proporzionali che
// portassero i caratteri sotto la soglia di leggibilità.
const TOTAL = TOTAL_PAGES - 1; // 14 pagine, 1..14

export default function Book({
  articles,
  editionDate,
  editionNumber,
  onOpenArticle,
  onSignup,
  onLogin,
  memberName,
}: BookProps) {
  const [zoom, setZoom] = useState(1);
  const [page, setPage] = useState(1);
  const touchX = useRef<number | null>(null);

  // Lo zoom scelto resta memorizzato tra una visita e l'altra.
  useEffect(() => {
    try {
      const salvato = Number(localStorage.getItem("vw-zoom"));
      if (Number.isFinite(salvato) && salvato >= 1 && salvato <= 1.6)
        requestAnimationFrame(() => setZoom(salvato));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("vw-zoom", String(zoom));
    } catch {
      /* ignore */
    }
  }, [zoom]);

  const next = useCallback(() => setPage((p) => Math.min(TOTAL, p + 1)), []);
  const prev = useCallback(() => setPage((p) => Math.max(1, p - 1)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (dx < -55) next();
    else if (dx > 55) prev();
    touchX.current = null;
  };

  const currentLabel = page === 1 ? "Prima Pagina · La CER" : pageLabel(page);
  const progress = (page - 1) / (TOTAL - 1);

  return (
    <div className="flex flex-col items-center">
      {/* Foglio */}
      <div className="w-full overflow-x-auto px-1 pb-2">
        <div
          className="paper-texture mx-auto min-h-[70vh] border border-[#241c16]/15 shadow-[0_12px_32px_-20px_rgba(36,28,22,0.5)]"
          style={{ width: `min(${Math.round(860 * zoom)}px, ${Math.round(96 * zoom)}vw)` }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div key={page} className="animate-fade-up">
            <NewspaperPage
              pageNumber={page}
              articles={articles}
              editionDate={editionDate}
              editionNumber={editionNumber}
              onOpenArticle={onOpenArticle}
              onJumpToPage={setPage}
              onSignup={onSignup}
              onLogin={onLogin}
              memberName={memberName}
            />
          </div>
        </div>
      </div>

      {/* Navigazione */}
      <div className="mt-5 flex w-full max-w-[860px] items-center gap-4 px-2">
        <button
          onClick={prev}
          disabled={page === 1}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#241c16]/50 text-xl text-[#241c16] transition-all hover:bg-[#241c16] hover:text-[#faf5e8] disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#241c16]"
          aria-label="Pagina precedente"
        >
          ‹
        </button>

        <div className="flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold text-[13px] tracking-[0.06em] uppercase">
              {currentLabel}
            </span>
            <span className="eyebrow text-[12.5px] text-[#44392f]">
              {page} / {TOTAL}
            </span>
          </div>
          <div className="mt-2 h-[3px] overflow-hidden bg-[#241c16]/15">
            <div
              className="h-full bg-[#241c16] transition-all duration-300"
              style={{ width: `${Math.max(4, progress * 100)}%` }}
            />
          </div>
        </div>

        <button
          onClick={next}
          disabled={page === TOTAL}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#241c16]/50 text-xl text-[#241c16] transition-all hover:bg-[#241c16] hover:text-[#faf5e8] disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#241c16]"
          aria-label="Pagina successiva"
        >
          ›
        </button>
      </div>

      {/* Zoom facoltativo */}
      <div className="mt-3 flex w-full max-w-[860px] flex-wrap items-center justify-center gap-3 border-y border-[#241c16]/15 py-2.5">
        <ZoomBar
          label="Zoom pagine"
          value={zoom}
          min={1}
          max={1.6}
          step={0.2}
          onChange={setZoom}
          resetLabel="Adatta"
          onReset={() => setZoom(1)}
        />
        <span className="text-[12.5px] text-[#44392f]">
          clicca un articolo per leggerlo a tutto schermo
        </span>
      </div>

      {/* Salto rapido */}
      <div className="no-scrollbar mt-4 flex max-w-full gap-1.5 overflow-x-auto px-2 pb-1">
        {Array.from({ length: TOTAL }, (_, i) => i + 1).map((n) => {
          const label = n === 1 ? "PRIMA PAGINA" : pageLabel(n);
          return (
            <button
              key={n}
              onClick={() => setPage(n)}
              className={`shrink-0 border px-3 py-1.5 text-[12.5px] font-semibold tracking-[0.05em] uppercase transition-colors ${
                n === page
                  ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                  : "border-[#241c16]/35 text-[#241c16] hover:border-[#241c16]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
