"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Article } from "@/lib/types";
import { formatDateIt, formatDateShort, issueNumber } from "@/lib/types";
import Book from "@/components/Book";
import Ticker from "@/components/Ticker";
import ArticleModal from "@/components/ArticleModal";
import AdminPanel from "@/components/AdminPanel";
import AuthModal from "@/components/AuthModal";
import RedazioneLogin from "@/components/RedazioneLogin";
import ContatoreVisite from "@/components/ContatoreVisite";
import type { SessionMember } from "@/lib/auth";

const BOOKMARK_KEY = "versiliawatt-bookmarks";

export default function Home() {
  const [allArticles, setAllArticles] = useState<Article[]>([]);
  const [member, setMember] = useState<SessionMember | null>(null);
  const [authTab, setAuthTab] = useState<"signup" | "login" | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [chiediPassword, setChiediPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [openArticle, setOpenArticle] = useState<Article | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Article[] | null>(null);
  const [searching, setSearching] = useState(false);

  const editionDate = useMemo(() => new Date(), []);
  const editionNumber = useMemo(() => issueNumber(editionDate), [editionDate]);

  const loadArticles = useCallback(async () => {
    try {
      const res = await fetch("/api/articles?all=1");
      if (res.ok) setAllArticles(await res.json());
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  // Ricarica gli articoli (dopo l'accesso arrivano anche le bozze) e apre il pannello.
  const apriRedazione = useCallback(async () => {
    await loadArticles();
    setShowAdmin(true);
  }, [loadArticles]);

  useEffect(() => {
    // ?edit=12 apre quell'articolo nella redazione, chiedendo la password se serve.
    const richiesto = Number(new URLSearchParams(window.location.search).get("edit"));
    if (Number.isInteger(richiesto) && richiesto > 0) {
      setEditId(richiesto);
      fetch("/api/redazione")
        .then((r) => r.json())
        .then((d) => (d.autenticata ? apriRedazione() : setChiediPassword(true)))
        .catch(() => setChiediPassword(true));
    }
  }, [apriRedazione]);

  useEffect(() => {
    loadArticles();
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : { member: null }))
      .then((d) => setMember(d.member ?? null))
      .catch(() => setMember(null));
  }, [loadArticles]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      if (raw) setBookmarks(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  const toggleBookmark = useCallback((id: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(id)
        ? prev.filter((b) => b !== id)
        : [...prev, id];
      try {
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const openArticleHandler = useCallback(async (a: Article) => {
    setOpenArticle(a);
    try {
      const res = await fetch(`/api/articles/${a.id}`);
      if (res.ok) {
        const updated = await res.json();
        setOpenArticle(updated);
        setAllArticles((prev) =>
          prev.map((x) => (x.id === updated.id ? updated : x))
        );
      }
    } catch {
      /* ignore */
    }
  }, []);

  const doSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      setResults(null);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/articles?q=${encodeURIComponent(q)}`);
      if (res.ok) setResults(await res.json());
    } catch {
      /* ignore */
    } finally {
      setSearching(false);
    }
  };

  const articles = useMemo(
    () => allArticles.filter((a) => a.status !== "draft"),
    [allArticles]
  );

  const bookmarkedArticles = useMemo(
    () => articles.filter((a) => bookmarks.includes(a.id)),
    [articles, bookmarks]
  );

  const totalViews = useMemo(
    () => articles.reduce((s, a) => s + (a.views ?? 0), 0),
    [articles]
  );

  return (
    <div className="min-h-screen bg-[#ece4d0]">
      <div
        className="pointer-events-none fixed inset-0 opacity-15"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 0%, rgba(250,245,232,0.9), transparent 65%), repeating-linear-gradient(90deg, rgba(43,33,26,0.02) 0 1px, transparent 1px 90px)",
        }}
      />

      {/* Riga scorrevole: resta in alto, a tutta larghezza */}
      <div className="relative z-20">
        <Ticker />
      </div>

      {/*
        Sotto la riga, a sinistra del gazzettino, sta la testata con il logo;
        a destra stanno ricerca e pulsanti.
        Su schermi da 1360px in su (anche a 100% di zoom su 1366px) sono due
        colonne ai lati del foglio; sugli schermi più stretti si impilano in
        modo compatto, per non costringere a scrollare per raggiungere il giornale.
      */}
      <div className="relative z-10 mx-auto grid max-w-[1680px] items-start gap-4 px-3 py-3 sm:px-4 min-[1360px]:grid-cols-[252px_minmax(0,1fr)_240px] min-[1440px]:grid-cols-[268px_minmax(0,1fr)_248px]">
        <aside className="order-1 flex flex-col items-center border border-[#241c16]/50 bg-[#f2ead6]/80 px-3 py-4 text-center min-[1360px]:sticky min-[1360px]:top-16">
          {/* Emblema CER Camaiore: grande e centrato, con cornice dorata */}
          <div className="relative w-[132px] min-[1440px]:w-[156px]">
            <img
              src="/images/logo-cer-camaiore.svg"
              alt="Emblema CER Camaiore — Comunità Energetica Rinnovabile"
              className="block w-full drop-shadow-[0_6px_12px_rgba(36,28,22,0.18)]"
            />
          </div>
          <h1 className="masthead mt-3 w-full text-[clamp(28px,2.8vw,40px)] leading-[1.0] tracking-[0.02em] text-balance text-[#241c16]">
            CER Camaiore
          </h1>
          <div className="rule-double mt-3 w-full" />
          <p className="mt-2 text-[14px] leading-snug text-[#241c16]">
            Il gazzettino della transizione energetica del Comune di Camaiore
          </p>
          <p className="eyebrow mt-2 text-[10.5px] text-[#44392f]">
            {formatDateIt(editionDate)} · N. {editionNumber}
          </p>
          <div className="rule-double mt-3 w-full" />
          {/* Motto dentro la testata: ogni voce resta intera e, se lo
              spazio è ridotto, passa a capo invece di uscire dalla cornice. */}
          <div className="flex w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 py-2">
            {["Produci", "Condividi", "Risparmia"].map((t, i) => (
              <span key={t} className="flex items-center gap-1 whitespace-nowrap">
                {i > 0 ? (
                  <span aria-hidden className="text-[9px] leading-none">
                    ●
                  </span>
                ) : (
                  <span aria-hidden className="w-[9px]" />
                )}
                <span className="eyebrow text-[10.5px] tracking-[0.07em] text-[#241c16]">
                  {t}
                </span>
              </span>
            ))}
          </div>
          <div className="h-px w-full bg-[#241c16]" />
        </aside>

        <aside className="order-2 border border-[#241c16]/50 bg-[#f2ead6]/80 p-3 min-[1360px]:order-3 min-[1360px]:sticky min-[1360px]:top-16">
          <p className="eyebrow mb-2 text-[11px] text-[#44392f]">Cerca e azioni</p>
          <div className="flex flex-wrap items-center gap-2 min-[1360px]:flex-col min-[1360px]:items-stretch">
            <form onSubmit={doSearch} className="relative w-full">
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!e.target.value.trim()) setResults(null);
                }}
                placeholder="Cerca nel gazzettino..."
                className="w-full border border-[#241c16]/40 bg-transparent py-1.5 pr-7 pl-2 text-[13px] tracking-normal outline-none placeholder:text-[#44392f]/80 focus:border-[#241c16]"
              />
              <button
                type="submit"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-[#44392f] hover:text-[#241c16]"
                aria-label="Cerca"
              >
                ⌕
              </button>
            </form>
            <button
              onClick={() => setShowBookmarks((v) => !v)}
              className={`border px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase transition-colors ${
                showBookmarks
                  ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                  : "border-[#241c16]/40 text-[#241c16] hover:border-[#241c16]"
              }`}
            >
              ★ {bookmarks.length}
            </button>
            {member ? (
              <button
                onClick={() => setAuthTab("signup")}
                className="max-w-[130px] truncate border border-[#4a5f34] bg-[#4a5f34] px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] min-[1360px]:max-w-none"
                title={member.email}
              >
                {member.name.split(" ")[0]}
              </button>
            ) : (
              <>
                <button
                  onClick={() => setAuthTab("login")}
                  className="border border-[#241c16]/40 px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] transition-colors hover:border-[#241c16]"
                >
                  Accedi
                </button>
                <Link
                  href="/iscriviti"
                  className="border border-[#4a5f34] bg-[#4a5f34] px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] transition-colors hover:bg-[#3d4d2c]"
                >
                  Iscriviti
                </Link>
              </>
            )}
            <Link
              href="/carica"
              className="border border-[#241c16]/40 px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] transition-colors hover:border-[#241c16] min-[1360px]:text-center"
            >
              ⇧ Carica
            </Link>
            <Link
              href="/download"
              className="border border-[#241c16]/40 px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] transition-colors hover:border-[#241c16] min-[1360px]:text-center"
            >
              ⬇ Scarica
            </Link>
            <Link
              href="/contabile"
              className="border border-[#4a5f34] px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#4a5f34] transition-colors hover:bg-[#4a5f34] hover:text-[#faf5e8] min-[1360px]:text-center"
            >
              € Contabile
            </Link>
            <button
              onClick={() => setChiediPassword(true)}
              className="border border-[#241c16]/40 px-2.5 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] transition-colors hover:border-[#241c16]"
            >
              ✎ Redazione
            </button>
          </div>
        </aside>

        <main id="giornale" className="order-3 min-w-0 px-1 pt-1 pb-2 min-[1360px]:order-2">
          {loading ? (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
              <div className="masthead animate-pulse text-4xl text-[#241c16]">
                CER Camaiore
              </div>
              <p className="text-sm text-[#44392f] italic">
                La redazione sta preparando il bollettino...
              </p>
            </div>
          ) : showBookmarks ? (
            <BookmarksView
              articles={bookmarkedArticles}
              onOpen={openArticleHandler}
              onBack={() => setShowBookmarks(false)}
              onRemove={toggleBookmark}
            />
          ) : (
            <Book
              articles={articles}
              editionDate={editionDate}
              editionNumber={editionNumber}
              onOpenArticle={openArticleHandler}
              onSignup={() => setAuthTab("signup")}
              onLogin={() => setAuthTab("login")}
              memberName={member?.name ?? null}
            />
          )}

          {!showBookmarks && (
            <p className="mt-4 text-center text-[12.5px] tracking-[0.06em] uppercase text-[#44392f]">
              Usa le frecce ← → · scorri con il dito · tocca i bordi delle pagine
            </p>
          )}
        </main>
      </div>

      {/* Dal Comune di Camaiore */}
      <section className="relative z-10 px-4 pb-2">
        <div className="mx-auto max-w-[1180px]">
          <div className="border-2 border-[#241c16] bg-[#f2ead6] p-4 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <img
                src="/images/cer-camaiore-logo.jpg"
                alt="Logo della CER Camaiore"
                className="h-24 w-24 shrink-0 border border-[#241c16]/25 object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-[12px] text-[#4a5f34]">
                  Dal Comune di Camaiore · 7 novembre 2025
                </p>
                <h2 className="headline mt-1 text-[24px] leading-tight font-semibold">
                  Nasce ufficialmente la Comunità Energetica Rinnovabile di Camaiore
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-[#2f251e]">
                  Sottoscritto l&apos;atto dai soci fondatori. Restano aperte le adesioni
                  gratuite: già oltre 50 domande protocollate.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-2 self-start sm:self-auto">
                <Link
                  href="/nasce-la-cer"
                  className="border border-[#241c16] bg-[#241c16] px-4 py-2.5 text-center text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] transition-colors hover:bg-[#4a5f34]"
                >
                  Leggi il comunicato
                </Link>
                <Link
                  href="/fotovoltaico"
                  className="border border-[#241c16]/50 px-4 py-2.5 text-center text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#241c16] transition-colors hover:border-[#241c16]"
                >
                  Guida al fotovoltaico
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Entra con noi */}
      <section className="relative z-10 px-4 pb-10">
        <div className="mx-auto max-w-[1180px]">
          <div className="rule-double mb-6" />
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              {
                title: "Hai un impianto fotovoltaico?",
                text: "Se produci più di quanto consumi, le eccedenze possono diventare energia condivisa per la comunità.",
                cta: "Entra con noi",
                page: 10,
              },
              {
                title: "Vuoi energia pulita a costi ridotti?",
                text: "Anche senza impianto puoi aderire come consumatore e ricevere la quota di incentivi prevista dal regolamento.",
                cta: "Scopri come",
                page: 2,
              },
              {
                title: "Sportello energia",
                text: "Municipio di Camaiore, martedì e giovedì 15–18. Gazebo in piazza il sabato mattina, 9–12.",
                cta: "Contatti",
                page: 10,
              },
            ].map((c) => (
              <div key={c.title} className="border border-[#241c16]/50 p-4">
                <h3 className="headline text-[20px] leading-tight font-semibold">
                  {c.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#44392f]">
                  {c.text}
                </p>
                <a
                  href="#giornale"
                  onClick={() => {
                    const el = document.getElementById("giornale");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="mt-3 inline-block text-[12.5px] font-semibold tracking-[0.06em] uppercase underline underline-offset-4 hover:opacity-60"
                >
                  {c.cta}
                </a>
              </div>
            ))}
          </div>
          <p className="mt-5 text-center text-[13.5px] text-[#44392f] italic">
            Associazione senza scopo di lucro · cercamaiore@gmail.com ·{" "}
            {articles.length} articoli · {totalViews.toLocaleString("it-IT")}{" "}
            letture
            <ContatoreVisite variant="inline" />
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#241c16] bg-[#f2ead6] px-4 py-6 text-center">
        <p className="masthead text-[22px] text-[#241c16]">CER Camaiore</p>
        <p className="mt-2 text-[13px] tracking-[0.06em] uppercase text-[#44392f]">
          Comunità Ecologica di Camaiore · {formatDateShort(editionDate)}
        </p>
        <p className="mt-1 text-[14px] text-[#44392f] italic">
          Produci, condividi, risparmia. Nessuna promessa di guadagno: energia
          condivisa, misurata e rendicontata.
        </p>
        <div>
          <ContatoreVisite variant="footer" />
        </div>
        <p className="mt-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#4a5f34]">
          versione 6
        </p>
      </footer>

      {/* Search results */}
      {results !== null && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center bg-[#241c16]/75 p-4 pt-16 backdrop-blur-sm"
          onClick={() => setResults(null)}
        >
          <div
            className="animate-modal-in paper-texture max-h-[70vh] w-full max-w-xl overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-[#241c16]/30 bg-[#faf5e8] px-5 py-3">
              <h3 className="headline text-xl font-semibold">
                Risultati per «{query}»
              </h3>
              <button
                onClick={() => setResults(null)}
                className="border border-[#241c16] px-2 py-0.5 text-sm"
                aria-label="Chiudi ricerca"
              >
                ×
              </button>
            </div>
            <div className="px-5 py-4">
              {searching ? (
                <p className="text-sm text-[#44392f] italic">Ricerca in corso...</p>
              ) : results.length === 0 ? (
                <p className="text-sm text-[#44392f] italic">
                  Nessun articolo trovato. Prova con un&apos;altra parola.
                </p>
              ) : (
                <div className="space-y-3">
                  {results.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setResults(null);
                        openArticleHandler(a);
                      }}
                      className="group block w-full border-b border-[#241c16]/15 pb-3 text-left"
                    >
                      <span className="eyebrow text-[12px] text-[#44392f]">
                        {a.category} · Pag. {a.pageNumber}
                      </span>
                      <span className="headline block text-lg leading-tight font-semibold group-hover:underline">
                        {a.title}
                      </span>
                      <span className="mt-0.5 block text-[14px] text-[#44392f]">
                        {a.subtitle}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {openArticle && (
        <ArticleModal
          article={openArticle}
          bookmarked={bookmarks.includes(openArticle.id)}
          onToggleBookmark={toggleBookmark}
          onClose={() => setOpenArticle(null)}
        />
      )}

      {authTab && (
        <AuthModal
          initialTab={authTab}
          member={member}
          onAuthenticated={(m) => setMember(m)}
          onLogout={() => setMember(null)}
          onClose={() => setAuthTab(null)}
        />
      )}

      {chiediPassword && (
        <RedazioneLogin
          onAutenticato={() => {
            setChiediPassword(false);
            apriRedazione();
          }}
          onClose={() => setChiediPassword(false)}
        />
      )}

      {showAdmin && (
        <AdminPanel
          articles={allArticles}
          initialEditId={editId}
          onClose={() => setShowAdmin(false)}
          onChanged={loadArticles}
        />
      )}
    </div>
  );
}

function BookmarksView({
  articles,
  onOpen,
  onBack,
  onRemove,
}: {
  articles: Article[];
  onOpen: (a: Article) => void;
  onBack: () => void;
  onRemove: (id: number) => void;
}) {
  return (
    <div className="animate-fade-up mx-auto max-w-3xl">
      <div className="flex items-center justify-between">
        <h2 className="headline text-3xl font-semibold">I tuoi segnalibri</h2>
        <button
          onClick={onBack}
          className="border border-[#241c16]/50 px-4 py-1.5 text-[12.5px] font-semibold tracking-[0.06em] uppercase transition-colors hover:border-[#241c16]"
        >
          ← Torna al gazzettino
        </button>
      </div>
      {articles.length === 0 ? (
        <div className="paper-texture mt-5 p-8 text-center shadow-xl">
          <p className="headline text-xl font-semibold italic">
            Nessun segnalibro ancora
          </p>
          <p className="mt-2 text-sm text-[#44392f]">
            Apri un articolo e tocca «Segnalibro» per salvarlo qui.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {articles.map((a) => (
            <div
              key={a.id}
              className="paper-texture group flex items-start gap-4 p-4 shadow-xl"
            >
              {a.imageUrl && (
                <img
                  src={a.imageUrl}
                  alt={a.title}
                  className="np-photo hidden h-20 w-28 shrink-0 object-cover sm:block"
                />
              )}
              <button onClick={() => onOpen(a)} className="flex-1 text-left">
                <span className="eyebrow text-[12px] text-[#44392f]">
                  {a.category} · Pag. {a.pageNumber}
                </span>
                <span className="headline block text-xl leading-tight font-semibold group-hover:underline">
                  {a.title}
                </span>
                <span className="mt-1 block text-[14px] text-[#44392f]">
                  {a.subtitle}
                </span>
              </button>
              <button
                onClick={() => onRemove(a.id)}
                className="shrink-0 text-xs text-[#44392f] transition-colors hover:text-[#241c16]"
                aria-label="Rimuovi segnalibro"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
