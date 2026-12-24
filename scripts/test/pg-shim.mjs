// Server PostgreSQL minimale che parla il protocollo wire di Postgres,
// appoggiato a PGlite in-process. Serve per provare l'app Next.js vera
// (build di produzione) end-to-end senza installare PostgreSQL.
import { createServer } from "node:net";
import { PGlite } from "@electric-sql/pglite";

const PORT = Number(process.env.PG_PORT ?? 55432);
const db = new PGlite();
await db.waitReady;

const CODES = {
  idle: "I",
  inTx: "T",
  failed: "E",
};

function buf(...parts) {
  return Buffer.concat(parts.filter(Boolean).map((p) => (Buffer.isBuffer(p) ? p : Buffer.from(p, "utf8"))));
}
function msg(type, body) {
  const b = Buffer.isBuffer(body) ? body : Buffer.from(body, "utf8");
  const head = Buffer.alloc(5);
  head.write(type, 0, "ascii");
  head.writeInt32BE(b.length + 4, 1);
  return Buffer.concat([head, b]);
}
function int32(n) {
  const b = Buffer.alloc(4);
  b.writeInt32BE(n);
  return b;
}
function int16(n) {
  const b = Buffer.alloc(2);
  b.writeInt16BE(n);
  return b;
}
const cstr = (s) => Buffer.from(String(s) + "\0", "utf8");

function rowDescription(fields) {
  const parts = [int16(fields.length)];
  for (const f of fields) {
    parts.push(
      cstr(f.name),
      int32(0), // table oid
      int16(0), // column attr
      int32(f.oid ?? 25), // type oid (25 = text)
      int16(-1), // type size
      int32(-1), // type mod
      int16(0), // format text
    );
  }
  return msg("T", buf(...parts));
}
function dataRow(values) {
  const parts = [int16(values.length)];
  for (const v of values) {
    if (v === null || v === undefined) parts.push(int32(-1));
    else {
      const b = Buffer.from(String(v), "utf8");
      parts.push(int32(b.length), b);
    }
  }
  return msg("D", buf(...parts));
}
function commandComplete(tag) {
  return msg("C", cstr(tag));
}
function readyForIdle() {
  return msg("Z", buf(CODES.idle));
}
function parseOid(value) {
  if (typeof value === "number") return Number.isInteger(value) ? 23 : 701;
  if (typeof value === "boolean") return 16;
  if (value instanceof Date) return 1184;
  return 25;
}

async function runQuery(sqlText) {
  const res = await db.query(sqlText);
  return res;
}

const server = createServer((socket) => {
  let startupDone = false;
  let buffer = Buffer.alloc(0);

  socket.on("data", async (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 4) {
      if (!startupDone) {
        if (buffer.length < 8) return;
        const len = buffer.readInt32BE(0);
        if (buffer.length < len) return;
        const code = buffer.readInt32BE(4);
        buffer = buffer.subarray(len);
        if (code === 80877103) {
          // SSLRequest → rifiuta SSL
          socket.write(Buffer.from("N", "ascii"));
          continue;
        }
        // StartupMessage
        startupDone = true;
        socket.write(
          buf(
            msg("R", int32(0)),
            msg("S", buf(cstr("server_version"), cstr("16.0 (pglite shim)"))),
            msg("S", buf(cstr("client_encoding"), cstr("UTF8"))),
            msg("S", buf(cstr("DateStyle"), cstr("ISO, MDY"))),
            msg("K", buf(int32(process.pid), int32(1))),
            readyForIdle(),
          ),
        );
        continue;
      }

      if (buffer.length < 5) return;
      const type = String.fromCharCode(buffer.readUInt8(0));
      const len = buffer.readInt32BE(1);
      if (buffer.length < len + 1) return;
      const body = buffer.subarray(5, len + 1);
      buffer = buffer.subarray(len + 1);

      try {
        if (type === "X") {
          socket.end();
          return;
        }
        if (type === "Q") {
          const sqlText = body.subarray(0, body.length - 1).toString("utf8");
          if (!sqlText.trim()) {
            socket.write(msg("I"));
            continue;
          }
          await handleSimpleQuery(socket, sqlText);
          continue;
        }
        if (type === "P") {
          // Parse: name\0 query\0 int16 numparams [int32 oid...]
          const parts = [];
          let i = 0;
          const endName = body.indexOf(0, i);
          const stmtName = body.subarray(i, endName).toString("utf8");
          i = endName + 1;
          const endQuery = body.indexOf(0, i);
          const query = body.subarray(i, endQuery).toString("utf8");
          i = endQuery + 1;
          const nParams = body.readInt16BE(i);
          i += 2;
          stmtCache.set(stmtName, { query, paramTypes: [] });
          socket.write(msg("1", Buffer.alloc(0))); // ParseComplete
          continue;
        }
        if (type === "D") {
          // Describe
          const kind = String.fromCharCode(body.readUInt8(0));
          const name = body.subarray(1, body.length - 1).toString("utf8");
          const stmt = stmtCache.get(name);
          if (kind === "S" && stmt) {
            socket.write(msg("t", int16(0))); // ParameterDescription (tutti testuali)
          }
          socket.write(msg("n", Buffer.alloc(0))); // NoData
          continue;
        }
        if (type === "B") {
          // Bind
          let i = 0;
          const endPortal = body.indexOf(0, i);
          const portal = body.subarray(i, endPortal).toString("utf8");
          i = endPortal + 1;
          const endStmt = body.indexOf(0, i);
          const stmtName = body.subarray(i, endStmt).toString("utf8");
          i = endStmt + 1;
          const nFmt = body.readInt16BE(i);
          i += 2 + nFmt * 2;
          const nParams = body.readInt16BE(i);
          i += 2;
          const values = [];
          for (let p = 0; p < nParams; p++) {
            const plen = body.readInt32BE(i);
            i += 4;
            if (plen === -1) values.push(null);
            else {
              values.push(body.subarray(i, i + plen).toString("utf8"));
              i += plen;
            }
          }
          portalCache.set(portal || stmtName, { stmtName, values });
          socket.write(msg("2", Buffer.alloc(0))); // BindComplete
          continue;
        }
        if (type === "E") {
          // Execute
          const endPortal = body.indexOf(0, 0);
          const portal = body.subarray(0, endPortal).toString("utf8");
          const info = portalCache.get(portal) ?? portalCache.get("");
          const stmt = info ? stmtCache.get(info.stmtName) : undefined;
          if (!stmt) {
            socket.write(commandComplete("SELECT 0"));
            continue;
          }
          const bound = substitute(stmt.query, info.values);
          await sendResult(socket, bound, true);
          continue;
        }
        if (type === "S") {
          socket.write(readyForIdle());
          continue;
        }
        if (type === "C") {
          socket.write(msg("3", Buffer.alloc(0)));
          continue;
        }
        if (type === "H") {
          socket.write(msg("s", Buffer.alloc(0)));
          continue;
        }
        if (type === "d" || type === "c" || type === "f") {
          // Copy data / CopyDone / CopyFail: non usati
          continue;
        }
      } catch (err) {
        socket.write(errorResponse(err));
        socket.write(readyForIdle());
      }
    }
  });

  socket.on("error", () => {});
});

const stmtCache = new Map();
const portalCache = new Map();

function substitute(query, values) {
  // Sostituisce $1, $2... con letterali SQL (sufficienti per i nostri test).
  let out = "";
  let i = 0;
  let vi = 0;
  let inSingle = false;
  while (i < query.length) {
    const ch = query[i];
    if (ch === "'" && !inSingle) {
      inSingle = true;
      out += ch;
      i++;
      continue;
    }
    if (inSingle) {
      out += ch;
      if (ch === "'") {
        if (query[i + 1] === "'") {
          out += "'";
          i += 2;
          continue;
        }
        inSingle = false;
      }
      i++;
      continue;
    }
    if (ch === "$" && /\d/.test(query[i + 1] ?? "")) {
      let j = i + 1;
      while (/\d/.test(query[j] ?? "")) j++;
      const idx = Number(query.slice(i + 1, j)) - 1;
      const v = values[idx];
      if (v === null || v === undefined) out += "NULL";
      else if (/^-?\d+(\.\d+)?$/.test(v)) out += v;
      else out += "'" + v.replace(/'/g, "''") + "'";
      i = j;
      vi++;
      continue;
    }
    out += ch;
    i++;
  }
  void vi;
  return out;
}

function errorResponse(err) {
  const fields = [
    ["S", "ERROR"],
    ["C", "42000"],
    ["M", String(err?.message ?? err).slice(0, 500)],
  ];
  const parts = [];
  for (const [k, v] of fields) parts.push(Buffer.from(k, "ascii"), cstr(v));
  parts.push(Buffer.from([0]));
  return msg("E", buf(...parts));
}

async function sendResult(socket, sqlText, extended) {
  const trimmed = sqlText.trim().replace(/;+\s*$/, "");
  if (!trimmed) {
    socket.write(commandComplete("SELECT 0"));
    return;
  }
  const upper = trimmed.slice(0, 6).toUpperCase();
  if (upper === "BEGIN" || upper === "START " || upper === "COMM" || upper === "ROLLB") {
    await db.exec(trimmed);
    socket.write(commandComplete(upper.startsWith("BEG") || upper.startsWith("STAR") ? "BEGIN" : upper.startsWith("COMM") ? "COMMIT" : "ROLLBACK"));
    return;
  }
  let res;
  try {
    res = await db.query(trimmed);
  } catch (err) {
    socket.write(errorResponse(err));
    return;
  }
  const fields = (res.fields ?? []).map((f, idx) => {
    const sample = res.rows?.[0]?.[f.name];
    return { name: f.name, oid: sample === null || sample === undefined ? 25 : parseOid(sample) };
  });
  if (fields.length > 0 && res.rows) {
    socket.write(rowDescription(fields));
    for (const row of res.rows) {
      socket.write(dataRow(fields.map((f) => serialize(row[f.name]))));
    }
  }
  let tag;
  if (upper.startsWith("INSERT")) tag = `INSERT 0 ${res.affectedRows ?? 1}`;
  else if (upper.startsWith("UPDATE")) tag = `UPDATE ${res.affectedRows ?? 0}`;
  else if (upper.startsWith("DELETE")) tag = `DELETE ${res.affectedRows ?? 0}`;
  else if (upper.startsWith("CREATE")) tag = "CREATE TABLE";
  else if (upper.startsWith("DROP")) tag = "DROP TABLE";
  else if (upper.startsWith("ALTER")) tag = "ALTER TABLE";
  else if (upper.startsWith("SELECT") || upper.startsWith("WITH") || upper.startsWith("SHOW")) tag = `SELECT ${res.rows?.length ?? 0}`;
  else tag = "OK";
  void extended;
  socket.write(commandComplete(tag));
}

function serialize(v) {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "boolean") return v ? "t" : "f";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

async function handleSimpleQuery(socket, sqlText) {
  // Può contenere più statement separati da ; → PGlite li esegue in exec()
  const statements = splitStatements(sqlText);
  for (const st of statements) {
    const t = st.trim();
    if (!t) continue;
    const hasRows = /^\s*(select|with|show|values|table)\b/i.test(t) || /\breturning\b/i.test(t);
    if (hasRows) {
      await sendResult(socket, t, false);
    } else {
      try {
        await db.exec(t);
        const kw = t.trim().split(/\s+/)[0].toUpperCase();
        socket.write(commandComplete(kw === "CREATE" ? "CREATE TABLE" : kw === "DROP" ? "DROP TABLE" : kw === "INSERT" ? "INSERT 0 1" : kw === "UPDATE" ? "UPDATE 1" : kw === "DELETE" ? "DELETE 1" : kw));
      } catch (err) {
        socket.write(errorResponse(err));
        break;
      }
    }
  }
  socket.write(readyForIdle());
}

function splitStatements(sqlText) {
  const out = [];
  let cur = "";
  let inSingle = false;
  let inDollar = null;
  for (let i = 0; i < sqlText.length; i++) {
    const ch = sqlText[i];
    if (inDollar) {
      cur += ch;
      if (sqlText.startsWith(inDollar, i)) {
        cur += sqlText.slice(i + 1, i + inDollar.length);
        i += inDollar.length - 1;
        inDollar = null;
      }
      continue;
    }
    if (ch === "$") {
      const m = /^\$[A-Za-z_]*\$/.exec(sqlText.slice(i));
      if (m) {
        inDollar = m[0];
        cur += m[0];
        i += m[0].length - 1;
        continue;
      }
    }
    if (ch === "'") inSingle = !inSingle;
    if (ch === ";" && !inSingle) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

// Piccola via di servizio per i test: consente di eseguire SQL sul DB in memoria.
import { createServer as createHttp } from "node:http";
const ADMIN_PORT = PORT + 1;
createHttp(async (req, res) => {
  let body = "";
  for await (const c of req) body += c;
  try {
    await db.exec(body);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  } catch (e) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: String(e?.message ?? e) }));
  }
}).listen(ADMIN_PORT, "127.0.0.1", () => {
  console.log(`ADMIN-SQL pronto su 127.0.0.1:${ADMIN_PORT}`);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`PGLITE-SHIM pronto su 127.0.0.1:${PORT}`);
});
