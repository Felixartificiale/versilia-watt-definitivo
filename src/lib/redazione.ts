import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Password della Redazione: si imposta con la variabile d'ambiente
// REDAZIONE_PASSWORD. Se non è impostata vale quella predefinita qui sotto,
// che va cambiata alla prima pubblicazione.
const PREDEFINITA = "versilia2026";
const COOKIE = "vw_redazione";

export function passwordAttesa(): string {
  return process.env.REDAZIONE_PASSWORD?.trim() || PREDEFINITA;
}

export function passwordCorretta(fornita: string): boolean {
  const attesa = passwordAttesa();
  const a = createHash("sha256").update(fornita).digest();
  const b = createHash("sha256").update(attesa).digest();
  return a.length === b.length && timingSafeEqual(a, b);
}

// La sessione della redazione è un semplice gettone derivato dalla password:
// se la password cambia, le sessioni vecchie decadono da sole.
function gettone(): string {
  return createHash("sha256").update(`redazione:${passwordAttesa()}`).digest("hex");
}

export async function apriRedazione(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, gettone(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12, // 12 ore
    secure: process.env.NODE_ENV === "production",
  });
}

export async function chiudiRedazione(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function redazioneAutenticata(): Promise<boolean> {
  const store = await cookies();
  return store.get(COOKIE)?.value === gettone();
}

/** Vero se la password è ancora quella predefinita, leggibile da tutti nel codice. */
export function passwordPredefinitaInUso(): boolean {
  return passwordAttesa() === PREDEFINITA;
}

/**
 * Bozze e dati personali dei soci: serve l'accesso alla Redazione, e la password
 * predefinita non basta perché è pubblica.
 */
export async function puoVedereDatiRiservati(): Promise<boolean> {
  return !passwordPredefinitaInUso() && (await redazioneAutenticata());
}

/** Da usare in testa alle API riservate: risponde 401 se manca l'accesso, altrimenti null. */
export async function bloccaSeNonAutenticato(): Promise<NextResponse | null> {
  if (await redazioneAutenticata()) return null;
  return NextResponse.json(
    { error: "Sessione scaduta: rientra in Redazione con la password." },
    { status: 401 },
  );
}
