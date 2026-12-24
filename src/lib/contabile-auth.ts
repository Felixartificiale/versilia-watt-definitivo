import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { contabileUsers, type ContabileUser } from "@/db/schema";
import {
  passwordPredefinitaInUso,
  puoVedereDatiRiservati,
  redazioneAutenticata,
} from "@/lib/redazione";

// Contabile: accessi separati dalla Redazione e dai soci del sito.
// - La Redazione (capo redattore) è la cassaforte: crea e gestisce gli
//   account dei contabili e l'archivio soci con IBAN/CF.
// - I contabili entrano in /contabile con username/password propri.
// Formato hash compatibile con Cantabile (scrypt$salt$hash), così i backup
// di Cantabile si possono importare senza ricreare le password.

const COOKIE = "vw_contabile";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 giorni

export type SessionContabileUser = {
  id: string;
  username: string;
  displayName: string;
  role: "admin" | "operator";
};

function secret(): string {
  const configured = process.env.CONTABILE_SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;
  const authSecret = process.env.AUTH_SECRET?.trim();
  if (authSecret && authSecret.length >= 16) return authSecret;
  // Ultimo ripiego: derivata da DATABASE_URL (segreta), mai un valore fisso.
  return createHash("sha256")
    .update(`contabile:${process.env.DATABASE_URL ?? "senza-database"}`)
    .digest("hex");
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

export function createContabileToken(userId: string): string {
  const expires = Date.now() + MAX_AGE * 1000;
  const payload = `${userId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readContabileToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, expires, signature] = parts;
  if (sign(`${id}.${expires}`) !== signature) return null;
  if (Number(expires) < Date.now()) return null;
  return id || null;
}

// --- Password (formato Cantabile: scrypt$salt$hash) ------------------------

export function hashContabilePassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyContabilePassword(password: string, stored: string): boolean {
  try {
    const [prefix, salt, expectedHex] = stored.split("$");
    if (prefix !== "scrypt" || !salt || !expectedHex) return false;
    const expected = Buffer.from(expectedHex, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function passwordValidationMessage(password: string): string {
  if (password.length < 10) return "La password deve contenere almeno 10 caratteri.";
  if (password.length > 128) return "La password non può superare 128 caratteri.";
  if (!/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) {
    return "Usa almeno una lettera e un numero nella password.";
  }
  return "";
}

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function usernameValidationMessage(username: string): string {
  if (!/^[a-z0-9._@-]{3,64}$/.test(username)) {
    return "Il nome utente deve avere 3-64 caratteri e può contenere lettere, numeri, punto, trattino, underscore o @.";
  }
  return "";
}

// --- Sessione ---------------------------------------------------------------

export async function setContabileCookie(userId: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, createContabileToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearContabileCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export function toSessionUser(user: ContabileUser): SessionContabileUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role === "admin" ? "admin" : "operator",
  };
}

export async function getCurrentContabileUser(): Promise<SessionContabileUser | null> {
  const store = await cookies();
  const userId = readContabileToken(store.get(COOKIE)?.value);
  if (!userId) return null;
  const [row] = await db
    .select()
    .from(contabileUsers)
    .where(eq(contabileUsers.id, userId))
    .limit(1);
  if (!row || !row.active) return null;
  return toSessionUser(row);
}

/**
 * Accesso al Contabile: vale la sessione di un contabile OPPURE quella
 * della Redazione (il capo redattore entra senza un secondo login).
 * Restituisce l'utente contabile, oppure "redazione", oppure null.
 *
 * La via della Redazione pretende che la password non sia quella predefinita:
 * versilia2026 è scritta nel repository pubblico, quindi finché fosse in uso
 * chiunque potrebbe leggere l'archivio soci con IBAN e codici fiscali.
 */
export type ContabileAccess =
  | { tipo: "contabile"; user: SessionContabileUser }
  | { tipo: "redazione" };

export async function getContabileAccess(): Promise<ContabileAccess | null> {
  const user = await getCurrentContabileUser();
  if (user) return { tipo: "contabile", user };
  if (await puoVedereDatiRiservati()) return { tipo: "redazione" };
  return null;
}

/** Vero per la Redazione (capo) e per un amministratore del Contabile; falso per un semplice operatore. */
export function puoOperazioniRiservate(access: ContabileAccess | null): boolean {
  if (!access) return false;
  return access.tipo === "redazione" || access.user.role === "admin";
}

const MESSAGGIO_PASSWORD_PREDEFINITA =
  "La Redazione sta ancora usando la password predefinita, che è scritta nel codice pubblico del sito. " +
  "Per proteggere IBAN e codici fiscali il Contabile resta chiuso: imposta la variabile REDAZIONE_PASSWORD su Vercel e riprova.";

export async function bloccaSeNonContabile(): Promise<NextResponse | null> {
  if (await getContabileAccess()) return null;
  // Distingue il caso "dentro la Redazione ma con password pubblica" dal semplice
  // "non sei entrato": così chi legge sa esattamente cosa sistemare.
  if ((await redazioneAutenticata()) && passwordPredefinitaInUso()) {
    return NextResponse.json({ error: MESSAGGIO_PASSWORD_PREDEFINITA }, { status: 403 });
  }
  return NextResponse.json(
    { error: "Accesso riservato: entra in Contabile con il tuo account, oppure in Redazione." },
    { status: 401 },
  );
}

/**
 * Blocca le operazioni distruttive o sensibili (eliminazioni soci/riparti)
 * agli operatori contabili: passano solo Redazione o Amministratore.
 */
export async function bloccaSeSoloOperatore(
  messaggio = "Questa operazione è riservata alla Redazione o a un amministratore del Contabile.",
): Promise<NextResponse | null> {
  const blocco = await bloccaSeNonContabile();
  if (blocco) return blocco;
  const access = await getContabileAccess();
  if (puoOperazioniRiservate(access)) return null;
  return NextResponse.json({ error: messaggio }, { status: 403 });
}

/**
 * Solo la Redazione (cassaforte) può gestire gli account dei contabili e
 * l'archivio soci. Serve anche una password vera, non quella predefinita.
 */
export async function bloccaSeNonRedazione(): Promise<NextResponse | null> {
  if ((await redazioneAutenticata()) && passwordPredefinitaInUso()) {
    return NextResponse.json({ error: MESSAGGIO_PASSWORD_PREDEFINITA }, { status: 403 });
  }
  if (await puoVedereDatiRiservati()) return null;
  return NextResponse.json(
    { error: "Questa operazione è riservata alla Redazione (cassaforte del Contabile)." },
    { status: 403 },
  );
}
