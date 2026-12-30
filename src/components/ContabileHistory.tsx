"use client";

import { useState } from "react";
import {
  formatCurrency,
  formatDate,
  formatIban,
  formatNumber,
  METHOD_LABELS,
  type ContabileAllocation,
  type ContabileDistribution,
  type SavedCellSummary,
} from "@/lib/contabile";

function parseSavedCells(raw: string | null | undefined): SavedCellSummary[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedCellSummary[]) : [];
  } catch {
    return [];
  }
}

interface Props {
  distributions: ContabileDistribution[];
  puoEliminare: boolean;
  onDeleted: (id: string) => void;
  onNotify: (message: string, type?: "success" | "error") => void;
}

export default function ContabileHistory({ distributions, puoEliminare, onDeleted, onNotify }: Props) {
  const [aperto, setAperto] = useState<string | null>(null);
  const [dettagli, setDettagli] = useState<Record<string, ContabileAllocation[]>>({});
  const [caricando, setCaricando] = useState<string | null>(null);

  const apri = async (d: ContabileDistribution) => {
    if (aperto === d.id) {
      setAperto(null);
      return;
    }
    setAperto(d.id);
    if (dettagli[d.id]) return;
    setCaricando(d.id);
    try {
      const res = await fetch(`/api/contabile/distributions/${d.id}`);
      if (!res.ok) throw new Error("Dettaglio non disponibile.");
      const dati = await res.json();
      setDettagli((p) => ({ ...p, [d.id]: (dati.allocations ?? []) as ContabileAllocation[] }));
    } catch {
      onNotify("Impossibile caricare il dettaglio del riparto.", "error");
    } finally {
      setCaricando(null);
    }
  };

  const elimina = async (d: ContabileDistribution) => {
    if (!window.confirm(`Eliminare definitivamente il riparto "${d.title}"?`)) return;
    try {
      const res = await fetch(`/api/contabile/distributions/${d.id}`, { method: "DELETE" });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(dati.error || "Eliminazione non riuscita.");
      onDeleted(d.id);
      onNotify("Riparto eliminato.");
    } catch (e) {
      onNotify(e instanceof Error ? e.message : "Eliminazione non riuscita.", "error");
    }
  };

  const scaricaCsv = (d: ContabileDistribution) => {
    window.open(`/api/contabile/distributions/${d.id}/csv`, "_blank");
  };

  if (distributions.length === 0) {
    return (
      <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
        Nessun riparto ancora: crea il primo dalla scheda Nuovo riparto.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {distributions.map((d) => (
        <div key={d.id} className="border border-[#241c16]/30 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <button onClick={() => apri(d)} className="text-left">
              <p className="headline text-base font-semibold">{d.title}</p>
              <p className="mt-0.5 text-[12px] text-[#44392f]">
                {d.referencePeriod} · {METHOD_LABELS[d.method as keyof typeof METHOD_LABELS] ?? d.method} · {d.recipientCount} beneficiari · {formatDate(d.createdAt)}
              </p>
            </button>
            <div className="flex items-center gap-3">
              <p className="text-right">
                <span className="block text-[13px] uppercase tracking-wide text-[#44392f]">Netto</span>
                <strong className="text-base">{formatCurrency(d.netAmount)}</strong>
              </p>
              <button onClick={() => scaricaCsv(d)} className="border border-[#4a5f34] bg-[#4a5f34] px-2.5 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#faf5e8]">
                CSV bonifici
              </button>
              {puoEliminare && (
                <button onClick={() => elimina(d)} className="border border-[#a31621]/50 px-2.5 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#a31621]">
                  Elimina
                </button>
              )}
            </div>
          </div>

          {aperto === d.id && (
            <div className="border-t border-[#241c16]/20 bg-[#faf5e8] px-4 py-3">
              <div className="grid gap-2 text-sm sm:grid-cols-4">
                <p>Lordo: <strong>{formatCurrency(d.grossAmount)}</strong></p>
                <p>Accantonato: <strong>{formatCurrency(d.reserveAmount)}</strong></p>
                <p>Netto: <strong>{formatCurrency(d.netAmount)}</strong></p>
                <p>Erogazione: <strong>{formatDate(d.paymentDate)}</strong></p>
              </div>
              {d.notes && <p className="mt-2 text-sm italic text-[#44392f]">{d.notes}</p>}
              {parseSavedCells(d.cellsJson).length > 0 && (
                <div className="mt-3 space-y-1.5 border border-[#4a5f34]/30 bg-[#eef3e6]/70 p-3">
                  <p className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#4a5f34]">
                    Dettaglio celle salvate
                  </p>
                  {parseSavedCells(d.cellsJson).map((c, idx) => (
                    <div key={idx} className="border-t border-[#4a5f34]/20 pt-1.5 text-xs text-[#241c16]">
                      <strong>{c.name}</strong> · GSE {formatCurrency(c.gseAmount)} ({formatNumber(c.sharePercent)}% →{" "}
                      <strong>{formatCurrency(c.netAmount)}</strong>) ·{" "}
                      {c.useSplit6040 ? "60/40" : "Riparto diretto"}
                      {c.producerName && (
                        <span>
                          {" "}
                          · Produttore: {c.producerName} (<strong>{formatCurrency(c.producerAmount)}</strong>)
                        </span>
                      )}
                      {c.consumers.length > 0 && (
                        <span>
                          {" "}
                          · Consumatori:{" "}
                          {c.consumers.map((co) => `${co.name} (${formatCurrency(co.amount)})`).join(", ")}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {caricando === d.id ? (
                <p className="mt-3 text-sm text-[#44392f]">Caricamento quote…</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#241c16]/30 text-[13px] uppercase tracking-wide text-[#44392f]">
                        <th className="py-2 pr-3 font-semibold">Socio</th>
                        <th className="py-2 pr-3 font-semibold">IBAN</th>
                        <th className="py-2 pr-3 font-semibold">kWh</th>
                        <th className="py-2 pr-3 font-semibold">Quota</th>
                        <th className="py-2 text-right font-semibold">Importo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dettagli[d.id] ?? []).map((a) => (
                        <tr key={a.id} className="border-b border-[#241c16]/10">
                          <td className="py-2 pr-3 font-medium">{a.memberName}</td>
                          <td className="py-2 pr-3 text-[12px]">{formatIban(a.memberIban)}</td>
                          <td className="py-2 pr-3">{formatNumber(a.energyKwh, 3)}</td>
                          <td className="py-2 pr-3">{formatNumber(a.percentage)}%</td>
                          <td className="py-2 text-right font-semibold">{formatCurrency(a.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
