"use client";

import { useEffect, useRef, useState } from "react";
import type { Article } from "@/lib/types";
import { readingTime } from "@/lib/types";

interface Props {
  articles: Article[];
  enabled: boolean;
  onOpen: (a: Article) => void;
}

const LARGHEZZA = 460;
const MARGINE = 16;

type Stato = { id: number; x: number; y: number } | null;

// Lente di lettura: segue il mouse, riconosce l'articolo sotto il puntatore
// (grazie all'attributo data-articolo) e ne mostra il testo a dimensione
// leggibile. Gestisce da sola i propri eventi, così il libro non si ridisegna.
export default function ArticleLens({ articles, enabled, onOpen }: Props) {
  const [stato, setStato] = useState<Stato>(null);
  const raf = useRef<number | null>(null);
  const ultimo = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (!enabled) {
      setStato(null);
      return;
    }

    // La lente serve solo dove c'è un mouse.
    const conMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!conMouse) return;

    const aggiorna = () => {
      raf.current = null;
      const sotto = document.elementFromPoint(ultimo.current.x, ultimo.current.y);
      const nodo = sotto?.closest("[data-articolo]") as HTMLElement | null;
      const id = nodo ? Number(nodo.getAttribute("data-articolo")) : null;
      if (!id) {
        setStato(null);
        return;
      }
      setStato((prev) => {
        if (prev && prev.id === id) return prev;
        return { id, x: ultimo.current.x, y: ultimo.current.y };
      });
    };

    const onMove = (event: MouseEvent) => {
      ultimo.current = { x: event.clientX, y: event.clientY };
      if (raf.current === null) raf.current = window.requestAnimationFrame(aggiorna);
    };

    // Chiusura ritardata: dà il tempo di spostare il mouse sulla scheda.
    let uscita: ReturnType<typeof setTimeout> | null = null;
    const onLeave = () => {
      if (uscita) clearTimeout(uscita);
      uscita = setTimeout(() => setStato(null), 400);
    };
    const onEntraInScheda = () => {
      if (uscita) clearTimeout(uscita);
    };
    window.addEventListener("vw-lente-entra", onEntraInScheda);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseleave", onLeave);
    window.addEventListener("scroll", onLeave, { passive: true });

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("vw-lente-entra", onEntraInScheda);
      if (uscita) clearTimeout(uscita);
      window.removeEventListener("scroll", onLeave);
      if (raf.current !== null) window.cancelAnimationFrame(raf.current);
    };
  }, [enabled]);

  const articolo = stato ? articles.find((a) => a.id === stato.id) : undefined;
  if (!stato || !articolo) return null;

  const winW = window.innerWidth;
  const winH = window.innerHeight;
  const larghezza = Math.min(LARGHEZZA, winW - MARGINE * 2);
  const altezza = Math.min(430, winH - MARGINE * 2);

  // A destra del puntatore se c'è spazio, altrimenti a sinistra; mai fuori schermo.
  const spazioDestra = winW - stato.x;
  const left =
    spazioDestra > larghezza + MARGINE * 2
      ? stato.x + MARGINE
      : Math.max(MARGINE, Math.min(stato.x - larghezza - MARGINE, winW - larghezza - MARGINE));
  const top = Math.max(MARGINE, Math.min(stato.y - altezza / 2, winH - altezza - MARGINE));

  const paragrafi = articolo.content.split(/\n\s*\n/).filter(Boolean);

  return (
    <div
      style={{ left, top, width: larghezza, maxHeight: altezza }}
      onMouseEnter={() => window.dispatchEvent(new Event("vw-lente-entra"))}
      onClick={() => { setStato(null); onOpen(articolo); }}
      className="pointer-events-auto fixed z-[90] flex cursor-pointer flex-col overflow-hidden border-2 border-[#241c16] bg-[#faf5e8] shadow-[0_26px_60px_rgba(20,15,10,0.45)]"
    >
      <div className="border-b border-[#241c16]/25 px-4 pt-3 pb-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="eyebrow text-[12px] text-[#4a5f34]">
            {articolo.category} · pagina {articolo.pageNumber}
          </span>
          <span className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
            Anteprima ingrandita
          </span>
        </div>
        <h3 className="headline mt-1 text-[22px] leading-[1.12] font-semibold">{articolo.title}</h3>
        {articolo.subtitle ? (
          <p className="mt-1 text-[14px] leading-snug italic text-[#2f251e]">{articolo.subtitle}</p>
        ) : null}
        <p className="mt-1.5 text-[12.5px] uppercase tracking-[0.14em] text-[#44392f]">
          {articolo.author} · {readingTime(articolo.content)}′ di lettura
        </p>
      </div>

      <div className="overflow-hidden px-4 py-3 text-[15.5px] leading-[1.65] text-[#241c16]">
        {paragrafi.slice(0, 3).map((p, i) => (
          <p key={i} className={i > 0 ? "mt-2" : ""}>
            {p.length > 430 ? `${p.slice(0, 430)}…` : p}
          </p>
        ))}
        <p className="mt-2 text-[12px] italic text-[#44392f]">
          Clicca l&apos;articolo per il testo completo.
        </p>
      </div>

      <div className="mt-auto px-3 pb-3">
        <span className="flex w-full items-center justify-between gap-2 bg-[#4a5f34] px-3 py-2.5 text-[13px] font-semibold tracking-[0.14em] uppercase text-[#faf5e8]">
          Apri l&apos;articolo completo
          <span aria-hidden className="text-[14px]">→</span>
        </span>
        <p className="mt-1 text-center text-[12.5px] text-[#44392f] italic">
          clicca in un punto qualsiasi di questa scheda
        </p>
      </div>
    </div>
  );
}
