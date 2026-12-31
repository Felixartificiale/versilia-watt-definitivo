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

interface FlipState {
  dir: "fwd" | "back";
  from: number;
  to: number;
  phase: "start" | "end";
}

// Il gazzettino sfoglia una pagina alla volta (foglio leggibile in px/rem),
// ma con l'effetto visivo del giornale: il foglio ruota in 3D quando
// si passa alla pagina successiva o precedente.
const TOTAL = TOTAL_PAGES - 1; // 14 pagine, 1..14
const FLIP_MS = 700;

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
  const [flip, setFlip] = useState<FlipState | null>(null);
  const touchX = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const colonnaRef = useRef<HTMLDivElement | null>(null);
  // Larghezza misurata della colonna centrale (px). Parte da 1280 e si
  // aggiorna appena il contenitore è montato e a ogni cambio di misura.
  const [colonnaPx, setColonnaPx] = useState(1280);

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  // La larghezza della colonna centrale cambia con la finestra e con lo
  // zoom del browser: la misuriamo sempre, così il foglio non esce mai.
  useEffect(() => {
    const misura = () => {
      const elemento = colonnaRef.current;
      const larghezza = elemento?.clientWidth
        ? elemento.clientWidth
        : Math.max(280, window.innerWidth - 24);
      setColonnaPx((precedente) =>
        Math.abs(precedente - larghezza) > 1 ? larghezza : precedente
      );
    };
    misura();
    window.addEventListener("resize", misura);
    const osservatore = new ResizeObserver(misura);
    if (colonnaRef.current) osservatore.observe(colonnaRef.current);
    return () => {
      window.removeEventListener("resize", misura);
      osservatore.disconnect();
    };
  }, []);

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

  const startFlip = useCallback(
    (dir: "fwd" | "back") => {
      if (flip) return;
      const to = dir === "fwd" ? Math.min(TOTAL, page + 1) : Math.max(1, page - 1);
      if (to === page) return;
      setFlip({ dir, from: page, to, phase: "start" });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlip((f) => (f ? { ...f, phase: "end" } : f));
        });
      });
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        setPage(to);
        setFlip(null);
        timerRef.current = null;
      }, FLIP_MS + 80);
    },
    [flip, page]
  );

  const next = useCallback(() => startFlip("fwd"), [startFlip]);
  const prev = useCallback(() => startFlip("back"), [startFlip]);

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

  // Pagina statica visibile durante il flip: quella in arrivo, già montata
  // sotto il foglio che ruota.
  const staticPage = flip ? flip.to : page;

  const currentLabel = staticPage === 1 ? "Prima Pagina · La CER" : pageLabel(staticPage);
  const progress = (staticPage - 1) / (TOTAL - 1);

  const frecciaLaterale =
    "sticky top-[36vh] z-30 hidden h-12 w-12 shrink-0 items-center justify-center self-start rounded-full border-2 border-[#241c16] bg-[#f2ead6] text-3xl leading-none text-[#241c16] shadow-[0_8px_20px_-8px_rgba(36,28,22,0.55)] transition-all hover:bg-[#241c16] hover:text-[#faf5e8] disabled:opacity-25 disabled:hover:bg-[#f2ead6] disabled:hover:text-[#241c16] min-[1360px]:flex min-[1440px]:h-16 min-[1440px]:w-16 min-[1440px]:text-4xl";

  // Larghezza del foglio: al massimo 860 px per zoom, ma sempre dentro la
  // colonna centrale (misurata dal contenitore di riferimento), così non
  // esce mai dal suo spazio e non viene tagliato.
  const disponibilePx = colonnaPx > 0 ? colonnaPx : 1280;
  const foglioPx = Math.max(
    1,
    Math.min(860 * zoom, Math.floor(disponibilePx * 0.98))
  );

  return (
    <div className="flex flex-col items-center">
      {/* Foglio con prospettiva 3D, affiancato dai tasti di sfogliatura:
          grandi, ai lati, e sempre visibili mentre si scorre la pagina. */}
      <div className="flex w-full items-start justify-center gap-2 sm:gap-3">
        <button
          onClick={prev}
          disabled={page === 1 || !!flip}
          className={frecciaLaterale}
          aria-label="Pagina precedente"
        >
          ‹
        </button>
        <div
          ref={colonnaRef}
          className="min-w-0 flex-1 px-1 pb-2"
        >
        <div
          className="paper-texture mx-auto flex aspect-[1/1.5] min-h-0 flex-col overflow-hidden border border-[#241c16]/15 shadow-[0_12px_32px_-20px_rgba(36,28,22,0.5)]"
          style={{
            width: `${Math.round(foglioPx)}px`,
            maxWidth: "100%",
            perspective: "1800px",
          }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {/* Il contenuto occupa tutto il foglio senza modificarne il
              rapporto 1:1,5; il piè di pagina resta in fondo quando il
              testo è corto e scorre internamente quando è lungo. */}
          <div
            key={staticPage}
            className="relative flex min-h-0 flex-1 flex-col"
          >
            <NewspaperPage
              pageNumber={staticPage}
              articles={articles}
              editionDate={editionDate}
              editionNumber={editionNumber}
              onOpenArticle={onOpenArticle}
              onJumpToPage={setPage}
              onSignup={onSignup}
              onLogin={onLogin}
              memberName={memberName}
            />

            {/* Foglio che sfoglia */}
            {flip && (
              <div
                className="flip-leaf absolute inset-0"
                style={{
                  transformOrigin: flip.dir === "fwd" ? "left center" : "right center",
                  transform: `rotateY(${
                    flip.dir === "fwd"
                      ? flip.phase === "end"
                        ? -180
                        : 0
                      : flip.phase === "end"
                        ? 180
                        : 0
                  }deg)`,
                  transition:
                    flip.phase === "end"
                      ? `transform ${FLIP_MS}ms cubic-bezier(0.42, 0, 0.25, 1)`
                      : "none",
                }}
              >
                <div className="flip-face paper-texture absolute inset-0">
                  <div className="absolute inset-0 bg-gradient-to-r from-[#241c16]/12 via-transparent to-transparent" />
                  <NewspaperPage
                    pageNumber={flip.from}
                    articles={articles}
                    editionDate={editionDate}
                    editionNumber={editionNumber}
                    onOpenArticle={() => {}}
                    onJumpToPage={() => {}}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        </div>
        <button
          onClick={next}
          disabled={page === TOTAL || !!flip}
          className={frecciaLaterale}
          aria-label="Pagina successiva"
        >
          ›
        </button>
      </div>

      {/* Riga di progresso: resta sotto il foglio, come prima */}
      <div className="mt-4 w-full max-w-[860px] px-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-semibold text-[13px] tracking-[0.06em] uppercase">
            {currentLabel}
          </span>
          <span className="eyebrow text-[12.5px] text-[#44392f]">
            {staticPage} / {TOTAL}
          </span>
        </div>
        <div className="mt-2 h-[3px] overflow-hidden bg-[#241c16]/15">
          <div
            className="h-full bg-[#241c16] transition-all duration-300"
            style={{ width: `${Math.max(4, progress * 100)}%` }}
          />
        </div>
      </div>

      {/* Tasti di sfogliatura sotto il foglio: solo sotto i 1024px,
          dove i tasti laterali stringerebbero troppo il foglio. */}
      <div className="mt-3 flex w-full max-w-[860px] items-center justify-between px-2 lg:hidden">
        <button
          onClick={prev}
          disabled={page === 1 || !!flip}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#241c16]/50 text-2xl text-[#241c16] transition-all hover:bg-[#241c16] hover:text-[#faf5e8] disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#241c16]"
          aria-label="Pagina precedente"
        >
          ‹
        </button>
        <span className="eyebrow text-[12px] text-[#44392f]">Sfoglia le pagine</span>
        <button
          onClick={next}
          disabled={page === TOTAL || !!flip}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#241c16]/50 text-2xl text-[#241c16] transition-all hover:bg-[#241c16] hover:text-[#faf5e8] disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-[#241c16]"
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
              onClick={() => {
                if (flip) return;
                setPage(n);
              }}
              className={`shrink-0 border px-3 py-1.5 text-[12.5px] font-semibold tracking-[0.05em] uppercase transition-colors ${
                n === staticPage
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
