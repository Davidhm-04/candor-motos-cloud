-- =============================================================
-- Reto 05 · Esquema PostgreSQL (Neon) de Candor Motos
-- Dos tablas relacionadas:  clientes (1) ──< (N) citas
-- Ejecutar en el SQL Editor de Neon, en este orden: 01, 02, 03.
-- =============================================================

DROP TABLE IF EXISTS citas;
DROP TABLE IF EXISTS clientes;

CREATE TABLE clientes (
  id          SERIAL PRIMARY KEY,
  nombre      VARCHAR(80)  NOT NULL,
  telefono    VARCHAR(15)  NOT NULL UNIQUE,
  email       VARCHAR(120),
  localidad   VARCHAR(60)  NOT NULL DEFAULT 'Rota',
  alta        DATE         NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE citas (
  id           SERIAL PRIMARY KEY,
  cliente_id   INTEGER      NOT NULL REFERENCES clientes (id) ON DELETE CASCADE,
  matricula    VARCHAR(10)  NOT NULL,
  modelo       VARCHAR(60),
  servicio     VARCHAR(3)   NOT NULL CHECK (servicio IN ('REV','ACE','FRE','NEU','ITV','C49')),
  fecha_hora   TIMESTAMP    NOT NULL,
  estado       VARCHAR(12)  NOT NULL DEFAULT 'pendiente'
               CHECK (estado IN ('pendiente','confirmada','en_taller','lista','entregada','cancelada')),
  importe      NUMERIC(7,2) CHECK (importe >= 0),   -- se rellena al entregar la moto
  creada_en    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_citas_cliente ON citas (cliente_id);
CREATE INDEX idx_citas_fecha   ON citas (fecha_hora);
