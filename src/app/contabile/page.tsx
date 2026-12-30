"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ContabileLogin from "@/components/ContabileLogin";
import ContabileDashboard from "@/components/ContabileDashboard";

type User = { id: string; username: string; displayName: string; role: "admin" | "operator" };

export default function ContabilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [viaRedazione, setViaRedazione] = useState(false);
  const [loading, setLoading] = useState(true);
  const [chiediLogin, setChiediLogin] = useState(false);

  // Carica la sessione dal server: lo stato si aggiorna nella risposta,
  // mai in modo sincrono dentro l'effect.
  const load = useCallback(() => {
    let annullato = false;
    fetch("/api/contabile/auth/me", { cache: "no-store" })
      .then((res) => res.json().catch(() => ({})))
      .then((dati) => {
        if (annullato) return;
        setUser(dati.user ?? null);
        setViaRedazione(Boolean(dati.viaRedazione));
        setChiediLogin(!dati.user);
        setLoading(false);
      })
      .catch(() => {
        if (annullato) return;
        setUser(null);
        setChiediLogin(true);
        setLoading(false);
      });
    return () => {
      annullato = true;
    };
  }, []);

  useEffect(() => load(), [load]);

  const logout = async () => {
    await fetch("/api/contabile/auth/logout", { method: "POST" }).catch(() => null);
    setUser(null);
    setViaRedazione(false);
    setChiediLogin(true);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ece4d0] px-4">
        <p className="paper-texture p-8 text-sm italic text-[#44392f]">Apertura del Contabile…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#ece4d0]">
        <div className="mx-auto max-w-[560px] px-4 py-10 text-center">
          <p className="masthead text-[28px] text-[#241c16]">Contabile</p>
          <p className="mt-2 text-sm italic text-[#44392f]">
            Area riservata ai contabili della CER Camaiore: riparti GSE, archivio soci e bonifici.
          </p>
          <div className="paper-texture mt-6 p-5 text-left">
            <p className="text-sm leading-relaxed text-[#2f251e]">
              Per entrare ti serve l&apos;account creato dalla Redazione. Se sei il capo redattore,
              entra prima in Redazione dal gazzettino: il Contabile si apre senza un secondo login.
            </p>
            <button
              onClick={() => setChiediLogin(true)}
              className="mt-4 w-full bg-[#4a5f34] px-4 py-3 text-[13px] font-semibold uppercase tracking-[0.07em] text-[#faf5e8]"
            >
              Entra con il tuo account
            </button>
            <Link href="/" className="mt-2 block w-full border border-[#241c16]/40 px-4 py-3 text-center text-[13px] font-semibold uppercase tracking-[0.07em]">
              ← Torna al gazzettino
            </Link>
          </div>
        </div>
        {chiediLogin && (
          <ContabileLogin
            onAutenticato={() => {
              setChiediLogin(false);
              void load();
            }}
            onClose={() => setChiediLogin(false)}
          />
        )}
      </div>
    );
  }

  return <ContabileDashboard user={user} viaRedazione={viaRedazione} onLogout={logout} />;
}
