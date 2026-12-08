-- =============================================================
-- Reto 04 · Consultas de prueba para D1
-- Ejecuta cada una con:
--   npx wrangler d1 execute candor-motos-db --remote --command="<consulta>"
-- o pégalas en la consola de D1 del panel de Cloudflare.
-- =============================================================

-- 1. Todas las citas ordenadas por fecha y hora
SELECT id, cliente, matricula, servicio, fecha, hora, estado
FROM citas
ORDER BY fecha, hora;

-- 2. Citas pendientes de confirmar
SELECT id, cliente, fecha, hora FROM citas WHERE estado = 'pendiente';

-- 3. Cuántas citas hay en cada estado
SELECT estado, COUNT(*) AS total FROM citas GROUP BY estado ORDER BY total DESC;

-- 4. Agenda de un día concreto
SELECT hora, cliente, modelo, servicio FROM citas WHERE fecha = '2026-12-09' ORDER BY hora;

-- 5. Cambiar el estado de una cita (UPDATE)
UPDATE citas SET estado = 'confirmada' WHERE id = 2;

-- 6. Prueba de persistencia: busca la cita que creaste por la API
SELECT * FROM citas WHERE matricula = '0000TST';
