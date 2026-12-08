// =============================================================
// Simulador mínimo de Cloudflare D1 para pruebas en local.
// D1 usa SQLite por dentro, así que se imita su API (prepare, bind,
// all, first, run, batch) con el SQLite que trae Node.js (node:sqlite).
// Solo sirve para pruebas automáticas; en producción se usa D1 real.
// =============================================================
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

class Sentencia {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }
  bind(...params) {
    return new Sentencia(this.db, this.sql, params);
  }
  async all() {
    return { results: this.db.prepare(this.sql).all(...this.params), success: true };
  }
  async first(columna) {
    const fila = this.db.prepare(this.sql).get(...this.params) ?? null;
    return columna && fila ? fila[columna] : fila;
  }
  async run() {
    const r = this.db.prepare(this.sql).run(...this.params);
    return { success: true, meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } };
  }
}

export function crearD1(...archivosSql) {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  for (const archivo of archivosSql) db.exec(readFileSync(archivo, "utf8"));
  return {
    prepare: (sql) => new Sentencia(db, sql),
    batch: async (sentencias) => Promise.all(sentencias.map((s) => s.run())),
    exec: async (sql) => db.exec(sql),
    _db: db
  };
}
