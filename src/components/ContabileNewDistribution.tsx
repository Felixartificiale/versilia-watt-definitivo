"use client";

import { useMemo, useState } from "react";
import {
  calculatePreview,
  formatCurrency,
  formatNumber,
  METHOD_LABELS,
  parseLocalizedNumber,
  ROLE_LABELS,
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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isSplit6040 = method === "split_60_40" || method === "split_60_40_energy";

  const attivi = useMemo(() => members.filter((m) => m.active), [members]);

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
    const gross = parseLocalizedNumber(grossAmount || "0");
    const reserve = parseLocalizedNumber(reservePercent || "0");
    if (selezionati.length === 0) return null;
    return calculatePreview(gross, reserve, method, selezionati, { prosumerAlsoConsumer });
  }, [grossAmount, reservePercent, method, selezionati, prosumerAlsoConsumer]);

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

  const salva = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/contabile/distributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
        }),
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
    "mt-1 w-full border border-[#2b211a]/40 bg-white px-2.5 py-1.5 text-sm text-[#2b211a] outline-none focus:border-[#2b211a]";

  return (
    <form onSubmit={salva} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#574a3f]">Titolo *</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Riparto GSE — trimestre" className={inputClass} />
        </label>
        <label className="block">
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#574a3f]">Periodo di competenza *</span>
          <input value={referencePeriod} onChange={(e) => setReferencePeriod(e.target.value)} required placeholder="Gen–Mar 2026" className={inputClass} />
        </label>
        <label className="block">
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#574a3f]">Importo GSE (€) *</span>
          <input inputMode="decimal" value={grossAmount} onChange={(e) => setGrossAmount(e.target.value)} required placeholder="1.000,00" className={inputClass} />
        </label>
        <label className="block">
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#574a3f]">Accantonamento (%)</span>
          <input inputMode="decimal" value={reservePercent} onChange={(e) => setReservePercent(e.target.value)} className={inputClass} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#574a3f]">Criterio di riparto</span>
          <select value={method} onChange={(e) => setMethod(e.target.value as DistributionMethod)} className={inputClass}>
            {(Object.keys(METHOD_LABELS) as DistributionMethod[]).map((m) => (
              <option key={m} value={m}>{METHOD_LABELS[m]}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#574a3f]">Data di erogazione (facoltativa)</span>
          <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className={inputClass} />
        </label>
      </div>

      {isSplit6040 && (
        <label className="flex cursor-pointer items-start gap-3 border border-[#566b3f]/40 bg-[#eef3e6]/70 p-3">
          <input
            type="checkbox"
            checked={prosumerAlsoConsumer}
            onChange={(e) => setProsumerAlsoConsumer(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#566b3f]"
          />
          <span>
            <span className="block text-sm font-medium text-[#2b211a]">
              Includi i Prosumer anche nella quota Consumatori (40%)
            </span>
            <span className="mt-0.5 block text-[12px] leading-relaxed text-[#3a2f27]">
              Di default il <strong>Prosumer</strong> partecipa solo alla quota Produttori (<strong>60%</strong>), perché immette in rete l&apos;esubero al netto del proprio autoconsumo in bolletta. Spunta questa casella solo se il regolamento CER prevede che il Prosumer riceva anche una quota del 40%.
            </span>
          </span>
        </label>
      )}

      <label className="block">
        <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#574a3f]">Note</span>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputClass} resize-none`} />
      </label>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 className="headline text-sm font-semibold uppercase tracking-[0.08em]">
            Soci beneficiari ({selezionati.length} selezionati)
          </h3>
          <button type="button" onClick={selezionaTutti} className="border border-[#2b211a]/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]">
            Seleziona tutti gli attivi
          </button>
        </div>
        {attivi.length === 0 ? (
          <p className="border border-dashed border-[#2b211a]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#574a3f]">
            Nessun socio attivo: aggiungi i soci dalla scheda Soci.
          </p>
        ) : (
          <div className="max-h-[320px] overflow-y-auto border border-[#2b211a]/30 bg-white">
            {attivi.map((m) => {
              const scelta = scelte[m.id];
              return (
                <div key={m.id} className="flex flex-wrap items-center gap-3 border-b border-[#2b211a]/10 px-3 py-2">
                  <label className="flex min-w-[220px] flex-1 cursor-pointer items-center gap-2.5">
                    <input type="checkbox" checked={Boolean(scelta)} onChange={() => toggle(m)} className="h-4 w-4 accent-[#566b3f]" />
                    <span>
                      <span className="block text-sm font-medium">{m.name}</span>
                      <span className="block text-[11px] text-[#574a3f]">{ROLE_LABELS[m.role]}{m.pod ? ` · POD ${m.pod}` : ""}</span>
                    </span>
                  </label>
                  {scelta && (
                    <>
                      <label className="text-[11px] uppercase tracking-wide text-[#574a3f]">
                        kWh
                        <input
                          value={scelta.energyKwh}
                          onChange={(e) => setScelte((p) => ({ ...p, [m.id]: { ...p[m.id], energyKwh: e.target.value } }))}
                          className="ml-1 w-24 border border-[#2b211a]/30 bg-white px-2 py-1 text-sm normal-case tracking-normal"
                        />
                      </label>
                      {method === "custom" && (
                        <label className="text-[11px] uppercase tracking-wide text-[#574a3f]">
                          Peso
                          <input
                            value={scelta.customWeight}
                            onChange={(e) => setScelte((p) => ({ ...p, [m.id]: { ...p[m.id], customWeight: e.target.value } }))}
                            className="ml-1 w-20 border border-[#2b211a]/30 bg-white px-2 py-1 text-sm normal-case tracking-normal"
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
        <div className="border border-[#566b3f]/50 bg-[#eef3e6] p-4">
          <h3 className="headline text-sm font-semibold uppercase tracking-[0.08em]">Anteprima</h3>
          <div className="mt-2 grid gap-2 text-sm sm:grid-cols-4">
            <p>Lordo: <strong>{formatCurrency(preview.grossCents / 100)}</strong></p>
            <p>Accantonato: <strong>{formatCurrency(preview.reserveCents / 100)}</strong></p>
            <p>Netto da ripartire: <strong>{formatCurrency(preview.netCents / 100)}</strong></p>
            <p>Beneficiari: <strong>{selezionati.length}</strong></p>
          </div>
          {isSplit6040 && (
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 border-t border-[#566b3f]/25 pt-2 text-[13px] text-[#3a2f27]">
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
              <div key={a.memberId} className="flex items-center justify-between gap-3 border-t border-[#566b3f]/20 py-1.5 text-sm">
                <span>
                  {a.name}{" "}
                  <span className="ml-1 border border-[#2b211a]/25 bg-white/70 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-[#574a3f]">
                    {ROLE_LABELS[a.role]}
                  </span>
                </span>
                <span className="text-[#574a3f]">{formatNumber(a.percentage)}%</span>
                <strong>{formatCurrency(a.amount)}</strong>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[12px] text-[#574a3f]">
            La somma delle quote quadra al centesimo. Controlla IBAN e importi prima di salvare: lo storico conserva la fotografia dei dati al momento del riparto.
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={
          saving ||
          selezionati.length === 0 ||
          (isSplit6040 && Boolean(preview && (!preview.hasProducer || !preview.hasConsumer)))
        }
        className="w-full bg-[#2b211a] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#faf5e8] disabled:opacity-50"
      >
        {saving ? "Salvataggio…" : "Salva riparto nello storico"}
      </button>
    </form>
  );
}
