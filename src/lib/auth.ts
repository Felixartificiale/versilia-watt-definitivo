import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { members } from "@/db/schema";

// Chiave che firma le sessioni dei soci. Senza AUTH_SECRET si ricava da DATABASE_URL,
// che è segreta: mai un valore fisso nel codice, che chiunque potrebbe leggere.
const SECRET =
  process.env.AUTH_SECRET?.trim() ||
  createHash("sha256").update(`sessioni-soci:${process.env.DATABASE_URL}`).digest("hex");
const COOKIE = "vw_sessione";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 giorni

export type SessionMember = { id: number; name: string; email: string; role: string };

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("hex");
}

export function createSessionToken(memberId: number): string {
  const expires = Date.now() + MAX_AGE * 1000;
  const payload = `${memberId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, expires, signature] = parts;
  if (sign(`${id}.${expires}`) !== signature) return null;
  if (Number(expires) < Date.now()) return null;
  const memberId = Number(id);
  return Number.isInteger(memberId) && memberId > 0 ? memberId : null;
}

export async function setSessionCookie(memberId: number): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, createSessionToken(memberId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getCurrentMember(): Promise<SessionMember | null> {
  const store = await cookies();
  const memberId = readSessionToken(store.get(COOKIE)?.value);
  if (!memberId) return null;
  const [row] = await db
    .select({ id: members.id, name: members.name, email: members.email, role: members.role })
    .from(members)
    .where(eq(members.id, memberId))
    .limit(1);
  return row ?? null;
}

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value);
}
