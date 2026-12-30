"use client";

import { useMemo, useState } from "react";
import JSZip from "jszip";
import type { FileBinario, FileSorgente } from "@/lib/sorgenti";

interface Props {
  file: FileSorgente[];
  immagini: FileBinario[];
  totale: number;
}

export default function ScaricaCodice({ file, immagini, totale }: Props) {
  const [stato, setStato] = useState<"idle" | "lavoro" | "fatto" | "errore">("idle");
  const [messaggio, setMessaggio] = useState("");
  const [filtro, setFiltro] = useState("");
  const [aperto, setAperto] = useState<string | null>(null);

  const elenco = useMemo(
    () => file.filter((f) => f.percorso.toLowerCase().includes(filtro.toLowerCase())),
    [file, filtro]
  );

  const scaricaZip = async () => {
    setStato("lavoro");
    setMessaggio("Sto preparando l'archivio nel browser…");
    try {
      const zip = new JSZip();
      for (const f of file) zip.file(f.percorso, f.contenuto);
      for (const img of immagini) zip.file(img.percorso, img.base64, { base64: true });

      zip.file(
        "LEGGIMI.txt",
        `VERSILIA WATT — CODICE SORGENTE
===============================

Questo archivio è stato costruito dal tuo browser, senza scaricare
nulla dal server. Contiene ${file.length} file di codice e ${immagini.length} immagini vettoriali.

CARTELLE
  src/app/          pagine e API
  src/components/   componenti (Book, NewspaperPage, ArticleLens, ZoomBar...)
  src/lib/          logica (pagineSito, redazione, types, pagineDb...)
  src/db/           schema e connessione database

COME CARICARLO SU GITHUB
1. Estrai l'archivio
2. Nel repository: Add file -> Upload files
3. Trascina le cartelle src e public, poi i file sciolti
4. Commit changes

VERIFICA
  src/components/ArticleLens.tsx      la lente di lettura
  src/components/RedazioneLogin.tsx   la password della redazione
  src/components/EditorPagine.tsx     l'editor delle pagine
  src/lib/redazione.ts                il meccanismo della password

PASSWORD REDAZIONE: versilia2026
(cambiabile con la variabile REDAZIONE_PASSWORD)

Le immagini grandi (copertina, foto del Comune) NON sono incluse:
si caricano a parte.
`
      );

      const blob = await zip.generateAsync({
        type: "blob",
        compression: "DEFLATE",
        compressionOptions: { level: 9 },
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "versilia-watt-codice.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      setStato("fatto");
      setMessaggio(
        `Fatto: versilia-watt-codice.zip (${Math.round(blob.size / 1024)} KB). Controlla la cartella Download.`
      );
    } catch (e) {
      setStato("errore");
      setMessaggio(
        `Non è stato possibile creare l'archivio: ${e instanceof Error ? e.message : "errore"}`
      );
    }
  };

  const copiaTutto = async (f: FileSorgente) => {
    try {
      await navigator.clipboard.writeText(f.contenuto);
      setMessaggio(`Copiato: ${f.percorso}`);
      setStato("fatto");
    } catch {
      setStato("errore");
      setMessaggio("Copia non riuscita: seleziona il testo qui sotto e premi Ctrl+C.");
    }
  };

  return (
    <div>
      <div className="border-2 border-[#241c16] p-4">
        <p className="headline text-[20px] font-semibold">Scarica il codice</p>
        <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">
          {file.length} file di codice ({Math.round(totale / 1024)} KB) + {immagini.length} immagini
          vettoriali. L&apos;archivio viene composto <strong>dal tuo browser</strong>: nessuna
          richiesta al server, nessun blocco.
        </p>
        <button
          type="button"
          onClick={scaricaZip}
          disabled={stato === "lavoro"}
          className="mt-3 w-full bg-[#4a5f34] px-4 py-3 text-[13px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c] disabled:opacity-60"
        >
          {stato === "lavoro" ? "Preparazione…" : "Crea e scarica versilia-watt-codice.zip"}
        </button>
        {messaggio && (
          <p
            className={`mt-2 border-l-2 px-2 py-1.5 text-[12px] ${
              stato === "errore"
                ? "border-[#a31621] bg-[#a31621]/5 text-[#a31621]"
                : "border-[#4a5f34] bg-[#4a5f34]/5 text-[#3d4d2c]"
            }`}
          >
            {messaggio}
          </p>
        )}
      </div>

      <div className="mt-5">
        <label className="block">
          <span className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
            Oppure copia un singolo file ({elenco.length} trovati)
          </span>
          <input
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="es. ArticleLens, redazione, types…"
            className="mt-1 w-full border border-[#241c16]/40 bg-white/70 px-3 py-2 text-[13px] outline-none focus:border-[#241c16]"
          />
        </label>

        <ul className="mt-2 max-h-[420px] divide-y divide-[#241c16]/15 overflow-y-auto border-y border-[#241c16]/25">
          {elenco.map((f) => (
            <li key={f.percorso} className="py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAperto(aperto === f.percorso ? null : f.percorso);
                    setMessaggio("");
                  }}
                  className="min-w-0 text-left"
                >
                  <span className="block truncate font-mono text-[11.5px] text-[#241c16]">
                    {f.percorso}
                  </span>
                  <span className="text-[12.5px] text-[#44392f]">
                    {Math.round(f.contenuto.length / 1024)} KB · tocca per vedere il testo
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => copiaTutto(f)}
                  className="shrink-0 border border-[#241c16]/45 px-2.5 py-1 text-[12px] font-semibold tracking-[0.14em] uppercase hover:border-[#241c16]"
                >
                  Copia
                </button>
              </div>
              {aperto === f.percorso && (
                <textarea
                  readOnly
                  value={f.contenuto}
                  rows={12}
                  spellCheck={false}
                  onFocus={(e) => e.currentTarget.select()}
                  className="mt-2 w-full border border-[#241c16]/30 bg-white p-2 font-mono text-[10.5px] leading-snug"
                />
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
