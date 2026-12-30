"use client";

import { useCallback, useEffect, useState } from "react";

type Sezione = { h: string; p: string[] };
type Pagina = {
  slug: string;
  titolo: string;
  intro: string;
  kicker: string;
  label: string;
  closing: string;
  sezioni: Sezione[];
};

export default function EditorPagine() {
  const [pagine, setPagine] = useState<Pagina[]>([]);
  const [scelta, setScelta] = useState<string>("");
  const [titolo, setTitolo] = useState("");
  const [intro, setIntro] = useState("");
  const [closing, setClosing] = useState("");
  const [sezioni, setSezioni] = useState<Sezione[]>([]);
  const [msg, setMsg] = useState("");
  const [errore, setErrore] = useState("");
  const [busy, setBusy] = useState(false);

  const carica = useCallback(async () => {
    const res = await fetch("/api/pagine", { cache: "no-store" });
    if (!res.ok) {
      setErrore("Sessione scaduta: rientra nella redazione.");
      return;
    }
    const dati = await res.json();
    setPagine(dati.pagine ?? []);
  }, []);

  useEffect(() => {
    carica();
  }, [carica]);

  const scegli = (slug: string) => {
    setScelta(slug);
    setMsg("");
    setErrore("");
    const p = pagine.find((x) => x.slug === slug);
    setTitolo(p?.titolo ?? "");
    setIntro(p?.intro ?? "");
    setClosing(p?.closing ?? "");
    setSezioni(p?.sezioni ? p.sezioni.map((x) => ({ h: x.h, p: [...x.p] })) : []);
  };

  const salva = async () => {
    setBusy(true);
    setErrore("");
    setMsg("");
    try {
      const res = await fetch("/api/pagine", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: scelta, titolo, intro, closing, sezioni }),
      });
      const dati = await res.json();
      if (!res.ok) {
        setErrore(dati.error ?? "Salvataggio non riuscito.");
        return;
      }
      setMsg("Pagina aggiornata: le modifiche sono già online.");
      await carica();
    } catch {
      setErrore("Connessione non riuscita.");
    } finally {
      setBusy(false);
    }
  };

  const campo =
    "mt-1 w-full border border-[#241c16]/40 bg-white/70 px-3 py-2 text-[14px] outline-none focus:border-[#241c16]";
  const etichetta = "text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]";

  return (
    <div className="mt-4">
      <label className="block">
        <span className={etichetta}>Pagina da modificare</span>
        <select value={scelta} onChange={(e) => scegli(e.target.value)} className={campo}>
          <option value="">— scegli una pagina —</option>
          {pagine.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.titolo} (/{p.slug})
            </option>
          ))}
        </select>
      </label>

      {scelta && (
        <>
          <label className="mt-3 block">
            <span className={etichetta}>Titolo</span>
            <input value={titolo} onChange={(e) => setTitolo(e.target.value)} className={campo} />
          </label>
          <label className="mt-3 block">
            <span className={etichetta}>Introduzione (sommario)</span>
            <textarea
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              rows={4}
              className={campo}
            />
          </label>
          <div className="mt-4 border-t border-[#241c16]/20 pt-3">
            <p className="text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#44392f]">
              Sezioni della pagina ({sezioni.length})
            </p>
            {sezioni.length === 0 && (
              <p className="mt-1 text-[12px] italic text-[#44392f]">
                Questa pagina non ha sezioni interne: si modificano solo titolo e introduzione.
              </p>
            )}
            <div className="mt-2 space-y-3">
              {sezioni.map((sez, i) => (
                <div key={i} className="border border-[#241c16]/25 bg-white/50 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <input
                      value={sez.h}
                      onChange={(e) => {
                        const copia = [...sezioni];
                        copia[i] = { ...copia[i], h: e.target.value };
                        setSezioni(copia);
                      }}
                      className="w-full border border-[#241c16]/30 bg-white px-2 py-1.5 text-[13px] font-semibold outline-none focus:border-[#241c16]"
                    />
                    <button
                      type="button"
                      onClick={() => setSezioni(sezioni.filter((_, k) => k !== i))}
                      className="shrink-0 text-[12.5px] font-semibold uppercase text-[#a31621] underline underline-offset-4"
                    >
                      togli
                    </button>
                  </div>
                  {sez.p.map((par, k) => (
                    <textarea
                      key={k}
                      value={par}
                      rows={3}
                      onChange={(e) => {
                        const copia = sezioni.map((x) => ({ h: x.h, p: [...x.p] }));
                        copia[i].p[k] = e.target.value;
                        setSezioni(copia);
                      }}
                      className="mt-2 w-full border border-[#241c16]/25 bg-white px-2 py-1.5 text-[13px] leading-snug outline-none focus:border-[#241c16]"
                    />
                  ))}
                  <div className="mt-1 flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const copia = sezioni.map((x) => ({ h: x.h, p: [...x.p] }));
                        copia[i].p.push("");
                        setSezioni(copia);
                      }}
                      className="text-[12.5px] font-semibold uppercase text-[#4a5f34] underline underline-offset-4"
                    >
                      + paragrafo
                    </button>
                    {sez.p.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const copia = sezioni.map((x) => ({ h: x.h, p: [...x.p] }));
                          copia[i].p.pop();
                          setSezioni(copia);
                        }}
                        className="text-[12.5px] font-semibold uppercase text-[#44392f] underline underline-offset-4"
                      >
                        − ultimo
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSezioni([...sezioni, { h: "Nuova sezione", p: [""] }])}
              className="mt-2 border border-[#1B4B8F]/50 px-3 py-1.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#1B4B8F] hover:border-[#1B4B8F]"
            >
              + aggiungi sezione
            </button>
          </div>

          <label className="mt-3 block">
            <span className={etichetta}>Riga di chiusura (facoltativa)</span>
            <input value={closing} onChange={(e) => setClosing(e.target.value)} className={campo} />
          </label>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={salva}
              disabled={busy}
              className="bg-[#1B4B8F] px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-white hover:bg-[#153a70] disabled:opacity-50"
            >
              {busy ? "Salvataggio…" : "Salva modifiche"}
            </button>
            <a
              href={`/${scelta}`}
              target="_blank"
              rel="noreferrer"
              className="border border-[#241c16]/40 px-3 py-2.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase hover:border-[#241c16]"
            >
              Vedi la pagina
            </a>
          </div>
        </>
      )}

      {msg && (
        <p role="status" className="mt-3 border-l-2 border-[#4a5f34] bg-[#4a5f34]/5 px-3 py-2 text-[12px] text-[#3d4d2c]">
          {msg}
        </p>
      )}
      {errore && (
        <p role="alert" className="mt-3 border-l-2 border-[#a31621] bg-[#a31621]/5 px-3 py-2 text-[12px] text-[#a31621]">
          {errore}
        </p>
      )}

      <p className="mt-3 text-[13px] leading-snug text-[#44392f]">
        Si modificano <strong>titolo, introduzione, sezioni interne e riga di chiusura</strong>.
        Le modifiche vengono salvate nel database e sono visibili subito, anche online, senza
        dover ricaricare il progetto.
      </p>
    </div>
  );
}
