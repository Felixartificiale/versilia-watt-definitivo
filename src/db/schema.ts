import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const articles = pgTable("articles", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").default(""),
  content: text("content").notNull(),
  category: text("category").notNull(),
  author: text("author").notNull().default("Redazione"),
  imageUrl: text("image_url").default(""),
  pageNumber: integer("page_number").notNull().default(1),
  isFeatured: boolean("is_featured").notNull().default(false),
  status: text("status").notNull().default("published"),
  views: integer("views").notNull().default(0),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const members = pgTable("members", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("socio"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Pagine del sito (Chi siamo, Burocrazia, Partner...): testi modificabili
// dal pannello Redazione, salvati nel database invece che nel codice.
export const pages = pgTable("pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  label: text("label").notNull(),
  kicker: text("kicker").notNull().default(""),
  title: text("title").notNull(),
  intro: text("intro").notNull().default(""),
  // Array JSON di sezioni: [{ h: string, p: string[] }]
  sections: text("sections").notNull().default("[]"),
  // Array JSON di riquadri: [{ title, text }]
  bullets: text("bullets").notNull().default("[]"),
  closing: text("closing").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Contatori della Comunità: una sola riga (id = 1), modificata dalla Redazione.
export const contatori = pgTable("contatori", {
  id: integer("id").primaryKey(),
  energia: text("energia").notNull(),
  co2: text("co2").notNull(),
  risparmio: text("risparmio").notNull(),
  soci: text("soci").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export type Member = typeof members.$inferSelect;
export type Pagina = typeof pages.$inferSelect;
export type NuovaPagina = typeof pages.$inferInsert;
export type NewMember = typeof members.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;
