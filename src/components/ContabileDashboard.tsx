"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  formatCurrency,
  formatIban,
  ROLE_LABELS,
  type ContabileDistribution,
  type ContabileMember,
} from "@/lib/contabile";
import ContabileMemberModal from "./ContabileMemberModal";
import ContabileNewDistribution from "./ContabileNewDistribution";
import ContabileHistory from "./ContabileHistory";

interface Props {
  user: { id: string; username: string; displayName: string; role: "admin" | "operator" };
  viaRedazione: boolean;
  onLogout: () => void;
}

type Tab = "overview" | "new" | "members" | "history" | "password";

export default function ContabileDashboard({ user, viaRedazione, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>("overview");
  const [members, setMembers] = useState<ContabileMember[]>([]);
  const [distributions, setDistributions] = useState<ContabileDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContabileMember | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [query, setQuery] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");

  const puoDatiSensibili = viaRedazione || user.role === "admin";

  const notify = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);

  // I dati arrivano dal server: lo stato si aggiorna solo nella risposta.
  const loadData = useCallback(() => {
    let annullato = false;
    Promise.all([
      fetch("/api/contabile/members", { cache: "no-store" }),
      fetch("/api/contabile/distributions", { cache: "no-store" }),
    ])
      .then(async ([mRes, dRes]) => {
        const [mData, dData] = await Promise.all([
          mRes.json().catch(() => ({})),
          dRes.json().catch(() => ({})),
        ]);
        if (!mRes.ok) throw new Error(mData.error || "Errore nel caricamento dei soci.");
        if (!dRes.ok) throw new Error(dData.error || "Errore nel caricamento dei riparti.");
        if (annullato) return;
        setMembers(mData);
        setDistributions(dData);
        setLoadError("");
        setLoading(false);
      })
      .catch((e) => {
        if (annullato) return;
        setLoadError(
          e instanceof Error ? e.message : "Impossibile caricare i dati del Contabile.",
        );
        setLoading(false);
      });
    return () => {
      annullato = true;
    };
  }, []);

  useEffect(() => loadData(), [loadData]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const attivi = useMemo(() => members.filter((m) => m.active).length, [members]);
  const senzaIban = useMemo(() => members.filter((m) => m.active && !m.iban).length, [members]);
  const totaleDistribuito = useMemo(
    () => distributions.reduce((s, d) => s + Number(d.netAmount || 0), 0),
    [distributions],
  );

  const filtrati = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.pod ?? "").toLowerCase().includes(q) ||
        (m.email ?? "").toLowerCase().includes(q) ||
        (m.codiceFiscale ?? "").toLowerCase().includes(q),
    );
  }, [members, query]);

  const openNew = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = (m: ContabileMember) => {
    setEditing(m);
    setModalOpen(true);
  };

  const handleSaved = (saved: ContabileMember) => {
    setMembers((cur) => {
      const exists = cur.some((x) => x.id === saved.id);
      const next = exists ? cur.map((x) => (x.id === saved.id ? saved : x)) : [...cur, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name, "it"));
    });
    setModalOpen(false);
    notify(editing ? "Dati del socio aggiornati." : "Nuovo socio aggiunto.");
  };

  const deleteMember = async (m: ContabileMember) => {
    if (!window.confirm(`Eliminare ${m.name} dall'archivio? I riparti già salvati conserveranno comunque nome e importi storici.`)) return;
    try {
      const res = await fetch(`/api/contabile/members/${m.id}`, { method: "DELETE" });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Eliminazione non riuscita.");
      setMembers((cur) => cur.filter((x) => x.id !== m.id));
      notify("Socio eliminato dall'archivio.");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Eliminazione non riuscita.", "error");
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg("");
    if (newPassword !== confirmPassword) {
      setPasswordMsg("Le due nuove password non coincidono.");
      return;
    }
    try {
      const res = await fetch("/api/contabile/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Aggiornamento non riuscito.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notify("Password aggiornata correttamente.");
    } catch (e) {
      setPasswordMsg(e instanceof Error ? e.message : "Aggiornamento non riuscito.");
    }
  };

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "overview", label: "Panoramica" },
    { id: "new", label: "Nuovo riparto" },
    { id: "members", label: "Soci" },
    { id: "history", label: "Storico" },
    { id: "password", label: "La tua password" },
  ];

  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <header className="border-b border-[#241c16] bg-[#f2ead6]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="eyebrow text-[12.5px] text-[#4a5f34]">Contabile · CER Camaiore</p>
            <h1 className="masthead text-[22px] text-[#241c16]">Riparti GSE e bonifici</h1>
            <p className="text-[12px] text-[#44392f]">
              {user.displayName} · @{user.username} · {user.role === "admin" ? "Amministratore" : "Operatore"}
              {viaRedazione ? " · accesso via Redazione" : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/" className="border border-[#241c16]/40 px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em]">
              ← Gazzettino
            </Link>
            <Link href="/chi-siamo" className="border border-[#241c16]/40 px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em]">
              Sito
            </Link>
            {!viaRedazione && (
              <button onClick={onLogout} className="border border-[#241c16] bg-[#241c16] px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#faf5e8]">
                Esci
              </button>
            )}
          </div>
        </div>
        <nav className="border-t border-[#241c16]/20 bg-[#faf5e8]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap gap-1 px-4 py-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`border px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] ${
                  tab === t.id ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]" : "border-[#241c16]/40 hover:border-[#241c16]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-6">
        {toast && (
          <p role="status" className={`mb-4 border-l-2 px-3 py-2 text-sm ${toast.type === "error" ? "border-[#a31621] bg-[#a31621]/5 text-[#a31621]" : "border-[#4a5f34] bg-[#eef3e6] text-[#241c16]"}`}>
            {toast.message}
          </p>
        )}

        {loading ? (
          <p className="paper-texture p-8 text-center text-sm italic text-[#44392f]">Caricamento del Contabile…</p>
        ) : loadError ? (
          <div className="paper-texture p-8 text-center">
            <p className="text-sm text-[#a31621]">{loadError}</p>
            <button
              onClick={() => {
                setLoading(true);
                loadData();
              }}
              className="mt-3 border border-[#241c16] px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.14em]">
              Riprova
            </button>
          </div>
        ) : tab === "overview" ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="paper-texture p-4">
                <p className="eyebrow text-[12.5px] text-[#4a5f34]">Soci attivi</p>
                <p className="headline mt-1 text-3xl font-semibold">{attivi}</p>
                <p className="text-[12px] text-[#44392f]">su {members.length} in archivio</p>
              </div>
              <div className="paper-texture p-4">
                <p className="eyebrow text-[12.5px] text-[#4a5f34]">Riparti salvati</p>
                <p className="headline mt-1 text-3xl font-semibold">{distributions.length}</p>
                <p className="text-[12px] text-[#44392f]">nello storico</p>
              </div>
              <div className="paper-texture p-4">
                <p className="eyebrow text-[12.5px] text-[#4a5f34]">Totale distribuito</p>
                <p className="headline mt-1 text-3xl font-semibold">{formatCurrency(totaleDistribuito)}</p>
                <p className="text-[12px] text-[#44392f]">al netto degli accantonamenti</p>
              </div>
              <div className="paper-texture p-4">
                <p className="eyebrow text-[12.5px] text-[#4a5f34]">Senza IBAN</p>
                <p className="headline mt-1 text-3xl font-semibold">{senzaIban}</p>
                <p className="text-[12px] text-[#44392f]">da completare per i bonifici</p>
              </div>
            </div>
            {senzaIban > 0 && (
              <p className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-3 py-2 text-sm">
                {senzaIban} soci attivi non hanno l&apos;IBAN: i bonifici non possono partire finché la Redazione non li completa nella cassaforte.
              </p>
            )}
            <div className="paper-texture p-5">
              <h2 className="headline text-base font-semibold uppercase tracking-[0.08em]">Come funziona</h2>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-[#2f251e]">
                <li>La Redazione completa l&apos;archivio soci con IBAN e codice fiscale.</li>
                <li>Il contabile crea il riparto con l&apos;importo GSE e il criterio scelto.</li>
                <li>Scarica il CSV dei bonifici dallo storico e paga dalla banca.</li>
                <li>Ogni mese la Redazione scarica il backup completo del Contabile.</li>
              </ol>
            </div>
          </div>
        ) : tab === "new" ? (
          <div className="paper-texture p-5">
            <ContabileNewDistribution
              members={members}
              onSaved={(d) => {
                setDistributions((cur) => [d, ...cur]);
                setTab("history");
              }}
              onNotify={notify}
            />
          </div>
        ) : tab === "members" ? (
          <div className="paper-texture p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="headline text-base font-semibold uppercase tracking-[0.08em]">Archivio soci ({members.length})</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cerca nome, POD, email, CF…"
                  className="border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    loadData();
                  }}
                  className="border border-[#241c16]/40 px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em]"
                >
                  Aggiorna
                </button>
                <button onClick={openNew} className="border border-[#3f5a2c] bg-[#4c6b36] px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-white">
                  + Nuovo socio
                </button>
              </div>
            </div>
            {!puoDatiSensibili && (
              <p className="mt-3 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-3 py-2 text-[12px] text-[#2f251e]">
                Accesso Operatore: puoi consultare l&apos;archivio, aggiornare i kWh e calcolare i riparti. Modifiche a IBAN/codice fiscale ed eliminazioni sono riservate alla Redazione (o a un amministratore); tutte le operazioni vengono tracciate nel registro per il Consiglio.
              </p>
            )}
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#241c16]/30 text-[13px] uppercase tracking-wide text-[#44392f]">
                    <th className="py-2 pr-3 font-semibold">Socio</th>
                    <th className="py-2 pr-3 font-semibold">Tipologia</th>
                    <th className="py-2 pr-3 font-semibold">POD</th>
                    <th className="py-2 pr-3 font-semibold">IBAN</th>
                    <th className="py-2 pr-3 font-semibold">Cod. fiscale</th>
                    <th className="py-2 pr-3 font-semibold">kWh</th>
                    <th className="py-2 pr-3 font-semibold">Stato</th>
                    <th className="py-2 text-right font-semibold">Azioni</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrati.map((m) => (
                    <tr key={m.id} className="border-b border-[#241c16]/10 hover:bg-white">
                      <td className="py-2.5 pr-3">
                        <p className="font-medium">{m.name}</p>
                        <p className="text-[13px] text-[#44392f]">{m.email ?? ""}</p>
                      </td>
                      <td className="py-2.5 pr-3">{ROLE_LABELS[m.role]}</td>
                      <td className="py-2.5 pr-3 text-[12px]">{m.pod ?? "—"}</td>
                      <td className="py-2.5 pr-3 text-[12px]">{formatIban(m.iban)}</td>
                      <td className="py-2.5 pr-3 text-[12px]">{m.codiceFiscale ?? "—"}</td>
                      <td className="py-2.5 pr-3">{m.sharedEnergyKwh}</td>
                      <td className="py-2.5 pr-3">{m.active ? "Attivo" : "Non attivo"}</td>
                      <td className="py-2.5 text-right">
                        <button onClick={() => openEdit(m)} className="mr-2 border border-[#241c16]/40 px-2 py-1 text-[12.5px] font-semibold uppercase">Modifica</button>
                        {puoDatiSensibili && (
                          <button onClick={() => deleteMember(m)} className="border border-[#a31621]/50 px-2 py-1 text-[12.5px] font-semibold uppercase text-[#a31621]">Elimina</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtrati.length === 0 && (
                <p className="py-6 text-center text-sm italic text-[#44392f]">Nessun socio trovato.</p>
              )}
            </div>
          </div>
        ) : tab === "history" ? (
          <div className="paper-texture p-5">
            <h2 className="headline mb-4 text-base font-semibold uppercase tracking-[0.08em]">Storico riparti</h2>
            {!puoDatiSensibili && (
              <p className="mb-4 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-3 py-2 text-[12px] text-[#2f251e]">
                Accesso Operatore: puoi consultare i riparti e scaricare i CSV per i bonifici. L&apos;eliminazione di un riparto è riservata alla Redazione (o a un amministratore).
              </p>
            )}
            <ContabileHistory
              distributions={distributions}
              puoEliminare={puoDatiSensibili}
              onDeleted={(id) => setDistributions((cur) => cur.filter((d) => d.id !== id))}
              onNotify={notify}
            />
          </div>
        ) : (
          <div className="paper-texture max-w-[560px] p-5">
            <h2 className="headline text-base font-semibold uppercase tracking-[0.08em]">La tua password</h2>
            <p className="mt-1 text-sm text-[#44392f]">
              Cambia la password del tuo account contabile. Gli account si creano e si disattivano dalla Redazione; ogni cambio password viene annotato nel registro delle operazioni per il Consiglio.
            </p>
            {viaRedazione && (
              <p className="mt-3 border-l-2 border-[#4a5f34] bg-[#eef3e6] px-3 py-2 text-[13px] text-[#241c16]">
                Stai accedendo via Redazione: la password della Redazione si modifica solo dalle variabili d&apos;ambiente di Vercel (<code>REDAZIONE_PASSWORD</code>). Questo modulo serve ai contabili che entrano con il proprio account personale.
              </p>
            )}
            <form onSubmit={changePassword} className="mt-4 space-y-3">
              <label className="block">
                <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Password attuale</span>
                <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required className="mt-1 w-full border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm" />
              </label>
              <label className="block">
                <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Nuova password (min. 10 caratteri, lettera + numero)</span>
                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required className="mt-1 w-full border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm" />
              </label>
              <label className="block">
                <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Conferma nuova password</span>
                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="mt-1 w-full border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm" />
              </label>
              {passwordMsg && <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">{passwordMsg}</p>}
              <button type="submit" className="w-full bg-[#4a5f34] px-4 py-2.5 text-[13px] font-semibold uppercase tracking-[0.07em] text-[#faf5e8]">
                Aggiorna password
              </button>
            </form>
          </div>
        )}
      </main>

      <ContabileMemberModal
        key={editing?.id ?? "nuovo"}
        member={editing}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        puoDatiSensibili={puoDatiSensibili}
      />
    </div>
  );
}
