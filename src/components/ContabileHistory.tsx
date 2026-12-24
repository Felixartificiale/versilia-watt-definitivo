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
} from "@/lib/contabile";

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
      <p className="border border-dashed border-[#2b211a]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#574a3f]">
        Nessun riparto ancora: crea il primo dalla scheda Nuovo riparto.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {distributions.map((d) => (
        <div key={d.id} className="border border-[#2b211a]/30 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <button onClick={() => apri(d)} className="text-left">
              <p className="headline text-base font-semibold">{d.title}</p>
              <p className="mt-0.5 text-[12px] text-[#574a3f]">
                {d.referencePeriod} · {METHOD_LABELS[d.method as keyof typeof METHOD_LABELS] ?? d.method} · {d.recipientCount} beneficiari · {formatDate(d.createdAt)}
              </p>
            </button>
            <div className="flex items-center gap-3">
              <p className="text-right">
                <span className="block text-[11px] uppercase tracking-wide text-[#574a3f]">Netto</span>
                <strong className="text-base">{formatCurrency(d.netAmount)}</strong>
              </p>
              <button onClick={() => scaricaCsv(d)} className="border border-[#566b3f] bg-[#566b3f] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#faf5e8]">
                CSV bonifici
              </button>
              {puoEliminare && (
                <button onClick={() => elimina(d)} className="border border-[#a31621]/50 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#a31621]">
                  Elimina
                </button>
              )}
            </div>
          </div>

          {aperto === d.id && (
            <div className="border-t border-[#2b211a]/20 bg-[#faf5e8] px-4 py-3">
              <div className="grid gap-2 text-sm sm:grid-cols-4">
                <p>Lordo: <strong>{formatCurrency(d.grossAmount)}</strong></p>
                <p>Accantonato: <strong>{formatCurrency(d.reserveAmount)}</strong></p>
                <p>Netto: <strong>{formatCurrency(d.netAmount)}</strong></p>
                <p>Erogazione: <strong>{formatDate(d.paymentDate)}</strong></p>
              </div>
              {d.notes && <p className="mt-2 text-sm italic text-[#574a3f]">{d.notes}</p>}
              {caricando === d.id ? (
                <p className="mt-3 text-sm text-[#574a3f]">Caricamento quote…</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#2b211a]/30 text-[11px] uppercase tracking-wide text-[#574a3f]">
                        <th className="py-2 pr-3 font-semibold">Socio</th>
                        <th className="py-2 pr-3 font-semibold">IBAN</th>
                        <th className="py-2 pr-3 font-semibold">kWh</th>
                        <th className="py-2 pr-3 font-semibold">Quota</th>
                        <th className="py-2 text-right font-semibold">Importo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dettagli[d.id] ?? []).map((a) => (
                        <tr key={a.id} className="border-b border-[#2b211a]/10">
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
