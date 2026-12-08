// =============================================================
// Reto 04 · API de citas con base de datos Cloudflare D1
//
// El Worker ya no devuelve datos escritos en el código: los lee y
// los guarda en una base de datos SQL (D1). Lo que se guarda sigue
// ahí aunque el Worker se vuelva a desplegar.
//
// Rutas:
//   GET  /api/citas            -> lista de citas (filtro opcional ?estado=pendiente)
//   GET  /api/citas/:id        -> una cita
//   POST /api/citas            -> crear una cita (JSON en el cuerpo)
//   GET  /api/resumen          -> número de citas por estado
//
// env.DB es la base de datos. Se conecta en wrangler.toml (binding "DB").
// =============================================================

const SERVICIOS = ["REV", "ACE", "FRE", "NEU", "ITV", "C49"];
const ESTADOS = ["pendiente", "confirmada", "en_taller", "lista", "entregada", "cancelada"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function json(datos, estado = 200) {
  return new Response(JSON.stringify(datos, null, 2), {
    status: estado,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS }
  });
}

// Columnas que se devuelven al público (el teléfono no se expone)
const COLUMNAS = "id, cliente, matricula, modelo, servicio, fecha, hora, estado, creada_en";

// Comprueba los datos de una cita nueva. Devuelve lista de errores.
export function validarCita(c) {
  const errores = [];
  const texto = (v) => typeof v === "string" && v.trim().length > 0;
  if (!texto(c.cliente) || c.cliente.trim().length > 80) errores.push("cliente: obligatorio (máx. 80 caracteres)");
  if (!/^[6-9]\d{8}$/.test(String(c.telefono || "").replace(/\s/g, ""))) errores.push("telefono: 9 cifras, empieza por 6, 7, 8 o 9");
  if (!/^([0-9]{4}[A-Z]{3}|C[0-9]{4}[A-Z]{3}|[A-Z]{1,2}[0-9]{4}[A-Z]{0,2})$/.test(String(c.matricula || "").toUpperCase().replace(/[\s-]/g, "")))
    errores.push("matricula: formato no válido (ej. 1234ABC o C1234BCD)");
  if (!SERVICIOS.includes(c.servicio)) errores.push(`servicio: uno de ${SERVICIOS.join(", ")}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.fecha || "") || Number.isNaN(Date.parse(c.fecha))) errores.push("fecha: formato AAAA-MM-DD");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.hora || "")) errores.push("hora: formato HH:MM");
  return errores;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });

    try {
      if (ruta === "/") {
        return json({ api: "Candor Motos · API de citas (D1)", rutas: ["GET /api/citas", "GET /api/citas/:id", "POST /api/citas", "GET /api/resumen"] });
      }

      // --- Listar citas ---
      if (ruta === "/api/citas" && request.method === "GET") {
        const estado = url.searchParams.get("estado");
        if (estado && !ESTADOS.includes(estado)) return json({ error: `estado debe ser uno de: ${ESTADOS.join(", ")}` }, 400);
        const consulta = estado
          ? env.DB.prepare(`SELECT ${COLUMNAS} FROM citas WHERE estado = ? ORDER BY fecha, hora`).bind(estado)
          : env.DB.prepare(`SELECT ${COLUMNAS} FROM citas ORDER BY fecha, hora`);
        const { results } = await consulta.all();
        return json({ total: results.length, citas: results });
      }

      // --- Crear cita ---
      if (ruta === "/api/citas" && request.method === "POST") {
        let c;
        try { c = await request.json(); } catch { return json({ error: "El cuerpo debe ser JSON válido" }, 400); }
        const errores = validarCita(c);
        if (errores.length) return json({ error: "Datos no válidos", detalles: errores }, 400);

        const resultado = await env.DB.prepare(
          `INSERT INTO citas (cliente, telefono, matricula, modelo, servicio, fecha, hora, notas)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          c.cliente.trim(),
          String(c.telefono).replace(/\s/g, ""),
          String(c.matricula).toUpperCase().replace(/[\s-]/g, ""),
          c.modelo?.trim() || null,
          c.servicio, c.fecha, c.hora,
          c.notas?.trim() || null
        ).run();

        const id = resultado.meta.last_row_id;
        const nueva = await env.DB.prepare(`SELECT ${COLUMNAS} FROM citas WHERE id = ?`).bind(id).first();
        return json({ mensaje: "Cita creada", cita: nueva }, 201);
      }

      // --- Una cita por id ---
      const coincide = ruta.match(/^\/api\/citas\/(\d+)$/);
      if (coincide && request.method === "GET") {
        const cita = await env.DB.prepare(`SELECT ${COLUMNAS} FROM citas WHERE id = ?`).bind(Number(coincide[1])).first();
        return cita ? json(cita) : json({ error: "Cita no encontrada" }, 404);
      }

      // --- Resumen por estado ---
      if (ruta === "/api/resumen" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT estado, COUNT(*) AS total FROM citas GROUP BY estado ORDER BY total DESC"
        ).all();
        return json({ resumen: results });
      }

      return json({ error: "Ruta no encontrada", ruta }, 404);
    } catch (err) {
      // El detalle va al log de Cloudflare; al cliente solo un mensaje genérico
      console.error("Error en la API:", err);
      return json({ error: "Error interno del servidor" }, 500);
    }
  }
};
