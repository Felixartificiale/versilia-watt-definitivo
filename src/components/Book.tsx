"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Article } from "@/lib/types";
import { TOTAL_PAGES, pageLabel } from "@/lib/types";
import NewspaperPage from "./NewspaperPage";
import ZoomBar from "./ZoomBar";
import ArticleLens from "./ArticleLens";

interface ViewDef {
  left: number | null;
  right: number | null;
}

// Niente pagina "Sommario": il libro parte dalla prima pagina.
// Foglio 1: copertina da sola a destra. Poi coppie 2-3, 4-5, ... e l'ultima da sola a sinistra.
const ULTIMA = TOTAL_PAGES - 1; // 14
const COPPIE = Array.from({ length: Math.floor((ULTIMA - 1) / 2) }, (_, i) => ({
  left: 2 + i * 2,
  right: 3 + i * 2,
}));

const SPREAD_VIEWS: ViewDef[] = [
  { left: null, right: 1 },
  ...COPPIE,
  { left: ULTIMA, right: null },
];

const SINGLE_VIEWS: ViewDef[] = Array.from({ length: ULTIMA }, (_, i) => ({
  left: null,
  right: i + 1,
}));

const FLIP_MS = 780;


interface FlipState {
  dir: "fwd" | "back";
  leaf: number;
  phase: "start" | "end";
}

interface BookProps {
  articles: Article[];
  editionDate: Date;
  editionNumber: number;
  onOpenArticle: (a: Article) => void;
  onSignup: () => void;
  onLogin: () => void;
  memberName: string | null;
}

export default function Book({
  articles,
  editionDate,
  editionNumber,
  onOpenArticle,
  onSignup,
  onLogin,
  memberName,
}: BookProps) {
  const [mode, setMode] = useState<"spread" | "single">("spread");
  const [zoom, setZoom] = useState(1);
  const [viewIdx, setViewIdx] = useState(0);
  const [flip, setFlip] = useState<FlipState | null>(null);
  const timerRef = useRef<number | null>(null);
  const touchX = useRef<number | null>(null);
  const viewIdxRef = useRef(viewIdx);
  viewIdxRef.current = viewIdx;

  const views = mode === "spread" ? SPREAD_VIEWS : SINGLE_VIEWS;
  const pageW = mode === "spread" ? 50 : 100;
  const rightLeft = mode === "spread" ? 50 : 0;

  /* Responsive mode */
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 860px)");
    const apply = () => {
      const next = mq.matches ? "single" : "spread";
      setMode((prev) => {
        if (prev === next) return prev;
        const curViews = prev === "spread" ? SPREAD_VIEWS : SINGLE_VIEWS;
        const anchor = curViews[viewIdxRef.current]?.right ?? 1;
        const nextViews = next === "spread" ? SPREAD_VIEWS : SINGLE_VIEWS;
        const idx = nextViews.findIndex(
          (v) => v.right === anchor || v.left === anchor
        );
        setViewIdx(idx >= 0 ? idx : 0);
        setFlip(null);
        return next;
      });
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  // Lo zoom scelto resta memorizzato tra una visita e l'altra.
  useEffect(() => {
    try {
      const salvato = Number(localStorage.getItem("vw-zoom"));
      if (Number.isFinite(salvato) && salvato >= 1 && salvato <= 2.5) setZoom(salvato);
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

  const startFlip = useCallback(
    (dir: "fwd" | "back") => {
      if (flip) return;
      const leaf = dir === "fwd" ? viewIdx : viewIdx - 1;
      if (leaf < 0 || leaf >= views.length - 1) return;
      setFlip({ dir, leaf, phase: "start" });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlip((f) => (f ? { ...f, phase: "end" } : f));
        });
      });
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        setViewIdx(dir === "fwd" ? viewIdx + 1 : viewIdx - 1);
        setFlip(null);
        timerRef.current = null;
      }, FLIP_MS + 80);
    },
    [flip, viewIdx, views.length]
  );

  const flipForward = useCallback(() => startFlip("fwd"), [startFlip]);
  const flipBackward = useCallback(() => startFlip("back"), [startFlip]);

  /* Keyboard */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") flipForward();
      if (e.key === "ArrowLeft") flipBackward();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipForward, flipBackward]);

  const jumpToPage = useCallback(
    (n: number) => {
      if (flip) return;
      const idx = views.findIndex((v) => v.left === n || v.right === n);
      if (idx >= 0) setViewIdx(idx);
    },
    [flip, views]
  );

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (dx < -55) flipForward();
    else if (dx > 55) flipBackward();
    touchX.current = null;
  };

  const staticView = flip
    ? flip.dir === "fwd"
      ? views[flip.leaf + 1]
      : views[flip.leaf]
    : views[viewIdx];

  const leafFaces = (leaf: number) => ({
    front: views[leaf].right,
    back: mode === "spread" ? views[leaf + 1].left : views[leaf + 1].right,
  });

  const renderPage = (n: number | null, key: string) => {
    if (n === null) {
      return (
        <div
          key={key}
          className="paper-texture-dark absolute top-0 bottom-0"
          style={{ left: 0, width: `${pageW}%` }}
        />
      );
    }
    return (
      <div
        key={key}
        className="absolute top-0 bottom-0 overflow-hidden"
        style={{ left: 0, width: `${pageW}%` }}
      >
        <NewspaperPage
          pageNumber={n}
          articles={articles}
          editionDate={editionDate}
          editionNumber={editionNumber}
          onOpenArticle={onOpenArticle}
          onJumpToPage={jumpToPage}
          onSignup={onSignup}
          onLogin={onLogin}
          memberName={memberName}
        />
      </div>
    );
  };

  const renderRightPage = (n: number | null, key: string) => {
    if (n === null) {
      return (
        <div
          key={key}
          className="paper-texture-dark absolute top-0 bottom-0"
          style={{ left: `${rightLeft}%`, width: `${pageW}%` }}
        />
      );
    }
    return (
      <div
        key={key}
        className="absolute top-0 bottom-0 overflow-hidden"
        style={{ left: `${rightLeft}%`, width: `${pageW}%` }}
      >
        <NewspaperPage
          pageNumber={n}
          articles={articles}
          editionDate={editionDate}
          editionNumber={editionNumber}
          onOpenArticle={onOpenArticle}
          onJumpToPage={jumpToPage}
          onSignup={onSignup}
          onLogin={onLogin}
          memberName={memberName}
        />
      </div>
    );
  };

  const currentLabel = (() => {
    const v = views[viewIdx];
    if (mode === "spread") {
      if (v.right === 1) return "Prima Pagina · La CER";
      return `${pageLabel(v.left)} · ${pageLabel(v.right)}`;
    }
    return pageLabel(v.right);
  })();

  const progress = views.length > 1 ? viewIdx / (views.length - 1) : 0;

  return (
    <div className="flex flex-col items-center">
      {/* Book */}
      <div className="w-full overflow-x-auto pb-1">
      <div
        className={`book-scene relative mx-auto drop-shadow-[0_28px_50px_rgba(43,33,26,0.28)] ${
          mode === "spread" ? "aspect-[1.42/1]" : "aspect-[1/1.42]"
        }`}
        style={{
          width:
            mode === "spread"
              ? `min(${Math.round(820 * zoom)}px, ${Math.round(92 * zoom)}vw)`
              : `min(${Math.round(440 * zoom)}px, ${Math.round(92 * zoom)}vw)`,
        }}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {renderPage(staticView.left, "left")}
        {renderRightPage(staticView.right, "right")}

        {mode === "spread" && (
          <>
            <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-12 -translate-x-1/2 bg-gradient-to-r from-transparent via-[#2b211a]/15 to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-px bg-[#2b211a]/30" />
          </>
        )}

        {flip && (
          <div
            className="flip-leaf"
            style={{
              left: `${rightLeft}%`,
              width: `${pageW}%`,
              transformOrigin: "left center",
              transform: `rotateY(${
                flip.dir === "fwd"
                  ? flip.phase === "end"
                    ? -180
                    : 0
                  : flip.phase === "end"
                    ? 0
                    : -180
              }deg)`,
              transition:
                flip.phase === "end"
                  ? `transform ${FLIP_MS}ms cubic-bezier(0.42, 0, 0.25, 1)`
                  : "none",
            }}
          >
            <div className="flip-face paper-texture">
              <div className="absolute inset-0 bg-gradient-to-r from-[#2b211a]/12 via-transparent to-transparent" />
              <NewspaperPage
                pageNumber={leafFaces(flip.leaf).front ?? 0}
                articles={articles}
                editionDate={editionDate}
                editionNumber={editionNumber}
                onOpenArticle={() => {}}
                onJumpToPage={() => {}}
              />
            </div>
            <div className="flip-face flip-face-back paper-texture">
              <div className="absolute inset-0 bg-gradient-to-l from-[#2b211a]/12 via-transparent to-transparent" />
              <NewspaperPage
                pageNumber={leafFaces(flip.leaf).back ?? 0}
                articles={articles}
                editionDate={editionDate}
                editionNumber={editionNumber}
                onOpenArticle={() => {}}
                onJumpToPage={() => {}}
              />
            </div>
          </div>
        )}

        {/* Edge click zones */}
        <button
          aria-label="Pagina precedente"
          onClick={flipBackward}
          disabled={viewIdx === 0 || !!flip}
          className="group absolute inset-y-0 left-0 z-40 w-[30px] cursor-pointer disabled:cursor-default"
        >
          <span className="absolute top-1/2 left-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#2b211a]/75 text-lg text-[#faf5e8] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 disabled:hidden">
            ‹
          </span>
        </button>
        <button
          aria-label="Pagina successiva"
          onClick={flipForward}
          disabled={viewIdx === views.length - 1 || !!flip}
          className="group absolute inset-y-0 right-0 z-40 w-[30px] cursor-pointer disabled:cursor-default"
        >
          <span className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#2b211a]/75 text-lg text-[#faf5e8] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 disabled:hidden">
            ›
          </span>
        </button>
      </div>
      </div>

      {/* Controls */}
      <div className="mt-5 flex w-full max-w-[820px] items-center gap-4 px-2">
        <button
          onClick={flipBackward}
          disabled={viewIdx === 0 || !!flip}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2b211a]/50 text-xl text-[#2b211a] transition-all hover:bg-[#2b211a] hover:text-[#faf5e8] disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#2b211a]"
          aria-label="Indietro"
        >
          ‹
        </button>

        <div className="flex-1">
          <div className="flex items-baseline justify-between">
            <span className="headline text-[11px] tracking-[0.22em] uppercase">
              {currentLabel}
            </span>
            <span className="eyebrow text-[10px] tracking-[0.2em] text-[#574a3f]">
              {viewIdx + 1} / {views.length}
            </span>
          </div>
          <div className="mt-1.5 h-[3px] overflow-hidden bg-[#2b211a]/15">
            <div
              className="h-full bg-[#2b211a] transition-all duration-500"
              style={{ width: `${Math.max(4, progress * 100)}%` }}
            />
          </div>
        </div>

        <button
          onClick={flipForward}
          disabled={viewIdx === views.length - 1 || !!flip}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#2b211a]/50 text-xl text-[#2b211a] transition-all hover:bg-[#2b211a] hover:text-[#faf5e8] disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#2b211a]"
          aria-label="Avanti"
        >
          ›
        </button>
      </div>

      {/* Zoom pagine */}
      <div className="mt-3 flex w-full max-w-[820px] flex-wrap items-center justify-center gap-3 border-y border-[#2b211a]/15 py-2">
        <ZoomBar
          label="Zoom pagine"
          value={zoom}
          min={1}
          max={2.5}
          step={0.25}
          onChange={setZoom}
          resetLabel="Adatta"
          onReset={() => setZoom(1)}
        />
        <span className="text-[10px] text-[#574a3f] italic">
          {zoom > 1
            ? "scorri in orizzontale per leggere tutta la pagina · passa il mouse su un articolo per ingrandirlo"
            : "passa il mouse su un articolo per leggerlo ingrandito · oppure aumenta lo zoom"}
        </span>
      </div>

      {/* Quick jump */}
      <div className="no-scrollbar mt-4 flex max-w-full gap-1.5 overflow-x-auto px-2 pb-1">
        {views.map((v, i) => {
          const label =
            mode === "spread"
              ? v.right === 1
                ? "PRIMA PAGINA"
                : `${pageLabel(v.left)} / ${pageLabel(v.right)}`
              : pageLabel(v.right);
          return (
            <button
              key={i}
              onClick={() => {
                if (!flip) setViewIdx(i);
              }}
              className={`shrink-0 border px-3 py-1.5 text-[10px] tracking-[0.16em] uppercase transition-colors ${
                i === viewIdx
                  ? "border-[#2b211a] bg-[#2b211a] text-[#faf5e8]"
                  : "border-[#2b211a]/35 text-[#2b211a]/80 hover:border-[#2b211a] hover:text-[#2b211a]"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Lente di lettura al passaggio del mouse disattivata (evita lo sfarfallio): si clicca per aprire a tutto schermo */}
      <ArticleLens articles={articles} enabled={false} onOpen={onOpenArticle} />
    </div>
  );
}
