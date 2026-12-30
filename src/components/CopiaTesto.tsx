"use client";

import { useRef, useState } from "react";

interface Props {
  testo: string;
  nomeFile: string;
}

// Copia affidabile: prova l'API moderna, poi il metodo classico con selezione.
export default function CopiaTesto({ testo, nomeFile }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [esito, setEsito] = useState("");

  const copia = async () => {
    setEsito("");
    try {
      await navigator.clipboard.writeText(testo);
      setEsito("Copiato negli appunti: incollalo in un file di testo.");
      return;
    } catch {
      /* prosegue con il metodo classico */
    }
    try {
      const el = area.current;
      if (el) {
        el.focus();
        el.select();
        el.setSelectionRange(0, testo.length);
        const ok = document.execCommand("copy");
        setEsito(
          ok
            ? "Copiato negli appunti: incollalo in un file di testo."
            : "Seleziona il testo qui sotto e premi Ctrl+C."
        );
        return;
      }
    } catch {
      /* ignore */
    }
    setEsito("Seleziona il testo qui sotto e premi Ctrl+C.");
  };

  const scarica = () => {
    try {
      const blob = new Blob([testo], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nomeFile;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setEsito("Download avviato. Se il browser lo blocca, usa il pulsante Copia.");
    } catch {
      setEsito("Download bloccato dal browser: usa il pulsante Copia.");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copia}
          className="bg-[#4a5f34] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c]"
        >
          Copia tutto
        </button>
        <button
          type="button"
          onClick={scarica}
          className="border border-[#241c16]/50 px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:border-[#241c16]"
        >
          Prova il download
        </button>
      </div>
      {esito && (
        <p role="status" className="mt-2 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-2 py-1.5 text-[12px] text-[#2f251e]">
          {esito}
        </p>
      )}
      <textarea
        ref={area}
        readOnly
        value={testo}
        rows={16}
        spellCheck={false}
        onFocus={(e) => e.currentTarget.select()}
        className="mt-3 w-full border border-[#241c16]/40 bg-white/70 p-2 font-mono text-[13px] leading-snug text-[#241c16]"
      />
    </div>
  );
}
