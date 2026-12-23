import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { articles } from "@/db/schema";
import { and, eq, ne, sql } from "drizzle-orm";
import { bloccaSeNonAutenticato, redazioneAutenticata } from "@/lib/redazione";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  // Le bozze si vedono solo dopo l'accesso alla Redazione.
  const filtro = (await redazioneAutenticata())
    ? eq(articles.id, Number(id))
    : and(eq(articles.id, Number(id)), ne(articles.status, "draft"));
  const countView = new URL(req.url).searchParams.get("view") !== "0";

  if (!countView) {
    const [row] = await db
      .select()
      .from(articles)
      .where(filtro);
    if (!row)
      return NextResponse.json({ error: "Non trovato" }, { status: 404 });
    return NextResponse.json(row);
  }

  const [row] = await db
    .update(articles)
    .set({ views: sql`${articles.views} + 1` })
    .where(filtro)
    .returning();

  if (!row) return NextResponse.json({ error: "Non trovato" }, { status: 404 });
  return NextResponse.json(row);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  const { id } = await params;
  const body = await req.json();
  const allowed: Record<string, unknown> = {};
  for (const key of [
    "title",
    "subtitle",
    "content",
    "category",
    "author",
    "imageUrl",
    "pageNumber",
    "isFeatured",
    "status",
  ]) {
    if (body[key] !== undefined) allowed[key] = body[key];
  }
  if (allowed.pageNumber !== undefined)
    allowed.pageNumber = Number(allowed.pageNumber);

  if (allowed.status === "published") {
    // La data cambia solo quando una bozza viene pubblicata, non a ogni correzione.
    allowed.publishedAt = sql`CASE WHEN ${articles.status} = 'draft' THEN now() ELSE ${articles.publishedAt} END`;
  }

  const [updated] = await db
    .update(articles)
    .set(allowed)
    .where(eq(articles.id, Number(id)))
    .returning();

  if (!updated)
    return NextResponse.json({ error: "Non trovato" }, { status: 404 });
  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const blocco = await bloccaSeNonAutenticato();
  if (blocco) return blocco;

  const { id } = await params;
  await db.delete(articles).where(eq(articles.id, Number(id)));
  return NextResponse.json({ ok: true });
}
