import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import ModalitaSwitch from "@/components/ModalitaSwitch";

export const metadata: Metadata = {
  title: "CER Camaiore — Comunità Energetica Rinnovabile",
  description:
    "Il gazzettino della transizione energetica del Comune di Camaiore: comunità energetica rinnovabile, fotovoltaico, risparmio in bolletta. Sfogliabile online.",
};

// I font arrivano da Google Fonts via CSS: in questo modo il build non dipende
// da una richiesta di rete e resta riproducibile anche offline.
// Source Serif 4 sostituisce EB Garamond per il corpo: tratti più robusti e
// migliore resa sui monitor Windows non-Retina. Bodoni Moda resta alla testata.
const FONTS =
  "https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Bodoni+Moda:ital,opsz,wght@0,6..96,500..800;1,6..96,500..800&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body>
        <div className="sticky top-0 z-[80] flex justify-end border-b border-[#cdbf9f] bg-[#f2ead6] px-3 py-1.5">
          <ModalitaSwitch />
        </div>
        {children}
      </body>
    </html>
  );
}
