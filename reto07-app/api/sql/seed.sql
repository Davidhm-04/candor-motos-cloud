-- =============================================================
-- Reto 07 · Datos iniciales (ficticios)
-- Ejecutar: npx wrangler d1 execute candor-motos-app --remote --file=sql/seed.sql
-- =============================================================

INSERT INTO servicios (codigo, nombre, descripcion, precio_desde, minutos) VALUES
  ('REV', 'Revisión y mantenimiento',  'Revisión según libro del fabricante: niveles, transmisión, luces y seguridad.', 45, 90),
  ('ACE', 'Cambio de aceite y filtros', 'Aceite adecuado a tu motor, filtro de aceite y revisión del filtro de aire.',    30, 45),
  ('FRE', 'Frenos',                     'Pastillas, discos, latiguillos y purgado de líquido de frenos.',                 35, 60),
  ('NEU', 'Neumáticos',                 'Montaje, equilibrado y revisión de presión.',                                    25, 45),
  ('ITV', 'Pre-ITV',                    'Revisamos todo lo que mira la ITV para que la pases a la primera.',              20, 30),
  ('C49', 'Ciclomotores 49 cc',         'Puesta a punto, carburación, variador y embrague de ciclomotores.',              40, 60),
  ('DIA', 'Diagnosis de averías',       'No sabes qué le pasa: la revisamos y te damos presupuesto sin compromiso.',      30, 60);

INSERT INTO citas (codigo, cliente, telefono, email, matricula, modelo, servicio, fecha, hora, descripcion, estado, notas_taller) VALUES
  ('CM-7KQ2P', 'Lucía Márquez',    '600111222', 'lucia@correo.example', '1234KLM',  'Honda PCX 125',       'REV', '2026-12-09', '09:00', 'Revisión de los 12.000 km', 'confirmada', NULL),
  ('CM-3HX9D', 'Antonio Ruiz',     '600333444', NULL,                   'C1234BCD', 'Derbi Senda 50',      'C49', '2026-12-09', '10:00', 'Pierde potencia en cuesta', 'pendiente', NULL),
  ('CM-9TR4M', 'Marta Gil',        '600555666', 'marta@correo.example', '5678JHG',  'Yamaha MT-07',        'FRE', '2026-12-10', '17:00', 'Ruido al frenar delante',   'en_taller', 'Pastillas delanteras al límite'),
  ('CM-5WB8N', 'Javier Domínguez', '600777888', NULL,                   '9012HBN',  'Kymco Agility 125',   'ITV', '2026-12-11', '12:00', NULL,                         'lista',     'Lista para recoger'),
  ('CM-2FZ6K', 'Rocío Sánchez',    '600999000', 'rocio@correo.example', '3456LCV',  'Vespa Primavera 125', 'ACE', '2026-12-12', '10:00', NULL,                         'pendiente', NULL);
