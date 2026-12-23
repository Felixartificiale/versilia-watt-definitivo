import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { articles, comments, members } from "@/db/schema";
import { puoVedereDatiRiservati } from "@/lib/redazione";

export const TESTATA = {
  nome: "Versilia Watt",
  sottotitolo: "Il gazzettino della transizione energetica del Comune di Camaiore",
  associazione: "Comunità Ecologica di Camaiore",
  email: "cercamaiore@gmail.com",
};

// Tutte le esportazioni passano da qui: senza accesso alla Redazione i dati dei
// soci non vengono nemmeno letti e le bozze sono escluse.
export async function raccogliDati() {
  const completo = await puoVedereDatiRiservati();
  const [tuttiArticoli, tuttiCommenti, soci] = await Promise.all([
    db.select().from(articles).orderBy(asc(articles.pageNumber), asc(articles.id)),
    db.select().from(comments).orderBy(desc(comments.id)),
    completo
      ? db
          .select({
            id: members.id,
            nome: members.name,
            email: members.email,
            ruolo: members.role,
            iscrittoIl: members.createdAt,
          })
          .from(members)
          .orderBy(asc(members.id))
      : null,
  ]);
  const articoli = completo ? tuttiArticoli : tuttiArticoli.filter((a) => a.status !== "draft");
  const visibili = new Set(articoli.map((a) => a.id));
  const commenti = tuttiCommenti.filter((c) => visibili.has(c.articleId));

  return {
    testata: TESTATA,
    completo,
    esportatoIl: new Date().toISOString(),
    statistiche: {
      articoli: articoli.length,
      articoliPubblicati: articoli.filter((a) => a.status !== "draft").length,
      bozze: articoli.filter((a) => a.status === "draft").length,
      commenti: commenti.length,
      soci: soci?.length ?? null,
      letture: articoli.reduce((tot, a) => tot + (a.views ?? 0), 0),
    },
    articoli,
    commenti,
    ...(soci ? { soci } : {}),
  };
}

function sqlString(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (value instanceof Date) return `'${value.toISOString()}'`;
  return `'${String(value).replace(/'/g, "''")}'`;
}

export async function generaDumpSql(): Promise<string> {
  const dati = await raccogliDati();
  const righe: string[] = [
    "-- Versilia Watt — esportazione dei contenuti",
    `-- Generata il ${new Date().toLocaleString("it-IT")}`,
    "-- Ripristino: psql \"$DATABASE_URL\" -f questo-file.sql",
    ...(dati.completo ? [] : ["-- ATTENZIONE: copia pubblica, senza bozze. Il ripristino elimina le bozze esistenti."]),
    "-- La tabella dei soci non è inclusa e non viene modificata.",
    "",
    "BEGIN;",
    "TRUNCATE TABLE comments, articles RESTART IDENTITY CASCADE;",
    "",
  ];

  for (const a of dati.articoli) {
    righe.push(
      `INSERT INTO articles (id, title, subtitle, content, category, author, image_url, page_number, is_featured, status, views, published_at, created_at) VALUES (${sqlString(
        a.id
      )}, ${sqlString(a.title)}, ${sqlString(a.subtitle)}, ${sqlString(a.content)}, ${sqlString(
        a.category
      )}, ${sqlString(a.author)}, ${sqlString(a.imageUrl)}, ${sqlString(
        a.pageNumber
      )}, ${sqlString(a.isFeatured)}, ${sqlString(a.status)}, ${sqlString(
        a.views
      )}, ${sqlString(a.publishedAt)}, ${sqlString(a.createdAt)});`
    );
  }

  righe.push("");
  for (const c of dati.commenti) {
    righe.push(
      `INSERT INTO comments (id, article_id, author_name, content, created_at) VALUES (${sqlString(
        c.id
      )}, ${sqlString(c.articleId)}, ${sqlString(c.authorName)}, ${sqlString(
        c.content
      )}, ${sqlString(c.createdAt)});`
    );
  }

  righe.push("");
  righe.push("COMMIT;", "");
  return righe.join("\n");
}

export async function generaCsv(): Promise<string> {
  const dati = await raccogliDati();
  const intestazioni = [
    "id",
    "pagina",
    "categoria",
    "titolo",
    "sommario",
    "autore",
    "stato",
    "letture",
    "immagine",
    "testo",
  ];
  const esc = (value: unknown) =>
    `"${String(value ?? "")
      .replace(/"/g, '""')
      .replace(/\r?\n/g, " ")}"`;

  const righe = [intestazioni.join(";")];
  for (const a of dati.articoli) {
    righe.push(
      [
        a.id,
        a.pageNumber,
        a.category,
        a.title,
        a.subtitle,
        a.author,
        a.status,
        a.views,
        a.imageUrl,
        a.content,
      ]
        .map(esc)
        .join(";")
    );
  }
  return "\uFEFF" + righe.join("\r\n");
}

export function nomeFile(estensione: string): string {
  const oggi = new Date().toISOString().slice(0, 10);
  return `versilia-watt-${oggi}.${estensione}`;
}
