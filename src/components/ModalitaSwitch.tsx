"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Selettore sempre visibile: porta al Gazzettino o al Sito.
export default function ModalitaSwitch() {
  const path = usePathname() ?? "/";
  const nelSito = path !== "/" && !path.startsWith("/scarica") && !path.startsWith("/stampa") ? true : path === "/" ? false : true;
  const nelGiornale = !nelSito;

  const base =
    "flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase transition-colors";
  const attivo = "bg-[#241c16] text-[#faf5e8]";
  const inattivo = "text-[#241c16] hover:bg-[#241c16]/10";

  return (
    <div className="flex items-center border border-[#241c16]/40 bg-[#f2ead6]">
      <Link href="/#giornale" aria-current={nelGiornale ? "page" : undefined} className={`${base} ${nelGiornale ? attivo : inattivo}`}>
        📰 Gazzettino
      </Link>
      <span aria-hidden className="h-4 w-px bg-[#241c16]/25" />
      <Link href="/chi-siamo" aria-current={nelSito ? "page" : undefined} className={`${base} ${nelSito ? attivo : inattivo}`}>
        Sito
      </Link>
    </div>
  );
}
