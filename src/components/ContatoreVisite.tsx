"use client";

import { useVisite } from "@/lib/useVisite";

interface Props {
  /** "footer" = targhetta nel piè di pagina; "inline" = testo compatto in linea. */
  variant?: "footer" | "inline";
}

export default function ContatoreVisite({ variant = "footer" }: Props) {
  const visite = useVisite();

  if (variant === "inline") {
    if (!visite) return null;
    return <> · {visite.total.toLocaleString("it-IT")} visite al sito</>;
  }

  return (
    <div
      aria-label="Contatore visite del sito"
      className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 border border-[#241c16]/35 bg-[#faf5e8] px-3 py-1 text-[13px] tracking-[0.14em] uppercase text-[#44392f]"
    >
      <span>Visite al sito</span>
      <strong className="font-sans text-[12px] font-semibold tracking-normal text-[#241c16]">
        {visite ? visite.total.toLocaleString("it-IT") : "—"}
      </strong>
      {visite && (
        <>
          <span className="text-[#241c16]/30">·</span>
          <span>
            Oggi{" "}
            <strong className="font-sans font-semibold tracking-normal text-[#4a5f34]">
              {visite.today.toLocaleString("it-IT")}
            </strong>
          </span>
        </>
      )}
    </div>
  );
}
