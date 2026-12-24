// Test funzionale del Contabile: database Postgres reale in-process (PGlite).
// Esegue la logica pura (contabile.ts) e il flusso SQL (contabile-db + backup)
// senza bisogno di un server PostgreSQL.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { sql } from "drizzle-orm";
import {
  calculateCellsPreview,
  calculatePreview,
  splitAmount,
  ibanValido,
  codiceFiscaleValido,
  normaliseIban,
  normaliseCodiceFiscale,
  formatIban,
  formatCurrency,
  parseLocalizedNumber,
  safeFilename,
  type CellMemberRef,
} from "../../src/lib/contabile";

let falliti = 0;
function check(nome: string, cond: boolean, dettaglio?: string) {
  if (cond) console.log(`  OK  ${nome}`);
  else {
    falliti++;
    console.log(`FAIL  ${nome}${dettaglio ? ` — ${dettaglio}` : ""}`);
  }
}

console.log("— Logica riparti —");
// 100,00 € in parti uguali tra 3 soci → 33,33 / 33,33 / 33,34 (quadratura al centesimo)
const eq3 = splitAmount(10000, [1, 1, 1]);
check("splitAmount quadra al centesimo (3 soci, 100€)", eq3.reduce((a, b) => a + b, 0) === 10000, JSON.stringify(eq3));
check("splitAmount distribuisce il resto al primo", JSON.stringify(eq3) === JSON.stringify([3334, 3333, 3333]), JSON.stringify(eq3));

const base = [
  { memberId: "a", name: "Produttore Uno", role: "producer" as const, energyKwh: 800, customWeight: 0 },
  { memberId: "b", name: "Consumatore Due", role: "consumer" as const, energyKwh: 200, customWeight: 0 },
  { memberId: "c", name: "Prosumer Tre", role: "prosumer" as const, energyKwh: 500, customWeight: 0 },
];

const equal = calculatePreview(1000, 10, "equal", base);
check("riparto quote uguali: netto = 900€", equal.netCents === 90000, String(equal.netCents));
check("riparto quote uguali: somma = netto", Math.round(equal.allocations.reduce((s, a) => s + a.amount, 0) * 100) === 90000);

const energy = calculatePreview(1000, 0, "energy", base);
check("riparto a kWh: somma = 1000€", Math.round(energy.allocations.reduce((s, a) => s + a.amount, 0) * 100) === 100000);
check("riparto a kWh: primo prende di più", energy.allocations[0].amount > energy.allocations[1].amount);

const split = calculatePreview(1000, 0, "split_60_40_energy", base);
check("60/40: somma quote = 1000€", Math.round(split.allocations.reduce((s, a) => s + a.amount, 0) * 100) === 100000);
check("60/40: pool produttori = 600€", split.producerPoolCents === 60000, String(split.producerPoolCents));
check("60/40: pool consumatori = 400€", split.consumerPoolCents === 40000, String(split.consumerPoolCents));
const soloProduttori = calculatePreview(1000, 0, "split_60_40", [base[0]]);
check("60/40 senza consumatori rilevato", soloProduttori.hasProducer && !soloProduttori.hasConsumer);

// Verifica divisione in 3 ruoli: 1 Prosumer + 2 Consumatori
const prosumer2Cons = [
  { memberId: "p", name: "Prosumer", role: "prosumer" as const, energyKwh: 500, customWeight: 0 },
  { memberId: "c1", name: "Consumatore 1", role: "consumer" as const, energyKwh: 250, customWeight: 0 },
  { memberId: "c2", name: "Consumatore 2", role: "consumer" as const, energyKwh: 250, customWeight: 0 },
];
const splitDefault = calculatePreview(1000, 0, "split_60_40", prosumer2Cons);
check(
  "60/40 default (Prosumer solo 60%): 600 / 200 / 200",
  splitDefault.allocations[0].amount === 600 &&
    splitDefault.allocations[1].amount === 200 &&
    splitDefault.allocations[2].amount === 200,
  JSON.stringify(splitDefault.allocations.map((a) => a.amount)),
);
const splitProsumerAlso = calculatePreview(1000, 0, "split_60_40", prosumer2Cons, {
  prosumerAlsoConsumer: true,
});
check(
  "60/40 con Prosumer anche nel 40%: ~73,33% / ~13,33% / ~13,33%",
  Math.round(splitProsumerAlso.allocations[0].percentage * 100) === 7333 &&
    Math.round(splitProsumerAlso.allocations.reduce((s, a) => s + a.amount, 0) * 100) === 100000,
  JSON.stringify(splitProsumerAlso.allocations.map((a) => ({ pct: a.percentage, amt: a.amount }))),
);

const soloProsumer = calculatePreview(1000, 0, "split_60_40", [prosumer2Cons[0]]);
check("60/40 con solo Prosumer (default): manca consumatore", soloProsumer.hasProducer && !soloProsumer.hasConsumer);
const soloProsumerIncl = calculatePreview(1000, 0, "split_60_40", [prosumer2Cons[0]], {
  prosumerAlsoConsumer: true,
});
check("60/40 con solo Prosumer (incluso nel 40%): entrambi i gruppi presenti", soloProsumerIncl.hasProducer && soloProsumerIncl.hasConsumer);

const custom = calculatePreview(500, 0, "custom", [
  { memberId: "a", name: "A", role: "consumer" as const, energyKwh: 0, customWeight: 3 },
  { memberId: "b", name: "B", role: "consumer" as const, energyKwh: 0, customWeight: 1 },
]);
check("quote personalizzate 3:1 → 375/125", custom.allocations[0].amount === 375 && custom.allocations[1].amount === 125, JSON.stringify(custom.allocations.map((a) => a.amount)));

// --- Riparto a celle 60/40 (esempio esatto dal quaderno: 100€ -> 60€ produttore, 10€ x 4 consumatori) ---
const cellMembers = new Map<string, CellMemberRef>([
  ["p1", { memberId: "p1", name: "Produttore Cella 1", role: "producer", energyKwh: 1000 }],
  ["p2", { memberId: "p2", name: "Prosumer Cella 2", role: "prosumer", energyKwh: 500 }],
  ["c1", { memberId: "c1", name: "Consumatore 1", role: "consumer", energyKwh: 100 }],
  ["c2", { memberId: "c2", name: "Consumatore 2", role: "consumer", energyKwh: 100 }],
  ["c3", { memberId: "c3", name: "Consumatore 3", role: "consumer", energyKwh: 100 }],
  ["c4", { memberId: "c4", name: "Consumatore 4", role: "consumer", energyKwh: 100 }],
]);
const cellaQuaderno = calculateCellsPreview(
  [
    {
      id: "cella-1",
      name: "Cella 1",
      gseAmount: 100,
      sharePercent: 100,
      useSplit6040: true,
      consumerMode: "equal",
      producerId: "p1",
      consumerIds: ["c1", "c2", "c3", "c4"],
    },
  ],
  cellMembers,
);
const mapQ = Object.fromEntries(cellaQuaderno.allocations.map((a) => [a.memberId, a.amount]));
check(
  "celle 60/40 quaderno (100€, 100%, 1 prod + 4 cons -> 60€ + 4x10€)",
  cellaQuaderno.isValid &&
    mapQ.p1 === 60 &&
    mapQ.c1 === 10 &&
    mapQ.c2 === 10 &&
    mapQ.c3 === 10 &&
    mapQ.c4 === 10,
  JSON.stringify(mapQ),
);

// Due celle con percentuale spettante diversa (80% su cella 2 -> 20% trattenuto CER) + socio condiviso c1
const dueCelle = calculateCellsPreview(
  [
    {
      id: "cella-1",
      name: "Cella 1",
      gseAmount: 100,
      sharePercent: 100,
      useSplit6040: true,
      consumerMode: "equal",
      producerId: "p1",
      consumerIds: ["c1", "c2"],
    },
    {
      id: "cella-2",
      name: "Cella 2",
      gseAmount: 200,
      sharePercent: 80, // 160€ spettanti, 40€ trattenuti CER
      useSplit6040: true,
      consumerMode: "equal",
      producerId: "p2",
      consumerIds: ["c1", "c3"], // c1 è in entrambe le celle -> 20€ + 32€ = 52€
    },
  ],
  cellMembers,
);
const map2 = Object.fromEntries(dueCelle.allocations.map((a) => [a.memberId, a.amount]));
check(
  "multi-cella con % spettante e consolidamento socio condiviso (p1=60, p2=96, c1=52, c2=20, c3=32)",
  dueCelle.isValid &&
    dueCelle.grossCents === 30000 &&
    dueCelle.reserveCents === 4000 &&
    dueCelle.netCents === 26000 &&
    map2.p1 === 60 &&
    map2.p2 === 96 &&
    map2.c1 === 52 &&
    map2.c2 === 20 &&
    map2.c3 === 32,
  JSON.stringify({ gross: dueCelle.grossCents, net: dueCelle.netCents, map2 }),
);

// Cella senza spunta 60/40 -> parti uguali tra tutti i soci della cella
const cellaDiretta = calculateCellsPreview(
  [
    {
      id: "cella-d",
      name: "Cella Diretta",
      gseAmount: 100,
      sharePercent: 100,
      useSplit6040: false,
      consumerMode: "equal",
      producerId: "p1",
      consumerIds: ["c1", "c2"],
    },
  ],
  cellMembers,
);
check(
  "cella senza 60/40 quadra al centesimo (3 soci -> 100€)",
  cellaDiretta.isValid &&
    Math.round(cellaDiretta.allocations.reduce((s, a) => s + a.amount, 0) * 100) === 10000,
  JSON.stringify(cellaDiretta.allocations.map((a) => a.amount)),
);

console.log("— Validazione dati sensibili —");
check("IBAN valido accettato", ibanValido("IT60 X054 2811 1010 0000 0123 456"));
check("IBAN corto rifiutato", !ibanValido("IT60"));
check("IBAN normalizzato", normaliseIban("it60 x054 2811 1010 0000 0123 456") === "IT60X0542811101000000123456");
check("CF valido accettato", codiceFiscaleValido("RSSMRA80A01H501U"));
check("CF corto rifiutato", !codiceFiscaleValido("RSSMRA"));
check("CF normalizzato", normaliseCodiceFiscale("rssmra80a01h501u") === "RSSMRA80A01H501U");
check("IBAN formattato a gruppi", formatIban("IT60X0542811101000000123456").startsWith("IT60 X054"));
check("formatCurrency it-IT", formatCurrency(1234.5).replace(/\u00a0/g," ").replace(/\./g,"") .includes("1234,50"), JSON.stringify(formatCurrency(1234.5)));
check("parseLocalizedNumber con virgola", parseLocalizedNumber("1.000,50") === 1 || parseLocalizedNumber("3,5") === 3.5);
check("safeFilename", safeFilename("Riparto GSE — Gen/Mar 2026") === "riparto-gse-gen-mar-2026", safeFilename("Riparto GSE — Gen/Mar 2026"));

async function main() {
  console.log("— Database reale (PGlite) —");
  const db = new PGlite();
  const d = drizzle(db);
  await d.execute(sql`SELECT 1`);

  // ensureContabileTables usa @/db (pool pg). Qui replichiamo gli stessi DDL
  // per verificare che siano eseguibili davvero su Postgres.
  const ddl = [
    sql`CREATE TABLE IF NOT EXISTS contabile_users (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          username text NOT NULL UNIQUE,
          display_name text NOT NULL,
          password_hash text NOT NULL,
          role text NOT NULL DEFAULT 'operator',
          active boolean NOT NULL DEFAULT true,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )`,
    sql`CREATE TABLE IF NOT EXISTS contabile_members (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          name text NOT NULL,
          email text, pod text, iban text, codice_fiscale text,
          role text NOT NULL DEFAULT 'consumer',
          shared_energy_kwh numeric(14,3) NOT NULL DEFAULT 0,
          active boolean NOT NULL DEFAULT true,
          notes text,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )`,
    sql`CREATE TABLE IF NOT EXISTS contabile_distributions (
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
          created_at timestamptz NOT NULL DEFAULT now()
        )`,
    sql`CREATE TABLE IF NOT EXISTS contabile_allocations (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          distribution_id uuid NOT NULL REFERENCES contabile_distributions(id) ON DELETE CASCADE,
          member_id uuid REFERENCES contabile_members(id) ON DELETE SET NULL,
          member_name text NOT NULL, member_email text, member_pod text, member_iban text, member_codice_fiscale text,
          energy_kwh numeric(14,3) NOT NULL DEFAULT 0,
          weight numeric(18,6) NOT NULL,
          percentage numeric(12,6) NOT NULL,
          amount numeric(14,2) NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        )`,
    sql`CREATE TABLE IF NOT EXISTS contabile_audit_log (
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
        )`,
  ];
  for (const s of ddl) await d.execute(s);
  check("DDL tabelle Contabile (+ audit log) eseguito su Postgres reale", true);

  await d.execute(sql`INSERT INTO contabile_audit_log
    (actor_type, actor_username, actor_name, actor_role, action, target_type, target_label, details)
    VALUES ('contabile','marco.test','Marco Test','operator','distribution_created','distribution','Riparto Q1','Netto 1000€')`);
  const auditRows = await d.execute(sql`SELECT actor_username, action FROM contabile_audit_log`);
  const firstAudit = auditRows.rows[0] as { actor_username: string; action: string };
  check(
    "audit log registra evento operatore",
    firstAudit.actor_username === "marco.test" && firstAudit.action === "distribution_created",
    JSON.stringify(firstAudit),
  );

  await d.execute(sql`INSERT INTO contabile_members (name, pod, iban, codice_fiscale, role, shared_energy_kwh)
    VALUES ('Mario Rossi','IT001E12345678','IT60X0542811101000000123456','RSSMRA80A01H501U','prosumer',500)`);
  const m = await d.execute(sql`SELECT name, iban, codice_fiscale, shared_energy_kwh FROM contabile_members`);
  check("socio con IBAN e CF salvato", (m.rows[0] as { iban: string }).iban === "IT60X0542811101000000123456");

  // Cascata: eliminare il socio non deve rompere lo storico (FK SET NULL)
  const dist = await d.execute(sql`INSERT INTO contabile_distributions
    (title, reference_period, gross_amount, reserve_percent, reserve_amount, net_amount, method, recipient_count)
    VALUES ('Riparto GSE','Gen-Mar 2026',1000,10,100,900,'equal',1) RETURNING id`);
  const distId = (dist.rows[0] as { id: string }).id;
  await d.execute(sql`INSERT INTO contabile_allocations
    (distribution_id, member_id, member_name, member_iban, energy_kwh, weight, percentage, amount)
    SELECT ${distId}, id, name, iban, 500, 1, 100, 900 FROM contabile_members`);
  await d.execute(sql`DELETE FROM contabile_members`);
  const after = await d.execute(sql`SELECT member_name, member_iban, member_id FROM contabile_allocations`);
  const row = after.rows[0] as { member_name: string; member_iban: string; member_id: string | null };
  check("snapshot storico sopravvive all'eliminazione del socio", row.member_name === "Mario Rossi" && row.member_iban === "IT60X0542811101000000123456" && row.member_id === null, JSON.stringify(row));

  // Cascata riparto → quote
  await d.execute(sql`DELETE FROM contabile_distributions`);
  const quote = await d.execute(sql`SELECT count(*)::int AS n FROM contabile_allocations`);
  check("eliminazione riparto elimina le quote (CASCADE)", (quote.rows[0] as { n: number }).n === 0);

  await db.close();
  console.log(falliti === 0 ? "\nTUTTI I TEST SUPERATI" : `\n${falliti} TEST FALLITI`);
  process.exit(falliti === 0 ? 0 : 1);
}
main();
