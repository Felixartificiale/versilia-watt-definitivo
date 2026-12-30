"use client";

import { useState } from "react";
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type ContabileMember,
  type MemberRole,
} from "@/lib/contabile";

interface Props {
  member: ContabileMember | null;
  open: boolean;
  onClose: () => void;
  onSaved: (member: ContabileMember) => void;
  puoDatiSensibili: boolean;
}

const inputClass =
  "mt-1 w-full border border-[#241c16]/40 bg-white px-2.5 py-1.5 text-sm text-[#241c16] outline-none focus:border-[#241c16]";

/**
 * La modale si monta già con i valori giusti: chi la usa passa una `key`
 * diversa per ogni socio (e per "nuovo"), così il form riparte pulito senza
 * bisogno di effect di inizializzazione.
 */
export default function ContabileMemberModal({
  member,
  open,
  onClose,
  onSaved,
  puoDatiSensibili,
}: Props) {
  const [name, setName] = useState(member?.name ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [pod, setPod] = useState(member?.pod ?? "");
  const [iban, setIban] = useState(member?.iban ?? "");
  const [codiceFiscale, setCodiceFiscale] = useState(member?.codiceFiscale ?? "");
  const [role, setRole] = useState<MemberRole>(member?.role ?? "consumer");
  const [energy, setEnergy] = useState(member?.sharedEnergyKwh ?? "");
  const [notes, setNotes] = useState(member?.notes ?? "");
  const [active, setActive] = useState(member ? member.active : true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const salva = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name,
        email,
        pod,
        iban,
        codiceFiscale,
        role,
        sharedEnergyKwh: energy || "0",
        notes,
        active,
      };
      const url = member ? `/api/contabile/members/${member.id}` : "/api/contabile/members";
      const res = await fetch(url, {
        method: member ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const dati = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(dati.error ?? "Salvataggio non riuscito.");
        return;
      }
      onSaved(dati as ContabileMember);
    } catch {
      setError("Errore di rete durante il salvataggio.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#241c16]/75 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="paper-texture max-h-[92vh] w-full max-w-[640px] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#241c16]/25 px-5 py-3">
          <p className="masthead text-[16px] text-[#241c16]">
            {member ? "Modifica socio" : "Nuovo socio"}
          </p>
          <button
            onClick={onClose}
            aria-label="Chiudi"
            className="flex h-8 w-8 items-center justify-center border border-[#241c16] bg-[#241c16] text-base text-[#faf5e8]"
          >
            ×
          </button>
        </div>

        <form onSubmit={salva} className="space-y-4 px-5 py-5">
          <label className="block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">
              Nome e cognome *
            </span>
            <input value={name} onChange={(e) => setName(e.target.value)} required className={inputClass} />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Codice POD</span>
              <input value={pod} onChange={(e) => setPod(e.target.value)} placeholder="IT001E00000000" className={inputClass} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">IBAN (per bonifico)</span>
              <input
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                placeholder="IT60X0542811101000000123456"
                disabled={!puoDatiSensibili}
                className={`${inputClass} disabled:opacity-50`}
              />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Codice fiscale</span>
              <input
                value={codiceFiscale}
                onChange={(e) => setCodiceFiscale(e.target.value)}
                placeholder="RSSMRA80A01H501U"
                disabled={!puoDatiSensibili}
                className={`${inputClass} disabled:opacity-50`}
              />
            </label>
          </div>
          {!puoDatiSensibili && (
            <p className="border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-2 py-1.5 text-[12px] text-[#2f251e]">
              IBAN e codice fiscale sono nella cassaforte della Redazione: qui li vedi, ma per modificarli serve la Redazione o un amministratore del Contabile.
            </p>
          )}

          <fieldset>
            <legend className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">
              Tipologia *
            </legend>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
              {(["consumer", "producer", "prosumer"] as MemberRole[]).map((r) => {
                const selected = role === r;
                return (
                  <label
                    key={r}
                    className={`flex cursor-pointer items-start gap-2.5 border px-3 py-2.5 transition-colors ${
                      selected
                        ? "border-[#4a5f34] bg-[#eef3e6]"
                        : "border-[#241c16]/30 bg-white hover:border-[#241c16]/60"
                    }`}
                  >
                    <input
                      type="radio"
                      name="memberRole"
                      value={r}
                      checked={selected}
                      onChange={() => setRole(r)}
                      className="mt-0.5 h-4 w-4 accent-[#4a5f34]"
                    />
                    <span>
                      <span className="block text-sm font-medium">{ROLE_LABELS[r]}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-[#44392f]">
                        {ROLE_DESCRIPTIONS[r]}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">
              Energia condivisa abituale (kWh)
            </span>
            <input inputMode="decimal" value={energy} onChange={(e) => setEnergy(e.target.value)} placeholder="0,000" className={inputClass} />
          </label>

          <label className="block">
            <span className="text-[12.5px] font-semibold tracking-[0.07em] uppercase text-[#44392f]">Note interne</span>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputClass} resize-none`} />
          </label>

          <label className="flex cursor-pointer items-start gap-3 border border-[#241c16]/30 bg-white p-3">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#4a5f34]" />
            <span>
              <span className="block text-sm font-medium">Socio attivo</span>
              <span className="block text-[12px] text-[#44392f]">I soci attivi vengono preselezionati nei nuovi riparti.</span>
            </span>
          </label>

          {error && (
            <p role="alert" className="border-l-2 border-[#a31621] bg-[#a31621]/5 px-2 py-1.5 text-[13px] text-[#a31621]">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-[#241c16]/20 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="border border-[#241c16]/40 px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.14em]">
              Annulla
            </button>
            <button type="submit" disabled={saving} className="bg-[#4a5f34] px-5 py-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#faf5e8] disabled:opacity-50">
              {saving ? "Salvataggio…" : member ? "Salva modifiche" : "Aggiungi socio"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
