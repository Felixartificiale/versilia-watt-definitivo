"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import RedazioneLogin from "@/components/RedazioneLogin";

/** Avviso sui download pubblici, con l'accesso per ottenere il backup completo. */
export default function AccessoBackup({ passwordDaImpostare }: { passwordDaImpostare: boolean }) {
  const router = useRouter();
  const [aperto, setAperto] = useState(false);

  return (
    <div className="mb-4 border-l-2 border-[#a31621] bg-[#a31621]/5 px-3 py-2 text-[14px] leading-snug text-[#2f251e]">
      <p>
        <strong>Questi file contengono solo i contenuti pubblici.</strong> Bozze e dati dei soci
        sono esclusi: per un backup completo entra come Redazione.
      </p>
      {passwordDaImpostare ? (
        <p className="mt-1">
          Il backup completo è disattivato finché la Redazione usa la password predefinita: imposta
          una password propria nella variabile <code>REDAZIONE_PASSWORD</code>.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setAperto(true)}
          className="mt-2 border border-[#241c16] px-3 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:bg-[#241c16] hover:text-[#faf5e8]"
        >
          Entra come Redazione
        </button>
      )}
      {aperto && (
        <RedazioneLogin
          onAutenticato={() => {
            setAperto(false);
            router.refresh();
          }}
          onClose={() => setAperto(false)}
        />
      )}
    </div>
  );
}
