"use client";

import { useSyncExternalStore } from "react";
import type { Contatori } from "@/lib/contatori";

// Un solo stato condiviso: tutte le pagine del fascicolo usano la stessa
// richiesta e si aggiornano insieme quando la Redazione salva.
let valori: Contatori | null = null;
let richiesta: Promise<void> | null = null;
const ascoltatori = new Set<() => void>();

function imposta(nuovi: Contatori) {
  valori = nuovi;
  ascoltatori.forEach((avvisa) => avvisa());
}

function carica() {
  richiesta ??= fetch("/api/contatori", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error("Contatori non disponibili");
      const letti = (await res.json()) as Contatori;
      // Un salvataggio avvenuto nel frattempo è più recente di questa lettura.
      if (!valori) imposta(letti);
    })
    .catch(() => {
      richiesta = null; // si riprova al prossimo componente montato
    });
}

function iscrivi(avvisa: () => void) {
  ascoltatori.add(avvisa);
  carica();
  return () => {
    ascoltatori.delete(avvisa);
  };
}

/** Restituisce null finché i valori non sono arrivati dal server. */
export function useContatori(): Contatori | null {
  return useSyncExternalStore(
    iscrivi,
    () => valori,
    () => null,
  );
}

/** Salva sul server; solleva un errore leggibile se il salvataggio non riesce. */
export async function salvaContatori(nuovi: Contatori): Promise<void> {
  const res = await fetch("/api/contatori", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(nuovi),
  });
  const dati = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(dati.error || "Salvataggio non riuscito.");
  imposta(dati as Contatori);
}
