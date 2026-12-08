-- =============================================================
-- Reto 04 · Esquema de la base de datos D1 (SQLite) de Candor Motos
-- Ejecutar:  npx wrangler d1 execute candor-motos-db --remote --file=sql/schema.sql
-- =============================================================

DROP TABLE IF EXISTS citas;

CREATE TABLE citas (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente    TEXT    NOT NULL,
  telefono   TEXT    NOT NULL,
  matricula  TEXT    NOT NULL,
  modelo     TEXT,
  servicio   TEXT    NOT NULL CHECK (servicio IN ('REV','ACE','FRE','NEU','ITV','C49')),
  fecha      TEXT    NOT NULL,              -- formato AAAA-MM-DD
  hora       TEXT    NOT NULL,              -- formato HH:MM
  estado     TEXT    NOT NULL DEFAULT 'pendiente'
             CHECK (estado IN ('pendiente','confirmada','en_taller','lista','entregada','cancelada')),
  notas      TEXT,
  creada_en  TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Índice para buscar rápido las citas de un día
CREATE INDEX idx_citas_fecha ON citas (fecha);
