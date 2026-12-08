-- =============================================================
-- Reto 04 · Datos iniciales (ficticios) para la tabla citas
-- Ejecutar:  npx wrangler d1 execute candor-motos-db --remote --file=sql/seed.sql
-- =============================================================

INSERT INTO citas (cliente, telefono, matricula, modelo, servicio, fecha, hora, estado, notas) VALUES
  ('Lucía Márquez',   '600111222', '1234KLM', 'Honda PCX 125',       'REV', '2026-12-09', '09:00', 'confirmada', 'Revisión de los 12.000 km'),
  ('Antonio Ruiz',    '600333444', 'C1234BCD','Derbi Senda 50',      'C49', '2026-12-09', '10:30', 'pendiente',  'Pierde potencia en cuesta'),
  ('Marta Gil',       '600555666', '5678JHG', 'Yamaha MT-07',        'FRE', '2026-12-10', '17:00', 'en_taller',  'Ruido al frenar delante'),
  ('Javier Domínguez','600777888', '9012HBN', 'Kymco Agility 125',   'ITV', '2026-12-11', '12:00', 'lista',      NULL),
  ('Rocío Sánchez',   '600999000', '3456LCV', 'Vespa Primavera 125', 'ACE', '2026-12-12', '10:00', 'pendiente',  NULL);
