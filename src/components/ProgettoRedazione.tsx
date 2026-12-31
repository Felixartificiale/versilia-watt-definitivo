"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { FileBinario, FileSorgente } from "@/lib/sorgenti";
import ScaricaCodice from "./ScaricaCodice";

type DatiProgetto = {
  file: FileSorgente[];
  immagini: FileBinario[];
  totale: number;
};

export default function ProgettoRedazione() {
  const [dati, setDati] = useState<DatiProgetto | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [tentativo, setTentativo] = useState(0);

  useEffect(() => {
    let attivo = true;

    fetch("/api/progetto", { cache: "no-store" })
      .then(async (res) => {
        const corpo = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(corpo?.error || "Impossibile caricare il progetto.");
        }
        if (attivo) setDati(corpo as DatiProgetto);
      })
      .catch((e) => {
        if (attivo) {
          setErrore(e instanceof Error ? e.message : "Impossibile caricare il progetto.");
        }
      });

    return () => {
      attivo = false;
    };
  }, [tentativo]);

  return (
    <div className="mx-auto max-w-[1000px] space-y-5">
      <div className="border border-[#241c16]/40 bg-[#faf5e8] p-4 sm:p-5">
        <p className="eyebrow text-[12.5px] text-[#4a5f34]">Archivio della redazione</p>
        <h3 className="headline mt-2 text-[24px] leading-tight font-semibold text-[#241c16]">
          Portati via il progetto
        </h3>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-[#2f251e]">
          Il progetto originale è conservato qui, senza essere cancellato. Puoi costruire
          l&apos;archivio direttamente nel browser o aprire la pagina originale.
        </p>
        <Link
          href="/codice"
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block border border-[#241c16]/50 px-3 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] transition-colors hover:border-[#241c16] hover:bg-[#241c16] hover:text-[#faf5e8]"
        >
          Apri la pagina originale · /codice
        </Link>
      </div>

      {errore ? (
        <div className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-3 py-3 text-[13px] text-[#a31621]">
          <p>{errore}</p>
          <button
            type="button"
            onClick={() => {
              setErrore(null);
              setTentativo((n) => n + 1);
            }}
            className="mt-2 font-semibold uppercase underline underline-offset-4"
          >
            Riprova
          </button>
        </div>
      ) : dati ? (
        <ScaricaCodice file={dati.file} immagini={dati.immagini} totale={dati.totale} />
      ) : (
        <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
          Caricamento del progetto…
        </p>
      )}
    </div>
  );
}
