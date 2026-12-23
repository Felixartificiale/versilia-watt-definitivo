import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { bloccaSeNonAutenticato, redazioneAutenticata } from "@/lib/redazione";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const q = searchParams.get("q");
  // Le bozze si vedono solo dopo l'accesso alla Redazione.
  const includeDrafts = searchParams.get("all") === "1" && (await redazioneAutenticata());

  let rows = await db
    .select()
    .from(articles)
    .orderBy(desc(articles.publishedAt), desc(articles.id));

  if (!includeDrafts) {
    rows = rows.filter((r) => r.status !== "draft");
  }
  if (category) {
    rows = rows.filter((r) => r.category === category);
  }
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.title.toLowerCase().includes(needle) ||
        (r.subtitle ?? "").toLowerCase().includes(needle) ||
        r.content.toLowerCase().includes(needle) ||
        r.author.toLowerCase().includes(needle)
    );
  }

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  const body = await req.json();
  const {
    title,
    subtitle,
    content,
    category,
    author,
    imageUrl,
    pageNumber,
    isFeatured,
    status,
  } = body;

  const draft = status === "draft";

  if (!title || (!draft && !content) || !category) {
    return NextResponse.json(
      {
        error: draft
          ? "Per salvare la bozza serve almeno il titolo"
          : "Titolo, contenuto e categoria sono obbligatori",
      },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(articles)
    .values({
      title,
      subtitle: subtitle || "",
      content: content || "",
      category,
      author: author || "Versilia Watt",
      imageUrl: imageUrl || "",
      pageNumber: Number(pageNumber) || 1,
      isFeatured: Boolean(isFeatured),
      status: draft ? "draft" : "published",
      publishedAt: new Date(),
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id mancante" }, { status: 400 });
  await db.delete(articles).where(eq(articles.id, Number(id)));
  return NextResponse.json({ ok: true });
}
