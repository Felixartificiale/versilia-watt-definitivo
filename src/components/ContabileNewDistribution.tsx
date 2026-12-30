"use client";

import { useMemo, useState } from "react";
import {
  calculateCellsPreview,
  calculatePreview,
  formatCurrency,
  formatNumber,
  METHOD_LABELS,
  parseLocalizedNumber,
  ROLE_LABELS,
  type CellInput,
  type CellMemberRef,
  type ContabileDistribution,
  type ContabileMember,
  type DistributionMethod,
} from "@/lib/contabile";

interface Props {
  members: ContabileMember[];
  onSaved: (distribution: ContabileDistribution) => void;
  onNotify: (message: string, type?: "success" | "error") => void;
}

type Scelta = { memberId: string; energyKwh: string; customWeight: string };

type CellDraft = {
  id: string;
  name: string;
  gseAmount: string;
  sharePercent: string;
  useSplit6040: boolean;
  consumerMode: "equal" | "energy";
  producerId: string;
  consumerIds: string[];
};

function creaCellaVuota(numero: number): CellDraft {
  return {
    id: `cella-${Date.now()}-${numero}-${Math.random().toString(36).slice(2, 6)}`,
    name: `Cella ${numero}`,
    gseAmount: "",
    sharePercent: "100",
    useSplit6040: true,
    consumerMode: "equal",
    producerId: "",
    consumerIds: [],
  };
}

export default function ContabileNewDistribution({ members, onSaved, onNotify }: Props) {
  const [title, setTitle] = useState("");
  const [referencePeriod, setReferencePeriod] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [grossAmount, setGrossAmount] = useState("");
  const [reservePercent, setReservePercent] = useState("0");
  const [method, setMethod] = useState<DistributionMethod>("split_60_40_energy");
  const [prosumerAlsoConsumer, setProsumerAlsoConsumer] = useState(false);
  const [notes, setNotes] = useState("");
  const [scelte, setScelte] = useState<Record<string, Scelta>>({});
  const [cells, setCells] = useState<CellDraft[]>(() => [creaCellaVuota(1)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isSplit6040 = method === "split_60_40" || method === "split_60_40_energy";
  const isCells = method === "cells";

  const attivi = useMemo(() => members.filter((m) => m.active), [members]);

  // Produttori e prosumer in cima per comodità nel menu della cella.
  const produttoriPreferiti = useMemo(
    () => attivi.filter((m) => m.role === "producer" || m.role === "prosumer"),
    [attivi],
  );
  const altriSoci = useMemo(
    () => attivi.filter((m) => m.role === "consumer"),
    [attivi],
  );

  const membersById = useMemo(() => {
    const map = new Map<string, CellMemberRef>();
    for (const m of attivi) {
      map.set(m.id, {
        memberId: m.id,
        name: m.name,
        role: m.role,
        email: m.email,
        pod: m.pod,
        iban: m.iban,
        codiceFiscale: m.codiceFiscale,
        energyKwh: parseLocalizedNumber(m.sharedEnergyKwh || "0"),
      });
    }
    return map;
  }, [attivi]);

  const selezionati = useMemo(
    () =>
      attivi
        .filter((m) => scelte[m.id])
        .map((m) => ({
          memberId: m.id,
          name: m.name,
          role: m.role,
          email: m.email,
          pod: m.pod,
          energyKwh: parseLocalizedNumber(scelte[m.id].energyKwh || "0"),
          customWeight: parseLocalizedNumber(scelte[m.id].customWeight || "0"),
        })),
    [attivi, scelte],
  );

  const preview = useMemo(() => {
    if (isCells) return null;
    const gross = parseLocalizedNumber(grossAmount || "0");
    const reserve = parseLocalizedNumber(reservePercent || "0");
    if (selezionati.length === 0) return null;
    return calculatePreview(gross, reserve, method, selezionati, { prosumerAlsoConsumer });
  }, [isCells, grossAmount, reservePercent, method, selezionati, prosumerAlsoConsumer]);

  const parsedCells: CellInput[] = useMemo(
    () =>
      cells.map((c) => ({
        id: c.id,
        name: c.name,
        gseAmount: parseLocalizedNumber(c.gseAmount || "0"),
        sharePercent: parseLocalizedNumber(c.sharePercent || "0"),
        useSplit6040: c.useSplit6040,
        consumerMode: c.consumerMode,
        producerId: c.producerId || null,
        consumerIds: c.consumerIds,
      })),
    [cells],
  );

  const cellsPreview = useMemo(() => {
    if (!isCells) return null;
    return calculateCellsPreview(parsedCells, membersById);
  }, [isCells, parsedCells, membersById]);

  const toggle = (member: ContabileMember) => {
    setScelte((prima) => {
      const next = { ...prima };
      if (next[member.id]) delete next[member.id];
      else
        next[member.id] = {
          memberId: member.id,
          energyKwh: member.sharedEnergyKwh || "0",
          customWeight: "1",
        };
      return next;
    });
  };

  const selezionaTutti = () => {
    const next: Record<string, Scelta> = {};
    attivi.forEach((m) => {
      next[m.id] = { memberId: m.id, energyKwh: m.sharedEnergyKwh || "0", customWeight: "1" };
    });
    setScelte(next);
  };

  const updateCell = (cellId: string, patch: Partial<CellDraft>) => {
    setCells((prev) =>
      prev.map((c) => {
        if (c.id !== cellId) return c;
        const updated = { ...c, ...patch };
        // Se cambia il produttore, rimuovilo dagli eventuali consumatori della stessa cella.
        if (patch.producerId !== undefined && patch.producerId) {
          updated.consumerIds = updated.consumerIds.filter((id) => id !== patch.producerId);
        }
        return updated;
      }),
    );
  };

  const toggleCellConsumer = (cellId: string, memberId: string) => {
    setCells((prev) =>
      prev.map((c) => {
        if (c.id !== cellId) return c;
        const exists = c.consumerIds.includes(memberId);
        return {
          ...c,
          consumerIds: exists
            ? c.consumerIds.filter((id) => id !== memberId)
            : [...c.consumerIds, memberId],
        };
      }),
    );
  };

  const addCell = () => {
    setCells((prev) => [...prev, creaCellaVuota(prev.length + 1)]);
  };

  const removeCell = (cellId: string) => {
    setCells((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== cellId) : prev));
  };

  const salva = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = isCells
        ? {
            title,
            referencePeriod,
            paymentDate,
            method: "cells" as const,
            notes,
            cells: parsedCells,
          }
        : {
            title,
            referencePeriod,
            paymentDate,
            grossAmount: parseLocalizedNumber(grossAmount),
            reservePercent: parseLocalizedNumber(reservePercent || "0"),
            method,
            prosumerAlsoConsumer,
            notes,
            recipients: selezionati.map((s) => ({
              memberId: s.memberId,
              energyKwh: s.energyKwh,
              customWeight: s.customWeight,
            })),
          };

      const res = await fetch("/api/contabile/distributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(dati.error ?? "Salvataggio non riuscito.");
        return;
      }
      onSaved(dati as ContabileDistribution);
      onNotify("Riparto salvato nello storico.");
    } catch {
      setError("Errore di rete durante il salvataggio.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-1 w-full border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm text-[#241c16] outline-none focus:border-[#241c16]";

  const gseControllo = parseLocalizedNumber(grossAmount || "0");
  const diffCelleCents =
    isCells && cellsPreview && gseControllo > 0
      ? Math.round(gseControllo * 100) - cellsPreview.grossCents
      : null;

  const canSave = isCells
    ? Boolean(cellsPreview?.isValid)
    : selezionati.length > 0 &&
      !(isSplit6040 && Boolean(preview && (!preview.hasProducer || !preview.hasConsumer)));

  return (
    <form onSubmit={salva} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Titolo *</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Riparto GSE — trimestre" className={inputClass} />
        </label>
        <label className="block">
          <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Periodo di competenza *</span>
          <input value={referencePeriod} onChange={(e) => setReferencePeriod(e.target.value)} required placeholder="Gen–Mar 2026" className={inputClass} />
        </label>
        {isCells ? (
          <label className="block sm:col-span-2">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">
              Totale GSE complessivo di controllo (€, facoltativo)
            </span>
            <input
              inputMode="decimal"
              value={grossAmount}
              onChange={(e) => setGrossAmount(e.target.value)}
              placeholder="Es. 1.000,00 — per verificare che le celle tornino"
              className={inputClass}
            />
          </label>
        ) : (
          <>
            <label className="block">
              <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Importo GSE (€) *</span>
              <input inputMode="decimal" value={grossAmount} onChange={(e) => setGrossAmount(e.target.value)} required placeholder="1.000,00" className={inputClass} />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Accantonamento (%)</span>
              <input inputMode="decimal" value={reservePercent} onChange={(e) => setReservePercent(e.target.value)} className={inputClass} />
            </label>
          </>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Criterio di riparto</span>
          <select value={method} onChange={(e) => setMethod(e.target.value as DistributionMethod)} className={inputClass}>
            {(Object.keys(METHOD_LABELS) as DistributionMethod[]).map((m) => (
              <option key={m} value={m}>{METHOD_LABELS[m]}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Data di erogazione (facoltativa)</span>
          <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className={inputClass} />
        </label>
      </div>

      {isSplit6040 && (
        <label className="flex cursor-pointer items-start gap-3 border border-[#4a5f34]/40 bg-[#eef3e6]/70 p-3">
          <input
            type="checkbox"
            checked={prosumerAlsoConsumer}
            onChange={(e) => setProsumerAlsoConsumer(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#4a5f34]"
          />
          <span>
            <span className="block text-sm font-medium text-[#241c16]">
              Includi i Prosumer anche nella quota Consumatori (40%)
            </span>
            <span className="mt-0.5 block text-[12px] leading-relaxed text-[#2f251e]">
              Di default il <strong>Prosumer</strong> partecipa solo alla quota Produttori (<strong>60%</strong>), perché immette in rete l&apos;esubero al netto del proprio autoconsumo in bolletta. Spunta questa casella solo se il regolamento CER prevede che il Prosumer riceva anche una quota del 40%.
            </span>
          </span>
        </label>
      )}

      <label className="block">
        <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Note</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputClass} resize-none`} />
      </label>

      {isCells ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="headline text-sm font-semibold uppercase tracking-[0.08em]">
                Celle di autoconsumo ({cells.length})
              </h3>
              <p className="mt-0.5 text-[12px] text-[#44392f]">
                Per ogni cella inserisci il totale pagato dal GSE, la percentuale spettante (es. 100%), spunta <strong>60 e 40</strong> e collega il produttore ai consumatori di quella cella.
              </p>
            </div>
            <button
              type="button"
              onClick={addCell}
              className="border border-[#3f5a2c] bg-[#4c6b36] px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-white"
            >
              + Aggiungi cella
            </button>
          </div>

          {attivi.length === 0 ? (
            <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
              Nessun socio attivo: aggiungi i soci dalla scheda Soci (o dalla cassaforte in Redazione).
            </p>
          ) : (
            <div className="space-y-4">
              {cells.map((cell, idx) => {
                const summary = cellsPreview?.cellSummaries[idx];
                const cellErr = cellsPreview?.invalidCells.find((e) => e.index === idx);
                const candidatiConsumatori = attivi.filter((m) => m.id !== cell.producerId);

                return (
                  <div key={cell.id} className="border border-[#241c16]/35 bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#241c16]/15 pb-3">
                      <input
                        value={cell.name}
                        onChange={(e) => updateCell(cell.id, { name: e.target.value })}
                        placeholder={`Cella ${idx + 1}`}
                        className="headline border-b border-transparent bg-transparent text-base font-semibold text-[#241c16] outline-none focus:border-[#241c16]"
                      />
                      {cells.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCell(cell.id)}
                          className="border border-[#a31621]/50 px-2 py-1 text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#a31621]"
                        >
                          Rimuovi cella
                        </button>
                      )}
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="block">
                        <span className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
                          Totale ricevuto dal GSE (€) *
                        </span>
                        <input
                          inputMode="decimal"
                          value={cell.gseAmount}
                          onChange={(e) => updateCell(cell.id, { gseAmount: e.target.value })}
                          placeholder="100,00"
                          className={inputClass}
                        />
                      </label>
                      <label className="block">
                        <span className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
                          Percentuale spettante (%) *
                        </span>
                        <input
                          inputMode="decimal"
                          value={cell.sharePercent}
                          onChange={(e) => updateCell(cell.id, { sharePercent: e.target.value })}
                          placeholder="100"
                          className={inputClass}
                        />
                      </label>
                      <label className="block">
                        <span className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
                          Quota consumatori
                        </span>
                        <select
                          value={cell.consumerMode}
                          onChange={(e) =>
                            updateCell(cell.id, {
                              consumerMode: e.target.value === "energy" ? "energy" : "equal",
                            })
                          }
                          className={inputClass}
                        >
                          <option value="equal">Parti uguali</option>
                          <option value="energy">Proporzionale ai kWh</option>
                        </select>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5 self-end border border-[#4a5f34]/50 bg-[#eef3e6] px-3 py-2">
                        <input
                          type="checkbox"
                          checked={cell.useSplit6040}
                          onChange={(e) => updateCell(cell.id, { useSplit6040: e.target.checked })}
                          className="h-4 w-4 accent-[#4a5f34]"
                        />
                        <span className="text-sm font-semibold text-[#241c16]">60 e 40</span>
                      </label>
                    </div>

                    <div className="mt-4 grid gap-4 lg:grid-cols-2">
                      <div>
                        <label className="block">
                          <span className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
                            Produttore / Prosumer della cella {cell.useSplit6040 ? "*" : "(facoltativo)"}
                          </span>
                          <select
                            value={cell.producerId}
                            onChange={(e) => updateCell(cell.id, { producerId: e.target.value })}
                            className={inputClass}
                          >
                            <option value="">— Seleziona produttore / prosumer —</option>
                            {produttoriPreferiti.length > 0 && (
                              <optgroup label="Produttori e Prosumer">
                                {produttoriPreferiti.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} ({ROLE_LABELS[m.role]}{m.pod ? ` · ${m.pod}` : ""})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            {altriSoci.length > 0 && (
                              <optgroup label="Altri soci attivi">
                                {altriSoci.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} ({ROLE_LABELS[m.role]})
                                  </option>
                                ))}
                              </optgroup>
                            )}
                          </select>
                        </label>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
                            Consumatori agganciati ({cell.consumerIds.length})
                          </span>
                          {candidatiConsumatori.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateCell(cell.id, {
                                  consumerIds:
                                    cell.consumerIds.length > 0
                                      ? []
                                      : candidatiConsumatori
                                          .filter((m) => m.role === "consumer")
                                          .map((m) => m.id),
                                })
                              }
                              className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#4a5f34] underline"
                            >
                              {cell.consumerIds.length > 0 ? "Deseleziona" : "Tutti i consumatori"}
                            </button>
                          )}
                        </div>
                        <div className="mt-1 max-h-[160px] overflow-y-auto border border-[#241c16]/25 bg-[#faf5e8]/60 p-2">
                          {candidatiConsumatori.length === 0 ? (
                            <p className="text-xs italic text-[#44392f]">Nessun altro socio disponibile.</p>
                          ) : (
                            <div className="grid gap-1 sm:grid-cols-2">
                              {candidatiConsumatori.map((m) => {
                                const checked = cell.consumerIds.includes(m.id);
                                return (
                                  <label
                                    key={m.id}
                                    className={`flex cursor-pointer items-center gap-2 border px-2 py-1 text-xs ${
                                      checked
                                        ? "border-[#4a5f34] bg-[#eef3e6]"
                                        : "border-transparent bg-white hover:border-[#241c16]/25"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleCellConsumer(cell.id, m.id)}
                                      className="h-3.5 w-3.5 accent-[#4a5f34]"
                                    />
                                    <span className="truncate">
                                      <strong>{m.name}</strong>{" "}
                                      <span className="text-[#44392f]">({ROLE_LABELS[m.role]})</span>
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {cellErr ? (
                      <p className="mt-3 border-l-2 border-[#a31621] bg-[#a31621]/5 px-2.5 py-1.5 text-xs text-[#a31621]">
                        {cellErr.reason}
                      </p>
                    ) : summary ? (
                      <div className="mt-3 border-t border-[#4a5f34]/25 bg-[#eef3e6]/70 px-3 py-2 text-xs text-[#241c16]">
                        <span>
                          Spettante cella ({formatNumber(summary.sharePercent)}% di{" "}
                          {formatCurrency(summary.gseAmount)}):{" "}
                          <strong>{formatCurrency(summary.netAmount)}</strong>
                          {summary.reserveAmount > 0 && (
                            <span className="text-[#44392f]">
                              {" "}
                              (trattenuto CER: {formatCurrency(summary.reserveAmount)})
                            </span>
                          )}
                        </span>
                        <span className="mx-2 text-[#4a5f34]">·</span>
                        {summary.producerName && (
                          <span>
                            {summary.useSplit6040 ? "Produttore 60%" : "Produttore"} (
                            {summary.producerName}):{" "}
                            <strong>{formatCurrency(summary.producerAmount)}</strong>
                          </span>
                        )}
                        {summary.consumers.length > 0 && (
                          <span>
                            {summary.producerName ? " · " : ""}
                            {summary.useSplit6040 ? "Consumatori 40%" : "Consumatori"} (
                            {summary.consumers.length}):{" "}
                            {summary.consumers
                              .map((c) => `${c.name} ${formatCurrency(c.amount)}`)
                              .join(", ")}
                          </span>
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}

          {cellsPreview && (
            <div className="border border-[#4a5f34]/50 bg-[#eef3e6] p-4">
              <h3 className="headline text-sm font-semibold uppercase tracking-[0.08em]">
                Anteprima riparto a celle
              </h3>
              <div className="mt-2 grid gap-2 text-sm sm:grid-cols-4">
                <p>Totale GSE celle: <strong>{formatCurrency(cellsPreview.grossCents / 100)}</strong></p>
                <p>Trattenuto CER: <strong>{formatCurrency(cellsPreview.reserveCents / 100)}</strong></p>
                <p>Netto da bonificare: <strong>{formatCurrency(cellsPreview.netCents / 100)}</strong></p>
                <p>Beneficiari unici: <strong>{cellsPreview.allocations.length}</strong></p>
              </div>
              {diffCelleCents !== null && (
                <p
                  className={`mt-2 border-l-2 px-2.5 py-1 text-xs ${
                    diffCelleCents === 0
                      ? "border-[#4a5f34] bg-white/70 text-[#241c16]"
                      : "border-[#8a5a00] bg-[#fef6e4] text-[#6b4500]"
                  }`}
                >
                  {diffCelleCents === 0
                    ? "Perfetto: la somma delle celle coincide al centesimo con il totale GSE di controllo."
                    : diffCelleCents > 0
                      ? `Restano ancora ${formatCurrency(diffCelleCents / 100)} da assegnare alle celle rispetto al totale GSE di controllo.`
                      : `Le celle superano di ${formatCurrency(Math.abs(diffCelleCents) / 100)} il totale GSE di controllo.`}
                </p>
              )}
              {cellsPreview.allocations.length > 0 && (
                <div className="mt-3 max-h-[260px] overflow-y-auto">
                  <p className="mb-1 text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[#44392f]">
                    Riepilogo bonifici per socio (consolidato tra tutte le celle)
                  </p>
                  {cellsPreview.allocations.map((a) => (
                    <div key={a.memberId} className="flex items-center justify-between gap-3 border-t border-[#4a5f34]/20 py-1.5 text-sm">
                      <span>
                        {a.name}{" "}
                        <span className="ml-1 border border-[#241c16]/25 bg-white/70 px-1.5 py-0.5 text-[12.5px] uppercase tracking-wide text-[#44392f]">
                          {ROLE_LABELS[a.role]}
                        </span>
                      </span>
                      <span className="text-[#44392f]">{formatNumber(a.percentage)}%</span>
                      <strong>{formatCurrency(a.amount)}</strong>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[12px] text-[#44392f]">
                La somma di ogni cella e il totale dei bonifici quadrano al centesimo. Se un socio partecipa a più celle, il suo bonifico somma tutte le sue quote.
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="headline text-sm font-semibold uppercase tracking-[0.08em]">
                Soci beneficiari ({selezionati.length} selezionati)
              </h3>
              <button type="button" onClick={selezionaTutti} className="border border-[#241c16]/40 px-2.5 py-1 text-[12.5px] font-semibold uppercase tracking-[0.14em]">
                Seleziona tutti gli attivi
              </button>
            </div>
            {attivi.length === 0 ? (
              <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
                Nessun socio attivo: aggiungi i soci dalla scheda Soci.
              </p>
            ) : (
              <div className="max-h-[320px] overflow-y-auto border border-[#241c16]/30 bg-white">
                {attivi.map((m) => {
                  const scelta = scelte[m.id];
                  return (
                    <div key={m.id} className="flex flex-wrap items-center gap-3 border-b border-[#241c16]/10 px-3 py-2">
                      <label className="flex min-w-[220px] flex-1 cursor-pointer items-center gap-2.5">
                        <input type="checkbox" checked={Boolean(scelta)} onChange={() => toggle(m)} className="h-4 w-4 accent-[#4a5f34]" />
                        <span>
                          <span className="block text-sm font-medium">{m.name}</span>
                          <span className="block text-[13px] text-[#44392f]">{ROLE_LABELS[m.role]}{m.pod ? ` · POD ${m.pod}` : ""}</span>
                        </span>
                      </label>
                      {scelta && (
                        <>
                          <label className="text-[13px] uppercase tracking-wide text-[#44392f]">
                            kWh
                            <input
                              value={scelta.energyKwh}
                              onChange={(e) => setScelte((p) => ({ ...p, [m.id]: { ...p[m.id], energyKwh: e.target.value } }))}
                              className="ml-1 w-24 border border-[#241c16]/30 bg-white px-2 py-1 text-sm normal-case tracking-normal"
                            />
                          </label>
                          {method === "custom" && (
                            <label className="text-[13px] uppercase tracking-wide text-[#44392f]">
                              Peso
                              <input
                                value={scelta.customWeight}
                                onChange={(e) => setScelte((p) => ({ ...p, [m.id]: { ...p[m.id], customWeight: e.target.value } }))}
                                className="ml-1 w-20 border border-[#241c16]/30 bg-white px-2 py-1 text-sm normal-case tracking-normal"
                              />
                            </label>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {preview && (
            <div className="border border-[#4a5f34]/50 bg-[#eef3e6] p-4">
              <h3 className="headline text-sm font-semibold uppercase tracking-[0.08em]">Anteprima</h3>
              <div className="mt-2 grid gap-2 text-sm sm:grid-cols-4">
                <p>Lordo: <strong>{formatCurrency(preview.grossCents / 100)}</strong></p>
                <p>Accantonato: <strong>{formatCurrency(preview.reserveCents / 100)}</strong></p>
                <p>Netto da ripartire: <strong>{formatCurrency(preview.netCents / 100)}</strong></p>
                <p>Beneficiari: <strong>{selezionati.length}</strong></p>
              </div>
              {isSplit6040 && (
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 border-t border-[#4a5f34]/25 pt-2 text-[13px] text-[#2f251e]">
                  <p>
                    Quota Produttori (60%): <strong>{formatCurrency(preview.producerPoolCents / 100)}</strong> ({preview.producerCount}{" "}
                    {preview.producerCount === 1 ? "socio" : "soci"})
                  </p>
                  <p>
                    Quota Consumatori (40%): <strong>{formatCurrency(preview.consumerPoolCents / 100)}</strong> ({preview.consumerCount}{" "}
                    {preview.consumerCount === 1 ? "socio" : "soci"})
                  </p>
                </div>
              )}
              {isSplit6040 && (!preview.hasProducer || !preview.hasConsumer) && (
                <p role="alert" className="mt-2 border-l-2 border-[#a31621] bg-[#a31621]/5 px-2.5 py-1.5 text-[13px] text-[#a31621]">
                  {!preview.hasProducer
                    ? "Per il criterio 60 e 40 serve almeno un Produttore o Prosumer tra i soci selezionati."
                    : "Per il criterio 60 e 40 serve almeno un Consumatore tra i soci selezionati (oppure spunta «Includi i Prosumer anche nella quota Consumatori»)."}
                </p>
              )}
              <div className="mt-3 max-h-[240px] overflow-y-auto">
                {preview.allocations.map((a) => (
                  <div key={a.memberId} className="flex items-center justify-between gap-3 border-t border-[#4a5f34]/20 py-1.5 text-sm">
                    <span>
                      {a.name}{" "}
                      <span className="ml-1 border border-[#241c16]/25 bg-white/70 px-1.5 py-0.5 text-[12.5px] uppercase tracking-wide text-[#44392f]">
                        {ROLE_LABELS[a.role]}
                      </span>
                    </span>
                    <span className="text-[#44392f]">{formatNumber(a.percentage)}%</span>
                    <strong>{formatCurrency(a.amount)}</strong>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[12px] text-[#44392f]">
                La somma delle quote quadra al centesimo. Controlla IBAN e importi prima di salvare: lo storico conserva la fotografia dei dati al momento del riparto.
              </p>
            </div>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving || !canSave}
        className="w-full bg-[#241c16] px-4 py-3 text-[13px] font-semibold uppercase tracking-[0.07em] text-[#faf5e8] disabled:opacity-50"
      >
        {saving ? "Salvataggio…" : "Salva riparto nello storico"}
      </button>
    </form>
  );
}
