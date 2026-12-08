-- =============================================================
-- Reto 05 · Consultas SQL sobre Neon (ejecútalas de una en una)
-- =============================================================

-- C1. JOIN: agenda próxima con el nombre del cliente (une las dos tablas)
SELECT c.id, cl.nombre AS cliente, c.matricula, c.modelo, c.servicio,
       TO_CHAR(c.fecha_hora, 'DD/MM/YYYY HH24:MI') AS cuando, c.estado
FROM citas c
JOIN clientes cl ON cl.id = c.cliente_id
WHERE c.estado NOT IN ('entregada', 'cancelada')
ORDER BY c.fecha_hora;

-- C2. GROUP BY: citas e importe facturado por cliente
SELECT cl.nombre,
       COUNT(c.id)                     AS num_citas,
       COALESCE(SUM(c.importe), 0)     AS total_facturado
FROM clientes cl
LEFT JOIN citas c ON c.cliente_id = cl.id
GROUP BY cl.id, cl.nombre
ORDER BY total_facturado DESC;

-- C3. Clientes sin ninguna cita (LEFT JOIN + IS NULL) -> candidatos a campaña
SELECT cl.nombre, cl.telefono, cl.localidad
FROM clientes cl
LEFT JOIN citas c ON c.cliente_id = cl.id
WHERE c.id IS NULL;

-- C4. Servicio más demandado y su importe medio
SELECT servicio, COUNT(*) AS veces, ROUND(AVG(importe), 2) AS importe_medio
FROM citas
WHERE estado <> 'cancelada'
GROUP BY servicio
ORDER BY veces DESC;

-- C5. Facturación por mes (función de fechas propia de PostgreSQL)
SELECT TO_CHAR(DATE_TRUNC('month', fecha_hora), 'YYYY-MM') AS mes,
       COUNT(*) AS motos_entregadas, SUM(importe) AS facturado
FROM citas
WHERE estado = 'entregada'
GROUP BY 1
ORDER BY 1;

-- C6. Integridad referencial: esto DEBE fallar (no existe el cliente 999)
-- INSERT INTO citas (cliente_id, matricula, servicio, fecha_hora) VALUES (999, '0000AAA', 'REV', NOW());

-- C7. Modificación: confirmar la cita pendiente del ciclomotor
UPDATE citas SET estado = 'confirmada'
WHERE matricula = 'C1234BCD' AND estado = 'pendiente'
RETURNING id, matricula, estado;
