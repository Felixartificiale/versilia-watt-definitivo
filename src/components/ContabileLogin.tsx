"use client";

import { useEffect, useState } from "react";

interface Props {
  onAutenticato: () => void;
  onClose?: () => void;
}

export default function ContabileLogin({ onAutenticato, onClose }: Props) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const entra = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrore("");
    try {
      const res = await fetch("/api/contabile/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const dati = await res.json().catch(() => ({}));
        setErrore(dati.error ?? "Nome utente o password non corretti.");
        return;
      }
      setPassword("");
      onAutenticato();
    } catch {
      setErrore("Connessione non riuscita. Riprova.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[115] flex items-center justify-center bg-[#241c16]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-in paper-texture w-full max-w-sm shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#241c16]/25 px-5 py-3">
          <p className="masthead text-[16px] text-[#241c16]">Contabile</p>
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Chiudi"
              className="flex h-8 w-8 items-center justify-center border border-[#241c16] bg-[#241c16] text-base text-[#faf5e8]"
            >
              ×
            </button>
          )}
        </div>

        <form onSubmit={entra} className="px-5 py-6">
          <p className="text-[13.5px] leading-snug text-[#2f251e] italic">
            Area riservata ai contabili della CER: soci, riparti GSE e bonifici.
            Gli account si creano dalla Redazione.
          </p>
          <label className="mt-4 block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">
              Nome utente
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              required
              autoComplete="username"
              className="mt-1 w-full border border-[#241c16]/40 bg-transparent px-3 py-2 text-[15px] outline-none focus:border-[#241c16]"
            />
          </label>
          <label className="mt-3 block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">
              Password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="mt-1 w-full border border-[#241c16]/40 bg-transparent px-3 py-2 text-[15px] outline-none focus:border-[#241c16]"
            />
          </label>

          {errore && (
            <p role="alert" className="mt-3 border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">
              {errore}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-4 w-full bg-[#4a5f34] px-4 py-3 text-[13px] font-semibold tracking-[0.07em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c] disabled:opacity-50"
          >
            {busy ? "Verifica…" : "Entra nel Contabile"}
          </button>
          <p className="mt-3 text-center text-[13px] text-[#44392f]">
            Password dimenticata? Chiedi alla Redazione di impostarne una nuova.
          </p>
        </form>
      </div>
    </div>
  );
}
