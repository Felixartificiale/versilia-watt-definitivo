import type { Article, Comment } from "@/db/schema";

export type { Article, Comment };

export interface PageDef {
  n: number;
  name: string;
  kind: "cover" | "section" | "last" | "back";
}

export const PAGES: PageDef[] = [
  { n: 1, name: "Prima Pagina", kind: "cover" },
  { n: 2, name: "La CER", kind: "section" },
  { n: 3, name: "Fotovoltaico", kind: "section" },
  { n: 4, name: "Risparmio", kind: "section" },
  { n: 5, name: "Territorio", kind: "section" },
  { n: 6, name: "Ambiente", kind: "section" },
  { n: 7, name: "Il Comune", kind: "section" },
  { n: 8, name: "Domande", kind: "section" },
  { n: 9, name: "Voci dei soci", kind: "section" },
  { n: 10, name: "Numeri e trasparenza", kind: "section" },
  { n: 11, name: "Agenda", kind: "section" },
  { n: 12, name: "Il Bollettino del Sole", kind: "last" },
  { n: 13, name: "Retro", kind: "back" },
  { n: 14, name: "Quarta di copertina", kind: "back" },
];

/** Pagine totali del fascicolo: sommario (0) + 14 pagine. */
export const TOTAL_PAGES = 15;
export const BOLLETTINO_PAGE = 12;
export const RETRO_PAGE = 13;
export const QUARTA_PAGE = 14;

export function pageLabel(n: number | null): string {
  if (n === null) return "";
  if (n === 0) return "Sommario";
  return PAGES.find((p) => p.n === n)?.name ?? `Pagina ${n}`;
}

export const CATEGORIES = [
  "La CER",
  "Fotovoltaico",
  "Risparmio",
  "Territorio",
  "Ambiente",
  "Comune",
  "Domande",
  "Vita locale",
];

export const AUTHORS = [
  "Redazione Versilia Watt",
  "Marta Lenzi",
  "Paolo Bertacca",
  "Chiara Del Freo",
  "Andrea Tomei",
  "Sara Puccinelli",
  "Comune di Camaiore",
];

export const TAGLINE = ["Produci", "Condividi", "Risparmia"];

export function formatDateIt(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function readingTime(content: string): number {
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

export function excerpt(content: string, len = 220): string {
  const clean = content.replace(/\s+/g, " ").trim();
  return clean.length > len ? clean.slice(0, len) + "…" : clean;
}

export function issueNumber(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}
