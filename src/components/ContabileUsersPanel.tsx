"use client";

import { useCallback, useEffect, useState } from "react";
import { USER_ROLE_LABELS, type ContabileUser } from "@/lib/contabile";

export default function ContabileUsersPanel() {
  const [users, setUsers] = useState<ContabileUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "operator">("operator");
  const [creating, setCreating] = useState(false);

  // Gli account arrivano dal server: lo stato si aggiorna solo nella risposta.
  const load = useCallback(() => {
    let annullato = false;
    fetch("/api/contabile/users", { cache: "no-store" })
      .then(async (res) => {
        const dati = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(dati.error || "Impossibile caricare gli account.");
        if (annullato) return;
        setUsers(dati);
        setError("");
        setLoading(false);
      })
      .catch((e) => {
        if (annullato) return;
        setError(e instanceof Error ? e.message : "Impossibile caricare gli account.");
        setLoading(false);
      });
    return () => {
      annullato = true;
    };
  }, []);

  useEffect(() => load(), [load]);

  const crea = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setMsg("");
    setError("");
    try {
      const res = await fetch("/api/contabile/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, displayName, password, role }),
      });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Creazione non riuscita.");
      setUsers((cur) => [...cur, dati].sort((a, b) => a.username.localeCompare(b.username)));
      setUsername("");
      setDisplayName("");
      setPassword("");
      setMsg(`Account "${dati.username}" creato. Comunica username e password in messaggi separati e chiedi di cambiarla al primo accesso.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Creazione non riuscita.");
    } finally {
      setCreating(false);
    }
  };

  const modifica = async (u: ContabileUser, patch: Partial<ContabileUser> & { password?: string }) => {
    setError("");
    setMsg("");
    try {
      const res = await fetch(`/api/contabile/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: patch.displayName ?? u.displayName, role: patch.role ?? u.role, active: patch.active ?? u.active, password: patch.password ?? "" }),
      });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Modifica non riuscita.");
      setUsers((cur) => cur.map((x) => (x.id === u.id ? dati : x)));
      setMsg("Account aggiornato.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Modifica non riuscita.");
    }
  };

  const elimina = async (u: ContabileUser) => {
    if (!window.confirm(`Eliminare l'account ${u.displayName} (@${u.username})? Soci e riparti restano.`)) return;
    try {
      const res = await fetch(`/api/contabile/users/${u.id}`, { method: "DELETE" });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Eliminazione non riuscita.");
      setUsers((cur) => cur.filter((x) => x.id !== u.id));
      setMsg("Account eliminato.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eliminazione non riuscita.");
    }
  };

  const inputClass = "mt-1 w-full border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-[#241c16]";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="headline text-base font-semibold uppercase tracking-[0.08em]">Contabile · Accessi (cassaforte)</h3>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[#44392f]">
            Qui la Redazione crea gli account dei contabili: nome utente + password per entrare in <strong>/contabile</strong>.
            Quando una persona lascia l&apos;associazione, <strong>disattiva</strong> l&apos;account invece di eliminarlo: i suoi riparti restano nello storico.
            La password si comunica in un messaggio separato dal nome utente.
          </p>
        </div>
        <a
          href="/contabile"
          target="_blank"
          rel="noreferrer"
          className="shrink-0 border border-[#241c16] bg-[#241c16] px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#faf5e8]"
        >
          Apri il Contabile ↗
        </a>
      </div>

      {error && <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">{error}</p>}
      {msg && <p role="status" className="border-l-2 border-[#4a5f34] bg-[#eef3e6] px-2 py-1.5 text-[13px]">{msg}</p>}

      <form onSubmit={crea} className="border border-[#241c16]/30 bg-[#faf5e8] p-4">
        <h4 className="eyebrow text-[12.5px] text-[#4a5f34]">Nuovo account contabile</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Nome utente *</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="es. marco.contabile" className={inputClass} />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Nome della persona *</span>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required placeholder="Marco Rossi" className={inputClass} />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Password *</span>
            <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="min. 10 caratteri" className={inputClass} />
          </label>
          <label className="block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Ruolo</span>
            <select value={role} onChange={(e) => setRole(e.target.value as "admin" | "operator")} className={inputClass}>
              <option value="operator">Operatore (contabile)</option>
              <option value="admin">Amministratore</option>
            </select>
          </label>
        </div>
        <button type="submit" disabled={creating} className="mt-3 bg-[#241c16] px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#faf5e8] disabled:opacity-50">
          {creating ? "Creazione…" : "Crea account"}
        </button>
      </form>

      {loading ? (
        <p className="text-sm italic text-[#44392f]">Caricamento account…</p>
      ) : users.length === 0 ? (
        <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
          Nessun account contabile ancora: crea il primo qui sopra, poi il contabile potrà entrare in /contabile.
        </p>
      ) : (
        <div className="overflow-x-auto border border-[#241c16]/30 bg-white">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#241c16]/30 bg-[#f2ead6] text-[13px] uppercase tracking-wide text-[#44392f]">
                <th className="px-4 py-2.5 font-semibold">Persona</th>
                <th className="px-4 py-2.5 font-semibold">Ruolo</th>
                <th className="px-4 py-2.5 font-semibold">Stato</th>
                <th className="px-4 py-2.5 text-right font-semibold">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-[#241c16]/10">
                  <td className="px-4 py-3">
                    <p className="font-medium">{u.displayName}</p>
                    <p className="text-[13px] text-[#44392f]">@{u.username}</p>
                  </td>
                  <td className="px-4 py-3">{USER_ROLE_LABELS[u.role]}</td>
                  <td className="px-4 py-3">{u.active ? "Attivo" : "Disattivato"}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => modifica(u, { active: !u.active })} className="mr-2 border border-[#241c16]/40 px-2 py-1 text-[12.5px] font-semibold uppercase">
                      {u.active ? "Disattiva" : "Riattiva"}
                    </button>
                    <button
                      onClick={() => {
                        const nuova = window.prompt(`Nuova password per ${u.displayName} (min. 10 caratteri, lettera + numero):`);
                        if (nuova) void modifica(u, { password: nuova });
                      }}
                      className="mr-2 border border-[#241c16]/40 px-2 py-1 text-[12.5px] font-semibold uppercase"
                    >
                      Reimposta password
                    </button>
                    <button onClick={() => elimina(u)} className="border border-[#a31621]/50 px-2 py-1 text-[12.5px] font-semibold uppercase text-[#a31621]">
                      Elimina
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
