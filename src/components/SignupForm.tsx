"use client";

import Link from "next/link";
import { useState } from "react";

const FIELD =
  "mt-1 w-full border border-[#241c16]/40 bg-transparent px-3 py-2 text-[15px] outline-none placeholder:text-[#44392f]/55 focus:border-[#241c16]";
const LABEL = "text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]";

export default function SignupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Iscrizione non riuscita. Riprova.");
        return;
      }
      setDone(true);
    } catch {
      setError("Connessione non riuscita. Riprova tra poco.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="border border-[#241c16]/40 p-6">
        <p className="headline text-2xl font-semibold">Iscrizione completata</p>
        <p className="mt-2 text-[15px] leading-relaxed text-[#2f251e]">
          Benvenuto nella Comunità Ecologica di Camaiore, {name.split(" ")[0]}.
          Riceverai il bollettino del sole e potrai partecipare alle assemblee.
        </p>
        <p className="mt-2 text-[14px] text-[#44392f] italic">
          Il prossimo passo è portare una bolletta allo sportello: verificheremo
          insieme la tua utenza e l&apos;eventuale impianto.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/"
            className="bg-[#4a5f34] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#faf5e8] hover:bg-[#3d4d2c]"
          >
            Torna al gazzettino
          </Link>
          <Link
            href="/attivita"
            className="border border-[#241c16]/50 px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.07em] uppercase hover:border-[#241c16]"
          >
            Scopri le attività
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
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
          minLength={8}
          autoComplete="new-password"
          placeholder="Almeno 8 caratteri"
          className={FIELD}
        />
      </label>

      {error && (
        <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="w-full bg-[#4a5f34] px-4 py-3 text-[13px] font-semibold tracking-[0.07em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c] disabled:opacity-50"
      >
        {busy ? "Attendi..." : "Area riservata"}
      </button>
      <p className="text-[13px] leading-snug text-[#44392f]">
        Iscrizione gratuita: non c&apos;è alcun costo annuale. Dati usati solo
        per la comunità, nessuna cessione a terzi.
      </p>
    </form>
  );
}
