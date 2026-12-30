"use client";

import { useEffect, useState } from "react";
import type { SessionMember } from "@/lib/auth";

type Tab = "signup" | "login";

interface Props {
  initialTab: Tab;
  member: SessionMember | null;
  onAuthenticated: (member: SessionMember) => void;
  onLogout: () => void;
  onClose: () => void;
}

const FIELD =
  "mt-1 w-full border border-[#241c16]/40 bg-transparent px-3 py-2 text-[15px] outline-none placeholder:text-[#44392f]/55 focus:border-[#241c16]";
const LABEL = "text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]";

export default function AuthModal({ initialTab, member, onAuthenticated, onLogout, onClose }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/auth/${tab === "signup" ? "signup" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          tab === "signup" ? { name, email, password } : { email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Qualcosa non ha funzionato. Riprova.");
        return;
      }
      setDone(true);
      onAuthenticated(data);
    } catch {
      setError("Connessione non riuscita. Riprova tra poco.");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    onLogout();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#241c16]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-in paper-texture w-full max-w-md shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#241c16]/25 px-5 py-3">
          <p className="masthead text-[17px] text-[#241c16]">CER Camaiore</p>
          <button
            onClick={onClose}
            aria-label="Chiudi"
            className="flex h-8 w-8 items-center justify-center border border-[#241c16] bg-[#241c16] text-base text-[#faf5e8]"
          >
            ×
          </button>
        </div>

        {member ? (
          <div className="px-6 py-7 text-center">
            <p className="eyebrow text-[12.5px] text-[#44392f]">Sei già dei nostri</p>
            <p className="headline mt-2 text-2xl font-semibold">Ciao, {member.name}</p>
            <p className="mt-1 text-[14px] text-[#44392f]">{member.email}</p>
            <p className="mt-4 text-[13px] leading-relaxed text-[#2f251e] italic">
              Fai parte della comunità ecologica di Camaiore. Produci, condividi,
              risparmia.
            </p>
            <button
              onClick={logout}
              className="mt-5 w-full border border-[#241c16]/50 px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.07em] uppercase transition-colors hover:border-[#241c16]"
            >
              Esci dal profilo
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 border-b border-[#241c16]/25">
              {(
                [
                  ["signup", "Iscriviti"],
                  ["login", "Accedi"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    setTab(key);
                    setError("");
                  }}
                  className={`py-3 text-[13px] font-semibold tracking-[0.07em] uppercase transition-colors ${
                    tab === key
                      ? "bg-[#241c16] text-[#faf5e8]"
                      : "text-[#44392f] hover:bg-[#241c16]/5"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="space-y-3 px-6 py-5">
              <p className="text-[13px] leading-snug text-[#2f251e] italic">
                {tab === "signup"
                  ? "Diventa socio: ricevi il bollettino del sole e partecipa alle assemblee della comunità energetica."
                  : "Entra nel tuo profilo per gestire segnalibri e commenti come socio della comunità."}
              </p>

              {tab === "signup" && (
                <label className="block">
                  <span className={LABEL}>Nome e cognome</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    placeholder="Marta Lenzi"
                    className={FIELD}
                  />
                </label>
              )}

              <label className="block">
                <span className={LABEL}>Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="nome@esempio.it"
                  className={FIELD}
                />
              </label>

              <label className="block">
                <span className={LABEL}>Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={tab === "signup" ? 8 : 1}
                  autoComplete={tab === "signup" ? "new-password" : "current-password"}
                  placeholder={tab === "signup" ? "Almeno 8 caratteri" : "La tua password"}
                  className={FIELD}
                />
              </label>

              {error && (
                <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">
                  {error}
                </p>
              )}
              {done && (
                <p className="border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-2 py-1.5 text-[13px] text-[#3d4d2c]">
                  Iscrizione completata: benvenuto nella comunità.
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full bg-[#4a5f34] px-4 py-3 text-[13px] font-semibold tracking-[0.07em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c] disabled:opacity-50"
              >
                {busy
                  ? "Attendi..."
                  : tab === "signup"
                    ? "Iscriviti alla comunità"
                    : "Accedi"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTab(tab === "signup" ? "login" : "signup");
                  setError("");
                }}
                className="block w-full text-center text-[13px] tracking-[0.08em] text-[#44392f] underline underline-offset-4 hover:text-[#241c16]"
              >
                {tab === "signup"
                  ? "Hai già un account? Accedi"
                  : "Non sei ancora socio? Iscriviti"}
              </button>

              <p className="pt-1 text-center text-[12.5px] leading-snug text-[#44392f]/80">
                Dati usati solo per la comunità energetica. Nessuna cessione a terzi.
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
