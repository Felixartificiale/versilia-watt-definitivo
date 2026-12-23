/** Contatori della Comunità: valori unici per tutto il sito, salvati nel database. */
export interface Contatori {
  energia: string;
  co2: string;
  risparmio: string;
  soci: string;
}

/** Etichette e ordine, uguali in Redazione, gazzettino e ticker. */
export const CAMPI_CONTATORI: { chiave: keyof Contatori; etichetta: string }[] = [
  { chiave: "energia", etichetta: "Energia condivisa" },
  { chiave: "soci", etichetta: "Soci" },
  { chiave: "co2", etichetta: "CO₂ evitata" },
  { chiave: "risparmio", etichetta: "Risparmio soci" },
];

/** Valori mostrati finché la Redazione non salva i contatori per la prima volta. */
export const CONTATORI_INIZIALI: Contatori = {
  energia: "4.286 kWh",
  co2: "2,1 t",
  risparmio: "€ 3.140",
  soci: "128",
};

export const LUNGHEZZA_MASSIMA = 24;
