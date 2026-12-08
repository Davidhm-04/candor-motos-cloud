-- =============================================================
-- Reto 07 · Base de datos D1 de la aplicación final de Candor Motos
-- Dos tablas: servicios (catálogo) y citas (reservas de los clientes)
-- Ejecutar: npx wrangler d1 execute candor-motos-app --remote --file=sql/schema.sql
-- =============================================================

DROP TABLE IF EXISTS citas;
DROP TABLE IF EXISTS servicios;

CREATE TABLE servicios (
  codigo        TEXT    PRIMARY KEY,               -- REV, ACE, FRE...
  nombre        TEXT    NOT NULL,
  descripcion   TEXT    NOT NULL,
  precio_desde  REAL    NOT NULL CHECK (precio_desde >= 0),
  minutos       INTEGER NOT NULL CHECK (minutos > 0),
  activo        INTEGER NOT NULL DEFAULT 1         -- 1 = se ofrece, 0 = oculto
);

CREATE TABLE citas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo         TEXT    NOT NULL UNIQUE,          -- localizador que se da al cliente (CM-XXXXX)
  cliente        TEXT    NOT NULL,
  telefono       TEXT    NOT NULL,
  email          TEXT,
  matricula      TEXT    NOT NULL,
  modelo         TEXT    NOT NULL,
  servicio       TEXT    NOT NULL REFERENCES servicios (codigo),
  fecha          TEXT    NOT NULL,                 -- AAAA-MM-DD
  hora           TEXT    NOT NULL,                 -- HH:MM
  descripcion    TEXT,                             -- lo que el cliente cuenta de la avería
  estado         TEXT    NOT NULL DEFAULT 'pendiente'
                 CHECK (estado IN ('pendiente','confirmada','en_taller','lista','entregada','cancelada')),
  notas_taller   TEXT,                             -- notas internas, no se muestran al cliente
  creada_en      TEXT    NOT NULL DEFAULT (datetime('now')),
  actualizada_en TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_citas_fecha_hora ON citas (fecha, hora);
CREATE INDEX idx_citas_estado     ON citas (estado);
