"use client";

import { useCallback, useEffect, useState } from "react";
import { formatIban, ROLE_LABELS, type ContabileMember } from "@/lib/contabile";
import ContabileMemberModal from "./ContabileMemberModal";

export default function ContabileSociPanel() {
  const [members, setMembers] = useState<ContabileMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContabileMember | null>(null);
  const [backupFile, setBackupFile] = useState<File | null>(null);
  const [restoreConfirmed, setRestoreConfirmed] = useState(false);
  const [restoring, setRestoring] = useState(false);

  // L'archivio arriva dal server: lo stato si aggiorna solo nella risposta.
  const load = useCallback(() => {
    let annullato = false;
    fetch("/api/contabile/members", { cache: "no-store" })
      .then(async (res) => {
        const dati = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(dati.error || "Impossibile caricare l'archivio soci.");
        if (annullato) return;
        setMembers(dati);
        setError("");
        setLoading(false);
      })
      .catch((e) => {
        if (annullato) return;
        setError(e instanceof Error ? e.message : "Impossibile caricare l'archivio soci.");
        setLoading(false);
      });
    return () => {
      annullato = true;
    };
  }, []);

  useEffect(() => load(), [load]);

  const filtrati = members.filter((m) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      (m.pod ?? "").toLowerCase().includes(q) ||
      (m.email ?? "").toLowerCase().includes(q) ||
      (m.codiceFiscale ?? "").toLowerCase().includes(q)
    );
  });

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
    setMsg(editing ? "Dati del socio aggiornati." : "Nuovo socio aggiunto all'archivio.");
  };

  const elimina = async (m: ContabileMember) => {
    if (!window.confirm(`Eliminare ${m.name} dall'archivio? I riparti già salvati conserveranno comunque nome e importi storici.`)) return;
    try {
      const res = await fetch(`/api/contabile/members/${m.id}`, { method: "DELETE" });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Eliminazione non riuscita.");
      setMembers((cur) => cur.filter((x) => x.id !== m.id));
      setMsg("Socio eliminato dall'archivio.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Eliminazione non riuscita.");
    }
  };

  const scaricaCsv = () => {
    window.open("/api/contabile/members?formato=csv", "_blank");
  };

  const ripristina = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMsg("");
    if (!backupFile) {
      setError("Seleziona il file di backup JSON.");
      return;
    }
    if (!restoreConfirmed) {
      setError("Conferma di aver compreso che il ripristino sostituisce tutti i dati attuali del Contabile.");
      return;
    }
    setRestoring(true);
    try {
      const formData = new FormData();
      formData.append("file", backupFile);
      const res = await fetch("/api/contabile/backup/import", { method: "POST", body: formData });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Ripristino non riuscito.");
      setMsg(`Backup ripristinato: ${dati.counts.members} soci, ${dati.counts.distributions} riparti e ${dati.counts.users} account. Gli account contabili dovranno rientrare con le credenziali del backup.`);
      setBackupFile(null);
      setRestoreConfirmed(false);
      setLoading(true);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ripristino non riuscito.");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="headline text-base font-semibold uppercase tracking-[0.08em]">Contabile · Archivio soci (cassaforte)</h3>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[#44392f]">
          Qui la Redazione custodisce i dati sensibili dei soci: <strong>IBAN e codice fiscale</strong> per i bonifici, oltre a POD ed email.
          In Contabile questi dati si consultano per pagare, ma si modificano solo da qui (o da un amministratore del Contabile).
          Il file di backup qui sotto è la copia da consegnare al prossimo incaricato a fine mandato: invialo via WhatsApp o su chiavetta, è un JSON.
        </p>
      </div>

      {error && <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">{error}</p>}
      {msg && <p role="status" className="border-l-2 border-[#4a5f34] bg-[#eef3e6] px-2 py-1.5 text-[13px]">{msg}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca nome, POD, email, codice fiscale…"
          className="w-full max-w-[340px] border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <button onClick={scaricaCsv} className="border border-[#241c16]/40 px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em]">
            Esporta CSV soci
          </button>
          <button onClick={openNew} className="border border-[#3f5a2c] bg-[#4c6b36] px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-white">
            + Nuovo socio
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm italic text-[#44392f]">Caricamento archivio…</p>
      ) : filtrati.length === 0 ? (
        <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
          Nessun socio in archivio: aggiungi il primo qui sopra, oppure ripristina un backup di Cantabile qui sotto.
        </p>
      ) : (
        <div className="overflow-x-auto border border-[#241c16]/30 bg-white">
          <table className="w-full min-w-[860px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#241c16]/30 bg-[#f2ead6] text-[13px] uppercase tracking-wide text-[#44392f]">
                <th className="px-4 py-2.5 font-semibold">Socio</th>
                <th className="px-4 py-2.5 font-semibold">Tipologia</th>
                <th className="px-4 py-2.5 font-semibold">POD</th>
                <th className="px-4 py-2.5 font-semibold">IBAN</th>
                <th className="px-4 py-2.5 font-semibold">Cod. fiscale</th>
                <th className="px-4 py-2.5 font-semibold">Stato</th>
                <th className="px-4 py-2.5 text-right font-semibold">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {filtrati.map((m) => (
                <tr key={m.id} className="border-b border-[#241c16]/10 hover:bg-[#faf5e8]">
                  <td className="px-4 py-3">
                    <p className="font-medium">{m.name}</p>
                    <p className="text-[13px] text-[#44392f]">{m.email ?? ""}</p>
                  </td>
                  <td className="px-4 py-3">{ROLE_LABELS[m.role]}</td>
                  <td className="px-4 py-3 text-[12px]">{m.pod ?? "—"}</td>
                  <td className="px-4 py-3 text-[12px]">{formatIban(m.iban)}</td>
                  <td className="px-4 py-3 text-[12px]">{m.codiceFiscale ?? "—"}</td>
                  <td className="px-4 py-3">{m.active ? "Attivo" : "Non attivo"}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(m)} className="mr-2 border border-[#241c16]/40 px-2 py-1 text-[12.5px] font-semibold uppercase">Modifica</button>
                    <button onClick={() => elimina(m)} className="border border-[#a31621]/50 px-2 py-1 text-[12.5px] font-semibold uppercase text-[#a31621]">Elimina</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="border border-[#241c16]/30 bg-[#faf5e8] p-4">
          <h4 className="eyebrow text-[12.5px] text-[#4a5f34]">Backup completo (passaggio di consegne)</h4>
          <p className="mt-1 text-sm leading-relaxed text-[#44392f]">
            Scarica un JSON con soci, riparti, quote e account (password solo come hash).
            Conservalo fuori dal sito e consegnalo al prossimo incaricato a fine mandato.
          </p>
          {/* Link a un'API che risponde con un file da scaricare: <a> serve proprio a questo. */}
          <a
            href="/api/contabile/backup/export"
            download
            className="mt-3 inline-block bg-[#241c16] px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#faf5e8]"
          >
            Scarica backup JSON
          </a>
        </div>

        <form onSubmit={ripristina} className="border border-[#a31621]/40 bg-white p-4">
          <h4 className="eyebrow text-[12.5px] text-[#a31621]">Ripristina un backup (anche di Cantabile)</h4>
          <p className="mt-1 text-sm leading-relaxed text-[#44392f]">
            Accetta i backup di Versilia Watt e quelli di Cantabile. <strong>Sostituisce tutti i dati attuali</strong>: scarica prima un backup di sicurezza.
          </p>
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => setBackupFile(e.target.files?.[0] ?? null)}
            className="mt-3 w-full text-sm"
          />
          <label className="mt-2 flex cursor-pointer items-start gap-2 text-[12px]">
            <input type="checkbox" checked={restoreConfirmed} onChange={(e) => setRestoreConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#a31621]" />
            <span>Ho capito: il ripristino sostituisce soci, riparti e account attuali.</span>
          </label>
          <button type="submit" disabled={restoring} className="mt-3 border border-[#a31621] bg-[#a31621] px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-50">
            {restoring ? "Ripristino…" : "Ripristina backup"}
          </button>
        </form>
      </div>

      <ContabileMemberModal
        key={editing?.id ?? "nuovo"}
        member={editing}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
        puoDatiSensibili
      />
    </div>
  );
}
