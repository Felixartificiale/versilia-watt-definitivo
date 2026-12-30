"use client";

import { useMemo, useState } from "react";
import JSZip from "jszip";
import type { Pacchetto } from "@/lib/pacchetto";

type Stato = "idle" | "loading" | "ok" | "errore";

interface Props {
  pacchetto: Pacchetto;
}

function scaricaBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}

function dataFile(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function ScaricaPacchetto({ pacchetto }: Props) {
  const [stato, setStato] = useState<Stato>("idle");
  const [messaggio, setMessaggio] = useState("");
  const [ultimo, setUltimo] = useState("");

  const pesi = useMemo(() => {
    const kb = (testo: string) => Math.round(new TextEncoder().encode(testo).length / 1024);
    return {
      json: kb(pacchetto.json),
      sql: kb(pacchetto.sql),
      csv: kb(pacchetto.csv),
      sorgenti: pacchetto.sorgenti.reduce(
        (tot, f) => tot + new TextEncoder().encode(f.contenuto).length,
        0
      ),
    };
  }, [pacchetto]);

  const avvia = async (titolo: string, lavoro: () => Promise<{ blob: Blob; nome: string }>) => {
    setStato("loading");
    setMessaggio(`Preparazione di «${titolo}»…`);
    setUltimo("");
    try {
      const { blob, nome } = await lavoro();
      scaricaBlob(blob, nome);
      setUltimo(nome);
      setStato("ok");
      setMessaggio(`Fatto: il file ${nome} è stato salvato nella cartella Download.`);
    } catch (error) {
      setStato("errore");
      setMessaggio(
        error instanceof Error
          ? `Non è stato possibile creare il file: ${error.message}`
          : "Non è stato possibile creare il file."
      );
    }
  };

  const contenutiZip = () =>
    avvia("Archivio contenuti", async () => {
      const zip = new JSZip();
      const data = dataFile();
      zip.file(`versilia-watt-${data}.json`, pacchetto.json);
      zip.file(`versilia-watt-${data}.sql`, pacchetto.sql);
      zip.file(`versilia-watt-${data}.csv`, pacchetto.csv);
      zip.file("LEGGIMI.txt", pacchetto.istruzioni);
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
      return { blob, nome: `versilia-watt-contenuti-${data}.zip` };
    });

  const progettoZip = () =>
    avvia("Progetto completo", async () => {
      const zip = new JSZip();
      for (const file of pacchetto.sorgenti) {
        zip.file(file.percorso, file.contenuto);
      }
      for (const immagine of pacchetto.immagini) {
        zip.file(immagine.percorso, immagine.base64, { base64: true });
      }
      zip.file("LEGGIMI.txt", pacchetto.istruzioniProgetto);
      zip.file(
        ".env.example",
        "DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/versilia_watt\n"
      );
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
      return { blob, nome: "versilia-watt-progetto.zip" };
    });

  const singolo = (tipo: "json" | "sql" | "csv") =>
    avvia(`File ${tipo.toUpperCase()}`, async () => {
      const data = dataFile();
      const contenuto = pacchetto[tipo];
      const mime =
        tipo === "json" ? "application/json" : tipo === "sql" ? "application/sql" : "text/csv";
      return {
        blob: new Blob([contenuto], { type: `${mime};charset=utf-8` }),
        nome: `versilia-watt-${data}.${tipo}`,
      };
    });

  const copia = async (tipo: "json" | "sql" | "csv") => {
    try {
      await navigator.clipboard.writeText(pacchetto[tipo]);
      setStato("ok");
      setMessaggio(`Contenuto ${tipo.toUpperCase()} copiato negli appunti.`);
    } catch {
      setStato("errore");
      setMessaggio("Il browser non ha permesso di copiare: usa il pulsante di download.");
    }
  };

  const bottone =
    "inline-flex items-center justify-center px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase transition-colors disabled:cursor-wait disabled:opacity-60";
  const primario = `${bottone} bg-[#4a5f34] text-[#faf5e8] hover:bg-[#3d4d2c]`;
  const secondario = `${bottone} border border-[#241c16]/50 text-[#241c16] hover:border-[#241c16]`;

  return (
    <div>
      {stato !== "idle" && (
        <div
          role="status"
          aria-live="polite"
          className={`mb-4 border-l-2 px-3 py-2 text-[13px] leading-snug ${
            stato === "errore"
              ? "border-[#a31621] bg-[#a31621]/5 text-[#a31621]"
              : stato === "loading"
                ? "border-[#44392f] bg-[#44392f]/5 text-[#2f251e]"
                : "border-[#4a5f34] bg-[#4a5f34]/5 text-[#3d4d2c]"
          }`}
        >
          {messaggio}
        </div>
      )}

      <div className="space-y-3">
        <Riga
          titolo="Archivio contenuti (.zip)"
          testo={`${
            pacchetto.completo ? "Articoli, bozze, commenti e soci" : "Articoli pubblicati e commenti"
          } in tre formati: JSON leggibile, SQL per il database e CSV per Excel. Con le istruzioni di ripristino.`}
          dettaglio={`${pesi.json + pesi.sql + pesi.csv} KB di dati · pronto all'uso`}
          azione={
            <button type="button" onClick={contenutiZip} disabled={stato === "loading"} className={primario}>
              Scarica contenuti
            </button>
          }
        />

        <Riga
          titolo="Progetto completo (.zip)"
          testo="Il codice del gazzettino, gli script e l'illustrazione di copertina. Si apre sul tuo PC con Node.js e PostgreSQL, oppure si pubblica online."
          dettaglio={`${pacchetto.sorgenti.length} file · ${Math.round(pesi.sorgenti / 1024)} KB di codice`}
          azione={
            <button type="button" onClick={progettoZip} disabled={stato === "loading"} className={primario}>
              Scarica progetto
            </button>
          }
        />

        <div className="border border-[#241c16]/35 p-4">
          <h2 className="headline text-[19px] leading-tight font-semibold">
            File singoli
          </h2>
          <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">
            Se ti serve solo un formato: scaricalo direttamente, oppure copiane il contenuto
            negli appunti.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => singolo("json")} disabled={stato === "loading"} className={secondario}>
              JSON · {pesi.json} KB
            </button>
            <button type="button" onClick={() => singolo("sql")} disabled={stato === "loading"} className={secondario}>
              SQL · {pesi.sql} KB
            </button>
            <button type="button" onClick={() => singolo("csv")} disabled={stato === "loading"} className={secondario}>
              CSV · {pesi.csv} KB
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {(["json", "sql", "csv"] as const).map((tipo) => (
              <button
                key={tipo}
                type="button"
                onClick={() => copia(tipo)}
                className="text-[12.5px] font-semibold tracking-[0.14em] uppercase text-[#44392f] underline underline-offset-4 hover:text-[#241c16]"
              >
                Copia {tipo}
              </button>
            ))}
          </div>
        </div>

        <Riga
          titolo="Giornale in PDF (stampa)"
          testo="Il fascicolo completo impaginato su A4. Apri la pagina, premi «Stampa» e scegli «Salva come PDF»: ottieni il file da inviare ai soci."
          dettaglio="15 facciate · copertina, sezioni, bollettino, retro"
          azione={
            <a href="/stampa" className={secondario}>
              Apri la stampa
            </a>
          }
        />
      </div>

      <p className="mt-3 text-[12px] leading-snug text-[#44392f]">
        <strong>Nessuna richiesta al server:</strong> i file vengono composti direttamente dal
        tuo browser, quindi funzionano anche in questa anteprima protetta. Se un pulsante resta
        in «Preparazione…», usa i file singoli o la copia negli appunti.
        {ultimo ? ` Ultimo file salvato: ${ultimo}.` : ""}
      </p>
    </div>
  );
}

function Riga({
  titolo,
  testo,
  dettaglio,
  azione,
}: {
  titolo: string;
  testo: string;
  dettaglio: string;
  azione: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border border-[#241c16]/35 p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h2 className="headline text-[19px] leading-tight font-semibold">{titolo}</h2>
        <p className="mt-1 text-[14px] leading-snug text-[#2f251e]">{testo}</p>
        <p className="eyebrow mt-1.5 text-[12px] text-[#44392f]">{dettaglio}</p>
      </div>
      <div className="shrink-0">{azione}</div>
    </div>
  );
}
