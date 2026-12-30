"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import RedazioneLogin from "@/components/RedazioneLogin";

type FileCaricato = { nome: string; byte: number; data: string };

const peso = (byte: number) =>
  byte > 1024 * 1024
    ? `${(byte / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(byte / 1024))} KB`;

const quando = (iso: string) =>
  new Date(iso).toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function DepositoFile() {
  // null: verifica in corso; false: serve la password della Redazione
  const [accesso, setAccesso] = useState<boolean | null>(null);
  const [loginAperto, setLoginAperto] = useState(false);
  const [file, setFile] = useState<FileCaricato[]>([]);
  const [caricamento, setCaricamento] = useState(false);
  const [messaggio, setMessaggio] = useState("");
  const [errore, setErrore] = useState("");
  const [trascinando, setTrascinando] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const aggiorna = useCallback(async () => {
    try {
      const res = await fetch("/api/carica", { cache: "no-store" });
      if (res.status === 401) {
        setAccesso(false);
        setFile([]);
        return;
      }
      setAccesso(true);
      const dati = await res.json();
      if (res.ok) setFile(dati.file ?? []);
      else setErrore(dati.error ?? "Elenco non disponibile.");
    } catch {
      setAccesso(true);
      setErrore("Connessione non riuscita. Riprova.");
    }
  }, []);

  useEffect(() => {
    aggiorna();
  }, [aggiorna]);

  const invia = async (scelto: File | undefined) => {
    if (!scelto) return;
    setErrore("");
    setMessaggio("");
    setCaricamento(true);
    try {
      const modulo = new FormData();
      modulo.append("file", scelto);
      const res = await fetch("/api/carica", { method: "POST", body: modulo });
      if (res.status === 401) {
        setAccesso(false);
        return;
      }
      const dati = await res.json();
      if (!res.ok) {
        setErrore(dati.error ?? "Caricamento non riuscito.");
        return;
      }
      setMessaggio(
        `Caricato: ${dati.nome} (${peso(dati.byte)}). Ora puoi dirmi di lavorare su questo file.`
      );
      await aggiorna();
    } catch {
      setErrore("Connessione non riuscita. Riprova.");
    } finally {
      setCaricamento(false);
      if (input.current) input.current.value = "";
    }
  };

  const scarica = async (nome: string) => {
    try {
      const res = await fetch(`/api/carica?file=${encodeURIComponent(nome)}`);
      if (res.status === 401) {
        setAccesso(false);
        return;
      }
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      setErrore("Scaricamento non riuscito.");
    }
  };

  const elimina = async (nome: string) => {
    if (!window.confirm(`Eliminare ${nome}?`)) return;
    await fetch(`/api/carica?file=${encodeURIComponent(nome)}`, { method: "DELETE" });
    await aggiorna();
    setMessaggio("");
  };

  if (accesso === null) {
    return <p className="text-[14px] italic text-[#44392f]">Verifica dell&apos;accesso…</p>;
  }

  if (!accesso) {
    return (
      <div className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-3 py-3 text-[14px] leading-snug text-[#2f251e]">
        <p>
          <strong>Deposito riservato alla Redazione.</strong> Entra con la password per vedere,
          caricare o eliminare i file.
        </p>
        <button
          type="button"
          onClick={() => setLoginAperto(true)}
          className="mt-2 border border-[#241c16] px-3 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:bg-[#241c16] hover:text-[#faf5e8]"
        >
          Entra come Redazione
        </button>
        {loginAperto && (
          <RedazioneLogin
            onAutenticato={() => {
              setLoginAperto(false);
              setErrore("");
              aggiorna();
            }}
            onClose={() => setLoginAperto(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setTrascinando(true);
        }}
        onDragLeave={() => setTrascinando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setTrascinando(false);
          invia(e.dataTransfer.files[0]);
        }}
        className={`border-2 border-dashed px-4 py-8 text-center transition-colors ${
          trascinando ? "border-[#4a5f34] bg-[#4a5f34]/10" : "border-[#241c16]/40 bg-[#241c16]/[0.02]"
        }`}
      >
        <p className="headline text-[19px] font-semibold">
          {caricamento ? "Caricamento in corso…" : "Trascina qui un archivio"}
        </p>
        <p className="mt-1 text-[13px] leading-snug text-[#2f251e]">
          oppure scegli un file dal computer. Ammessi: ZIP, TXT, JSON, MD, SQL, CSV, PNG, JPG, PDF —
          fino a 80 MB.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={caricamento}
            className="bg-[#4a5f34] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c] disabled:opacity-60"
          >
            Scegli il file
          </button>
          <input
            ref={input}
            type="file"
            accept=".zip,.txt,.json,.md,.sql,.csv,.png,.jpg,.jpeg,.pdf"
            className="hidden"
            onChange={(e) => invia(e.target.files?.[0])}
          />
        </div>
      </div>

      {messaggio && (
        <p role="status" className="mt-3 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-3 py-2 text-[13px] text-[#3d4d2c]">
          {messaggio}
        </p>
      )}
      {errore && (
        <p role="alert" className="mt-3 border-l-2 border-[#a31621] bg-[#a31621]/5 px-3 py-2 text-[13px] text-[#a31621]">
          {errore}
        </p>
      )}

      <h2 className="headline mt-7 text-[20px] font-semibold">File nel deposito ({file.length})</h2>
      {file.length === 0 ? (
        <p className="mt-2 text-[14px] italic text-[#44392f]">
          Ancora nessun file caricato.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-[#241c16]/15 border-y border-[#241c16]/25">
          {file.map((f) => (
            <li key={f.nome} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-mono text-[12px] text-[#241c16]">{f.nome}</p>
                <p className="text-[13px] text-[#44392f]">
                  {peso(f.byte)} · caricato il {quando(f.data)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => scarica(f.nome)}
                  className="border border-[#241c16]/45 px-2.5 py-1 text-[12px] font-semibold tracking-[0.14em] uppercase hover:border-[#241c16]"
                >
                  Scarica
                </button>
                <button
                  type="button"
                  onClick={() => elimina(f.nome)}
                  className="px-2 py-1 text-[12px] font-semibold tracking-[0.14em] uppercase text-[#a31621] underline underline-offset-4"
                >
                  Elimina
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[13px] leading-snug text-[#44392f]">
          I file finiscono in <code className="bg-[#241c16]/10 px-1">uploads/</code> dentro il
          progetto, non su servizi esterni.
        </p>
        <button
          type="button"
          onClick={aggiorna}
          className="shrink-0 text-[12px] font-semibold tracking-[0.14em] uppercase text-[#44392f] underline underline-offset-4 hover:text-[#241c16]"
        >
          Aggiorna elenco
        </button>
      </div>
    </div>
  );
}
