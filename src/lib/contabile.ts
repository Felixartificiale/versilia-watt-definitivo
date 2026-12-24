// Contabile CER: tipi, formattazione e calcolo dei riparti GSE.
// Logica ripresa da Cantabile (cer.ts) e adattata a Versilia Watt,
// con l'aggiunta di IBAN e codice fiscale per i bonifici.

export type MemberRole = "consumer" | "producer" | "prosumer";
export type DistributionMethod =
  | "equal"
  | "energy"
  | "custom"
  | "split_60_40"
  | "split_60_40_energy"
  | "cells";

export type ContabileMember = {
  id: string;
  name: string;
  email: string | null;
  pod: string | null;
  iban: string | null;
  codiceFiscale: string | null;
  role: MemberRole;
  sharedEnergyKwh: string;
  active: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ContabileAllocation = {
  id: string;
  distributionId: string;
  memberId: string | null;
  memberName: string;
  memberEmail: string | null;
  memberPod: string | null;
  memberIban: string | null;
  memberCodiceFiscale: string | null;
  energyKwh: string;
  weight: string;
  percentage: string;
  amount: string;
  createdAt: string;
};

export type ContabileDistribution = {
  id: string;
  title: string;
  referencePeriod: string;
  paymentDate: string | null;
  grossAmount: string;
  reservePercent: string;
  reserveAmount: string;
  netAmount: string;
  method: DistributionMethod;
  recipientCount: number;
  notes: string | null;
  cellsJson?: string | null;
  createdAt: string;
  allocations?: ContabileAllocation[];
};

export type ContabileUser = {
  id: string;
  username: string;
  displayName: string;
  role: "admin" | "operator";
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AuditAction =
  | "login"
  | "login_failed"
  | "password_changed"
  | "member_created"
  | "member_updated"
  | "member_deleted"
  | "members_csv_exported"
  | "distribution_created"
  | "distribution_deleted"
  | "distribution_csv_exported"
  | "user_created"
  | "user_updated"
  | "user_deleted"
  | "backup_exported"
  | "backup_imported";

export type ContabileAuditEntry = {
  id: string;
  createdAt: string;
  actorType: "redazione" | "contabile";
  actorUsername: string;
  actorName: string;
  actorRole: "redazione" | "admin" | "operator";
  action: AuditAction | string;
  targetType: string | null;
  targetId: string | null;
  targetLabel: string | null;
  details: string | null;
};

export type RecipientInput = {
  memberId: string;
  energyKwh: number;
  customWeight: number;
};

export const METHOD_LABELS: Record<DistributionMethod, string> = {
  equal: "Quote uguali",
  energy: "Energia condivisa",
  custom: "Quote personalizzate",
  split_60_40: "60 e 40 (quote uguali)",
  split_60_40_energy: "60 e 40 (a kWh)",
  cells: "A celle (produttore + consumatori agganciati)",
};

export const ROLE_LABELS: Record<MemberRole, string> = {
  consumer: "Consumatore",
  producer: "Produttore",
  prosumer: "Prosumer",
};

export const ROLE_DESCRIPTIONS: Record<MemberRole, string> = {
  consumer: "Preleva energia dalla rete",
  producer: "Solo impianto che immette in rete",
  prosumer: "Autoconsuma e immette l'esubero in rete",
};

export const USER_ROLE_LABELS: Record<"admin" | "operator", string> = {
  admin: "Amministratore",
  operator: "Operatore (contabile)",
};

export const AUDIT_ACTOR_ROLE_LABELS: Record<string, string> = {
  redazione: "Redazione (capo)",
  admin: "Amministratore",
  operator: "Operatore",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  login: "Accesso al Contabile",
  login_failed: "Tentativo accesso fallito",
  password_changed: "Cambio password personale",
  member_created: "Socio aggiunto",
  member_updated: "Socio modificato",
  member_deleted: "Socio eliminato",
  members_csv_exported: "Esportazione CSV soci",
  distribution_created: "Riparto salvato",
  distribution_deleted: "Riparto eliminato",
  distribution_csv_exported: "Download CSV bonifici",
  user_created: "Account contabile creato",
  user_updated: "Account contabile modificato",
  user_deleted: "Account contabile eliminato",
  backup_exported: "Backup JSON scaricato",
  backup_imported: "Backup JSON ripristinato",
};

export const currencyFormatter = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
});

export function formatCurrency(value: number | string) {
  return currencyFormatter.format(Number(value) || 0);
}

export function formatNumber(value: number | string, digits = 2) {
  return new Intl.NumberFormat("it-IT", {
    maximumFractionDigits: digits,
  }).format(Number(value) || 0);
}

export function formatDate(value: string | null) {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function parseLocalizedNumber(value: string | number) {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const normalized = value.trim().replace(/\s/g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function splitAmount(totalCents: number, weights: number[]) {
  if (weights.length === 0) return [];
  const safeWeights = weights.map((weight) =>
    Number.isFinite(weight) && weight > 0 ? weight : 0,
  );
  const totalWeight = safeWeights.reduce((sum, weight) => sum + weight, 0);
  if (totalWeight <= 0) return safeWeights.map(() => 0);

  const exact = safeWeights.map((weight) => (totalCents * weight) / totalWeight);
  const result = exact.map(Math.floor);
  let remainder = totalCents - result.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  let cursor = 0;
  while (remainder > 0) {
    result[order[cursor % order.length].index] += 1;
    remainder -= 1;
    cursor += 1;
  }
  return result;
}

export type CalculatePreviewOptions = {
  /**
   * Nel criterio 60/40, di default il Prosumer entra SOLO nella quota
   * Produttori (60%), perché immette in rete l'esubero al netto del proprio
   * autoconsumo fisico in sito. Impostando `true`, il Prosumer partecipa
   * anche alla quota Consumatori (40%).
   */
  prosumerAlsoConsumer?: boolean;
};

export function isProducerRole(role: MemberRole) {
  return role === "producer" || role === "prosumer";
}

export function isConsumerRole(role: MemberRole, prosumerAlsoConsumer = false) {
  return role === "consumer" || (prosumerAlsoConsumer && role === "prosumer");
}

export function calculatePreview<
  T extends RecipientInput & {
    name: string;
    role: MemberRole;
    email?: string | null;
    pod?: string | null;
    iban?: string | null;
    codiceFiscale?: string | null;
  },
>(
  grossAmount: number,
  reservePercent: number,
  method: DistributionMethod,
  recipients: T[],
  options?: CalculatePreviewOptions,
) {
  const prosumerAlsoConsumer = Boolean(options?.prosumerAlsoConsumer);
  const grossCents = Math.max(0, Math.round(grossAmount * 100));
  const boundedReserve = Math.min(100, Math.max(0, reservePercent));
  const reserveCents = Math.round((grossCents * boundedReserve) / 100);
  const netCents = grossCents - reserveCents;
  const producerIndexes = recipients.flatMap((recipient, index) =>
    isProducerRole(recipient.role) ? [index] : [],
  );
  const consumerIndexes = recipients.flatMap((recipient, index) =>
    isConsumerRole(recipient.role, prosumerAlsoConsumer) ? [index] : [],
  );
  const prosumerCount = recipients.filter((r) => r.role === "prosumer").length;
  const hasProducer = producerIndexes.length > 0;
  const hasConsumer = consumerIndexes.length > 0;

  let weights: number[];
  let amountCents: number[];
  let producerPoolCents = 0;
  let consumerPoolCents = 0;

  if (method === "split_60_40" || method === "split_60_40_energy") {
    const byEnergy = method === "split_60_40_energy";
    producerPoolCents = Math.round((netCents * 60) / 100);
    consumerPoolCents = netCents - producerPoolCents;

    const rawProducerWeights = producerIndexes.map((idx) =>
      byEnergy ? Math.max(0, recipients[idx].energyKwh) : 1,
    );
    const rawConsumerWeights = consumerIndexes.map((idx) =>
      byEnergy ? Math.max(0, recipients[idx].energyKwh) : 1,
    );
    const prodSum = rawProducerWeights.reduce((a, b) => a + b, 0);
    const consSum = rawConsumerWeights.reduce((a, b) => a + b, 0);

    const producerAmounts = splitAmount(
      producerPoolCents,
      prodSum > 0 ? rawProducerWeights : producerIndexes.map(() => 1),
    );
    const consumerAmounts = splitAmount(
      consumerPoolCents,
      consSum > 0 ? rawConsumerWeights : consumerIndexes.map(() => 1),
    );

    amountCents = recipients.map(() => 0);
    producerIndexes.forEach((recipientIndex, shareIndex) => {
      amountCents[recipientIndex] += producerAmounts[shareIndex];
    });
    consumerIndexes.forEach((recipientIndex, shareIndex) => {
      amountCents[recipientIndex] += consumerAmounts[shareIndex];
    });
    weights = recipients.map((r) => (byEnergy ? Math.max(0, r.energyKwh) : 1));
  } else {
    weights = recipients.map((recipient) => {
      if (method === "equal") return 1;
      if (method === "energy") return Math.max(0, recipient.energyKwh);
      return Math.max(0, recipient.customWeight);
    });
    amountCents = splitAmount(netCents, weights);
  }

  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

  return {
    grossCents,
    reserveCents,
    netCents,
    totalWeight,
    producerPoolCents,
    consumerPoolCents,
    hasProducer,
    hasConsumer,
    producerCount: producerIndexes.length,
    consumerCount: consumerIndexes.length,
    prosumerCount,
    prosumerAlsoConsumer,
    allocations: recipients.map((recipient, index) => ({
      ...recipient,
      weight: weights[index],
      percentage:
        method === "split_60_40" || method === "split_60_40_energy"
          ? netCents > 0
            ? (amountCents[index] / netCents) * 100
            : 0
          : totalWeight > 0
            ? (weights[index] / totalWeight) * 100
            : 0,
      amount: amountCents[index] / 100,
    })),
  };
}

// --- Riparto a celle (produttore + consumatori agganciati) -----------------

export type CellInput = {
  id: string;
  name: string;
  /** Totale pagato dal GSE per questa cella (€). */
  gseAmount: number;
  /** Percentuale spettante da ripartire nella cella (0..100, default 100). */
  sharePercent: number;
  /** Se true: 60% al produttore della cella, 40% ai consumatori agganciati. */
  useSplit6040: boolean;
  /** Come dividere la quota consumatori (o l'intera cella se non 60/40). */
  consumerMode: "equal" | "energy";
  producerId: string | null;
  consumerIds: string[];
};

export type CellMemberRef = {
  memberId: string;
  name: string;
  role: MemberRole;
  email?: string | null;
  pod?: string | null;
  iban?: string | null;
  codiceFiscale?: string | null;
  energyKwh: number;
};

export type SavedCellSummary = {
  name: string;
  gseAmount: number;
  sharePercent: number;
  netAmount: number;
  reserveAmount: number;
  useSplit6040: boolean;
  consumerMode: "equal" | "energy";
  producerId: string | null;
  producerName: string | null;
  producerAmount: number;
  consumers: Array<{ memberId: string; name: string; amount: number; percentage: number }>;
};

export function calculateCellsPreview(
  cells: CellInput[],
  membersById: Map<string, CellMemberRef>,
) {
  let grossCents = 0;
  let netCents = 0;
  const totalsByMember = new Map<
    string,
    { member: CellMemberRef; amountCents: number; weight: number }
  >();
  const cellSummaries: SavedCellSummary[] = [];
  const invalidCells: Array<{ index: number; name: string; reason: string }> = [];

  const addMemberCents = (member: CellMemberRef, cents: number, weight: number) => {
    const existing = totalsByMember.get(member.memberId);
    if (existing) {
      existing.amountCents += cents;
      existing.weight += weight;
    } else {
      totalsByMember.set(member.memberId, { member, amountCents: cents, weight });
    }
  };

  cells.forEach((cell, index) => {
    const label = cell.name.trim() || `Cella ${index + 1}`;
    const cellGrossCents = Math.max(0, Math.round(cell.gseAmount * 100));
    const boundedShare = Math.min(100, Math.max(0, cell.sharePercent));
    const cellNetCents = Math.round((cellGrossCents * boundedShare) / 100);
    const cellReserveCents = cellGrossCents - cellNetCents;

    grossCents += cellGrossCents;
    netCents += cellNetCents;

    const producer = cell.producerId ? (membersById.get(cell.producerId) ?? null) : null;
    const seenConsumers = new Set<string>();
    const consumers: CellMemberRef[] = [];
    for (const cid of cell.consumerIds) {
      if (!cid || cid === cell.producerId || seenConsumers.has(cid)) continue;
      const found = membersById.get(cid);
      if (found) {
        seenConsumers.add(cid);
        consumers.push(found);
      }
    }

    let producerCents = 0;
    let consumerAmounts: number[] = consumers.map(() => 0);

    if (cellGrossCents <= 0) {
      invalidCells.push({
        index,
        name: label,
        reason: "Inserisci il totale ricevuto dal GSE (maggiore di zero).",
      });
    } else if (cellNetCents <= 0) {
      invalidCells.push({
        index,
        name: label,
        reason: "La percentuale spettante deve essere maggiore di zero.",
      });
    } else if (cell.useSplit6040) {
      if (!producer) {
        invalidCells.push({
          index,
          name: label,
          reason: "Seleziona il produttore (o prosumer) della cella per il 60/40.",
        });
      } else if (consumers.length === 0) {
        invalidCells.push({
          index,
          name: label,
          reason: "Aggancia almeno un consumatore alla cella per il 40%.",
        });
      } else {
        producerCents = Math.round((cellNetCents * 60) / 100);
        const consumersPoolCents = cellNetCents - producerCents;
        const rawWeights = consumers.map((c) =>
          cell.consumerMode === "energy" ? Math.max(0, c.energyKwh) : 1,
        );
        const sumW = rawWeights.reduce((a, b) => a + b, 0);
        const effWeights = sumW > 0 ? rawWeights : consumers.map(() => 1);
        consumerAmounts = splitAmount(consumersPoolCents, effWeights);

        addMemberCents(producer, producerCents, producerCents);
        consumers.forEach((c, idx) => {
          addMemberCents(c, consumerAmounts[idx], consumerAmounts[idx]);
        });
      }
    } else {
      const participants: CellMemberRef[] = [...(producer ? [producer] : []), ...consumers];
      if (participants.length === 0) {
        invalidCells.push({
          index,
          name: label,
          reason: "Seleziona almeno un socio nella cella.",
        });
      } else {
        const rawWeights = participants.map((p) =>
          cell.consumerMode === "energy" ? Math.max(0, p.energyKwh) : 1,
        );
        const sumW = rawWeights.reduce((a, b) => a + b, 0);
        const effWeights = sumW > 0 ? rawWeights : participants.map(() => 1);
        const shares = splitAmount(cellNetCents, effWeights);
        let cursor = 0;
        if (producer) {
          producerCents = shares[cursor++];
          addMemberCents(producer, producerCents, producerCents);
        }
        consumerAmounts = consumers.map((c) => {
          const amt = shares[cursor++];
          addMemberCents(c, amt, amt);
          return amt;
        });
      }
    }

    cellSummaries.push({
      name: label,
      gseAmount: cellGrossCents / 100,
      sharePercent: boundedShare,
      netAmount: cellNetCents / 100,
      reserveAmount: cellReserveCents / 100,
      useSplit6040: cell.useSplit6040,
      consumerMode: cell.consumerMode,
      producerId: producer?.memberId ?? null,
      producerName: producer?.name ?? null,
      producerAmount: producerCents / 100,
      consumers: consumers.map((c, idx) => ({
        memberId: c.memberId,
        name: c.name,
        amount: (consumerAmounts[idx] ?? 0) / 100,
        percentage: cellNetCents > 0 ? ((consumerAmounts[idx] ?? 0) / cellNetCents) * 100 : 0,
      })),
    });
  });

  const reserveCents = grossCents - netCents;
  const reservePercent = grossCents > 0 ? (reserveCents / grossCents) * 100 : 0;

  const allocations = Array.from(totalsByMember.values())
    .sort((a, b) => a.member.name.localeCompare(b.member.name, "it"))
    .map(({ member, amountCents, weight }) => ({
      ...member,
      weight,
      percentage: netCents > 0 ? (amountCents / netCents) * 100 : 0,
      amount: amountCents / 100,
    }));

  return {
    grossCents,
    reserveCents,
    reservePercent,
    netCents,
    cellSummaries,
    invalidCells,
    isValid: cells.length > 0 && invalidCells.length === 0 && allocations.length > 0 && netCents > 0,
    allocations,
  };
}

// --- Dati sensibili: IBAN e codice fiscale ---------------------------------

export function normaliseIban(value: string) {
  return value.replace(/\s/g, "").toUpperCase();
}

export function normaliseCodiceFiscale(value: string) {
  return value.replace(/\s/g, "").toUpperCase();
}

/** Controllo leggero sul formato IBAN (paese + 2 cifre + BBAN). Non sostituisce la verifica bancaria. */
export function ibanValido(value: string): boolean {
  const iban = normaliseIban(value);
  return /^[A-Z]{2}\d{2}[A-Z0-9]{5,30}$/.test(iban);
}

/** Controllo leggero sul formato del codice fiscale italiano (16 caratteri). */
export function codiceFiscaleValido(value: string): boolean {
  const cf = normaliseCodiceFiscale(value);
  return /^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/.test(cf);
}

export function formatIban(value: string | null | undefined) {
  if (!value) return "—";
  return normaliseIban(value).replace(/(.{4})/g, "$1 ").trim();
}

function csvCell(value: string | number | null | undefined) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function downloadCsv(
  filename: string,
  rows: Array<Record<string, string | number | null | undefined>>,
) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(csvCell).join(";"),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(";")),
  ];
  const blob = new Blob([`﻿${lines.join("\r\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function safeFilename(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
