import { sql } from "drizzle-orm";
import { db } from "@/db";

// Crea le tabelle del Contabile se non esistono ancora (stesso criterio
// già usato per i contatori): così il deploy su Vercel funziona senza
// dover lanciare a mano l'editor SQL di Neon. Lo script equivalente per
// chi vuole controllare tutto a mano è in scripts/contabile-setup.sql.

let promessa: Promise<void> | null = null;

export function ensureContabileTables(): Promise<void> {
  promessa ??= (async () => {
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS contabile_users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        username text NOT NULL UNIQUE,
        display_name text NOT NULL,
        password_hash text NOT NULL,
        role text NOT NULL DEFAULT 'operator',
        active boolean NOT NULL DEFAULT true,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS contabile_members (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        email text,
        pod text,
        iban text,
        codice_fiscale text,
        role text NOT NULL DEFAULT 'consumer',
        shared_energy_kwh numeric(14,3) NOT NULL DEFAULT 0,
        active boolean NOT NULL DEFAULT true,
        notes text,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS contabile_members_name_idx
        ON contabile_members (name)`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS contabile_distributions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        title text NOT NULL,
        reference_period text NOT NULL,
        payment_date date,
        gross_amount numeric(14,2) NOT NULL,
        reserve_percent numeric(5,2) NOT NULL DEFAULT 0,
        reserve_amount numeric(14,2) NOT NULL DEFAULT 0,
        net_amount numeric(14,2) NOT NULL,
        method text NOT NULL,
        recipient_count integer NOT NULL DEFAULT 0,
        notes text,
        cells_json text,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await db.execute(sql`
      ALTER TABLE contabile_distributions
        ADD COLUMN IF NOT EXISTS cells_json text`);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS contabile_distributions_created_idx
        ON contabile_distributions (created_at)`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS contabile_allocations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        distribution_id uuid NOT NULL
          REFERENCES contabile_distributions(id) ON DELETE CASCADE,
        member_id uuid REFERENCES contabile_members(id) ON DELETE SET NULL,
        member_name text NOT NULL,
        member_email text,
        member_pod text,
        member_iban text,
        member_codice_fiscale text,
        energy_kwh numeric(14,3) NOT NULL DEFAULT 0,
        weight numeric(18,6) NOT NULL,
        percentage numeric(12,6) NOT NULL,
        amount numeric(14,2) NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS contabile_allocations_dist_idx
        ON contabile_allocations (distribution_id)`);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS contabile_allocations_member_idx
        ON contabile_allocations (member_id)`);
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS contabile_audit_log (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        created_at timestamptz NOT NULL DEFAULT now(),
        actor_type text NOT NULL,
        actor_username text NOT NULL,
        actor_name text NOT NULL,
        actor_role text NOT NULL,
        action text NOT NULL,
        target_type text,
        target_id text,
        target_label text,
        details text
      )`);
    await db.execute(sql`
      CREATE INDEX IF NOT EXISTS contabile_audit_log_created_idx
        ON contabile_audit_log (created_at DESC)`);
  })().catch((errore) => {
    // Se fallisce (es. database non ancora raggiungibile), si riprova
    // alla prossima richiesta invece di restare bloccati per sempre.
    promessa = null;
    throw errore;
  });
  return promessa;
}
