"use client";

import { useEffect, useState } from "react";
import type { Article } from "@/lib/types";
import { AUTHORS, CATEGORIES, PAGES } from "@/lib/types";
import { CAMPI_CONTATORI, LUNGHEZZA_MASSIMA, type Contatori } from "@/lib/contatori";
import { salvaContatori, useContatori } from "@/lib/useContatori";
import { impostaVisiteTotali, useVisite } from "@/lib/useVisite";
import EditorPagine from "./EditorPagine";
import ContabileUsersPanel from "./ContabileUsersPanel";
import ContabileSociPanel from "./ContabileSociPanel";
import ContabileAuditPanel from "./ContabileAuditPanel";
import ProgettoRedazione from "./ProgettoRedazione";

interface Props {
  articles: Article[];
  onClose: () => void;
  onChanged: () => void;
  /** Articolo da caricare subito nell'editor (arrivando da /redazione/contenuti). */
  initialEditId?: number | null;
}

interface FormState {
  id: number | null;
  title: string;
  subtitle: string;
  content: string;
  category: string;
  author: string;
  imageUrl: string;
  pageNumber: number;
  isFeatured: boolean;
  status: "draft" | "published";
}

const EMPTY: FormState = {
  id: null,
  title: "",
  subtitle: "",
  content: "",
  category: "La CER",
  author: AUTHORS[0],
  imageUrl: "",
  pageNumber: 2,
  isFeatured: false,
  status: "published",
};

export default function AdminPanel({
  articles,
  onClose,
  onChanged,
  initialEditId,
}: Props) {
  const [sezione, setSezione] = useState<"giornale" | "sito" | "contabile" | "progetto">(
    "giornale"
  );
  const [paginaAttiva, setPaginaAttiva] = useState<number | "archivio" | "tutte">("tutte");
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const contatori = useContatori();
  const visite = useVisite();
  const [modifiche, setModifiche] = useState<Partial<Contatori>>({});
  const [salvandoContatori, setSalvandoContatori] = useState(false);
  const [contatoreMsg, setContatoreMsg] = useState<{ testo: string; errore: boolean } | null>(null);
  const [visiteBase, setVisiteBase] = useState("");
  const [salvandoVisite, setSalvandoVisite] = useState(false);
  const [visiteMsg, setVisiteMsg] = useState<{ testo: string; errore: boolean } | null>(null);

  const salvaVisiteBase = async () => {
    const n = Number(visiteBase.trim());
    if (!Number.isInteger(n) || n < 0) {
      setVisiteMsg({ testo: "Inserisci un numero intero positivo.", errore: true });
      return;
    }
    setSalvandoVisite(true);
    setVisiteMsg(null);
    try {
      await impostaVisiteTotali(n);
      setVisiteBase("");
      setVisiteMsg({ testo: "Contatore visite aggiornato.", errore: false });
    } catch (e) {
      setVisiteMsg({
        testo: e instanceof Error ? e.message : "Aggiornamento non riuscito.",
        errore: true,
      });
    } finally {
      setSalvandoVisite(false);
    }
  };

  const inviaContatori = async () => {
    if (!contatori) return;
    setSalvandoContatori(true);
    setContatoreMsg(null);
    try {
      await salvaContatori({ ...contatori, ...modifiche });
      setModifiche({});
      setContatoreMsg({ testo: "Contatori aggiornati su tutto il sito.", errore: false });
    } catch (e) {
      setContatoreMsg({
        testo: e instanceof Error ? e.message : "Salvataggio non riuscito.",
        errore: true,
      });
    } finally {
      setSalvandoContatori(false);
    }
  };

  useEffect(() => {
    if (!initialEditId) return;
    const found = articles.find((a) => a.id === initialEditId);
    if (found) {
      setSezione("giornale");
      openEdit(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEditId]);

  const openEdit = (a: Article) => {
    setMsg(null);
    setForm({
      id: a.id,
      title: a.title,
      subtitle: a.subtitle || "",
      content: a.content,
      category: a.category,
      author: a.author,
      imageUrl: a.imageUrl || "",
      pageNumber: a.pageNumber,
      isFeatured: a.isFeatured,
      status: a.status === "draft" ? "draft" : "published",
    });
  };

  const openNew = (pageNumber?: number) => {
    setMsg(null);
    setForm({
      ...EMPTY,
      pageNumber: pageNumber ?? (typeof paginaAttiva === "number" ? paginaAttiva : 2),
    });
  };

  const saveArticle = async (nextStatus?: "draft" | "published") => {
    if (!form) return;
    if (!form.title.trim() || !form.content.trim()) {
      setMsg("Inserisci almeno titolo e testo dell'articolo.");
      return;
    }
    setSaving(true);
    setMsg(null);
    const payload = {
      ...form,
      status: nextStatus ?? form.status,
    };
    try {
      const url = form.id ? `/api/articles/${form.id}` : "/api/articles";
      const method = form.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMsg(err.error || "Errore durante il salvataggio.");
        return;
      }
      setMsg(
        nextStatus === "draft"
          ? "Articolo archiviato tra le bozze."
          : nextStatus === "published"
            ? "Articolo pubblicato online!"
            : "Modifiche salvate."
      );
      setForm({ ...form, status: payload.status });
      onChanged();
    } catch {
      setMsg("Errore di rete durante il salvataggio.");
    } finally {
      setSaving(false);
    }
  };

  const deleteArticle = async () => {
    if (!form?.id) return;
    if (!window.confirm(`Vuoi eliminare definitivamente "${form.title}"?`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/articles/${form.id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setMsg(err.error || "Impossibile eliminare l'articolo.");
        return;
      }
      setForm(null);
      onChanged();
    } finally {
      setSaving(false);
    }
  };

  const bozze = articles.filter((a) => a.status === "draft");
  const filtrati = articles.filter((a) => {
    if (paginaAttiva === "archivio") return a.status === "draft";
    if (paginaAttiva === "tutte") return a.status !== "draft";
    return a.pageNumber === paginaAttiva && a.status !== "draft";
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#241c16]/75 p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="paper-texture relative flex h-[94vh] w-full max-w-[1280px] flex-col overflow-hidden border-2 border-[#241c16] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#241c16] bg-[#f2ead6] px-4 py-2.5">
          <div>
            <p className="eyebrow text-[12.5px] text-[#4a5f34]">Redazione</p>
            <h2 className="headline text-xl font-semibold leading-tight text-[#241c16]">
              Versilia Watt · CER Camaiore
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setSezione("giornale");
                setForm(null);
              }}
              className={`border px-3 py-1 text-[13px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                sezione === "giornale"
                  ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                  : "border-[#241c16]/40 text-[#241c16] hover:border-[#241c16]"
              }`}
            >
              Gazzettino
            </button>
            <button
              onClick={() => {
                setSezione("sito");
                setForm(null);
              }}
              className={`border px-3 py-1 text-[13px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                sezione === "sito"
                  ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                  : "border-[#241c16]/40 text-[#241c16] hover:border-[#241c16]"
              }`}
            >
              Pagine del sito
            </button>
            <button
              onClick={() => {
                setSezione("progetto");
                setForm(null);
              }}
              className={`border px-3 py-1 text-[13px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                sezione === "progetto"
                  ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                  : "border-[#241c16]/40 text-[#241c16] hover:border-[#241c16]"
              }`}
            >
              Portati via
            </button>
            <button
              onClick={() => {
                setSezione("contabile");
                setForm(null);
              }}
              className={`border px-3 py-1 text-[13px] font-semibold tracking-[0.14em] uppercase transition-colors ${
                sezione === "contabile"
                  ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                  : "border-[#241c16]/40 text-[#241c16] hover:border-[#241c16]"
              }`}
            >
              Contabile
            </button>
            <button
              onClick={async () => {
                await fetch("/api/redazione", { method: "DELETE" }).catch(() => null);
                onClose();
              }}
              title="Chiude la sessione della Redazione su questo browser"
              className="border border-[#a31621]/50 px-3 py-1 text-[13px] font-semibold tracking-[0.14em] uppercase text-[#a31621] hover:bg-[#a31621] hover:text-white"
            >
              Esci
            </button>
            <button
              onClick={onClose}
              className="border border-[#241c16]/50 px-3 py-1 text-[13px] font-semibold tracking-[0.14em] uppercase hover:bg-[#241c16] hover:text-[#faf5e8]"
            >
              Chiudi ×
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {sezione === "progetto" ? (
            <ProgettoRedazione />
          ) : sezione === "contabile" ? (
            <div className="mx-auto max-w-[1280px] space-y-8">
              <ContabileUsersPanel />
              <div className="border-t border-[#241c16]/25 pt-6">
                <ContabileSociPanel />
              </div>
              <div className="border-t border-[#241c16]/25 pt-6">
                <ContabileAuditPanel />
              </div>
            </div>
          ) : sezione === "sito" ? (
            <EditorPagine />
          ) : form ? (
            /* Editor stile OpenOffice */
            <div className="mx-auto max-w-[920px] border border-[#241c16]/40 bg-[#faf5e8] shadow-inner">
              {/* Barra strumenti in alto */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#241c16]/30 bg-[#ece3cd] px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => saveArticle()}
                    disabled={saving}
                    className="border border-[#241c16] bg-[#241c16] px-3.5 py-1.5 text-[13px] font-semibold tracking-[0.14em] text-[#faf5e8] uppercase hover:opacity-90 disabled:opacity-50"
                  >
                    Salva
                  </button>
                  <button
                    onClick={() => saveArticle("published")}
                    disabled={saving}
                    className="border border-[#3f5a2c] bg-[#4c6b36] px-3.5 py-1.5 text-[13px] font-semibold tracking-[0.14em] text-white uppercase hover:opacity-90 disabled:opacity-50"
                  >
                    Pubblica
                  </button>
                  <button
                    onClick={() => saveArticle("draft")}
                    disabled={saving}
                    className="border border-[#1d4ed8] bg-[#2563eb] px-3.5 py-1.5 text-[13px] font-semibold tracking-[0.14em] text-white uppercase hover:opacity-90 disabled:opacity-50"
                  >
                    Archivia
                  </button>
                  {form.id && (
                    <button
                      onClick={deleteArticle}
                      disabled={saving}
                      className="border border-[#991b1b] bg-[#b91c1c] px-3.5 py-1.5 text-[13px] font-semibold tracking-[0.14em] text-white uppercase hover:opacity-90 disabled:opacity-50"
                    >
                      Elimina
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setForm(null)}
                  className="text-[13px] font-semibold tracking-[0.14em] uppercase underline"
                >
                  ← Torna alle pagine
                </button>
              </div>

              {msg && (
                <div className="border-b border-[#4a5f34]/30 bg-[#eef3e6] px-4 py-2 text-sm text-[#241c16]">
                  {msg}
                </div>
              )}

              {/* Foglio di scrittura */}
              <div className="space-y-3 p-4 sm:p-6">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#44392f]">
                    Pagina
                    <select
                      value={form.pageNumber}
                      onChange={(e) => setForm({ ...form, pageNumber: Number(e.target.value) })}
                      className="mt-1 w-full border border-[#241c16]/40 bg-white px-2 py-1.5 text-sm font-normal normal-case tracking-normal text-[#241c16]"
                    >
                      {PAGES.map((p) => (
                        <option key={p.n} value={p.n}>
                          Pag. {p.n} · {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#44392f]">
                    Sezione
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="mt-1 w-full border border-[#241c16]/40 bg-white px-2 py-1.5 text-sm font-normal normal-case tracking-normal text-[#241c16]"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#44392f]">
                    Firma
                    <select
                      value={form.author}
                      onChange={(e) => setForm({ ...form, author: e.target.value })}
                      className="mt-1 w-full border border-[#241c16]/40 bg-white px-2 py-1.5 text-sm font-normal normal-case tracking-normal text-[#241c16]"
                    >
                      {AUTHORS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-end gap-2 pb-1.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#44392f]">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 accent-[#241c16]"
                    />
                    In evidenza
                  </label>
                </div>

                <input
                  type="text"
                  placeholder="Titolo dell'articolo..."
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="headline w-full border-b border-[#241c16]/30 bg-transparent py-2 text-2xl font-semibold text-[#241c16] outline-none placeholder:text-[#241c16]/35"
                />

                <input
                  type="text"
                  placeholder="Sottotitolo / occhiello..."
                  value={form.subtitle}
                  onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  className="w-full border-b border-[#241c16]/20 bg-transparent py-1.5 text-base italic text-[#2f251e] outline-none placeholder:text-[#2f251e]/40"
                />

                <input
                  type="text"
                  placeholder="URL immagine (es. /images/cer-spiegata-semplice.jpg)"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full border border-[#241c16]/25 bg-white px-2.5 py-1.5 text-sm text-[#241c16] outline-none"
                />

                <textarea
                  rows={14}
                  placeholder="Scrivi qui il testo dell'articolo..."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full resize-y border border-[#241c16]/30 bg-white p-4 font-serif text-[15px] leading-relaxed text-[#241c16] outline-none"
                />
              </div>
            </div>
          ) : (
            /* Vista principale: Mini-giornalino in alto + Lista articoli + Mini-sito */
            <div className="space-y-6">
              {/* Mini-giornalino: tutte le pagine aperte */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="headline text-base font-semibold uppercase tracking-[0.08em]">
                    Mini-giornalino · Versilia Watt
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setPaginaAttiva("tutte")}
                      className={`border px-2.5 py-1 text-[12.5px] font-semibold uppercase tracking-[0.14em] ${
                        paginaAttiva === "tutte"
                          ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                          : "border-[#241c16]/35 hover:border-[#241c16]"
                      }`}
                    >
                      Tutti ({articles.length - bozze.length})
                    </button>
                    <button
                      onClick={() => setPaginaAttiva("archivio")}
                      className={`border px-2.5 py-1 text-[12.5px] font-semibold uppercase tracking-[0.14em] ${
                        paginaAttiva === "archivio"
                          ? "border-[#1d4ed8] bg-[#2563eb] text-white"
                          : "border-[#2563eb] text-[#1d4ed8] hover:bg-[#eff6ff]"
                      }`}
                    >
                      Archivio / Bozze ({bozze.length})
                    </button>
                    <button
                      onClick={() => openNew()}
                      className="border border-[#3f5a2c] bg-[#4c6b36] px-3 py-1 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-white hover:opacity-90"
                    >
                      + Nuovo articolo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7">
                  {PAGES.map((p) => {
                    const count = articles.filter(
                      (a) => a.pageNumber === p.n && a.status !== "draft"
                    ).length;
                    const active = paginaAttiva === p.n;
                    return (
                      <button
                        key={p.n}
                        onClick={() => setPaginaAttiva(p.n)}
                        className={`flex flex-col items-center justify-between border p-2 text-center transition-colors ${
                          active
                            ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                            : "border-[#241c16]/30 bg-[#faf5e8] text-[#241c16] hover:border-[#241c16]"
                        }`}
                      >
                        <span className="text-[12.5px] font-semibold uppercase tracking-[0.12em] opacity-75">
                          Pag. {p.n}
                        </span>
                        <span className="mt-1 line-clamp-1 text-[13px] font-semibold">
                          {p.name}
                        </span>
                        <span className="mt-1 text-[12.5px] opacity-75">
                          {count} {count === 1 ? "pezzo" : "pezzi"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Elenco articoli della pagina selezionata */}
              <div className="border-t border-[#241c16]/25 pt-4">
                <h4 className="eyebrow mb-2 text-[12.5px] text-[#44392f]">
                  {paginaAttiva === "archivio"
                    ? "Archivio bozze e idee da sviluppare"
                    : paginaAttiva === "tutte"
                      ? "Tutti gli articoli pubblicati"
                      : `Articoli di Pagina ${paginaAttiva}`}
                </h4>
                {filtrati.length === 0 ? (
                  <p className="border border-dashed border-[#241c16]/30 bg-[#faf5e8]/60 p-4 text-sm italic text-[#44392f]">
                    Nessun articolo in questa sezione. Clicca &laquo;+ Nuovo articolo&raquo; per iniziare.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {filtrati.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => openEdit(a)}
                        className="flex flex-col items-start justify-between border border-[#241c16]/30 bg-[#faf5e8] p-3 text-left transition-colors hover:border-[#241c16] hover:bg-white"
                      >
                        <div className="flex w-full items-center justify-between gap-2 text-[12.5px] uppercase tracking-[0.12em] text-[#4a5f34]">
                          <span>
                            Pag. {a.pageNumber} · {a.category}
                          </span>
                          {a.status === "draft" && (
                            <span className="bg-[#2563eb] px-1.5 py-0.5 text-[12px] font-semibold text-white">
                              Bozza
                            </span>
                          )}
                        </div>
                        <p className="headline mt-1 text-sm font-semibold leading-snug text-[#241c16]">
                          {a.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs text-[#44392f]">
                          {a.subtitle || a.content}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Mini-sito: accesso rapido alle pagine */}
              <div className="border-t border-[#241c16]/25 pt-4">
                <h3 className="headline mb-2 text-base font-semibold uppercase tracking-[0.08em]">
                  Mini-sito · CER Camaiore
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Chi siamo",
                    "Fotovoltaico",
                    "Attività",
                    "Riunioni",
                    "Burocrazia",
                    "Partner",
                    "Contattaci",
                  ].map((nome) => (
                    <button
                      key={nome}
                      onClick={() => setSezione("sito")}
                      className="border border-[#241c16]/35 bg-[#faf5e8] px-3 py-1.5 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#241c16] hover:border-[#241c16] hover:bg-[#241c16] hover:text-[#faf5e8]"
                    >
                      {nome}
                    </button>
                  ))}
                </div>
              </div>
              {/* Contatori CER: 4 caselle, salvate nel database */}
              <div className="border-t border-[#241c16]/25 pt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="headline text-base font-semibold uppercase tracking-[0.08em]">
                    Contatori della Comunità
                  </h3>
                  <div className="flex items-center gap-2">
                    {contatoreMsg && (
                      <span
                        role="status"
                        className={`text-xs font-semibold ${
                          contatoreMsg.errore ? "text-[#a31621]" : "text-[#4c6b36]"
                        }`}
                      >
                        {contatoreMsg.testo}
                      </span>
                    )}
                    <button
                      onClick={inviaContatori}
                      disabled={!contatori || salvandoContatori}
                      className="disabled:opacity-50 border border-[#241c16] bg-[#241c16] px-3 py-1 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-[#faf5e8] hover:opacity-90"
                    >
                      {salvandoContatori ? "Salvataggio…" : "Salva contatori"}
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {CAMPI_CONTATORI.map(({ chiave, etichetta }) => (
                    <label
                      key={chiave}
                      className="border border-[#241c16]/30 bg-[#faf5e8] p-3 text-[13px] font-semibold uppercase tracking-[0.12em] text-[#44392f]"
                    >
                      {etichetta}
                      <input
                        type="text"
                        value={modifiche[chiave] ?? contatori?.[chiave] ?? ""}
                        disabled={!contatori}
                        maxLength={LUNGHEZZA_MASSIMA}
                        onChange={(e) =>
                          setModifiche((prima) => ({ ...prima, [chiave]: e.target.value }))
                        }
                        className="mt-1.5 w-full border border-[#241c16]/30 bg-white px-2.5 py-1.5 text-base font-semibold normal-case tracking-normal text-[#241c16] outline-none focus:border-[#241c16]"
                      />
                    </label>
                  ))}
                </div>

                {/* Contatore automatico visite al sito */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#241c16]/30 bg-[#faf5e8] p-3">
                  <div>
                    <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#4a5f34]">
                      Contatore visite del sito (automatico)
                    </p>
                    <p className="mt-0.5 text-sm text-[#241c16]">
                      Totale:{" "}
                      <strong>{visite ? visite.total.toLocaleString("it-IT") : "—"}</strong>{" "}
                      · Oggi:{" "}
                      <strong>{visite ? visite.today.toLocaleString("it-IT") : "—"}</strong>{" "}
                      <span className="text-xs text-[#44392f]">
                        (1 visita per sessione di navigazione; visibile nel ticker e nei piè di pagina)
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {visiteMsg && (
                      <span
                        role="status"
                        className={`text-xs font-semibold ${
                          visiteMsg.errore ? "text-[#a31621]" : "text-[#4c6b36]"
                        }`}
                      >
                        {visiteMsg.testo}
                      </span>
                    )}
                    <input
                      type="number"
                      min={0}
                      value={visiteBase}
                      onChange={(e) => setVisiteBase(e.target.value)}
                      placeholder="Recupera storico..."
                      className="w-36 border border-[#241c16]/30 bg-white px-2 py-1 text-xs text-[#241c16] outline-none focus:border-[#241c16]"
                    />
                    <button
                      type="button"
                      onClick={salvaVisiteBase}
                      disabled={salvandoVisite || !visiteBase.trim()}
                      className="border border-[#241c16]/50 px-2.5 py-1 text-[12.5px] font-semibold uppercase tracking-[0.12em] text-[#241c16] hover:bg-[#241c16] hover:text-[#faf5e8] disabled:opacity-40"
                    >
                      {salvandoVisite ? "Salvataggio…" : "Imposta totale"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
