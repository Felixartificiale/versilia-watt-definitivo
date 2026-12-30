"use client";

import { useEffect, useState } from "react";
import { CAMPI_CONTATORI } from "@/lib/contatori";
import { useContatori } from "@/lib/useContatori";
import { useVisite } from "@/lib/useVisite";

interface Stat {
  label: string;
  value: number;
  unit: string;
  decimals: number;
  change: number;
}

const BASE: Stat[] = [
  { label: "Produzione CER oggi", value: 312.4, unit: "kWh", decimals: 1, change: 2.4 },
  { label: "Autoconsumo", value: 64, unit: "%", decimals: 0, change: 0.8 },
  { label: "Impianti in comunità", value: 37, unit: "", decimals: 0, change: 1 },
  { label: "PUN", value: 98.42, unit: "€/MWh", decimals: 2, change: -0.6 },
  { label: "Irraggiamento", value: 4.8, unit: "kWh/m²", decimals: 1, change: 0.2 },
];

const FIXED = [
  "Alba 06:42",
  "Tramonto 19:58",
  "Meteo: sereno, 19°C",
  "Sportello: mar e gio 15–18",
];

export default function Ticker() {
  const [stats, setStats] = useState<Stat[]>(BASE);
  const contatori = useContatori();
  const visite = useVisite();

  useEffect(() => {
    const t = setInterval(() => {
      setStats((prev) =>
        prev.map((s) => {
          const drift = (Math.random() - 0.45) * 0.25;
          return {
            ...s,
            value: Math.max(0, s.value * (1 + drift / 100)),
            change: s.change + drift,
          };
        })
      );
    }, 4500);
    return () => clearInterval(t);
  }, []);

  const items = [...stats, ...stats];

  return (
    <div className="relative overflow-hidden border-b border-[#241c16] bg-[#efe7d2]">
      <div className="ticker-track flex w-max items-center gap-7 py-1.5 pr-7">
        {items.map((s, i) => (
          <span
            key={i}
            className="flex items-center gap-2 text-[12.5px] tracking-[0.05em] whitespace-nowrap uppercase"
          >
            <span className="text-[#44392f]">{s.label}</span>
            <span className="font-sans font-semibold text-[#241c16]">
              {s.value.toLocaleString("it-IT", {
                minimumFractionDigits: s.decimals,
                maximumFractionDigits: s.decimals,
              })}
              {s.unit ? ` ${s.unit}` : ""}
            </span>
            <span
              className={`font-sans font-semibold ${
                s.change >= 0 ? "text-[#4a5f34]" : "text-[#a31621]"
              }`}
            >
              {s.change >= 0 ? "▲" : "▼"} {Math.abs(s.change).toFixed(1)}%
            </span>
            <span className="text-[#241c16]/30">●</span>
          </span>
        ))}
        {/* Dati della Redazione: valori esatti, senza oscillazioni simulate */}
        {CAMPI_CONTATORI.map(({ chiave, etichetta }) => (
          <span
            key={chiave}
            className="flex items-center gap-2 text-[12.5px] tracking-[0.05em] whitespace-nowrap uppercase"
          >
            <span className="text-[#44392f]">{etichetta}</span>
            <span className="font-sans font-semibold normal-case text-[#241c16]">
              {contatori?.[chiave] ?? "—"}
            </span>
            <span className="text-[#241c16]/30">●</span>
          </span>
        ))}
        <span className="flex items-center gap-2 text-[12.5px] tracking-[0.05em] whitespace-nowrap uppercase">
          <span className="text-[#44392f]">Visite al sito</span>
          <span className="font-sans font-semibold normal-case text-[#241c16]">
            {visite ? visite.total.toLocaleString("it-IT") : "—"}
          </span>
          <span className="text-[#241c16]/30">●</span>
        </span>
        {FIXED.map((f) => (
          <span
            key={f}
            className="flex items-center gap-3 text-[12.5px] tracking-[0.05em] whitespace-nowrap uppercase text-[#44392f]"
          >
            {f}
            <span className="text-[#241c16]/30">●</span>
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#efe7d2] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#efe7d2] to-transparent" />
    </div>
  );
}
