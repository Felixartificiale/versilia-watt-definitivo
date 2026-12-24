import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  numeric,
  date,
  index,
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

// Contatore visite del sito: riga unica (id = 1) per il totale, più conteggio giornaliero.
export const siteVisits = pgTable("site_visits", {
  id: integer("id").primaryKey(),
  totalVisits: integer("total_visits").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const siteVisitsDaily = pgTable("site_visits_daily", {
  day: date("day").primaryKey(),
  visits: integer("visits").notNull().default(0),
});

// ---------------------------------------------------------------------------
// CONTABILE — riparti GSE, archivio soci con dati sensibili, accessi contabili.
// Tabelle separate da quelle pubbliche: IBAN e codice fiscale NON compaiono
// mai nelle esportazioni pubbliche del sito. Vedi CONTABILE.md.
// ---------------------------------------------------------------------------

// Account che possono entrare in /contabile (i "contabili").
// Gestiti dalla Redazione (cassaforte): vedi ContabileUsersPanel.
export const contabileUsers = pgTable("contabile_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("operator"), // admin | operator
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Archivio soci del Contabile: nome, POD, IBAN e codice fiscale servono
// per i bonifici dei riparti GSE. Modificabile in Redazione; in Contabile
// IBAN/CF sono consultabili e modificabili solo da admin/Redazione.
export const contabileMembers = pgTable(
  "contabile_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email"),
    pod: text("pod"),
    iban: text("iban"),
    codiceFiscale: text("codice_fiscale"),
    role: text("role").notNull().default("consumer"), // consumer | producer | prosumer
    sharedEnergyKwh: numeric("shared_energy_kwh", { precision: 14, scale: 3 })
      .notNull()
      .default("0"),
    active: boolean("active").notNull().default(true),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("contabile_members_name_idx").on(table.name)],
);

// Riparti: un importo GSE ripartito tra i soci con un criterio.
export const contabileDistributions = pgTable(
  "contabile_distributions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    referencePeriod: text("reference_period").notNull(),
    paymentDate: date("payment_date"),
    grossAmount: numeric("gross_amount", { precision: 14, scale: 2 }).notNull(),
    reservePercent: numeric("reserve_percent", { precision: 5, scale: 2 })
      .notNull()
      .default("0"),
    reserveAmount: numeric("reserve_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    netAmount: numeric("net_amount", { precision: 14, scale: 2 }).notNull(),
    method: text("method").notNull(), // equal | energy | custom | split_60_40 | split_60_40_energy | cells
    recipientCount: integer("recipient_count").notNull().default(0),
    notes: text("notes"),
    cellsJson: text("cells_json"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("contabile_distributions_created_idx").on(table.createdAt)],
);

// Quote di ogni riparto: fotografia di nome/IBAN/CF al momento del riparto,
// così lo storico resta valido anche se il socio cambia dati in seguito.
export const contabileAllocations = pgTable(
  "contabile_allocations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    distributionId: uuid("distribution_id")
      .notNull()
      .references(() => contabileDistributions.id, { onDelete: "cascade" }),
    memberId: uuid("member_id").references(() => contabileMembers.id, {
      onDelete: "set null",
    }),
    memberName: text("member_name").notNull(),
    memberEmail: text("member_email"),
    memberPod: text("member_pod"),
    memberIban: text("member_iban"),
    memberCodiceFiscale: text("member_codice_fiscale"),
    energyKwh: numeric("energy_kwh", { precision: 14, scale: 3 }).notNull().default("0"),
    weight: numeric("weight", { precision: 18, scale: 6 }).notNull(),
    percentage: numeric("percentage", { precision: 12, scale: 6 }).notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("contabile_allocations_dist_idx").on(table.distributionId),
    index("contabile_allocations_member_idx").on(table.memberId),
  ],
);

// Registro delle operazioni (audit log) non cancellabile dagli operatori:
// traccia accessi, cambi password, modifiche soci, riparti e download CSV
// per la rendicontazione al Consiglio Direttivo.
export const contabileAuditLog = pgTable(
  "contabile_audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    actorType: text("actor_type").notNull(), // redazione | contabile
    actorUsername: text("actor_username").notNull(),
    actorName: text("actor_name").notNull(),
    actorRole: text("actor_role").notNull(), // redazione | admin | operator
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    targetLabel: text("target_label"),
    details: text("details"),
  },
  (table) => [index("contabile_audit_log_created_idx").on(table.createdAt)],
);

export type Member = typeof members.$inferSelect;
export type Pagina = typeof pages.$inferSelect;
export type NuovaPagina = typeof pages.$inferInsert;
export type NewMember = typeof members.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;

export type ContabileUser = typeof contabileUsers.$inferSelect;
export type NewContabileUser = typeof contabileUsers.$inferInsert;
export type SafeContabileUser = Omit<ContabileUser, "passwordHash">;
export type ContabileMember = typeof contabileMembers.$inferSelect;
export type NewContabileMember = typeof contabileMembers.$inferInsert;
export type ContabileDistribution = typeof contabileDistributions.$inferSelect;
export type NewContabileDistribution = typeof contabileDistributions.$inferInsert;
export type ContabileAllocation = typeof contabileAllocations.$inferSelect;
export type NewContabileAllocation = typeof contabileAllocations.$inferInsert;
export type ContabileAuditLog = typeof contabileAuditLog.$inferSelect;
export type NewContabileAuditLog = typeof contabileAuditLog.$inferInsert;
