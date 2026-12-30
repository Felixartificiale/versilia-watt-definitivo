"use client";

import { useCallback, useEffect, useState } from "react";
import type { Article, Comment } from "@/lib/types";
import { formatDateShort, readingTime } from "@/lib/types";
import ZoomBar from "./ZoomBar";

interface Props {
  article: Article;
  bookmarked: boolean;
  onToggleBookmark: (id: number) => void;
  onClose: () => void;
}

export default function ArticleModal({
  article,
  bookmarked,
  onToggleBookmark,
  onClose,
}: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [fontScale, setFontScale] = useState(1);

  const loadComments = useCallback(async () => {
    try {
      const res = await fetch(`/api/articles/${article.id}/comments`);
      if (res.ok) setComments(await res.json());
    } catch {
      /* ignore */
    }
  }, [article.id]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  useEffect(() => {
    try {
      const salvato = Number(localStorage.getItem("vw-font"));
      if (Number.isFinite(salvato) && salvato >= 1 && salvato <= 1.8) setFontScale(salvato);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("vw-font", String(fontScale));
    } catch {
      /* ignore */
    }
  }, [fontScale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !text.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/articles/${article.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName: name, content: text }),
      });
      if (!res.ok) throw new Error("Errore");
      const created = await res.json();
      setComments((prev) => [...prev, created]);
      setText("");
    } catch {
      setError("Impossibile inviare il commento. Riprova.");
    } finally {
      setSending(false);
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/#articolo-${article.id}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const paragraphs = article.content.split(/\n\s*\n/);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#241c16]/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-modal-in paper-texture relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#241c16]/25 px-4 py-3 sm:px-8">
          <div className="flex items-baseline gap-3">
            <span className="eyebrow text-[12.5px] text-[#241c16]">
              {article.category}
            </span>
            <span className="eyebrow text-[12.5px] text-[#44392f]">
              Pag. {article.pageNumber}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div className="mr-1 hidden sm:block">
              <ZoomBar
                label="Testo"
                value={fontScale}
                min={1}
                max={1.8}
                step={0.15}
                onChange={setFontScale}
                resetLabel="A"
                onReset={() => setFontScale(1)}
                compact
              />
            </div>
            <button
              onClick={() => onToggleBookmark(article.id)}
              className={`h-8 border px-3 text-[12.5px] font-semibold tracking-[0.06em] uppercase transition-colors ${
                bookmarked
                  ? "border-[#241c16] bg-[#241c16] text-[#faf5e8]"
                  : "border-[#241c16]/40 text-[#241c16] hover:border-[#241c16]"
              }`}
            >
              {bookmarked ? "★ Salvato" : "☆ Segnalibro"}
            </button>
            <button
              onClick={share}
              className="hidden h-8 border border-[#241c16]/40 px-3 text-[12.5px] font-semibold tracking-[0.06em] uppercase transition-colors hover:border-[#241c16] sm:block"
            >
              {copied ? "✓ Copiato" : "Condividi"}
            </button>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center border border-[#241c16] bg-[#241c16] text-base text-[#faf5e8]"
              aria-label="Chiudi"
            >
              ×
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 py-6 sm:px-10 sm:py-8">
          <h2 className="headline text-3xl leading-[1.08] font-semibold sm:text-[38px]">
            {article.title}
          </h2>
          {article.subtitle && (
            <p
              className="headline mt-3 leading-snug text-[#2f251e] italic"
              style={{ fontSize: `${(19 * fontScale).toFixed(1)}px` }}
            >
              {article.subtitle}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-[#241c16]/25 py-2">
            <span className="eyebrow text-[12.5px] text-[#44392f]">
              di <strong className="text-[#241c16]">{article.author}</strong>
            </span>
            <span className="eyebrow text-[12.5px] text-[#44392f]">
              {formatDateShort(article.publishedAt)}
            </span>
            <span className="eyebrow text-[12.5px] text-[#44392f]">
              {readingTime(article.content)}′ di lettura
            </span>
          </div>

          {article.imageUrl && (
            <figure className="mt-5">
              <img
                src={article.imageUrl}
                alt={article.title}
                className="np-photo aspect-[16/9] w-full object-cover"
              />
              <figcaption className="eyebrow mt-1.5 text-[12px] text-[#44392f]">
                Immagine: archivio · {article.author}
              </figcaption>
            </figure>
          )}

          <div className="mt-4 sm:hidden">
            <ZoomBar
              label="Dimensione testo"
              value={fontScale}
              min={1}
              max={1.8}
              step={0.15}
              onChange={setFontScale}
              resetLabel="Ripristina"
              onReset={() => setFontScale(1)}
              compact
            />
          </div>

          <div
            className="mt-4 space-y-4"
            style={{ fontSize: `${(16 * fontScale).toFixed(1)}px` }}
          >
            {paragraphs.map((p, i) => (
              <p
                key={i}
                className={`leading-[1.75] text-[#241c16] ${i === 0 ? "drop-cap" : ""}`}
              >
                {p}
              </p>
            ))}
          </div>

          <div className="mt-8 border-t-2 border-[#241c16] pt-1" />

          {/* Comments */}
          <div className="mt-6">
            <h3 className="headline text-2xl font-semibold">
              Commenti ({comments.length})
            </h3>

            <form onSubmit={submitComment} className="mt-3 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Il tuo nome"
                  maxLength={60}
                  className="w-full border border-[#241c16]/35 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-[#44392f]/60 focus:border-[#241c16] sm:w-44"
                />
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Scrivi un commento..."
                  maxLength={1000}
                  className="flex-1 border border-[#241c16]/35 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-[#44392f]/60 focus:border-[#241c16]"
                />
                <button
                  type="submit"
                  disabled={sending || !name.trim() || !text.trim()}
                  className="shrink-0 bg-[#241c16] px-4 py-2 text-[12.5px] font-semibold tracking-[0.06em] uppercase text-[#faf5e8] transition-colors hover:bg-[#4a5f34] disabled:opacity-40"
                >
                  {sending ? "..." : "Invia"}
                </button>
              </div>
              {error && (
                <p className="text-xs text-[#a31621]">{error}</p>
              )}
            </form>

            <div className="mt-4 space-y-3">
              {comments.length === 0 && (
                <p className="text-sm text-[#44392f] italic">
                  Nessun commento ancora. Sii il primo a dire la tua.
                </p>
              )}
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="border-l-2 border-[#4a5f34] bg-[#241c16]/[0.04] px-3 py-2"
                >
                  <p className="eyebrow text-[12.5px] text-[#241c16]">
                    {c.authorName}
                    <span className="ml-2 font-normal text-[#44392f]">
                      {formatDateShort(c.createdAt)}
                    </span>
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed">{c.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
