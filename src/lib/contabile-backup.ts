import { db } from "@/db";
import {
  contabileAllocations,
  contabileDistributions,
  contabileMembers,
  contabileUsers,
} from "@/db/schema";
import { ensureContabileTables } from "@/lib/contabile-db";

// Backup del Contabile in formato JSON (per WhatsApp / chiavetta / passaggio
// di consegne). Accetta in lettura ANCHE i backup di Cantabile
// (format: "cer-riparto-tip-backup") per la migrazione.

export const BACKUP_FORMAT = "versilia-watt-contabile-backup";
export const BACKUP_VERSION = 1;
const CANTABILE_FORMAT = "cer-riparto-tip-backup";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type BackupUser = {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  role: "admin" | "operator";
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type BackupMember = {
  id: string;
  name: string;
  email: string | null;
  pod: string | null;
  iban: string | null;
  codiceFiscale: string | null;
  role: "consumer" | "producer" | "prosumer";
  sharedEnergyKwh: string;
  active: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type BackupDistribution = {
  id: string;
  title: string;
  referencePeriod: string;
  paymentDate: string | null;
  grossAmount: string;
  reservePercent: string;
  reserveAmount: string;
  netAmount: string;
  method: string;
  recipientCount: number;
  notes: string | null;
  cellsJson: string | null;
  createdAt: Date;
};

type BackupAllocation = {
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
  createdAt: Date;
};

export type ContabileBackup = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  application: "Versilia Watt · Contabile";
  data: {
    users: BackupUser[];
    members: BackupMember[];
    distributions: BackupDistribution[];
    allocations: BackupAllocation[];
  };
};

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Il file di backup contiene una struttura non valida.");
  }
  return value as Record<string, unknown>;
}

function array(value: unknown, field: string) {
  if (!Array.isArray(value)) throw new Error(`Il campo ${field} del backup non è valido.`);
  if (value.length > 200_000) throw new Error(`Il campo ${field} contiene troppi record.`);
  return value;
}

function text(value: unknown, field: string, maxLength: number) {
  if (typeof value !== "string") throw new Error(`Il campo ${field} non è valido.`);
  const result = value.trim();
  if (result.length > maxLength) throw new Error(`Il campo ${field} è troppo lungo.`);
  return result;
}

function nullableText(value: unknown, field: string, maxLength: number): string | null {
  if (value === null || value === undefined || value === "") return null;
  return text(value, field, maxLength);
}

function uuid(value: unknown, field: string) {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    throw new Error(`Un identificativo in ${field} non è valido.`);
  }
  return value.toLowerCase();
}

function nullableUuid(value: unknown, field: string) {
  if (value === null || value === undefined || value === "") return null;
  return uuid(value, field);
}

function bool(value: unknown, field: string) {
  if (typeof value !== "boolean") throw new Error(`Il campo ${field} non è valido.`);
  return value;
}

function integer(value: unknown, field: string) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || number < 0 || number > 1_000_000) {
    throw new Error(`Il campo ${field} non è valido.`);
  }
  return number;
}

function numeric(value: unknown, field: string) {
  const raw = typeof value === "number" ? String(value) : value;
  if (typeof raw !== "string" || raw.trim() === "") {
    throw new Error(`Il campo ${field} non è valido.`);
  }
  const number = Number(raw);
  if (!Number.isFinite(number) || Math.abs(number) > 1_000_000_000_000) {
    throw new Error(`Il campo ${field} non è valido.`);
  }
  return raw;
}

function timestamp(value: unknown, field: string) {
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error(`La data in ${field} non è valida.`);
  return date;
}

function paymentDate(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Una data di erogazione nel backup non è valida.");
  }
  return value;
}

function ensureUnique(ids: string[], field: string) {
  const unique = new Set(ids);
  if (unique.size !== ids.length) {
    throw new Error(`Il backup contiene identificativi duplicati in ${field}.`);
  }
  return unique;
}

function parseUsers(value: unknown): BackupUser[] {
  return array(value, "users").map((entry, index) => {
    const row = record(entry);
    const role = row.role;
    if (role !== "admin" && role !== "operator") {
      throw new Error(`Il ruolo dell'utente ${index + 1} non è valido.`);
    }
    const username = text(row.username, "username", 64).toLowerCase();
    if (!/^[a-z0-9._@-]{3,64}$/.test(username)) {
      throw new Error(`Il nome utente ${username || index + 1} non è valido.`);
    }
    const passwordHash = text(row.passwordHash, "passwordHash", 500);
    if (!passwordHash.startsWith("scrypt$")) {
      throw new Error(`L'hash password dell'utente ${username} non è valido.`);
    }
    return {
      id: uuid(row.id, "users"),
      username,
      displayName: text(row.displayName, "displayName", 120),
      passwordHash,
      role,
      active: bool(row.active, "active"),
      createdAt: timestamp(row.createdAt, "createdAt"),
      updatedAt: timestamp(row.updatedAt, "updatedAt"),
    };
  });
}

function parseMembers(value: unknown): BackupMember[] {
  return array(value, "members").map((entry) => {
    const row = record(entry);
    const role = row.role;
    if (role !== "consumer" && role !== "producer" && role !== "prosumer") {
      throw new Error("Una tipologia socio nel backup non è valida.");
    }
    return {
      id: uuid(row.id, "members"),
      name: text(row.name, "name", 240),
      email: nullableText(row.email, "email", 240),
      pod: nullableText(row.pod, "pod", 80),
      // Cantabile non aveva IBAN/CF: in migrazione restano vuoti.
      iban: nullableText(row.iban, "iban", 40),
      codiceFiscale: nullableText(row.codiceFiscale ?? row.codice_fiscale, "codiceFiscale", 20),
      role,
      sharedEnergyKwh: numeric(row.sharedEnergyKwh, "sharedEnergyKwh"),
      active: bool(row.active, "active"),
      notes: nullableText(row.notes, "notes", 4000),
      createdAt: timestamp(row.createdAt, "createdAt"),
      updatedAt: timestamp(row.updatedAt, "updatedAt"),
    };
  });
}

function parseDistributions(value: unknown): BackupDistribution[] {
  return array(value, "distributions").map((entry) => {
    const row = record(entry);
    const method = String(row.method ?? "");
    if (!["equal", "energy", "custom", "split_60_40", "split_60_40_energy", "cells"].includes(method)) {
      throw new Error("Un criterio di riparto nel backup non è valido.");
    }
    return {
      id: uuid(row.id, "distributions"),
      title: text(row.title, "title", 300),
      referencePeriod: text(row.referencePeriod, "referencePeriod", 200),
      paymentDate: paymentDate(row.paymentDate),
      grossAmount: numeric(row.grossAmount, "grossAmount"),
      reservePercent: numeric(row.reservePercent, "reservePercent"),
      reserveAmount: numeric(row.reserveAmount, "reserveAmount"),
      netAmount: numeric(row.netAmount, "netAmount"),
      method,
      recipientCount: integer(row.recipientCount, "recipientCount"),
      notes: nullableText(row.notes, "notes", 4000),
      cellsJson: nullableText(row.cellsJson ?? row.cells_json, "cellsJson", 200_000),
      createdAt: timestamp(row.createdAt, "createdAt"),
    };
  });
}

function parseAllocations(value: unknown): BackupAllocation[] {
  return array(value, "allocations").map((entry) => {
    const row = record(entry);
    return {
      id: uuid(row.id, "allocations"),
      distributionId: uuid(row.distributionId, "distributionId"),
      memberId: nullableUuid(row.memberId, "memberId"),
      memberName: text(row.memberName, "memberName", 240),
      memberEmail: nullableText(row.memberEmail, "memberEmail", 240),
      memberPod: nullableText(row.memberPod, "memberPod", 80),
      memberIban: nullableText(row.memberIban, "memberIban", 40),
      memberCodiceFiscale: nullableText(
        row.memberCodiceFiscale ?? row.member_codice_fiscale,
        "memberCodiceFiscale",
        20,
      ),
      energyKwh: numeric(row.energyKwh, "energyKwh"),
      weight: numeric(row.weight, "weight"),
      percentage: numeric(row.percentage, "percentage"),
      amount: numeric(row.amount, "amount"),
      createdAt: timestamp(row.createdAt, "createdAt"),
    };
  });
}

export function validateBackup(input: unknown): ContabileBackup {
  const root = record(input);
  const isCantabile = root.format === CANTABILE_FORMAT;
  if (root.format !== BACKUP_FORMAT && !isCantabile) {
    throw new Error(
      "Il file non è un backup del Contabile (né di Versilia Watt né di Cantabile).",
    );
  }
  if (!isCantabile && root.version !== BACKUP_VERSION) {
    throw new Error("Versione di backup non supportata.");
  }
  const data = record(root.data);
  const users = parseUsers(data.users);
  const members = parseMembers(data.members);
  const distributions = parseDistributions(data.distributions);
  const allocations = parseAllocations(data.allocations);

  if (users.length === 0) throw new Error("Il backup non contiene alcun account utente.");
  if (!users.some((u) => u.role === "admin" && u.active)) {
    throw new Error("Il backup non contiene un amministratore attivo.");
  }
  ensureUnique(users.map((u) => u.id), "users");
  const usernames = new Set(users.map((u) => u.username));
  if (usernames.size !== users.length) {
    throw new Error("Il backup contiene nomi utente duplicati.");
  }
  const memberIds = ensureUnique(members.map((m) => m.id), "members");
  const distributionIds = ensureUnique(distributions.map((d) => d.id), "distributions");
  ensureUnique(allocations.map((a) => a.id), "allocations");
  for (const allocation of allocations) {
    if (!distributionIds.has(allocation.distributionId)) {
      throw new Error("Una quota nel backup punta a un riparto inesistente.");
    }
    if (allocation.memberId && !memberIds.has(allocation.memberId)) {
      throw new Error("Una quota nel backup punta a un socio inesistente.");
    }
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    application: "Versilia Watt · Contabile",
    data: { users, members, distributions, allocations },
  };
}

export async function createBackup(): Promise<ContabileBackup> {
  await ensureContabileTables();
  const [users, members, distributions, allocations] = await Promise.all([
    db.select().from(contabileUsers),
    db.select().from(contabileMembers),
    db.select().from(contabileDistributions),
    db.select().from(contabileAllocations),
  ]);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    application: "Versilia Watt · Contabile",
    data: {
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        displayName: u.displayName,
        passwordHash: u.passwordHash,
        role: u.role === "admin" ? "admin" : "operator",
        active: u.active,
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      })),
      members: members.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        pod: m.pod,
        iban: m.iban,
        codiceFiscale: m.codiceFiscale,
        role: m.role as "consumer" | "producer" | "prosumer",
        sharedEnergyKwh: m.sharedEnergyKwh,
        active: m.active,
        notes: m.notes,
        createdAt: m.createdAt,
        updatedAt: m.updatedAt,
      })),
      distributions: distributions.map((d) => ({
        id: d.id,
        title: d.title,
        referencePeriod: d.referencePeriod,
        paymentDate: d.paymentDate,
        grossAmount: d.grossAmount,
        reservePercent: d.reservePercent,
        reserveAmount: d.reserveAmount,
        netAmount: d.netAmount,
        method: d.method,
        recipientCount: d.recipientCount,
        notes: d.notes,
        cellsJson: d.cellsJson ?? null,
        createdAt: d.createdAt,
      })),
      allocations: allocations.map((a) => ({
        id: a.id,
        distributionId: a.distributionId,
        memberId: a.memberId,
        memberName: a.memberName,
        memberEmail: a.memberEmail,
        memberPod: a.memberPod,
        memberIban: a.memberIban,
        memberCodiceFiscale: a.memberCodiceFiscale,
        energyKwh: a.energyKwh,
        weight: a.weight,
        percentage: a.percentage,
        amount: a.amount,
        createdAt: a.createdAt,
      })),
    },
  };
}

/** Ripristino completo: sostituisce utenti, soci, riparti e quote. */
export async function restoreBackup(backup: ContabileBackup) {
  await ensureContabileTables();
  await db.transaction(async (tx) => {
    await tx.delete(contabileAllocations);
    await tx.delete(contabileDistributions);
    await tx.delete(contabileMembers);
    await tx.delete(contabileUsers);
    if (backup.data.users.length > 0) {
      await tx.insert(contabileUsers).values(
        backup.data.users.map((u) => ({
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          passwordHash: u.passwordHash,
          role: u.role,
          active: u.active,
          createdAt: u.createdAt,
          updatedAt: u.updatedAt,
        })),
      );
    }
    if (backup.data.members.length > 0) {
      await tx.insert(contabileMembers).values(
        backup.data.members.map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          pod: m.pod,
          iban: m.iban,
          codiceFiscale: m.codiceFiscale,
          role: m.role,
          sharedEnergyKwh: m.sharedEnergyKwh,
          active: m.active,
          notes: m.notes,
          createdAt: m.createdAt,
          updatedAt: m.updatedAt,
        })),
      );
    }
    if (backup.data.distributions.length > 0) {
      await tx.insert(contabileDistributions).values(
        backup.data.distributions.map((d) => ({
          id: d.id,
          title: d.title,
          referencePeriod: d.referencePeriod,
          paymentDate: d.paymentDate,
          grossAmount: d.grossAmount,
          reservePercent: d.reservePercent,
          reserveAmount: d.reserveAmount,
          netAmount: d.netAmount,
          method: d.method,
          recipientCount: d.recipientCount,
          notes: d.notes,
          cellsJson: d.cellsJson ?? null,
          createdAt: d.createdAt,
        })),
      );
    }
    if (backup.data.allocations.length > 0) {
      await tx.insert(contabileAllocations).values(
        backup.data.allocations.map((a) => ({
          id: a.id,
          distributionId: a.distributionId,
          memberId: a.memberId,
          memberName: a.memberName,
          memberEmail: a.memberEmail,
          memberPod: a.memberPod,
          memberIban: a.memberIban,
          memberCodiceFiscale: a.memberCodiceFiscale,
          energyKwh: a.energyKwh,
          weight: a.weight,
          percentage: a.percentage,
          amount: a.amount,
          createdAt: a.createdAt,
        })),
      );
    }
  });
}
