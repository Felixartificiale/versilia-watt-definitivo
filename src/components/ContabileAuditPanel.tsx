"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTOR_ROLE_LABELS,
  formatDateTime,
  type ContabileAuditEntry,
} from "@/lib/contabile";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function badgeClass(action: string) {
  if (action.endsWith("_deleted") || action === "login_failed") {
    return "border-[#a31621]/60 bg-[#a31621]/10 text-[#a31621]";
  }
  if (
    action === "password_changed" ||
    action === "backup_imported" ||
    action === "distribution_csv_exported" ||
    action === "members_csv_exported"
  ) {
    return "border-[#8a5a00]/50 bg-[#fef6e4] text-[#6b4500]";
  }
  return "border-[#4a5f34]/40 bg-[#eef3e6] text-[#241c16]";
}

export default function ContabileAuditPanel() {
  const [entries, setEntries] = useState<ContabileAuditEntry[]>([]);
  const [knownActors, setKnownActors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const buildQuery = useCallback(
    (extra?: Record<string, string>) => {
      const sp = new URLSearchParams();
      if (actorFilter) sp.set("actor", actorFilter);
      if (actionFilter) sp.set("action", actionFilter);
      if (fromDate) sp.set("from", fromDate);
      if (toDate) sp.set("to", toDate);
      if (extra) {
        for (const [k, v] of Object.entries(extra)) sp.set(k, v);
      }
      const qs = sp.toString();
      return qs ? `?${qs}` : "";
    },
    [actorFilter, actionFilter, fromDate, toDate],
  );

  const load = useCallback(() => {
    let annullato = false;
    fetch(`/api/contabile/audit${buildQuery()}`, { cache: "no-store" })
      .then(async (res) => {
        const dati = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(dati.error || "Impossibile caricare il registro operazioni.");
        if (annullato) return;
        const rows = dati as ContabileAuditEntry[];
        setEntries(rows);
        setKnownActors((prev) => {
          const next = { ...prev };
          for (const e of rows) {
            if (!next[e.actorUsername]) {
              next[e.actorUsername] = `${e.actorName} (@${e.actorUsername})`;
            }
          }
          return next;
        });
        setError("");
        setLoading(false);
      })
      .catch((e) => {
        if (annullato) return;
        setError(e instanceof Error ? e.message : "Impossibile caricare il registro operazioni.");
        setLoading(false);
      });
    return () => {
      annullato = true;
    };
  }, [buildQuery]);

  useEffect(() => load(), [load]);

  const actors = useMemo(
    () => Object.entries(knownActors).sort((a, b) => a[0].localeCompare(b[0])),
    [knownActors],
  );

  const scaricaCsv = () => {
    window.open(`/api/contabile/audit${buildQuery({ formato: "csv" })}`, "_blank");
  };

  const stampaReport = () => {
    const win = window.open("", "_blank", "width=1024,height=780");
    if (!win) {
      setError("Il browser ha bloccato la finestra di stampa: consenti i pop-up per questo sito e riprova.");
      return;
    }
    const generatoIl = new Intl.DateTimeFormat("it-IT", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    const filtri: string[] = [];
    if (actorFilter) filtri.push(`Operatore: @${actorFilter}`);
    if (actionFilter) filtri.push(`Operazione: ${AUDIT_ACTION_LABELS[actionFilter] ?? actionFilter}`);
    if (fromDate) filtri.push(`Dal: ${fromDate}`);
    if (toDate) filtri.push(`Al: ${toDate}`);

    const righeHtml =
      entries.length === 0
        ? `<tr><td colspan="5" style="text-align:center;font-style:italic;padding:16px;">Nessuna operazione nel periodo selezionato.</td></tr>`
        : entries
            .map(
              (r) => `<tr>
                <td style="white-space:nowrap;">${escapeHtml(formatDateTime(r.createdAt))}</td>
                <td><strong>${escapeHtml(r.actorName)}</strong><br/><span style="color:#44392f;font-size:11px;">@${escapeHtml(r.actorUsername)} · ${escapeHtml(AUDIT_ACTOR_ROLE_LABELS[r.actorRole] ?? r.actorRole)}</span></td>
                <td><strong>${escapeHtml(AUDIT_ACTION_LABELS[r.action] ?? r.action)}</strong></td>
                <td>${escapeHtml(r.targetLabel ?? "—")}</td>
                <td>${escapeHtml(r.details ?? "—")}</td>
              </tr>`,
            )
            .join("");

    win.document.write(`<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8" />
  <title>Report Registro Operazioni Contabile — CER Camaiore</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; color: #241c16; margin: 28px; font-size: 13px; }
    header { border-bottom: 2px solid #241c16; padding-bottom: 12px; margin-bottom: 16px; }
    .eyebrow { font-family: system-ui, sans-serif; font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; color: #4a5f34; margin: 0; }
    h1 { margin: 4px 0 6px; font-size: 22px; }
    .meta { font-family: system-ui, sans-serif; font-size: 12px; color: #44392f; margin: 2px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-family: system-ui, sans-serif; font-size: 12px; }
    th, td { border: 1px solid #c9bea6; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f2ead6; text-transform: uppercase; font-size: 10px; letter-spacing: 0.1em; color: #44392f; }
    tr:nth-child(even) td { background: #faf7f0; }
    footer { margin-top: 28px; padding-top: 12px; border-top: 1px solid #241c16; font-family: system-ui, sans-serif; font-size: 11px; color: #44392f; display: flex; justify-content: space-between; }
    .firma { margin-top: 32px; display: flex; justify-content: space-between; gap: 40px; font-family: system-ui, sans-serif; font-size: 12px; }
    .firma div { flex: 1; border-top: 1px solid #241c16; padding-top: 6px; }
    @media print { body { margin: 12mm; } button { display: none; } }
  </style>
</head>
<body>
  <header>
    <p class="eyebrow">Versilia Watt · CER Camaiore — Cassaforte della Redazione</p>
    <h1>Report Registro Operazioni del Contabile</h1>
    <p class="meta">Generato il: <strong>${escapeHtml(generatoIl)}</strong> · Operazioni riportate: <strong>${entries.length}</strong></p>
    <p class="meta">Filtri applicati: ${filtri.length > 0 ? escapeHtml(filtri.join(" · ")) : "Nessuno (tutte le operazioni recenti)"}</p>
  </header>
  <table>
    <thead>
      <tr>
        <th>Data e ora</th>
        <th>Operatore</th>
        <th>Operazione</th>
        <th>Oggetto</th>
        <th>Dettagli</th>
      </tr>
    </thead>
    <tbody>${righeHtml}</tbody>
  </table>
  <div class="firma">
    <div>Il Capo Redattore / Referente</div>
    <div>Per presa visione — Il Consiglio Direttivo</div>
  </div>
  <footer>
    <span>Registro append-only non modificabile dagli operatori</span>
    <span>CER Camaiore · Versilia Watt</span>
  </footer>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="headline text-base font-semibold uppercase tracking-[0.08em]">
            Contabile · Registro operazioni (Report per il Consiglio)
          </h3>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[#44392f]">
            Registro cronologico <strong>non cancellabile dagli operatori</strong>: annota accessi, cambi password,
            inserimenti e modifiche ai soci, riparti salvati/eliminati ed esportazioni CSV dei bonifici.
            Usa i filtri per preparare il report da stampare o consegnare al Consiglio Direttivo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              load();
            }}
            className="border border-[#241c16]/40 px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em]"
          >
            Aggiorna
          </button>
          <button
            type="button"
            onClick={scaricaCsv}
            className="border border-[#241c16]/40 px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em]"
          >
            Esporta CSV
          </button>
          <button
            type="button"
            onClick={stampaReport}
            className="border border-[#241c16] bg-[#241c16] px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#faf5e8]"
          >
            Stampa report Consiglio
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">
          {error}
        </p>
      )}

      <div className="grid gap-3 border border-[#241c16]/25 bg-[#faf5e8] p-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#44392f]">
          Operatore
          <select
            value={actorFilter}
            onChange={(e) => {
              setLoading(true);
              setActorFilter(e.target.value);
            }}
            className="mt-1 w-full border border-[#241c16]/35 bg-white px-2 py-1.5 text-sm font-normal normal-case tracking-normal text-[#241c16]"
          >
            <option value="">Tutti gli operatori</option>
            {actors.map(([username, label]) => (
              <option key={username} value={username}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#44392f]">
          Operazione
          <select
            value={actionFilter}
            onChange={(e) => {
              setLoading(true);
              setActionFilter(e.target.value);
            }}
            className="mt-1 w-full border border-[#241c16]/35 bg-white px-2 py-1.5 text-sm font-normal normal-case tracking-normal text-[#241c16]"
          >
            <option value="">Tutte le operazioni</option>
            {Object.entries(AUDIT_ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#44392f]">
          Dal
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setLoading(true);
              setFromDate(e.target.value);
            }}
            className="mt-1 w-full border border-[#241c16]/35 bg-white px-2 py-1.5 text-sm font-normal normal-case tracking-normal text-[#241c16]"
          />
        </label>
        <label className="block text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#44392f]">
          Al
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setLoading(true);
              setToDate(e.target.value);
            }}
            className="mt-1 w-full border border-[#241c16]/35 bg-white px-2 py-1.5 text-sm font-normal normal-case tracking-normal text-[#241c16]"
          />
        </label>
      </div>

      {loading ? (
        <p className="text-sm italic text-[#44392f]">Caricamento registro operazioni…</p>
      ) : entries.length === 0 ? (
        <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
          Nessuna operazione registrata con i filtri attuali. Le prossime azioni in Contabile e in cassaforte appariranno automaticamente qui.
        </p>
      ) : (
        <div className="max-h-[420px] overflow-auto border border-[#241c16]/30 bg-white">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-[#f2ead6]">
              <tr className="border-b border-[#241c16]/30 text-[13px] uppercase tracking-wide text-[#44392f]">
                <th className="px-3 py-2.5 font-semibold">Data e ora</th>
                <th className="px-3 py-2.5 font-semibold">Operatore</th>
                <th className="px-3 py-2.5 font-semibold">Operazione</th>
                <th className="px-3 py-2.5 font-semibold">Oggetto</th>
                <th className="px-3 py-2.5 font-semibold">Dettagli</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((r) => (
                <tr key={r.id} className="border-b border-[#241c16]/10 hover:bg-[#faf5e8]">
                  <td className="whitespace-nowrap px-3 py-2.5 text-[12px] text-[#44392f]">
                    {formatDateTime(r.createdAt)}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium">{r.actorName}</p>
                    <p className="text-[13px] text-[#44392f]">
                      @{r.actorUsername} · {AUDIT_ACTOR_ROLE_LABELS[r.actorRole] ?? r.actorRole}
                    </p>
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-block border px-2 py-0.5 text-[13px] font-semibold ${badgeClass(r.action)}`}
                    >
                      {AUDIT_ACTION_LABELS[r.action] ?? r.action}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-medium">{r.targetLabel ?? "—"}</td>
                  <td className="px-3 py-2.5 text-[12px] text-[#2f251e]">{r.details ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
