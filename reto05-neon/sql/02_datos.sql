-- =============================================================
-- Reto 05 · Datos de ejemplo (todos ficticios)
-- =============================================================

INSERT INTO clientes (nombre, telefono, email, localidad, alta) VALUES
  ('Lucía Márquez',    '600111222', 'lucia@correo.example',  'Rota',              '2025-03-14'),
  ('Antonio Ruiz',     '600333444', NULL,                    'Rota',              '2025-06-02'),
  ('Marta Gil',        '600555666', 'marta@correo.example',  'Chipiona',          '2025-09-21'),
  ('Javier Domínguez', '600777888', NULL,                    'El Puerto de Santa María', '2026-01-10'),
  ('Rocío Sánchez',    '600999000', 'rocio@correo.example',  'Rota',              '2026-04-05'),
  ('Pablo Herrera',    '611222333', NULL,                    'Sanlúcar de Barrameda',    '2026-10-30');

INSERT INTO citas (cliente_id, matricula, modelo, servicio, fecha_hora, estado, importe) VALUES
  (1, '1234KLM',  'Honda PCX 125',        'REV', '2026-06-12 09:00', 'entregada',  89.90),
  (1, '1234KLM',  'Honda PCX 125',        'NEU', '2026-10-03 10:30', 'entregada', 142.00),
  (1, '1234KLM',  'Honda PCX 125',        'REV', '2026-12-09 09:00', 'confirmada', NULL),
  (2, 'C1234BCD', 'Derbi Senda 50',       'C49', '2026-12-09 10:30', 'pendiente',  NULL),
  (3, '5678JHG',  'Yamaha MT-07',         'FRE', '2026-11-20 17:00', 'entregada', 118.50),
  (3, '5678JHG',  'Yamaha MT-07',         'FRE', '2026-12-10 17:00', 'en_taller',  NULL),
  (4, '9012HBN',  'Kymco Agility 125',    'ITV', '2026-12-11 12:00', 'lista',      20.00),
  (5, '3456LCV',  'Vespa Primavera 125',  'ACE', '2026-12-12 10:00', 'pendiente',  NULL),
  (5, '3456LCV',  'Vespa Primavera 125',  'ACE', '2026-05-08 18:00', 'entregada',  38.00),
  (2, 'C1234BCD', 'Derbi Senda 50',       'C49', '2026-07-15 11:00', 'cancelada',  NULL);
-- Pablo Herrera (id 6) es cliente sin citas: sirve para probar el LEFT JOIN.
