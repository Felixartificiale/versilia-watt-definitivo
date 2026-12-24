"use client";

import { useSyncExternalStore } from "react";

export interface Visite {
  total: number;
  today: number;
}

const SESSION_KEY = "vw_visita_registrata";

// Un solo stato condiviso in tutta la pagina: registra al massimo 1 visita
// per sessione del browser (così i ricaricamenti F5 non gonfiano il contatore).
let valori: Visite | null = null;
let richiesta: Promise<void> | null = null;
const ascoltatori = new Set<() => void>();

function imposta(nuovi: Visite) {
  valori = nuovi;
  ascoltatori.forEach((avvisa) => avvisa());
}

function giaRegistrataInSessione(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function segnaRegistrataInSessione() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Modalità privata restrittiva: continua comunque.
  }
}

function carica() {
  if (typeof window === "undefined") return;
  richiesta ??= (async () => {
    const giaContata = giaRegistrataInSessione();
    const res = await fetch("/api/visite", {
      method: giaContata ? "GET" : "POST",
      cache: "no-store",
    });
    if (!res.ok) throw new Error("Visite non disponibili");
    const dati = (await res.json()) as Visite;
    if (!giaContata) segnaRegistrataInSessione();
    if (!valori || dati.total >= valori.total) {
      imposta({
        total: Number(dati.total) || 0,
        today: Number(dati.today) || 0,
      });
    }
  })().catch(() => {
    richiesta = null;
  });
}

function iscrivi(avvisa: () => void) {
  ascoltatori.add(avvisa);
  carica();
  return () => {
    ascoltatori.delete(avvisa);
  };
}

/** Restituisce { total, today } delle visite del sito, o null finché non arrivano dal server. */
export function useVisite(): Visite | null {
  return useSyncExternalStore(
    iscrivi,
    () => valori,
    () => null,
  );
}

/** Permette alla Redazione di impostare un conteggio totale iniziale. */
export async function impostaVisiteTotali(total: number): Promise<Visite> {
  const res = await fetch("/api/visite", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ total }),
  });
  const dati = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(dati.error || "Salvataggio non riuscito.");
  const aggiornate: Visite = {
    total: Number(dati.total) || 0,
    today: Number(dati.today) || 0,
  };
  imposta(aggiornate);
  return aggiornate;
}
